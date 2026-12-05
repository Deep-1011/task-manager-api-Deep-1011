const db = require('../store/db');
const email = require('../services/email');
const { HttpError } = require('../middleware/errors');

const view = (e) => ({ ...e, participants: [...e.participants], participantCount: e.participants.size });

function load(id) {
  const event = db.events.get(Number(id));
  if (!event) throw new HttpError(404, 'Event not found');
  return event;
}
function assertOwner(event, user) {
  if (event.organizerId !== user.id) throw new HttpError(403, 'Only the organizer of this event can change it');
}

exports.list = (req, res) => {
  let events = [...db.events.values()];
  if (req.query.upcoming === 'true') {
    const today = new Date().toISOString().slice(0, 10);
    events = events.filter((e) => e.date >= today);
  }
  events.sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`));
  res.json({ events: events.map(view) });
};

exports.get = (req, res) => res.json({ event: view(load(req.params.id)) });

exports.create = (req, res) => {
  const { title, description, date, time } = req.body;
  const now = new Date().toISOString();
  const event = { id: db.seq.event++, title: title.trim(), description, date, time, organizerId: req.user.id, participants: new Set(), createdAt: now, updatedAt: now };
  db.events.set(event.id, event);
  res.status(201).json({ event: view(event) });
};

exports.update = (req, res) => {
  const event = load(req.params.id);
  assertOwner(event, req.user);
  for (const k of ['title', 'description', 'date', 'time']) if (req.body[k] !== undefined) event[k] = req.body[k];
  event.updatedAt = new Date().toISOString();
  res.json({ event: view(event) });
};

exports.remove = (req, res) => {
  const event = load(req.params.id);
  assertOwner(event, req.user);
  db.events.delete(event.id);
  res.status(204).end();
};

exports.register = async (req, res) => {
  const event = load(req.params.id);
  if (event.participants.has(req.user.id)) throw new HttpError(409, 'Already registered for this event');
  event.participants.add(req.user.id);
  // Await the confirmation so the client knows it was sent; report but don't fail if it can't be.
  let emailSent = true;
  try {
    await email.send({
      to: req.user.email,
      subject: `You're registered: ${event.title}`,
      text: `Hi ${req.user.name},\n\nYou are registered for "${event.title}" on ${event.date} at ${event.time}.\n\n${event.description}`,
    });
  } catch (e) {
    emailSent = false;
    console.error('registration email failed', e.message);
  }
  res.status(201).json({ message: 'Registered for event', eventId: event.id, emailSent });
};

exports.unregister = (req, res) => {
  const event = load(req.params.id);
  if (!event.participants.delete(req.user.id)) throw new HttpError(404, 'You are not registered for this event');
  res.status(204).end();
};

exports.participants = (req, res) => {
  const event = load(req.params.id);
  assertOwner(event, req.user);
  const people = [...event.participants].map((id) => db.users.get(id)).filter(Boolean).map(({ id, name, email: e }) => ({ id, name, email: e }));
  res.json({ participants: people });
};
