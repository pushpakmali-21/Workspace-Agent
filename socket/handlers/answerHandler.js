/**
 * socket/handlers/answerHandler.js
 * Handles the WebRTC answer and ICE candidate relay between peers.
 */

const EVENTS = require('../events');
const logger = require('../../utils/logger');

/**
 * Registers the answer:send and ice-candidate:send event handlers on a socket.
 *
 * Expected payloads:
 *   answer:send       → { to: <targetSocketId>, answer: <RTCSessionDescriptionInit> }
 *   ice-candidate:send → { to: <targetSocketId>, candidate: <RTCIceCandidateInit> }
 *
 * @param {import('socket.io').Socket} socket
 * @param {import('socket.io').Server} io
 * @param {Map<string, object>} userSessions
 */
function registerAnswerHandler(socket, io, userSessions) {

    // ── answer:send ─────────────────────────────────────────────────────────
    socket.on(EVENTS.ANSWER_SEND, (data) => {
        const sender = userSessions.get(socket.id);

        if (!sender) {
            logger.warn(`[Socket][answer:send] Rejected — ${socket.id} is not in any room.`);
            return socket.emit(EVENTS.ERROR, {
                message: 'You must join a room before sending an answer.',
            });
        }

        if (!data || !data.to || !data.answer) {
            logger.warn(`[Socket][answer:send] Malformed payload from ${socket.id}`);
            return socket.emit(EVENTS.ERROR, {
                message: 'answer:send requires { to: socketId, answer: RTCSessionDescriptionInit }',
            });
        }

        const { to, answer } = data;

        logger.info(
            `[Socket][answer:send] ${sender.userId} (${socket.id}) → ${to}`
        );

        io.to(to).emit(EVENTS.ANSWER_RECEIVE, {
            from: socket.id,
            fromUserId: sender.userId,
            fromUserName: sender.userName,
            answer,
        });
    });

    // ── ice-candidate:send ──────────────────────────────────────────────────
    socket.on(EVENTS.ICE_CANDIDATE_SEND, (data) => {
        const sender = userSessions.get(socket.id);

        if (!sender) {
            logger.warn(`[Socket][ice-candidate:send] Rejected — ${socket.id} is not in any room.`);
            return socket.emit(EVENTS.ERROR, {
                message: 'You must join a room before sending ICE candidates.',
            });
        }

        if (!data || !data.to || data.candidate === undefined) {
            logger.warn(`[Socket][ice-candidate:send] Malformed payload from ${socket.id}`);
            return socket.emit(EVENTS.ERROR, {
                message: 'ice-candidate:send requires { to: socketId, candidate: RTCIceCandidateInit | null }',
            });
        }

        const { to, candidate } = data;

        logger.info(
            `[Socket][ice-candidate:send] ${sender.userId} (${socket.id}) → ${to}`
        );

        io.to(to).emit(EVENTS.ICE_CANDIDATE_RECEIVE, {
            from: socket.id,
            fromUserId: sender.userId,
            candidate,
        });
    });
}

module.exports = { registerAnswerHandler };
