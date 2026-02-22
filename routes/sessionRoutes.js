const express = require('express');
const {
    createSession,
    getSessionByKey,
    deleteSession,
} = require('../controllers/sessionController');
const { protect } = require('../middleware/auth');
const { sessionCreateLimiter } = require('../middleware/rateLimiter');

const router = express.Router();

router.post('/', protect, sessionCreateLimiter, createSession);
router.get('/:key', protect, getSessionByKey);
router.delete('/:key', protect, deleteSession);

module.exports = router;
