const fs = require('fs');
const path = require('path');

const roastFile = path.join(
    __dirname,
    '..',
    'roasts.json'
);

/**
 * Load roasts from roasts.json
 */
function loadRoasts() {
    try {
        const file = fs.readFileSync(
            roastFile,
            'utf8'
        );

        return JSON.parse(file);
    } catch (error) {
        console.error(
            '❌ Could not load roasts.json:',
            error
        );

        return {
            mild: {
                wrong_number: [],
                same_user: []
            },
            savage: {
                wrong_number: [],
                same_user: []
            },
            unhinged: {
                wrong_number: [],
                same_user: []
            }
        };
    }
}

/**
 * Get a random roast.
 *
 * @param {string} level
 * @param {string} reason
 * @param {object} data
 */
function getRoast(level, reason, data) {
    const roasts = loadRoasts();

    // Try requested level
    let levelRoasts = roasts[level];

    // Fallback to mild
    if (!levelRoasts) {
        levelRoasts = roasts.mild;
    }

    // Try requested failure type
    let pool = levelRoasts?.[reason];

    // Fallback to wrong_number
    if (!Array.isArray(pool) || pool.length === 0) {
        pool = levelRoasts?.wrong_number;
    }

    // Final fallback
    if (!Array.isArray(pool) || pool.length === 0) {
        return `${data.user} broke the count.`;
    }

    // Pick random roast
    const template =
        pool[Math.floor(Math.random() * pool.length)];

    // Replace placeholders
    return template
        .replaceAll('{user}', data.user)
        .replaceAll('{expected}', String(data.expected))
        .replaceAll('{got}', String(data.got))
        .replaceAll('{count}', String(data.count));
}

module.exports = {
    getRoast
};