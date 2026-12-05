// In-memory user store. Each user: { id, name, email, passwordHash, preferences, read: Map, favorites: Map }
const users = new Map(); // email -> user
let nextId = 1;

function create({ name, email, passwordHash, preferences }) {
  const user = { id: nextId++, name, email, passwordHash, preferences, read: new Map(), favorites: new Map() };
  users.set(email, user);
  return user;
}
const findByEmail = (email) => users.get(email);
const findById = (id) => [...users.values()].find((u) => u.id === id);

module.exports = { create, findByEmail, findById };
