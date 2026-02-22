const rateLimit = require('express-rate-limit');

/**
 * Create a reusable rate-limiter middleware.
 *
 * @param {number} windowMinutes - Time window in minutes
 * @param {number} maxRequests   - Max requests per window
 * @param {string} [message]     - Custom error message
 * @returns {Function} Express middleware
 */
const createRateLimiter = (windowMinutes, maxRequests, message) => {
    return rateLimit({
        windowMs: windowMinutes * 60 * 1000,
        max: maxRequests,
        standardHeaders: true,
        legacyHeaders: false,
        message: {
            success: false,
            error: message || `Too many requests. Try again after ${windowMinutes} minutes.`,
        },
    });
};

// Pre-built limiter for session creation: 5 requests per 15 minutes
const sessionCreateLimiter = createRateLimiter(
    15,
    5,
    'Too many sessions created. Please try again after 15 minutes.'
);

module.exports = { createRateLimiter, sessionCreateLimiter };
