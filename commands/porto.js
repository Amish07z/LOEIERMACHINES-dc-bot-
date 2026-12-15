const { SlashCommandBuilder, ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder, ChannelType } = require('discord.js');
const config = require('../config');
const db = require('../db');
const { E, hasLevel, levelName, embed } = require('../utils');
const porto = require('../porto');

const commands = [];
const components = [];

commands.push({
  level: 'management',
  data: new SlashCommandBuilder()
    .setName('portochange')
    .setDescription('Pas de huidige porto-frequentie aan')
    .addStringOption((o) => o.setName('frequentie').setDescription('Nieuwe frequentie (bijv. 254)').setRequired(true).setMaxLength(50)),
  async execute(i, client) {
    const freq = i.options.getString('frequentie').trim();
    if (!freq) return i.reply({ content: '❌ Vul een geldige frequentie in.', flags: E });
    await i.deferReply({ flags: E });
    const res = await porto.updateFrequency(client, { frequency: freq, user: i.user });
    return i.editReply({
      embeds: [embed('📻 Porto aangepast', `Frequentie gewijzigd van \`${res.prev}\` naar \`${res.frequency}\`.`)],
    });
  },
});

commands.push({
  level: 'management',
  data: new SlashCommandBuilder()
    .setName('portopanel')
    .setDescription('Plaats of ververs het porto-paneel')
    .addChannelOption((o) => o.setName('kanaal').setDescription('Kanaal (standaard het ingestelde porto-kanaal)').addChannelTypes(ChannelType.GuildText)),
  async execute(i, client) {
    await i.deferReply({ flags: E });
    const target = i.options.getChannel('kanaal');
    const res = await porto.ensurePanel(client, target || null);
    if (!res) return i.editReply('⚠️ Porto-kanaal niet gevonden. Geef een kanaal op of vul `channels.porto` in `config.js`.');
    return i.editReply(res.created ? `✅ Porto-paneel geplaatst in <#${res.msg.channelId}>.` : `✅ Porto-paneel bijgewerkt in <#${res.msg.channelId}>.`);
  },
});

components.push({
  match: (id) => id === 'porto_change',
  async execute(i) {
    if (!hasLevel(i.member, 'management')) {
      return i.reply({
        embeds: [embed('⛔ Geen toegang', `Alleen de leiding (**${levelName('management')}**) kan de porto-frequentie aanpassen.`)],
        flags: E,
      });
    }
    const modal = new ModalBuilder().setCustomId('porto_modal').setTitle('Porto aanpassen');
    const current = db.data.porto?.frequency;
    const input = new TextInputBuilder()
      .setCustomId('frequency')
      .setLabel('Nieuwe frequentie')
      .setStyle(TextInputStyle.Short)
      .setRequired(true)
      .setMaxLength(50)
      .setPlaceholder('Bijv. 254');
    if (current) input.setValue(String(current).slice(0, 50));
    modal.addComponents(new ActionRowBuilder().addComponents(input));
    return i.showModal(modal);
  },
});

components.push({
  match: (id) => id === 'porto_modal',
  async execute(i, client) {
    if (!hasLevel(i.member, 'management')) {
      return i.reply({ content: '⛔ Geen toegang om de porto aan te passen.', flags: E });
    }
    const freq = i.fields.getTextInputValue('frequency').trim();
    if (!freq) return i.reply({ content: '❌ Frequentie mag niet leeg zijn.', flags: E });
    await i.deferReply({ flags: E });
    const res = await porto.updateFrequency(client, { frequency: freq, user: i.user });
    return i.editReply({
      embeds: [embed('📻 Porto aangepast', `Frequentie gewijzigd van \`${res.prev}\` naar \`${res.frequency}\`.`)],
    });
  },
});

module.exports = { commands, components };
