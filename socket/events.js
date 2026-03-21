/**
 * socket/events.js
 * Centralised event-name constants for the Socket.io signaling layer.
 * Import these in handlers to keep event names consistent and refactor-safe.
 */

module.exports = {
    // ── Connection lifecycle ────────────────────────────────────────────────
    CONNECTION:           'connection',
    DISCONNECT:           'disconnect',

    // ── Room management (client → server) ───────────────────────────────────
    USER_JOIN_ROOM:       'user:join-room',

    // ── Room broadcasts (server → room) ─────────────────────────────────────
    ROOM_USER_JOINED:     'room:user-joined',
    ROOM_USER_LEFT:       'room:user-left',
    ROOM_USERS_LIST:      'room:users-list',
    ROOM_GET_USERS:       'room:get-users',

    // ── WebRTC signaling (client → server) ──────────────────────────────────
    OFFER_SEND:           'offer:send',
    ANSWER_SEND:          'answer:send',
    ICE_CANDIDATE_SEND:   'ice-candidate:send',

    // ── WebRTC signaling (server → client, forwarded) ───────────────────────
    OFFER_RECEIVE:        'offer:receive',
    ANSWER_RECEIVE:       'answer:receive',
    ICE_CANDIDATE_RECEIVE:'ice-candidate:receive',

    // ── Errors ───────────────────────────────────────────────────────────────
    ERROR:                'error',
    CONNECTION_ERROR:     'connection:error',
};
