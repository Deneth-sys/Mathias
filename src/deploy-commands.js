require('dotenv').config();

const {
    REST,
    Routes,
    SlashCommandBuilder
} = require('discord.js');

// ==========================================
// VALIDATE ENVIRONMENT VARIABLES
// ==========================================

if (!process.env.DISCORD_TOKEN) {
    console.error(
        '❌ DISCORD_TOKEN is missing from .env'
    );

    process.exit(1);
}

if (!process.env.CLIENT_ID) {
    console.error(
        '❌ CLIENT_ID is missing from .env'
    );

    process.exit(1);
}

// ==========================================
// DEFINE SLASH COMMANDS
// ==========================================

const commands = [
    // --------------------------------------
    // /setchannel
    // --------------------------------------

    new SlashCommandBuilder()
        .setName('setchannel')
        .setDescription(
            'Set the channel used for counting.'
        )
        .addChannelOption(option =>
            option
                .setName('channel')
                .setDescription(
                    'The channel where counting will take place.'
                )
                .setRequired(true)
        )
        .setDefaultMemberPermissions('8'),

    // --------------------------------------
    // /resetcount
    // --------------------------------------

    new SlashCommandBuilder()
        .setName('resetcount')
        .setDescription(
            'Reset the current count to 0.'
        )
        .setDefaultMemberPermissions('8'),

    // --------------------------------------
    // /setcount
    // --------------------------------------

    new SlashCommandBuilder()
        .setName('setcount')
        .setDescription(
            'Manually set the current count.'
        )
        .addIntegerOption(option =>
            option
                .setName('number')
                .setDescription(
                    'The number to set the count to.'
                )
                .setRequired(true)
                .setMinValue(0)
        )
        .setDefaultMemberPermissions('8'),

    // --------------------------------------
    // /roastlevel
    // --------------------------------------

    new SlashCommandBuilder()
        .setName('roastlevel')
        .setDescription(
            'Set the roast intensity.'
        )
        .addStringOption(option =>
            option
                .setName('level')
                .setDescription(
                    'Choose the roast intensity.'
                )
                .setRequired(true)
                .addChoices(
                    {
                        name: 'Mild',
                        value: 'mild'
                    },
                    {
                        name: 'Savage',
                        value: 'savage'
                    },
                    {
                        name: 'Unhinged',
                        value: 'unhinged'
                    }
                )
        )
        .setDefaultMemberPermissions('8'),

    // --------------------------------------
    // /leaderboard
    // --------------------------------------

    new SlashCommandBuilder()
        .setName('leaderboard')
        .setDescription(
            'Show the counting leaderboard.'
        ),

    // --------------------------------------
    // /stats
    // --------------------------------------

    new SlashCommandBuilder()
        .setName('stats')
        .setDescription(
            'Show counting statistics.'
        )
].map(command => command.toJSON());

// ==========================================
// DISCORD REST CLIENT
// ==========================================

const rest = new REST({
    version: '10'
}).setToken(
    process.env.DISCORD_TOKEN
);

// ==========================================
// REGISTER COMMANDS
// ==========================================

(async () => {
    try {
        console.log(
            '🔄 Registering slash commands...'
        );

        await rest.put(
            Routes.applicationCommands(
                process.env.CLIENT_ID
            ),
            {
                body: commands
            }
        );

        console.log(
            `✅ Successfully registered ${commands.length} slash commands.`
        );

        console.log('');
        console.log('Registered commands:');

        for (const command of commands) {
            console.log(
                `   /${command.name}`
            );
        }

        console.log('');
    } catch (error) {
        console.error(
            '❌ Failed to register slash commands:',
            error
        );

        process.exit(1);
    }
})();