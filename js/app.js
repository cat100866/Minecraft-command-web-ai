/* 应用主逻辑：版本总控台 → 指令生成器、事件委托、AI 对话、设置与验证 ------------------ */
(function () {
  const MC = window.MC, V = MC.versions, D = MC.data, F = MC.F;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = F.esc;
  const view = () => document.getElementById('view');
  const icon = (n, s) => MC.icon(n, s || 18);

  // ── 版本元信息 ────────────────────────────────────────────────────────────
  const LATEST_PROFILE = V.byId['26.4'] || V.profiles[V.profiles.length - 1];
  const LATEST_RELEASE = V.latest;
  const ERA = [
    { id: 'all', name: '全部' }, { id: 'legacy', name: '怀旧 1.0 – 1.12.2' }, { id: 'classic', name: '1.13 – 1.20' },
    { id: '1.21', name: '1.21 – 1.21.11' }, { id: '26', name: '26.x 新纪元' }
  ];
  function isBed(pid) { return pid === 'bedrock-latest'; }
  function catsFor(pid) { return isBed(pid) ? MC.bedrock.categories : MC.categories; }
  function cmdMapFor(pid) { return isBed(pid) ? MC.bedrock.cmdMap : MC.cmdMap; }
  function cmdOrderFor(pid) { return isBed(pid) ? MC.bedrock.cmdOrder : MC.cmdOrder; }
  function eraOf(p) { if (p.era === 'bedrock') return 'bedrock'; if (p.era === 'legacy') return 'legacy'; if (p.id.indexOf('26.') === 0) return '26'; if (V.atLeast(p.id, '1.21')) return '1.21'; return 'classic'; }
  function toneOf(p) { if (p.era === 'bedrock') return 'emerald'; const e = eraOf(p); return e === 'legacy' ? 'amber' : e === 'classic' ? 'sky' : e === '1.21' ? 'violet' : 'emerald'; }
  function isNewProfile(p) {
    if (p.id === LATEST_PROFILE.id) return true;
    return p.changes.some(c => /新增/.test(c)) && V.atLeast(p.id, '1.14');
  }
  function addedCount(p) {
    try { const prev = V.profiles[p.rank - 2]; if (!prev || !prev.commands || !p.commands) return 0; return p.commands.filter(c => prev.commands.indexOf(c) < 0).length + (p.changes.length ? 0 : 0); } catch (e) { return 0; }
  }
  // 伪指令（工具型表单）在某版本是否显示
  function pseudoVisible(def, pid) { if (isBed(pid)) return !!(MC.bedrock && MC.bedrock.cmdMap[def.id]); if (def.pseudo) return !def.since || V.atLeast(pid, def.since); if (def.tree) return V.available(pid, def.id); return V.available(pid, def.id); }
  function commandsFor(pid) {
    const out = [];
    cmdOrderFor(pid).forEach(id => { const d = cmdMapFor(pid)[id]; if (d && pseudoVisible(d, pid)) out.push(d); });
    return out;
  }
  function sinceLabel(def) {
    if (isBed(App.state.pid)) return '';
    const pid = MC.versions.CMD_SINCE[def.id] || def.since;
    if (!pid) return '';
    const p = V.byId[pid] || V.resolve(pid);
    return p ? p.releases[0] : '';
  }
  function catOf(id) { const cs = catsFor(App.state.pid); return cs.find(c => c.id === id) || cs[0]; }

  // ── 配置 ────────────────────────────────────────────────────────────────
  const LS_KEY = 'mcgen.settings.v1';
  const DEFAULTS = { ai: { enabled: false, baseUrl: 'https://api.openai.com/v1', apiKey: '', model: 'gpt-4o-mini' }, validate: { enabled: false, url: 'http://127.0.0.1:8765/validate' } };
  const App = MC.App = { state: { pid: LATEST_PROFILE.id, release: LATEST_RELEASE, cmd: 'give', cat: 'all', q: '' }, lastRelease: {}, config: JSON.parse(JSON.stringify(DEFAULTS)), ai: { messages: [], busy: false, release: LATEST_RELEASE, lastPid: null }, pendingScroll: null, lastCmd: '' };

  function mergeCfg(base, extra) {
    if (!extra || typeof extra !== 'object') return base;
    const out = JSON.parse(JSON.stringify(base));
    if (extra.ai) Object.keys(out.ai).forEach(k => { if (extra.ai[k] !== undefined) out.ai[k] = extra.ai[k]; });
    if (extra.validate) Object.keys(out.validate).forEach(k => { if (extra.validate[k] !== undefined) out.validate[k] = extra.validate[k]; });
    return out;
  }
  function loadLocal() { try { const s = localStorage.getItem(LS_KEY); return s ? JSON.parse(s) : null; } catch (e) { return null; } }
  function saveLocal() { try { localStorage.setItem(LS_KEY, JSON.stringify({ ai: App.config.ai, validate: App.config.validate })); } catch (e) { /* ignore */ } }
  async function loadConfig() {
    App.config = JSON.parse(JSON.stringify(DEFAULTS));
    try { const res = await fetch('config.json', { cache: 'no-store' }); if (res.ok) App.config = mergeCfg(App.config, await res.json()); } catch (e) { /* file:// 或离线时使用默认值 */ }
    const loc = loadLocal(); if (loc) App.config = mergeCfg(App.config, loc);
  }
  const LOCAL_HOSTS = ['localhost', '127.0.0.1', '[::1]', '::1'];
  function isLocalAiBase(base) {
    const b = String(base || '').trim(); if (!b) return false;
    if (b.charAt(0) === '/') return true;                       // 同源网关，如 /ai
    try {
      const h = new URL(b, location.href).hostname;
      if (LOCAL_HOSTS.indexOf(h) >= 0 || /\.local$/i.test(h)) return true;
      return /^10\./.test(h) || /^192\.168\./.test(h) || /^172\.(1[6-9]|2\d|3[01])\./.test(h);
    } catch (e) { return false; }
  }
  // 本地接口（127.0.0.1 / 局域网 / 同源 /ai 网关）通常不需要密钥，允许 API Key 留空
  App.aiReady = () => { const a = App.config.ai; return !!(a && a.enabled && a.baseUrl && a.model && (a.apiKey || isLocalAiBase(a.baseUrl))); };
  function aiBaseUrl(raw) { return String(raw || '').trim().replace(/\/+$/, '').replace(/\/chat\/completions$/, ''); }

  // ── Toast ───────────────────────────────────────────────────────────────
  let toastTimer = null;
  function toast(msg) { const t = document.getElementById('toast'); if (!t) return; t.textContent = msg; t.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 2200); }
  App.toast = toast;
  async function copyText(text) {
    try { if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(text); return true; } } catch (e) { /* fallthrough */ }
    try { const ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); const ok = document.execCommand('copy'); ta.remove(); return ok; } catch (e) { return false; }
  }

  // ══════════════════════════════════════════════════════════════════════
  //  视图一：版本总控台（初始页）
  // ══════════════════════════════════════════════════════════════════════
  let landEra = 'all', landQuery = '';
  function heroCommandMock() {
    // 语法着色仅用于展示
    const parts = [
      ['cmd', '/give'], ['arg', ' @s'], ['item', ' minecraft:diamond_sword'],
      ['br', '['], ['comp', 'enchantments'], ['op', '='], ['val', '{sharpness:5}'], ['br', ','], ['comp', 'custom_name'], ['op', '='], ['str', "{text:'破晓'}"], ['br', ','], ['comp', 'unbreakable'], ['op', '='], ['val', '{}'], ['br', ']'], ['arg', ' 1']
    ];
    return parts.map(p => `<span class="tk-${p[0]}">${esc(p[1])}</span>`).join('');
  }
  function sampleTiles() {
    const samples = [['item', 'diamond_sword'], ['item', 'golden_apple'], ['item', 'potion'], ['item', 'enchanted_book'], ['item', 'oak_boat'], ['item', 'redstone'], ['block', 'grass_block'], ['block', 'oak_planks'], ['block', 'tnt'], ['block', 'diamond_ore'], ['block', 'oak_sign'], ['block', 'glass'], ['entity', 'creeper'], ['entity', 'zombie'], ['entity', 'enderman'], ['entity', 'pig'], ['entity', 'villager'], ['entity', 'allay'], ['effect', 'speed'], ['enchant', 'sharpness'], ['potion', 'healing'], ['particle', 'flame'], ['biome', 'plains'], ['structure', 'village_plains'], ['damage', 'arrow'], ['attribute', 'max_health']];
    return samples.map(([kind, id]) => { const d = MC.Desc(kind, 'minecraft:' + id); const t = (d && d.glyph && d.glyph.indexOf('<img') === 0) ? d.glyph : MC.tileHtml(kind, id); return `<div class="tile-card" title="${esc(d.zh)} · ${esc(id)}"><span class="tile tile-${kind}">${t}</span><span>${esc(d.zh)}</span></div>`; }).join('');
  }
  function releasePills(p) {
    return p.releases.map(r => `<button type="button" class="rel-pill ${r === p.releases[0] ? 'primary' : ''}" data-enter="${p.id}" data-release="${esc(r)}">${esc(r)}</button>`).join('');
  }
  function profileCard(p) {
    const tone = toneOf(p), count = p.commands ? p.commands.length : 0, add = addedCount(p), latest = p.id === LATEST_PROFILE.id;
    const shown = p.changes.slice(0, 3);
    return `<article class="ver-card tone-${tone} ${latest ? 'is-latest' : ''}" data-pid="${p.id}" data-era="${eraOf(p)}" data-search="${esc((p.id + ' ' + p.title + ' ' + p.codename + ' ' + p.year + ' ' + p.releases.join(' ') + ' ' + p.changes.join(' ')).toLowerCase())}">
      <header class="vc-head">
        <div class="vc-range"><span class="vc-era">${esc(p.year)}</span><h3>${esc(p.title)}</h3></div>
        <div class="vc-badges">${latest ? `<span class="badge solid">最新</span>` : (p.badge ? `<span class="badge">${esc(p.badge)}</span>` : '')}${add > 0 ? `<span class="badge new">+${add} 新指令</span>` : ''}</div>
      </header>
      <div class="vc-code"><span class="vc-dot"></span>${esc(p.codename)}</div>
      <ul class="vc-changes">${shown.map(c => `<li>${esc(c)}</li>`).join('')}</ul>
      <footer class="vc-foot">
        <div class="vc-rel" aria-label="正式版选择">${releasePills(p)}</div>
        <div class="vc-count"><strong>${count}</strong><span>条可用指令</span></div>
      </footer>
    </article>`;
  }
  function landingHtml() {
    const totalRel = V.allReleases().length, profiles = V.profiles;
    const latestCount = commandsFor(LATEST_PROFILE.id).length;
    const cards = profiles.map(profileCard).join('');
    // 全部正式版一览（按版本分组倒序）
    const allRelHtml = profiles.slice().reverse().map(p => `<div class="relrow"><div class="relrow-head"><strong>${esc(p.title)}</strong><span>${esc(p.codename)}</span></div><div class="relrow-list">${p.releases.map(r => `<button type="button" class="rel-btn ${r === LATEST_RELEASE ? 'hot' : ''}" data-enter="${p.id}" data-release="${esc(r)}" title="进入 ${esc(r)} 的指令生成器">${esc(r)}</button>`).join('')}</div></div>`).join('');
    return `
    <section class="hero" aria-labelledby="hero-title">
      <div class="hero-bg" aria-hidden="true"></div>
      <div class="hero-inner">
        <div class="hero-copy">
          <div class="eyebrow"><span class="live-dot"></span> MINECRAFT JAVA EDITION · 指令生成器 · 1.0 → ${esc(LATEST_RELEASE)}</div>
          <h1 id="hero-title">选版本，填数值，<br><em>复制一条一定能用的指令。</em></h1>
          <p class="hero-lead">覆盖 Java 版全部 <strong>${totalRel} 个正式版</strong>，共 <strong>${profiles.length} 个版本分组</strong>。先在总控台选择版本，再进入该版本专属的生成器：只出现这个版本真实存在的指令，参数、语法、NBT 与数据组件都按该版本规则生成。</p>
          <div class="hero-cta">
            <button type="button" class="btn primary lg" data-enter="${LATEST_PROFILE.id}" data-release="${LATEST_RELEASE}">${icon('play', 16)} 进入最新版 ${esc(LATEST_RELEASE)}</button>
            <a class="btn ghost lg" href="#versions" data-scroll="versions">${icon('layers', 16)} 浏览全部版本分组</a>
            <button type="button" class="btn ghost lg" id="hero-open-ai">${icon('chat', 16)} AI 指令助手</button>
          </div>
          <dl class="hero-stats">
            <div><dt>${totalRel}</dt><dd>正式版</dd></div>
            <div><dt>${profiles.length}</dt><dd>版本分组</dd></div>
            <div><dt>${latestCount}</dt><dd>最新版可用指令 / 工具</dd></div>
            <div><dt>${D.items.length.toLocaleString()}</dt><dd>物品 · ${D.blocks.length.toLocaleString()} 方块 · ${D.entities.length} 实体</dd></div>
          </dl>
        </div>
        <div class="hero-art" aria-hidden="true">
          <div class="term-card">
            <div class="term-bar"><span class="tdot r"></span><span class="tdot y"></span><span class="tdot g"></span><span class="term-title">Minecraft ${esc(LATEST_RELEASE)} · 聊天栏</span></div>
            <div class="term-body"><div class="term-line"><span class="term-prompt">›</span>${heroCommandMock()}<span class="caret"></span></div></div>
            <div class="term-result">${icon('check', 14)} 已给予 1 个 钻石剑（锋利 V · 破晓 · 无法破坏）</div>
          </div>
          <div class="float-tags"><span>附魔</span><span>NBT</span><span>数据组件</span><span>选择器</span><span>结构生成</span><span>告示牌内嵌指令</span><span>属性修饰</span><span>成书</span></div>
          <div class="pixel-strip">${sampleTiles()}</div>
        </div>
      </div>
    </section>

    <section class="land-section" id="bedrock-section" aria-labelledby="bedrock-title">
      <div class="bed-banner">
        <div class="bed-banner-info">
          <div class="kicker">${icon('layers', 15)} MINECRAFT BEDROCK EDITION · 基岩版</div>
          <h2 id="bedrock-title">基岩版指令生成器 · 最新版 26.71</h2>
          <p>基岩版指令统一以最新正式版为准（客户端 26.71 / 官方服务端 1.26.71.1），无需区分历史版本。支持基岩版物品、方块、生物、效果、附魔、群系滑动选择，以及方块状态、选择器参数、基岩版 execute 链等专属语法。</p>
          <div class="hero-cta">
            <button type="button" class="btn primary lg" data-enter="bedrock-latest" data-release="1.26.71.1">${icon('play', 16)} 进入基岩版生成器</button>
            <a class="btn ghost lg" href="#/v/bedrock-latest/1.26.71.1/gamerule">查看基岩版游戏规则</a>
          </div>
        </div>
        <div class="bed-banner-stats">
          <div><strong>${MC.bedrock ? MC.bedrock.cmdCount() : 0}</strong><span>基岩版指令</span></div>
          <div><strong>${MC.bdata ? MC.bdata.items.length : 0}</strong><span>可选物品</span></div>
          <div><strong>${MC.bdata ? MC.bdata.blocks.length : 0}</strong><span>可选方块</span></div>
          <div><strong>${MC.bdata ? MC.bdata.entities.length : 0}</strong><span>可选实体</span></div>
        </div>
      </div>
    </section>

    <section class="land-section" id="versions" aria-labelledby="versions-title">
      <div class="ls-head">
        <div><div class="kicker">${icon('layers', 15)} 版本总控台</div><h2 id="versions-title">选择一个版本，进入它的指令生成器</h2><p>指令没有更新的版本合并为同一个大分组（例如 1.18.2 – 1.19.2、26.4 – 26.4.1）；指令一旦变化就单独开一组。点击卡片里的任一正式版即可进入对应版本。</p></div>
        <div class="ls-tools"><div class="search-box"><span>${icon('search', 17)}</span><input id="ver-search" type="search" placeholder="搜索版本号、代号或更新内容，如 1.21.4 / 26.4 / 铜器" autocomplete="off" value="${esc(landQuery)}"></div></div>
      </div>
      <div class="era-chips" role="tablist" aria-label="按时代筛选">${ERA.map(e => `<button type="button" class="era-chip ${e.id === landEra ? 'active' : ''}" data-era="${e.id}">${esc(e.name)}</button>`).join('')}</div>
      <div class="ver-grid" id="ver-grid">${cards}</div>
      <div class="ver-empty hidden" id="ver-empty">${icon('search', 22)} 没有匹配的版本，试试输入版本号（如 1.20.5）或代号关键字。</div>
    </section>

    <section class="land-section" id="all-releases" aria-labelledby="all-title">
      <div class="ls-head"><div><div class="kicker">${icon('list', 15)} 全部正式版</div><h2 id="all-title">${totalRel} 个 Java 正式版，一个都不少</h2><p>从 ${esc(V.profiles[0].title)} 到 ${esc(LATEST_RELEASE)}。同一分组内的版本共用一套指令规则，点击任意版本号直接进入生成器。</p></div></div>
      <div class="rel-table">${allRelHtml}</div>
    </section>

    <section class="land-section ai-land" id="ai" aria-labelledby="ai-title">
      <div class="ls-head"><div><div class="kicker">${icon('chat', 15)} 可选功能 · 需要自备 API</div><h2 id="ai-title">AI 指令助手</h2><p>在下方描述你想要的效果，AI 会按你在上方选择的版本生成可直接使用的指令。密钥只保存在你自己的浏览器里（localStorage），不会上传到任何第三方服务器。</p></div></div>
      <div id="chat-mount"></div>
    </section>`;
  }
  function bindLanding() {
    const root = view();
    // 进入生成器（卡片里的版本号 / 全部正式版 / 主按钮）
    root.addEventListener('click', e => {
      const ent = e.target.closest('[data-enter]'); if (ent) { e.preventDefault(); go(ent.dataset.enter, ent.dataset.release); return; }
      const era = e.target.closest('.era-chip'); if (era) { landEra = era.dataset.era; applyVerFilter(); $$('.era-chip', root).forEach(c => c.classList.toggle('active', c.dataset.era === landEra)); return; }
      const card = e.target.closest('.ver-card'); if (card) { const p = V.byId[card.dataset.pid]; if (p) go(p.id, p.releases[0]); return; }
      const sc = e.target.closest('[data-scroll]'); if (sc) { e.preventDefault(); const t = document.getElementById(sc.dataset.scroll); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
      if (e.target.closest('#hero-open-ai')) { e.preventDefault(); const t = document.getElementById('ai'); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); const inp = $('#ai-input'); if (inp && !inp.disabled) inp.focus({ preventScroll: true }); }
    });
    const search = $('#ver-search');
    if (search) search.addEventListener('input', () => { landQuery = search.value; applyVerFilter(); });
    applyVerFilter();
    mountChat();
  }
  function applyVerFilter() {
    const q = landQuery.trim().toLowerCase(); let shown = 0;
    $$('#ver-grid .ver-card').forEach(card => {
      const ok = (landEra === 'all' || card.dataset.era === landEra) && (!q || card.dataset.search.indexOf(q) >= 0);
      card.classList.toggle('hidden', !ok); if (ok) shown++;
    });
    const em = $('#ver-empty'); if (em) em.classList.toggle('hidden', shown > 0);
  }

  // ══════════════════════════════════════════════════════════════════════
  //  AI 对话（嵌入总控台底部）
  // ══════════════════════════════════════════════════════════════════════
  const MODEL_HINTS = ['gpt-4o-mini', 'gpt-4o', 'gpt-4.1-mini', 'deepseek-chat', 'qwen-plus', 'qwen-turbo', 'glm-4-flash', 'moonshot-v1-8k'];
  const SUGGESTIONS = ['给我一把锋利 V、带自定义名称的钻石剑', '召唤一只不会动、名为“训练假人”的僵尸', '做一个点击后执行 /time set day 的橡木告示牌', '把 10 格内的所有玩家传送到 0 100 0 并播放末影人传送音效'];
  const SUGGESTIONS_EN = ['Give me a diamond sword with Sharpness V and a custom name', 'Summon a motionless zombie named "Training Dummy"', 'Make an oak sign that runs /time set day when clicked', 'Teleport all players within 10 blocks to 0 100 0 and play the enderman teleport sound'];
  function chatHtml() {
    const grouped = V.profiles.slice().reverse().map(p => `<optgroup label="${esc(p.title)} · ${esc(p.codename)}">${p.releases.map(r => `<option value="${esc(r)}" ${r === App.ai.release ? 'selected' : ''}>${esc(r)}</option>`).join('')}</optgroup>`).join('');
    return `<div class="chat-panel ${App.aiReady() ? '' : 'is-locked'}" id="chat-panel">
      <div class="chat-head">
        <div class="chat-id"><span class="chat-avatar">${icon('chat', 18)}</span><div><strong>指令助手</strong><span id="chat-status">${App.aiReady() ? '已连接 · ' + esc(App.config.ai.model) : '未配置 API'}</span></div></div>
        <div class="chat-tools"><label class="chat-ver"><span>目标版本</span><select id="ai-version">${grouped}</select></label><button type="button" class="btn ghost small" id="chat-settings">${icon('settings', 15)} API 设置</button></div>
      </div>
      <div class="chat-body" id="chat-body"></div>
      <div class="chat-suggest" id="chat-suggest">${(MC.I18n && MC.I18n.lang === 'en' ? SUGGESTIONS_EN : SUGGESTIONS).map(s => `<button type="button" class="sug" data-sug="${esc(s)}">${esc(s)}</button>`).join('')}</div>
      <div class="chat-input"><textarea id="ai-input" rows="1" placeholder="${App.aiReady() ? '描述你想要的指令，例如：给最近的玩家一把带击退 II 的铁剑…（Enter 发送，Shift+Enter 换行）' : '配置 AI API 后即可在这里描述需求…'}" ${App.aiReady() ? '' : 'disabled'}></textarea><button type="button" class="btn primary" id="ai-send" ${App.aiReady() ? '' : 'disabled'}>${icon('send', 16)}<span>生成指令</span></button></div>
      <div class="chat-foot">${icon('info', 14)} 提示词会强制模型只使用所选版本存在的指令与语法，并在输出中给出完整命令。AI 生成结果仍建议在游戏内测试；可在「API 设置」中同时配置本地服务端验证地址。</div>
    </div>`;
  }
  function mountChat() {
    const mount = $('#chat-mount'); if (!mount) return;
    mount.innerHTML = chatHtml();
    const input = $('#ai-input');
    $('#ai-send').addEventListener('click', () => sendChat(input.value));
    input.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendChat(input.value); } });
    input.addEventListener('input', () => { input.style.height = 'auto'; input.style.height = Math.min(140, input.scrollHeight) + 'px'; });
    $('#ai-version').addEventListener('change', e => { App.ai.release = e.target.value; });
    $('#chat-settings').addEventListener('click', openSettings);
    mount.addEventListener('click', onChatClick);
    renderChat();
  }
  function onChatClick(e) {
    const sug = e.target.closest('[data-sug]'); if (sug) { const inp = $('#ai-input'); if (!App.aiReady()) { openSettings(); return; } inp.value = sug.dataset.sug; sendChat(inp.value); return; }
    const cp = e.target.closest('[data-copy-enc]'); if (cp) { const t = decodeURIComponent(cp.dataset.copyEnc); copyText(t).then(ok => { toast(ok ? '已复制指令' : '复制失败，请手动选择文本'); cp.classList.add('done'); cp.textContent = '已复制'; setTimeout(() => { cp.classList.remove('done'); cp.textContent = '复制'; }, 1400); }); return; }
    const oc = e.target.closest('[data-open-cmd]'); if (oc) { go(oc.dataset.openPid, oc.dataset.openRel, oc.dataset.openCmd); return; }
    const retry = e.target.closest('[data-retry]'); if (retry) { const i = Number(retry.dataset.retry); const lastUser = App.ai.messages.slice(0, i).reverse().find(m => m.role === 'user'); if (lastUser) { App.ai.messages = App.ai.messages.slice(0, i); sendChat(lastUser.content, true); } return; }
  }
  function renderChat() {
    const body = $('#chat-body'); if (!body) return;
    if (!App.ai.messages.length) {
      body.innerHTML = App.aiReady()
        ? `<div class="chat-empty"><span class="ce-ic">${icon('spark', 26)}</span><strong>描述你想要的效果，我来写指令</strong><p>我会结合你选择的版本（当前：<b>${esc(App.ai.release)}</b>）判断可用指令与语法。点击下方建议快速开始，或在输入框中自由描述。</p></div>`
        : `<div class="chat-empty locked"><span class="ce-ic">${icon('lock', 26)}</span><strong>配置 AI API 后即可对话</strong><p>这是一个可选功能：在右上角「API 设置」里填写任意 OpenAI 兼容接口的 Base URL、API Key 与模型名称即可启用。也可以把默认值写进 <code>config.json</code> 随站点一起部署。</p><button type="button" class="btn primary" data-open-settings>${icon('settings', 16)} 打开 API 设置</button></div>`;
      return;
    }
    body.innerHTML = App.ai.messages.map((m, i) => {
      if (m.role === 'user') return `<div class="msg user"><div class="bubble">${esc(m.content).replace(/\n/g, '<br>')}</div><span class="msg-avatar">我</span></div>`;
      if (m.error) return `<div class="msg bot"><span class="msg-avatar">${icon('spark', 16)}</span><div class="bubble err"><strong>${icon('alert', 15)} 生成失败</strong><p>${esc(m.error)}</p><button type="button" class="mini-btn" data-retry="${i}">重试</button></div></div>`;
      return `<div class="msg bot"><span class="msg-avatar">${icon('spark', 16)}</span><div class="bubble">${renderAiMarkdown(m.content, m.release)}</div></div>`;
    }).join('') + (App.ai.busy ? `<div class="msg bot"><span class="msg-avatar">${icon('spark', 16)}</span><div class="bubble typing"><span></span><span></span><span></span> 正在按 ${esc(App.ai.release)} 的语法生成…</div></div>` : '');
    body.scrollTop = body.scrollHeight;
  }
  function renderAiMarkdown(text, release) {
    let s = esc(text || '');
    s = s.replace(/```([a-zA-Z0-9_+-]*)\n?([\s\S]*?)```/g, (m, lang, code) => {
      const raw = code.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").trim();
      const first = raw.split(/\r?\n/)[0].trim();
      let openBtn = '';
      const mm = /^\/([a-z][a-z0-9-]*)/.exec(first);
      if (mm && MC.cmdMap[mm[1]]) { const rel = release || App.ai.release; const p = V.resolve(rel); if (p && pseudoVisible(MC.cmdMap[mm[1]], p.id)) openBtn = `<button type="button" class="mini-copy" data-open-cmd="${esc(mm[1])}" data-open-pid="${esc(p.id)}" data-open-rel="${esc(rel)}">在生成器中打开</button>`; }
      return `<pre class="ai-code"><div class="ai-code-head"><span>${esc(lang || 'minecraft')}</span><span class="ai-code-actions">${openBtn}<button type="button" class="mini-copy" data-copy-enc="${encodeURIComponent(raw)}">复制</button></span></div><code>${code.replace(/\s+$/, '')}</code></pre>`;
    });
    // 非代码块部分：行内代码、粗体、换行
    const chunks = s.split(/(<pre class="ai-code">[\s\S]*?<\/pre>)/g);
    return chunks.map(c => {
      if (c.indexOf('<pre class="ai-code">') === 0) return c;
      return c.replace(/`([^`\n]+)`/g, '<code class="inline">$1</code>').replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>').replace(/\n/g, '<br>');
    }).join('');
  }
  function versionHintsFor(pid) {
    const out = [];
    if (V.isLegacy(pid)) {
      out.push('当前是 1.12.2 及更早的旧版：没有命名空间 ID（不要写 minecraft:），物品使用数字 ID（如 276 钻石剑、264 钻石）；/give 语法为 /give <玩家> <数字ID> [数量] [数据值] [NBT标签]；没有数据组件，NBT 用 {Enchantments:[{id:5,lvl:5}]} 这类数字附魔 ID。');
      if (V.before(pid, 'legacy-1.8')) out.push('1.7.10 及更早：/execute 只有 /execute <实体> <x> <y> <z> <指令> 形式，没有 execute if/store；没有 /blockdata、/entitydata、/stats、/title、/particle。');
      if (V.before(pid, 'legacy-1.12')) out.push('1.11.2 及更早没有 /function、/advancement、/recipe、/reload。');
    } else if (V.before(pid, '1.20.5')) {
      out.push('1.13 – 1.20.4：使用扁平化命名空间 ID；物品 NBT 直接跟在物品后并用花括号，例如 /give @s diamond_sword{Enchantments:[{id:"minecraft:sharpness",lvl:5}],display:{Name:\'{"text":"破晓"}\'}} 1。');
      out.push('属性 ID 在 1.21.2 之前带 minecraft:generic. 前缀（如 minecraft:generic.max_health）；/attribute 的修饰符用 UUID + 名称。');
    } else if (V.before(pid, '1.21.2')) {
      out.push('1.20.5 – 1.21.1：使用数据组件方括号语法，紧贴物品且不加空格，例如 /give @s diamond_sword[enchantments={sharpness:5},custom_name=\'{"text":"破晓"}\',unbreakable={}] 1；custom_model_data 是整数；dyed_color 是 RGB 整数；stored_enchantments 为 {附魔:等级} 映射。');
      out.push('属性 ID 仍带 minecraft:generic. 前缀；/attribute 修饰符仍为 UUID + 名称。gamerule 使用 camelCase（keepInventory）。');
    } else if (V.before(pid, '1.21.5')) {
      out.push('1.21.2+：属性 ID 不再带 generic.（如 minecraft:max_health）；/attribute 的修饰符改用命名空间 ID；attribute_modifiers 组件是列表：[{type:"minecraft:attack_damage",id:"ns:name",amount:2,operation:"add_value",slot:"mainhand"}]。1.21.4+ 可用 item_model 组件；custom_model_data 为复合映射 {floats:[…],strings:[…],flags:[…]}。点击事件仍为 clickEvent:{action:"run_command",value:"…"}。');
    } else if (V.before(pid, '1.21.11')) {
      out.push('1.21.5+：物品组件方括号语法（如 enchantments={sharpness:5}、custom_model_data={floats:[1.0f],strings:["blade"]}、item_model="minecraft:diamond_sword"）；文本点击事件改为 click_event:{action:"run_command",command:"…"}；gamerule 仍为 camelCase（直到 1.21.9）。1.21.6+ 起有 /dialog、/waypoint、/version，1.21.9+ 有 /fetchprofile。');
      out.push('1.21.5+ 起，NBT/SNBT 中的文本组件改为结构化写法，不能再把 JSON 字符串当组件（引号里的 {"text":…} 只会显示成普通文字）：custom_name={text:"破晓",color:"gold"}、lore:[{text:"第一行"}]、告示牌 front_text:{messages:[{text:"…",click_event:{action:"run_command",command:"…"}}]}（必须 4 条）。1.20.5–1.21.4 才写 custom_name=\'{"text":…}\' 这种 JSON 字符串。');
      out.push('指令书（可点击运行指令的成书）示例：/give @p written_book[written_book_content={title:"指令书",author:"Steve",pages:[{text:"点击下方按钮：",extra:[{text:"[领取礼包]",color:"green",underlined:1b,click_event:{action:"run_command",command:"give @s diamond 8"}}]}]}] 1；1.20.5–1.21.4 时 pages 内写 JSON 字符串并用 clickEvent:{action:"run_command",value:"…"}。点击者需有 OP 权限。');
    } else {
      out.push('1.21.11 及以后：gamerule 名称改为 snake_case（如 keep_inventory、do_daylight_cycle、mob_griefing），旧 camelCase 名称不可用；物品使用数据组件方括号语法，例如 /give @s diamond_sword[enchantments={sharpness:5},custom_name={text:"破晓"},unbreakable={}] 1。');
      out.push('1.21.5+ 起，NBT/SNBT 里的文本组件必须写结构化 SNBT（如 custom_name={text:"破晓",color:"gold"}、lore:[{text:"…"}]、pages:[{text:"…",click_event:{action:"run_command",command:"…"}}]），把 JSON 字符串放在引号里只会显示为普通文字。');
      out.push('指令书（可点击运行指令的成书）示例：/give @p written_book[written_book_content={title:"指令书",author:"Steve",pages:[{text:"点击下方按钮：",extra:[{text:"[领取礼包]",color:"green",underlined:1b,click_event:{action:"run_command",command:"give @s diamond 8"}}]}]}] 1；点击者需有 OP 权限，单人世界需开启作弊。');
      out.push('1.21.11+ 有 /stopwatch；26.1+ 有 /swing，/time 支持 of <clock> set/add/query/pause/resume/rate；26.3+ 有 /compute、/posteffect，/setblock 与 /fill 支持 strict 模式，/item 支持 fill|override。');
      if (V.atLeast(pid, '26.3')) {
        out.push('26.3+ 告示牌物品使用专用组件：sign_text_front={messages:[…4 个结构化文本组件，如 {text:"…"}…]}（背面 sign_text_back），涂蜡用 waxed:{}；block_entity_data 只保留 {id:"minecraft:sign",allow_op_features:1b}（悬挂式告示牌 id 写 minecraft:hanging_sign）。放置时 front_text / is_waxed 会被专用组件覆盖，不要再通过 block_entity_data 设置文字或涂蜡。点击事件写在消息组件的 click_event:{action:"run_command",command:"…"} 里，且必须带 allow_op_features:1b 才会执行；/setblock 的方块实体 NBT 也需加 allow_op_features:1b。');
      } else {
        out.push('告示牌数据组件 block_entity_data={id:"minecraft:sign",front_text:{messages:[…4 个结构化文本组件…]}}（悬挂式告示牌 id 写 minecraft:hanging_sign），点击事件写在消息组件的 click_event:{action:"run_command",command:"…"} 里。');
      }
    }
    out.push('选择器（@p/@a/@r/@s/@e）与坐标（~ 相对、^ 局部、绝对数字）规则在各版本一致。');
    return out;
  }
  function buildSystemPrompt(release) {
    const p = V.resolve(release); const cmdDefs = commandsFor(p.id);
    const cmdList = cmdDefs.map(d => '/' + (d.id === 'tell' ? 'tell' : d.id)).join('、');
    return [
      '你是一名 Minecraft Java Edition 指令专家。你必须只输出对指定版本真实可用的指令。',
      '【目标版本】' + release + '（版本分组：' + p.id + '，' + p.codename + '，' + p.year + '）。',
      '【该版本可用的原版指令】' + cmdList + '。不要使用列表之外的指令。',
      '【该版本语法要点】\n- ' + versionHintsFor(p.id).join('\n- '),
      '【输出格式要求】',
      '1. 先用简体中文用 2–5 句话说明思路（可列点）。',
      '2. 然后给出完整指令：每条指令单独放在一个 ``` 代码块里，代码块内只写以 / 开头的命令本身，不要写注释、不要写行首空格、不要用 <占位符> 这种需要再替换的写法，直接给出具体数值。',
      '3. 指令必须与你判断的目标版本完全匹配：物品 ID、实体 ID、附魔 ID、属性 ID、gamerule 命名风格、NBT / 数据组件语法、引号与括号都要符合上面的版本要点。',
      '4. 若涉及多个指令（例如先创建计分板再使用），按执行顺序逐条给出。',
      '5. 如果某个需求在该版本无法用原版指令实现，直接说明原因并给出最接近的替代方案，不要编造指令、物品或参数。',
      '6. 如果用户没有指定版本，就使用目标版本；不要混用其他版本的语法。'
    ].concat((MC.I18n && MC.I18n.lang === 'en') ? [
      '【界面语言】当前界面语言为 English。请先用 English 撰写思路说明，再给出指令；指令本身、参数与代码块内容保持原样，不要翻译指令关键字、ID 或 NBT / 数据组件。'
    ] : []).join('\n');
  }
  async function sendChat(text, isRetry) {
    text = String(text || '').trim(); if (!text || App.ai.busy) return;
    if (!App.aiReady()) { openSettings(); return; }
    const latestP = V.resolve(App.ai.release);
    if (App.ai.lastPid !== App.ai.release) { App.ai.messages = []; App.ai.lastPid = App.ai.release; }
    if (!isRetry) App.ai.messages.push({ role: 'user', content: text });
    App.ai.busy = true;
    const inp = $('#ai-input'); if (inp) { inp.value = ''; inp.style.height = 'auto'; }
    const sendBtn = $('#ai-send'); if (sendBtn) sendBtn.disabled = true;
    renderChat();
    const cfg = App.config.ai;
    const url = aiBaseUrl(cfg.baseUrl) + '/chat/completions';
    const history = App.ai.messages.filter(m => !m.error).slice(-10).map(m => ({ role: m.role, content: m.content }));
    const ctrl = new AbortController(); const timer = setTimeout(() => ctrl.abort(), 90000);
    try {
      const headers = { 'Content-Type': 'application/json' };
      if (cfg.apiKey) headers['Authorization'] = 'Bearer ' + cfg.apiKey;
      const res = await fetch(url, { method: 'POST', signal: ctrl.signal, headers, body: JSON.stringify({ model: cfg.model, temperature: 0.2, stream: false, messages: [{ role: 'system', content: buildSystemPrompt(App.ai.release) }].concat(history) }) });
      const raw = await res.text();
      if (!res.ok) { let msg = raw.slice(0, 300); try { const j = JSON.parse(raw); if (j.error) msg = typeof j.error === 'string' ? j.error : (j.error.message || JSON.stringify(j.error)); } catch (e) { /* ignore */ } if (res.status === 401 || res.status === 403) msg = 'API Key 无效、缺失或无权限（' + msg + '）；请填写该服务要求的密钥，不需要密钥的本地接口可留空'; throw new Error('接口返回 HTTP ' + res.status + '：' + msg); }
      let data; try { data = JSON.parse(raw); } catch (e) { throw new Error('接口返回的不是 JSON，请检查 Base URL 是否指向 OpenAI 兼容的 /v1 接口。'); }
      const choice = data.choices && data.choices[0];
      const reply = choice && ((choice.message && (typeof choice.message.content === 'string' ? choice.message.content : (Array.isArray(choice.message.content) ? choice.message.content.map(x => x.text || '').join('') : ''))) || choice.text) || '';
      if (!reply.trim()) throw new Error('模型没有返回内容，请更换模型或稍后再试。');
      App.ai.messages.push({ role: 'assistant', content: reply, release: App.ai.release });
    } catch (err) {
      let m = String(err && err.message || err);
      if (err && err.name === 'AbortError') m = '请求超时（90 秒）。请检查网络、Base URL 或更换更快的模型。';
      else if (err instanceof TypeError || /Failed to fetch|NetworkError|Load failed|Network request failed/i.test(m)) m = '网络请求失败：没有收到任何响应。请确认 Base URL 正确、AI 服务已启动、接口允许跨域（CORS）；手机或其他设备上 127.0.0.1 指该设备自身。用 server/local_hub.py 同源代理时 Base URL 填 /ai。';
      App.ai.messages.push({ role: 'assistant', content: '', error: m });
    } finally {
      clearTimeout(timer); App.ai.busy = false;
      if (sendBtn) sendBtn.disabled = false; const i2 = $('#ai-input'); if (i2) i2.disabled = false;
      renderChat();
    }
  }

  // ══════════════════════════════════════════════════════════════════════
  //  视图二：指令生成器（修改器）
  // ══════════════════════════════════════════════════════════════════════
  function go(pid, release, cmd) {
    const p = V.byId[pid]; if (!p) return;
    const rel = p.releases.indexOf(release) >= 0 ? release : p.releases[0];
    App.lastRelease[pid] = rel;
    const hash = '#/v/' + pid + '/' + encodeURIComponent(rel) + (cmd ? '/' + encodeURIComponent(cmd) : '');
    if (location.hash === hash) route(); else location.hash = hash;
  }
  App.go = go;

  function genShellHtml(p, rel) {
    const cats = [{ id: 'all', name: '全部指令', icon: 'grid', tone: 'emerald' }].concat(catsFor(p.id));
    return `<div class="gen-shell" id="gen-shell">
      <aside class="gen-side">
        <a class="back-link" href="#/">${icon('arrow', 15)}<span style="transform:rotate(180deg);display:inline-flex">${icon('arrow', 15)}</span> 返回版本总控台</a>
        <div class="side-ver tone-${toneOf(p)}">
          <div class="sv-top"><span class="sv-dot"></span><span>当前版本</span></div>
          <div class="sv-release">${esc(rel)}</div>
          <div class="sv-name">${esc(p.codename)} · ${esc(p.year)}</div>
          <div class="sv-group">${isBed(p.id) ? '版本策略：统一以最新基岩版为准' : '分组：' + esc(p.title)}</div>
          ${p.releases.length > 1 ? `<div class="sv-rels" role="group" aria-label="切换同组正式版">${p.releases.map(r => `<button type="button" class="rel-pill ${r === rel ? 'primary' : ''}" data-rel="${esc(r)}">${esc(r)}</button>`).join('')}</div>` : ''}
        </div>
        <nav class="cat-nav" id="cat-nav" aria-label="指令分类">
          ${cats.map(c => `<button type="button" class="cat-btn ${c.id === App.state.cat ? 'active' : ''}" data-cat="${c.id}"><span class="cat-ic tone-${c.tone}">${icon(c.icon, 16)}</span><span class="cat-name">${esc(c.name)}</span><span class="cat-count" data-cat-count="${c.id}">0</span></button>`).join('')}
        </nav>
        <div class="side-note">${icon('info', 14)}<span>${isBed(p.id) ? '基岩版指令不区分历史版本，以下全部指令与参数均已通过官方基岩版服务端 1.26.71.1 实测。' : '只列出 <b>' + esc(rel) + '</b> 真实存在的指令。切换版本后，指令列表与表单语法会自动换成该版本的规则。'} <a href="${isBed(p.id) ? '#/v/26.4' : '#/v/bedrock-latest'}">${isBed(p.id) ? '切换到 Java 版' : '切换到基岩版'}</a></span></div>
      </aside>
      <div class="mobile-cmdbar" id="mobile-cmdbar">
        <button type="button" class="btn ghost small" id="list-toggle">${icon('list', 15)} <span id="list-toggle-txt">选择指令</span></button>
        <span class="mcb-cur" id="mcb-cur">/give</span>
      </div>
      <section class="cmd-list-pane" id="cmd-list-pane" aria-label="指令列表">
        <div class="clp-head"><div class="search-box small"><span>${icon('search', 16)}</span><input id="cmd-search" type="search" placeholder="搜索指令：名称 / 英文 ID / 用途" autocomplete="off" value="${esc(App.state.q)}"></div><div class="clp-meta" id="clp-meta"></div></div>
        <div class="cmd-list" id="cmd-list" role="listbox" aria-label="可用指令"></div>
      </section>
      <section class="work-pane" id="work-pane">
        <div class="work-head" id="work-head"></div>
        <div id="form-fields" class="form-fields"></div>
        <div class="preview" id="preview">
          <div class="pv-main">
            <div class="pv-label"><span>${icon('terminal', 15)} 生成的指令</span><span class="pv-state" id="pv-state"></span><span class="pv-sync" id="pv-sync"></span></div>
            <div class="pv-code"><textarea id="cmd-out" class="pv-input mono" spellcheck="false" rows="2" aria-label="生成的指令（可直接修改并同步到表单）"></textarea></div>
            <div class="pv-meta"><span id="pv-chars">0 字符</span><span id="pv-hint"></span></div>
          </div>
          <div class="pv-actions"><button type="button" class="btn primary" id="btn-copy">${icon('copy', 16)}<span>复制指令</span></button><button type="button" class="btn ghost small pv-expand" id="pv-expand" aria-expanded="false">展开</button><button type="button" class="btn ghost small hidden" id="btn-validate">${icon('shield', 15)}<span>验证</span></button><div class="pv-valid" id="pv-valid"></div></div>
        </div>
      </section>
    </div>`;
  }

  function showModifier(pid, release, cmdId) {
    const p = V.byId[pid]; if (!p) return route();
    App.state.pid = pid; App.state.release = release;
    if (App.ai.lastPid !== release) { /* 不影响聊天记录，仅同步默认版本 */ }
    document.body.dataset.profile = pid;
    view().innerHTML = genShellHtml(p, release);
    const shell = $('#gen-shell');
    // 侧栏 / 版本切换
    shell.querySelectorAll('[data-rel]').forEach(b => b.addEventListener('click', () => { const c = App.state.cmd; go(pid, b.dataset.rel, c); }));
    $('#cat-nav').addEventListener('click', e => { const b = e.target.closest('[data-cat]'); if (!b) return; App.state.cat = b.dataset.cat; shell.querySelectorAll('.cat-btn').forEach(x => x.classList.toggle('active', x.dataset.cat === App.state.cat)); renderList(); });
    const search = $('#cmd-search'); let st = null;
    search.addEventListener('input', () => { App.state.q = search.value; clearTimeout(st); st = setTimeout(renderList, 70); });
    $('#cmd-list').addEventListener('click', e => { const b = e.target.closest('[data-cmd]'); if (!b) return; openCmd(b.dataset.cmd, true); });
    $('#list-toggle').addEventListener('click', () => { shell.classList.toggle('list-open'); const open = shell.classList.contains('list-open'); $('#list-toggle-txt').textContent = open ? '收起列表' : '选择指令'; if (open) { const c = $('#cmd-search'); if (c && window.innerWidth < 980) c.focus(); } });
    // 表单事件委托
    const form = $('#form-fields');
    form.addEventListener('click', onFormClick);
    form.addEventListener('input', onFormInput);
    form.addEventListener('change', onFormChange);
    // 预览按钮与双向编辑
    $('#btn-copy').addEventListener('click', onCopy);
    $('#btn-validate').addEventListener('click', onValidate);
    $('#cmd-out').addEventListener('input', onEditorInput);
    $('#pv-expand').addEventListener('click', () => { const pv = $('#preview'); const on = pv.classList.toggle('expanded'); const b = $('#pv-expand'); b.textContent = on ? '收起' : '展开'; b.setAttribute('aria-expanded', on ? 'true' : 'false'); });
    // 默认命令
    const list = commandsFor(pid);
    const cmap = cmdMapFor(pid);
    const want = cmdId && cmap[cmdId] && pseudoVisible(cmap[cmdId], pid) ? cmdId : null;
    let pick = want;
    if (!pick) { const keep = cmap[App.state.cmd]; if (keep && App.state.cmd !== 'give' && pid === App.state._lastPid && pseudoVisible(keep, pid)) pick = App.state.cmd; }
    if (!pick) pick = list.some(d => d.id === 'give') ? 'give' : (list[0] && list[0].id);
    App.state._lastPid = pid;
    App.state.cat = 'all'; App.state.q = ''; App.state.cmd = pick;
    renderList();
    openCmd(pick, false, true);
    try { window.scrollTo({ top: 0, left: 0, behavior: 'instant' }); } catch (e) { window.scrollTo(0, 0); }
  }

  function renderList() {
    const pid = App.state.pid, listEl = $('#cmd-list'); if (!listEl) return;
    const all = commandsFor(pid), q = App.state.q.trim().toLowerCase(), cat = App.state.cat;
    // 计数
    const counts = { all: all.length };
    all.forEach(d => { counts[d.cat] = (counts[d.cat] || 0) + 1; });
    $$('#cat-nav [data-cat-count]').forEach(el => { el.textContent = counts[el.dataset.catCount] || 0; });
    const filtered = all.filter(d => {
      if (cat !== 'all' && d.cat !== cat) return false;
      if (!q) return true;
      const c = catOf(d.cat); const hay = (d.id + ' /' + d.id + ' ' + d.name + ' ' + (d.usage || '') + ' ' + (d.desc || '') + ' ' + c.name).toLowerCase();
      return q.split(/\s+/).every(t => hay.indexOf(t) >= 0);
    });
    const meta = $('#clp-meta'); if (meta) meta.textContent = (cat === 'all' && !q) ? `${all.length} 条指令与工具 · 均适用于 ${App.state.release}` : `筛选出 ${filtered.length} / ${all.length} 条`;
    if (!filtered.length) { listEl.innerHTML = `<div class="cl-empty">${icon('search', 22)}<strong>没有匹配的指令</strong><span>换一个关键词，或把分类切回“全部指令”。当前版本可能不包含该指令。</span></div>`; return; }
    const cats = catsFor(pid);
    const groups = cat === 'all' ? cats : cats.filter(c => c.id === cat);
    let html = '';
    groups.forEach(c => {
      const items = filtered.filter(d => d.cat === c.id); if (!items.length) return;
      if (cat === 'all') html += `<div class="cl-group"><span class="cl-gname">${esc(c.name)}</span><span class="cl-gcount">${items.length}</span></div>`;
      items.forEach(d => {
        const isNew = !isBed(pid) && ((V.CMD_SINCE[d.id] === pid) || (d.since === pid) || (d.pseudo && d.since === pid));
        const active = d.id === App.state.cmd;
        html += `<button type="button" role="option" aria-selected="${active}" class="cmd-item ${active ? 'active' : ''}" data-cmd="${d.id}"><span class="cmd-ic tone-${c.tone}">${icon(d.icon || c.icon, 17)}</span><span class="cmd-txt"><span class="cmd-name">${esc(d.name)}${isNew ? '<i class="tag-new">新</i>' : ''}${d.pseudo ? '<i class="tag-tool">工具</i>' : ''}${d.tree ? '<i class="tag-wiz">向导</i>' : ''}</span><span class="cmd-id">/${esc(d.id)}</span></span></button>`;
      });
    });
    listEl.innerHTML = html;
    const act = listEl.querySelector('.cmd-item.active'); if (act && window.innerWidth >= 980) act.scrollIntoView({ block: 'nearest' });
  }

  function openCmd(cmdId, fromClick, silent) {
    const pid = App.state.pid, rel = App.state.release; const def = cmdMapFor(pid)[cmdId]; if (!def) return;
    document.querySelectorAll('#topnav a').forEach(a => a.classList.toggle('active', a.dataset.nav === (isBed(pid) ? 'bedrock' : 'gen')));
    const brandSub = document.querySelector('.brand-text small'); if (brandSub) brandSub.textContent = isBed(pid) ? 'Bedrock Edition 指令生成器' : 'Java Edition 指令生成器';
    const topVer = document.getElementById('top-version'); if (topVer) topVer.textContent = isBed(pid) ? '基岩 26.71' : '最新 26.4.1';
    if (!pseudoVisible(def, pid)) return;
    App.state.cmd = cmdId;
    if (fromClick) {
      $$('#cmd-list .cmd-item').forEach(b => { const on = b.dataset.cmd === cmdId; b.classList.toggle('active', on); b.setAttribute('aria-selected', on); });
      try { history.replaceState(null, '', '#/v/' + pid + '/' + encodeURIComponent(rel) + '/' + encodeURIComponent(cmdId)); } catch (e) { /* ignore */ }
      const shell = $('#gen-shell'); if (shell && window.innerWidth < 980) { shell.classList.remove('list-open'); const t = $('#list-toggle-txt'); if (t) t.textContent = '选择指令'; }
    }
    const c = catOf(def.cat);
    const since = sinceLabel(def);
    const isNew = !isBed(pid) && ((V.CMD_SINCE[def.id] === pid) || (def.since === pid));
    const head = $('#work-head');
    head.innerHTML = `<div class="wh-ic tone-${c.tone}">${icon(def.icon || c.icon, 24)}</div><div class="wh-txt"><div class="wh-title"><h2>${esc(def.name)}</h2><code class="wh-id">/${esc(def.id)}</code>${isNew ? '<span class="badge new">本版本新增</span>' : (since && since !== '1.0' ? `<span class="badge">自 ${esc(since)} 起</span>` : '')}${def.pseudo ? '<span class="badge">工具型表单</span>' : ''}${def.tree ? '<span class="badge">命令树向导</span>' : ''}</div><p class="wh-desc">${esc(def.desc || '')}</p>${def.usage ? `<div class="wh-usage"><span>语法</span><code>${esc(def.usage)}</code></div>` : ''}</div>`;
    const mcb = $('#mcb-cur'); if (mcb) mcb.textContent = '/' + def.id;
    const form = $('#form-fields');
    form.innerHTML = '';
    let html = '';
    try { html = def.render ? (def.render(pid) || '') : `<div class="notice notice-warn">该指令尚未提供表单。</div>`; } catch (e) { console.error('render error', cmdId, e); html = `<div class="notice notice-warn">表单渲染出错：${esc(e.message || e)}</div>`; }
    form.innerHTML = html;
    MC.bindPickers(form);
    if (MC.FormatBar && MC.FormatBar.bind) MC.FormatBar.bind(form);
    try { if (def.afterRender) def.afterRender(form); } catch (e) { console.error('afterRender error', cmdId, e); }
    // 需要重新绑定的表单（部分表单在 afterRender 内自行渲染）
    if (def.id === 'sign' || def.id === 'book' || def.id === 'execute' || def.id === 'give') { try { if (def.afterRender) { /* already called */ } } catch (e) { /* ignore */ } }
    $('#pv-valid').textContent = ''; $('#pv-valid').className = 'pv-valid';
    App.editorDirty = false;
    setEditorNotice('', '');
    updateValidateBtn();
    enforceNumbers(form);
    rebuild();
    if (!silent) { const ws = $('#preview'); if (ws && window.innerWidth < 980) { /* 保持位置 */ } }
  }

  // ── 表单事件 ────────────────────────────────────────────────────────────
  let rafId = 0;
  function scheduleRebuild() { if (rafId) return; rafId = requestAnimationFrame(() => { rafId = 0; rebuild(); }); }
  function onFormClick(e) {
    const seg = e.target.closest('.seg-btn');
    if (seg) {
      const wrap = seg.closest('[data-seg]'); if (!wrap) return;
      wrap.querySelectorAll('.seg-btn').forEach(b => b.classList.toggle('active', b === seg));
      const input = wrap.querySelector('input[type="hidden"]'); if (input) { input.value = seg.dataset.v; input.dispatchEvent(new Event('input', { bubbles: true })); input.dispatchEvent(new Event('change', { bubbles: true })); }
      return;
    }
    const chip = e.target.closest('.chip[data-quick-fill]');
    if (chip) {
      const name = chip.dataset.quickFill; const target = name ? document.querySelector('#form-fields [name="' + name + '"]') : null;
      if (target) { target.value = chip.dataset.fill; target.dispatchEvent(new Event('input', { bubbles: true })); target.dispatchEvent(new Event('change', { bubbles: true })); target.focus({ preventScroll: true }); }
      else { copyText(chip.dataset.fill).then(ok => toast(ok ? '已复制：' + chip.dataset.fill : '无法填入，请手动复制')); }
      return;
    }
    const qc = e.target.closest('[data-quick-coords]');
    if (qc) {
      const names = qc.dataset.quickCoords.split(':'); const groups = qc.dataset.fill.split('|');
      names.forEach((nm, i) => { const vals = String(groups[i] || '').trim().split(/\s+/); ['x', 'y', 'z'].forEach((ax, j) => { const inp = document.querySelector('#form-fields [name="' + nm + '.' + ax + '"]'); if (inp && vals[j] !== undefined) { inp.value = vals[j]; inp.dispatchEvent(new Event('input', { bubbles: true })); } }); });
      scheduleRebuild();
      return;
    }
    if (e.target.closest('[data-del-row]')) { const row = e.target.closest('.dyn-row'); if (row) { row.remove(); scheduleRebuild(); } return; }
  }
  // ── 数值输入限制 ────────────────────────────────────────────────────────
  // 所有 type=number 控件在输入 / 失焦时按 min / max 截断，整数型（step=1）取整；
  // 防止浏览器 min/max 只做校验、用户粘贴越界值后仍被写进指令。
  function clampNumberInput(el) {
    if (!el || el.tagName !== 'INPUT' || el.type !== 'number') return false;
    const raw = el.value;
    if (raw === '' || raw === '-' || raw === '.' || raw === '-.') return false;
    let n = Number(raw);
    if (!Number.isFinite(n)) return false;
    const min = el.min !== '' ? Number(el.min) : -Infinity;
    const max = el.max !== '' ? Number(el.max) : Infinity;
    const integer = el.dataset.int === '1' || el.step === '1';
    if (integer) n = Math.trunc(n);
    if (n < min) n = min;
    if (n > max) n = max;
    const out = String(n);
    if (out !== raw) { el.value = out; return true; }
    return false;
  }
  function enforceNumbers(scope) {
    const rootEl = scope || $('#form-fields');
    if (!rootEl) return;
    rootEl.querySelectorAll('input[type="number"]').forEach(clampNumberInput);
  }

  function onFormInput(e) {
    // 先做数值截断（越界值写回后仍触发 rebuild）
    const t = e && e.target;
    if (t && t.tagName === 'INPUT' && t.type === 'number') clampNumberInput(t);
    // 双向回写期间的程序性输入不清除编辑态
    if (App.editorDirty && !App._applyingEditor) { App.editorDirty = false; setEditorNotice('', ''); const pv = $('#preview'); if (pv) pv.classList.remove('edited'); }
    // 忽略向导内部自行触发的重建（它自己会调用 rebuild），但重复调用也无害
    scheduleRebuild();
  }
  function onFormChange(e) { onFormInput(e); }
  // 表单重绘后（openCmd / afterRender）统一再截断一次，避免模板默认值越界或回写非法值
  function numberGuard() {
    setTimeout(() => enforceNumbers(), 0);
  }
  App.numberGuard = numberGuard;
  App.rebuild = rebuild;

  // ── 指令栏双向编辑 ──────────────────────────────────────────────────────
  let editorTimer = 0;
  function setEditorNotice(msg, tone) {
    const el = $('#pv-sync'); if (!el) return;
    el.textContent = msg || '';
    el.className = 'pv-sync' + (tone ? ' ' + tone : '');
  }
  function onEditorInput() {
    const code = $('#cmd-out'); if (!code) return;
    App.editorDirty = true;
    const pv = $('#preview'); if (pv) pv.classList.add('edited');
    $('#pv-chars').textContent = code.value.length + ' 字符';
    setEditorNotice('正在同步到表单…', '');
    clearTimeout(editorTimer);
    editorTimer = setTimeout(applyEditor, 280);
  }
  function applyEditor() {
    const code = $('#cmd-out'); if (!code || !App.editorDirty) return;
    const text = code.value.replace(/\s+$/, '');
    App._applyingEditor = true;
    let res;
    if (isBed(App.state.pid)) { App._applyingEditor = false; App.editorDirty = false; setEditorNotice(MC.I18n && MC.I18n.lang === 'en' ? 'Bedrock commands are edited via the form above' : '基岩版请通过上方表单项调整参数（暂不支持指令反向同步）', 'warn'); if (code) code.value = App.lastCmd; return; }
    try { res = MC.Reverse.apply(text, { pid: App.state.pid, cmdId: App.state.cmd, prevCmd: App.lastCmd }); }
    catch (e) { res = { ok: false, reason: '解析失败：' + (e.message || e) }; }
    App._applyingEditor = false;
    if (res.ok) {
      App.editorDirty = false;
      const pv = $('#preview'); if (pv) pv.classList.remove('edited');
      if (code.value !== App.lastCmd) code.value = App.lastCmd;
      $('#pv-chars').textContent = code.value.length + ' 字符';
      setEditorNotice('已同步到表单', 'ok');
    } else {
      App.editorDirty = true;
      setEditorNotice('修改可能无法执行：' + (res.reason || '未找到对应表单项'), 'warn');
    }
  }

  function rebuild() {
    const pid = App.state.pid; const def = cmdMapFor(pid)[App.state.cmd]; if (!def) return;
    let out = '', incomplete = false;
    try { out = def.build ? (def.build(pid) || '') : ''; } catch (e) { console.error('build error', def.id, e); out = ''; }
    if (def.wizard) { try { incomplete = !MC.Wiz.isComplete(); } catch (e) { incomplete = true; } if (incomplete && out && out.indexOf(' ') < 0) incomplete = true; }
    App.lastCmd = out; App.lastComplete = !incomplete && !!out;
    const code = $('#cmd-out'); if (!code) return;
    if (!App.editorDirty) code.value = out || '（填写上方表单后自动生成）';
    const pv = $('#preview'); pv.classList.toggle('incomplete', incomplete);
    const st = $('#pv-state'); st.textContent = incomplete ? '待完成' : (out ? '就绪' : '空'); st.className = 'pv-state ' + (incomplete ? 'wait' : (out ? 'ok' : ''));
    $('#pv-chars').textContent = (App.editorDirty ? code.value : out) ? (App.editorDirty ? code.value : out).length + ' 字符' : '0 字符';
    const hint = $('#pv-hint');
    if (incomplete) hint.textContent = '向导尚未选完：继续在上方选择子指令或填写参数';
    else if (isBed(pid)) hint.textContent = '可直接粘贴到基岩版聊天栏或命令方块；在服务端控制台使用时去掉开头 /';
    else if (def.pseudo) hint.textContent = '这是可直接粘贴到聊天栏或指令方块的片段';
    else hint.textContent = '可直接修改下方指令并同步到上方表单；已按 ' + App.state.release + ' 的语法生成';
    const btn = $('#btn-copy'); btn.disabled = (!out && !App.editorDirty) || incomplete;
    $('#pv-valid').textContent = ''; $('#pv-valid').className = 'pv-valid';
  }
  async function onCopy() {
    const cmd = App.editorDirty ? String($('#cmd-out').value || '').trim() : App.lastCmd;
    if (!cmd || App.lastComplete === false) return;
    const ok = await copyText(cmd);
    const btn = $('#btn-copy');
    if (ok) { btn.classList.add('copied'); const sp = btn.querySelector('span'); sp.textContent = '已复制 ✓'; setTimeout(() => { btn.classList.remove('copied'); sp.textContent = '复制指令'; }, 1500); toast('已复制到剪贴板'); }
    else { toast('自动复制失败，请长按 / 选中下方指令手动复制'); const code = $('#cmd-out'); try { code.focus(); code.select(); } catch (e) { /* ignore */ } }
  }
  function updateValidateBtn() {
    const v = App.config.validate || {}; const btn = $('#btn-validate'); if (!btn) return;
    btn.classList.toggle('hidden', !(v.enabled && v.url));
  }
  async function onValidate() {
    const v = App.config.validate || {}; if (!v.enabled || !v.url) return;
    const out = $('#pv-valid'); const pid = App.state.pid;
    if (pid !== '26.4' && pid !== '26.4.1') { out.textContent = '验证服务基于 26.4.1 官方服务端，仅支持 26.4.1 版本'; out.className = 'pv-valid warn'; return; }
    // B5：验证的必须是输入框里显示的指令，与「复制」保持一致
    const cmd = App.editorDirty ? String($('#cmd-out').value || '').trim() : App.lastCmd;
    if (!App.lastComplete && !App.editorDirty) { out.textContent = '指令尚未完成，无法验证'; out.className = 'pv-valid warn'; return; }
    if (!cmd) { out.textContent = '指令为空，无法验证'; out.className = 'pv-valid warn'; return; }
    if (cmd.charAt(0) !== '/') { out.textContent = '这是可粘贴的片段（如选择器），不是完整指令，无需服务端验证'; out.className = 'pv-valid warn'; return; }
    if (App.state.cmd === 'publish' || App.state.cmd === 'unpublish') { out.textContent = '该指令仅在单人游戏的内置服务端中有效，专用服务端验证器无法验证（语法来自官方命令树）'; out.className = 'pv-valid warn'; return; }
    out.textContent = '正在发送到服务端验证…'; out.className = 'pv-valid';
    try {
      const res = await fetch(v.url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ version: App.state.release, command: cmd }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || ('HTTP ' + res.status));
      if (data.undetermined) { out.textContent = '? 无法判定：' + (data.message || '未在等待窗口内收到服务端输出'); out.className = 'pv-valid warn'; return; }
      out.textContent = (data.ok ? '✓ 语法通过：' : '✗ 语法被拒绝：') + (data.message || '');
      out.className = 'pv-valid ' + (data.ok ? 'ok' : 'bad');
    } catch (e) { out.textContent = '无法连接验证服务：' + (e.message || e); out.className = 'pv-valid warn'; }
  }

  // ══════════════════════════════════════════════════════════════════════
  //  设置对话框
  // ══════════════════════════════════════════════════════════════════════
  let setOv = null;
  function buildSettings() {
    setOv = document.createElement('div'); setOv.className = 'modal-overlay hidden'; setOv.id = 'settings-overlay';
    setOv.innerHTML = `<div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="set-title">
      <div class="modal-head"><div><h3 id="set-title">${icon('settings', 18)} API 设置</h3><p>可选功能 · 配置保存在本机浏览器（localStorage）；也可以在站点根目录的 <code>config.json</code> 中写默认值。</p></div><button type="button" class="icon-btn" data-set-close aria-label="关闭">${icon('close', 18)}</button></div>
      <div class="modal-body">
        <section class="set-sec"><div class="set-sec-title">${icon('chat', 16)} AI 指令助手（OpenAI 兼容接口）</div>
          <label class="switch-row set-switch"><span class="field-label"><span>启用 AI 对话</span><em>关闭后总控台底部的对话框将保持锁定</em></span><span class="switch"><input type="checkbox" id="set-ai-enabled"><span class="switch-track"></span></span></label>
          <div class="field-grid cols-2">
            <div class="field wide"><div class="field-label"><span>Base URL</span><em>兼容 /chat/completions · 本地网关填 /ai</em></div><input class="inp mono" id="set-ai-base" placeholder="https://api.openai.com/v1 或 /ai" autocomplete="off" spellcheck="false"></div>
            <div class="field"><div class="field-label"><span>模型名称</span></div><input class="inp mono" id="set-ai-model" list="model-hints" placeholder="gpt-4o-mini" autocomplete="off" spellcheck="false"></div>
          </div>
          <div class="model-chips" id="model-chips">${MODEL_HINTS.map(m => `<button type="button" class="chip" data-model="${m}">${m}</button>`).join('')}</div>
          <div class="field"><div class="field-label"><span>API Key</span><em>只保存在本机</em></div><div class="key-wrap"><input class="inp mono" id="set-ai-key" type="password" placeholder="sk-…" autocomplete="off" spellcheck="false"><button type="button" class="btn ghost small" id="set-key-eye">显示</button></div></div>
          <div class="set-test"><button type="button" class="btn ghost small" id="set-test-btn">${icon('zap', 14)} 测试连接</button><span id="set-test-msg" class="set-test-msg"></span></div>
          <div class="set-hint">${icon('info', 14)} 常见服务示例：OpenAI <code>https://api.openai.com/v1</code> · DeepSeek <code>https://api.deepseek.com/v1</code> · 通义千问 <code>https://dashscope.aliyuncs.com/compatible-mode/v1</code>。接口需允许浏览器跨域访问。</div>
          <details class="set-fold"><summary>${icon('help', 14)} 本地 AI 连不上？（CORS / App 内嵌页 / 127.0.0.1）</summary>
            <div class="set-fold-body">
              <p><b>先看现象：</b>“测试连接”报 Failed to fetch，开发者工具里请求状态为 <code>0</code>、耗时只有十几毫秒、没有响应体 —— 说明请求在网络层就被拦下了，<b>不是密钥或参数问题</b>（密钥错会返回 401，路径错会返回 404）。</p>
              <p><b>三类常见原因：</b>① 本地接口没返回跨域头 <code>Access-Control-Allow-Origin</code>（带 <code>Authorization</code> 头还会先发 OPTIONS 预检，预检失败同样显示状态 0）；② 页面是 <code>https://</code> 或在 App 内嵌 WebView 里打开，向 <code>http://127.0.0.1</code> 的请求被当作混合内容拦截；③ <code>127.0.0.1</code> 永远指“打开页面的这台设备”自己 —— 手机上打开页面时它指手机，不是运行 AI 服务的电脑。</p>
              <p><b>推荐解法（同源网关，零跨域）：</b>在运行 AI 服务的电脑上执行 <code>python3 server/local_hub.py --upstream http://127.0.0.1:7863/v1</code>，用电脑或手机浏览器打开它打印的 <code>http://电脑IP:8790/</code>，再把这里 Base URL 改为 <code>/ai</code>。同源代理会补齐跨域头、处理预检并把上游错误原样带回；API Key 不需要时留空，服务要求密钥时填该服务自己的 Key。</p>
              <p><b>用 cpolar / ngrok 等隧道转发后仍连不上？</b>隧道只让服务“网络上可达”，不会补跨域头：隧道日志里若出现 <code>OPTIONS … 405</code>、<code>GET … 401</code>，就是本地服务不支持 CORS 预检（401 是未带密钥的探测被拒）。把隧道目标从 7863 改成网关的 <b>8790</b> 端口（先启动 <code>local_hub.py</code>），再打开隧道地址（或把 Base URL 设为 <code>https://隧道域名/ai</code>）即可，站点与接口同源。</p>
            </div>
          </details>
        </section>
        <section class="set-sec"><div class="set-sec-title">${icon('shield', 16)} 服务端语法验证（可选）</div>
          <label class="switch-row set-switch"><span class="field-label"><span>在生成器中显示“验证”按钮</span><em>把生成的指令发送到本地验证服务</em></span><span class="switch"><input type="checkbox" id="set-val-enabled"><span class="switch-track"></span></span></label>
          <div class="field"><div class="field-label"><span>验证服务地址</span></div><input class="inp mono" id="set-val-url" placeholder="http://127.0.0.1:8765/validate" autocomplete="off" spellcheck="false"></div>
          <div class="set-hint">${icon('info', 14)} 配套脚本位于 <code>server/validator.py</code>：它驱动一个真实的 26.4.1 原版服务端，把指令送入控制台并按日志判断语法是否被接受。只支持 26.4.1；启动方式见 <code>server/README.md</code>。</div>
        </section>
      </div>
      <div class="modal-foot"><button type="button" class="btn ghost" id="set-reset">${icon('refresh', 15)} 恢复默认</button><span class="spacer"></span><button type="button" class="btn ghost" data-set-close>取消</button><button type="button" class="btn primary" id="set-save">${icon('save', 15)} 保存设置</button></div>
    </div>
    <datalist id="model-hints">${MODEL_HINTS.map(m => `<option value="${m}"></option>`).join('')}</datalist>`;
    document.body.appendChild(setOv);
    setOv.addEventListener('mousedown', e => { if (e.target === setOv) closeSettings(); });
    setOv.querySelectorAll('[data-set-close]').forEach(b => b.addEventListener('click', closeSettings));
    $('#set-key-eye').addEventListener('click', () => { const k = $('#set-ai-key'); k.type = k.type === 'password' ? 'text' : 'password'; $('#set-key-eye').textContent = k.type === 'password' ? '显示' : '隐藏'; });
    $('#model-chips').addEventListener('click', e => { const c = e.target.closest('[data-model]'); if (c) $('#set-ai-model').value = c.dataset.model; });
    $('#set-reset').addEventListener('click', () => { fillSettings(DEFAULTS); $('#set-test-msg').textContent = '已填回默认值，点击“保存设置”生效'; });
    $('#set-save').addEventListener('click', () => { saveSettings(); });
    $('#set-test-btn').addEventListener('click', testConnection);
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && setOv && !setOv.classList.contains('hidden')) closeSettings(); });
    setOv.addEventListener('click', e => { if (e.target.closest('[data-open-settings]')) { e.stopPropagation(); openSettings(); } });
  }
  // 聊天区“打开 API 设置”按钮（事件委托在 chat-mount 上不包含它，这里全局兜底）
  document.addEventListener('click', e => { if (e.target.closest('[data-open-settings]')) openSettings(); });
  function fillSettings(cfg) {
    $('#set-ai-enabled').checked = !!cfg.ai.enabled; $('#set-ai-base').value = cfg.ai.baseUrl || ''; $('#set-ai-key').value = cfg.ai.apiKey || ''; $('#set-ai-model').value = cfg.ai.model || '';
    $('#set-val-enabled').checked = !!cfg.validate.enabled; $('#set-val-url').value = cfg.validate.url || '';
  }
  function openSettings() {
    if (!setOv) buildSettings();
    fillSettings(App.config); $('#set-test-msg').textContent = ''; $('#set-test-msg').className = 'set-test-msg';
    setOv.classList.remove('hidden'); document.body.classList.add('modal-open');
    requestAnimationFrame(() => { setOv.classList.add('show'); const f = $('#set-ai-base'); if (f) f.focus({ preventScroll: true }); });
  }
  function closeSettings() { if (!setOv) return; setOv.classList.remove('show'); document.body.classList.remove('modal-open'); setTimeout(() => setOv.classList.add('hidden'), 150); }
  function saveSettings() {
    App.config.ai = { enabled: $('#set-ai-enabled').checked, baseUrl: $('#set-ai-base').value.trim(), apiKey: $('#set-ai-key').value.trim(), model: $('#set-ai-model').value.trim() };
    App.config.validate = { enabled: $('#set-val-enabled').checked, url: $('#set-val-url').value.trim() };
    saveLocal(); closeSettings(); toast('设置已保存到本机浏览器');
    if ($('#chat-mount')) mountChat();
    updateValidateBtn();
    if ($('#chat-mount')) { const t = $('#chat-body'); if (t) t.scrollTop = t.scrollHeight; }
  }
  function aiNetworkError(e) { return e instanceof TypeError || /Failed to fetch|NetworkError|Load failed|Network request failed/i.test(String(e && e.message || e)); }
  async function probeReachable(url) {
    // no-cors 探测：能拿到 opaque 响应说明“服务可达”，失败才是“没到达”
    const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 4500);
    try { await fetch(url, { mode: 'no-cors', cache: 'no-store', signal: ctrl.signal }); return true; }
    catch (e) { return false; }
    finally { clearTimeout(t); }
  }
  async function diagnoseAiFailure(base) {
    let abs; try { abs = new URL(base + '/models', location.href); } catch (e) { return 'Base URL 格式无效：' + base; }
    if (!/^https?:$/.test(abs.protocol)) return '当前 Base URL 解析为 ' + abs.protocol + ' 地址；相对路径 /ai 需要页面通过 http(s) 打开（用 server/local_hub.py 托管后再访问）';
    const notes = [];
    const localHost = LOCAL_HOSTS.indexOf(abs.hostname) >= 0;
    const pageLocal = location.protocol === 'file:' || LOCAL_HOSTS.indexOf(location.hostname) >= 0;
    if (location.protocol === 'https:' && abs.protocol === 'http:') notes.push('页面是 HTTPS，向 HTTP 地址发请求可能被当作混合内容拦截（App 内嵌 WebView 同理）');
    if (localHost && !pageLocal) notes.push('页面当前运行在 ' + location.hostname + ' 上，127.0.0.1 指向打开页面的这台设备自身，不是运行 AI 服务的电脑');
    const reachable = await probeReachable(abs.href);
    if (reachable) {
      return '服务可达，但浏览器因跨域（CORS）禁止读取响应（公网隧道只解决连通，不补跨域头）：本地接口需返回 Access-Control-Allow-Origin 并允许 Authorization 头。'
        + (notes.length ? '另：' + notes.join('；') + '。' : '')
        + '解决：用 server/local_hub.py 同源代理，Base URL 填 /ai。';
    }
    return '请求未到达服务'
      + (notes.length ? '（' + notes.join('；') + '）' : '')
      + '：请确认 AI 服务已启动、地址和端口正确；手机/其他设备上 127.0.0.1 指该设备自身；App 内嵌页或 HTTPS 页可能拦截对本机 HTTP 的请求。可改用 server/local_hub.py 打印的 http 站点地址打开。';
  }
  async function testConnection() {
    const msg = $('#set-test-msg'); const raw = $('#set-ai-base').value.trim();
    if (!raw) { msg.textContent = '请先填写 Base URL'; msg.className = 'set-test-msg bad'; return; }
    if (!/^(https?:)?\/\//i.test(raw) && raw.charAt(0) !== '/') { msg.textContent = 'Base URL 需以 http(s):// 开头，或填同源网关路径 /ai'; msg.className = 'set-test-msg bad'; return; }
    const key = $('#set-ai-key').value.trim();
    const base = aiBaseUrl(raw);
    const mkHeaders = () => { const h = { 'Accept': 'application/json' }; if (key) h['Authorization'] = 'Bearer ' + key; return h; };
    msg.textContent = '正在请求 ' + base + '/models …'; msg.className = 'set-test-msg';
    try {
      let used = base;
      let res = await fetch(used + '/models', { headers: mkHeaders(), cache: 'no-store' });
      if (res.status === 404 && !/\/v1$/i.test(base)) {
        // 有些本地服务要求 /v1 前缀：自动再试一次，成功后直接帮用户把 Base URL 补全
        const alt = base + '/v1';
        try { const r2 = await fetch(alt + '/models', { headers: mkHeaders(), cache: 'no-store' }); if (r2.ok) { used = alt; res = r2; $('#set-ai-base').value = alt; } } catch (e) { /* 保留原始 404 */ }
      }
      if (!res.ok) {
        let detail = ''; try { const j = await res.json(); const er = j && j.error; detail = typeof er === 'string' ? er : (er && er.message) || ''; } catch (e) { /* ignore */ }
        detail = String(detail || '').replace(/\s+/g, ' ').slice(0, 120);
        if (res.status === 401 || res.status === 403) throw new Error('HTTP ' + res.status + '：API Key 无效、缺失或无权限' + (detail ? '（' + detail + '）' : '') + '；请填写该服务要求的密钥（不需要密钥的本地接口可留空再试）');
        if (res.status === 404) throw new Error('HTTP 404：接口路径不存在，请确认 Base URL 是否需要 /v1 前缀（例如 http://127.0.0.1:7863/v1）' + (detail ? '；' + detail : ''));
        throw new Error('HTTP ' + res.status + (detail ? '：' + detail : ''));
      }
      let data; try { data = await res.json(); } catch (e) { throw new SyntaxError('/models 返回的不是 JSON，可能 Base URL 指向了网页而不是 API'); }
      const n = data && data.data ? data.data.length : 0;
      msg.textContent = (used !== base ? '连接成功（该服务需要 /v1 前缀，已自动把 Base URL 补全为 ' + used + '，记得保存）' : '连接成功') + (n ? '，接口可用模型 ' + n + ' 个' : '');
      msg.className = 'set-test-msg ok';
    } catch (e) {
      if (e instanceof SyntaxError) { msg.textContent = '连接失败：' + e.message; msg.className = 'set-test-msg bad'; }
      else if (aiNetworkError(e)) { msg.textContent = '连接失败：' + (await diagnoseAiFailure(base)); msg.className = 'set-test-msg bad'; }
      else { msg.textContent = '连接失败：' + (e.message || e) + '（仍可直接保存后尝试对话）'; msg.className = 'set-test-msg bad'; }
    }
  }

  // ══════════════════════════════════════════════════════════════════════
  //  路由与启动
  // ══════════════════════════════════════════════════════════════════════
  function showLanding() {
    document.body.dataset.profile = '';
    const brandSub2 = document.querySelector('.brand-text small'); if (brandSub2) brandSub2.textContent = 'Java Edition 指令生成器';
    const topVer = document.getElementById('top-version'); if (topVer) topVer.textContent = '最新 26.4.1';
    view().innerHTML = landingHtml();
    bindLanding();
    const nav = $$('#topnav a'); nav.forEach(a => a.classList.toggle('active', a.dataset.nav === 'home'));
    if (App.pendingScroll) { const t = document.getElementById(App.pendingScroll); App.pendingScroll = null; if (t) setTimeout(() => t.scrollIntoView({ behavior: 'smooth', block: 'start' }), 40); }
    updateNavGen();
  }
  function updateNavGen() { const g = $('#topnav a[data-nav="gen"]'); if (g) g.setAttribute('href', '#/v/' + (App.state.pid === 'legacy-1.0' || isBed(App.state.pid) ? LATEST_PROFILE.id : App.state.pid)); }
  function route() {
    const raw = (location.hash || '').replace(/^#\/?/, '');
    if (!raw) { showLanding(); return; }
    const parts = raw.split('/').filter(Boolean).map(decodeURIComponent);
    if (parts[0] === 'v' && parts[1]) {
      const p = V.byId[parts[1]] || (V.releaseToProfile[parts[1]] ? V.byId[V.releaseToProfile[parts[1]]] : null);
      if (!p) { showLanding(); return; }
      const rel = parts[2] && p.releases.indexOf(parts[2]) >= 0 ? parts[2] : (App.lastRelease[p.id] || p.releases[0]);
      showModifier(p.id, rel, parts[3] || null);
      $$('#topnav a').forEach(a => a.classList.toggle('active', a.dataset.nav === (isBed(p.id) ? 'bedrock' : 'gen')));
      return;
    }
    showLanding();
  }
  App.route = route;

  async function boot() {
    // 顶栏导航
    const g = $('#topnav a[data-nav="gen"]'); const lastPid = App.state.pid;
    g.setAttribute('href', '#/v/' + lastPid + '/' + LATEST_RELEASE + '/give');
    $('#topnav a[data-nav="ai"]').addEventListener('click', e => { e.preventDefault(); App.pendingScroll = 'ai'; if ((location.hash || '#/').replace(/^#\/?/, '').split('/')[0] !== 'v') { if (!location.hash || location.hash === '#/') { if (document.getElementById('ai')) { const t = document.getElementById('ai'); t.scrollIntoView({ behavior: 'smooth' }); App.pendingScroll = null; } else route(); } else { location.hash = '#/'; } } else { location.hash = '#/'; } });
    $('#btn-open-settings').addEventListener('click', openSettings);
    window.addEventListener('hashchange', () => { if (location.hash === '#ai' || !location.hash) { App.pendingScroll = location.hash === '#ai' ? 'ai' : null; } route(); });
    // 若直接带着命令片段进入，AI 版本选择器同步
    App.ai.release = LATEST_RELEASE;
    await loadConfig();
    MC.installTreeCommands();
    if (!location.hash || location.hash === '#/' || !/^#\/v\//.test(location.hash)) {
      if (location.hash === '#/v/26.4' || !location.hash) { /* 初始停留在总控台 */ }
      route();
    } else route();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
