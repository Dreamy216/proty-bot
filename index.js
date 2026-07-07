const {
    Client,
    GatewayIntentBits,
    EmbedBuilder
} = require("discord.js");
require("dotenv").config();

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMembers,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent
    ]
});

// Warning storage
const warnings = new Map();
let logChannelId = null;

// Staff protection
const STAFF_ROLE_NAME = "Staff";

// Swear list
const badWords = [
    "fuck", "fuk", "fck",
    "shit", "sht",
    "bitch", "btch",
    "asshole", "ashole",
    "slut", "sltt",
    "whore", "hore"
];

// Embed builder
function modEmbed(title, color, fields, description = null) {
    const embed = new EmbedBuilder()
        .setTitle(`\u200B\n**${title}**\n\u200B`)
        .setColor(color)
        .setTimestamp()
        .setFooter({ text: "Proty • Moderation System" });

    if (description) embed.setDescription(description);
    if (fields) embed.addFields(fields);

    return embed;
}

// AUTO-MODERATION (safe delete + warn + safe timeout)
client.on("messageCreate", async (message) => {
    if (message.author.bot) return;

    const content = message.content.toLowerCase();

    if (badWords.some(word => content.includes(word))) {
        const userId = message.author.id;
        const member = message.guild.members.cache.get(userId);

        const current = warnings.get(userId) || 0;
        warnings.set(userId, current + 1);

        const embed = modEmbed(
            "⚠️ Auto Warning Issued",
            "#2C2F33",
            [
                { name: "User", value: `<@${userId}>`, inline: true },
                { name: "Reason", value: "Bad language detected", inline: true },
                { name: "Warnings", value: `${current + 1}/3`, inline: true }
            ]
        );

        // SAFE DELETE — prevents shutdown
        if (message.deletable) {
            try {
                await message.delete();
            } catch (err) {
                console.log("Message could not be deleted:", err);
            }
        }

        // Send warning
        await message.channel.send({ embeds: [embed] });

        // Log it
        if (logChannelId) {
            const logChannel = message.guild.channels.cache.get(logChannelId);
            logChannel?.send({ embeds: [embed] });
        }

        // Auto-mute at 3 warnings (SAFE)
        if (current + 1 >= 3) {
            try {
                await member.timeout(60 * 60 * 1000, "Auto-moderation: 3 warnings");
            } catch (err) {
                console.log("Failed to timeout user (missing permissions):", err);
            }

            const muteEmbed = modEmbed(
                "🔇 Auto Mute Applied",
                "#2C2F33",
                [
                    { name: "User", value: `<@${userId}>`, inline: true },
                    { name: "Duration", value: "1 hour", inline: true }
                ]
            );

            await message.channel.send({ embeds: [muteEmbed] });

            warnings.set(userId, 0);
        }
    }
});

// COMMAND HANDLER
client.on("interactionCreate", async (interaction) => {
    if (!interaction.isChatInputCommand()) return;

    const { commandName } = interaction;

    const targetUser = interaction.options.getUser("user");
    const targetMember = targetUser ? interaction.guild.members.cache.get(targetUser.id) : null;
    const isStaff = targetMember?.roles.cache.some(r => r.name === STAFF_ROLE_NAME);

    function denyStaff() {
        const embed = modEmbed(
            "❌ Action Blocked",
            "#2C2F33",
            null,
            `<@${targetUser.id}> is staff and cannot be moderated.`
        );
        interaction.reply({ embeds: [embed], ephemeral: true });
    }

    // /setup
    if (commandName === "setup") {
        const channel = await interaction.guild.channels.create({
            name: "proty-logs",
            type: 0
        });

        logChannelId = channel.id;

        const embed = modEmbed(
            "🛠️ Setup Complete",
            "#2C2F33",
            null,
            "Logging enabled in **#proty-logs**."
        );

        interaction.reply({ embeds: [embed] });
        return;
    }

    // /warn
    if (commandName === "warn") {
        if (isStaff) return denyStaff();

        const reason = interaction.options.getString("reason") || "No reason provided";
        const current = warnings.get(targetUser.id) || 0;
        warnings.set(targetUser.id, current + 1);

        const embed = modEmbed(
            "⚠️ Warning Issued",
            "#2C2F33",
            [
                { name: "User", value: `<@${targetUser.id}>`, inline: true },
                { name: "Reason", value: reason, inline: true },
                { name: "Warnings", value: `${current + 1}/3`, inline: true }
            ]
        );

        await interaction.reply({ embeds: [embed] });

        if (logChannelId) {
            const logChannel = interaction.guild.channels.cache.get(logChannelId);
            logChannel?.send({ embeds: [embed] });
        }

        if (current + 1 >= 3) {
            try {
                await targetMember.timeout(60 * 60 * 1000, "3 warnings");
            } catch (err) {
                console.log("Failed to timeout user (missing permissions):", err);
            }

            const muteEmbed = modEmbed(
                "🔇 Auto Mute Applied",
                "#2C2F33",
                [
                    { name: "User", value: `<@${targetUser.id}>`, inline: true },
                    { name: "Duration", value: "1 hour", inline: true }
                ]
            );

            await interaction.followUp({ embeds: [muteEmbed] });
            warnings.set(targetUser.id, 0);
        }
    }

    // /warnings
    if (commandName === "warnings") {
        const current = warnings.get(targetUser.id) || 0;

        const embed = modEmbed(
            "📄 Warning Status",
            "#2C2F33",
            [
                { name: "User", value: `<@${targetUser.id}>`, inline: true },
                { name: "Warnings", value: `${current}`, inline: true }
            ]
        );

        interaction.reply({ embeds: [embed] });
    }

    // /delwarning
    if (commandName === "delwarning") {
        const current = warnings.get(targetUser.id) || 0;

        if (current <= 0) {
            const embed = modEmbed(
                "🗑️ No Warnings",
                "#2C2F33",
                null,
                `<@${targetUser.id}> has no warnings to delete.`
            );
            return interaction.reply({ embeds: [embed] });
        }

        warnings.set(targetUser.id, current - 1);

        const embed = modEmbed(
            "🗑️ Warning Deleted",
            "#2C2F33",
            [
                { name: "User", value: `<@${targetUser.id}>`, inline: true },
                { name: "Remaining Warnings", value: `${current - 1}`, inline: true }
            ]
        );

        interaction.reply({ embeds: [embed] });
    }

    // /clearwarnings
    if (commandName === "clearwarnings") {
        warnings.set(targetUser.id, 0);

        const embed = modEmbed(
            "🧹 All Warnings Cleared",
            "#2C2F33",
            null,
            `All warnings for <@${targetUser.id}> have been removed.`
        );

        interaction.reply({ embeds: [embed] });
    }

    // /ban
    if (commandName === "ban") {
        if (isStaff) return denyStaff();

        const reason = interaction.options.getString("reason") || "No reason provided";

        await targetMember.ban({ reason });

        const embed = modEmbed(
            "⛔ User Banned",
            "#2C2F33",
            [
                { name: "User", value: `<@${targetUser.id}>`, inline: true },
                { name: "Reason", value: reason, inline: true }
            ]
        );

        interaction.reply({ embeds: [embed] });
    }

    // /kick
    if (commandName === "kick") {
        if (isStaff) return denyStaff();

        const reason = interaction.options.getString("reason") || "No reason provided";

        await targetMember.kick(reason);

        const embed = modEmbed(
            "👢 User Kicked",
            "#2C2F33",
            [
                { name: "User", value: `<@${targetUser.id}>`, inline: true },
                { name: "Reason", value: reason, inline: true }
            ]
        );

        interaction.reply({ embeds: [embed] });
    }

    // /mute
    if (commandName === "mute") {
        if (isStaff) return denyStaff();

        const duration = interaction.options.getInteger("duration");
        const unit = interaction.options.getString("unit");
        const reason = interaction.options.getString("reason") || "No reason provided";

        let ms = 0;
        if (unit === "minutes") ms = duration * 60 * 1000;
        if (unit === "hours") ms = duration * 60 * 60 * 1000;
        if (unit === "days") ms = duration * 24 * 60 * 60 * 1000;

        try {
            await targetMember.timeout(ms, reason);
        } catch (err) {
            console.log("Failed to timeout user (missing permissions):", err);
        }

        const embed = modEmbed(
            "🔇 User Muted",
            "#2C2F33",
            [
                { name: "User", value: `<@${targetUser.id}>`, inline: true },
                { name: "Duration", value: `${duration} ${unit}`, inline: true },
                { name: "Reason", value: reason, inline: true }
            ]
        );

        interaction.reply({ embeds: [embed] });
    }

    // /timeout
    if (commandName === "timeout") {
        if (isStaff) return denyStaff();

        const duration = interaction.options.getInteger("duration");
        const unit = interaction.options.getString("unit");
        const reason = interaction.options.getString("reason") || "No reason provided";

        let ms = 0;
        if (unit === "minutes") ms = duration * 60 * 1000;
        if (unit === "hours") ms = duration * 60 * 60 * 1000;
        if (unit === "days") ms = duration * 24 * 60 * 60 * 1000;

        try {
            await targetMember.timeout(ms, reason);
        } catch (err) {
            console.log("Failed to timeout user (missing permissions):", err);
        }

        const embed = modEmbed(
            "⏳ User Timed Out",
            "#2C2F33",
            [
                { name: "User", value: `<@${targetUser.id}>`, inline: true },
                { name: "Duration", value: `${duration} ${unit}`, inline: true },
                { name: "Reason", value: reason, inline: true }
            ]
        );

        interaction.reply({ embeds: [embed] });
    }

    // /purge
    if (commandName === "purge") {
        const amount = interaction.options.getInteger("amount");

        if (amount < 1 || amount > 500) {
            return interaction.reply({
                embeds: [
                    modEmbed(
                        "❌ Invalid Amount",
                        "#2C2F33",
                        null,
                        "You must choose between **1 and 500** messages."
                    )
                ],
                ephemeral: true
            });
        }

        await interaction.channel.bulkDelete(amount, true);

        const embed = modEmbed(
            "🧹 Messages Purged",
            "#2C2F33",
            [
                { name: "Channel", value: `${interaction.channel}`, inline: true },
                { name: "Amount", value: `${amount}`, inline: true }
            ]
        );

        interaction.reply({ embeds: [embed] });
    }

    // /purgeall
    if (commandName === "purgeall") {
        const amount = interaction.options.getInteger("amount");

        if (amount < 1 || amount > 1000) {
            return interaction.reply({
                embeds: [
                    modEmbed(
                        "❌ Invalid Amount",
                        "#2C2F33",
                        null,
                        "You must choose between **1 and 1000** messages."
                    )
                ],
                ephemeral: true
            });
        }

        const embed = modEmbed(
            "🧹 Global Purge Started",
            "#2C2F33",
            null,
            `Deleting **${amount} messages** in **all channels**...`
        );

        await interaction.reply({ embeds: [embed] });

        interaction.guild.channels.cache.forEach(async (channel) => {
            if (channel.isTextBased()) {
                try {
                    await channel.bulkDelete(amount, true);
                } catch (err) {
                    console.log(`Cannot purge ${channel.name}`);
                }
            }
        });

        const doneEmbed = modEmbed(
            "✅ Global Purge Complete",
            "#2C2F33",
            null,
            `Cleared **${amount} messages** in all text channels.`
        );

        interaction.followUp({ embeds: [doneEmbed] });
    }

    // /emergency
    if (commandName === "emergency") {
        const embed = modEmbed(
            "🚨 EMERGENCY LOCKDOWN",
            "#2C2F33",
            null,
            "All channels have been locked."
        );

        interaction.reply({ embeds: [embed] });

        interaction.guild.channels.cache.forEach(channel => {
            channel.permissionOverwrites.edit(interaction.guild.roles.everyone, {
                SendMessages: false
            });
        });
    }

    // /emergency_finish
    if (commandName === "emergency_finish") {
        const embed = modEmbed(
            "🟢 LOCKDOWN FINISHED",
            "#2C2F33",
            null,
            "All channels have been unlocked."
        );

        interaction.reply({ embeds: [embed] });

        interaction.guild.channels.cache.forEach(channel => {
            channel.permissionOverwrites.edit(interaction.guild.roles.everyone, {
                SendMessages: true
            });
        });
    }
});

client.on("ready", () => {
    console.log(`Logged in as ${client.user.tag}`);
});

client.login(process.env.TOKEN);
