const { Client, GatewayIntentBits, Collection } = require('discord.js');
require('dotenv').config();

const appoint = require('./commands/appoint');
const appointsetup = require('./commands/appointsetup');

const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMembers]
});

client.commands = new Collection();
client.commands.set('appoint', appoint);
client.commands.set('appointsetup', appointsetup);

client.once('ready', () => {
  console.log(`✅ Logged in as ${client.user.tag}`);
});

client.on('interactionCreate', async interaction => {
  // Slash commands
  if (interaction.isChatInputCommand()) {
    const command = client.commands.get(interaction.commandName);
    if (command) await command.execute(interaction);
  }

  // Buttons & Select Menus
  if (interaction.isButton() || interaction.isStringSelectMenu()) {
    await appointsetup.handleComponent(interaction);
  }

  // Modals
  if (interaction.isModalSubmit()) {
    await appointsetup.handleModal(interaction);
  }
});

client.login(process.env.DISCORD_TOKEN);
