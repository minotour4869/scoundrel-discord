import { Events } from "discord.js";
import { Leaderboard } from "../db/high_score.js";

export default {
    name: Events.ClientReady,
    once: true,
    execute(client) {
        Leaderboard.sync()
        console.log("Bot is up")
    }
}
