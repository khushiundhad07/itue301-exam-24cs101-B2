// Global error handler (registered last). Never sends the stack trace.
// It must keep 4 parameters so Express treats it as an error handler.
function errorHandler(err, req, res, next) {
  // Mongoose schema validation failed -> 400 with list of messages
  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ success: false, message: 'Validation failed', errors });
  }

  // Duplicate unique field (e.g. email) -> 409
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0];
    return res.status(409).json({ success: false, message: `${field} already exists` });
  }

  // Invalid ObjectId (e.g. /parcels/abc/cancel) -> 400
  if (err.name === 'CastError') {
    return res.status(400).json({ success: false, message: `Invalid ${err.path}: ${err.value}` });
  }

  // Malformed JSON body -> 400
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ success: false, message: 'Invalid JSON body' });
  }

  console.error('[ERROR]', err.message);
  res.status(500).json({ success: false, message: 'Internal server error' });
}

module.exports = errorHandler;
