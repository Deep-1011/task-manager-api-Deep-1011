const service = require('../services/budgetService');
exports.upsert = async (req, res) => res.json({ budget: await service.upsert(req.userId, req.body) });
exports.list = async (req, res) => res.json({ budgets: await service.list(req.userId) });
