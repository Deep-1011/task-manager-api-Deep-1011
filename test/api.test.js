process.env.NODE_ENV = 'test';
const tap = require('tap');
const supertest = require('supertest');
const app = require('../app');
const { sentLog } = require('../src/services/email');
const api = supertest(app);

const organizer = { name: 'Olivia Org', email: 'olivia@example.com', password: 'secret123', role: 'organizer' };
const attendee = { name: 'Arjun Attendee', email: 'arjun@example.com', password: 'secret123' };
const other = { name: 'Omar Org', email: 'omar@example.com', password: 'secret123', role: 'organizer' };
const tokens = {};
let eventId;
const auth = (who) => ({ Authorization: `Bearer ${tokens[who]}` });

tap.test('register users', async (t) => {
  for (const u of [organizer, attendee, other]) t.equal((await api.post('/register').send(u)).status, 201);
  t.equal((await api.post('/register').send(attendee)).status, 409, 'duplicate email');
  t.equal((await api.post('/register').send({ email: 'bad' })).status, 400, 'validation');
});

tap.test('login', async (t) => {
  for (const [k, u] of [['org', organizer], ['att', attendee], ['other', other]]) {
    const r = await api.post('/login').send({ email: u.email, password: u.password });
    t.equal(r.status, 200); tokens[k] = r.body.token;
  }
  t.equal((await api.post('/login').send({ email: organizer.email, password: 'wrong' })).status, 401);
});

tap.test('events need auth', async (t) => {
  t.equal((await api.get('/events')).status, 401);
});

tap.test('organizer creates an event', async (t) => {
  const r = await api.post('/events').set(auth('org')).send({ title: 'Node Summit', description: 'Talks', date: '2030-05-01', time: '18:30' });
  t.equal(r.status, 201); eventId = r.body.event.id;
  t.equal((await api.post('/events').set(auth('org')).send({ title: 'x', date: 'tomorrow' })).status, 400);
});

tap.test('attendee cannot create events', async (t) => {
  t.equal((await api.post('/events').set(auth('att')).send({ title: 'x', description: 'y', date: '2030-01-01', time: '10:00' })).status, 403);
});

tap.test('only the owner can update or delete', async (t) => {
  t.equal((await api.put(`/events/${eventId}`).set(auth('other')).send({ title: 'Hijack' })).status, 403);
  const r = await api.put(`/events/${eventId}`).set(auth('org')).send({ title: 'Node Summit 2030' });
  t.equal(r.status, 200); t.equal(r.body.event.title, 'Node Summit 2030');
});

tap.test('attendee registers and gets an email', async (t) => {
  const r = await api.post(`/events/${eventId}/register`).set(auth('att'));
  t.equal(r.status, 201); t.equal(r.body.emailSent, true);
  t.ok(sentLog.some((m) => m.to === attendee.email && m.subject.includes('Node Summit 2030')));
  t.equal((await api.post(`/events/${eventId}/register`).set(auth('att'))).status, 409, 'no double registration');
});

tap.test('participants and my registrations', async (t) => {
  const p = await api.get(`/events/${eventId}/participants`).set(auth('org'));
  t.equal(p.status, 200); t.equal(p.body.participants.length, 1);
  const me = await api.get('/me').set(auth('att'));
  t.equal(me.body.registrations[0].id, eventId);
});

tap.test('unregister and delete', async (t) => {
  t.equal((await api.delete(`/events/${eventId}/register`).set(auth('att'))).status, 204);
  t.equal((await api.delete(`/events/${eventId}`).set(auth('org'))).status, 204);
  t.equal((await api.get(`/events/${eventId}`).set(auth('org'))).status, 404);
});

tap.teardown(() => process.exit(0));
