// Keyword-based auto-categorization for expenses without a category.
const RULES = {
  food: ['swiggy', 'zomato', 'restaurant', 'cafe', 'coffee', 'grocery', 'groceries', 'pizza', 'lunch', 'dinner', 'breakfast'],
  transport: ['uber', 'ola', 'metro', 'bus', 'fuel', 'petrol', 'diesel', 'cab', 'taxi', 'parking'],
  shopping: ['amazon', 'flipkart', 'myntra', 'clothes', 'shoes', 'mall'],
  bills: ['electricity', 'water bill', 'internet', 'wifi', 'phone', 'mobile recharge', 'gas bill'],
  rent: ['rent', 'landlord'],
  health: ['pharmacy', 'medicine', 'doctor', 'hospital', 'gym', 'clinic'],
  entertainment: ['netflix', 'spotify', 'movie', 'cinema', 'concert', 'prime video', 'hotstar'],
  education: ['course', 'udemy', 'book', 'tuition', 'airtribe', 'college fee'],
  travel: ['flight', 'hotel', 'airbnb', 'train', 'irctc', 'trip'],
  salary: ['salary', 'payroll', 'paycheck'],
  freelance: ['freelance', 'client payment', 'invoice'],
  investment: ['dividend', 'interest', 'mutual fund', 'stocks', 'sip'],
};

function categorize(description = '', type = 'expense') {
  const text = description.toLowerCase();
  for (const [category, words] of Object.entries(RULES)) {
    if (words.some((w) => text.includes(w))) {
      const incomeCat = ['salary', 'freelance', 'investment'].includes(category);
      if ((type === 'income') === incomeCat) return category;
    }
  }
  return 'other';
}
module.exports = { categorize };
