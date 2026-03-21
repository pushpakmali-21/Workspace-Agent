const express = require('express');
const {
    createSession,
    getSessionByKey,
    deleteSession,
    joinSession,
    updateSessionSettings,
} = require('../controllers/sessionController');
const { protect } = require('../middleware/auth');
const { sessionCreateLimiter } = require('../middleware/rateLimiter');

const router = express.Router();

router.post('/', protect, sessionCreateLimiter, createSession);
router.get('/:key', protect, getSessionByKey);
router.delete('/:key', protect, deleteSession);

// ── New endpoints ────────────────────────────────────────────────────────────
// Public pre-flight: viewer validates hostKey before opening a WebSocket
router.get('/:key/join', joinSession);
// Private: host toggles allowInput / allowFileAccess; broadcasts via Socket.io
router.patch('/:key/settings', protect, updateSessionSettings);

module.exports = router;
