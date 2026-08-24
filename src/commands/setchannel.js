const {
    PermissionFlagsBits,
    ChannelType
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

    const channel =
        interaction.options.getChannel(
            'channel'
        );

    if (
        channel.type !==
        ChannelType.GuildText
    ) {
        return interaction.reply({
            content:
                '❌ Please select a text channel.',
            ephemeral: true
        });
    }

    await updateGuild(
        interaction.guild.id,
        {
            channel_id: channel.id
        }
    );

    await interaction.reply({
        content:
            `✅ Counting channel set to ${channel}.\n\n` +
            `Start the game by typing **1** there.`
    });
}

module.exports = {
    execute
};