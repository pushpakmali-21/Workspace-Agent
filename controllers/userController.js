const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');

/**
 * @desc    Get all users
 * @route   GET /api/v1/users
 * @access  Private/Admin
 */
const getAllUsers = asyncHandler(async (req, res) => {
    const users = await User.find();
    res.status(200).json({ success: true, count: users.length, data: users });
});

/**
 * @desc    Get a single user by ID
 * @route   GET /api/v1/users/:id
 * @access  Private/Admin
 */
const getUserById = asyncHandler(async (req, res) => {
    const user = await User.findById(req.params.id);
    if (!user) {
        res.status(404);
        throw new Error(`User with ID ${req.params.id} not found.`);
    }
    res.status(200).json({ success: true, data: user });
});

/**
 * @desc    Update a user
 * @route   PUT /api/v1/users/:id
 * @access  Private/Admin
 */
const updateUser = asyncHandler(async (req, res) => {
    // BUG FIX: Strip `password` from the update payload.
    // Mongoose pre('save') hooks do NOT fire on findByIdAndUpdate,
    // so any password field here would be saved as plain text.
    // eslint-disable-next-line no-unused-vars
    const { password: _password, ...safeBody } = req.body;

    const user = await User.findByIdAndUpdate(req.params.id, safeBody, {
        new: true,
        runValidators: true,
    });
    if (!user) {
        res.status(404);
        throw new Error(`User with ID ${req.params.id} not found.`);
    }
    res.status(200).json({ success: true, data: user });
});

/**
 * @desc    Delete a user
 * @route   DELETE /api/v1/users/:id
 * @access  Private/Admin
 */
const deleteUser = asyncHandler(async (req, res) => {
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) {
        res.status(404);
        throw new Error(`User with ID ${req.params.id} not found.`);
    }
    res.status(200).json({ success: true, message: 'User deleted successfully.' });
});

module.exports = { getAllUsers, getUserById, updateUser, deleteUser };
