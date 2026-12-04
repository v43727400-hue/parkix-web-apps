export class HttpError extends Error {
  constructor(status, message, code = undefined, details = undefined) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export const asyncHandler = (handler) => (req, res, next) =>
  Promise.resolve(handler(req, res, next)).catch(next);

export function notFoundHandler(req, res) {
  res.status(404).json({ message: `Route ${req.method} ${req.originalUrl} was not found.` });
}

export function errorHandler(error, req, res, _next) {
  const status = Number(error.status) || 500;
  if (status >= 500) {
    console.error('[parkix] unhandled error:', error);
  }
  res.status(status).json({
    message: status >= 500 ? 'An unexpected server error occurred.' : error.message,
    code: error.code || undefined,
    details: error.details || undefined,
  });
}
