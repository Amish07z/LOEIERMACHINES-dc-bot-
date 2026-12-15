// Vaste berichten van de bot: welkom en commands-overzicht.
const config = require('./config');
const db = require('./db');
const { embed } = require('./utils');
const theme = require('./theme');

async function getChannel(client, id) {
  if (!id) return null;
  return client.channels.fetch(id).catch(() => null);
}

async function upsertPanel(client, key, { want = null, fallback = null, adopt = null }, payload) {
  const ref = db.data.panels[key];
  if (ref && (!want || want.id === ref.channelId)) {
    const ch = await getChannel(client, ref.channelId);
    const msg = ch ? await ch.messages.fetch({ message: ref.messageId, force: true }).catch(() => null) : null;
    if (msg) {
      try { await msg.edit(payload.files?.length ? { ...payload, attachments: [] } : payload); return { msg, created: false }; } catch { /* plaats opnieuw */ }
    }
  }
  const target = want || fallback;
  if (!target) return null;
  if (adopt && target.messages) {
    const recent = await target.messages.fetch({ limit: 50 }).catch(() => null);
    const old = recent?.find((m) => m.author.id === client.user.id && adopt(m));
    if (old) {
      try { await old.edit(payload.files?.length ? { ...payload, attachments: [] } : payload); db.setPanel(key, { channelId: target.id, messageId: old.id }); return { msg: old, created: false }; }
      catch { /* plaats nieuw paneel */ }
    }
  }
  const msg = await target.send(payload);
  db.setPanel(key, { channelId: target.id, messageId: msg.id });
  return { msg, created: true };
}

// ================= WELKOM =================
function buildWelkom(member) {
  const d = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Europe/Amsterdam' });
  const regelsLine = config.channels.regels ? `\n\n${theme.E.scroll} Check ook even de regels in <#${config.channels.regels}> en veel plezier!` : '';
  const e = embed(
    theme.title(theme.E.crown, `WELKOM BIJ ${config.serverName.toUpperCase()}`),
    `${theme.LINE}\nWelkom ${member} in **${config.serverName}**!\nChill, shoot & roll met de boys — **${theme.TAGLINE}**\n${theme.LINE}${regelsLine}`,
    theme.COLORS.primary,
  )
    .setThumbnail(member.user.displayAvatarURL({ size: 256 }))
    .addFields(
      { name: `${theme.E.fire} Lid nummer`, value: `**#${member.guild.memberCount}**`, inline: true },
      { name: `${theme.E.book} Datum`, value: d, inline: true },
      { name: `${theme.E.spark} Scene`, value: theme.MOTTO, inline: false },
      ...(config.appealInviteUrl ? [{ name: '📩 Blijf bereikbaar', value: `Join ook onze backup-server: ${config.appealInviteUrl}`, inline: false }] : []),
    )
    .setFooter({ text: `${config.footerText} • ${theme.TAGLINE}`, ...(theme.logoUrl() ? { iconURL: theme.logoUrl() } : {}) });
  return theme.brandify({ embeds: [e] }, { banner: true });
}

// ================= COMMANDS OVERZICHT =================
const OVERZICHT = [
  ['📖 Algemeen', [
    ['/memberinfo [user]', 'Bekijk informatie over een lid'],
    ['/warns [user]', 'Bekijk de waarschuwingen van een lid'],
    ['/serverinfo', 'Bekijk serverinformatie'],
    ['/avatar [user]', 'Bekijk een avatar op volledige grootte'],
    ['/roles', 'Toon alle serverrollen zonder ze te taggen'],
    ['/uptime', 'Bekijk hoelang de bot online is'],
  ]],
  ['⚔️ Moderatie (Slash)', [
    ['/warn <user> <reden>', 'Geef een waarschuwing'],
    ['/removewarn <lid> <nummer> <reden>', 'Trek een waarschuwing in'],
    ['/kick <user> <reden>', 'Kick een lid'],
    ['/ban <user> <reden>', 'Ban een lid'],
    ['/unban <lid> <reden>', 'Unban een lid (kies uit de lijst)'],
    ['/timeout <user> <minuten> <reden>', 'Geef een timeout'],
    ['/mute <user> <minuten> [reden]', 'Mute een lid'],
    ['/untimeout / /unmute <lid>', 'Haal een timeout of mute weg'],
    ['/clear <aantal>', 'Verwijder recente berichten'],
    ['/clearuser <user> <aantal>', 'Verwijder berichten van één lid'],
    ['/purge <kanaal> <aantal|wipe>', 'Verwijder berichten of wis een kanaalgeschiedenis'],
    ['/slowmode <kanaal> <seconden>', 'Stel slowmode in op een kanaal'],
    ['/lock / /unlock', 'Vergrendel of ontgrendel het kanaal'],
    ['/auditlog', 'Bekijk de laatste 20 auditlog-acties'],
    ['/role add|remove', 'Beheer rollen van een lid'],
  ]],
  ['⌨️ Moderatie Prefix (! of ?)', [
    ['!ban / ?ban', 'Ban met reden'],
    ['!unban / ?unban', 'Unban via gebruikers-ID'],
    ['!kick / ?kick', 'Kick met reden'],
    ['!warn / ?warn', 'Geef een waarschuwing'],
    ['!warns / ?warns', 'Bekijk waarschuwingen van jezelf of een lid'],
    ['!removewarn / ?removewarn', 'Trek een waarschuwing in'],
    ['!timeout / ?timeout (ook !mute / ?mute)', 'Timeout, bijv. 30, 30m, 2u of 1d'],
    ['!untimeout / ?untimeout (ook !unmute / ?unmute)', 'Haal een timeout weg'],
    ['!clear / ?clear & !purge / ?purge', 'Verwijder een aantal berichten of gebruik all'],
    ['!slowmode / ?slowmode', 'Stel slowmode in het huidige kanaal in'],
    ['!lock / ?lock & !unlock / ?unlock', 'Vergrendel of ontgrendel het kanaal'],
  ]],
  ['📻 Porto & RP', [
    ['/portochange <frequentie>', 'Pas de huidige porto-frequentie aan'],
    ['/portopanel [kanaal]', 'Plaats of ververs het porto-paneel'],
  ]],
  ['🎫 Tickets', [
    ['/ticketpanel <kanaal>', 'Plaats het ticketpaneel'],
    ['/claim', 'Claim het ticket'],
    ['/add <user>', 'Voeg een lid toe aan het ticket'],
    ['/remove <user>', 'Verwijder een lid uit het ticket'],
    ['/close <reden>', 'Sluit het ticket (transcript wordt opgeslagen)'],
    ['/rename <naam>', 'Hernoem het ticketkanaal'],
  ]],
  ['🛡️ Beveiliging & Beheer', [
    ['/antinuke', 'Beheer de anti-nuke beveiliging'],
    ['/antinuke-whitelist', 'Toon alle vrijgestelde gebruikers en rollen'],
    ['/commands', 'Plaats of werk dit overzicht bij'],
    ['/huisstijl', 'Zet het Loeiermachines-logo als bot-avatar, server-icoon en banner'],
    ['/changelog', 'Plaats zelf een changelog'],
    ['/sync', 'Registreer slashcommando’s globaal opnieuw'],
    ['/reload <type> <module>', 'Herlaad een command-, event- of pluginmodule'],
  ]],
];

function buildOverzicht(client) {
  const e = embed(
    theme.title(theme.E.book, 'Bot Commands Overzicht'),
    `${theme.LINE}\nHieronder vind je alle commando's van de **${config.serverName}** bot.\n👻 *Ghostping-detectie, autorole, honeypot & volledige logging draaien automatisch op de achtergrond.*\n${theme.LINE}`,
    theme.COLORS.primary,
  );
  for (const [name, list] of OVERZICHT) e.addFields({ name, value: list.map(([c, d]) => `\`${c}\` — ${d}`).join('\n') });
  e.setFooter({ text: `${config.footerText} • ${theme.TAGLINE}`, iconURL: client.user.displayAvatarURL() });
  return theme.brandify({ embeds: [e] }, { logo: true });
}

async function postOverzicht(client, fallback = null) {
  const want = await getChannel(client, config.channels.commands);
  return upsertPanel(client, 'commands', { want, fallback, adopt: (m) => m.embeds.some((e) => /Bot Commands Overzicht/i.test(e.title || '')) }, buildOverzicht(client));
}

module.exports = { upsertPanel, buildWelkom, buildOverzicht, postOverzicht };
