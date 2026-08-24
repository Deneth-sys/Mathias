const {
    getGuild,
    updateGuild,
    incrementCorrectCounts,
    incrementFails
} = require('./database');

const { getRoast } = require('./roasts');
const { getMilestone } = require('./milestones');

// Prevent the same Discord message from being
// processed twice in this Node.js process.
const processedMessages = new Set();

/**
 * Parse a message as a whole number.
 */
function parseNumber(content) {
    const trimmed = content.trim();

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

    setTimeout(() => {
        processedMessages.delete(message.id);
    }, 60 * 1000);

    // ==========================================
    // BASIC FILTERS
    // ==========================================

    if (!message.guild) {
        return {
            handled: false
        };
    }

    if (message.author.bot) {
        return {
            handled: false
        };
    }

    const guildId = message.guild.id;

    // IMPORTANT:
    // getGuild() is now asynchronous.
    const guildData = await getGuild(guildId);

    if (!guildData) {
        return {
            handled: false
        };
    }

    if (!guildData.channel_id) {
        return {
            handled: false
        };
    }

    if (
        message.channel.id !==
        guildData.channel_id
    ) {
        return {
            handled: false
        };
    }

    // ==========================================
    // PARSE NUMBER
    // ==========================================

    const number = parseNumber(
        message.content
    );

    if (number === null) {
        return {
            handled: false
        };
    }

    const expected =
        guildData.current_count + 1;

    // ==========================================
    // SAME USER TWICE
    // ==========================================

    if (
        guildData.last_user_id &&
        guildData.last_user_id ===
            message.author.id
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

    const newCount =
        guildData.current_count + 1;

    const newHighScore =
        Math.max(
            guildData.high_score,
            newCount
        );

    // IMPORTANT:
    // updateGuild() is now asynchronous.
    await updateGuild(
        guildId,
        {
            current_count: newCount,
            last_user_id: message.author.id,
            high_score: newHighScore
        }
    );

    await incrementCorrectCounts(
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
    // MILESTONE
    // ==========================================

    const milestone =
        getMilestone(newCount);

    if (milestone) {

        // Send celebration
        try {
            await message.channel.send(
                milestone.message
            );

            console.log(
                `[MILESTONE MESSAGE] ` +
                `Guild=${guildId} | ` +
                `Count=${newCount}`
            );
        } catch (error) {
            console.error(
                '[MILESTONE MESSAGE ERROR]',
                error
            );
        }

        // Add milestone reaction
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
                '[MILESTONE REACTION ERROR]',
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
 */
async function handleFailure({
    message,
    guildData,
    reason,
    expected,
    got
}) {
    const guildId = message.guild.id;

    const failedAtCount =
        guildData.current_count;

    // ==========================================
    // RECORD FAILURE
    // ==========================================

    await incrementFails(
        message.author.id,
        guildId
    );

    // ==========================================
    // UPDATE HIGH SCORE
    // ==========================================

    const newHighScore =
        Math.max(
            guildData.high_score,
            failedAtCount
        );

    // ==========================================
    // RESET
    // ==========================================

    await updateGuild(
        guildId,
        {
            current_count: 0,
            last_user_id: null,
            high_score: newHighScore
        }
    );

    // ==========================================
    // ❌ REACTION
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
    // ROAST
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

        if (
            reason === 'same_user'
        ) {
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
        await message.channel.send(
            roast
        );
    } catch (error) {
        console.error(
            '❌ Could not send roast:',
            error.message
        );
    }

    // ==========================================
    // LOG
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