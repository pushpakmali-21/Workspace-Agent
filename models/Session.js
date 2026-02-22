const mongoose = require('mongoose');

// --- Valid state transitions ---
const VALID_TRANSITIONS = {
    waiting: ['active', 'ended'],
    active: ['ended'],
    ended: [], // terminal state
};

const sessionSchema = new mongoose.Schema(
    {
        hostKey: {
            type: String,
            required: [true, 'Host key is required'],
            unique: true,
            uppercase: true,
            trim: true,
        },
        host: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: [true, 'Host user is required'],
        },
        hostSocketId: {
            type: String,
            default: null,
        },
        status: {
            type: String,
            enum: ['waiting', 'active', 'ended'],
            default: 'waiting',
        },
        viewers: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: 'User',
            },
        ],
        allowInput: {
            type: Boolean,
            default: false,
        },
        allowFileAccess: {
            type: Boolean,
            default: false,
        },
        expiresAt: {
            type: Date,
            required: true,
        },
        endedAt: {
            type: Date,
            default: null,
        },
    },
    { timestamps: true }
);

// --- State Machine: validate transitions on save ---
sessionSchema.pre('save', function (next) {
    if (this.isModified('status') && !this.isNew) {
        const previous = this._previousStatus;

        // If we don't have the previous status tracked, skip validation
        // (it was set in the setter below)
        if (previous) {
            const allowed = VALID_TRANSITIONS[previous] || [];
            if (!allowed.includes(this.status)) {
                return next(
                    new Error(
                        `Invalid session state transition: "${previous}" → "${this.status}"`
                    )
                );
            }
        }
    }

    // Auto-set endedAt when transitioning to 'ended'
    if (this.status === 'ended' && !this.endedAt) {
        this.endedAt = new Date();
    }

    next();
});

// --- Track previous status for state machine validation ---
sessionSchema.pre('init', function () {
    // Store the original status after the document is loaded from DB
});

sessionSchema.post('init', function () {
    this._previousStatus = this.status;
});

// --- Indexes ---
// hostKey unique index is already created by `unique: true` in the schema

// Quickly find active/waiting sessions for a specific host
sessionSchema.index({ host: 1, status: 1 });

// TTL — MongoDB automatically deletes docs when expiresAt is reached
sessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const Session = mongoose.model('Session', sessionSchema);

module.exports = Session;
