const express = require('express');
const { ParkingLot, ParkingError } = require('./domain/ParkingLot');

const DEFAULT_LAYOUT = [
  { SMALL: 10, MEDIUM: 20, LARGE: 2 },
  { SMALL: 10, MEDIUM: 20, LARGE: 2 },
  { SMALL: 5, MEDIUM: 25, LARGE: 0 },
];

function createApp(lot = new ParkingLot({ floors: DEFAULT_LAYOUT })) {
  const app = express();
  app.use(express.json());
  app.locals.lot = lot;
  const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res)).catch(next);

  app.get('/health', (req, res) => res.json({ status: 'ok' }));

  app.post('/check-in', wrap(async (req, res) => res.status(201).json({ ticket: await lot.checkIn(req.body || {}) })));
  app.post('/check-out', wrap(async (req, res) => res.json({ ticket: await lot.checkOut(req.body || {}) })));

  app.get('/tickets/:id', (req, res) => {
    const t = lot.tickets.get(req.params.id);
    return t ? res.json({ ticket: t }) : res.status(404).json({ error: 'Ticket not found' });
  });
  app.get('/vehicles/:plate', (req, res) => {
    const t = lot.activeByPlate.get(req.params.plate.toUpperCase());
    return t ? res.json({ ticket: t }) : res.status(404).json({ error: 'Vehicle is not parked here' });
  });

  app.get('/availability', (req, res) => res.json(lot.availability()));

  // Real-time availability with Server-Sent Events.
  app.get('/availability/stream', (req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
    const send = (payload) => res.write(`data: ${JSON.stringify(payload)}\n\n`);
    send({ type: 'SNAPSHOT', availability: lot.availability() });
    const onChange = ({ type, availability }) => send({ type, availability });
    lot.on('change', onChange);
    req.on('close', () => lot.off('change', onChange));
  });

  app.get('/spots', (req, res) => {
    let spots = [...lot.spots.values()];
    if (req.query.floor !== undefined) spots = spots.filter((s) => s.floor === Number(req.query.floor));
    if (req.query.free === 'true') spots = spots.filter((s) => !s.occupiedBy);
    res.json({ spots });
  });

  app.use((req, res) => res.status(404).json({ error: 'Route not found' }));
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    if (err instanceof ParkingError) return res.status(err.status).json({ error: err.message });
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  });
  return app;
}

module.exports = { createApp, DEFAULT_LAYOUT };
