require('dotenv').config();

const {
    Client,
    GatewayIntentBits,
    Partials
} = require('discord.js');

const {
    processCountingMessage
} = require('./counting');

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

const {
    closeDatabase
} = require('./database');

const commandHandlers = {
    setchannel,
    resetcount,
    setcount,
    roastlevel,
    leaderboard,
    stats
};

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
    console.log('========================================');
    console.log('🚀 COUNTING BOT ONLINE');
    console.log('========================================');
    console.log(`Bot: ${readyClient.user.tag}`);
    console.log(`Bot ID: ${readyClient.user.id}`);
    console.log(`Servers: ${readyClient.guilds.cache.size}`);
    console.log('Database: SQLite');
    console.log('========================================');
});

// ==========================================
// SLASH COMMANDS
// ==========================================

client.on('interactionCreate', async (interaction) => {
    if (!interaction.isChatInputCommand()) {
        return;
    }

    const command =
        commandHandlers[interaction.commandName];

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
                await interaction.followUp(response);
            } else {
                await interaction.reply(response);
            }
        } catch (replyError) {
            console.error(
                '❌ Could not send error response:',
                replyError
            );
        }
    }
});

// ==========================================
// COUNTING MESSAGES
// ==========================================

client.on('messageCreate', async (message) => {
    try {
        await processCountingMessage(message);
    } catch (error) {
        console.error(
            '❌ Counting message error:',
            error
        );
    }
});

// ==========================================
// DISCORD CLIENT ERROR
// ==========================================

client.on('error', (error) => {
    console.error(
        '❌ Discord client error:',
        error
    );
});

// ==========================================
// WARNINGS
// ==========================================

client.on('warn', (warning) => {
    console.warn(
        '⚠️ Discord warning:',
        warning
    );
});

// ==========================================
// GRACEFUL SHUTDOWN
// ==========================================

let shuttingDown = false;

async function shutdown(signal) {
    if (shuttingDown) {
        return;
    }

    shuttingDown = true;

    console.log(
        `\n🛑 Received ${signal}. Shutting down...`
    );

    try {
        closeDatabase();
        console.log('✅ Database closed.');
    } catch (error) {
        console.error(
            '❌ Failed to close database:',
            error
        );
    }

    try {
        client.destroy();
        console.log('✅ Discord client disconnected.');
    } catch (error) {
        console.error(
            '❌ Failed to disconnect Discord client:',
            error
        );
    }

    process.exit(0);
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
// UNHANDLED ERRORS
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
// ENVIRONMENT CHECK
// ==========================================

if (!process.env.DISCORD_TOKEN) {
    console.error(
        '❌ DISCORD_TOKEN is missing from environment variables.'
    );

    process.exit(1);
}

if (!process.env.CLIENT_ID) {
    console.error(
        '❌ CLIENT_ID is missing from environment variables.'
    );

    process.exit(1);
}

// ==========================================
// LOGIN
// ==========================================

console.log('🔄 Connecting to Discord...');

client.login(
    process.env.DISCORD_TOKEN
);