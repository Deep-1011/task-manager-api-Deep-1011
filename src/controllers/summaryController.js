const service = require('../services/summaryService');
exports.get = async (req, res) => res.json(await service.summary(req.userId, req.query));
