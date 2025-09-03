import { DataTypes, Sequelize } from "sequelize"

export const sequelize = new Sequelize({
    dialect: 'sqlite',
    storage: '.tmp/leaderboard.db'
})

export const Leaderboard = sequelize.define('Leaderboard', {
    userId: {
        type: DataTypes.STRING,
        allowNull: false
    },
    userName: {
        type: DataTypes.STRING,
        allowNull: false
    },
    score: {
        type: DataTypes.SMALLINT,
        allowNull: false,
        defaultValue: -256
    }
})
