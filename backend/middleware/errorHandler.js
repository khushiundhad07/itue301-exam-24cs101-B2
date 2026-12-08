// Global error handler (registered last). Never sends the stack trace.
// It must keep 4 parameters so Express treats it as an error handler.
function errorHandler(err, req, res, next) {
  console.error('[ERROR]', err.message);
  res.status(500).json({ success: false, message: 'Internal server error' });
}

module.exports = errorHandler;
