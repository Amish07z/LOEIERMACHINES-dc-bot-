const { Client, GatewayIntentBits, Partials } = require('discord.js');
const config = require('./config');
const { load } = require('./loader');
require('./freshstart').run(); // eenmalig oude cache/changelog-onthoud-bestanden wissen (config.freshStart)

if (!config.token || !config.clientId || !config.guildId) {
  console.error('❌ Vul TOKEN, CLIENT_ID en GUILD_ID in je .env bestand in (kopieer .env.example naar .env).');
  process.exit(1);
}

const I = GatewayIntentBits;
const intents = [I.Guilds, I.GuildMembers, I.GuildModeration, I.GuildMessages, I.MessageContent];
if (config.messageLog?.enabled !== false) {
  intents.push(I.GuildMessageReactions, I.GuildVoiceStates, I.GuildEmojisAndStickers);
}

const client = new Client({
  intents,
  partials: [Partials.Message, Partials.Channel, Partials.Reaction, Partials.User, Partials.GuildMember],
});

const { commands, components } = load();
client.commands = commands;
client.components = components;

require('./security').init(client);   // anti-nuke beveiliging
require('./messagelog').init(client); // uitgebreide message-, voice-, leden- en ban-logs
require('./ghostping').init(client);  // ghostping-detector
require('./honeypot').init(client);   // honeypot-kanaal: typen = 7 dagen timeout
require('./notify').init(client);     // DM's bij unban (met serverlink), timeout en handmatige ban/kick

require('./events/core').init(client);
require('./changelog').init(client);

process.on('unhandledRejection', (e) => console.error('Unhandled rejection:', e));
client.login(config.token);
