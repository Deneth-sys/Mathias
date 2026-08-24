const {
    getGuild
} = require('../database');

async function execute(interaction) {
    const guildData =
        await getGuild(
            interaction.guild.id
        );

    const channelText =
        guildData.channel_id
            ? `<#${guildData.channel_id}>`
            : 'Not configured';

    const nextNumber =
        guildData.current_count + 1;

    await interaction.reply({
        embeds: [
            {
                title:
                    '📊 Counting Statistics',

                fields: [
                    {
                        name:
                            'Current Count',

                        value:
                            `**${guildData.current_count}**`,

                        inline: true
                    },

                    {
                        name:
                            'Next Number',

                        value:
                            `**${nextNumber}**`,

                        inline: true
                    },

                    {
                        name:
                            'High Score',

                        value:
                            `**${guildData.high_score}**`,

                        inline: true
                    },

                    {
                        name:
                            'Counting Channel',

                        value:
                            channelText,

                        inline: true
                    },

                    {
                        name:
                            'Roast Level',

                        value:
                            `**${guildData.roast_level}**`,

                        inline: true
                    },

                    {
                        name:
                            'Last Counter',

                        value:
                            guildData.last_user_id
                                ? `<@${guildData.last_user_id}>`
                                : 'Nobody yet',

                        inline: true
                    }
                ],

                footer: {
                    text:
                        'Counting Bot'
                }
            }
        ]
    });
}

module.exports = {
    execute
};