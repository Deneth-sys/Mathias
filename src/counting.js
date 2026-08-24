const {
    getGuild,
    updateGuild,
    incrementCorrectCounts,
    incrementFails
} = require('./database');

const { getRoast } = require('./roasts');
const { getMilestone } = require('./milestones');

// Prevent the same Discord message from being processed twice
// within this Node.js process.
const processedMessages = new Set();

/**
 * Parse a message as a whole number.
 *
 * Returns:
 * - number if valid
 * - null if invalid
 */
function parseNumber(content) {
    const trimmed = content.trim();

    // Only accept whole integers.
    if (!/^-?\d+$/.test(trimmed)) {
        return null;
    }

    return Number(trimmed);
}

/**
 * Process a counting message.
 */
async function processCountingMessage(message) {
    // ==========================================
    // DUPLICATE MESSAGE PROTECTION
    // ==========================================

    if (processedMessages.has(message.id)) {
        return {
            handled: false,
            duplicate: true
        };
    }

    processedMessages.add(message.id);

    // Prevent this Set from growing forever.
    setTimeout(() => {
        processedMessages.delete(message.id);
    }, 60 * 1000);

    // ==========================================
    // BASIC FILTERS
    // ==========================================

    // Ignore DMs
    if (!message.guild) {
        return {
            handled: false
        };
    }

    // Ignore bot messages
    if (message.author.bot) {
        return {
            handled: false
        };
    }

    const guildId = message.guild.id;

    // Get the guild configuration
    const guildData = getGuild(guildId);

    // Counting channel hasn't been configured
    if (!guildData.channel_id) {
        return {
            handled: false
        };
    }

    // Ignore messages outside the configured counting channel
    if (message.channel.id !== guildData.channel_id) {
        return {
            handled: false
        };
    }

    // ==========================================
    // PARSE NUMBER
    // ==========================================

    const number = parseNumber(message.content);

    // Ignore non-numeric messages
    if (number === null) {
        return {
            handled: false
        };
    }

    const expected = guildData.current_count + 1;

    // ==========================================
    // SAME USER TWICE IN A ROW
    // ==========================================
    //
    // This is checked before the number itself.
    //
    // Example:
    // User A -> 1 ✅
    // User B -> 2 ✅
    // User B -> 3 ❌
    //
    // 3 is the correct number.
    // The failure is that User B counted twice.
    // ==========================================

    if (
        guildData.last_user_id &&
        guildData.last_user_id === message.author.id
    ) {
        await handleFailure({
            message,
            guildData,
            reason: 'same_user',
            expected,
            got: number
        });

        return {
            handled: true,
            valid: false,
            reason: 'same_user'
        };
    }

    // ==========================================
    // WRONG NUMBER
    // ==========================================

    if (number !== expected) {
        await handleFailure({
            message,
            guildData,
            reason: 'wrong_number',
            expected,
            got: number
        });

        return {
            handled: true,
            valid: false,
            reason: 'wrong_number'
        };
    }

    // ==========================================
    // VALID COUNT
    // ==========================================

    const newCount = guildData.current_count + 1;

    const newHighScore = Math.max(
        guildData.high_score,
        newCount
    );

    // Update guild state
    updateGuild(guildId, {
        current_count: newCount,
        last_user_id: message.author.id,
        high_score: newHighScore
    });

    // Update user's correct count
    incrementCorrectCounts(
        message.author.id,
        guildId
    );

    // ==========================================
    // SUCCESS REACTION
    // ==========================================

    try {
        await message.react('✅');
    } catch (error) {
        console.error(
            '❌ Could not add success reaction:',
            error.message
        );
    }

    // ==========================================
    // MILESTONE CELEBRATION
    // ==========================================

    const milestone = getMilestone(newCount);

    if (milestone) {
        // --------------------------------------
        // SEND MILESTONE MESSAGE
        // --------------------------------------

        try {
            await message.channel.send(
                milestone.message
            );

            console.log(
                `[MILESTONE MESSAGE] ` +
                `Guild=${guildId} | ` +
                `Count=${newCount} | ` +
                `Message sent successfully`
            );
        } catch (error) {
            console.error(
                `[MILESTONE MESSAGE ERROR] ` +
                `Guild=${guildId} | ` +
                `Count=${newCount}`,
                error
            );
        }

        // --------------------------------------
        // ADD MILESTONE REACTION
        // --------------------------------------

        try {
            await message.react(
                milestone.emoji
            );

            console.log(
                `[MILESTONE REACTION] ` +
                `Guild=${guildId} | ` +
                `Count=${newCount} | ` +
                `Reaction=${milestone.emoji}`
            );
        } catch (error) {
            console.error(
                `[MILESTONE REACTION ERROR] ` +
                `Guild=${guildId} | ` +
                `Count=${newCount} | ` +
                `Emoji=${milestone.emoji}`,
                error
            );
        }
    }

    // ==========================================
    // LOG
    // ==========================================

    console.log(
        `[COUNT OK] ` +
        `Guild=${guildId} | ` +
        `User=${message.author.tag} | ` +
        `Count=${newCount} | ` +
        `HighScore=${newHighScore}`
    );

    return {
        handled: true,
        valid: true,
        reason: 'correct',
        count: newCount,
        highScore: newHighScore,
        milestone: milestone || null
    };
}

/**
 * Handle an invalid count.
 *
 * Reasons:
 * - wrong_number
 * - same_user
 */
async function handleFailure({
    message,
    guildData,
    reason,
    expected,
    got
}) {
    const guildId = message.guild.id;

    // Save the count reached before reset
    const failedAtCount = guildData.current_count;

    // ==========================================
    // RECORD FAILURE
    // ==========================================

    incrementFails(
        message.author.id,
        guildId
    );

    // ==========================================
    // UPDATE HIGH SCORE
    // ==========================================

    const newHighScore = Math.max(
        guildData.high_score,
        failedAtCount
    );

    // ==========================================
    // RESET GAME
    // ==========================================

    updateGuild(guildId, {
        current_count: 0,
        last_user_id: null,
        high_score: newHighScore
    });

    // ==========================================
    // FAILURE REACTION
    // ==========================================

    try {
        await message.react('❌');
    } catch (error) {
        console.error(
            '❌ Could not add failure reaction:',
            error.message
        );
    }

    // ==========================================
    // GENERATE ROAST
    // ==========================================

    let roast;

    try {
        roast = getRoast(
            guildData.roast_level,
            reason,
            {
                user: message.author.toString(),
                expected,
                got,
                count: failedAtCount
            }
        );
    } catch (error) {
        console.error(
            '❌ Could not generate roast:',
            error
        );

        // Fallback roast
        if (reason === 'same_user') {
            roast =
                `${message.author}, ${got} was correct, ` +
                `but you cannot count twice in a row! ` +
                `The count has been reset to 0.`;
        } else {
            roast =
                `${message.author}, expected ${expected} ` +
                `but got ${got}. ` +
                `The count has been reset to 0.`;
        }
    }

    // ==========================================
    // SEND ROAST
    // ==========================================

    try {
        await message.channel.send(roast);
    } catch (error) {
        console.error(
            '❌ Could not send roast:',
            error.message
        );
    }

    // ==========================================
    // FAILURE LOG
    // ==========================================

    console.log(
        `[COUNT FAILED] ` +
        `Guild=${guildId} | ` +
        `User=${message.author.tag} | ` +
        `Reason=${reason} | ` +
        `Expected=${expected} | ` +
        `Got=${got} | ` +
        `ResetFrom=${failedAtCount} | ` +
        `HighScore=${newHighScore}`
    );

    return {
        reason,
        expected,
        got,
        failedAtCount,
        highScore: newHighScore
    };
}

module.exports = {
    processCountingMessage
};