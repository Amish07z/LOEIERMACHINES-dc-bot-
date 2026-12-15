// Prefix-commando's (! en ?):
// ban, unban, kick, warn, warns, removewarn, timeout/mute, untimeout/unmute, clear/purge, slowmode, lock, unlock
const { PermissionFlagsBits } = require('discord.js');
const config = require('./config');
const db = require('./db');
const theme = require('./theme');
const { hasLevel, levelName, embed, invalidateBans, markDm, outranks, sendToChannel, logEmbed } = require('./utils');
const { doWarn, doRemoveWarn } = require('./modactions');

const PREFIXES = ['!', '?'];
const NO_REASON = 'Geen reden opgegeven';
const MAX_TIMEOUT_MIN = 40320; // Discord-limiet: 28 dagen

const ALIAS = {
  mute: 'timeout',
  unmute: 'untimeout',
  'un-timeout': 'untimeout',
  clear: 'purge',
  unwarn: 'removewarn',
  delwarn: 'removewarn',
};
const COMMANDS = ['ban', 'unban', 'kick', 'warn', 'warns', 'removewarn', 'timeout', 'untimeout', 'purge', 'slowmode', 'lock', 'unlock'];
const LEVEL = { ban: 'management', unban: 'management', warns: 'everyone' }; // rest = staff
const USAGE = {
  ban: '@user [reden]',
  unban: '<id of @user> [reden]',
  kick: '@user [reden]',
  warn: '@user <reden>',
  warns: '[@user]',
  removewarn: '@user <nummer> [reden]',
  timeout: '@user <minuten> [reden]   (ook 30m / 2u / 1d)',
  untimeout: '@user [reden]',
  purge: '<1-100> of all',
  slowmode: '<0-21600>',
  lock: '[reden]',
  unlock: '[reden]',
};

const ID_RE = /^\d{15,25}$/;
const idFrom = (s) => (s ? s.match(/^<@!?(\d{15,25})>$/)?.[1] || (ID_RE.test(s) ? s : null) : null);

function parseMinutes(s) {
  const m = /^(\d+)\s*(m|min|u|h|uur|d|dag)?$/i.exec(s || '');
  if (!m) return null;
  const n = Number(m[1]);
  const unit = (m[2] || 'm').toLowerCase();
  return unit.startsWith('m') ? n : unit === 'd' || unit === 'dag' ? n * 1440 : n * 60;
}

const getMember = (guild, id) => guild.members.cache.get(id) || guild.members.fetch(id).catch(() => null);

const dmQuick = (user, emb) => (markDm(user.id), Promise.race([
  user.send({ embeds: [emb] }).catch(() => {}),
  new Promise((r) => setTimeout(r, 1500)),
]));

const sendLog = (client, message, title, text) => {
  const ctx = { user: message.author, channelId: message.channelId };
  return sendToChannel(client, 'logs', { embeds: [logEmbed(ctx, title, text)], allowedMentions: { parse: [] } });
};

async function handleMessage(message, client) {
  const content = message.content;
  if (!message.guild || message.guild.id !== config.guildId || message.author.bot || !content || !PREFIXES.includes(content[0])) return;

  const prefix = content[0];
  const [rawName, ...args] = content.slice(1).trim().split(/\s+/);
  const name = (rawName || '').toLowerCase();
  const cmd = ALIAS[name] || name;
  if (!COMMANDS.includes(cmd)) return;

  const reply = (t) => message.reply({ content: t, allowedMentions: { repliedUser: false } }).catch(() => {});
  const fail = (t) => reply(`❌ ${t}`);
  const usage = () => fail(`Gebruik: \`${prefix}${name} ${USAGE[cmd]}\``);

  const member = message.member || await message.guild.members.fetch(message.author.id).catch(() => null);
  if (!member) return;
  const level = LEVEL[cmd] || 'staff';
  if (!hasLevel(member, level)) return reply(`⛔ Geen toegang. Vereist: **${levelName(level)}**.`);

  const actorCtx = { guild: message.guild, user: message.author, member, channelId: message.channelId };

  try {
    // ---------- warns ----------
    if (cmd === 'warns') {
      const id = args[0] ? idFrom(args[0]) : message.author.id;
      if (!id) return usage();
      const user = await client.users.fetch(id).catch(() => null);
      const list = db.getWarns(id);
      const text = list.length
        ? list.map((w) => `**Warn ${w.nummer}** • <t:${Math.floor(w.date / 1000)}:d> • <@${w.modId}>\n${w.reason}`).join('\n\n')
        : 'Dit lid heeft geen warns. 🎉';
      return message.reply({
        embeds: [embed(`Warns van ${user?.tag || id} (${list.length})`, text)],
        allowedMentions: { repliedUser: false },
      }).catch(() => {});
    }

    // ---------- warn ----------
    if (cmd === 'warn') {
      const id = idFrom(args[0]);
      const reden = args.slice(1).join(' ').trim();
      if (!id || !reden) return usage();
      const user = await client.users.fetch(id).catch(() => null);
      if (!user) return fail('Gebruiker niet gevonden.');
      const res = await doWarn(actorCtx, client, { user, reden });
      if (res.error) return fail(res.error);
      return message.reply({ embeds: [res.embed], allowedMentions: { repliedUser: false } }).catch(() => {});
    }

    // ---------- removewarn ----------
    if (cmd === 'removewarn') {
      const id = idFrom(args[0]);
      const nummer = Number(args[1]);
      if (!id || !Number.isInteger(nummer) || nummer < 1) return usage();
      const reden = args.slice(2).join(' ').trim() || NO_REASON;
      const res = await doRemoveWarn(actorCtx, client, { userId: id, nummer, reden });
      if (res.error) return fail(res.error);
      return message.reply({ embeds: [res.embed], allowedMentions: { repliedUser: false } }).catch(() => {});
    }

    // ---------- unban ----------
    if (cmd === 'unban') {
      const id = idFrom(args[0]);
      if (!id) return usage();
      const why = args.slice(1).join(' ') || NO_REASON;
      await message.guild.members.unban(id, `${message.author.tag}: ${why}`).catch((e) => {
        throw new Error(e.code === 10026 ? 'Deze gebruiker is niet gebanned.' : e.message);
      });
      invalidateBans(message.guild);
      message.reply({ embeds: [embed('✅ Unban', `<@${id}> (\`${id}\`) is geunbanned.\n**Reden:** ${why}`, theme.COLORS.success)], allowedMentions: { repliedUser: false } }).catch(() => {});
      sendLog(client, message, '✅ Prefix unban', `<@${id}> (\`${id}\`) geunbanned.\nReden: ${why}`);
      return;
    }

    // ---------- ban / kick / timeout / untimeout ----------
    if (['ban', 'kick', 'timeout', 'untimeout'].includes(cmd)) {
      const id = idFrom(args[0]);
      if (!id) return usage();
      const target = await getMember(message.guild, id);
      if (!target && cmd !== 'ban') return fail('Lid niet gevonden.');
      if (target && !outranks(actorCtx, target)) {
        return fail('Je kunt dit lid niet modereren vanwege de rolhiërarchie.');
      }

      let mins = null;
      if (cmd === 'timeout') {
        mins = parseMinutes(args[1]);
        if (!mins || mins < 1 || mins > MAX_TIMEOUT_MIN) return usage();
      }
      const why = (cmd === 'timeout' ? args.slice(2) : args.slice(1)).join(' ') || NO_REASON;
      const auditReason = `${message.author.tag}: ${why}`;
      let title; let text; let color;

      if (cmd === 'ban') {
        if (target && !target.bannable) return fail('De bot kan dit lid niet bannen. Controleer de botrol en permissies.');
        const targetUser = target?.user || await client.users.fetch(id).catch(() => null);
        if (targetUser) await dmQuick(targetUser, embed('🔨 Je bent gebanned', `**Server:** ${config.serverName}\n**Reden:** ${why}`));
        await message.guild.members.ban(id, { reason: auditReason });
        invalidateBans(message.guild);
        title = '🔨 Ban';
        text = `${targetUser ? `${targetUser.tag} (${id})` : id} gebanned.\n**Reden:** ${why}`;
      } else if (cmd === 'kick') {
        if (!target.kickable) return fail('De bot kan dit lid niet kicken.');
        await dmQuick(target.user, embed('👢 Je bent gekickt', `**Server:** ${config.serverName}\n**Reden:** ${why}`));
        await target.kick(auditReason);
        title = '👢 Kick';
        text = `${target.user.tag} gekickt.\n**Reden:** ${why}`;
      } else if (cmd === 'timeout') {
        if (!target.moderatable) return fail('De bot kan dit lid geen timeout geven.');
        await target.timeout(mins * 60000, auditReason);
        await dmQuick(target.user, embed('🔇 Je bent gemuted', `**Server:** ${config.serverName}\n**Duur:** ${mins} min\n**Reden:** ${why}`));
        title = '🔇 Timeout';
        text = `${target.user.tag} timeout: ${mins} minuten.\n**Reden:** ${why}`;
      } else {
        if (!target.isCommunicationDisabled()) return fail('Dit lid heeft geen timeout.');
        if (!target.moderatable) return fail('De bot kan de timeout van dit lid niet weghalen.');
        await target.timeout(null, auditReason);
        title = '🔊 Timeout opgeheven';
        text = `${target.user.tag} heeft weer toegang.${why !== NO_REASON ? `\n**Reden:** ${why}` : ''}`;
        color = theme.COLORS.success;
      }

      message.reply({ embeds: [embed(title, text, color)], allowedMentions: { repliedUser: false } }).catch(() => {});
      sendLog(client, message, `${title} (prefix)`, `**Doel:** <@${id}> (\`${id}\`)\n**Reden:** ${why}`);
      return;
    }

    // ---------- purge / clear ----------
    if (cmd === 'purge') {
      if (!message.guild.members.me?.permissions.has(PermissionFlagsBits.ManageMessages)) return fail('De bot mist Manage Messages.');
      const all = ['all', 'wipe'].includes(args[0]?.toLowerCase());
      const n = Number(args[0]);
      if (!all && (!Number.isInteger(n) || n < 1 || n > 100)) return usage();

      await message.delete().catch(() => {});
      const isFresh = (m) => Date.now() - m.createdTimestamp < 1209600000;
      let removed = 0;
      if (!all) {
        const batch = await message.channel.messages.fetch({ limit: n });
        const fresh = batch.filter(isFresh);
        if (fresh.size) removed = (await message.channel.bulkDelete(fresh, true)).size;
      } else {
        let before;
        for (let p = 0; p < 1000; p++) {
          const batch = await message.channel.messages.fetch({ limit: 100, before });
          if (!batch.size) break;
          before = batch.last().id;
          const fresh = batch.filter(isFresh);
          if (fresh.size) removed += (await message.channel.bulkDelete(fresh, true).catch(() => new Map())).size;
          for (const m of batch.filter((x) => !isFresh(x)).values()) if (await m.delete().then(() => true).catch(() => false)) removed++;
          if (batch.size < 100) break;
        }
      }
      const sent = await message.channel.send({ embeds: [embed('🧹 Purge', `${removed} berichten verwijderd.`)] });
      setTimeout(() => sent.delete().catch(() => {}), 5000);
      sendLog(client, message, '🧹 Purge (prefix)', `**${removed}** berichten verwijderd in <#${message.channelId}>${all ? ' (all)' : ''}.`);
      return;
    }

    // ---------- slowmode ----------
    if (cmd === 'slowmode') {
      if (!message.guild.members.me?.permissions.has(PermissionFlagsBits.ManageChannels)) return fail('De bot mist Manage Channels.');
      const secs = Number(args[0]);
      if (!Number.isInteger(secs) || secs < 0 || secs > 21600) return usage();
      await message.channel.setRateLimitPerUser(secs, `Door ${message.author.tag}`);
      sendLog(client, message, '🐌 Slowmode (prefix)', `<#${message.channelId}> ingesteld op **${secs}s**.`);
      return message.reply({ embeds: [embed('🐌 Slowmode', secs ? `Slowmode staat op **${secs}s**.` : 'Slowmode is uitgeschakeld.')], allowedMentions: { repliedUser: false } });
    }

    // ---------- lock / unlock ----------
    if (cmd === 'lock' || cmd === 'unlock') {
      if (!message.guild.members.me?.permissions.has(PermissionFlagsBits.ManageChannels)) return fail('De bot mist Manage Channels.');
      const lock = cmd === 'lock';
      const why = args.join(' ') || NO_REASON;
      await message.channel.permissionOverwrites.edit(message.guild.roles.everyone, { SendMessages: lock ? false : null }, { reason: `${message.author.tag}: ${why}` });
      sendLog(client, message, lock ? '🔒 Kanaal vergrendeld (prefix)' : '🔓 Kanaal ontgrendeld (prefix)', `<#${message.channelId}>\n**Reden:** ${why}`);
      return message.reply({ embeds: [embed(lock ? '🔒 Kanaal vergrendeld' : '🔓 Kanaal ontgrendeld', `Door ${message.author}.\n**Reden:** ${why}`)], allowedMentions: { repliedUser: false } });
    }
  } catch (e) {
    console.error('Prefix command error:', e);
    return fail(`Uitvoering mislukt: ${e.message}`);
  }
}

module.exports = { handleMessage };
