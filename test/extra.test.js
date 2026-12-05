const tap = require('tap');
const supertest = require('supertest');
const app = require('../app');
const server = supertest(app);

const user = { name: 'Lois Lane', email: 'lois@dailyplanet.com', password: 'Sup3rSecret', preferences: ['politics'] };
let token = '';

tap.test('duplicate signup is rejected', async (t) => {
  t.equal((await server.post('/users/signup').send(user)).status, 200);
  t.equal((await server.post('/users/signup').send(user)).status, 409);
});

tap.test('login and invalid preferences update', async (t) => {
  token = (await server.post('/users/login').send({ email: user.email, password: user.password })).body.token;
  const res = await server.put('/users/preferences').set('Authorization', `Bearer ${token}`).send({ preferences: 'tech' });
  t.equal(res.status, 400);
});

tap.test('invalid token is rejected', async (t) => {
  t.equal((await server.get('/news').set('Authorization', 'Bearer nope')).status, 401);
});

tap.test('favorites and read lists start empty', async (t) => {
  const fav = await server.get('/news/favorites').set('Authorization', `Bearer ${token}`);
  t.equal(fav.status, 200);
  t.same(fav.body.news, []);
  const missing = await server.post('/news/unknown/favorite').set('Authorization', `Bearer ${token}`);
  t.equal(missing.status, 404);
});

tap.test('health', async (t) => {
  t.equal((await server.get('/health')).status, 200);
});

tap.teardown(() => process.exit(0));
