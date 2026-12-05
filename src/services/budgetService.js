const store = require('./fileStore');

// One budget per user per month: { userId, month: 'YYYY-MM', monthlyGoal, savingsTarget }
async function upsert(userId, { month, monthlyGoal, savingsTarget }) {
  const all = await store.read('budgets');
  let b = all.find((x) => x.userId === userId && x.month === month);
  if (!b) { b = { userId, month }; all.push(b); }
  Object.assign(b, { monthlyGoal, savingsTarget, updatedAt: new Date().toISOString() });
  await store.write('budgets', all);
  return b;
}
async function list(userId) {
  return (await store.read('budgets')).filter((b) => b.userId === userId).sort((a, b) => b.month.localeCompare(a.month));
}
async function get(userId, month) {
  return (await store.read('budgets')).find((b) => b.userId === userId && b.month === month) || null;
}
module.exports = { upsert, list, get };
