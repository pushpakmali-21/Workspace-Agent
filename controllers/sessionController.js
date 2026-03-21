const Session = require('../models/Session');
const generateHostKey = require('../utils/hostKeyGenerator');
const asyncHandler = require('../utils/asyncHandler');

const SESSION_LIFETIME_HOURS = 4;
const MAX_KEY_RETRIES = 5;

/**
 * @desc    Create a new session
 * @route   POST /api/v1/sessions
 * @access  Private
 */
const createSession = asyncHandler(async (req, res) => {
    const hostId = req.user._id;

    // --- End any existing active/waiting session for this host ---
    await Session.updateMany(
        { host: hostId, status: { $in: ['waiting', 'active'] } },
        { $set: { status: 'ended', endedAt: new Date() } }
    );

    // --- Generate a unique host key with retry ---
    let hostKey;
    let retries = 0;

    while (retries < MAX_KEY_RETRIES) {
        hostKey = generateHostKey();

        const existing = await Session.findOne({ hostKey });
        if (!existing) break;

        retries++;
        if (retries >= MAX_KEY_RETRIES) {
            res.status(500);
            throw new Error('Failed to generate a unique host key. Please try again.');
        }
    }

    // --- Create session ---
    const expiresAt = new Date(Date.now() + SESSION_LIFETIME_HOURS * 60 * 60 * 1000);

    const session = await Session.create({
        hostKey,
        host: hostId,
        expiresAt,
    });

    res.status(201).json({
        success: true,
        data: {
            sessionId: session._id,
            hostKey: session.hostKey,
            status: session.status,
            expiresAt: session.expiresAt,
        },
    });
});

/**
 * @desc    Get session by host key
 * @route   GET /api/v1/sessions/:key
 * @access  Private
 */
const getSessionByKey = asyncHandler(async (req, res) => {
    const hostKey = req.params.key.toUpperCase();

    const session = await Session.findOne({
        hostKey,
        status: { $ne: 'ended' },
        expiresAt: { $gt: new Date() },
    }).populate('host', 'name email');

    if (!session) {
        res.status(404);
        throw new Error('Session not found or has already ended.');
    }

    res.status(200).json({
        success: true,
        data: {
            sessionId: session._id,
            hostKey: session.hostKey,
            hostName: session.host.name,
            status: session.status,
            allowInput: session.allowInput,
            allowFileAccess: session.allowFileAccess,
            viewers: session.viewers.length,
            expiresAt: session.expiresAt,
            createdAt: session.createdAt,
        },
    });
});

/**
 * @desc    End (soft-delete) a session
 * @route   DELETE /api/v1/sessions/:key
 * @access  Private (host only)
 */
const deleteSession = asyncHandler(async (req, res) => {
    const hostKey = req.params.key.toUpperCase();

    const session = await Session.findOne({ hostKey });

    if (!session) {
        res.status(404);
        throw new Error('Session not found.');
    }

    // --- Authorization: only the host can end their session ---
    if (session.host.toString() !== req.user._id.toString()) {
        res.status(403);
        throw new Error('You are not authorized to end this session.');
    }

    if (session.status === 'ended') {
        res.status(400);
        throw new Error('Session has already ended.');
    }

    session.status = 'ended';
    session.endedAt = new Date();
    session.hostSocketId = null;
    await session.save();

    res.status(200).json({
        success: true,
        message: 'Session ended successfully.',
        data: {
            sessionId: session._id,
            hostKey: session.hostKey,
            status: session.status,
            endedAt: session.endedAt,
        },
    });
});

/**
 * @desc    Pre-flight session lookup for incoming viewers (no auth required)
 * @route   GET /api/v1/sessions/:key/join
 * @access  Public
 */
const joinSession = asyncHandler(async (req, res) => {
    const hostKey = req.params.key.toUpperCase();

    const session = await Session.findOne({
        hostKey,
        status: { $ne: 'ended' },
        expiresAt: { $gt: new Date() },
    });

    if (!session) {
        res.status(404);
        throw new Error('Session not found, has ended, or has expired.');
    }

    // Return only safe public fields — no host._id, no viewers array
    res.status(200).json({
        success: true,
        data: {
            sessionId: session._id,
            hostKey: session.hostKey,
            status: session.status,
            allowInput: session.allowInput,
            allowFileAccess: session.allowFileAccess,
            expiresAt: session.expiresAt,
        },
    });
});

/**
 * @desc    Update session permission flags (host only)
 * @route   PATCH /api/v1/sessions/:key/settings
 * @access  Private
 */
const updateSessionSettings = asyncHandler(async (req, res) => {
    const hostKey = req.params.key.toUpperCase();

    const session = await Session.findOne({ hostKey });

    if (!session) {
        res.status(404);
        throw new Error('Session not found.');
    }

    // Only the session host may change settings
    if (session.host.toString() !== req.user._id.toString()) {
        res.status(403);
        throw new Error('You are not authorized to update this session.');
    }

    if (session.status === 'ended') {
        res.status(400);
        throw new Error('Cannot update settings on an ended session.');
    }

    // Apply only the fields that were actually sent
    if (typeof req.body.allowInput === 'boolean') {
        session.allowInput = req.body.allowInput;
    }
    if (typeof req.body.allowFileAccess === 'boolean') {
        session.allowFileAccess = req.body.allowFileAccess;
    }

    await session.save();

    // Broadcast the change to all connected peers in the session room
    const io = req.app.get('io');
    if (io) {
        io.to(`session:${session.hostKey}`).emit('session:settings-updated', {
            sessionId: session._id,
            hostKey: session.hostKey,
            allowInput: session.allowInput,
            allowFileAccess: session.allowFileAccess,
        });
    }

    res.status(200).json({
        success: true,
        message: 'Session settings updated.',
        data: {
            sessionId: session._id,
            hostKey: session.hostKey,
            allowInput: session.allowInput,
            allowFileAccess: session.allowFileAccess,
        },
    });
});

module.exports = { createSession, getSessionByKey, deleteSession, joinSession, updateSessionSettings };
