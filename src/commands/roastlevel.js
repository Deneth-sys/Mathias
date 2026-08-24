const {
    PermissionFlagsBits
} = require('discord.js');

const {
    updateGuild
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

    const level =
        interaction.options.getString(
            'level'
        );

    await updateGuild(
        interaction.guild.id,
        {
            roast_level: level
        }
    );

    const descriptions = {
        mild:
            '🙂 Mild — playful roasts',

        savage:
            '🔥 Savage — much harsher',

        unhinged:
            '💀 Unhinged — absolute chaos'
    };

    await interaction.reply({
        content:
            `✅ Roast level changed to **${level}**.\n` +
            `${descriptions[level]}`
    });
}

module.exports = {
    execute
};