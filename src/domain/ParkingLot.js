const crypto = require('crypto');
const { EventEmitter } = require('events');
const MinHeap = require('../utils/MinHeap');
const Mutex = require('../utils/Mutex');
const { SIZE_ORDER, VehicleType, allowedSizes } = require('./types');
const { FeeCalculator } = require('./FeeCalculator');

class ParkingError extends Error {
  constructor(message, status) { super(message); this.status = status; }
}

// Nearest spot first: lower floor, then lower spot number.
const nearest = (a, b) => a.floor - b.floor || a.number - b.number;

/**
 * In-memory parking lot. Keeps one min-heap of free spots per size so allocation is O(log n),
 * plus maps for active tickets so check-out is O(1).
 */
class ParkingLot extends EventEmitter {
  constructor({ name = 'Smart Parking', floors, feeCalculator = new FeeCalculator(), clock = () => new Date() }) {
    super();
    this.name = name;
    this.clock = clock;
    this.fees = feeCalculator;
    this.mutex = new Mutex();
    this.spots = new Map();          // spotId -> spot
    this.free = Object.fromEntries(SIZE_ORDER.map((s) => [s, new MinHeap(nearest)]));
    this.activeByPlate = new Map();  // plate -> ticket
    this.tickets = new Map();        // ticketId -> ticket
    floors.forEach((layout, floor) => {
      let number = 1;
      for (const size of SIZE_ORDER) {
        for (let i = 0; i < (layout[size] || 0); i++, number++) {
          const spot = { id: `F${floor}-${String(number).padStart(3, '0')}`, floor, number, size, occupiedBy: null };
          this.spots.set(spot.id, spot);
          this.free[size].push(spot);
        }
      }
    });
  }

  allocate(vehicleType) {
    for (const size of allowedSizes(vehicleType)) {
      const spot = this.free[size].pop();
      if (spot) return spot;
    }
    return null;
  }

  checkIn({ plate, vehicleType }) {
    return this.mutex.runExclusive(async () => {
      plate = String(plate || '').trim().toUpperCase();
      if (!plate) throw new ParkingError('plate is required', 400);
      if (!Object.values(VehicleType).includes(vehicleType)) throw new ParkingError(`vehicleType must be one of ${Object.values(VehicleType).join(', ')}`, 400);
      if (this.activeByPlate.has(plate)) throw new ParkingError(`Vehicle ${plate} is already parked`, 409);
      const spot = this.allocate(vehicleType);
      if (!spot) throw new ParkingError(`No spot available for ${vehicleType}`, 409);
      const ticket = {
        id: crypto.randomUUID(), plate, vehicleType, spotId: spot.id, floor: spot.floor, spotSize: spot.size,
        entryTime: this.clock().toISOString(), exitTime: null, fee: null, status: 'ACTIVE',
      };
      spot.occupiedBy = ticket.id;
      this.activeByPlate.set(plate, ticket);
      this.tickets.set(ticket.id, ticket);
      this.emit('change', { type: 'CHECK_IN', ticket, availability: this.availability() });
      return ticket;
    });
  }

  checkOut({ ticketId, plate }) {
    return this.mutex.runExclusive(async () => {
      const ticket = ticketId ? this.tickets.get(ticketId) : this.activeByPlate.get(String(plate || '').toUpperCase());
      if (!ticket) throw new ParkingError('Ticket not found', 404);
      if (ticket.status !== 'ACTIVE') throw new ParkingError('Vehicle already checked out', 409);
      const exit = this.clock();
      const fee = this.fees.calculate(ticket.vehicleType, ticket.entryTime, exit);
      Object.assign(ticket, { exitTime: exit.toISOString(), fee, status: 'COMPLETED' });
      const spot = this.spots.get(ticket.spotId);
      spot.occupiedBy = null;
      this.free[spot.size].push(spot);
      this.activeByPlate.delete(ticket.plate);
      this.emit('change', { type: 'CHECK_OUT', ticket, availability: this.availability() });
      return ticket;
    });
  }

  availability() {
    const bySize = {}; const byFloor = {};
    for (const s of this.spots.values()) {
      bySize[s.size] = bySize[s.size] || { total: 0, free: 0 };
      bySize[s.size].total++;
      byFloor[s.floor] = byFloor[s.floor] || {};
      byFloor[s.floor][s.size] = byFloor[s.floor][s.size] || { total: 0, free: 0 };
      byFloor[s.floor][s.size].total++;
      if (!s.occupiedBy) { bySize[s.size].free++; byFloor[s.floor][s.size].free++; }
    }
    const canPark = Object.fromEntries(Object.values(VehicleType).map((v) => [v, allowedSizes(v).some((sz) => this.free[sz].size > 0)]));
    return { bySize, byFloor, canPark };
  }
}

module.exports = { ParkingLot, ParkingError };
