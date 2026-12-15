// ============================================================================
//  THEMA – Loeiermachines huisstijl (neon-paars, zwart/zilver, FiveM GTA RP & Combat)
//  Alles wat met uiterlijk te maken heeft staat hier, zodat je op één plek kunt bijsturen.
// ============================================================================
const path = require('path');
const { AttachmentBuilder } = require('discord.js');
const config = require('./config');

// ---- Kleuren (uit de Loeiermachines banner) ----
const COLORS = {
  primary: 0x9333ea,   // neon paars: standaard voor embeds, panelen en logs
  accent: 0xc084fc,    // licht paars: highlights, pins, extra info
  deep: 0x5b21b6,      // diep paars: rustige logs & leave-berichten
  midnight: 0x0f0720,  // zwart/nachtpaars
  // Betekeniskleuren blijven herkenbaar
  success: 0x22c55e,
  warn: 0xf59e0b,
  danger: 0xef4444,
  muted: 0x6b7280,
};

// ---- Teksten ----
const NAME = 'Loeiermachines';
const TAGLINE = 'Loeiermachines. Altijd aan.';
const MOTTO = 'GTA RP • FiveM • Combat';
const LINE = '✦ ━━━━━━━━━━━━━━━━━━━━━━ ✦';
const E = {
  crown: '👑',
  fire: '🔥',
  radio: '📻',
  ghost: '👻',
  gun: '🔫',
  car: '🚓',
  book: '📖',
  spark: '⚡',
  scroll: '📜',
  ticket: '🎫',
  shield: '🛡️',
  bell: '🔔',
  star: '⭐',
  sword: '⚔️',
  moon: '🌙',
};

// Titel in huisstijl: "👑 ・ Titel"
const title = (emoji, text) => `${emoji} ・ ${text}`;

// ---- Afbeeldingen ----
const ASSETS = path.join(__dirname, 'assets');
const FILES = { logo: 'lm-logo.png', banner: 'lm-banner.jpg' };
const brandCfg = () => config.brand || {};
const hasUrl = (k) => !!brandCfg()[`${k}Url`];
const urlOf = (k) => brandCfg()[`${k}Url`] || `attachment://${FILES[k]}`;
const logoUrl = () => brandCfg().logoUrl || null;
const attach = (keys) => keys.filter((k) => !hasUrl(k)).map((k) => new AttachmentBuilder(path.join(ASSETS, FILES[k]), { name: FILES[k] }));

// Zet logo (thumbnail) en/of banner (grote afbeelding) op de eerste embed en voegt de bestanden toe.
function brandify(payload, { logo = false, banner = false } = {}) {
  const first = payload.embeds?.[0];
  if (!first) return payload;
  if (logo) first.setThumbnail(urlOf('logo'));
  if (banner) first.setImage(urlOf('banner'));
  const keys = [logo && 'logo', banner && 'banner'].filter(Boolean);
  const files = attach(keys);
  return files.length ? { ...payload, files: [...(payload.files || []), ...files] } : payload;
}

module.exports = { COLORS, NAME, TAGLINE, MOTTO, LINE, E, title, brandify, urlOf, logoUrl, attach, FILES, ASSETS };
