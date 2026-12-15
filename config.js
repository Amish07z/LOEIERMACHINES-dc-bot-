require('dotenv').config();

// ============================================================================
//  CONFIG – Loeiermachines Community Discord Bot (GTA RP • FiveM • Combat)
// ============================================================================
module.exports = {
  token: process.env.TOKEN,
  clientId: process.env.CLIENT_ID,
  guildId: process.env.GUILD_ID,

  serverName: 'Loeiermachines',
  footerText: 'Loeiermachines',
  tagline: 'Loeiermachines. Altijd aan.',
  color: 0x9333ea,       // neon paars (Loeiermachines huisstijl)
  logColor: 0x9333ea,

  // ===== HUISSTIJL (zie theme.js & /assets) =====
  brand: {
    logoUrl: '',
    bannerUrl: '',
  },

  // ===== TOEGANG & ROLLEN =====
  // - admin      = server-eigenaar + ownerIds + ownerRoleIds (S / WL) + adminRoleIds (DEV)
  // - management = managementRoleIds, of iedereen met Discord-recht "Beheerder"
  // - staff      = staffRoleIds (+ management), of iedereen met Discord-recht "Leden timeouten"
  // - ticket     = ticketRoleIds (C — ticket admin) + staff + management
  ownerIds: [
    // Optioneel: extra Discord User ID's
  ],
  ownerRoleIds: [
    '1580055315062460479', // S / WL — allerhoogste owner rol
  ],
  adminRoleIds: [
    '1580055315062460479', // S / WL — allerhoogste owner rol
    '1580254955858698300', // DEV — whitelisted & admin toegang
  ],
  managementRoleIds: [
    '1580055315062460479', // S / WL
    '1580254955858698300', // DEV
  ],
  staffRoleIds: [
    // Voeg hier eventueel extra moderator-rol-ID's toe
  ],
  ticketRoleIds: [
    '1580055315062460477', // C — ticket admin
  ],

  // ===== ANTI-NUKE =====
  antinukeAdminIds: [],
  antinukeDmIds: [],
  antinukeOwnerRoleId: '1580055315062460479', // S / WL ontvangt alle anti-nuke meldingen in DM
  antinukeWhitelistRoleIds: [
    '1580254955858698300', // DEV — whitelisted van anti-nuke
    '1580055315062460479', // S / WL — owner rol ook whitelisted
  ],

  appealInviteUrl: '',
  inviteUrl: '',

  // ===== AUTOROLE (bij joinen) =====
  // Ieder nieuw lid krijgt direct bij het joinen automatisch deze member-rol.
  memberRoleId: '1580055314789572775',

  // ===== HONEYPOT =====
  // Wie in dit kanaal typt krijgt direct een timeout en het bericht wordt verwijderd.
  honeypot: {
    enabled: true,
    channelId: '1580253221237293217',
    timeoutMinutes: 7 * 24 * 60, // 7 dagen
    exemptRoleIds: [],
  },

  // ===== GHOSTPING =====
  // Stuurt een klein embedje in het kanaal zodra iemand tagt en het bericht verwijdert (of de tag wegedit).
  ghostping: {
    enabled: true,
    detectEdits: true,     // ook melden als iemand een tag uit een bericht weghaalt via bewerken
    maxAgeMinutes: 30,     // alleen berichten die binnen X minuten na versturen zijn verwijderd/bewerkt
    ignoreBots: true,
    logToChannel: true,    // ook een melding in het algemene logkanaal
  },

  // ===== PORTO =====
  porto: {
    enabled: true,
    defaultFrequency: 'Nog niet ingesteld',
    rules: [
      'Deel de porto **nooit** met iemand buiten de gang.',
      '**Iedereen** met een gang-rol moet in de porto zitten.',
      'Alleen de leiding kan de frequentie aanpassen: via de knop hieronder (of `/portochange`).',
    ],
  },

  // ===== WARNS =====
  warnTimeouts: { 3: 60, 5: 1440 },

  freshStart: '1',
  changelog: {
    pingDev: false,
  },
  resetCommands: false,

  // ===== KANALEN (ALLE logs naar 1580240720327872726) =====
  channels: {
    logs: '1580240720327872726',        // ALLE bot-logs
    messageLogs: '1580240720327872726', // berichten, voice, leden, bans
    ticketLogs: '1580240720327872726',  // ticket transcripts & meldingen
    antinuke: '1580240720327872726',    // anti-nuke meldingen
    ghostPing: '1580240720327872726',   // ghostping logs
    commands: '',
    welkom: '1580055316589056012',      // welkom kanaal
    leave: '1580241326644006912',       // leave kanaal
    regels: '1580242521869656215',      // regels kanaal
    porto: '1580242779399921756',       // porto kanaal
    tickets: '1580241107021729863',     // tickets paneel kanaal
    changelog: '',
  },

  // ===== MESSAGE LOGS (messagelog.js) =====
  messageLog: {
    enabled: true,
    contentIntent: true,
    ignoreBots: false,
    ignoredChannels: [],
    ignoredCategories: [],
    ignoredUsers: [],
    saveAttachments: true,
    cacheSize: 5000,
    events: {
      create: false,
      delete: true, bulkDelete: true, edit: true, pin: true,
      reactions: true, voice: true, members: true, bans: true,
      server: true, // serverinstellingen, rollen, kanalen, emoji's & stickers
    },
  },

  // ===== TICKETS =====
  ticketCategoryId: '1580241208238669925',
  ticketTypes: [
    { key: 'support', label: 'Support', description: 'Vraag of hulp nodig van de leiding/ticket-admin', emoji: '🛠️', categoryId: '1580241208238669925' },
    { key: 'report', label: 'Melding', description: 'Meld een speler, klacht of probleem', emoji: '🚨', categoryId: '1580241208238669925' },
    { key: 'gang', label: 'Gang / RP', description: 'Vragen over FiveM, GTA RP of Loeiermachines', emoji: '🔫', categoryId: '1580241208238669925' },
    { key: 'overig', label: 'Overig', description: 'Alles wat niet in de andere categorieën past', emoji: '💬', categoryId: '1580241208238669925' },
  ],
};
