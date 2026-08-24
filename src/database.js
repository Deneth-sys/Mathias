require('dotenv').config();

const { Pool } = require('pg');

if (!process.env.DATABASE_URL) {
    console.error(
        '❌ DATABASE_URL is missing from your environment variables.'
    );

    process.exit(1);
}

// ==========================================
// POSTGRESQL CONNECTION POOL
// ==========================================

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,

    // Supabase requires SSL for external connections.
    ssl: {
        rejectUnauthorized: false
    },

    // Small pool is enough for this Discord bot.
    max: 5,

    idleTimeoutMillis: 30000,

    connectionTimeoutMillis: 10000
});

// ==========================================
// TEST DATABASE CONNECTION
// ==========================================

async function testDatabaseConnection() {
    const client = await pool.connect();

    try {
        await client.query('SELECT NOW()');

        console.log(
            '✅ Connected to Supabase PostgreSQL.'
        );
    } finally {
        client.release();
    }
}

// ==========================================
// INITIALIZE DATABASE
// ==========================================

async function initializeDatabase() {
    const client = await pool.connect();

    try {
        await client.query('BEGIN');

        // --------------------------------------
        // GUILDS TABLE
        // --------------------------------------

        await client.query(`
            CREATE TABLE IF NOT EXISTS guilds (
                guild_id TEXT PRIMARY KEY,
                channel_id TEXT,
                current_count INTEGER NOT NULL DEFAULT 0,
                last_user_id TEXT,
                high_score INTEGER NOT NULL DEFAULT 0,
                roast_level TEXT NOT NULL DEFAULT 'mild'
            );
        `);

        // --------------------------------------
        // USERS TABLE
        // --------------------------------------

        await client.query(`
            CREATE TABLE IF NOT EXISTS users (
                user_id TEXT NOT NULL,
                guild_id TEXT NOT NULL,
                correct_counts INTEGER NOT NULL DEFAULT 0,
                fails INTEGER NOT NULL DEFAULT 0,

                PRIMARY KEY (user_id, guild_id),

                CONSTRAINT fk_users_guild
                    FOREIGN KEY (guild_id)
                    REFERENCES guilds(guild_id)
                    ON DELETE CASCADE
            );
        `);

        await client.query('COMMIT');

        console.log(
            '✅ Database tables initialized.'
        );
    } catch (error) {
        await client.query('ROLLBACK');

        console.error(
            '❌ Failed to initialize database:',
            error
        );

        throw error;
    } finally {
        client.release();
    }
}

// ==========================================
// GUILD FUNCTIONS
// ==========================================

async function createGuild(guildId) {
    await pool.query(
        `
        INSERT INTO guilds (
            guild_id,
            channel_id,
            current_count,
            last_user_id,
            high_score,
            roast_level
        )
        VALUES ($1, NULL, 0, NULL, 0, 'mild')
        ON CONFLICT (guild_id)
        DO NOTHING;
        `,
        [guildId]
    );
}

async function getGuild(guildId) {
    await createGuild(guildId);

    const result = await pool.query(
        `
        SELECT
            guild_id,
            channel_id,
            current_count,
            last_user_id,
            high_score,
            roast_level
        FROM guilds
        WHERE guild_id = $1;
        `,
        [guildId]
    );

    return result.rows[0];
}

async function updateGuild(
    guildId,
    updates
) {
    await createGuild(guildId);

    const allowedFields = [
        'channel_id',
        'current_count',
        'last_user_id',
        'high_score',
        'roast_level'
    ];

    const fields = Object.keys(updates)
        .filter(field =>
            allowedFields.includes(field)
        );

    if (fields.length === 0) {
        return;
    }

    const values = [];
    const assignments = [];

    fields.forEach((field, index) => {
        assignments.push(
            `${field} = $${index + 1}`
        );

        values.push(updates[field]);
    });

    values.push(guildId);

    await pool.query(
        `
        UPDATE guilds
        SET ${assignments.join(', ')}
        WHERE guild_id = $${values.length};
        `,
        values
    );
}

// ==========================================
// USER FUNCTIONS
// ==========================================

async function createUser(
    userId,
    guildId
) {
    await createGuild(guildId);

    await pool.query(
        `
        INSERT INTO users (
            user_id,
            guild_id,
            correct_counts,
            fails
        )
        VALUES ($1, $2, 0, 0)
        ON CONFLICT (user_id, guild_id)
        DO NOTHING;
        `,
        [userId, guildId]
    );
}

async function getUser(
    userId,
    guildId
) {
    await createUser(
        userId,
        guildId
    );

    const result = await pool.query(
        `
        SELECT
            user_id,
            guild_id,
            correct_counts,
            fails
        FROM users
        WHERE user_id = $1
          AND guild_id = $2;
        `,
        [userId, guildId]
    );

    return result.rows[0];
}

async function incrementCorrectCounts(
    userId,
    guildId
) {
    await createUser(
        userId,
        guildId
    );

    await pool.query(
        `
        UPDATE users
        SET correct_counts = correct_counts + 1
        WHERE user_id = $1
          AND guild_id = $2;
        `,
        [userId, guildId]
    );
}

async function incrementFails(
    userId,
    guildId
) {
    await createUser(
        userId,
        guildId
    );

    await pool.query(
        `
        UPDATE users
        SET fails = fails + 1
        WHERE user_id = $1
          AND guild_id = $2;
        `,
        [userId, guildId]
    );
}

// ==========================================
// LEADERBOARDS
// ==========================================

async function getCorrectLeaderboard(
    guildId,
    limit = 5
) {
    const result = await pool.query(
        `
        SELECT
            user_id,
            correct_counts,
            fails
        FROM users
        WHERE guild_id = $1
        ORDER BY correct_counts DESC
        LIMIT $2;
        `,
        [guildId, limit]
    );

    return result.rows;
}

async function getFailsLeaderboard(
    guildId,
    limit = 5
) {
    const result = await pool.query(
        `
        SELECT
            user_id,
            correct_counts,
            fails
        FROM users
        WHERE guild_id = $1
        ORDER BY fails DESC
        LIMIT $2;
        `,
        [guildId, limit]
    );

    return result.rows;
}

// ==========================================
// CLOSE DATABASE
// ==========================================

async function closeDatabase() {
    await pool.end();

    console.log(
        '✅ PostgreSQL connection pool closed.'
    );
}

// ==========================================
// EXPORTS
// ==========================================

module.exports = {
    pool,
    testDatabaseConnection,
    initializeDatabase,

    createGuild,
    getGuild,
    updateGuild,

    createUser,
    getUser,

    incrementCorrectCounts,
    incrementFails,

    getCorrectLeaderboard,
    getFailsLeaderboard,

    closeDatabase
};