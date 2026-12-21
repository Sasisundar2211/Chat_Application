// Wraps async route handlers so rejected promises reach the Express
// error handler instead of becoming unhandled rejections (Express 4
// does not catch async errors automatically).
module.exports = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);
