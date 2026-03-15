const { REST, Routes } = require('discord.js');
require('dotenv').config();

const commands = [
  require('./commands/appoint').data.toJSON(),
  require('./commands/appointsetup').data.toJSON(),
];

const rest = new REST({ version: '10' }).setToken(process.env.DISCORD_TOKEN);

(async () => {
  console.log('Registering slash commands...');
  await rest.put(
    Routes.applicationGuildCommands(process.env.CLIENT_ID, process.env.GUILD_ID),
    { body: commands }
  );
  console.log('✅ Commands registered!');
})();
