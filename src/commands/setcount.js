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

    const number =
        interaction.options.getInteger(
            'number'
        );

    const guildData =
        await getGuild(
            interaction.guild.id
        );

    const newHighScore =
        Math.max(
            guildData.high_score,
            number
        );

    await updateGuild(
        interaction.guild.id,
        {
            current_count: number,
            last_user_id: null,
            high_score: newHighScore
        }
    );

    await interaction.reply({
        content:
            `✅ Count manually set to **${number}**.\n` +
            `The next number is **${number + 1}**.`
    });
}

module.exports = {
    execute
};