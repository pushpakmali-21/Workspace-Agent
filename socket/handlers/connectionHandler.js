/**
 * socket/handlers/connectionHandler.js
 * Handles the user:join-room event and all room management logic.
 */

const EVENTS = require('../events');
const logger = require('../../utils/logger');

/**
 * Validates that join-room data contains the minimum required fields.
 * @param {object} data
 * @returns {{ valid: boolean, reason?: string }}
 */
function validateJoinData(data) {
    if (!data || typeof data !== 'object') {
        return { valid: false, reason: 'Invalid payload — expected an object.' };
    }
    if (!data.userId || typeof data.userId !== 'string' || !data.userId.trim()) {
        return { valid: false, reason: 'userId is required and must be a non-empty string.' };
    }
    if (!data.roomId || typeof data.roomId !== 'string' || !data.roomId.trim()) {
        return { valid: false, reason: 'roomId is required and must be a non-empty string.' };
    }
    return { valid: true };
}

/**
 * Registers the connection-phase socket events on a single socket.
 *
 * @param {import('socket.io').Socket} socket
 * @param {import('socket.io').Server} io
 * @param {Map<string, object>} userSessions   socketId → { userId, roomId, userName, joinedAt }
 * @param {Map<string, object>} rooms          roomId   → { users: Set<socketId>, createdAt }
 */
function registerConnectionHandlers(socket, io, userSessions, rooms) {

    // ── user:join-room ──────────────────────────────────────────────────────
    socket.on(EVENTS.USER_JOIN_ROOM, (data) => {
        const { valid, reason } = validateJoinData(data);

        if (!valid) {
            logger.warn(`[Socket][join-room] Rejected ${socket.id}: ${reason}`);
            return socket.emit(EVENTS.CONNECTION_ERROR, { message: reason });
        }

        const { userId, roomId, userName = 'Anonymous' } = data;

        // Prevent a socket from joining more than one room at a time
        const existing = userSessions.get(socket.id);
        if (existing) {
            const msg = `Already in room "${existing.roomId}". Leave first before joining another.`;
            logger.warn(`[Socket][join-room] ${userId} already in room ${existing.roomId}`);
            return socket.emit(EVENTS.CONNECTION_ERROR, { message: msg });
        }

        // ── Join room ──────────────────────────────────────────────────────
        socket.join(roomId);

        // Track user session
        const sessionData = {
            userId,
            roomId,
            userName,
            joinedAt: new Date().toISOString(),
        };
        userSessions.set(socket.id, sessionData);

        // Track room membership
        if (!rooms.has(roomId)) {
            rooms.set(roomId, { users: new Set(), createdAt: new Date().toISOString() });
        }
        rooms.get(roomId).users.add(socket.id);

        const totalInRoom = rooms.get(roomId).users.size;

        logger.info(
            `[Socket][join-room] User "${userId}" (${socket.id}) joined room "${roomId}" — total: ${totalInRoom}`
        );

        // ── Broadcast ──────────────────────────────────────────────────────
        // Notify everyone else in the room
        socket.broadcast.to(roomId).emit(EVENTS.ROOM_USER_JOINED, {
            socketId: socket.id,
            userId,
            userName,
        });

        // Send updated users list to all in room (including the new joiner)
        const usersInRoom = buildUserList(roomId, rooms, userSessions);
        io.to(roomId).emit(EVENTS.ROOM_USERS_LIST, { roomId, users: usersInRoom });
    });

    // ── room:get-users ──────────────────────────────────────────────────────
    socket.on(EVENTS.ROOM_GET_USERS, () => {
        const session = userSessions.get(socket.id);
        if (!session) {
            return socket.emit(EVENTS.CONNECTION_ERROR, {
                message: 'You are not in any room.',
            });
        }
        const users = buildUserList(session.roomId, rooms, userSessions);
        socket.emit(EVENTS.ROOM_USERS_LIST, { roomId: session.roomId, users });
    });
}

/**
 * Builds a serialisable user list for a given room.
 */
function buildUserList(roomId, rooms, userSessions) {
    const room = rooms.get(roomId);
    if (!room) return [];
    return Array.from(room.users).map((sid) => {
        const s = userSessions.get(sid) || {};
        return { socketId: sid, userId: s.userId, userName: s.userName };
    });
}

/**
 * Handles cleanup when a socket disconnects.
 *
 * @param {import('socket.io').Socket} socket
 * @param {import('socket.io').Server} io
 * @param {Map} userSessions
 * @param {Map} rooms
 * @param {string} reason
 */
function handleDisconnect(socket, io, userSessions, rooms, reason) {
    const session = userSessions.get(socket.id);

    if (!session) {
        // Socket disconnected before it ever joined a room — nothing to clean up
        logger.info(`[Socket][disconnect] ${socket.id} (no session) — reason: ${reason}`);
        return;
    }

    const { userId, roomId, userName } = session;

    // Remove from session map
    userSessions.delete(socket.id);

    // Remove from room
    const room = rooms.get(roomId);
    if (room) {
        room.users.delete(socket.id);

        logger.info(
            `[Socket][disconnect] User "${userId}" (${socket.id}) left room "${roomId}" — reason: ${reason} — remaining: ${room.users.size}`
        );

        if (room.users.size === 0) {
            rooms.delete(roomId);
            logger.info(`[Socket][room-cleanup] Room "${roomId}" is now empty and has been removed.`);
        } else {
            // Notify remaining peers
            io.to(roomId).emit(EVENTS.ROOM_USER_LEFT, { socketId: socket.id, userId, userName });

            // Send refreshed user list
            const usersInRoom = buildUserList(roomId, rooms, userSessions);
            io.to(roomId).emit(EVENTS.ROOM_USERS_LIST, { roomId, users: usersInRoom });
        }
    }
}

module.exports = { registerConnectionHandlers, handleDisconnect };
