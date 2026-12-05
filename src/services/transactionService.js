const crypto = require('crypto');
const store = require('./fileStore');
const { categorize } = require('./categorizer');
const { NotFoundError } = require('../utils/errors');

const COLLECTION = 'transactions';
let onChange = () => {};
const setOnChange = (fn) => { onChange = fn; };

async function create(userId, input) {
  const all = await store.read(COLLECTION);
  const now = new Date().toISOString();
  const tx = {
    id: crypto.randomUUID(),
    userId,
    type: input.type,
    amount: Math.round(input.amount * 100) / 100,
    description: input.description || '',
    category: input.category || categorize(input.description, input.type),
    autoCategorized: !input.category,
    date: input.date || now.slice(0, 10),
    createdAt: now,
    updatedAt: now,
  };
  all.push(tx);
  await store.write(COLLECTION, all);
  onChange(userId, tx);
  return tx;
}

async function list(userId, { type, category, from, to, sort = 'desc' } = {}) {
  let items = (await store.read(COLLECTION)).filter((t) => t.userId === userId);
  if (type) items = items.filter((t) => t.type === type);
  if (category) items = items.filter((t) => t.category === category);
  if (from) items = items.filter((t) => t.date >= from);
  if (to) items = items.filter((t) => t.date <= to);
  items.sort((a, b) => (sort === 'asc' ? 1 : -1) * a.date.localeCompare(b.date));
  return items;
}

async function get(userId, id) {
  const tx = (await store.read(COLLECTION)).find((t) => t.id === id && t.userId === userId);
  if (!tx) throw new NotFoundError('Transaction');
  return tx;
}

async function update(userId, id, changes) {
  const all = await store.read(COLLECTION);
  const tx = all.find((t) => t.id === id && t.userId === userId);
  if (!tx) throw new NotFoundError('Transaction');
  for (const k of ['type', 'amount', 'category', 'date', 'description']) if (changes[k] !== undefined) tx[k] = changes[k];
  if (changes.category) tx.autoCategorized = false;
  tx.updatedAt = new Date().toISOString();
  await store.write(COLLECTION, all);
  onChange(userId, tx);
  return tx;
}

async function remove(userId, id) {
  const all = await store.read(COLLECTION);
  const idx = all.findIndex((t) => t.id === id && t.userId === userId);
  if (idx === -1) throw new NotFoundError('Transaction');
  const [tx] = all.splice(idx, 1);
  await store.write(COLLECTION, all);
  onChange(userId, tx);
}

module.exports = { create, list, get, update, remove, setOnChange };
