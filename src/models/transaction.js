const TYPES = ['income', 'expense'];
const CATEGORIES = ['salary', 'freelance', 'investment', 'food', 'transport', 'shopping', 'bills', 'rent', 'health', 'entertainment', 'education', 'travel', 'other'];
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function validate(input, { partial = false } = {}) {
  const errors = [];
  const has = (k) => input[k] !== undefined;
  if (!partial || has('type')) if (!TYPES.includes(input.type)) errors.push(`type must be one of ${TYPES.join(', ')}`);
  if (!partial || has('amount')) if (typeof input.amount !== 'number' || !(input.amount > 0)) errors.push('amount must be a positive number');
  if (has('category') && !CATEGORIES.includes(input.category)) errors.push(`category must be one of ${CATEGORIES.join(', ')}`);
  if (has('date') && (!DATE_RE.test(input.date) || Number.isNaN(Date.parse(input.date)))) errors.push('date must be YYYY-MM-DD');
  if (has('description') && typeof input.description !== 'string') errors.push('description must be a string');
  if (partial && !['type', 'amount', 'category', 'date', 'description'].some(has)) errors.push('nothing to update');
  return errors;
}
module.exports = { TYPES, CATEGORIES, validate };
