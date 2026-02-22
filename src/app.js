const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const { notFound, errorHandler } = require('../middleware/errorHandler');
const { corsOrigin, nodeEnv } = require('../config/env');
const startSessionCleanup = require('../utils/sessionCleanup');

// --- Route Imports ---
const apiRoutes = require('../routes');

const app = express();

// --- Core Middleware ---
app.use(helmet()); // Security headers
app.use(cors({ origin: corsOrigin }));
app.use(morgan(nodeEnv === 'production' ? 'combined' : 'dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// --- Health Check ---
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'OK', timestamp: new Date().toISOString() });
});

// --- API Routes ---
app.use('/api/v1', apiRoutes);

// --- Error Handling ---
app.use(notFound);
app.use(errorHandler);

// --- Background Jobs ---
startSessionCleanup();

module.exports = app;
