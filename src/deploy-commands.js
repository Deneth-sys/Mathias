require('dotenv').config();

const {
    REST,
    Routes,
    SlashCommandBuilder
} = require('discord.js');

const commands = [
    new SlashCommandBuilder()
        .setName('setchannel')
        .setDescription('Set the channel used for counting.')
        .addChannelOption(option =>
            option
                .setName('channel')
                .setDescription('The counting channel')
                .setRequired(true)
        )
        .setDefaultMemberPermissions('8'),

    new SlashCommandBuilder()
        .setName('resetcount')
        .setDescription('Reset the current count to 0.')
        .setDefaultMemberPermissions('8'),

    new SlashCommandBuilder()
        .setName('setcount')
        .setDescription('Manually set the current count.')
        .addIntegerOption(option =>
            option
                .setName('number')
                .setDescription('The number to set')
                .setRequired(true)
                .setMinValue(0)
        )
        .setDefaultMemberPermissions('8'),

    new SlashCommandBuilder()
        .setName('roastlevel')
        .setDescription('Set the roast intensity.')
        .addStringOption(option =>
            option
                .setName('level')
                .setDescription('Roast intensity')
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

    new SlashCommandBuilder()
        .setName('leaderboard')
        .setDescription('Show the counting leaderboard.'),

    new SlashCommandBuilder()
        .setName('stats')
        .setDescription('Show counting statistics.')
].map(command => command.toJSON());

if (!process.env.DISCORD_TOKEN) {
    console.error('❌ DISCORD_TOKEN is missing.');
    process.exit(1);
}

if (!process.env.CLIENT_ID) {
    console.error('❌ CLIENT_ID is missing.');
    process.exit(1);
}

const rest = new REST({ version: '10' })
    .setToken(process.env.DISCORD_TOKEN);

(async () => {
    try {
        console.log('🔄 Registering slash commands...');

        await rest.put(
            Routes.applicationCommands(
                process.env.CLIENT_ID
            ),
            {
                body: commands
            }
        );

        console.log('✅ Slash commands registered successfully.');
    } catch (error) {
        console.error(
            '❌ Failed to register slash commands:',
            error
        );
    }
})();