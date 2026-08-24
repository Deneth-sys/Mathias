const {
    getCorrectLeaderboard,
    getFailsLeaderboard
} = require('../database');

async function execute(interaction) {
    const guildId =
        interaction.guild.id;

    const correct =
        await getCorrectLeaderboard(
            guildId,
            5
        );

    const fails =
        await getFailsLeaderboard(
            guildId,
            5
        );

    const medals = [
        '🥇',
        '🥈',
        '🥉',
        '4️⃣',
        '5️⃣'
    ];

    const correctText =
        correct.length
            ? correct
                .map(
                    (user, index) =>
                        `${medals[index]} <@${user.user_id}> — **${user.correct_counts}** correct`
                )
                .join('\n')
            : 'No counting data yet.';

    const failsText =
        fails.length
            ? fails
                .map(
                    (user, index) =>
                        `${medals[index]} <@${user.user_id}> — **${user.fails}** fails`
                )
                .join('\n')
            : 'No failures yet.';

    await interaction.reply({
        embeds: [
            {
                title:
                    '🏆 Counting Leaderboard',

                fields: [
                    {
                        name:
                            '✅ Most Correct Counts',

                        value:
                            correctText,

                        inline: false
                    },

                    {
                        name:
                            '💀 Hall of Shame',

                        value:
                            failsText,

                        inline: false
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