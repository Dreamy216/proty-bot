const { REST, Routes } = require("discord.js");
require("dotenv").config();

const commands = [
    {
        name: "setup",
        description: "Setup Proty and enable logging"
    },
    {
        name: "warn",
        description: "Warn a user",
        options: [
            { name: "user", type: 6, description: "User to warn", required: true },
            { name: "reason", type: 3, description: "Reason", required: false }
        ]
    },
    {
        name: "warnings",
        description: "Check a user's warnings",
        options: [
            { name: "user", type: 6, description: "User to check", required: true }
        ]
    },
    {
        name: "delwarning",
        description: "Delete one warning",
        options: [
            { name: "user", type: 6, description: "User", required: true }
        ]
    },
    {
        name: "clearwarnings",
        description: "Clear all warnings",
        options: [
            { name: "user", type: 6, description: "User", required: true }
        ]
    },
    {
        name: "ban",
        description: "Ban a user",
        options: [
            { name: "user", type: 6, description: "User", required: true },
            { name: "reason", type: 3, description: "Reason", required: false }
        ]
    },
    {
        name: "kick",
        description: "Kick a user",
        options: [
            { name: "user", type: 6, description: "User", required: true },
            { name: "reason", type: 3, description: "Reason", required: false }
        ]
    },
    {
        name: "mute",
        description: "Mute a user",
        options: [
            { name: "user", type: 6, description: "User", required: true },
            { name: "duration", type: 4, description: "Duration", required: true },
            {
                name: "unit",
                type: 3,
                description: "Unit",
                required: true,
                choices: [
                    { name: "minutes", value: "minutes" },
                    { name: "hours", value: "hours" },
                    { name: "days", value: "days" }
                ]
            },
            { name: "reason", type: 3, description: "Reason", required: false }
        ]
    },
    {
        name: "timeout",
        description: "Timeout a user",
        options: [
            { name: "user", type: 6, description: "User", required: true },
            { name: "duration", type: 4, description: "Duration", required: true },
            {
                name: "unit",
                type: 3,
                description: "Unit",
                required: true,
                choices: [
                    { name: "minutes", value: "minutes" },
                    { name: "hours", value: "hours" },
                    { name: "days", value: "days" }
                ]
            },
            { name: "reason", type: 3, description: "Reason", required: false }
        ]
    },
    {
        name: "purge",
        description: "Delete messages in this channel (1-500)",
        options: [
            { name: "amount", type: 4, description: "Amount", required: true }
        ]
    },
    {
        name: "purgeall",
        description: "Delete messages in ALL channels (1-1000)",
        options: [
            { name: "amount", type: 4, description: "Amount", required: true }
        ]
    },
    { name: "emergency", description: "Lock all channels" },
    { name: "emergency_finish", description: "Unlock all channels" }
];

const rest = new REST({ version: "10" }).setToken(process.env.TOKEN);

(async () => {
    try {
        console.log("Clearing old commands...");
        await rest.put(
            Routes.applicationGuildCommands(process.env.CLIENT_ID, "1523688764143042701"),
            { body: [] }
        );

        console.log("Registering ALL commands...");
        await rest.put(
            Routes.applicationGuildCommands(process.env.CLIENT_ID, "1523688764143042701"),
            { body: commands }
        );

        console.log("ALL commands registered successfully.");
    } catch (err) {
        console.error(err);
    }
})();
