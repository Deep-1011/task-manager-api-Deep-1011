const service = require('../services/transactionService');

exports.create = async (req, res) => res.status(201).json({ transaction: await service.create(req.userId, req.body) });
exports.list = async (req, res) => {
  const items = await service.list(req.userId, req.query);
  res.json({ count: items.length, transactions: items });
};
exports.get = async (req, res) => res.json({ transaction: await service.get(req.userId, req.params.id) });
exports.update = async (req, res) => res.json({ transaction: await service.update(req.userId, req.params.id, req.body) });
exports.remove = async (req, res) => { await service.remove(req.userId, req.params.id); res.status(204).end(); };
