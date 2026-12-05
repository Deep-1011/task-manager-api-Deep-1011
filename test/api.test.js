const os = require('os');
const path = require('path');
const fs = require('fs');
process.env.NODE_ENV = 'test';
process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'finedge-'));

const tap = require('tap');
const supertest = require('supertest');
const app = require('../src/app');
const api = supertest(app);

let token; let txId;
const auth = () => ({ Authorization: `Bearer ${token}` });

tap.test('health', async (t) => t.equal((await api.get('/health')).status, 200));

tap.test('register and login', async (t) => {
  const r = await api.post('/users').send({ name: 'Deep', email: 'deep@example.com', password: 'secret123' });
  t.equal(r.status, 201); t.notOk(r.body.user.passwordHash, 'hash not exposed');
  t.equal((await api.post('/users').send({ name: 'Deep', email: 'deep@example.com', password: 'secret123' })).status, 409);
  t.equal((await api.post('/users').send({ email: 'x' })).status, 400);
  const l = await api.post('/users/login').send({ email: 'deep@example.com', password: 'secret123' });
  t.equal(l.status, 200); token = l.body.token;
  t.equal((await api.post('/users/login').send({ email: 'deep@example.com', password: 'nope' })).status, 401);
});

tap.test('auth required', async (t) => t.equal((await api.get('/transactions')).status, 401));

tap.test('create transactions with validation and auto-categorization', async (t) => {
  t.equal((await api.post('/transactions').set(auth()).send({ type: 'gift', amount: -5 })).status, 400);
  const salary = await api.post('/transactions').set(auth()).send({ type: 'income', amount: 50000, description: 'Monthly salary', date: '2026-11-01' });
  t.equal(salary.status, 201); t.equal(salary.body.transaction.category, 'salary');
  const food = await api.post('/transactions').set(auth()).send({ type: 'expense', amount: 12000, description: 'Zomato dinners', date: '2026-11-05' });
  t.equal(food.body.transaction.category, 'food'); t.equal(food.body.transaction.autoCategorized, true);
  const rent = await api.post('/transactions').set(auth()).send({ type: 'expense', amount: 20000, category: 'rent', date: '2026-11-02' });
  txId = rent.body.transaction.id;
  await api.post('/transactions').set(auth()).send({ type: 'expense', amount: 1500, description: 'Uber rides', date: '2026-10-20' });
});

tap.test('list, filter, get', async (t) => {
  const all = await api.get('/transactions').set(auth());
  t.equal(all.body.count, 4);
  const food = await api.get('/transactions?category=food').set(auth());
  t.equal(food.body.count, 1);
  const nov = await api.get('/transactions?from=2026-11-01&to=2026-11-30').set(auth());
  t.equal(nov.body.count, 3);
  t.equal((await api.get(`/transactions/${txId}`).set(auth())).status, 200);
  t.equal((await api.get('/transactions/does-not-exist').set(auth())).status, 404);
});

tap.test('summary is cached and invalidated on change', async (t) => {
  const s1 = await api.get('/summary').set(auth());
  t.equal(s1.status, 200);
  t.same([s1.body.income, s1.body.expenses, s1.body.balance], [50000, 33500, 16500]);
  t.equal(s1.body.cached, false);
  t.equal((await api.get('/summary').set(auth())).body.cached, true);
  await api.patch(`/transactions/${txId}`).set(auth()).send({ amount: 18000 });
  const s3 = await api.get('/summary').set(auth());
  t.equal(s3.body.cached, false); t.equal(s3.body.expenses, 31500);
  t.equal(s3.body.monthlyTrends.length, 2);
});

tap.test('budget and tips', async (t) => {
  t.equal((await api.put('/budgets').set(auth()).send({ month: '2026-11', monthlyGoal: 25000, savingsTarget: 20000 })).status, 200);
  const s = await api.get('/summary?month=2026-11').set(auth());
  t.equal(s.body.budget.remaining, -5000);
  t.equal(s.body.budget.savingsOnTrack, true, 'saved 20000 of 20000 target');
  t.ok(s.body.tips.some((x) => x.includes('over your monthly spending goal')));
});

tap.test('delete', async (t) => {
  t.equal((await api.delete(`/transactions/${txId}`).set(auth())).status, 204);
  t.equal((await api.get(`/transactions/${txId}`).set(auth())).status, 404);
});

tap.test('data is persisted to JSON files', async (t) => {
  const saved = JSON.parse(fs.readFileSync(path.join(process.env.DATA_DIR, 'transactions.json'), 'utf8'));
  t.equal(saved.length, 3);
});

tap.test('rate limiter', async (t) => {
  const rateLimiter = require('../src/middleware/rateLimiter');
  const express = require('express');
  const { errorHandler } = require('../src/middleware/errorHandler');
  const mini = express().use(rateLimiter({ windowMs: 1000, max: 2 })).get('/', (q, s) => s.send('ok')).use(errorHandler);
  const m = supertest(mini);
  await m.get('/'); await m.get('/');
  t.equal((await m.get('/')).status, 429);
});

tap.teardown(() => process.exit(0));
