import { SlashCommandBuilder, ButtonBuilder, ButtonStyle, MessageFlags, TextDisplayBuilder, ActionRowBuilder, Emoji, ComponentType } from "discord.js";
import { Leaderboard } from "../db/high_score.js";

const ranks = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A']
const suits = ['clubs', 'spades', 'diamonds', 'hearts']
const suitEmojis = {
    'clubs': '♣️',
    'spades': '♠️',
    'diamonds': '♦️',
    'hearts': '♥️'
}

const deck = Array.prototype.concat(
    ranks.slice(0, -4).flatMap((rank, i) => suits.map(suit => 
        new ButtonBuilder()
            .setCustomId(`${i + 2}-${suit}`)
            .setStyle(ButtonStyle.Success)
            .setLabel(rank)
            .setEmoji(suitEmojis[suit])
            .setDisabled(false)
    )),
    ranks.slice(-4).flatMap((rank, i) => suits.slice(0, 2).map(suit => 
        new ButtonBuilder()
            .setCustomId(`${i + 11}-${suit}`)
            .setStyle(ButtonStyle.Success)
            .setLabel(rank)
            .setEmoji(suitEmojis[suit])
            .setDisabled(false)
    ))
)

export default {
    data: new SlashCommandBuilder()
        .setName('scoundrel')
        .setDescription('Start a new game of scoundrel'),
    async execute(interaction) {
        await interaction.deferReply()
        const shuffle = (array) => {
            let index = array.length

            while (index != 0) {
                let rand = Math.floor(Math.random() * index)
                index--;

                [array[index], array[rand]] = [array[rand], array[index]]
            }
            return array
        }
        let playDeck = shuffle(deck)
        
        let playerHealth = 20
        let playerCompleted = 0
        let handSize = 4

        let hand = playDeck.splice(0, 4)
        let weapon = {
            'strength': 0,
            'durability': 0
        }
        let weaponString = ''

        const info = new TextDisplayBuilder()
            .setContent(`:heart: **${playerHealth}** :black_joker: **${playDeck.length}**` + weaponString)

        const handRow = new ActionRowBuilder()
            .addComponents(hand)

        const redraw = new ButtonBuilder()
            .setCustomId('reroll')
            .setLabel('Reroll')
            .setEmoji('🔁')
            .setStyle(ButtonStyle.Secondary)

        const redrawRow = new ActionRowBuilder()
            .addComponents(redraw)

        const reply = await interaction.editReply({
            flags: MessageFlags.IsComponentsV2,
            components: [
                info,
                handRow,
                redrawRow
            ]
        })

        const collector = reply.createMessageComponentCollector({
            componentType: ComponentType.Button,
            filter: i => i.user.id === interaction.user.id,
            time: 300_000
        })

        collector.on('collect', async i => {
            await i.deferUpdate()
            if (i.customId === 'reroll') {
                playDeck.push(...hand)
                hand = playDeck.splice(0, 4)
                redraw.setDisabled(true)
                handRow.setComponents(hand)
            } else {
                let [value, suit] = i.customId.split('-')
                value = Number(value)
                handSize -= 1
                redraw.setDisabled(true)
                for (const b of hand) {
                    if (b.data.custom_id == i.customId) {
                        b.setDisabled(true).setStyle(ButtonStyle.Secondary)
                        break
                    }
                }
                switch(suit) {
                    case 'spades': case 'clubs':
                        if (weapon.durability >= value) {
                            weapon.durability = value
                            value = Math.max(value - weapon.strength, 0)
                        }
                        playerHealth -= value
                        if (playerHealth <= 0) {
                            // game over
                            const pbScore = await Leaderboard.max('score', {
                                where: {
                                    userId: interaction.user.id
                                }
                            })

                            let score = 0
                            for (const b of hand) {
                                const [v, s] = b.data.custom_id.split('-')
                                if (suits.slice(0, 2).includes(s) && !b.data.disabled) score -= v
                            }
                            for (const b of playDeck) {
                                const [v, s] = b.data.custom_id.split('-')
                                if (suits.slice(0, 2).includes(s)) score -= v
                            }
                            const currentScore = await Leaderboard.create({
                                userId: interaction.user.id,
                                userName: interaction.user.displayName,
                                score: score
                            })
                            let pbString
                            if (pbScore === null || pbScore < score) {
                                pbString = '**NEW HIGHSCORE**'
                            } else {
                                pbString = `Personal best: ${pbScore}`
                            }
                            info.setContent(`# :skull: **GAME OVER**
Score: **${score}**
${pbString}`)
                            await interaction.editReply({
                                components: [info]
                            })
                            playerCompleted = 1
                            return
                        }
                        break
                    case 'diamonds':
                        weapon = {
                            'strength': value,
                            'durability': 15
                        }
                        break
                    case 'hearts':
                        playerHealth = Math.min(playerHealth + value, 20)
                        break
                }
                if (handSize <= 1) {
                    if (playDeck.length < 3) {
                        // victory
                        const pbScore = await Leaderboard.max('score', {
                            where: {
                                userId: interaction.user.id
                            }
                        })

                        let score = playerHealth
                        hand.push(...playDeck)
                        const [lv, ls] = hand[hand.length - 1].data.custom_id.split('-')
                        if (ls === 'hearts') score += Number(lv)
                        const currentScore = await Leaderboard.create({
                            userId: interaction.user.id,
                            userName: interaction.user.displayName,
                            score: score
                        })
                        let pbString
                        if (pbScore === null || pbScore < score) {
                            pbString = '**NEW HIGHSCORE**'
                        } else {
                            pbString = `Personal best: ${pbScore}`
                        }

                        info.setContent(`# :trophy: **VICTORY!**
Score: **${score}**
${pbString}`)

                        await interaction.editReply({
                            components: [info]
                        })
                        playerCompleted = 1
                        return
                    } else {
                        for (const bi in hand)
                            if (!hand[bi].data.disabled) {
                                hand = [hand[bi]]
                                break
                            }
                        hand.push(...playDeck.splice(0, 3))
                        handSize = 4
                        redraw.setDisabled(false)
                    }
                }
            }
            handRow.setComponents(hand)
            weaponString = ((weapon.strength)? `\n:crossed_swords: **${weapon.strength}**${((weapon.durability == 15)? '': ' (' + weapon.durability + ')')}`: '')

            info.setContent(`:heart: **${playerHealth}** :black_joker: **${playDeck.length}**` + weaponString) 
            await interaction.editReply({
                flags: MessageFlags.IsComponentsV2,
                components: [
                    info,
                    handRow,
                    redrawRow
                ]
            })
        })
        collector.on('end', async () => {
            if (!playerCompleted) {
                info.setContent('Game aborted due to inactivity')
                await interaction.editReply({
                    components: [info]
                })
            }
        })

    }
}
