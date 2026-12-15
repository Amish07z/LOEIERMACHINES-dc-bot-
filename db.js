// Simpele JSON-opslag (data.json). Prima voor één Discord-server.
const fs = require('fs');
const path = require('path');

const DIR = process.env.DATA_DIR || __dirname;
fs.mkdirSync(DIR, { recursive: true });
const FILE = path.join(DIR, 'data.json');

let data = {
  warns: [], nextWarnId: 1, // actieve warns
  tickets: {},              // { kanaalId: ticket }
  panels: {},               // { sleutel: { channelId, messageId } }
  porto: { frequency: null, updatedAt: null, updatedBy: null },
};
try { data = { ...data, ...JSON.parse(fs.readFileSync(FILE, 'utf8')) }; } catch {}

let saveTimer = null;
function writeNow() {
  clearTimeout(saveTimer); saveTimer = null;
  fs.writeFileSync(FILE + '.tmp', JSON.stringify(data, null, 2));
  fs.renameSync(FILE + '.tmp', FILE);
}
function save() { if (!saveTimer) saveTimer = setTimeout(() => { try { writeNow(); } catch (e) { console.error('data.json opslaan mislukt:', e.message); } }, 200); }
const flush = () => { if (saveTimer) { try { writeNow(); } catch {} } };
process.on('exit', flush);
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { flush(); process.exit(0); });

module.exports = {
  data,
  save,
  addWarn({ userId, modId, reason, tag = null }) {
    const nummer = Math.max(0, ...data.warns.filter((w) => w.userId === userId).map((w) => w.nummer)) + 1;
    const w = { id: data.nextWarnId++, userId, modId, reason, nummer, tag, date: Date.now() };
    data.warns.push(w); save(); return w;
  },
  getWarns: (userId) => data.warns.filter((w) => w.userId === userId).sort((a, b) => a.nummer - b.nummer),
  getWarnedUsers() {
    const m = new Map();
    for (const w of data.warns) { const e = m.get(w.userId) || { userId: w.userId, tag: null, count: 0 }; e.count++; if (w.tag) e.tag = w.tag; m.set(w.userId, e); }
    return [...m.values()];
  },
  getWarn: (userId, nummer) => data.warns.find((w) => w.userId === userId && w.nummer === nummer) || null,
  removeWarn(userId, nummer) {
    const i = data.warns.findIndex((w) => w.userId === userId && w.nummer === nummer);
    if (i === -1) return null;
    const [w] = data.warns.splice(i, 1); save(); return w;
  },
  setTicket(channelId, t) { data.tickets[channelId] = t; save(); },
  deleteTicket(channelId) { delete data.tickets[channelId]; save(); },
  setPanel(key, ref) { data.panels[key] = ref; save(); },
  setPorto({ frequency, updatedBy }) {
    data.porto = { frequency, updatedAt: Date.now(), updatedBy };
    save();
    return data.porto;
  },
};
