# Loeiermachines • Discord Bot

> *Loeiermachines. Altijd aan.* — **GTA RP • FiveM • Combat**

Community & FiveM GTA RP all-rounder Discord-bot (`discord.js` v14) in **Loeiermachines** huisstijl.

## Starten
1. `npm install`
2. Kopieer `.env.example` naar `.env` en vul `TOKEN`, `CLIENT_ID` en `GUILD_ID` in.
3. Alle kanaal- en rol-ID's staan al ingesteld in `config.js`.
4. `npm start` (vooraf checken: `npm run check`).

**Developer Portal > Bot > Privileged Gateway Intents:** zet **Server Members Intent** en **Message Content Intent** aan.

## Rollen & Toegang (`config.js`)
| Rol / Niveau | ID | Rechten |
|---|---|---|
| **S / WL** (Owner) | `1580055315062460479` | Allerhoogste owner-rol: alle commando's, anti-nuke beheer & whitelist + DM-meldingen |
| **DEV** | `1580254955858698300` | Whitelisted van anti-nuke & volledige admin-rechten |
| **C** (Ticket Admin) | `1580055315062460477` | Ticketpaneel plaatsen, claimen, toevoegen, verwijderen, hernoemen & sluiten |
| **Member** (Autorole) | `1580055314789572775` | Automatisch toegekend aan ieder nieuw lid bij het joinen |

## Kanalen
- **Alle logs:** `1580240720327872726` (moderatie, message logs, ghostpings, ticket transcripts, anti-nuke, porto-wijzigingen)
- **Tickets paneel:** `1580241107021729863` (nieuwe tickets in categorie `1580241208238669925`)
- **Welkom:** `1580055316589056012`
- **Leave:** `1580241326644006912`
- **Regels:** `1580242521869656215`
- **Porto:** `1580242779399921756`
- **Honeypot:** `1580253221237293217`

## Functies
- **Moderatie (Slash + `!` en `?` prefix):**
  - Slash: `/warn`, `/warns`, `/removewarn`, `/kick`, `/ban`, `/unban`, `/timeout`, `/mute`, `/untimeout`, `/unmute`, `/clear`, `/clearuser`, `/purge`, `/slowmode`, `/lock`, `/unlock`, `/role`, `/auditlog`
  - Prefix (`!` of `?`): `ban`, `unban`, `kick`, `warn`, `warns`, `removewarn`, `timeout`/`mute`, `untimeout`/`unmute`, `clear`/`purge`, `slowmode`, `lock`, `unlock`
- **Ghostping-detectie:** plaatst direct een klein embedje in het kanaal zodra iemand tagt en het bericht verwijdert (of de tag wegedit), en logt dit in `1580240720327872726`.
- **Porto-paneel:** live embed in `1580242779399921756` met knop **Porto aanpassen** en `/portochange <frequentie>` / `/portopanel`.
- **Tickets:** automatisch paneel in `1580241107021729863`, tickets in categorie `1580241208238669925`, HTML + thread transcripts naar `1580240720327872726`.
- **Welkom, Leave & Autorole:** nieuw lid krijgt direct rol `1580055314789572775` en een Loeiermachines welkomstkaart.
- **Honeypot:** wie in `1580253221237293217` typt krijgt 7 dagen timeout en het bericht verdwijnt.
- **Anti-nuke & Message-logs:** volledige beveiliging en audit/bericht-logging.
- **Huisstijl (`/huisstijl`):** zet het Loeiermachines-logo en de banner direct als bot-avatar, server-icoon en server-banner.
