const cron = require('node-cron');
const Session = require('../models/Session');
const logger = require('./logger');

/**
 * Safety-net cleanup job that runs every 15 minutes.
 *
 * - Deletes sessions past their expiresAt
 * - Deletes sessions that ended more than 24 hours ago
 *
 * MongoDB TTL index handles most expiration, but this catches
 * edge cases and cleans up ended sessions that linger.
 */
const startSessionCleanup = () => {
    // Run every 15 minutes: '*/15 * * * *'
    cron.schedule('*/15 * * * *', async () => {
        try {
            const now = new Date();
            const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

            // 1) Soft-end sessions that have expired but aren't marked ended
            const expiredResult = await Session.updateMany(
                {
                    expiresAt: { $lt: now },
                    status: { $ne: 'ended' },
                },
                {
                    $set: { status: 'ended', endedAt: now },
                }
            );

            // 2) Hard-delete sessions that ended more than 24h ago
            const deletedResult = await Session.deleteMany({
                status: 'ended',
                endedAt: { $lt: oneDayAgo },
            });

            const total = (expiredResult.modifiedCount || 0) + (deletedResult.deletedCount || 0);

            if (total > 0) {
                logger.info(
                    `[Session Cleanup] Ended: ${expiredResult.modifiedCount || 0}, ` +
                    `Deleted: ${deletedResult.deletedCount || 0}`
                );
            }
        } catch (err) {
            logger.error(`[Session Cleanup] Error: ${err.message}`);
        }
    });

    logger.info('[Session Cleanup] Cron job scheduled — runs every 15 minutes.');
};

module.exports = startSessionCleanup;
