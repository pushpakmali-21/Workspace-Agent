require('dotenv').config(); // Loads .env from project root (cwd when run via npm scripts)
const app = require('./app');
const connectDB = require('../config/db');
const logger = require('../utils/logger');
const { port: PORT, nodeEnv: NODE_ENV } = require('../config/env');


const startServer = async () => {
    try {
        await connectDB();
        app.listen(PORT, () => {
            logger.info(`🚀 Server running in ${NODE_ENV} mode on port ${PORT}`);
        });
    } catch (error) {
        logger.error('Failed to start server:', error);
        process.exit(1);
    }
};

// Handle unhandled rejections
process.on('unhandledRejection', (err) => {
    logger.error('UNHANDLED REJECTION:', err.message);
    process.exit(1);
});

// Handle uncaught exceptions
process.on('uncaughtException', (err) => {
    logger.error('UNCAUGHT EXCEPTION:', err.message);
    process.exit(1);
});

startServer();
