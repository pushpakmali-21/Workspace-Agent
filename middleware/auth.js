const jwt = require('jsonwebtoken');
const asyncHandler = require('../utils/asyncHandler');
const User = require('../models/User');

/**
 * Middleware to protect routes — verifies JWT and attaches user to request.
 */
const protect = asyncHandler(async (req, res, next) => {
    let token;

    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
        token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
        res.status(401);
        throw new Error('Not authorized, no token provided.');
    }

    // BUG FIX: jwt.verify() throws JsonWebTokenError / TokenExpiredError for
    // invalid or expired tokens. Without try/catch this was an unhandled crash.
    let decoded;
    try {
        decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (_err) { // eslint-disable-line no-unused-vars
        res.status(401);
        throw new Error('Not authorized, token is invalid or expired.');
    }

    req.user = await User.findById(decoded.id).select('-password');

    if (!req.user) {
        res.status(401);
        throw new Error('Not authorized, user not found.');
    }

    // BUG FIX: isActive field exists on User model but was never enforced here.
    // A deactivated user with a still-valid JWT could access protected routes.
    if (!req.user.isActive) {
        res.status(403);
        throw new Error('Your account has been deactivated. Please contact support.');
    }

    next();
});

/**
 * Middleware to restrict access to specific roles.
 * @param {...string} roles - Allowed roles (e.g., 'admin', 'manager')
 */
// BUG FIX: Plain (non-async) middleware does NOT have its synchronous throws
// caught by asyncHandler. Use next(error) to pass errors to the global handler.
const authorize = (...roles) => (req, res, next) => {
    if (!roles.includes(req.user.role)) {
        res.status(403);
        return next(new Error(`Role '${req.user.role}' is not authorized to access this resource.`));
    }
    next();
};

module.exports = { protect, authorize };
