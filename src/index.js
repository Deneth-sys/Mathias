require('dotenv').config();

const express = require('express');

const {
    Client,
    GatewayIntentBits,
    Partials
} = require('discord.js');

const {
    processCountingMessage
} = require('./counting');

const {
    testDatabaseConnection,
    initializeDatabase,
    closeDatabase
} = require('./database');

const setchannel =
    require('./commands/setchannel');

const resetcount =
    require('./commands/resetcount');

const setcount =
    require('./commands/setcount');

const roastlevel =
    require('./commands/roastlevel');

const leaderboard =
    require('./commands/leaderboard');

const stats =
    require('./commands/stats');

// ==========================================
// COMMAND HANDLERS
// ==========================================

const commandHandlers = {
    setchannel,
    resetcount,
    setcount,
    roastlevel,
    leaderboard,
    stats
};

// ==========================================
// EXPRESS HEALTH SERVER
// ==========================================

const app = express();

const PORT = Number(process.env.PORT) || 3000;

app.get('/', (req, res) => {
    res.status(200).send(
        '✅ Mathias Counting Bot is online.'
    );
});

app.get('/health', (req, res) => {
    res.status(200).json({
        status: 'online',
        service: 'counting-bot',
        database: 'supabase-postgresql'
    });
});

const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(
        `🌐 Health server listening on port ${PORT}`
    );
});

// ==========================================
// DISCORD CLIENT
// ==========================================

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent
    ],
    partials: [
        Partials.Channel
    ]
});

// ==========================================
// READY
// ==========================================

client.once('ready', (readyClient) => {
    console.log('');
    console.log('========================================');
    console.log('🚀 COUNTING BOT ONLINE');
    console.log('========================================');
    console.log(
        `🤖 Bot: ${readyClient.user.tag}`
    );
    console.log(
        `🆔 Bot ID: ${readyClient.user.id}`
    );
    console.log(
        `🌐 Servers: ${readyClient.guilds.cache.size}`
    );
    console.log(
        '💾 Database: Supabase PostgreSQL'
    );
    console.log(
        `🌐 Health Server: port ${PORT}`
    );
    console.log('========================================');
    console.log('');
});

// ==========================================
// SLASH COMMANDS
// ==========================================

client.on(
    'interactionCreate',
    async (interaction) => {
        if (!interaction.isChatInputCommand()) {
            return;
        }

        const command =
            commandHandlers[
                interaction.commandName
            ];

        if (!command) {
            console.warn(
                `⚠️ Unknown command: /${interaction.commandName}`
            );

            return;
        }

        try {
            await command.execute(interaction);
        } catch (error) {
            console.error(
                `❌ Error executing /${interaction.commandName}:`,
                error
            );

            const response = {
                content:
                    '❌ Something went wrong while executing that command.',
                ephemeral: true
            };

            try {
                if (
                    interaction.replied ||
                    interaction.deferred
                ) {
                    await interaction.followUp(
                        response
                    );
                } else {
                    await interaction.reply(
                        response
                    );
                }
            } catch (replyError) {
                console.error(
                    '❌ Could not send command error response:',
                    replyError
                );
            }
        }
    }
);

// ==========================================
// COUNTING MESSAGES
// ==========================================

client.on(
    'messageCreate',
    async (message) => {
        try {
            await processCountingMessage(
                message
            );
        } catch (error) {
            console.error(
                '❌ Counting message error:',
                error
            );
        }
    }
);

// ==========================================
// DISCORD ERRORS
// ==========================================

client.on(
    'error',
    (error) => {
        console.error(
            '❌ Discord client error:',
            error
        );
    }
);

client.on(
    'warn',
    (warning) => {
        console.warn(
            '⚠️ Discord warning:',
            warning
        );
    }
);

// ==========================================
// GRACEFUL SHUTDOWN
// ==========================================

let shuttingDown = false;

async function shutdown(signal) {
    if (shuttingDown) {
        return;
    }

    shuttingDown = true;

    console.log('');
    console.log(
        `🛑 Received ${signal}. Shutting down...`
    );

    try {
        await closeDatabase();

        console.log(
            '✅ Database closed.'
        );
    } catch (error) {
        console.error(
            '❌ Failed to close database:',
            error
        );
    }

    try {
        client.destroy();

        console.log(
            '✅ Discord client disconnected.'
        );
    } catch (error) {
        console.error(
            '❌ Failed to disconnect Discord:',
            error
        );
    }

    try {
        server.close(() => {
            console.log(
                '✅ Health server stopped.'
            );

            process.exit(0);
        });

        // Prevent hanging forever while waiting for
        // the HTTP server to close.
        setTimeout(() => {
            process.exit(0);
        }, 5000);
    } catch (error) {
        console.error(
            '❌ Failed to stop health server:',
            error
        );

        process.exit(0);
    }
}

process.on(
    'SIGINT',
    () => shutdown('SIGINT')
);

process.on(
    'SIGTERM',
    () => shutdown('SIGTERM')
);

// ==========================================
// PROCESS ERRORS
// ==========================================

process.on(
    'unhandledRejection',
    (error) => {
        console.error(
            '❌ Unhandled promise rejection:',
            error
        );
    }
);

process.on(
    'uncaughtException',
    (error) => {
        console.error(
            '❌ Uncaught exception:',
            error
        );
    }
);

// ==========================================
// ENVIRONMENT VALIDATION
// ==========================================

if (!process.env.DISCORD_TOKEN) {
    console.error(
        '❌ DISCORD_TOKEN is missing.'
    );

    process.exit(1);
}

if (!process.env.CLIENT_ID) {
    console.error(
        '❌ CLIENT_ID is missing.'
    );

    process.exit(1);
}

if (!process.env.DATABASE_URL) {
    console.error(
        '❌ DATABASE_URL is missing.'
    );

    process.exit(1);
}

// ==========================================
// START APPLICATION
// ==========================================

async function startBot() {
    try {
        console.log(
            '🔄 Connecting to Supabase PostgreSQL...'
        );

        await testDatabaseConnection();

        await initializeDatabase();

        console.log(
            '🔄 Connecting to Discord...'
        );

        await client.login(
            process.env.DISCORD_TOKEN
        );
    } catch (error) {
        console.error(
            '❌ Failed to start bot:',
            error
        );

        process.exit(1);
    }
}

startBot();