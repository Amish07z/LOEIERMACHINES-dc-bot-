const { Events, ActivityType } = require('discord.js');
const config = require('../config');
const { register } = require('../loader');
const { hasLevel, levelName, embed, E } = require('../utils');
const theme = require('../theme');
const db = require('../db');
const { buildWelkom } = require('../panels');
const { handleMessage } = require('../prefix');

let listeners = [];
function on(client, event, fn) {
  if (event === Events.ClientReady) client.once(event, fn);
  else client.on(event, fn);
  listeners.push([event, fn]);
}

function init(client) {
  on(client, Events.ClientReady, async (c) => {
    console.log(`✅ Ingelogd als ${c.user.tag}`);
    c.user.setActivity(`${config.serverName} • ${theme.MOTTO}`, { type: ActivityType.Watching });
    try {
      const firstReset = !db.data.commandsVisibleReset;
      const n = await register(client.commands, { reset: !!config.resetCommands || firstReset });
      if (firstReset) { db.data.commandsVisibleReset = true; db.save(); console.log('✅ Commands eenmalig gereset.'); }
      console.log(`✅ ${n} slash commands geregistreerd.`);
      setTimeout(() => require('../commands/tickets').ensurePanel(client).catch((e) => console.error('❌ Ticketpaneel plaatsen mislukt:', e.message)), 6000);
      setTimeout(() => require('../porto').ensurePanel(client).catch((e) => console.error('❌ Porto-paneel plaatsen mislukt:', e.message)), 7500);
    } catch (e) {
      console.error('❌ Registreren van commands mislukt (klopt CLIENT_ID/GUILD_ID? Is de bot in de server?):', e.message);
    }
  });

  // Nieuw lid: autorole (memberRoleId) + welkom-embed
  on(client, Events.GuildMemberAdd, async (member) => {
    if (member.guild.id !== config.guildId) return;
    if (!member.user.bot && config.memberRoleId) {
      await member.roles.add(config.memberRoleId, 'Autorole nieuw lid')
        .catch((e) => console.error('Autorole geven mislukt (staat de bot-rol boven de member-rol?):', e.message));
    }
    try {
      if (!config.channels.welkom) return;
      const ch = await client.channels.fetch(config.channels.welkom).catch(() => null);
      if (ch) await ch.send({ ...buildWelkom(member), content: `${member}`, allowedMentions: { users: [member.id] } });
    } catch (err) { console.error('Welkom-bericht mislukt:', err.message); }
  });

  // Lid verlaat de server: bericht in het leave-kanaal
  on(client, Events.GuildMemberRemove, async (member) => {
    if (member.guild.id !== config.guildId || !config.channels.leave) return;
    const ch = await client.channels.fetch(config.channels.leave).catch(() => null);
    if (!ch) return;
    const joined = member.joinedTimestamp ? `<t:${Math.floor(member.joinedTimestamp / 1000)}:R>` : 'onbekend';
    ch.send({
      embeds: [embed(
        theme.title(theme.E.moon, 'Een lid is vertrokken'),
        `**${member.user?.tag || member.id}** (<@${member.id}>) heeft **${config.serverName}** verlaten.\n**Lid sinds:** ${joined}\n**Leden nu:** ${member.guild.memberCount}\n\n*${theme.TAGLINE}*`,
        theme.COLORS.deep,
      ).setThumbnail(member.user?.displayAvatarURL?.({ size: 256 }) || null)],
      allowedMentions: { parse: [] },
    }).catch(() => {});
  });

  on(client, Events.MessageCreate, (message) => handleMessage(message, client));

  on(client, Events.InteractionCreate, async (i) => {
    try {
      if (!i.inGuild()) return;
      if (i.isAutocomplete()) {
        const c = client.commands.get(i.commandName);
        if (c?.autocomplete) await c.autocomplete(i);
        return;
      }
      if (i.isChatInputCommand()) {
        const cmd = client.commands.get(i.commandName);
        if (!cmd) return;
        if (!hasLevel(i.member, cmd.level)) {
          return i.reply({
            embeds: [embed(theme.title('⛔', 'Geen toegang'), `Je hebt geen permissie om \`/${i.commandName}\` te gebruiken.\nVereist: **${levelName(cmd.level)}**.`)],
            flags: E,
          });
        }
        return await cmd.execute(i, client);
      }
      if (i.isButton() || i.isStringSelectMenu() || i.isUserSelectMenu() || i.isModalSubmit()) {
        const h = client.components.find((c) => c.match(i.customId));
        if (h) return await h.execute(i, client);
      }
    } catch (err) {
      console.error(err);
      const msg = { content: '❌ Er ging iets mis bij het uitvoeren hiervan. Check de console.', flags: E };
      if (i.replied || i.deferred) i.followUp(msg).catch(() => {});
      else i.reply(msg).catch(() => {});
    }
  });
}

function destroy(client) {
  for (const [event, fn] of listeners) client.removeListener(event, fn);
  listeners = [];
}

module.exports = { init, destroy };
