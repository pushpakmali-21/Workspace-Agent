/**
 * Wraps async route handlers to catch errors and pass them to Express's
 * next() error handler, eliminating repetitive try/catch blocks.
 *
 * @param {Function} fn - An async express route handler function
 * @returns {Function} Express middleware function
 */
const asyncHandler = (fn) => (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
};

module.exports = asyncHandler;
