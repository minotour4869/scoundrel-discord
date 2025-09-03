import { Events } from "discord.js";

export default {
    name: Events.InteractionCreate,
    async execute(interaction) {
        if (interaction.isChatInputCommand()) {
            const command = interaction.client.commands.get(interaction.commandName)

            if (!command)
                console.error("No command found")

            console.log(`${interaction.user.tag} invoked command ${interaction.commandName}`)

            try {
                command.execute(interaction)
            } catch (error) {
                console.error(error.message)
            }
        }
    }
}
