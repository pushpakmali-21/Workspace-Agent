/**
 * socket/signaling.js
 * Main Socket.io signaling module.
 *
 * Wires all WebRTC relay event handlers and manages two shared data structures:
 *   - userSessions : Map<socketId, { userId, roomId, userName, joinedAt }>
 *   - rooms        : Map<roomId,   { users: Set<socketId>, createdAt }>
 *
 * Initialized in src/server.js via:
 *   require('../socket/signaling')(io);
 *
 * @param {import('socket.io').Server} io
 */

const logger = require('../utils/logger');
const EVENTS = require('./events');
const { registerConnectionHandlers, handleDisconnect } = require('./handlers/connectionHandler');
const { registerOfferHandler } = require('./handlers/offerHandler');
const { registerAnswerHandler } = require('./handlers/answerHandler');

module.exports = (io) => {

    /**
     * Shared state — lives for the lifetime of the server process.
     * Both maps are keyed so that all handlers can cross-reference
     * socket ↔ room without a DB round-trip.
     */
    const userSessions = new Map(); // socketId → { userId, roomId, userName, joinedAt }
    const rooms        = new Map(); // roomId   → { users: Set<socketId>, createdAt }

    // ── Global middleware: log every new socket ─────────────────────────────
    io.use((socket, next) => {
        logger.info(`[Socket][middleware] Incoming connection — id: ${socket.id}, origin: ${socket.handshake.headers.origin || 'unknown'}`);
        next();
    });

    io.on(EVENTS.CONNECTION, (socket) => {
        logger.info(`[Socket][connected] ${socket.id}`);

        // ── Register all feature handlers ──────────────────────────────────
        registerConnectionHandlers(socket, io, userSessions, rooms);
        registerOfferHandler(socket, io, userSessions);
        registerAnswerHandler(socket, io, userSessions);

        // ── Disconnect ─────────────────────────────────────────────────────
        socket.on(EVENTS.DISCONNECT, (reason) => {
            handleDisconnect(socket, io, userSessions, rooms, reason);
        });

        // ── Catch-all for unhandled client errors ──────────────────────────
        socket.on(EVENTS.ERROR, (err) => {
            logger.error(`[Socket][error] ${socket.id} — ${err?.message || err}`);
        });
    });

    logger.info('[Socket.io] Signaling module initialised ✓');
};
