const milestones = {
    100: {
        message: '🎉 **100 COUNTS!** The streak has officially hit triple digits!',
        emoji: '🎉'
    },

    200: {
        message: '🔥 **200 COUNTS!** Okay, this streak is getting serious.',
        emoji: '🔥'
    },

    300: {
        message: '⚡ **300 COUNTS!** Nobody stop counting!',
        emoji: '⚡'
    },

    400: {
        message: '💪 **400 COUNTS!** This streak refuses to die.',
        emoji: '💪'
    },

    500: {
        message: '🔥 **500 COUNTS!** HALF A THOUSAND! Absolute madness.',
        emoji: '🔥'
    },

    1000: {
        message: '👑 **1000 COUNTS!** ONE THOUSAND! This streak is legendary.',
        emoji: '👑'
    },

    2000: {
        message: '🚀 **2000 COUNTS!** This isn\'t a counting game anymore. This is a civilization.',
        emoji: '🚀'
    },

    5000: {
        message: '💀 **5000 COUNTS!** HOW IS THIS STILL ALIVE?!',
        emoji: '💀'
    },

    10000: {
        message: '🏆 **10,000 COUNTS!** You absolute maniacs actually did it.',
        emoji: '🏆'
    }
};

/**
 * Check whether a count is a milestone.
 *
 * Returns the milestone object or null.
 */
function getMilestone(count) {
    return milestones[count] || null;
}

module.exports = {
    getMilestone,
    milestones
};