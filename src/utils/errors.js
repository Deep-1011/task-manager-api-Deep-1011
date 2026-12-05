class AppError extends Error {
  constructor(message, status = 500, details) { super(message); this.name = this.constructor.name; this.status = status; this.details = details; }
}
class ValidationError extends AppError { constructor(details) { super('Validation failed', 400, details); } }
class NotFoundError extends AppError { constructor(what = 'Resource') { super(`${what} not found`, 404); } }
class UnauthorizedError extends AppError { constructor(msg = 'Authentication required') { super(msg, 401); } }
class ConflictError extends AppError { constructor(msg) { super(msg, 409); } }
module.exports = { AppError, ValidationError, NotFoundError, UnauthorizedError, ConflictError };
