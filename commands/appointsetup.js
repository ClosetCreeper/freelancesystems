const {
  SlashCommandBuilder, EmbedBuilder, ActionRowBuilder,
  ButtonBuilder, ButtonStyle, StringSelectMenuBuilder,
  ModalBuilder, TextInputBuilder, TextInputStyle
} = require('discord.js');
const fs = require('fs');
const path = require('path');

const typesPath = path.join(__dirname, '../data/types.json');

function loadTypes() {
  return JSON.parse(fs.readFileSync(typesPath, 'utf8'));
}
function saveTypes(data) {
  fs.writeFileSync(typesPath, JSON.stringify(data, null, 2));
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName('appointsetup')
    .setDescription('Create or edit appointment types'),

  async execute(interaction) {
    const types = loadTypes();
    const typeNames = Object.keys(types);

    const embed = new EmbedBuilder()
      .setTitle('⚙️ Appointment Setup')
      .setDescription('Would you like to **create a new type** or **edit an existing one**?')
      .setColor(0x5865F2)
      .addFields(
        typeNames.length > 0
          ? { name: 'Existing Types', value: typeNames.map(t => `• \`${t}\` — ${types[t].displayName}`).join('\n') }
          : { name: 'Existing Types', value: '*None yet*' }
      );

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId('appoint_create').setLabel('➕ Create New').setStyle(ButtonStyle.Primary),
      new ButtonBuilder().setCustomId('appoint_edit').setLabel('✏️ Edit Existing').setStyle(ButtonStyle.Secondary)
        .setDisabled(typeNames.length === 0)
    );

    await interaction.reply({ embeds: [embed], components: [row], ephemeral: true });
  },

  async handleComponent(interaction) {
    const types = loadTypes();

    // ── CREATE: show modal for name/displayName/color ──
    if (interaction.customId === 'appoint_create') {
      const modal = new ModalBuilder()
        .setCustomId('appoint_create_modal')
        .setTitle('Create Appointment Type');

      modal.addComponents(
        new ActionRowBuilder().addComponents(
          new TextInputBuilder().setCustomId('type_key').setLabel('Type Key (no spaces, e.g. administrator)').setStyle(TextInputStyle.Short).setRequired(true)
        ),
        new ActionRowBuilder().addComponents(
          new TextInputBuilder().setCustomId('type_display').setLabel('Display Name (e.g. Administrator)').setStyle(TextInputStyle.Short).setRequired(true)
        ),
        new ActionRowBuilder().addComponents(
          new TextInputBuilder().setCustomId('type_roles').setLabel('Role IDs (comma-separated)').setStyle(TextInputStyle.Paragraph).setRequired(true).setPlaceholder('123456789, 987654321')
        ),
        new ActionRowBuilder().addComponents(
          new TextInputBuilder().setCustomId('type_channel').setLabel('Announcement Channel ID').setStyle(TextInputStyle.Short).setRequired(true)
        ),
        new ActionRowBuilder().addComponents(
          new TextInputBuilder().setCustomId('type_color').setLabel('Embed Color (hex, e.g. #FF5733)').setStyle(TextInputStyle.Short).setRequired(false).setPlaceholder('#5865F2')
        )
      );

      return interaction.showModal(modal);
    }

    // ── EDIT: show dropdown of existing types ──
    if (interaction.customId === 'appoint_edit') {
      const typeNames = Object.keys(types);
      const row = new ActionRowBuilder().addComponents(
        new StringSelectMenuBuilder()
          .setCustomId('appoint_edit_select')
          .setPlaceholder('Select a type to edit...')
          .addOptions(typeNames.map(t => ({ label: types[t].displayName, value: t })))
      );
      return interaction.reply({ content: 'Select which type to edit:', components: [row], ephemeral: true });
    }

    // ── EDIT SELECT: prefill modal with existing data ──
    if (interaction.customId === 'appoint_edit_select') {
      const key = interaction.values[0];
      const t = types[key];
      const modal = new ModalBuilder()
        .setCustomId(`appoint_edit_modal_${key}`)
        .setTitle(`Edit: ${t.displayName}`);

      modal.addComponents(
        new ActionRowBuilder().addComponents(
          new TextInputBuilder().setCustomId('type_display').setLabel('Display Name').setStyle(TextInputStyle.Short).setValue(t.displayName).setRequired(true)
        ),
        new ActionRowBuilder().addComponents(
          new TextInputBuilder().setCustomId('type_roles').setLabel('Role IDs (comma-separated)').setStyle(TextInputStyle.Paragraph).setValue(t.roles.join(', ')).setRequired(true)
        ),
        new ActionRowBuilder().addComponents(
          new TextInputBuilder().setCustomId('type_channel').setLabel('Announcement Channel ID').setStyle(TextInputStyle.Short).setValue(t.announcementChannel).setRequired(true)
        ),
        new ActionRowBuilder().addComponents(
          new TextInputBuilder().setCustomId('type_color').setLabel('Embed Color (hex)').setStyle(TextInputStyle.Short).setValue(t.color ? '#' + t.color.toString(16).padStart(6, '0') : '#5865F2').setRequired(false)
        )
      );

      return interaction.showModal(modal);
    }
  },

  async handleModal(interaction) {
    const types = loadTypes();

    // ── SAVE NEW TYPE ──
    if (interaction.customId === 'appoint_create_modal') {
      const key = interaction.fields.getTextInputValue('type_key').toLowerCase().replace(/\s+/g, '_');
      const display = interaction.fields.getTextInputValue('type_display');
      const roles = interaction.fields.getTextInputValue('type_roles').split(',').map(r => r.trim());
      const channel = interaction.fields.getTextInputValue('type_channel').trim();
      const colorHex = interaction.fields.getTextInputValue('type_color').replace('#', '') || '5865F2';

      types[key] = {
        displayName: display,
        roles,
        announcementChannel: channel,
        color: parseInt(colorHex, 16)
      };
      saveTypes(types);

      return interaction.reply({ content: `✅ Type \`${key}\` (${display}) created!`, ephemeral: true });
    }

    // ── SAVE EDITED TYPE ──
    if (interaction.customId.startsWith('appoint_edit_modal_')) {
      const key = interaction.customId.replace('appoint_edit_modal_', '');
      const display = interaction.fields.getTextInputValue('type_display');
      const roles = interaction.fields.getTextInputValue('type_roles').split(',').map(r => r.trim());
      const channel = interaction.fields.getTextInputValue('type_channel').trim();
      const colorHex = interaction.fields.getTextInputValue('type_color').replace('#', '') || '5865F2';

      types[key] = {
        displayName: display,
        roles,
        announcementChannel: channel,
        color: parseInt(colorHex, 16)
      };
      saveTypes(types);

      return interaction.reply({ content: `✅ Type \`${key}\` updated!`, ephemeral: true });
    }
  }
};
