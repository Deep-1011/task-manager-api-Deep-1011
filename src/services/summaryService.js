const transactions = require('./transactionService');
const budgets = require('./budgetService');
const CacheService = require('./cache');
const { summaryCacheTtlMs } = require('../config');

const cache = new CacheService(summaryCacheTtlMs);
// Any change to a user's transactions drops their cached summaries.
transactions.setOnChange((userId) => cache.invalidate(`${userId}:`));

const round = (n) => Math.round(n * 100) / 100;

function totals(items) {
  const income = items.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const expenses = items.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
  return { income: round(income), expenses: round(expenses), balance: round(income - expenses) };
}

function byCategory(items) {
  const out = {};
  for (const t of items.filter((x) => x.type === 'expense')) out[t.category] = round((out[t.category] || 0) + t.amount);
  return Object.fromEntries(Object.entries(out).sort((a, b) => b[1] - a[1]));
}

function monthlyTrends(items) {
  const months = {};
  for (const t of items) {
    const m = t.date.slice(0, 7);
    months[m] = months[m] || [];
    months[m].push(t);
  }
  return Object.keys(months).sort().map((month) => ({ month, ...totals(months[month]) }));
}

function savingTips(items, budget) {
  const tips = [];
  const { income, expenses } = totals(items);
  const cats = byCategory(items);
  if (income > 0) {
    const rate = (income - expenses) / income;
    if (rate < 0.2) tips.push(`You are saving ${Math.round(rate * 100)}% of income. Aim for at least 20%.`);
    for (const [cat, amt] of Object.entries(cats)) {
      if (['food', 'shopping', 'entertainment'].includes(cat) && amt / income > 0.15) {
        tips.push(`${cat} is ${Math.round((amt / income) * 100)}% of income. Cutting it by a quarter saves ${round(amt * 0.25)}.`);
      }
    }
  }
  if (budget && budget.monthlyGoal && expenses > budget.monthlyGoal) {
    tips.push(`You are ${round(expenses - budget.monthlyGoal)} over your monthly spending goal of ${budget.monthlyGoal}.`);
  }
  if (!tips.length) tips.push('Spending looks healthy. Keep it up.');
  return tips;
}

async function summary(userId, { from, to, month } = {}) {
  if (month) { from = `${month}-01`; to = `${month}-31`; }
  const key = `${userId}:${from || ''}:${to || ''}`;
  const cached = cache.get(key);
  if (cached) return { ...cached, cached: true };

  const items = await transactions.list(userId, { from, to });
  const budget = month ? await budgets.get(userId, month) : null;
  const result = {
    period: { from: from || null, to: to || null },
    ...totals(items),
    transactionCount: items.length,
    expensesByCategory: byCategory(items),
    monthlyTrends: monthlyTrends(items),
    budget: budget && {
      month: budget.month,
      monthlyGoal: budget.monthlyGoal,
      savingsTarget: budget.savingsTarget,
      remaining: round(budget.monthlyGoal - totals(items).expenses),
      savingsOnTrack: totals(items).balance >= budget.savingsTarget,
    },
    tips: savingTips(items, budget),
  };
  cache.set(key, result);
  return { ...result, cached: false };
}

module.exports = { summary, cache };
