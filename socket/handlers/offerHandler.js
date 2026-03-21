/**
 * socket/handlers/offerHandler.js
 * Handles the WebRTC offer relay between peers.
 */

const EVENTS = require('../events');
const logger = require('../../utils/logger');

/**
 * Registers the offer:send event handler on a socket.
 *
 * Expected payload:
 *   { to: <targetSocketId>, offer: <RTCSessionDescriptionInit> }
 *
 * @param {import('socket.io').Socket} socket
 * @param {import('socket.io').Server} io
 * @param {Map<string, object>} userSessions
 */
function registerOfferHandler(socket, io, userSessions) {
    socket.on(EVENTS.OFFER_SEND, (data) => {
        const sender = userSessions.get(socket.id);

        if (!sender) {
            logger.warn(`[Socket][offer:send] Rejected — ${socket.id} is not in any room.`);
            return socket.emit(EVENTS.ERROR, {
                message: 'You must join a room before sending an offer.',
            });
        }

        if (!data || !data.to || !data.offer) {
            logger.warn(`[Socket][offer:send] Malformed payload from ${socket.id}`);
            return socket.emit(EVENTS.ERROR, {
                message: 'offer:send requires { to: socketId, offer: RTCSessionDescriptionInit }',
            });
        }

        const { to, offer } = data;

        logger.info(
            `[Socket][offer:send] ${sender.userId} (${socket.id}) → ${to}`
        );

        // Forward the offer to the target peer
        io.to(to).emit(EVENTS.OFFER_RECEIVE, {
            from: socket.id,
            fromUserId: sender.userId,
            fromUserName: sender.userName,
            offer,
        });
    });
}

module.exports = { registerOfferHandler };
