const logger = require('../utils/logger');

/**
 * Middleware to handle 404 Not Found errors.
 */
const notFound = (req, res, next) => {
    const error = new Error(`Route not found: ${req.originalUrl}`);
    res.status(404);
    next(error);
};

/**
 * Global error handling middleware.
 * Must have 4 parameters for Express to recognize it as an error handler.
 * The `next` parameter is required by Express even if unused.
 */
const errorHandler = (err, req, res, next) => {
    let statusCode = res.statusCode !== 200 ? res.statusCode : 500;
    let message = err.message;

    // BUG FIX: Mongoose CastError — invalid ObjectId (e.g. GET /users/abc)
    // Previously returned a raw 500. Now returns a clean 400.
    if (err.name === 'CastError' && err.kind === 'ObjectId') {
        statusCode = 400;
        message = `Invalid ID format: '${err.value}'.`;
    }

    // BUG FIX: Mongoose duplicate key error (e.g. duplicate email on register)
    // Previously returned a raw 500 with an internal Mongoose message.
    if (err.code === 11000) {
        statusCode = 400;
        const field = Object.keys(err.keyValue || {})[0] || 'field';
        message = `Duplicate value for '${field}'. Please use a different value.`;
    }

    // Mongoose validation errors (missing required fields, regex mismatches, etc.)
    if (err.name === 'ValidationError') {
        statusCode = 400;
        message = Object.values(err.errors).map((e) => e.message).join(', ');
    }

    logger.error(`[${req.method}] ${req.path} >> StatusCode:: ${statusCode}, Message:: ${message}`);

    res.status(statusCode).json({
        success: false,
        message,
        stack: process.env.NODE_ENV === 'production' ? undefined : err.stack,
    });
};

module.exports = { notFound, errorHandler };

