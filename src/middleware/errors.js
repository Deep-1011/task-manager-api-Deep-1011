class HttpError extends Error {
  constructor(status, message, details) { super(message); this.status = status; this.details = details; }
}
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  const status = err.status || 500;
  if (status === 500) console.error(err);
  const body = { error: status === 500 ? 'Internal server error' : err.message };
  if (err.details) body.details = err.details;
  res.status(status).json(body);
}
const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
module.exports = { HttpError, errorHandler, asyncHandler };
