const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');

/**
 * @desc    Register a new user
 * @route   POST /api/v1/auth/register
 * @access  Public
 */
const register = asyncHandler(async (req, res) => {
    const { name, email, password } = req.body;

    // BUG FIX: Guard missing fields before hitting DB to avoid
    // raw Mongoose CastError / ValidationError being sent to client.
    if (!name || !email || !password) {
        res.status(400);
        throw new Error('Please provide name, email, and password.');
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
        res.status(400);
        throw new Error('A user with this email already exists.');
    }

    const user = await User.create({ name, email, password });
    const token = user.getSignedJwt();

    res.status(201).json({
        success: true,
        token,
        data: { id: user._id, name: user.name, email: user.email, role: user.role },
    });
});

/**
 * @desc    Login user & get token
 * @route   POST /api/v1/auth/login
 * @access  Public
 */
const login = asyncHandler(async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        res.status(400);
        throw new Error('Please provide both email and password.');
    }

    const user = await User.findOne({ email }).select('+password');
    if (!user || !(await user.matchPassword(password))) {
        res.status(401);
        throw new Error('Invalid credentials.');
    }

    const token = user.getSignedJwt();
    res.status(200).json({
        success: true,
        token,
        data: { id: user._id, name: user.name, email: user.email, role: user.role },
    });
});

/**
 * @desc    Get currently logged-in user
 * @route   GET /api/v1/auth/me
 * @access  Private
 */
const getMe = asyncHandler(async (req, res) => {
    res.status(200).json({ success: true, data: req.user });
});

module.exports = { register, login, getMe };
