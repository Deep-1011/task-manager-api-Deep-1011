const tap = require('tap');
const { ParkingLot } = require('../src/domain/ParkingLot');
const { FeeCalculator } = require('../src/domain/FeeCalculator');

const at = (iso) => () => new Date(iso);

tap.test('fees', async (t) => {
  const f = new FeeCalculator();
  const start = '2026-01-01T10:00:00Z';
  t.equal(f.calculate('CAR', start, '2026-01-01T10:10:00Z').amount, 0, 'grace period');
  t.equal(f.calculate('CAR', start, '2026-01-01T10:20:00Z').amount, 50, 'first started hour');
  t.equal(f.calculate('CAR', start, '2026-01-01T12:30:00Z').amount, 150, '3 started hours');
  t.equal(f.calculate('CAR', start, '2026-01-01T22:00:00Z').amount, 400, 'daily cap');
  t.equal(f.calculate('CAR', start, '2026-01-02T11:00:00Z').amount, 450, '1 day + 1 hour');
  t.equal(f.calculate('MOTORCYCLE', start, '2026-01-01T12:00:00Z').amount, 40);
  t.equal(f.calculate('BUS', start, '2026-01-01T11:00:00Z').amount, 120);
});

tap.test('best-fit allocation and fallback to larger spots', async (t) => {
  const lot = new ParkingLot({ floors: [{ SMALL: 1, MEDIUM: 1, LARGE: 1 }] });
  t.equal((await lot.checkIn({ plate: 'M1', vehicleType: 'MOTORCYCLE' })).spotSize, 'SMALL');
  t.equal((await lot.checkIn({ plate: 'M2', vehicleType: 'MOTORCYCLE' })).spotSize, 'MEDIUM', 'falls back to medium');
  t.equal((await lot.checkIn({ plate: 'C1', vehicleType: 'CAR' })).spotSize, 'LARGE');
  await t.rejects(lot.checkIn({ plate: 'B1', vehicleType: 'BUS' }), { status: 409 });
});

tap.test('nearest floor first', async (t) => {
  const lot = new ParkingLot({ floors: [{ MEDIUM: 1 }, { MEDIUM: 1 }] });
  t.equal((await lot.checkIn({ plate: 'A', vehicleType: 'CAR' })).floor, 0);
  t.equal((await lot.checkIn({ plate: 'B', vehicleType: 'CAR' })).floor, 1);
  await lot.checkOut({ plate: 'A' });
  t.equal((await lot.checkIn({ plate: 'C', vehicleType: 'CAR' })).floor, 0, 'freed lower spot is reused');
});

tap.test('check-out computes fee and frees the spot', async (t) => {
  let now = new Date('2026-01-01T09:00:00Z');
  const lot = new ParkingLot({ floors: [{ MEDIUM: 1 }], clock: () => now });
  const ticket = await lot.checkIn({ plate: 'ka01ab1234', vehicleType: 'CAR' });
  t.equal(ticket.plate, 'KA01AB1234');
  await t.rejects(lot.checkIn({ plate: 'KA01AB1234', vehicleType: 'CAR' }), { status: 409 }, 'same car twice');
  now = new Date('2026-01-01T11:05:00Z');
  const done = await lot.checkOut({ ticketId: ticket.id });
  t.equal(done.fee.amount, 150);
  t.equal(lot.availability().bySize.MEDIUM.free, 1);
  await t.rejects(lot.checkOut({ ticketId: ticket.id }), { status: 409 });
});

tap.test('concurrent check-ins never double-book a spot', async (t) => {
  const lot = new ParkingLot({ floors: [{ MEDIUM: 10 }, { MEDIUM: 10 }] });
  const results = await Promise.allSettled(
    Array.from({ length: 50 }, (_, i) => lot.checkIn({ plate: `CAR${i}`, vehicleType: 'CAR' })),
  );
  const ok = results.filter((r) => r.status === 'fulfilled').map((r) => r.value);
  t.equal(ok.length, 20, 'exactly as many as spots');
  t.equal(new Set(ok.map((x) => x.spotId)).size, 20, 'all spots distinct');
  t.equal(results.filter((r) => r.status === 'rejected').length, 30);
});

tap.test('change events for real-time updates', async (t) => {
  const lot = new ParkingLot({ floors: [{ SMALL: 2 }] });
  const events = [];
  lot.on('change', (e) => events.push(e));
  await lot.checkIn({ plate: 'X', vehicleType: 'MOTORCYCLE' });
  await lot.checkOut({ plate: 'X' });
  t.same(events.map((e) => e.type), ['CHECK_IN', 'CHECK_OUT']);
  t.equal(events[0].availability.bySize.SMALL.free, 1);
});
