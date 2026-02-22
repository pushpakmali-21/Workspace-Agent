const crypto = require('crypto');

// Unambiguous charset — no 0/O, 1/I/L
const CHARSET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const KEY_LENGTH = 6;
const PREFIX = 'WA';

/**
 * Generate a cryptographically random host key.
 * Format: WA-XXXXXX (e.g. WA-4X9KZQ)
 *
 * @returns {string} Uppercase host key
 */
const generateHostKey = () => {
    const bytes = crypto.randomBytes(KEY_LENGTH);
    let key = '';

    for (let i = 0; i < KEY_LENGTH; i++) {
        key += CHARSET[bytes[i] % CHARSET.length];
    }

    // Enforce uppercase as a safety net
    return `${PREFIX}-${key.toUpperCase()}`;
};

module.exports = generateHostKey;
