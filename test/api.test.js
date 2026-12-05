const tap = require('tap');
const supertest = require('supertest');
const { createApp } = require('../src/app');
const { ParkingLot } = require('../src/domain/ParkingLot');

const server = createApp(new ParkingLot({ floors: [{ SMALL: 1, MEDIUM: 2, LARGE: 1 }] })).listen(0);
const api = supertest(server);
tap.teardown(() => server.close());

tap.test('check-in / lookup / check-out over HTTP', async (t) => {
  t.equal((await api.post('/check-in').send({ plate: 'X', vehicleType: 'TRUCK' })).status, 400);
  const r = await api.post('/check-in').send({ plate: 'MH12AB0001', vehicleType: 'CAR' });
  t.equal(r.status, 201);
  t.equal((await api.get('/vehicles/mh12ab0001')).body.ticket.id, r.body.ticket.id);
  const a = await api.get('/availability');
  t.equal(a.body.bySize.MEDIUM.free, 1);
  const out = await api.post('/check-out').send({ ticketId: r.body.ticket.id });
  t.equal(out.status, 200); t.equal(out.body.ticket.status, 'COMPLETED');
  t.equal((await api.post('/check-out').send({ ticketId: 'nope' })).status, 404);
  t.equal((await api.get('/spots?free=true')).body.spots.length, 4);
});

tap.test('parallel HTTP check-ins', async (t) => {
  const res = await Promise.all(['A', 'B', 'C', 'D'].map((p) => api.post('/check-in').send({ plate: p, vehicleType: 'CAR' })));
  t.same(res.map((r) => r.status).sort(), [201, 201, 201, 409], 'two medium + one large, then full');
});
