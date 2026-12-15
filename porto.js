// Porto-paneel: toont de actuele FiveM/GTA RP portofoon-frequentie met knop om aan te passen.
const { ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder } = require('discord.js');
const config = require('./config');
const db = require('./db');
const theme = require('./theme');
const { sendToChannel } = require('./utils');

function buildPortoPayload() {
  const state = db.data.porto || {};
  const freq = state.frequency || config.porto?.defaultFrequency || 'Nog niet ingesteld';
  const rules = (config.porto?.rules || [
    'Deel de porto **nooit** met iemand buiten de gang.',
    '**Iedereen** met een gang-rol moet in de porto zitten.',
    'Alleen de leiding kan de frequentie aanpassen: via de knop hieronder (of `/portochange`).',
  ]).map((r, idx) => `> ${idx + 1}. ${r}`).join('\n');

  const changedLine = state.updatedAt
    ? `Laatst gewijzigd: <t:${Math.floor(state.updatedAt / 1000)}:R>`
    : 'Laatst gewijzigd: *Nog niet gewijzigd*';

  const e = new EmbedBuilder()
    .setColor(theme.COLORS.primary)
    .setTitle(`${theme.E.radio} ${config.serverName} Porto`)
    .setDescription(
      `**Huidige frequentie**\n`
      + `\`\`\`\n${freq}\n\`\`\`\n`
      + `**Regels**\n${rules}\n\n`
      + `${changedLine}`
    )
    .setFooter({
      text: `${config.footerText} • ${theme.MOTTO}`,
      ...(theme.logoUrl() ? { iconURL: theme.logoUrl() } : {}),
    });

  if (state.updatedAt) e.setTimestamp(state.updatedAt);

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId('porto_change')
      .setLabel('Porto aanpassen')
      .setEmoji(theme.E.radio)
      .setStyle(ButtonStyle.Primary),
  );

  return { embeds: [e], components: [row] };
}

async function ensurePanel(client, targetChannel = null) {
  if (config.porto?.enabled === false) return null;
  const ch = targetChannel || (config.channels.porto ? await client.channels.fetch(config.channels.porto).catch(() => null) : null);
  if (!ch?.isTextBased?.()) return null;

  const payload = buildPortoPayload();
  const ref = db.data.panels?.porto;
  let msg = ref && ref.channelId === ch.id ? await ch.messages.fetch({ message: ref.messageId, force: true }).catch(() => null) : null;

  if (!msg) {
    const recent = await ch.messages.fetch({ limit: 50 }).catch(() => null);
    msg = recent?.find((m) => m.author.id === client.user.id && m.components?.some((r) => r.components?.some((c) => c.customId === 'porto_change'))) || null;
  }

  if (msg) {
    await msg.edit({ ...payload, attachments: [] });
    db.setPanel('porto', { channelId: ch.id, messageId: msg.id });
    return { msg, created: false };
  }

  msg = await ch.send(payload);
  db.setPanel('porto', { channelId: ch.id, messageId: msg.id });
  return { msg, created: true };
}

async function updateFrequency(client, { frequency, user }) {
  const prev = db.data.porto?.frequency || 'Nog niet ingesteld';
  db.setPorto({ frequency, updatedBy: user.id });
  const res = await ensurePanel(client).catch((e) => {
    console.error('❌ Porto-paneel bijwerken mislukt:', e.message);
    return null;
  });

  const logEmb = new EmbedBuilder()
    .setColor(theme.COLORS.primary)
    .setTitle(`${theme.E.radio} Porto-frequentie aangepast`)
    .setDescription(`**Door:** ${user} (\`${user.tag || user.username}\`)\n**Oude frequentie:** \`${prev}\`\n**Nieuwe frequentie:** \`${frequency}\``)
    .setFooter({ text: config.footerText, ...(theme.logoUrl() ? { iconURL: theme.logoUrl() } : {}) })
    .setTimestamp();
  await sendToChannel(client, 'logs', { embeds: [logEmb], allowedMentions: { parse: [] } });

  return { prev, frequency, panel: res };
}

module.exports = { buildPortoPayload, ensurePanel, updateFrequency };
