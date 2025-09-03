import { AllowedMentionsTypes, MessageFlags, SlashCommandBuilder, SlashCommandSubcommandBuilder, TextDisplayBuilder } from "discord.js";
import { sequelize, Leaderboard } from "../db/high_score.js";

export default {
    data: new SlashCommandBuilder()
        .setName('leaderboard')
        .setDescription('Display best score from the game')
        .addSubcommand(
            new SlashCommandSubcommandBuilder()
                .setName('global')
                .setDescription('Display best scores from players worldwide')
        )
        .addSubcommand(
            new SlashCommandSubcommandBuilder()
                .setName('server')
                .setDescription('Display best score from this server\'s members')
        ),
    async execute(interaction) {
        let isGuild = false
        if (interaction.options.getSubcommand() === 'server') {
            if (!interaction.inGuild()) {
                await interaction.reply({
                    content: 'This command can only be used in a server',
                    flags: MessageFlags.Ephemeral
                })
                return
            }
            isGuild = true
        }
        let condition = {
            attribute: [
                'userId', 'userName',
                [sequelize.fn('MAX', sequelize.col('score')), 'score']
            ],
            group: ['userId'],
            order: [[sequelize.fn('MAX', sequelize.col('score')), 'DESC']],
            raw: true
        }
        await interaction.deferReply()
        let leaderboard
        if (!isGuild) {
            condition.limit = 10 
            leaderboard = await Leaderboard.findAll(condition)
        } else {
            leaderboard = await Leaderboard.findAll(condition)
            let serverLeaderboard = []
            for (const record of leaderboard)
                if (!!(await interaction.guild.fetch(record.userId))) {
                    serverLeaderboard.push(record)
                    if (serverLeaderboard.length >= 10) break
                }
            leaderboard = serverLeaderboard
        }
        // console.log(leaderboard)
        if (!leaderboard.length) {
            await interaction.editReply('There\'s no record yet, be the first one to get it!')
            return
        }

        let leaderboardText = ''
        
        for (const i in leaderboard) {
            if (isGuild)
                leaderboardText += `**${Number(i) + 1}.** <@${leaderboard[i].userId}> • ${leaderboard[i].score}\n`
            else
                leaderboardText += `**${Number(i) + 1}. ${leaderboard[i].userName}** • ${leaderboard[i].score}\n`
        }

        const leaderboardComponent = new TextDisplayBuilder().setContent(leaderboardText)
        await interaction.editReply({
            flags: MessageFlags.IsComponentsV2,
            components: [leaderboardComponent]
        })
    }
}
