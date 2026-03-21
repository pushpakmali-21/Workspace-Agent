require('dotenv').config(); // Loads .env from project root (cwd when run via npm scripts)
const http = require('http');
const { Server: SocketIOServer } = require('socket.io');
const app = require('./app');
const connectDB = require('../config/db');
const logger = require('../utils/logger');
const { port: PORT, nodeEnv: NODE_ENV, corsOrigin } = require('../config/env');


const startServer = async () => {
    try {
        await connectDB();

        // Create HTTP server from Express app
        const httpServer = http.createServer(app);

        // Initialize Socket.io with CORS configuration
        const io = new SocketIOServer(httpServer, {
            cors: {
                origin: corsOrigin || '*',
                methods: ['GET', 'POST']
            }
        });

        // Share Socket.io instance with Express app for access via req.app.get('io')
        app.set('io', io);

        // Load socket event handlers
        require('../socket/signaling')(io);

        // Listen on HTTP server instead of app
        httpServer.listen(PORT, () => {
            logger.info(`🚀 Server running in ${NODE_ENV} mode on port ${PORT}`);
        });

        return httpServer; // Return for potential graceful shutdown handling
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
