# Smart Parking Lot System

Low-level design and a working Node.js backend for a multi-floor parking lot. It assigns spots by vehicle size,
records entry and exit, calculates fees, and pushes live availability updates.

## Setup

```bash
npm install
npm start     # http://localhost:3000 (3 floors, 92 spots)
npm test      # fee rules, allocation, concurrency, HTTP API
```

## API

| Method | Route | Description |
|---|---|---|
| POST | `/check-in` | `{ plate, vehicleType: MOTORCYCLE \| CAR \| BUS }` returns a ticket with the assigned spot |
| POST | `/check-out` | `{ ticketId }` or `{ plate }` returns the closed ticket with the fee |
| GET | `/tickets/:id` | Ticket details |
| GET | `/vehicles/:plate` | Where a parked vehicle is |
| GET | `/availability` | Free/total spots by size and by floor, and which vehicle types can still park |
| GET | `/availability/stream` | Server-Sent Events stream with a snapshot, then an update on every check-in and check-out |
| GET | `/spots?floor=0&free=true` | Spot list |

## Design

```mermaid
classDiagram
  class ParkingLot {
    spots: Map~id, Spot~
    free: Map~SpotSize, MinHeap~Spot~~
    activeByPlate: Map~plate, Ticket~
    checkIn(plate, vehicleType) Ticket
    checkOut(ticketId | plate) Ticket
    availability()
  }
  class Spot { id; floor; number; size; occupiedBy }
  class Ticket { id; plate; vehicleType; spotId; entryTime; exitTime; fee; status }
  class FeeCalculator { calculate(vehicleType, entry, exit) }
  class Mutex { runExclusive(fn) }
  ParkingLot --> Spot
  ParkingLot --> Ticket
  ParkingLot --> FeeCalculator
  ParkingLot --> Mutex
```

### Data model
The app keeps everything in memory. [`db/schema.sql`](db/schema.sql) shows the same model as PostgreSQL tables:
`parking_lot`, `floor`, `parking_spot`, `vehicle`, `tariff`, and `parking_ticket`. Partial unique indexes stop a vehicle
or a spot from having two active tickets.

### Spot allocation
- Spot sizes are ordered SMALL < MEDIUM < LARGE. A motorcycle needs SMALL, a car MEDIUM, and a bus LARGE, and any vehicle can use a bigger spot if its own size is full.
- Each size has a **min-heap of free spots** ordered by floor, then spot number. Check-in pops from the best-fit heap first and falls back to larger sizes, so allocation is `O(log n)` and always picks the nearest spot.
- Check-out pushes the spot back into its heap, so freed lower spots are reused first.

### Fee calculation
- 15 free minutes, then billed per started hour.
- Hourly rates: motorcycle 20, car 50, bus 120 (INR).
- Daily caps: 150, 400, 1000. Stays longer than a day are billed per full day plus the capped remainder.
- Rates live in one tariff object (`FeeCalculator`), matching the `tariff` table.

### Concurrency
- All check-ins and check-outs go through a promise-based **mutex**, so a spot can't be given to two vehicles even when steps await I/O. The test fires 50 check-ins at 20 spots and checks that exactly 20 succeed, each on a different spot.
- The same plate can't check in twice.
- With a database, the SQL in `schema.sql` uses `SELECT ... FOR UPDATE SKIP LOCKED` inside a transaction, and the unique indexes enforce the same rules across many server instances.

### Real-time availability
`ParkingLot` emits a `change` event on every check-in and check-out. `/availability/stream` forwards those events to clients over Server-Sent Events, for example to a display board at the entrance.
