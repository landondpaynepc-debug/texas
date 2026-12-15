require('dotenv').config();
const { REST, Routes, SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
if (!process.env.DISCORD_TOKEN || !process.env.DISCORD_CLIENT_ID) throw new Error('Set DISCORD_TOKEN and DISCORD_CLIENT_ID in .env');
const command = new SlashCommandBuilder().setName('support-panel').setDescription('Post the support ticket panel').setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild).toJSON();
new REST({ version: '10' }).setToken(process.env.DISCORD_TOKEN).put(Routes.applicationGuildCommands(process.env.DISCORD_CLIENT_ID, '1581987356980945008'), { body: [command] }).then(() => console.log('Registered support-panel')).catch(console.error);
