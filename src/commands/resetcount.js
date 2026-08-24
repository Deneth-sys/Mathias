const {
    PermissionFlagsBits
} = require('discord.js');

const {
    updateGuild,
    getGuild
} = require('../database');

async function execute(interaction) {
    if (
        !interaction.memberPermissions.has(
            PermissionFlagsBits.Administrator
        )
    ) {
        return interaction.reply({
            content:
                '❌ You need Administrator permission to use this command.',
            ephemeral: true
        });
    }

    const guildData =
        await getGuild(
            interaction.guild.id
        );

    await updateGuild(
        interaction.guild.id,
        {
            current_count: 0,
            last_user_id: null
        }
    );

    await interaction.reply({
        content:
            `🔄 Count reset!\n` +
            `Previous count: **${guildData.current_count}**\n` +
            `New count: **0**`
    });
}

module.exports = {
    execute
};