const Database = require('better-sqlite3');
const fs = require('fs');
const path = require('path');

// Make sure the data directory exists
const dataDirectory = path.join(__dirname, '..', 'data');

if (!fs.existsSync(dataDirectory)) {
    fs.mkdirSync(dataDirectory, { recursive: true });
}

// Open SQLite database
const db = new Database(
    path.join(dataDirectory, 'bot.db')
);

// Improve SQLite performance
db.pragma('journal_mode = WAL');

// Create tables
db.exec(`
    CREATE TABLE IF NOT EXISTS guilds (
        guild_id TEXT PRIMARY KEY,
        channel_id TEXT,
        current_count INTEGER NOT NULL DEFAULT 0,
        last_user_id TEXT,
        high_score INTEGER NOT NULL DEFAULT 0,
        roast_level TEXT NOT NULL DEFAULT 'mild'
    );

    CREATE TABLE IF NOT EXISTS users (
        user_id TEXT NOT NULL,
        guild_id TEXT NOT NULL,
        correct_counts INTEGER NOT NULL DEFAULT 0,
        fails INTEGER NOT NULL DEFAULT 0,

        PRIMARY KEY (user_id, guild_id),

        FOREIGN KEY (guild_id)
            REFERENCES guilds(guild_id)
            ON DELETE CASCADE
    );
`);

// -----------------------------
// Guild functions
// -----------------------------

function createGuild(guildId) {
    const statement = db.prepare(`
        INSERT OR IGNORE INTO guilds (
            guild_id,
            channel_id,
            current_count,
            last_user_id,
            high_score,
            roast_level
        )
        VALUES (?, NULL, 0, NULL, 0, 'mild')
    `);

    statement.run(guildId);
}

function getGuild(guildId) {
    createGuild(guildId);

    return db.prepare(`
        SELECT *
        FROM guilds
        WHERE guild_id = ?
    `).get(guildId);
}

function updateGuild(guildId, updates) {
    const allowedFields = [
        'channel_id',
        'current_count',
        'last_user_id',
        'high_score',
        'roast_level'
    ];

    const fields = Object.keys(updates).filter(
        field => allowedFields.includes(field)
    );

    if (fields.length === 0) {
        return;
    }

    createGuild(guildId);

    const setClause = fields
        .map(field => `${field} = ?`)
        .join(', ');

    const values = fields.map(
        field => updates[field]
    );

    values.push(guildId);

    db.prepare(`
        UPDATE guilds
        SET ${setClause}
        WHERE guild_id = ?
    `).run(...values);
}

// -----------------------------
// User functions
// -----------------------------

function createUser(userId, guildId) {
    createGuild(guildId);

    const statement = db.prepare(`
        INSERT OR IGNORE INTO users (
            user_id,
            guild_id,
            correct_counts,
            fails
        )
        VALUES (?, ?, 0, 0)
    `);

    statement.run(userId, guildId);
}

function getUser(userId, guildId) {
    createUser(userId, guildId);

    return db.prepare(`
        SELECT *
        FROM users
        WHERE user_id = ?
        AND guild_id = ?
    `).get(userId, guildId);
}

function incrementCorrectCounts(userId, guildId) {
    createUser(userId, guildId);

    db.prepare(`
        UPDATE users
        SET correct_counts = correct_counts + 1
        WHERE user_id = ?
        AND guild_id = ?
    `).run(userId, guildId);
}

function incrementFails(userId, guildId) {
    createUser(userId, guildId);

    db.prepare(`
        UPDATE users
        SET fails = fails + 1
        WHERE user_id = ?
        AND guild_id = ?
    `).run(userId, guildId);
}

// -----------------------------
// Leaderboard functions
// -----------------------------

function getCorrectLeaderboard(guildId, limit = 5) {
    return db.prepare(`
        SELECT user_id, correct_counts, fails
        FROM users
        WHERE guild_id = ?
        ORDER BY correct_counts DESC
        LIMIT ?
    `).all(guildId, limit);
}

function getFailsLeaderboard(guildId, limit = 5) {
    return db.prepare(`
        SELECT user_id, correct_counts, fails
        FROM users
        WHERE guild_id = ?
        ORDER BY fails DESC
        LIMIT ?
    `).all(guildId, limit);
}

// -----------------------------
// Close database gracefully
// -----------------------------

function closeDatabase() {
    db.close();
}

module.exports = {
    db,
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