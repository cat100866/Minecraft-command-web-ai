# MC Command Studio · Minecraft Java & Bedrock Edition Command Generator

This repository is fully AI-managed.

本 README 在下方提供完整中文版（[Chinese version](#chinese-version)）。

A purely static Minecraft Java & Bedrock Edition command generator website: **pick a version → pick a command → fill in values → copy the command**.
Java Edition covers 37 version profiles, 105 releases and 107 command & tool entries (1.0 → 26.4.1); Bedrock Edition targets the latest release only (client **26.71**, verified against dedicated server **BDS 1.26.71.1**) with **90 commands** and no historical version splitting. Every picker ships with the version-filtered registry and supports search by English name, Chinese name or ID alongside a swipe-friendly list. Optionally connect an OpenAI-compatible AI assistant to generate commands from plain language, and optionally run a local server to validate syntax against the real vanilla server.

**Languages**: the `EN / 中文` button in the top bar switches the interface language (saved in `localStorage` under `mcgen.lang.v1`). In English mode the registry pickers show English names first with Chinese subtitles, and the AI assistant answers in English.

---

## 1. Quick start

The site is purely static — **no build step**. Serve the folder with any static file server:

```bash
cd /workspace
python3 -m http.server 8788 --bind 127.0.0.1
# then open http://127.0.0.1:8788/ in a browser
```

> It must be opened over HTTP (`file://` blocks `fetch('config.json')` and the clipboard API).

To deploy on Nginx / GitHub Pages / object storage, upload `index.html`, `css/`, `js/` and `config.json` (`server/` is optional, see below).

### Project layout

```
index.html              Page skeleton, top bar, datalists (slots / dialog targets), script order
css/app.css             All styles: dark emerald theme, pixel icons, responsive (1280 / 1120 / 980 / 760 / 480 / 420)
config.json             Default settings (AI endpoint and validator URL), editable per deployment
js/
  data.js               Registry generated from 26.4.1 official data (1,686 items, 1,311 blocks and
                        903 block states, 163 entities, 41 effects, 43 enchantments, 40 attributes,
                        48 potions, 128 particles, 68 biomes, 51 damage types, 52 structures,
                        2,049 sounds, 59 gamerules)
  command-tree.js       Brigadier command tree exported from the 26.4.1 server (used by 44 wizard commands)
  versions.js           37 version profiles, 105 releases, command availability tables (CMD_SINCE / CMD_REMOVED)
  gamerules.js          Gamerule names per version (camelCase before 1.21.11, snake_case afterwards)
  commands.js           Command order, aliases, shared builders for JSON text / SNBT / colors / enchantments
  option-since.js       First-release version of every picker option and item-to-enchantment compatibility map
  desc.js               Chinese-name mapping, procedural 16×16 pixel icons and line icons
  forms-a…f.js          64 form-based commands (including 5 tools: itemmodel / book / sign / drop / selector)
  picker.js             Global swipe picker (search, keyboard navigation, touch support, chunked rendering)
  wizard.js             Command-tree wizard (breadcrumbs, sub-command buttons, argument cards, live preview)
  i18n-dict.js          English dictionary (Chinese source → English, ~1,500 entries) and version codenames
  i18n.js               Bilingual engine: dictionary + dynamic sentence rules + DOM translation and switching
  format-bar.js         Per-segment vanilla colour palette (16 colours, default colour, hex on 1.16+, bold/italic/underline/strikethrough/obfuscated, live preview)
  legacy-items.js       Pre-flattening numeric item IDs (1.0–1.12.2) with per-version availability and name mapping
  entity-nbt.js         Entity-specific NBT field registry (102 entities, 318 fields) with Chinese/English notes and per-version availability
  entity-fields.js      Entity-specific field panel: renders the fields of the selected entity with expandable ">" descriptions
  item-nbt.js           Item-specific component / NBT field registry (11 categories, per-version availability, bilingual notes) from Minecraft Wiki
  item-fields.js        Item-specific field panel: food, consumable, bundle/container contents (one level), crossbow projectiles, stack size …
  reverse.js            Two-way command parser: maps edits in the generated command back to form fields
  bedrock-data.js       Bedrock 26.71 data & syntax templates: 90 commands, 293 template variants, 1,707 items, 1,355 blocks,
                        103 entities, 37 effects, 40 enchantments, 70 biomes, 61 structures, 22 selector arguments
  bedrock-forms.js      Bedrock shared form engine, picker bindings and dedicated /give and /gamerule forms
  bedrock-forms-b.js    Bedrock template-driven forms, modern /execute clause-chain builder and remaining commands
  bedrock-i18n.js       Bedrock English dictionary (845 entries merged into MC.i18nEn)
  app.js                Routing, home, Java & Bedrock generators (Java has two-way command editing; Bedrock edits via forms), AI chat, settings modal, validation
server/
  validator.py          Optional: local syntax validator (Python stdlib, drives a real 26.4.1 server)
  local_hub.py          Optional: all-in-one local gateway (hosts the site, reverse-proxies /ai, proxies /validate)
  README.md             Validator deployment and limitations
```

---

## 2. Version model (Java Edition)

- Range: **1.0 (the first Java Edition release) → 26.4.1 (current latest)**, 37 profiles in total.
- Each profile represents a span in which the command system did not change (e.g. `1.20.3` covers 1.20.3–1.20.4, `legacy-1.8` covers 1.8–1.8.9); every release inside a span can be picked directly from its profile.
- Whenever commands change between releases, a new profile is opened:

| Era | Profiles | Key changes (examples) |
| --- | --- | --- |
| legacy-1.0 → legacy-1.12 | 1.0–1.2.5, 1.3, 1.4.2, 1.4, 1.5, 1.6, 1.7, 1.8, 1.9, 1.11, 1.12 | Numeric item IDs, `/give … count data {NBT}`, `/execute @p x y z`, `Text1..Text4` signs, numeric enchantment IDs; 1.4.2 is its own profile (adds `/clear`, `/tell`, `/weather`, `/gamerule`, `/spawnpoint`, `/difficulty`; 1.3.1 has no `/tell` on the console) |
| 1.13 → 1.20.4 | 1.13, 1.13.1, 1.14, 1.15, 1.16, 1.17, 1.18, 1.18.2, 1.19, 1.19.3, 1.19.4, 1.20, 1.20.2, 1.20.3 | Flattening, NBT right after the item (`item{NBT}`), `execute … run`, new commands such as `item` / `loot` / `place` / `fillbiome` / `ride` |
| 1.20.5 → 1.21.4 | 1.20.5, 1.21, 1.21.2, 1.21.4 | Data components `item[...]`, `attribute_modifiers` lists, attribute IDs without the `generic.` prefix, `custom_model_data` float/string map, `item_model` |
| 1.21.5 → 1.21.11 | 1.21.5, 1.21.6, 1.21.9, 1.21.11 | `click_event:{action,command}`, **structured text components inside NBT/SNBT** (`custom_name={text:…}`, `pages:[{text:…}]`), dialog / waypoint / fetchprofile / stopwatch commands, snake_case gamerules |
| 26.x | 26.1, 26.2, 26.3, 26.4 | `/swing`, world clock, `/compute`, `/posteffect`, `/item` slot source; **5 attributes added in 26.2** (`air_drag_modifier`, `bounciness`, `friction_modifier`, `name_tag_distance`, `below_name_distance`). The attribute picker is filtered per version (32 in 1.21.2–1.21.5, 35 in 1.21.6–26.1, 40 in 26.2+) |

Once you pick a profile and a release on the home page you enter that release's generator, and **the command list, form fields and generated syntax all switch to that version** (e.g. 1.12.2 `/give`, 1.20.4 NBT syntax and 1.21.11 snake_case gamerules are never mixed).

---

## 3. Command coverage (107 entries)

- **59 dedicated forms**: `give / setblock / fill / clone / summon / effect / enchant / attribute / clear / experience / gamemode / difficulty / teleport / spawnpoint / setworldspawn / damage / ride / rotate / spreadplayers / tag / item / data / execute / loot / random / tick / schedule / function / return / title / tellraw / particle / playsound / stopsound / time / weather / gamerule / locate / locatebiome / placefeature / place / fillbiome / replaceitem / waypoint / dialog / stopwatch / swing / fetchprofile / toggledownfall / achievement / blockdata / entitydata / testfor / testforblock / testforblocks / stats / selector …`
- **5 tool forms**: `itemmodel` (item models), `book` (written books and **command books**: pages split by `---`, each page is text or carries a button bound to a `run_command` click event executed as the clicker), `sign` (commands embedded in signs, as `/setblock` or `/give`), `drop` (loot drops), `selector` (target selectors copied as a snippet or embedded elsewhere).
- **43 command-tree wizards**: `forceload / advancement / ban / ban-ip / banlist / bossbar / compute / datapack / debug / deop / help / jfr / kick / kill / list / me / msg / tell / op / pardon / pardon-ip / perf / posteffect / publish / recipe / reload / save-all / save-off / save-on / say / scoreboard / seed / setidletimeout / spectate / stop / team / teammsg / test / transfer / trigger / version / whitelist / worldborder`. Wizards walk the official Brigadier command tree step by step (sub-command buttons, argument cards, breadcrumb back), choosing an appropriate control per argument type (registry picker, entity selector, coordinates, enum dropdown, etc.).

### Pickers (swipe + search)

- Every registry argument shares one bottom-sheet picker: a **swipe list** (80 rows per batch, auto-loading when scrolled to the end) plus a **search box**.
- Search matches **Chinese name, English name and ID**, including fuzzy matches after stripping `minecraft:`, underscores and spaces; `↑ / ↓ / Enter / Esc` work from the keyboard, and swiping on touch devices never selects by accident.
- **Item, block and potion pickers are filtered by the selected version**: for instance, 1.21.5 only lists entries that existed in 1.21.5, so the 1.21.9 "The Copper Age" copper bars, chest, chain, tools and shelf do not appear until you switch to 1.21.9 or later. Entries added after 1.14 carry an "added in" tag (e.g. `1.21.9+`); baseline entries from 1.14 or earlier carry none.
- The attribute picker is filtered the same way (32 in 1.21.2–1.21.5, 35 in 1.21.6–26.1, 40 in 26.2+); entities, sounds, particles, enchantments, biomes, structures, damage types and dialog targets are all built in. Entity arguments in wizards also offer `@s / @p / @a / @e` quick buttons alongside free input.

---

## 4. AI Command Assistant (optional)

The "AI Command Assistant" at the bottom of the home page unlocks after configuring an API.

### Configuration

1. Open **API Settings** in the top-right corner (or the "API Settings" button in the chat panel).
2. Enter **Base URL** (OpenAI-compatible, e.g. `https://api.openai.com/v1`, DeepSeek, Qwen, Moonshot, or the `/v1` address of a local Ollama / vLLM), **model name** and **API key**, enable "Enable AI chat", and optionally click "Test Connection" (`GET {baseUrl}/models`).
3. "Save Settings" — settings are stored only in your browser's `localStorage` (key `mcgen.settings.v1`) and never uploaded anywhere. `config.json` only holds defaults (pre-fill a Base URL and model name there if you like; never put a key in the file).
4. **Test connection diagnostics**: a successful `GET {baseUrl}/models` reports the number of models; `404` retries `{baseUrl}/v1/models` and completes the Base URL for you; `401/403` points at the key; a network-level failure triggers an extra `no-cors` probe to distinguish **"service reachable but blocked by CORS"** from **"request never reached the service"**, each with tailored advice. Local endpoints (`127.0.0.1`, LAN IPs or the `/ai` gateway) may leave the API key blank.

### Local AI troubleshooting (CORS / mixed content / 127.0.0.1)

> **Symptom**: "Test Connection" says `Failed to fetch`, and the request shows status **0** in DevTools → Network with only a dozen milliseconds and no response body. The request was blocked at the network layer — **it is not a key or parameter problem** (a wrong key returns 401, a wrong path returns 404).

| Cause | Explanation |
| --- | --- |
| ① The local API sends no CORS headers | Local services (Ollama / LM Studio / home gateways / in-app services) usually do not return `Access-Control-Allow-Origin`; with an `Authorization` header the browser sends an `OPTIONS` preflight first, and a failed preflight also shows status 0. |
| ② Mixed content / embedded WebView | If the page is served over `https://` (a library link) or inside an app WebView, requests to `http://127.0.0.1` count as mixed content and are blocked (Android WebView forbids cleartext HTTP subresources by default). |
| ③ `127.0.0.1` means the wrong device | `127.0.0.1` always refers to the device showing the page. On a phone, `127.0.0.1:7863` reaches the phone itself, not the computer running the AI service. |

If the local service has its own CORS switch you can use it directly: restart Ollama with `OLLAMA_ORIGINS=*`, enable CORS / LAN access in LM Studio's server settings, or make another gateway return `Access-Control-Allow-Origin` and allow the `Authorization` request header. Otherwise use the same-origin gateway below.

**Recommended fix: the same-origin gateway `server/local_hub.py`** (Python standard library only; one process hosts the site, proxies `/ai/*` to the local AI with CORS headers and OPTIONS preflight, and proxies `/validate` to the validator):

```bash
# Run on the computer hosting the AI service (example: local AI at 127.0.0.1:7863/v1)
python3 server/local_hub.py --upstream http://127.0.0.1:7863/v1 --port 8790
```

On startup it prints the loopback and LAN addresses and the upstream reachability probe. Then:

- Open `http://127.0.0.1:8790/` on the computer, or `http://<lan-ip>:8790/` on a phone on the same Wi-Fi (site and AI share an origin — no CORS or mixed-content issues at all);
- In API Settings set Base URL to **`/ai`**, enter the model name your local service uses, and leave the API key blank when the service does not need one (for services that do, enter their key, e.g. the `sk-…` given by the app);
- When the upstream lacks `/v1` (`--upstream http://127.0.0.1:7863`), the test gets a 404 and completes the URL to `/ai/v1` automatically;
- When the upstream is down, the page shows the gateway's `HTTP 502: local gateway cannot reach upstream … Connection refused` instead of an opaque `Failed to fetch`;
- The validator can be proxied the same way: set the validator URL to `/validate` (defaults to proxying `http://127.0.0.1:8765/validate`; change it with `--validator` or leave it blank to disable).

**Still failing behind a public tunnel (cpolar / ngrok)?**

A tunnel only provides reachability; it does not add CORS headers. If the tunnel log (e.g. cpolar's HTTP Requests panel) shows:

```
OPTIONS /v1/models   405 Method Not Allowed   ← browser CORS preflight; local API has no OPTIONS/CORS headers
GET     /v1/models   401 Unauthorized         ← key-less probe rejected by the local API
```

then requests do reach the local API (that is what "there is output" means) but the browser still fails the CORS preflight. The right move is to **point the tunnel at the gateway on 8790 instead of 7863**:

```bash
# 1) Start the gateway first (Termux on a phone or a computer; upstream is local 7863)
python3 server/local_hub.py --upstream http://127.0.0.1:7863/v1 --port 8790
# 2) Point the tunnel at 8790 (cpolar example; on the same phone you can also just open http://127.0.0.1:8790/)
cpolar http 8790
```

Then either usage works:

- Open the tunnel URL `https://<tunnel-domain>/` (site and `/ai` share an origin) with Base URL `/ai`;
- Or keep the original site and set Base URL to `https://<tunnel-domain>/ai` (the gateway adds `Access-Control-Allow-Origin`, preflight and allowed headers for cross-origin requests).

If cpolar shows an interstitial page on first visit, click through once. If the local AI requires a key (`GET /v1/models` returns 401), enter it in the site's API Settings (the same key as in the app), or leave it blank to read the error first.

The settings modal contains the same guidance as a collapsible section ("Local AI won't connect? (CORS / in-app WebView / 127.0.0.1)").

### How it works

- Request: `POST {baseUrl}/chat/completions`, `Authorization: Bearer <apiKey>` (omitted when the key is blank), `stream: false`, 90 s timeout, with the last 10 turns of context.
- Base URL accepts absolute addresses and same-origin relative paths such as `/ai` (with `local_hub.py`).
- The system prompt is built dynamically by `buildSystemPrompt(release)` for the **target release selected in the chat panel**: release number, top-level commands available in that release, and version-specific syntax notes (legacy numeric IDs / 1.13–1.20.4 NBT / 1.20.5+ data components / 1.21.2 attribute list / 1.21.4 model map / 1.21.5+ `click_event` / 1.21.11+ snake_case / 26.x syntax), asking the model to output only complete `/…` commands without placeholders. When the interface language is English, it also asks for the explanation in English first and keeps commands and code blocks untranslated.
- Replies render code blocks with one-click "Copy" or "Open in generator" (shown only when the first-line command exists in that release; it opens the matching generator and selects the command).
- Failures show a localized reason (timeout / CORS / non-JSON / 401 / gateway 502, etc.) and a "Retry" button; network-level failures mention CORS, a stopped service or the wrong `127.0.0.1`.
- **CORS note**: direct browser requests require the API to allow CORS. For local AI or providers that disallow browser cross-origin calls, proxy through `server/local_hub.py` (or your own reverse proxy) and point Base URL at the proxy (`/ai`).

---

## 5. Server-side syntax validation (optional)

The "Validate syntax" button at the bottom-right of the generator preview sends the current command to a local validation service, which parses it with a **real Minecraft 26.4.1 vanilla server** and returns the result. Deployment, environment variables and limitations are documented in [`server/README.md`](server/README.md).

- Default URL: `http://127.0.0.1:8765/validate` (editable in the settings modal or via `validate.url` in `config.json`).
- The validator only bundles a **26.4.1** server: validating another version shows "only 26.4.1 is supported" instead of a misleading error.
- Snippets such as `@e[type=zombie]` (a picker fragment rather than a full `/…` command) are not sent.
- `publish` only exists on the integrated singleplayer server and cannot be validated on a dedicated server; the UI explains this.

---

## 6. Validation status

Apart from 26.4.1, which uses the bundled validator, every sample was checked by filling in the web form, copying the generated command and pasting it into the console of the matching official server (verifying there were no `Unknown / Incorrect argument / Expected / Malformed` parse errors):

| Official server | Samples | Result |
| --- | --- | --- |
| 26.4.1 | 64 default form outputs + 42 rich-state samples + 27 wizard flows | all passed |
| 1.21.11 | 50 (snake_case gamerules, `click_event` signs, `item_model` with float/string maps) | 50 / 50 |
| 1.21.5 | 50 | 50 / 50 |
| 1.21.4 | 50 | 50 / 50 |
| 1.21.2 | 50 | 50 / 50 |
| 1.20.5 | 50 (data components, `custom_model_data` integers, `written_book_content`) | 50 / 50 |
| 1.20.4 | 50 (legacy NBT, `display.color`, `CustomModelData`, `Text1..Text4` signs) | 50 / 50 |
| 1.18.2 | 44 | 44 / 44 |
| 1.17.1 | 44 | 44 / 44 |
| 1.16.5 | 43 | 43 / 43 |
| 1.15.2 | 42 | 42 / 42 |
| 1.14.4 | 42 | 42 / 42 |
| 1.13 | 39 (1.13 syntax checked on a 1.14 server) | 39 / 39 |
| 1.12.2 | 29 (numeric enchantment IDs, `/execute @p ~ ~ ~`, `/locate Village`) | 29 / 29 |
| 1.8.9 | 25 | 25 / 25 |

Version-boundary bugs found and fixed during validation (all fixed and re-checked): `/give` on 1.13–1.20.4 lacked `display.color` dyeing; 1.14 `/schedule` rejects `append/replace` and has no `clear`; 1.11–1.15 `/locate` accepts capitalized type names while 1.16–1.17 only accepts lowercase namespaced-less IDs; `/execute` before 1.13 uses the legacy syntax; legacy command sets missed `gamerule`, `fill`, `clone`, etc. Since 1.21.5, text components inside NBT no longer parse JSON strings (they display as literal text), so structured SNBT is emitted and switched by version. The attribute registry was calibrated per version too: `camera_distance`, `waypoint_receive_range` and `waypoint_transmit_range` exist since 1.21.6; `air_drag_modifier`, `below_name_distance`, `bounciness`, `friction_modifier` and `name_tag_distance` exist since 26.2 (probed per version with `/give … attribute_modifiers` on the official server), and 1.21.2–1.21.5 no longer offer attributes that did not exist yet.

Dedicated re-checks were also run for **command books (written books)**, item `custom_name` / `lore`, entity `CustomName` and sign click events: 5 samples each on 26.4.1, 1.21.5, 1.21.4, 1.20.5, 1.13, 1.12.2 and 1.8.9 were all accepted by the matching official server. On 26.4.1 / 1.21.5 / 1.21.4 / 1.20.5 we also dropped generated items and placed signs in the world and read them back with `/data get`, confirming that 1.21.5+ structured SNBT components (`pages:[{text:…,extra:[{…click_event:{action:'run_command',command:'…'}}]}]`, `custom_name={text:…}`) and 1.20.5–1.21.4 JSON string components are stored correctly per version.

Three user-generated commands were spot-checked (a 1.21.4 `/ride` with `diamond_sword` components, a 26.4.1 `diamond_sword` component set, and a 1.21.1 command book): `/ride`, the 26.4.1 sword and the 1.21.1 book (two pages of nested JSON, line breaks, click/hover events, `written_book_content` persistence) all passed the matching official server. In the 1.21.4 sword, a wrongly selected `air_drag_modifier` (added in 26.2) was rejected by the 1.21.4 server; replacing it with `movement_speed` (present in 1.21.4) made the whole command pass, and `/summon item` + `/data get entity` confirmed that the `custom_name`/`lore` JSON strings were parsed into text components and the modifier was stored. The root cause was fixed by filtering the attribute picker per version (see above).

**Full-site traversal regression (36 profiles, real and fake players)**: a headless browser walked every visible form and wizard entry of all 36 profiles, producing 2,631 default outputs (26 of them picker `@e` fragments, not sent), which were then executed one by one on the matching official server (2,605 commands): the 24 profiles from 1.14 to 26.4.1 ran on Fabric servers with the Carpet mod and a `Bot` fake player (`execute as Bot at @s run …`); 1.8.9, 1.9.4, 1.11.2, 1.12.2 and 1.13.2 used a mineflayer protocol bot (with `@s` replaced by the player name where legacy versions required it); 1.2.5, 1.4.2, 1.4.7, 1.5.2, 1.6.4, 1.7.10 and 1.13 were executed via console RCON. Results: 498 passed, 1,590 passed with notes, 226 runtime-dependent (datapack not loaded, console/target-less, test position in air, etc.), 243 intentionally skipped (stop, debug, jfr, perf, test, locate, help, etc.) and 33 syntax errors — all of them `/publish` (30) and 26.2+ `/unpublish` (3), which only exist on the integrated singleplayer server and are reported as unknown on a dedicated server by design. In addition, 15 samples for 1.12.2 timed out late in the bot audit when that server version crashed on a concurrent `Ticking player` modification; they were executed individually on a 1.12.2 console and all were accepted (including `/stats entity … set …`, `/testfor` and `/testforblock`).

Issues fixed during this traversal:
- Version comparison (`atLeast/before`) now recognises both profile ids (`legacy-1.8`) and release numbers (`1.8`, `1.7.2`); unknown versions count as not satisfied. Previously `book`/`sign` `since:'1.8'` and `drop` `'1.7.2'` failed to parse, making them appear in 1.0–1.6.
- Legacy command sets corrected per real-server tests: 1.2.5 has no `kill`, `me` or `msg`; `testforblock`, `achievement` and `setidletimeout` exist since 1.7; `teammsg` since 1.14; `kill` was removed in 1.13–1.14 and re-added in 1.15.
- SNBT on 1.13–1.13.2 only accepts double-quoted strings: books, signs, item names/lore, entity Tags/CustomName and `name=` selector arguments with spaces now use double quotes there.
- Signs: 1.7–1.12 generate `/setblock … minecraft:standing_sign 0 replace {…}` (the item is `minecraft:sign`), 1.13–1.13.2 generate `minecraft:sign{…}`; the dropped-item entity name is `Item` in 1.7–1.10.2 and `minecraft:item` since 1.11.
- `/summon` and wizard entity arguments on 1.7–1.10.2 are converted to legacy names (`Zombie`, `LavaSlime`, `Item`, `ArmorStand`, etc.).
- `/stats` gained the "target selector to write to" field, producing `/stats entity <source> set <criterion> <target> <objective>`.
- `/locate`: 1.16–1.18.1 uses lowercase structure names without a namespace (e.g. `village`); namespaced IDs are accepted from 1.18.2 onwards.
- 1.2.5: `/time set` only accepts numeric ticks; `/xp <player> <level>` has reversed argument order; `/tp` only supports player-to-player (`/tp A B`); default targets such as `/give` are player names (1.2.5 has no `@p/@s` selectors).
- `/fill`, `/setblock`, `/clone filtered` and `/testforblock` map common modern block names back to pre-1.13 IDs (e.g. `stone_bricks → stonebrick`).
- `/ban-ip` and `/pardon-ip` example arguments are IP addresses; the `/publish` note states that it only works on the integrated server.
- On 1.12 and earlier `/gamemode` requires a target player (legacy versions do not default to yourself): the field is required with `@p` as default and outputs legacy mode abbreviations `s/c/a/sp`.
- On 1.12 and earlier `/kill` requires a target: the wizard fills in `@s` by default, producing `/kill @s`.
- `/testfor` `type=` needs capitalised legacy entity names on 1.8–1.10: those profiles default to `@e[type=Zombie]` and convert selector `type=zombie` etc. to `type=Zombie`.
- `/playsound` on 1.8–1.12 has no source category argument, so the form hides the category selector by version and outputs `/playsound <sound> <player> <coords> …`; `/clone` offsets the default destination by 6 blocks so source and destination never overlap.
- Wizards convert entity selectors and arguments by version (1.7–1.10.2 outputs legacy entity names such as `Zombie`, `Item`, `LavaSlime`).

The local AI pipeline was regression-tested in a browser against a mock local service (no CORS headers, simulating an OpenAI-compatible API on port 7863): test connection through the `local_hub.py` same-origin `/ai` (blank API key) and chat generation; diagnosis of "reachable but blocked by CORS" when connecting directly to a CORS-less service; diagnosis of "request never reached the service" for an unreachable port; 401 passthrough; `HTTP 502` with explanation when the upstream is down; 404 auto-completion to `/ai/v1` when the upstream lacks `/v1`, followed by successful chat; and a 390 px mobile settings modal with no horizontal overflow. All passed.

**Command-set verification against official servers (2026-12-22)**: the `help` output of the official Java server was collected for 48 releases (1.2.5, 1.3.1, 1.4.2, 1.4.4, 1.5.1, 1.6.1, 1.7.2, 1.8, 1.9, 1.11, 1.12, 1.13, 1.13.1, 1.13.2, 1.14, 1.14.4, 1.15, 1.16, 1.17, 1.18, 1.18.2, 1.19, 1.19.3, 1.19.4, 1.20, 1.20.1, 1.20.2, 1.20.3, 1.20.4, 1.20.5, 1.20.6, 1.21, 1.21.1, 1.21.2, 1.21.3, 1.21.4, 1.21.5, 1.21.6, 1.21.7, 1.21.8, 1.21.9, 1.21.10, 1.21.11, 26.1, 26.2, 26.3, 26.4, 26.4.1) and compared command by command with `js/versions.js`: **all 37 profiles match exactly** (no missing or extra command); every profile whose span holds more than one release was checked on all of its releases and they agree. Legacy `noSelector` was confirmed on 1.4.2 as well (`/give @p` → "That player cannot be found"); 1.4.2 `/kill` without a target is rejected on the console ("You must specify which player"), 1.2.5 `/time set day` returns 0 and 1.3.1 rejects `noon`/`midnight`, 1.3.1 `/tell` is "Unknown command"; 26.2/26.4 have no `/unpublish` while 26.3 adds `/compute` and `/posteffect` relative to 26.2.

All 37 profiles (covering every release from 1.0 to 26.4.1) have now been exercised on the matching official server; 1.0–1.2.4 share the 1.2.5 command set. If you find an entry that does not work, please report it.

---

## 7. Known limitations

- The registry (items, blocks and their states, entities, sounds, etc.) comes from 26.4.1 official data. **Items, blocks and potions are filtered by version** (strictly by introduction version from 1.14 onwards; for the 1.13–1.14 span, items added in 1.14 were removed using the 1.13.2 official registry). Entities, enchantments, particles, sounds and other categories are not filtered per version and still show the full 26.4.1 list; using an entry that did not exist in an older version will be rejected by the server.
- The 1.13-and-earlier item baseline comes from the 1.14 registry: a few entries added during flattening (e.g. trident, turtle shell) may still be listed for older versions; trust the in-game result.
- Blocks and entities in legacy profiles (1.12.2 and earlier) are still displayed with modern IDs; generation only auto-maps common entries (e.g. `stone_bricks → stonebrick`, `minecraft:zombie → Zombie`, `magma_cube → LavaSlime`). Choosing another modern name will be rejected by the legacy server — use that version's old ID / name instead. 1.2.5 has no `@p/@s` selectors, so targets must be online player names; 1.2.5 RCON and console do not support `/kill`, `/me` or `/msg`.
- Since 26.3, sign text and waxing are described by dedicated components `sign_text_front`, `sign_text_back` and `waxed`; when placed, `front_text` / `is_waxed` in `block_entity_data` is overridden by the dedicated component (MC-313171), and click commands additionally need `allow_op_features:1b` in `block_entity_data` to run. The sign form generates separately for 26.3+ and 26.2−, and `/give` sets `block_entity_data.id` to `minecraft:sign` or `minecraft:hanging_sign` depending on the block type.
- Command book click actions run as the clicker, so **the clicker must have OP permission (cheats enabled in singleplayer)**; regular players only see the button label. Since 1.21.5, text components in book pages, item names/lore and entity names use structured SNBT (`{text:'…', click_event:{action:'run_command',command:'…'}}`); 1.20.5–1.21.4 still use JSON strings in NBT (`'{"text":"…","clickEvent":{"action":"run_command","value":"…"}}'`); earlier versions write raw page JSON strings. Both the forms and the AI prompt switch accordingly.
- Legacy sound and particle names: particles drop the `minecraft:` prefix automatically (usable on 1.8 / 1.12); sounds keep modern registry names (e.g. `entity.experience_orb.pickup`), and a few sound names may differ on very old 1.8 clients.
- Advanced content such as attribute modifier NBT (1.13–1.16.5) and custom components (1.20.5+) has a "Custom NBT / components (advanced)" input that fully overrides the generated output.
- The validator only supports 26.4.1 and needs a local Java runtime plus the official server jar (see `server/README.md`).
- The AI assistant is optional and its output depends on the model; run "Validate syntax" or check in-game once more. If local AI (e.g. `127.0.0.1:7863`) will not connect, it is usually CORS, mixed content or the `127.0.0.1` target — see section 4 and use `server/local_hub.py` for same-origin access.
- The English UI uses DOM-layer translation with a dictionary and rules (`js/i18n-dict.js`, `js/i18n.js`); when adding Chinese copy, add the matching English entry. Commands, item IDs, NBT/SNBT and code blocks are never translated. A few long runtime-composed sentences may still contain Chinese — please report them.

---

## 8. Development & extending

- Add or adjust version profiles: edit `P` (`def(...)` calls) and `legacySets` in `js/versions.js`.
- Add a form-based command: call `MC.defCmd({ id, cat, icon, name, usage, desc, render(pid), afterRender?, build(pid) })` in any `forms-*.js`; `build` reads fields via `val('field')` and returns the command string. Forms re-render whenever `pid` changes, so version branches only need `V.atLeast(pid, 'x.y')` / `V.isLegacy(pid)`.
- Command-tree wizards need no per-command code: as long as `command-tree.js` contains the command node, `MC.installTreeCommands()` attaches a wizard automatically.
- Defaults live in `config.json`; settings saved in the browser (`localStorage`) override `config.json` and can be reset with "Restore Defaults" in the settings modal.
- Adding UI copy and English: add a "Chinese source → English" entry to `MC.i18nEn` in `js/i18n-dict.js`; dynamic sentences with numbers or versions go into `RULES` in `js/i18n.js`. Mark nodes that must not be translated with `data-no-i18n` (or class `no-i18n`); version codenames live in `MC.i18nCodenames`.

---

## Bedrock Edition (latest release 26.71)

- Entry point: the top-bar **基岩版指令 / Bedrock Commands** link or the Bedrock banner on the home page opens `#/v/bedrock-latest/1.26.71.1`. Bedrock is intentionally **not** part of `MC.versions.profiles` and never mixes with Java's 37 profiles / 105 releases.
- Baseline: client **26.71**, backed by official dedicated server **BDS 1.26.71.1**. Syntax, enums and optional arguments come from the real server parser and live console probes rather than `/help` text alone.
- Coverage: **90 commands** with **293 syntax template variants** plus three dedicated builders:
  - `/give`: searchable Bedrock item picker (1,707 items) returning bare IDs (e.g. `copper_horse_armor`, no `minecraft:` prefix), count, data/aux value (auto-filled `0` when components are used), and item component JSON (e.g. `{"minecraft:keep_on_death":{}}`).
  - `/gamerule`: camelCase Bedrock rule names (e.g. `keepInventory`, `spawnRadius`) with boolean / integer / `playerwaypoints` modes and a query-all variant.
  - `/execute`: modern clause-chain builder (`as / at / positioned / positioned as / rotated / facing / in / align / anchored / if / unless / on` and `run`), supporting add/remove/reorder clauses and presets. Legacy Java-style `/execute @p ~ ~ ~` is not generated.
- Bedrock syntax notes baked into the forms:
  - `fog` uses `push` / `pop` / `remove` (with biome/entity targeting modes); `packstack` uses `client verbose` etc.; `serveridentity` uses `status`.
  - `loot` paths omit the `loot_tables/` prefix (e.g. `chests/simple_dungeon`).
  - `transfer` accepts player name or UUID; `tellraw` / `titleraw` emit compact raw JSON text; strings containing spaces are double-quoted automatically (slashes are not quoted).
  - `teleport` / `tp` destination supports coordinates or target selectors; pickers for blocks, entities, effects, enchantments, biomes and structures insert bare IDs (biomes keep `minecraft:`).
  - Generated chat commands include a leading `/`. When entering them in the **BDS server console**, omit the leading `/` (BDS console rejects `/` with `Unknown command: /`).
- Two-way command-box editing is disabled for Bedrock commands (edit through the form above); all Bedrock UI copy is bilingual via `js/bedrock-i18n.js`.
- Verification: all 90 commands, every template variant and language switching were exercised in a real browser (Playwright) with zero console/page errors, and representative generated commands (random item `/give` with all optional options plus `setblock`, `fill`, `execute`, `gamerule`, `summon`, `effect`, `enchant`, `teleport`, `locate`, `fog`, `packstack`, `tellraw`, etc.) were verified on a live **BDS 1.26.71.1** server.

---

## Changelog

- **2027-01-02 — Added Minecraft Bedrock Edition command generator (latest release 26.71, verified on BDS 1.26.71.1).** Added a dedicated Bedrock mode (`#/v/bedrock-latest/1.26.71.1`) alongside Java Edition without changing Java's 37 profiles / 105 releases: 90 commands with 293 server-probed syntax template variants plus dedicated builders for `/give` (1,707-item picker, bare IDs, auto `data=0` with components), `/gamerule` (camelCase names, boolean/integer/`playerwaypoints` modes) and modern `/execute` clause chains (no legacy `/execute @p ~ ~ ~`); Bedrock registries for blocks (1,355), entities (103), effects (37), enchantments (40), biomes (70), structures (61) and 22 target-selector arguments; full Chinese/English UI support via `js/bedrock-i18n.js` (845 entries). Verified with browser end-to-end tests across all 90 commands and template variants (0 console/page errors) and representative generated commands (including a random-item `/give` with all optional options selected) executed on an official BDS 1.26.71.1 server.

- **2026-12-30 — 复核外部第二轮检查报告（10 项修正）并完成改后复查。** 按真实官方服务端结果逐项修正：① 1.21.5+ 文本组件 `hover_event` 的 `show_text` 载荷键名由 `text` 改为 `value`（1.21.5 与 26.4.1 实测 `text` 报错、`value` 通过，修复成书等悬停提示失效）；② `/place feature` 与 1.18.2 `/placefeature` 默认地物由不存在的 `minecraft:trees_oak` 改为实测可放置的 `minecraft:oak`；③ `/place jigsaw` 修复参数错位，新增目标池名（`<target>` 资源位置）字段，按 `<pool> <target> <max_depth> <pos>` 输出；④ `/place template` 旋转与镜像下拉控件接入输出（`none / clockwise_90 / clockwise_180 / counterclockwise_90` 与 `none / left_right / front_back`），`/place` 表单按类型联动显隐相关字段；⑤ `/item modify` 修饰器按版本分支：26.3+ 用 `{type:"minecraft:set_count",count:5}`，1.20.5–26.2 保持 `{function:...}`（实测 26.2 及以下只认 `function`），1.20.4 及更早不支持内联 SNBT、默认改用资源位置 ID（`minecraft:example`），非 `{` 输入不再被强行包花括号；⑥ `/tick sprint` 步进量留空自动补 `1t`（裸 `sprint` 非可执行终点）；⑦ `/data` 切换 `dtype` / `srcKind` 自动刷新目标默认值并在 build 兜底错配（block → `~ ~ ~`、entity → `@s`、storage → `test:data`）；⑧ 验证器 CORS 在保留同源与管理指令黑名单的同时，放行本机回环任意端口来源（`127.0.0.1` / `localhost` / `[::1]`），并让 `ALLOW_ORIGIN=*` 真正表示通配，且就绪后先跑标记热身指令以避开冷启动初次存档窗口（复查实测发现），同步修正文档；⑨ 前端路由 `#/v/<未知>` 不再回落到 26.4 档案，直接回首页；⑩ 首页终端演示 `/give` 指令补齐空格、逗号并改用 1.21.5+ 结构化 SNBT `custom_name`，README 入口数由 108 更正为实测的 107（59 专属表单 + 5 工具表单 + 43 向导）。全部修复均通过浏览器交互断言与官方服务端实测复查。
  Verified and fixed 10 items from a second external report against real vanilla servers: 1.21.5+ hover_event show_text now uses `value` instead of `text`; default feature ID for `/place feature` and 1.18.2 `/placefeature` is `minecraft:oak` (not `trees_oak`); `/place jigsaw` argument order fixed with a `<target>` pool-name field; template rotation/mirror controls wired and `/place` fields toggled per type; `/item modify` branches by version (`type` on 26.3+, `function` on 1.20.5–26.2, resource-location ID on <=1.20.4 where inline SNBT is unsupported); `/tick sprint` defaults empty time to `1t`; `/data` dtype/srcKind switching syncs and validates targets; validator CORS allows loopback origins on any port and honors explicit `ALLOW_ORIGIN=*` while keeping the admin-command blocklist; unknown `#/v/<id>` routes return to landing instead of falling back to 26.4; hero mock command uses valid 26.4.1 SNBT with proper spacing; README entry count corrected from 108 to 107.

- **2026-12-30 — 逐条核验并修复外部 Bug 报告（B1–B8）。** 双向编辑反向解析修复：映射式附魔 `enchantments={sharpness:5}` / `stored_enchantments={...}` 此前复用了剥方括号的字符串，花括号未剥掉导致附魔 id 变成 `{sharpness` 而被静默过滤；1.8–1.12.2 旧版数字附魔 `16s`/`5s` 的 SNBT 类型后缀未剥，被判为非法 id 与 NaN 等级而丢失（现在仅对纯数字 id 剥后缀，不误伤 `thorns` 等名字）。通用差异匹配不再把新增 token 匹配到任意空表单控件（如把多余的 `bogus` 吞成 `custom_name`），而是明确提示找不到对应表单项；「验证」按钮改为与「复制」一致，发送输入框实际显示的编辑后指令。服务端验证器修复：重启时清除 `ready` 与旧日志并等待新进程真正就绪，旧进程 EOF 不再误解除新进程就绪等待，窗口内无输出返回 `ok:false` + `undetermined` 而非假通过；`judge()` 排除 `[Not Secure]` 聊天回显行，只信 Brigadier「错误标题 + `<--[HERE]`」组合与收紧后的强错误标题，`/say Expected …` 不再误报；服务端版本从实时日志提取，行游标改用单调序号消除日志裁剪竞态。安全收紧：验证器与本地网关默认只接受同源/本机来源（不再 `*` + 任意 Private-Network），并拦截 `/stop`、`/op`、`/whitelist` 等管理类指令（含 `execute … run <管理指令>`）。以上各项均已通过浏览器断言、日志单测、26.4.1 官方服务端实机与本地网关代理实测。
  Addressed every item in an external bug report (B1–B8): reverse parsing now preserves mapping-style enchantments and legacy numeric enchantment short suffixes, generic diff no longer swallows extra trailing tokens into an empty field, and Validate sends the edited text shown in the command box. The server validator now clears/awaits readiness on restart (no false passes during boot), ignores chat echoes in `judge()`, detects the server version from live logs, uses monotonic line IDs to avoid log-trim races, reports no-output windows as undetermined, and defaults to same-origin/local-only CORS while blocking administrative commands in both the validator and the local hub.

- **2026-12-25 — 全版本随机指令实机语法巡检（37 个版本档案 × 每命令随机 1 条 = 2,559 条，全部跑在对应官方服务端上）与 8 处修复。** 每个档案取可运行的代表正式版（1.2.5 至 26.4.1），在浏览器对每条指令随机填写表单（命令树向导弹出的参数与字面量也随机选路）并读取生成结果，再送入对应官方服务端逐条用标记指令切分日志做语法判定。2,559 条样本中：2,323 条语法通过（含无回执的静默执行），20 条仅为随机填的注册表 ID 不存在（语法结构已通过），177 条是随机把 `test` 填进坐标/朝向/音调框导致的值类型错误（换成合法数值后同骨架在服务端全部 PASS），39 条暴露出生成器或版本适配的真实缺陷，现已全部修复：① 向导把二维区块坐标 `column_pos` 错画成三维坐标，导致 `/forceload add/remove` 输出 6 个坐标、`query` 输出 3 个坐标（现输出 2 维 `x z`）；② `/gamerule` 整数规则共用文本值默认 `false`，切到 `randomTickSpeed`/`maxEntityCramming` 等规则后会生成 `false`，现识别整数规则并在切换时自动填合法数值、build 时非整数兜底；③ `/item`（`target`/`srcTarget`）、`/loot`（`target`）、`/function`（`src`）与 `/execute`（`cDataTarget`）跨模式共用一个输入框，切换下拉后残留另一种模式的默认值（如把 `@s` 当成方块坐标、`~ ~ ~` 当成 storage ID），现切换模式同步刷新默认值并在 build 做明显错配兜底；④ 1.13 的 `/locate` 下拉仍保留已被拆分的 `Temple`，实测 1.13 服务端只认 `Desert_Pyramid`/`Jungle_Pyramid`/`Swamp_Hut`/`Igloo` 等 13 个键（已从 1.13 jar 核对），现 1.13 单独列出这 13 项；⑤ 命令树向导的 `MC.tree` 导出自 26.4.1，向旧版提供了后来才有的分支，现按服务端实测门槛隐藏：`/datapack create` ≥1.21.6、`/debug function` ≥1.17、`scoreboard` 的 `players display` 与 `displayautoupdate` ≥1.20.3，且 1.12.2 及更早的 `/trigger` 不再把只填 `<objective>` 当完整语法。另：测试过程发现超平坦默认配置不生成结构时 `/locate` 会因无限搜索触发服务端看门狗关服，与生成器语法无关。
  Full-version live syntax sweep across 37 release profiles (one random sample per command = 2,559 commands, each tested on its matching official server): 2,323 passed syntax, 20 failed only on nonexistent registry IDs from random input, 177 were random `test` strings typed into numeric/coordinate boxes (clean values pass on the same skeletons), and 39 exposed real generator/version-adaptation bugs, all fixed here: wizard `column_pos` now renders 2D `x z` (fixing `/forceload` 6-coordinate output), integer `/gamerule` rules no longer emit the stale `false` text default, shared target/source inputs in `/item` `/loot` `/function` `/execute` sync defaults on mode change, 1.13 `/locate` options use the exact 13 keys from the 1.13 server registry instead of deprecated `Temple`, and the 26.4.1-derived wizard tree now hides version-inappropriate branches (`datapack create` before 1.21.6, `debug function` before 1.17, scoreboard `display`/`displayautoupdate` before 1.20.3, and bare 1-argument `/trigger` completion before 1.13).

- **2026-12-25 — Numeric input limits everywhere, item-model conflict fixed, durability/stacking clash fixed.** Every numeric input now carries a real range and clamps what you type: `F.number` emits `min`/`max`/`data-int`, `app.js` clamps on `input`/`change` and right after the form renders, and the builders clamp too, so values past the limit never reach the command. Ranges come from probing official 1.21.5 servers: `max_stack_size` is **1–99** (100, 0, -1 are rejected with "Value must be within range [1;99]"), `effect` duration 1–1000000, amplifier 0–255, enchant level 1–255, `damage`/`max_damage` 0–2147483647, `written_book_content.generation` 0–3, `enchantable.value` ≥1, `consume_seconds` ≥0, `fireworks.flight_duration` 0–255, plus entity fields such as `CanBreakDoors`/`IsBaby`/`CreeperFuse`-style byte flags now limited to **0–1**. Fields carry a `range` in `entity-nbt.js` / `item-nbt.js` and the widgets read it. The item-model conflict is fixed: `item_model` and `custom_model_data` were duplicated in the generic component list and the model section, and the first one won silently; they are now only in the model section, so `/give` lists one `item_model` input. Also fixed a real server rejection found while verifying: `Item cannot be both damageable and stackable` — `max_stack_size` is now dropped for durable items (diamond sword etc.) while still available for stone-like items. `/weather` duration, `/time` ticks, `/replaceitem` count, `/data` string positions and selector `limit` got the same limits. Also fixed `use_remainder`: entering a bare item id (e.g. `minecraft:egg`) was emitted verbatim and rejected by 26.4.1 with "Malformed 'minecraft:use_remainder' component: Not a map: minecraft"; it is now normalised to an item stack `{id:'minecraft:egg',count:1}` while an explicit compound/list value is passed through unchanged. Re-verified the reported command on a 26.4.1 server: the only real error is `use_remainder=minecraft:egg` (it needs quotes or a compound), `minecraft:step_height` is the correct attribute id (`minecraft:generic.step_height` is the one rejected), and step_height is a 0–10 ranged attribute (default 0.6, confirmed from the 26.4.1 jar) so amount 1024 runs but is clamped to 10.

- **2026-12-24 — Two-way command editor and vanilla colour-palette text toolbar.** The generated-command box is now editable: editing it (for example changing the item in `/give`) writes the change back into the form and regenerates the command, showing "Synced to form"; edits that cannot be mapped, reference an item or value absent from the selected version, or change the command type show "This edit may not work" with the reason while keeping the typed text. Added `/give`-specific reverse parsing (target, item, count, enchantments, display name/lore, dye, potion, unbreakable, model data and advanced NBT/components) and generic token-to-field sync for other commands. Added a vanilla colour palette above item-name, Lore, book-page, sign-line, entity-name and title/tellraw text inputs: 16 vanilla colours, a default-colour button, custom hex colours on 1.16+, bold, italic, underline, strikethrough, obfuscated and reset, with a live styled preview. Text inputs contain plain text only; colour and styles apply per character segment (select text then click the palette, or pick a colour first and type) and are written directly into text-component fields (`color`, `bold`, `italic`, `underlined`, `strikethrough`, `obfuscated`) as `extra` sub-components — JSON strings through 1.21.4 and structured SNBT from 1.21.5 — so e.g. red `aaa` plus blue `ddd` renders as `aaaddd` with two colours natively in-game without section-sign codes, and editing an existing component syncs the palette state back to the form. Added `js/legacy-items.js` with all 410 pre-flattening numeric item/block IDs (1.0–1.12.2) filtered by first release: 1.0–1.6.4 `/give` now uses a searchable numeric-ID picker, and 1.7.2–1.12.2 adds a Numeric ID / Namespaced ID switch with two-way editing and item-aware option grouping. Verified on official 1.2.5, 1.7.2, 1.12.2, 1.14.4, 1.21.5 and 26.4.1 servers (one representative `/give` per version with a random item and all applicable options selected). Added a registry of entity-specific NBT fields (`js/entity-nbt.js`, `js/entity-fields.js`) covering 102 entities and 318 fields harvested from the Minecraft Wiki entity-data sections (including the shared inheritance templates): `/summon` now lists the unique fields of the selected entity — a text display exposes its display text, alignment, background, line width, opacity, see-through, shadow, billboard, brightness, interpolation and render-scale options, while a villager exposes profession/level, a wolf its collar colour and variants, an armour stand its pose and body-part rotations, and so on. Every field carries a bilingual description reachable through an expandable `>` button next to its label, is filtered by version (the field's own introduction version on top of the entity's first release), and only appears where that version actually supports it; `/data` gained an entity-type selector that fills the NBT path from the same list. Verified on official 1.19.4, 1.21.5 and 26.4.1 servers (twelve entities per version with every applicable entity-specific field populated). Added an item-specific field system (`js/item-nbt.js`, `js/item-fields.js`): `/give` now lists the configurable properties of the selected item — food (hunger restoration, saturation, always-edible), consumable (eat time, eating animation, particles, consume effects), crossbow charge/loaded projectiles, container and bundle contents (shulker boxes, bundles), max stack size, fireworks (flight duration, explosion shape/colours), tools, armour, books, maps, buckets and more. Every field carries a bilingual `>` description and is filtered by version (component introduction version on top of the item's own release); containers are edited **one level only** (item ID + count per entry, never nested), and pre-1.20.5 versions write the corresponding legacy NBT tags (`Food:{nutrition,saturation}` etc.). The item model input (`item_model`) can now be typed or picked from the current version's item list via a select button. Also fixed `/data modify` so "set / merge / append" and the value source ("value / from / string") are a proper operation + source pair with per-source fields and visibility, verified on official 1.20.5, 1.21.5 and 26.4.1 servers (8 representative items per version with all applicable item fields populated) and 1.16.5 for the legacy NBT tags; component availability was probed on real servers so each component only appears from the version that actually has it. Verified against the user's reported command on real 1.21.5 / 26.4.1 servers: `item_model='…'` single quotes are valid (no need for double quotes), `enchantments={sharpness:5}` is the correct flat form (the `{levels:{…}}` nesting is invalid), but `tool` must carry a `rules` key (now auto-filled with `rules:[]`), `use_effects` only exists from 26.1 and its `speed_multiplier` is limited to [0.0, 1.0] (now enforced with a range-limited number input), and `max_stack_size` cannot coexist with `damage`.
- **2026-12-23 — Per-version option registry and item-aware `/give` grouping.** Added `js/option-since.js`, which records the first Java release of every picker option (enchantments, status effects, potions, attributes, particles, biomes, entities, damage types, structures, dialogs and sound events) and the item-to-enchantment compatibility map derived from the 26.4 official server tags. All pickers now filter by the selected version; `/effect` and `/enchant` only offer IDs that exist in that version, and all picker badges show live counts. `/give` now groups enchantments, stored enchantments, dye, potion contents and durability damage by the selected item, and adds a "Force-add any enchantment" toggle for NBT-forced enchantments (bypassing item-type and exclusivity limits while still checking version existence). Legacy enchantment NBT was corrected to match real servers: `ench` with numeric short IDs on 1.8–1.10, `Enchantments` with numeric short IDs on 1.11–1.12, and string IDs from 1.13 onward. Verified on official 1.8, 1.11, 1.13, 1.20.5 and 26.4 servers (one representative `/give` with all applicable options per version); all 37 profiles re-audited with 0 errors.
- **2026-12-22 — Command availability verified per release against official servers; full command-format audit.** All 37 profiles (1.0–26.4.1) were re-verified against the matching official Java server `help` output for every release family (48 measured releases from 1.2.5 to 26.4.1); the per-version command sets in `js/versions.js` now match the server lists item by item (1.4.2 is its own profile `legacy-1.4.2` adding `/clear`, `/tell`, `/weather`, `/gamerule`, `/spawnpoint`, `/difficulty`; 1.13.1 adds `forceload`; 1.13.2 adds `loot`/`schedule`/`teammsg`; 1.21.2 adds `rotate`; 1.21.5 adds `test`; 1.21.6 adds `dialog`/`version`/`waypoint`; 1.21.9 adds `fetchprofile`; 1.21.11 adds `stopwatch`; 26.1 adds `swing`; 26.3 adds `compute`/`posteffect`; `/unpublish` was removed because it is absent from the 26.2/26.4 server command lists). Legacy syntax generation was fixed to match real servers: numeric `gamemode`/`difficulty`/`enchant`/`effect`/`xp`/`time` values, `/give` with numeric item IDs and player-name targets on 1.4.2 and earlier (no `@p` selectors), version-specific `/clear`/`/xp`/`/title`/`/playsound`/`/execute` sub-forms, and `/kill` requiring a target before 1.13. A full format audit of every command form then fixed: `/experience query` emitting an unsupported numeric amount; `/spreadplayers under` gated to 1.16+ and placed before `<respectTeams>`; `/time of <clock> rate` keeping the clock prefix on 26.1+; `/execute if data` requiring a non-empty NBT path; `/summon` entity attribute NBT switching from `Attributes`/`Name`/`Base` to `attributes`/`id`/`base` at 1.21 (with `generic.` prefixes removed at 1.21.2); `/data merge` default `CustomName` switching from a JSON string to structured SNBT at 1.21.5; single-yaw `<angle>` labels for `/spawnpoint` and `/setworldspawn`; `/title` version hints; `NoGravity` gated to 1.9+; and `/execute` no longer emitting a redundant `positioned ~ ~ ~`. Default generation was re-audited across all 37 profiles (2,651 commands, 0 errors).
- **2026-12-22 — Fixed all pixel textures with 8×8 low-resolution derived icons.** Item, block, entity, effect and particle icons now use 8×8 downscaled and color-quantized derivatives built from 26.4.1 assets (3,287 entries) instead of procedural placeholders; no original 16×16 textures are bundled, and the UI, layout and line icons remain unchanged.
- **2026-12-21 — Added more languages.** The website and this README are now bilingual: an `EN / 中文` switch in the top bar translates the whole interface (menus, generator, pickers with English-primary rows, wizards, settings, AI chat and error messages) and the choice is remembered in `localStorage` (`mcgen.lang.v1`); the AI assistant replies in English when the English UI is active, and this README gained a full English version plus this changelog.
- **2026-12-21 — Version-aware registry pickers.** Items, blocks and potions are filtered by version, and attributes by version (32 / 35 / 40 entries), so 1.21.5 no longer offers 1.21.9 “The Copper Age” blocks such as copper stairs.

---
<a id="chinese-version"></a>

# MC 指令工坊 · Minecraft Java 与基岩版指令生成器

此仓库完全由 AI 托管

一个纯静态的 Minecraft Java 与基岩版指令生成网站：**先选版本 → 再选指令 → 只填数值 → 复制指令**。
Java 版包含 37 个版本档案、105 个正式版、107 个指令与工具入口（1.0 → 26.4.1）；基岩版统一以最新正式版为准（客户端 **26.71**，经官方专用服务端 **BDS 1.26.71.1** 实测），提供 **90 条指令**，不区分历史版本。Java 版所有选择器均按当前版本过滤注册表，支持中文名 / 英文名 / 英文 ID 搜索与滑动选择；可选接入 AI 对话生成指令，也可选启动本地服务端做真实语法验证。

**语言**：站内顶栏的 `EN / 中文` 按钮可一键切换界面语言（选择保存在浏览器 `localStorage` 的 `mcgen.lang.v1`）；英文模式下注册表选择器以英文名为主、中文名为副，AI 助手也会用英文回答。

---

## 一、快速开始

站点是纯静态文件，**不需要构建**。把整个目录交给任意静态服务器即可：

```bash
cd /workspace
python3 -m http.server 8788 --bind 127.0.0.1
# 浏览器打开 http://127.0.0.1:8788/
```

> 必须通过 HTTP 访问（`file://` 下浏览器会拦截 `fetch('config.json')` 与剪贴板 API）。

部署到 Nginx / GitHub Pages / 对象存储时，直接上传 `index.html`、`css/`、`js/`、`config.json`（`server/` 是可选组件，见下文）。

### 目录结构

```
index.html              页面骨架、顶栏、datalist（槽位 / 对话目标）、脚本加载顺序
css/app.css             全部样式：深色翡翠主题、像素图标、响应式（1280 / 1120 / 980 / 760 / 480 / 420）
config.json             默认配置（AI 接口与验证服务地址），可在部署时改写
js/
  data.js               26.4.1 官方数据生成的注册表（物品 1686、方块 1311 及 903 种方块状态、
                        实体 163、效果 41、附魔 43、属性 40、药水 48、粒子 128、群系 68、
                        伤害类型 51、结构 52、音效 2049、游戏规则 59）
  command-tree.js       26.4.1 服务端导出的 Brigadier 命令树（供 43 个向导型指令使用）
  versions.js           37 个版本档案、105 个正式版、指令可用性表（CMD_SINCE / CMD_REMOVED）
  gamerules.js          各版本游戏规则名称（1.21.11 前 camelCase，之后 snake_case）
  commands.js           指令顺序、别名、JSON 文本 / SNBT / 颜色 / 附魔等通用构造工具
  option-since.js       所有选择器选项的最早可用版本与物品-附魔兼容映射
  desc.js               中文名映射、像素风 16×16 图标绘制（按类别程序化生成）、线性图标
  forms-a…f.js          64 个表单型指令（含 itemmodel / book / sign / drop / selector 五个工具）
  picker.js             全局滑动选择器（搜索、键盘上下键、触屏适配、分块渲染）
  wizard.js             命令树向导（面包屑、子指令按钮、参数卡片、实时预览）
  i18n-dict.js          英文词典（中文源文案 → English，约 1500 条）与版本代号映射
  i18n.js               双语引擎：词典 + 动态句式规则 + DOM 翻译与语言切换
  format-bar.js         原版文本调色盘（按字符片段着色/加样式，16 色、默认颜色、1.16+ 自定义十六进制色、粗体/斜体/下划线/中划线/乱码与实时预览）
  legacy-items.js       扁平化前的数字编号物品表（1.0–1.12.2，含各版本可用性与名称映射）
  entity-nbt.js         实体专属 NBT 字段注册表（102 个实体、318 个字段，含中英双语说明与各版本可用性）
  entity-fields.js      实体专属字段面板：按所选实体渲染字段，并提供可展开的 ">" 说明
  item-nbt.js           物品专属组件 / NBT 字段注册表（11 个分类、按版本可用、中英双语说明），来源 Minecraft Wiki
  item-fields.js        物品专属字段面板：食物恢复值、食用时间与动画、容器/收纳袋内容（一层）、弩装填、堆叠上限等
  reverse.js            双向指令解析器：把生成指令栏的修改反向映射到表单字段
  bedrock-data.js       基岩版 26.71 数据与语法模板：90 条命令、293 个模板变体，物品 1707、方块 1355、实体 103、
                        效果 37、附魔 40、群系 70、结构 61，以及 22 个目标选择器参数
  bedrock-forms.js      基岩版通用表单引擎、选择器绑定与专用 /give、/gamerule 表单
  bedrock-forms-b.js    基岩版模板驱动表单、现代 /execute 子句链构建器与其余命令表单
  bedrock-i18n.js       基岩版英文词典（845 个词条，合并进 MC.i18nEn）
  app.js                路由、首页、Java 与基岩版生成器（双向指令编辑仅 Java 版开启，基岩版通过表单修改）、AI 对话、设置弹窗、服务端验证
server/
  validator.py          可选：本地服务端语法验证器（Python 标准库，驱动真实 26.4.1 服务端）
  local_hub.py          可选：本地一体化网关（同源托管站点 + /ai 反向代理本地 AI + /validate 代理，解决 CORS）
  README.md             验证器部署与限制说明
```

---

## 二、版本模型（Java 版为准）

- 版本范围：**1.0（首个可用的 Java 版）→ 26.4.1（当前最新）**，共 37 个档案。
- 每个档案代表「指令体系没有变化」的一段区间（如 `1.20.3` 档案覆盖 1.20.3–1.20.4，`legacy-1.8` 覆盖 1.8–1.8.9）；区间内任一正式版都可在档案下直接点选。
- 一旦版本间发生指令变化，就新开一个档案：

| 时代 | 档案 | 关键变化（举例） |
| --- | --- | --- |
| legacy-1.0 → legacy-1.12 | 1.0–1.2.5、1.3、1.4.2、1.4、1.5、1.6、1.7、1.8、1.9、1.11、1.12 | 数字物品 ID、`/give … 数量 数据值 {NBT}`、`/execute @p x y z`、`Text1..Text4` 告示牌、数字附魔 ID；1.4.2 单独成档（新增 `/clear`、`/tell`、`/weather`、`/gamerule`、`/spawnpoint`、`/difficulty`；1.3.1 控制台没有 `/tell`） |
| 1.13 → 1.20.4 | 1.13、1.13.1、1.14、1.15、1.16、1.17、1.18、1.18.2、1.19、1.19.3、1.19.4、1.20、1.20.2、1.20.3 | 扁平化、NBT 紧跟物品（`item{NBT}`）、`execute … run`、`item` / `loot` / `place` / `fillbiome` / `ride` 等新指令 |
| 1.20.5 → 1.21.4 | 1.20.5、1.21、1.21.2、1.21.4 | 数据组件 `item[...]`、`attribute_modifiers` 列表、属性 ID 去 `generic.` 前缀、`custom_model_data` 浮点/字符串复合映射、`item_model` |
| 1.21.5 → 1.21.11 | 1.21.5、1.21.6、1.21.9、1.21.11 | `click_event:{action,command}`、**NBT/SNBT 内文本组件改为结构化写法**（`custom_name={text:…}`、`pages:[{text:…}]`）、对话 / 路标 / 个人资料 / 秒表指令、游戏规则改为 snake_case |
| 26.x | 26.1、26.2、26.3、26.4 | `/swing`、世界时钟、`/compute`、`/posteffect`、`/item` 槽位来源；**26.2 起新增 5 个属性**（`air_drag_modifier`、`bounciness`、`friction_modifier`、`name_tag_distance`、`below_name_distance`），属性选择器已按版本过滤（1.21.2–1.21.5 为 32 种，1.21.6–26.1 为 35 种，26.2+ 为 40 种） |

在首页选择档案与版本后即进入该版本的生成器，**后续所有指令列表、表单字段与生成语法都会切换到该版本**（例如 1.12.2 的 `/give`、1.20.4 的 NBT 写法、1.21.11 的 snake_case 规则名互不混用）。

---

## 三、指令覆盖（107 个入口）

- **59 个专属表单**：`give / setblock / fill / clone / summon / effect / enchant / attribute / clear / experience / gamemode / difficulty / teleport / spawnpoint / setworldspawn / damage / ride / rotate / spreadplayers / tag / item / data / execute / loot / random / tick / schedule / function / return / title / tellraw / particle / playsound / stopsound / time / weather / gamerule / locate / locatebiome / placefeature / place / fillbiome / replaceitem / waypoint / dialog / stopwatch / swing / fetchprofile / toggledownfall / achievement / blockdata / entitydata / testfor / testforblock / testforblocks / stats / selector …`
- **5 个工具型表单**：`itemmodel`（物品模型）、`book`（成书 / **指令书**：按 `---` 分页，可为整页文字或追加按钮绑定 `run_command` 点击指令，点击后以点击者身份执行）、`sign`（告示牌内嵌指令，`/setblock` 与 `/give` 两种形态）、`drop`（战利品掉落物）、`selector`（目标选择器，可复制为片段或嵌入其他指令）。
- **43 个命令树向导**：`forceload / advancement / ban / ban-ip / banlist / bossbar / compute / datapack / debug / deop / help / jfr / kick / kill / list / me / msg / tell / op / pardon / pardon-ip / perf / posteffect / publish / recipe / reload / save-all / save-off / save-on / say / scoreboard / seed / setidletimeout / spectate / stop / team / teammsg / test / transfer / trigger / version / whitelist / worldborder`。向导按官方的 Brigadier 命令树逐步展开（子指令按钮 + 参数卡片 + 面包屑回退），参数会按类型给出合适的控件（注册表选择器、实体选择器、坐标、枚举下拉等）。

### 选择器（滑动 + 搜索）

- 所有注册表型参数统一使用同一个底部弹层：**滑动列表**（80 行一批、滚动到底自动续载）+ **搜索框**。
- 搜索同时匹配 **中文名、英文名、英文 ID**，并支持去掉 `minecraft:`、下划线、空格后的模糊匹配；`↑ / ↓ / Enter / Esc` 可全键盘操作；触屏上滑动不会误选。
- **物品、方块、药水选择器会按当前所选版本过滤**：例如 1.21.5 的列表只包含 1.21.5 已存在的条目，1.21.9「铜器时代」的铜栏杆、铜箱子、铜链、铜工具与展示架等不会出现；切到 1.21.9 及之后才会列出。1.14 之后新增的条目带「加入版本」角标（如 `1.21.9+`），1.14 之前的基线条目不带角标。
- 属性选择器同样按版本过滤（1.21.2–1.21.5 为 32 种、1.21.6–26.1 为 35 种、26.2+ 为 40 种）；实体、音效、粒子、附魔、群系、结构、伤害类型、对话目标等全部内置；向导里的实体参数同时提供 `@s / @p / @a / @e` 快捷按钮与自由输入。

---

## 四、AI 指令助手（可选）

首页底部的「AI 指令助手」在配置 API 后解锁。

### 配置方式

1. 页面右上角 **「API 设置」**（或聊天面板里的「API 设置」按钮）打开配置弹窗；
2. 填写 **Base URL**（OpenAI 兼容，例如 `https://api.openai.com/v1`、DeepSeek、通义、Moonshot、本地 Ollama / vLLM 的 `/v1` 地址）、**模型名**、**API Key**，打开「启用 AI 助手」，可先点「测试连接」（`GET {baseUrl}/models`）；
3. 「保存设置」——配置只写入当前浏览器的 `localStorage`（键 `mcgen.settings.v1`），不会上传到任何服务器；`config.json` 里只放默认值（可在这里预先填好 Base URL 与模型名，无需把密钥写进文件）。
4. **测试连接的诊断**：`GET {baseUrl}/models` 成功会显示可用模型数；`404` 会自动再试一次 `{baseUrl}/v1/models` 并帮你补全 Base URL；`401/403` 提示密钥问题；网络层失败会再做一次 `no-cors` 探测，区分「**服务可达但被跨域（CORS）拦截**」与「**请求未到达服务**」，并给出对应处理建议。本地接口（`127.0.0.1`、局域网 IP 或 `/ai` 网关）允许 API Key 留空。

### 本地 AI 接入与排查（CORS / 混合内容 / 127.0.0.1）

> **症状**：「测试连接」提示 `Failed to fetch`，DevTools 的 Network 面板里请求状态为 **0**、耗时只有十几毫秒、没有响应体。这说明请求在网络层就被拦下了 —— **不是密钥或参数问题**（密钥错是 401，路径错是 404）。

| 常见原因 | 说明 |
| --- | --- |
| ① 本地接口没有 CORS 头 | 本地服务（Ollama / LM Studio / 自建网关 / App 内置服务）通常不返回 `Access-Control-Allow-Origin`；带 `Authorization` 头还会先发 `OPTIONS` 预检，预检失败同样显示状态 0。 |
| ② 混合内容 / 内嵌 WebView | 页面若是 `https://`（资料库链接）或 App 内嵌 WebView 打开，向 `http://127.0.0.1` 的请求会被当作混合内容拦截（Android WebView 默认禁止明文 HTTP 子资源）。 |
| ③ `127.0.0.1` 指错设备 | `127.0.0.1` 永远指「打开页面的这台设备」自己。手机上打开页面时填 `127.0.0.1:7863` 连的是手机，不是运行 AI 服务的电脑。 |

如果本地服务本身提供跨域选项，也可以直接打开：Ollama 可设环境变量 `OLLAMA_ORIGINS=*` 后重启；LM Studio 可在服务设置里开启 CORS / 局域网访问；其他网关需在响应里返回 `Access-Control-Allow-Origin` 并允许 `Authorization` 请求头。否则请用下面的同源网关。

**推荐解法：同源网关 `server/local_hub.py`**（只用 Python 标准库，一个进程同时做三件事：托管站点、把 `/ai/*` 代理到本地 AI 并补齐 CORS 头与 OPTIONS 预检、把 `/validate` 代理到验证器）：

```bash
# 在运行 AI 服务的电脑上执行（示例本地 AI 在 127.0.0.1:7863/v1）
python3 server/local_hub.py --upstream http://127.0.0.1:7863/v1 --port 8790
```

启动时会打印本机与局域网地址、上游连通性探测结果。随后：

- 电脑打开 `http://127.0.0.1:8790/`，手机连同一 Wi-Fi 打开 `http://电脑局域网IP:8790/`（站点与 AI 同源，彻底没有跨域与混合内容问题）；
- 「API 设置」里 Base URL 填 **`/ai`**、模型名按本地服务填写、API Key 不需要时留空（服务要求密钥时填它自己的 Key，例如 App 里给出的 `sk-…`）；
- 上游不带 `/v1` 时（`--upstream http://127.0.0.1:7863`），测试连接会 404 后自动补全为 `/ai/v1`；
- 上游没启动时，页面会显示网关返回的 `HTTP 502：本地网关无法连接上游 … Connection refused`，而不是含糊的 `Failed to fetch`；
- 验证器也可同源使用：设置里「验证服务地址」填 `/validate`（默认代理到 `http://127.0.0.1:8765/validate`，可用 `--validator` 改或留空禁用）。

**公网隧道（cpolar / ngrok 等）转发后仍连不上？**

隧道只解决「网络可达」，不会替本地服务补跨域头。若隧道日志（如 cpolar 的 HTTP Requests 面板）里出现：

```
OPTIONS /v1/models   405 Method Not Allowed   ← 浏览器跨域预检；本地服务不支持 OPTIONS/无 CORS 头
GET     /v1/models   401 Unauthorized         ← 未带密钥的探测请求被本地服务拒绝
```

说明请求已经到达本地服务（这是「有输出」的含义），但浏览器仍然过不了 CORS 预检。正确做法是**把隧道指向网关 8790，而不是直接指向 7863**：

```bash
# 1) 先启动网关（手机 Termux 或电脑均可，上游就是本机 7863）
python3 server/local_hub.py --upstream http://127.0.0.1:7863/v1 --port 8790
# 2) 隧道改为转发 8790（cpolar 示例；手机同机也可以直接浏览器打开 http://127.0.0.1:8790/）
cpolar http 8790
```

然后两种用法都可以：

- 打开隧道地址 `https://<隧道域名>/`（站点与 `/ai` 同源），Base URL 填 `/ai`；
- 或继续用原来的站点，Base URL 填 `https://<隧道域名>/ai`（网关会为跨域请求补齐 `Access-Control-Allow-Origin`、预检与 `Authorization` 允许头）。

如果 cpolar 首次访问出现提示页，先在浏览器里点一次进入站点即可。运行本地 AI 的服务若要求密钥（`GET /v1/models` 返回 401），记得在站点「API 设置」里填上它要求的 API Key（与 App 设置里的一致），或先留空看错误提示。

设置弹窗里也内置了同样内容的可折叠说明「本地 AI 连不上？（CORS / App 内嵌页 / 127.0.0.1）」。

### 工作方式

- 请求：`POST {baseUrl}/chat/completions`，`Authorization: Bearer <apiKey>`（密钥留空时不发送该头），`stream: false`，90 秒超时，附带最近 10 条对话上下文。
- Base URL 支持绝对地址，也支持同源相对路径（如 `/ai`，配合 `local_hub.py` 使用）。
- 系统提示词由 `buildSystemPrompt(release)` 按**对话面板所选的目标版本**动态生成：写明版本号、该版本可用的顶层指令列表，以及按版本分段语法要点（旧版数字 ID / 1.13–1.20.4 的 NBT / 1.20.5+ 数据组件 / 1.21.2 属性列表 / 1.21.4 模型映射 / 1.21.5+ `click_event` / 1.21.11+ snake_case / 26.x 新语法），要求模型只输出完整、无占位符的 `/…` 指令；界面语言为 English 时，还会要求先用英文写思路说明、再给出指令，指令本身与代码块保持原样不翻译。
- 回复渲染：代码块一键「复制」，或「在生成器中打开」（仅当首行指令存在于该版本时显示，会直接跳到对应版本的生成器并定位到该指令）。
- 失败时给出对应语言的失败原因（超时 / 跨域 / 非 JSON / 401 / 网关 502 等）与「重试」按钮；网络层失败时会说明可能是 CORS、服务未启动或 `127.0.0.1` 指向错误。
- **跨域提醒**：浏览器直连要求接口允许 CORS。本地 AI 及不允许浏览器跨域的服务商，请用 `server/local_hub.py`（或自建反向代理）转发，并把 Base URL 指向代理地址（`/ai`）。

---

## 五、服务端语法验证（可选）

生成器预览区右下角的「验证语法」按钮会把当前指令发给本地的验证服务，由**真实的 Minecraft 26.4.1 官方服务端**解析后返回结果。部署方法、环境变量与限制见 [`server/README.md`](server/README.md)。

- 默认地址：`http://127.0.0.1:8765/validate`（可在设置弹窗修改，或改 `config.json` 的 `validate.url`）。
- 验证服务只内置 **26.4.1** 服务端：验证其他版本时界面会直接提示「仅支持 26.4.1」，不会误报。
- 预览区是选择器片段（如 `@e[type=zombie]`）、不是以 `/` 开头的完整指令时不会发送验证。
- `publish` 仅在单人游戏内置服务端有效，专用服务端无法验证，界面会给出说明。

---

## 六、验证情况

除 26.4.1 使用内置验证器外，其余样本均为「在网页里逐项填写 → 复制生成的指令 → 粘贴进对应版本的官方服务端控制台」逐一核对（检查无 `Unknown / Incorrect argument / Expected / Malformed` 等解析错误）：

| 使用的官方服务端 | 验证样本 | 结果 |
| --- | --- | --- |
| 26.4.1 | 64 条普通表单默认输出 + 42 条富状态样本 + 27 条向导流程 | 全部通过 |
| 1.21.11 | 50 条（含 snake_case 规则、`click_event` 告示牌、`item_model` + 浮点/字符串映射） | 50 / 50 |
| 1.21.5 | 50 条 | 50 / 50 |
| 1.21.4 | 50 条 | 50 / 50 |
| 1.21.2 | 50 条 | 50 / 50 |
| 1.20.5 | 50 条（数据组件、`custom_model_data` 整数、`written_book_content`） | 50 / 50 |
| 1.20.4 | 50 条（旧 NBT 写法、`display.color`、`CustomModelData`、`Text1..Text4` 告示牌） | 50 / 50 |
| 1.18.2 | 44 条 | 44 / 44 |
| 1.17.1 | 44 条 | 44 / 44 |
| 1.16.5 | 43 条 | 43 / 43 |
| 1.15.2 | 42 条 | 42 / 42 |
| 1.14.4 | 42 条 | 42 / 42 |
| 1.13 | 39 条（用 1.14 服务端验证 1.13 语法） | 39 / 39 |
| 1.12.2 | 29 条（数字附魔 ID、`/execute @p ~ ~ ~`、`/locate Village`） | 29 / 29 |
| 1.8.9 | 25 条 | 25 / 25 |

验证过程中修掉的版本边界问题（均已修复并复验）：1.13–1.20.4 的 `/give` 缺少 `display.color` 染色；1.14 的 `/schedule` 不接受 `append/replace` 且没有 `clear`；1.11–1.15 的 `/locate` 接受首字母大写的类型名、1.16–1.17 只接受小写无命名空间 ID；1.13 之前的 `/execute` 使用旧语法；旧版指令集合遗漏了 `gamerule`、`fill`、`clone` 等。1.21.5+ 起 NBT 内的文本组件不再解析 JSON 字符串（会被当字面文字显示），已改为结构化 SNBT 并按版本切换。属性注册表也按版本校准：`camera_distance`、`waypoint_receive_range`、`waypoint_transmit_range` 自 1.21.6 起存在，`air_drag_modifier`、`below_name_distance`、`bounciness`、`friction_modifier`、`name_tag_distance` 自 26.2 起存在（逐版用官方服务端 `/give … attribute_modifiers` 探测确认），1.21.2–1.21.5 选不到早期不存在的属性。

另针对**指令书（成书）**、物品 `custom_name` / `lore`、实体 `CustomName` 与告示牌点击事件做了专项复验：26.4.1、1.21.5、1.21.4、1.20.5、1.13、1.12.2、1.8.9 各 5 条样本全部被对应官方服务端接受；并对 26.4.1 / 1.21.5 / 1.21.4 / 1.20.5 把物品生成成掉落物、把告示牌放置到世界后用 `/data get` 回读，确认 1.21.5+ 的结构化 SNBT 组件（`pages:[{text:…,extra:[{…click_event:{action:'run_command',command:'…'}}]}]`、`custom_name={text:…}`）与 1.20.5–1.21.4 的 JSON 字符串组件都按版本正确落库。

抽检用户随机生成的三组指令（1.21.4 的 `/ride` 与 `diamond_sword` 组件、26.4.1 的 `diamond_sword` 组件、1.21.1 的指令书）：`/ride`、26.4.1 剑、1.21.1 指令书（两页 JSON 逐层解析、换行与点击/悬停事件、`written_book_content` 落库）均通过对应官方服务端；1.21.4 剑里误选的 `air_drag_modifier`（26.2 才加入）被 1.21.4 服务端拒绝，替换为 1.21.4 已有的 `movement_speed` 后整条通过，并用 `/summon item` + `/data get entity` 回读确认 `custom_name`/`lore` 的 JSON 字符串被解析为文本组件、修饰符落库。该问题已通过属性选择器按版本过滤修复（见上）。

**全站遍历回归（36 档案 + 真假玩家实测）**：用无头浏览器遍历 36 个版本档案的全部可见表单与向导入口，共 2,631 条默认输出（其中 26 条是选择器伪指令的 `@e` 片段，不发送），再交给同版本官方服务端逐条执行 2,605 条：1.14–26.4.1 的 24 个档案在 Fabric 服务端上加载 Carpet 模组并生成 `Bot` 假玩家，以 `execute as Bot at @s run …` 执行；1.8.9、1.9.4、1.11.2、1.12.2、1.13.2 五个档案用 mineflayer 协议 bot 登录（`@s` 按旧版限制替换为玩家名）；1.2.5、1.4.2、1.4.7、1.5.2、1.6.4、1.7.10 与 1.13 七个档案由控制台 RCON 执行。结果：通过 498、通过但带说明 1,590、运行期依赖 226（未加载数据包、控制台/无目标、测试位置为空气等）、主动跳过 243（stop、debug、jfr、perf、test、locate、help 等）、语法错误 33，全部为 `/publish`（30 条）与 26.2+ 的 `/unpublish`（3 条）——二者仅存在于单人游戏内置服务端，专用服务端按设计报 Unknown。另有 1.12.2 的 15 条在 bot 审计后段因该版本服务端自身 `Ticking player` 并发修改崩溃而超时，已用 1.12.2 控制台逐条单独执行，全部被接受（含 `/stats entity … set …`、`/testfor`、`/testforblock`）。

本轮遍历修掉的问题：
- 版本比较 `atLeast/before` 同时识别档案 id（如 `legacy-1.8`）与正式版号（如 `1.8`、`1.7.2`），未知版本号判为不满足；此前 `book`/`sign` 的 `since:'1.8'`、`drop` 的 `'1.7.2'` 解析失败，导致它们在 1.0–1.6 也出现。
- 旧版指令集按实测校正：1.2.5 没有 `kill`、`me`、`msg`；`testforblock`、`achievement`、`setidletimeout` 自 1.7 起；`teammsg` 自 1.14 起；`kill` 在 1.13–1.14 被移除、1.15 重新加入。
- 1.13–1.13.2 的 SNBT 只接受双引号字符串：成书、告示牌、物品名称/描述、实体 Tags/CustomName 与带空格的 `name=` 选择器参数改用双引号写法。
- 告示牌：1.7–1.12 生成 `/setblock … minecraft:standing_sign 0 replace {…}`（物品为 `minecraft:sign`），1.13–1.13.2 生成 `minecraft:sign{…}`；1.7–1.10.2 的掉落实体名改为 `Item`，1.11 起为 `minecraft:item`。
- 1.7–1.10.2 的 `/summon` 与向导实体参数转换为旧式名称（`Zombie`、`LavaSlime`、`Item`、`ArmorStand` 等）。
- `/stats` 补上“写入目标选择器”字段，生成 `/stats entity <来源> set <统计项> <目标> <计分项>`。
- `/locate`：1.16–1.18.1 使用小写无命名空间结构名（如 `village`），1.18.2 起才接受命名空间 ID。
- 1.2.5：`/time set` 只接受数字刻；`/xp <玩家> <等级>` 参数顺序相反；`/tp` 只支持玩家到玩家（`/tp A B`）；`/give` 等默认目标改为玩家名（1.2.5 没有 `@p/@s` 选择器）。
- `/fill`、`/setblock`、`/clone filtered`、`/testforblock` 会把常用现代方块名映射回 1.13 前的旧 ID（如 `stone_bricks → stonebrick`）。
- `/ban-ip`、`/pardon-ip` 的示例参数改为 IP 地址；`/publish` 的说明注明仅内置服务端可用。
- `/gamemode` 在 1.12 及更早必须带目标玩家（旧版不会默认作用于自己）：表单项改为必填、默认 `@p`，并输出旧式模式缩写 `s/c/a/sp`。
- `/kill` 在 1.12 及更早必须带目标：向导在缺省时自动补 `@s`，生成 `/kill @s`。
- `/testfor` 的 `type=` 在 1.8–1.10 需旧式大写实体名：该档案下默认值改为 `@e[type=Zombie]`，并自动把选择器里的 `type=zombie` 等转换为 `type=Zombie`。
- `/playsound` 在 1.8–1.12 没有音源类别参数，表单按版本隐藏类别选择并输出 `/playsound <音效> <玩家> <坐标> …`；`/clone` 的默认目标区域偏移 6 格避免源/目标重叠报错。
- 向导读取实体选择器与参数时按版本转换（1.7–1.10.2 输出 `Zombie`、`Item`、`LavaSlime` 等旧实体名）。

本地 AI 接入链路用模拟本地服务（无 CORS 头，模拟 7863 上的 OpenAI 兼容接口）在浏览器中回归：经 `local_hub.py` 同源 `/ai` 测试连接（API Key 留空）并完成对话生成、直连无 CORS 服务时诊断为「服务可达但被跨域拦截」、端口不可达诊断为「请求未到达服务」、401 透传上游错误、上游未启动返回 `HTTP 502` 并说明、上游不带 `/v1` 时 404 自动补全为 `/ai/v1` 并可继续对话、390px 移动端设置弹窗无横向溢出，全部通过。

**指令集与官方服务端逐版本核对（2026-12-22）**：采集 48 个正式版官方 Java 服务端的 `help` 输出（1.2.5、1.3.1、1.4.2、1.4.4、1.5.1、1.6.1、1.7.2、1.8、1.9、1.11、1.12、1.13、1.13.1、1.13.2、1.14、1.14.4、1.15、1.16、1.17、1.18、1.18.2、1.19、1.19.3、1.19.4、1.20、1.20.1、1.20.2、1.20.3、1.20.4、1.20.5、1.20.6、1.21、1.21.1、1.21.2、1.21.3、1.21.4、1.21.5、1.21.6、1.21.7、1.21.8、1.21.9、1.21.10、1.21.11、26.1、26.2、26.3、26.4、26.4.1），与 `js/versions.js` 逐条比较：**37 个档案全部完全一致**（无缺失、无多余）；凡是档案内含多个正式版的，都在该档案的全部正式版上测过且结果一致。同时确认 1.4.2 控制台同样没有选择器（`/give @p` 报 That player cannot be found）、1.4.2 `/kill` 无参数被拒（You must specify which player）、1.2.5 `/time set day` 返回 0 而 1.3.1 拒绝 `noon`/`midnight`、1.3.1 `/tell` 为 Unknown command；26.2/26.4 服务端没有 `/unpublish`，26.3 相对 26.2 新增 `/compute`、`/posteffect`。

全站 37 个档案（对应 1.0 至 26.4.1 各正式版）均已用同版本官方服务端实际执行过上述遍历样本，不再有“未逐个验证”的档案；1.0–1.2.4 与同一档案共用 1.2.5 的指令集。如发现某个条目无法使用，欢迎直接反馈。

---

## 七、已知限制

- 注册表（物品、方块及其状态、实体、音效等）来自 26.4.1 官方数据。**物品、方块、药水已按版本过滤**（1.14 及之后严格按加入版本；1.14–1.13 区间另按 1.13.2 官方注册表剔除了 1.14 新增项）；实体、附魔、粒子、音效等其余类别未做逐版过滤，仍显示 26.4.1 全量条目，在旧版本中使用未加入的条目会被服务端拒绝。
- 1.13 及更早版本的物品基线来自 1.14 注册表：1.13 扁平化时新增的部分条目（如三叉戟、海龟壳等）在更早版本可能仍会列出，请以游戏内结果为准。
- 怀旧档案（1.12.2 及更早）的方块/实体仍以现代 ID 展示，生成时只自动映射常用项（如 `stone_bricks → stonebrick`、`minecraft:zombie → Zombie`、`magma_cube → LavaSlime`）；选到其他现代名称时旧版服务端会拒绝，请改用该版本的旧 ID / 旧名称。1.2.5 没有 `@p/@s` 选择器，目标需填写在线玩家名；1.2.5 的 RCON 与控制台不支持 `/kill`、`/me`、`/msg`。
- 26.3 起告示牌的文字与涂蜡改由专用组件 `sign_text_front`、`sign_text_back`、`waxed` 描述，放置时 `block_entity_data` 里的 `front_text` / `is_waxed` 会被专用组件覆盖（MC-313171）；点击指令还需要 `block_entity_data` 里的 `allow_op_features:1b` 才会执行。告示牌表单已按 26.3+ 与 26.2− 分别生成，`/give` 的 `block_entity_data.id` 也按方块类型区分 `minecraft:sign` / `minecraft:hanging_sign`。
- 指令书（成书）的点击执行以点击者身份运行指令，**点击者必须拥有 OP 权限（单人世界需开启作弊）**；普通玩家只能看到按钮文字。1.21.5 起书页、物品名称/描述、实体名称等处的文本组件改为结构化 SNBT（`{text:'…', click_event:{action:'run_command',command:'…'}}`），1.20.5–1.21.4 在 NBT 里仍是 JSON 字符串（`'{"text":"…","clickEvent":{"action":"run_command","value":"…"}}'`），更早版本直接写书页 JSON 字符串；表单与 AI 提示词均已按此切换。
- 旧版档案的音效、粒子名称：粒子会自动去掉 `minecraft:` 前缀（1.8 / 1.12 可用），音效沿用现代注册名（如 `entity.experience_orb.pickup`），在极旧的 1.8 客户端上部分音效名可能不同。
- 1.13–1.16.5 的属性修饰 NBT、1.20.5+ 的自定义组件等高级内容提供了「自定义 NBT / 组件（高级）」输入框，可完全覆盖自动生成的结果。
- 验证服务只支持 26.4.1，且需要本机 java 与官方服务端 jar（见 `server/README.md`）。
- AI 助手为可选项，生成结果受模型能力影响，建议用「验证语法」或进游戏再确认一次。本地 AI（如 `127.0.0.1:7863`）连不上多为 CORS / 混合内容 / `127.0.0.1` 指向问题，见第四节「本地 AI 接入与排查」，用 `server/local_hub.py` 同源接入即可。
- 英文界面采用「DOM 层翻译 + 词典 / 规则」实现：文本来自 `js/i18n-dict.js` 与 `js/i18n.js`，新增中文文案时需同步补充英文词条；命令本身、物品 ID、NBT / SNBT 与代码块始终保持原样不翻译。极少数运行时拼接的长句可能仍夹杂中文，欢迎反馈。

---

## 八、开发与扩展

- 新增/调整版本档案：改 `js/versions.js` 的 `P`（`def(...)` 调用）与 `legacySets`。
- 新增表单型指令：在任一 `forms-*.js` 里调用 `MC.defCmd({ id, cat, icon, name, usage, desc, render(pid), afterRender?, build(pid) })`；`build` 通过 `val('字段名')` 读取表单值并返回指令字符串。所有表单在 `pid` 变化时会整体重绘，因此版本分支只需判断 `V.atLeast(pid, 'x.y')` / `V.isLegacy(pid)`。
- 命令树向导无需逐个编写：只要 `command-tree.js` 中存在该指令的节点，`MC.installTreeCommands()` 会自动为它挂上向导。
- 默认配置：编辑 `config.json`；浏览器里保存过的设置（`localStorage`）优先于 `config.json`，可在设置弹窗里「恢复默认」。
- 新增界面文案与英文：在 `js/i18n-dict.js` 的 `MC.i18nEn` 中按「中文原文 → English」补词条；带动态数字 / 版本的句式写在 `js/i18n.js` 的 `RULES` 里。避免翻译的节点加 `data-no-i18n`（或类名 `no-i18n`）；版本代号映射写在 `MC.i18nCodenames`。

---

## 基岩版指令生成器（最新正式版 26.71）

- 入口：顶栏「基岩版指令」或首页基岩版横幅进入 `#/v/bedrock-latest/1.26.71.1`。基岩版**不纳入** `MC.versions.profiles`，与 Java 版的 37 个档案 / 105 个正式版完全隔离。
- 版本基准：客户端最新正式版 **26.71**，以官方专用服务端 **BDS 1.26.71.1** 实测为准；语法、枚举与可选参数来自真实服务端解析器与控制台探测，而非只看 `/help` 文本。
- 指令规模：**90 条命令、293 个语法模板变体**，另有 3 个专用表单：
  - `/give`：可搜索的基岩版物品选择器（1,707 种物品），输出**裸 ID**（如 `copper_horse_armor`，不带 `minecraft:` 前缀），支持数量、数据值（使用组件时自动补 `0`）与物品组件 JSON（如 `{"minecraft:keep_on_death":{}}`）。
  - `/gamerule`：基岩版 camelCase 规则名（如 `keepInventory`、`spawnRadius`），支持布尔、整数、`playerwaypoints` 模式与查询全部规则。
  - `/execute`：现代子句链构建器（支持 `as / at / positioned / positioned as / rotated / facing / in / align / anchored / if / unless / on` 与 `run`），可增删子句、套用预设；不再生成 Java 旧式 `/execute @p ~ ~ ~`。
- 表单已内置的基岩版语法细节：
  - `fog` 使用 `push` / `pop` / `remove`；`packstack` 支持 `client verbose` 等；`serveridentity` 使用 `status`。
  - `loot` 战利品表路径不带 `loot_tables/` 前缀（如 `chests/simple_dungeon`）。
  - `transfer` 支持玩家名或 UUID；`tellraw` / `titleraw` 输出紧凑 JSON 原文；含空格的字符串自动加双引号（路径中的 `/` 不加引号）。
  - `teleport` / `tp` 目标支持坐标或选择器；方块、实体、效果、附魔、结构选择器写入裸 ID（群系保留 `minecraft:` 前缀）。
  - 生成的聊天框指令带开头 `/`；若粘贴到 **BDS 服务端控制台**，请去掉开头的 `/`（BDS 控制台会把 `/` 判为未知命令）。
- 基岩版关闭「生成指令栏双向编辑」（请通过上方表单修改）；全部基岩版界面文案支持中英切换（`js/bedrock-i18n.js`）。
- 验证情况：已在真实浏览器（Playwright）遍历全部 90 条命令、293 个模板变体与中英切换，无控制台或页面报错；抽取网页实际生成的代表指令（随机物品且勾选全部可选参数的 `/give`，以及 `setblock`、`fill`、`execute`、`gamerule`、`summon`、`effect`、`enchant`、`teleport`、`locate`、`fog`、`packstack`、`tellraw` 等）在 **BDS 1.26.71.1** 上逐条实测通过。

---

## Changelog

- **2027-01-02 — Added Minecraft Bedrock Edition command generator (latest release 26.71, verified on BDS 1.26.71.1).** Added a dedicated Bedrock mode (`#/v/bedrock-latest/1.26.71.1`) alongside Java Edition without changing Java's 37 profiles / 105 releases: 90 commands with 293 server-probed syntax template variants plus dedicated builders for `/give` (1,707-item picker, bare IDs, auto `data=0` with components), `/gamerule` (camelCase names, boolean/integer/`playerwaypoints` modes) and modern `/execute` clause chains (no legacy `/execute @p ~ ~ ~`); Bedrock registries for blocks (1,355), entities (103), effects (37), enchantments (40), biomes (70), structures (61) and 22 target-selector arguments; full Chinese/English UI support via `js/bedrock-i18n.js` (845 entries). Verified with browser end-to-end tests across all 90 commands and template variants (0 console/page errors) and representative generated commands (including a random-item `/give` with all optional options selected) executed on an official BDS 1.26.71.1 server.

- **2026-12-30 — 复核外部第二轮检查报告（10 项修正）并完成改后复查。** 按真实官方服务端结果逐项修正：① 1.21.5+ 文本组件 `hover_event` 的 `show_text` 载荷键名由 `text` 改为 `value`（1.21.5 与 26.4.1 实测 `text` 报错、`value` 通过，修复成书等悬停提示失效）；② `/place feature` 与 1.18.2 `/placefeature` 默认地物由不存在的 `minecraft:trees_oak` 改为实测可放置的 `minecraft:oak`；③ `/place jigsaw` 修复参数错位，新增目标池名（`<target>` 资源位置）字段，按 `<pool> <target> <max_depth> <pos>` 输出；④ `/place template` 旋转与镜像下拉控件接入输出（`none / clockwise_90 / clockwise_180 / counterclockwise_90` 与 `none / left_right / front_back`），`/place` 表单按类型联动显隐相关字段；⑤ `/item modify` 修饰器按版本分支：26.3+ 用 `{type:"minecraft:set_count",count:5}`，1.20.5–26.2 保持 `{function:...}`（实测 26.2 及以下只认 `function`），1.20.4 及更早不支持内联 SNBT、默认改用资源位置 ID（`minecraft:example`），非 `{` 输入不再被强行包花括号；⑥ `/tick sprint` 步进量留空自动补 `1t`（裸 `sprint` 非可执行终点）；⑦ `/data` 切换 `dtype` / `srcKind` 自动刷新目标默认值并在 build 兜底错配（block → `~ ~ ~`、entity → `@s`、storage → `test:data`）；⑧ 验证器 CORS 在保留同源与管理指令黑名单的同时，放行本机回环任意端口来源（`127.0.0.1` / `localhost` / `[::1]`），并让 `ALLOW_ORIGIN=*` 真正表示通配，且就绪后先跑标记热身指令以避开冷启动初次存档窗口（复查实测发现），同步修正文档；⑨ 前端路由 `#/v/<未知>` 不再回落到 26.4 档案，直接回首页；⑩ 首页终端演示 `/give` 指令补齐空格、逗号并改用 1.21.5+ 结构化 SNBT `custom_name`，README 入口数由 108 更正为实测的 107（59 专属表单 + 5 工具表单 + 43 向导）。全部修复均通过浏览器交互断言与官方服务端实测复查。

- **2026-12-25 — 全面给数值输入加上限制，修复物品模型冲突与耐久/堆叠冲突。** 所有数字输入框现在都带真实范围并会截断：`F.number` 输出 `min`/`max`/`data-int`，`app.js` 在 `input`/`change` 及表单渲染后立即截断，各 build 也做兜底，越界值不会再写进指令。范围来自 1.21.5 官方服务端实测：`max_stack_size` 为 **1–99**（100、0、-1 都报 “Value must be within range [1;99]”），`effect` 时长 1–1000000、等级 0–255，附魔等级 1–255，`damage`/`max_damage` 0–2147483647，`written_book_content.generation` 0–3，`enchantable.value` ≥1，`consume_seconds` ≥0，`fireworks.flight_duration` 0–255；实体侧的 `CanBreakDoors`/`IsBaby` 等字节开关限制为 **0–1**。字段在 `entity-nbt.js` / `item-nbt.js` 中带 `range`，控件读取它。物品模型冲突已修：`item_model` 与 `custom_model_data` 之前在通用组件与模型区重复出现，前一个会悄悄覆盖后一个；现已只保留模型区一处，`/give` 里只有一个 `item_model` 输入框。验证时还发现并被服务端拒绝的真问题：`Item cannot be both damageable and stackable`——耐久物品（钻石剑等）现在不再输出 `max_stack_size`，石头类物品仍可用。`/weather` 时长、`/time` 刻数、`/replaceitem` 数量、`/data` 字符串位置与选择器 `limit` 也补上了同样的限制。另外修复 `use_remainder`：裸填物品 ID（如 `minecraft:egg`）会被原样拼进指令，被 26.4.1 服务端判为 “Malformed 'minecraft:use_remainder' component” 报错；现自动规范为物品堆栈 `{id:'minecraft:egg',count:1}`，已写成 compound/list 的值原样保留。并在 26.4.1 服务端复验了该用户指令：真正的错误只有 `use_remainder=minecraft:egg` 这一处（需加引号或写 compound），`minecraft:step_height` 是正确的属性 ID（`minecraft:generic.step_height` 才会被拒），且 step_height 是 0–10 的范围属性（默认 0.6，已从 26.4.1 服务端 jar 确认），amount 1024 能跑但会被钳到 10。

- **2026-12-24 — 生成指令栏改为双向编辑，并新增原版文本调色盘。** 底部生成指令栏现在可直接修改：修改后会反向写回上方表单并重新生成指令（例如把 `/give` 中的物品改掉，表单物品同步变化），成功时提示「已同步到表单」；若修改无法映射到表单、使用了当前版本不存在的物品/取值，或改成了其他指令类型，则提示「修改可能无法执行」并给出原因，同时保留用户输入的文本。新增 `/give` 专用反向解析（目标、物品、数量、附魔、名称与 Lore、染色、药水、不可破坏、模型数据及高级 NBT/组件）与其他指令的通用参数回写。在物品自定义名称、Lore、成书书页、告示牌各行、实体名称以及 title/tellraw 文本输入框上方加入原版文本调色盘：16 种原版颜色、默认颜色、1.16+ 的自定义十六进制颜色、粗体、斜体、下划线、中划线、乱码与清除格式，并带实时样式预览。输入框始终只填纯文本，颜色与样式按字符片段生效（选中文字后点调色盘，或先选颜色再输入），生成时直接写入文本组件的 `extra` 子段与 `color`/`bold`/`italic`/`underlined`/`strikethrough`/`obfuscated` 字段（1.21.4 及以前为 JSON 字符串，1.21.5+ 为结构化 SNBT），例如红色 `aaa` + 蓝色 `ddd` 生成为显示 `aaaddd` 的双色文本，不使用 § 格式码，确保游戏中原生显示；反向修改已有文本组件的颜色或样式时，调色盘状态也会同步回表单。新增 `js/legacy-items.js`，收录扁平化前 1.0–1.12.2 全部 410 个数字编号物品/方块 ID 并按最早加入版本过滤：1.0–1.6.4 的 `/give` 改为可搜索的编号物品选择器，1.7.2–1.12.2 增加「数字编号 / 名称 ID」切换，同时支持双向编辑与按物品分组选项。已在 1.2.5、1.7.2、1.12.2、1.14.4、1.21.5、26.4.1 官方服务端各校验一条随机物品、勾选全部可用选项的代表 `/give` 指令。 新增实体专属 NBT 字段注册表（`js/entity-nbt.js`、`js/entity-fields.js`），收录 102 个实体、318 个字段，来源为 Minecraft Wiki 各实体的 Entity data 段（含继承模板链）：`/summon` 现在会按所选实体列出它的专属字段——文本展示实体可设置显示文本、对齐方式、背景颜色、最大行宽、文字不透明度、穿透方块可见、带阴影、朝向方式、亮度、插值时长与渲染缩放等，村民可设置职业与等级，狼可设置项圈颜色与变种，盔甲架可设置姿势与各部件旋转等。每个字段都有中英双语用途说明，点字段名右侧的 `>` 即可展开查看；字段按版本过滤（在实体最早可用版本之上再叠加字段自身的引入版本），旧版本不会显示当时尚不存在的字段；`/data` 也新增实体类型选择器，可从同一份字段列表中挑选并填入 NBT 路径。已在 1.19.4、1.21.5、26.4.1 官方服务端各校验 12 个实体、填满全部可用专属字段的代表 `/summon` 指令，全部通过。 新增物品专属字段系统（`js/item-nbt.js`、`js/item-fields.js`）：`/give` 现在会按所选物品列出它可改的属性——食物（饥饿恢复、饱和值、随时可吃）、可食用属性（食用耗时、食用动画、粒子、食用时效果）、弩的装填弹药、容器与收纳袋内容（潜影盒、收纳袋）、堆叠上限、烟花（飞行时长、爆炸形状与颜色）、工具、护甲、书、地图、桶等。每个字段都有中英双语 `>` 说明并按版本过滤（组件引入版本叠加物品自身版本）；容器内容只做**一层**（每条为物品 ID 加数量，不递归嵌套），1.20.5 之前写对应的旧版 NBT 标签（`Food:{nutrition,saturation}` 等）。物品模型输入框（`item_model`）现在既可手填，也可点旁边的选择按钮从当前版本的物品列表中挑选。另外修复了 `/data modify`：把「set / merge / append」与值来源（「value / from / string」）改为正确的「操作 + 来源」层级并提供各自的字段与显隐联动。已在 1.20.5、1.21.5、26.4.1 官方服务端各校验 8 个代表物品、填满全部可用物品字段的指令，并在 1.16.5 验证旧版 NBT 标签；组件可用性以真实服务端探测为准，只会从不低于引入版本的版本开始出现。 并针对用户反馈的那条指令在 1.21.5 / 26.4.1 实机逐段核对：`item_model='…'` 单引号本来就合法（不需要改成双引号），`enchantments={sharpness:5}` 的扁平写法才是正确的（`{levels:{…}}` 嵌套反而报错）；但 `tool` 必须带 `rules` 键（现自动补 `rules:[]`），`use_effects` 要到 26.1 才存在且其 `speed_multiplier` 限制在 [0.0, 1.0]（现已加范围约束的数字输入框），以及 `max_stack_size` 不能与 `damage` 同时存在。
- **2026-12-23 — 按版本分组所有选择器选项，并按物品动态分组 `/give` 可选项。** 新增 `js/option-since.js`，记录附魔、状态效果、药水、属性、粒子、群系、实体、伤害类型、结构与音效等每个可选选项的最早可用正式版，以及由 26.4 官方服务端标签推导的物品-附魔兼容映射；所有选择器均按当前版本过滤，`/effect` 与 `/enchant` 只列出该版本存在的 ID，各徽标数量随版本动态更新。`/give` 的附魔、存储附魔、染色、药水内容与耐久损耗选项按所选物品自动分组，并提供「强制附加任意附魔」开关（仍校验版本存在性，允许 NBT 强制绕过物品类型与互斥限制）。旧版附魔 NBT 同步按真实服务端修正：1.8–1.10 用 `ench` + 数字短整型 ID，1.11–1.12 用 `Enchantments` + 数字短整型 ID，1.13 起用字符串 ID。已用 1.8、1.11、1.13、1.20.5、26.4 官方服务端各校验一条勾选全部可用选项的代表指令，37 个档案全量复验 0 错误。
- **2026-12-22 — 按版本用官方服务端逐版本校验指令可用性，并全量核查指令格式。** 37 个档案（1.0–26.4.1）均按对应正式版官方 Java 服务端 `help` 列表重新核对，覆盖 1.2.5 至 26.4.1 共 48 个实测版本；`js/versions.js` 中的各版本指令集已与服务端 `help` 逐条一致（1.4.2 单独成档 `legacy-1.4.2`，新增 `/clear`、`/tell`、`/weather`、`/gamerule`、`/spawnpoint`、`/difficulty`；1.13.1 新增 `forceload`；1.13.2 新增 `loot`/`schedule`/`teammsg`；1.21.2 新增 `rotate`；1.21.5 新增 `test`；1.21.6 新增 `dialog`/`version`/`waypoint`；1.21.9 新增 `fetchprofile`；1.21.11 新增 `stopwatch`；26.1 新增 `swing`；26.3 新增 `compute`/`posteffect`；移除了 `/unpublish`，因为 26.2/26.4 服务端命令列表中不存在）。旧版语法生成已按真实服务端修正：`gamemode`/`difficulty`/`enchant`/`effect`/`xp`/`time` 的数字取值、1.4.2 及更早 `/give` 的物品数字 ID 与玩家名目标（无 `@p` 选择器）、按版本区分的 `/clear`/`/xp`/`/title`/`/playsound`/`/execute` 子表单，以及 1.13 前 `/kill` 必须带目标。随后全量核查了所有指令表单的生成格式并修复：`/experience query` 多输出数值参数；`/spreadplayers under` 限定 1.16+ 且放在 `<respectTeams>` 之前；26.1+ `/time of <clock> rate` 保留时钟前缀；`/execute if data` 补齐必填 NBT 路径；`/summon` 实体属性 NBT 在 1.21 由 `Attributes`/`Name`/`Base` 切换为 `attributes`/`id`/`base`（1.21.2 移除 `generic.` 前缀）；`/data merge` 默认 `CustomName` 在 1.21.5 起改为结构化 SNBT；`/spawnpoint` 与 `/setworldspawn` 的角度提示改为单个 yaw 值；修正 `/title` 版本提示；`NoGravity` 限定 1.9+；`/execute` 不再输出多余的 `positioned ~ ~ ~`。全部 37 个档案的默认输出已重新审计（2,651 条指令，0 错误）。
- **2026-12-22 — Fixed all pixel textures with 8×8 low-resolution derived icons.** Item, block, entity, effect and particle icons now use 8×8 downscaled and color-quantized derivatives built from 26.4.1 assets (3,287 entries) instead of procedural placeholders; no original 16×16 textures are bundled, and the UI, layout and line icons remain unchanged.
