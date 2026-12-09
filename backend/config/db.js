const { Sequelize } = require("sequelize");
require("dotenv").config();

const isTest = process.env.NODE_ENV === "test";

const sequelize = isTest
    ? new Sequelize({
        dialect: "sqlite",
        storage: ":memory:",
        logging: false
    })
    : new Sequelize(
        process.env.DB_NAME,
        process.env.DB_USER,
        process.env.DB_PASSWORD,
        {
            host: process.env.DB_HOST,
            port: process.env.DB_PORT,
            dialect: "postgres",
            logging: false
        }
    );

const connectDB = async () => {
    try {
        await sequelize.authenticate();

        console.log("Database connected successfully");
    } catch (error) {
        console.error("Database connection failed:");
        console.error(error.message);

        process.exit(1);
    }
};

module.exports = {
    sequelize,
    connectDB
};
