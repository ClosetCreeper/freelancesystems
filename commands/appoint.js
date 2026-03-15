const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const fs = require('fs');
const path = require('path');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('appoint')
    .setDescription('Appoint a user to a role type')
    .addUserOption(opt =>
      opt.setName('user').setDescription('The user to appoint').setRequired(true)
    )
    .addStringOption(opt =>
      opt.setName('type').setDescription('The appointment type').setRequired(true)
    ),

  async execute(interaction) {
    const typesPath = path.join(__dirname, '../data/types.json');
    const types = JSON.parse(fs.readFileSync(typesPath, 'utf8'));

    const targetUser = interaction.options.getUser('user');
    const typeName = interaction.options.getString('type').toLowerCase();
    const typeData = types[typeName];

    if (!typeData) {
      return interaction.reply({
        content: `❌ Type \`${typeName}\` doesn't exist. Use **/appointsetup** to create it.`,
        ephemeral: true
      });
    }

    const member = await interaction.guild.members.fetch(targetUser.id);

    // Assign roles
    for (const roleId of typeData.roles) {
      const role = interaction.guild.roles.cache.get(roleId);
      if (role) await member.roles.add(role);
    }

    // Send promotion message to configured channel
    const announceChannel = interaction.guild.channels.cache.get(typeData.announcementChannel);
    if (announceChannel) {
      const embed = new EmbedBuilder()
        .setTitle('🎉 New Appointment!')
        .setDescription(`${targetUser} has been appointed as **${typeData.displayName}**!`)
        .setColor(typeData.color || 0x5865F2)
        .setThumbnail(targetUser.displayAvatarURL())
        .setTimestamp()
        .setFooter({ text: `Appointed by ${interaction.user.tag}` });

      await announceChannel.send({ embeds: [embed] });
    }

    await interaction.reply({
      content: `✅ Successfully appointed ${targetUser} as **${typeData.displayName}**!`,
      ephemeral: true
    });
  }
};
