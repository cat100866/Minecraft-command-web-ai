/* 指令表单基础设施：字段组件、注册表、工具函数 */
(function () {
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const h = (strings, ...vals) => strings.reduce((a, s, i) => a + s + (i < vals.length ? vals[i] : ''), '');
  const snbt = s => "'" + String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, '\\n').replace(/\r/g, '\\r').replace(/\t/g, '\\t') + "'";
  const json = o => JSON.stringify(o);
  const jsonStr = s => snbt(JSON.stringify({ text: String(s) }));
  const stripSlash = s => String(s || '').trim().replace(/^\/+/, '');
  const num = (v, d = 0) => { const n = Number(v); return Number.isFinite(n) ? n : d; };
  const fnum = v => { const n = Number(v); return Number.isFinite(n) ? String(n) : '0'; };

  // ── 注册表 ──
  const MC = window.MC = window.MC || {};
  MC.categories = [
    { id: 'item',   name: '物品与背包', icon: 'sword',  tone: 'amber',  desc: '给予物品、物品模型、成书、清除与掉落物' },
    { id: 'entity', name: '生物与实体', icon: 'creeper',tone: 'green',  desc: '召唤生物、选择器、骑乘、旋转、击退伤害' },
    { id: 'world',  name: '世界与方块', icon: 'block',  tone: 'sky',    desc: '放置、填充、克隆、群系、时间天气、结构' },
    { id: 'player', name: '玩家状态',   icon: 'heart',  tone: 'rose',   desc: '效果、模式、经验、属性、附魔、血量与位置' },
    { id: 'data',   name: '数据与逻辑', icon: 'chip',   tone: 'violet', desc: 'NBT、战利品、execute、函数、随机、Boss 栏' },
    { id: 'text',   name: '文本与界面', icon: 'chat',   tone: 'pink',   desc: '标题、JSON 文本、对话、告示牌内嵌指令' },
    { id: 'server', name: '服务器管理', icon: 'shield', tone: 'slate',  desc: '权限、封禁、白名单、调试与传输' }
  ];
  MC.cmdOrder = [];
  MC.cmdMap = {};
  MC.defCmd = def => { if (MC.cmdMap[def.id]) { MC.cmdMap[def.id] = def; } else { MC.cmdOrder.push(def.id); MC.cmdMap[def.id] = def; } };

  // ── 表单读取 ──
  const root = () => document.getElementById('form-fields');
  function $el(name, scope) { scope = scope || root(); return scope ? scope.querySelector('[name="' + name + '"]') : null; }
  const val = (name, d = '') => { const e = $el(name); return e ? String(e.value).trim() : d; };
  const checked = (name) => { const e = $el(name); return !!(e && e.checked); };
  const coords = (name, d) => { const p = ['x','y','z'].map(a => val(name + '.' + a, '')); return p.every(x => x === '') ? (d === undefined ? '~ ~ ~' : d) : p.map(x => x === '' ? '~' : x).join(' '); };
  const vec2 = (name, d) => { const p = ['x','z'].map(a => val(name + '.' + a, '')); return p.every(x => x === '') ? (d || '~ ~') : p.map(x => x === '' ? '~' : x).join(' '); };

  // ── 表单组件 HTML ──
  const F = {
    esc, snbt, json, jsonStr, stripSlash,
    field(label, control, opts = {}) {
      return `<div class="field ${opts.wide ? 'wide' : ''} ${opts.className || ''}">` +
        `<div class="field-label"><span>${esc(label)}</span>${opts.badge ? `<span class="mini-badge">${esc(opts.badge)}</span>` : ''}${opts.optional ? '<em>可选</em>' : ''}</div>` +
        `${control}${opts.help ? `<div class="field-help">${opts.help}</div>` : ''}</div>`;
    },
    text(name, label, value = '', opts = {}) {
      const fmtBar = opts.format ? F.formatBar(name, opts) : '';
      const cls = `${opts.mono ? 'mono' : ''}${opts.format ? ' fmt-input' : ''}`.trim();
      const attrs = `name="${name}" value="${esc(value)}" placeholder="${esc(opts.placeholder || '')}" ${opts.list ? `list="${opts.list}"` : ''} ${cls ? `class="inp ${cls}"` : ''} ${opts.format ? 'data-fmt-input="1"' : ''} ${opts.autocomplete === false ? 'autocomplete="off"' : ''}`;
      return F.field(label, fmtBar + `<input type="text" ${attrs}>`, opts);
    },
    textarea(name, label, value = '', opts = {}) {
      const fmtBar = opts.format ? F.formatBar(name, opts) : '';
      const cls = `${opts.mono ? 'mono' : ''}${opts.format ? ' fmt-input' : ''}`.trim();
      return F.field(label, fmtBar + `<textarea class="inp ${cls}" name="${name}" rows="${opts.rows || 3}" placeholder="${esc(opts.placeholder || '')}" spellcheck="false"${opts.format ? ' data-fmt-input="1"' : ''}>${esc(value)}</textarea>`, opts);
    },
    // 原版颜色表：[Java 颜色 ID, 中文名, 预览色]
    COLORS: [
      ['black', '黑色', '#000000'], ['dark_blue', '深蓝色', '#0000aa'], ['dark_green', '深绿色', '#00aa00'], ['dark_aqua', '深青色', '#00aaaa'],
      ['dark_red', '深红色', '#aa0000'], ['dark_purple', '深紫色', '#aa00aa'], ['gold', '金色', '#ffaa00'], ['gray', '灰色', '#aaaaaa'],
      ['dark_gray', '深灰色', '#555555'], ['blue', '蓝色', '#5555ff'], ['green', '绿色', '#55ff55'], ['aqua', '青色', '#55ffff'],
      ['red', '红色', '#ff5555'], ['light_purple', '粉紫色', '#ff55ff'], ['yellow', '黄色', '#ffff55'], ['white', '白色', '#ffffff']
    ],
    // 原版文本调色盘：颜色与样式按字符片段保存（ranges）并维护当前笔刷（brush），
    // 输入框始终只放纯文本；生成时直接输出文本组件的 extra 分段字段。
    formatBar(name, opts = {}) {
      const styles = [
        ['bold', 'B', '粗体', 'fmt-b'], ['italic', 'I', '斜体', 'fmt-i'], ['underlined', 'U', '下划线', 'fmt-u'],
        ['strikethrough', 'S', '中划线', 'fmt-s'], ['obfuscated', '?', '乱码', 'fmt-k']
      ];
      const swatches = F.COLORS.map(([id, label, hex]) =>
        `<button type="button" class="fmt-color" data-fmt-color="${id}" data-fmt-name="${esc(name)}" title="${esc(label)}" aria-label="${esc(label)}" style="--swatch:${hex}"></button>`).join('');
      const defBtn = `<button type="button" class="fmt-color fmt-default active" data-fmt-color="" data-fmt-name="${esc(name)}" title="默认颜色" aria-label="默认颜色"></button>`;
      const hexBtn = opts.hex ? `<label class="fmt-hex-wrap" title="自定义颜色（1.16+）"><input type="color" class="fmt-hex" data-fmt-hex="${esc(name)}" value="#ff55ff" aria-label="自定义颜色"></label>` : '';
      const btns = styles.map(([key, txt, label, cls]) =>
        `<button type="button" class="fmt-btn ${cls}" data-fmt-style="${key}" data-fmt-name="${esc(name)}" title="${esc(label)}" aria-label="${esc(label)}">${txt}</button>`).join('');
      const reset = `<button type="button" class="fmt-btn fmt-r" data-fmt-reset="${esc(name)}" title="清除所有格式" aria-label="清除所有格式">R</button>`;
      return `<div class="fmt-bar" data-fmt-bar="${esc(name)}"><span class="fmt-title">调色盘</span><div class="fmt-colors">${defBtn}${swatches}${hexBtn}</div><div class="fmt-styles">${btns}${reset}</div><div class="fmt-preview" data-fmt-preview="${esc(name)}"><span class="fmt-preview-label">预览</span><span class="fmt-preview-body" data-fmt-preview-body></span></div><input type="hidden" data-fmt-state="${esc(name)}" value='{"brush":{},"ranges":[]}'></div>`;
    },
    FMT_STYLES: ['bold', 'italic', 'underlined', 'strikethrough', 'obfuscated'],
    normalizeSpec(o) {
      const out = {};
      if (!o || typeof o !== 'object') return out;
      if (typeof o.color === 'string' && (/^#[0-9a-fA-F]{6}$/.test(o.color) || F.COLORS.some(c => c[0] === o.color))) out.color = o.color;
      F.FMT_STYLES.forEach(k => { if (o[k] === true || o[k] === 1 || o[k] === '1b') out[k] = true; });
      return out;
    },
    fmtState(name) {
      const form = document.getElementById('form-fields');
      const el = form && form.querySelector('[data-fmt-state="' + name + '"]');
      if (!el) return { brush: {}, ranges: [] };
      let raw = {};
      try { raw = JSON.parse(el.value || '{}') || {}; } catch (e) { raw = {}; }
      if (!raw.brush && !raw.ranges) return { brush: F.normalizeSpec(raw), ranges: [] };
      const brush = F.normalizeSpec(raw.brush);
      const ranges = (Array.isArray(raw.ranges) ? raw.ranges : []).map(r => {
        const s = Math.max(0, Math.floor(Number(r && r.s) || 0));
        const e = Math.max(s, Math.floor(Number(r && r.e) || 0));
        return Object.assign({ s, e }, F.normalizeSpec(r));
      }).filter(r => r.e > r.s && Object.keys(F.normalizeSpec(r)).length).sort((a, b) => a.s - b.s || a.e - b.e);
      return { brush, ranges };
    },
    // 兼容旧调用：返回当前笔刷样式
    fmtSpec(name) { return F.fmtState(name).brush; },
    // 把纯文本按 ranges 切分为带文本组件字段的段数组
    fmtSegments(name, text, offset = 0) {
      const s = String(text == null ? '' : text);
      const base = Number(offset) || 0, end = base + s.length;
      const cuts = new Set([0, s.length]);
      const rel = [];
      F.fmtState(name).ranges.forEach(r => {
        const a = Math.max(base, Math.min(end, r.s)), b = Math.max(base, Math.min(end, r.e));
        if (b > a) {
          const x = a - base, y = b - base;
          rel.push({ s: x, e: y, spec: F.normalizeSpec(r) });
          cuts.add(x); cuts.add(y);
        }
      });
      const pts = Array.from(cuts).sort((a, b) => a - b);
      const segs = [];
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i], b = pts[i + 1];
        if (b <= a) continue;
        const spec = {};
        rel.forEach(r => { if (r.s <= a && r.e >= b) Object.assign(spec, r.spec); });
        const chunk = s.slice(a, b);
        if (chunk) segs.push(Object.assign({ text: chunk }, spec));
      }
      return segs.length ? segs : [{ text: '' }];
    },
    fmtComponent(name, text, offset = 0) {
      const segs = F.fmtSegments(name, text, offset);
      return segs.length === 1 ? segs[0] : { text: '', extra: segs };
    },
    fmtText(pid, name, text, offset = 0) { return C.textSnbt(pid, F.fmtComponent(name, text, offset)); },
    linesWithOffset(s) {
      s = String(s == null ? '' : s);
      const out = [];
      let i = 0, start = 0;
      while (i <= s.length) {
        if (i === s.length || s[i] === '\n' || s[i] === '\r') {
          out.push({ text: s.slice(start, i), start });
          if (i === s.length) break;
          i += (s[i] === '\r' && s[i + 1] === '\n') ? 2 : 1;
          start = i;
        } else i++;
      }
      return out;
    },
    // 文本框 + 选择按钮（可手填，也可从当前版本的可选项中挑选）
    textWithPicker(name, label, value = '', opts = {}) {
      const kind = opts.kind || 'item';
      const btn = `<button type="button" class="inp-btn-pick" data-text-pick="${kind}" data-text-pick-name="${esc(name)}" title="${esc(opts.pickTitle || '选择')}">${MC.icon ? MC.icon('box', 15) : '▾'}</button>`;
      const attrs = `name="${name}" value="${esc(value)}" placeholder="${esc(opts.placeholder || '')}" class="inp mono inp-with-btn" autocomplete="off" spellcheck="false"`;
      const help = opts.help ? `<div class="field-help">${opts.help}</div>` : '';
      return F.field(label, `<div class="inp-group">${btn}<input type="text" ${attrs}></div>`, opts);
    },
    number(name, label, value = 0, opts = {}) {
      // 统一数值输入限制：min / max / step，并在输入时自动截断到合法范围，避免写出服务端拒绝的数值
      const integer = opts.step === undefined || opts.step === 1 || Number(opts.step) % 1 === 0;
      const attrs = `type="number" class="inp mono" name="${name}" value="${esc(value)}" ${opts.min !== undefined ? `min="${opts.min}"` : ''} ${opts.max !== undefined ? `max="${opts.max}"` : ''} ${opts.step !== undefined ? `step="${opts.step}"` : ''} inputmode="decimal" ${integer ? 'data-int="1"' : ''} ${opts.min !== undefined ? `data-min="${opts.min}"` : ''} ${opts.max !== undefined ? `data-max="${opts.max}"` : ''}`;
      return F.field(label, `<input ${attrs}>`, opts);
    },
    toggle(name, label, on = false, opts = {}) {
      return `<div class="field field-inline ${opts.className || ''}"><label class="switch-row"><span class="field-label"><span>${esc(label)}</span>${opts.help ? `<em>${esc(opts.help)}</em>` : ''}</span><span class="switch"><input type="checkbox" name="${name}" ${on ? 'checked' : ''}><span class="switch-track"></span></span></label></div>`;
    },
    segment(name, label, options, value, opts = {}) {
      const btns = options.map(o => `<button type="button" class="seg-btn ${o.v === value ? 'active' : ''}" data-v="${esc(o.v)}">${esc(o.l)}</button>`).join('');
      return F.field(label, `<div class="seg" data-seg="${name}"><input type="hidden" name="${name}" value="${esc(value)}">${btns}</div>`, opts);
    },
    select(name, label, options, value, opts = {}) {
      const os = options.map(o => { const v = typeof o === 'string' ? o : o.v; const l = typeof o === 'string' ? o : o.l; return `<option value="${esc(v)}" ${String(v) === String(value) ? 'selected' : ''}>${esc(l)}</option>`; }).join('');
      return F.field(label, `<div class="select-wrap"><select class="inp" name="${name}">${os}</select></div>`, opts);
    },
    coords(name, label, value = ['~','~','~'], opts = {}) {
      const v = typeof value === 'string' ? value.split(/\s+/) : value;
      const axis = ['X','Y','Z'].map((a, i) => `<div class="coord-cell"><span>${a}</span><input class="inp mono" type="text" name="${name}.${'xyz'[i]}" value="${esc(v[i] ?? '~')}" autocomplete="off" spellcheck="false"></div>`).join('');
      return F.field(label, `<div class="coords">${axis}</div>`, Object.assign({ help: '支持绝对坐标 0、相对坐标 ~ 与局部坐标 ^；留空按 ~ 处理。' }, opts));
    },
    coords2(name, label, value = ['~','~'], opts = {}) {
      const v = typeof value === 'string' ? value.split(/\s+/) : value;
      const axis = ['X','Z'].map((a, i) => `<div class="coord-cell"><span>${a}</span><input class="inp mono" type="text" name="${name}.${'xz'[i]}" value="${esc(v[i] ?? '~')}" autocomplete="off" spellcheck="false"></div>`).join('');
      return F.field(label, `<div class="coords cols-2">${axis}</div>`, opts);
    },
    picker(kind, name, label, value = '', opts = {}) {
      const d = MC.Desc(kind, value, opts.optional);
      return `<div class="field ${opts.wide ? 'wide' : ''}"><div class="field-label"><span>${esc(label)}</span>${opts.optional ? '<em>可选</em>' : ''}${opts.badge ? `<span class="mini-badge">${esc(opts.badge)}</span>` : ''}</div>` +
        `<div class="picker-field" data-picker="${esc(kind)}" ${opts.optional ? 'data-optional="1"' : ''}>` +
        `<input type="hidden" name="${name}" value="${esc(value)}">` +
        `<button type="button" class="picker-btn" data-picker-open>` +
        `<span class="tile tile-${esc(kind)}" data-picker-icon>${esc(d.glyph)}</span>` +
        `<span class="picker-text"><span class="picker-zh" data-picker-zh>${esc(d.zh)}</span><span class="picker-id" data-picker-id>${esc(d.id)}</span></span>` +
        `<svg class="chev" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M6 9l6 6 6-6"/></svg></button></div>` +
        `${opts.help ? `<div class="field-help">${opts.help}</div>` : ''}</div>`;
    },
    pickerInline(kind, value = '', cls = '') {
      const d = MC.Desc(kind, value, true);
      return `<div class="picker-field ${cls}" data-picker="${esc(kind)}" data-optional="1"><input type="hidden" value="${esc(value)}">` +
        `<button type="button" class="picker-btn" data-picker-open><span class="tile tile-${esc(kind)}" data-picker-icon>${esc(d.glyph)}</span>` +
        `<span class="picker-text"><span class="picker-zh" data-picker-zh>${esc(d.zh)}</span><span class="picker-id" data-picker-id>${esc(d.id)}</span></span>` +
        `<svg class="chev" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M6 9l6 6 6-6"/></svg></button></div>`;
    },
    section(title, desc, body, opts = {}) {
      return `<section class="form-section ${opts.className || ''}"><div class="fs-head"><div class="fs-icon">${MC.icon ? MC.icon(opts.icon || 'spark', 18) : ''}</div><div><h3>${esc(title)}</h3>${desc ? `<p>${esc(desc)}</p>` : ''}</div></div><div class="fs-body">${body}</div></section>`;
    },
    grid(inner, cols = 2) { return `<div class="field-grid cols-${cols}">${inner}</div>`; },
    note(text, tone = 'info') { return `<div class="notice notice-${tone}">${MC.icon ? MC.icon(tone === 'warn' ? 'alert' : 'info', 16) : ''}<div>${text}</div></div>`; },
    chips(label, items, targetName, opts = {}) {
      // items: [{l, v}] 点击后写入指定输入框
      return `<div class="quick-chips"><span>${esc(label)}</span>${items.map(i => `<button type="button" class="chip" data-quick-fill="${esc(targetName)}" data-fill="${esc(i.v)}">${esc(i.l)}</button>`).join('')}</div>`;
    },
    row(name, label, content, opts = {}) { return `<div class="subrow" data-row="${esc(name)}">${label ? `<div class="subrow-title">${esc(label)}</div>` : ''}${content}</div>`; }
  };
  MC.F = F;
  MC.form = { $el, val, checked, coords, vec2, root };

  // ── 版本感知的 NBT/组件辅助 ──
  const C = {
    at(pid, target) { return MC.versions.atLeast(pid, target); },
    before(pid, target) { return MC.versions.before(pid, target); },
    legacy(pid) { return MC.versions.isLegacy(pid); },
    // 1.21.2 之前的属性 ID 带 generic. 前缀
    attrId(id, pid) {
      id = String(id || '').replace(/^minecraft:/, '');
      if (!MC.versions.atLeast(pid, '1.21.2') && ['max_health','follow_range','knockback_resistance','movement_speed','attack_damage','attack_knockback','attack_speed','armor','armor_toughness','luck','max_absorption','scale','step_height','gravity','safe_fall_distance','fall_damage_multiplier','jump_strength','burning_time','explosion_knockback_resistance','mining_efficiency','movement_efficiency','sneaking_speed','submerged_mining_speed','sweeping_damage_ratio','water_movement_efficiency','block_interaction_range','entity_interaction_range','block_break_speed','oxygen_bonus','flying_speed','camera_distance','waypoint_transmit_range','waypoint_receive_range'].indexOf(id) >= 0) return 'minecraft:generic.' + id;
      return 'minecraft:' + id;
    },
    enchMap(rows) { return '{' + rows.map(r => r.id.replace(/^minecraft:/, '') + ':' + r.lvl).join(',') + '}'; },
    // 附魔 NBT：1.8–1.10 用 ench，1.11–1.12 用 Enchantments，均使用数字 short ID；
    // 1.13–1.20.4 用 Enchantments + 字符串 ID；1.20.5+ 用数据组件（见 enchMap）。
    enchNbt(rows, pid, stored) {
      const num = MC.ENCH_NUM || {};
      const legacy = pid && MC.versions.before(pid, '1.13');
      const tag = stored ? 'StoredEnchantments' : (legacy && MC.versions.before(pid, '1.11') ? 'ench' : 'Enchantments');
      const body = rows.map(r => {
        const id = String(r.id == null ? '' : r.id).replace(/^minecraft:/, '');
        const lvl = Math.max(1, Math.min(255, Math.round(Number(r.lvl) || 1)));
        if (legacy) {
          const n = num[id];
          return n != null ? `{id:${n}s,lvl:${lvl}s}` : null;
        }
        return `{id:"minecraft:${id}",lvl:${lvl}}`;
      }).filter(Boolean);
      return body.length ? `${tag}:[${body.join(',')}]` : '';
    },
    // 1.14（19w08a）起 SNBT 才支持单引号，此前一律只用双引号
    snbt(pid, s) {
      s = String(s == null ? '' : s);
      if (MC.versions.before(pid, '1.14')) {
        return '"' + s.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n').replace(/\r/g, '\\r').replace(/\t/g, '\\t') + '"';
      }
      return F.snbt(s);
    },
    // 1.12.2 及更早的常用方块名映射（1.13 扁平化前的旧 ID）
    BLOCK_OLD: {
      'minecraft:stone_bricks': 'minecraft:stonebrick',
      'minecraft:cobblestone_stairs': 'minecraft:stone_stairs',
      'minecraft:oak_planks': 'minecraft:planks',
      'minecraft:oak_log': 'minecraft:log',
      'minecraft:oak_leaves': 'minecraft:leaves',
      'minecraft:oak_sapling': 'minecraft:sapling',
      'minecraft:red_sand': 'minecraft:sand',
      'minecraft:grass_block': 'minecraft:grass'
    },
    block(id, pid) {
      id = String(id || '');
      if (C.at(pid, '1.13')) return id;
      const k = id.indexOf(':') >= 0 ? id : 'minecraft:' + id;
      return C.BLOCK_OLD[k] || id;
    },
    // 1.7 – 1.10.2 的实体 ID 不是命名空间形式（minecraft:zombie → Zombie，magma_cube → LavaSlime）
    ENTITY_OLD: {
      zombie: 'Zombie', skeleton: 'Skeleton', creeper: 'Creeper', spider: 'Spider', enderman: 'Enderman', villager: 'Villager',
      sheep: 'Sheep', cow: 'Cow', pig: 'Pig', chicken: 'Chicken', horse: 'EntityHorse', wolf: 'Wolf', ocelot: 'Ozelot',
      rabbit: 'Rabbit', guardian: 'Guardian', ender_dragon: 'EnderDragon', wither: 'WitherBoss', magma_cube: 'LavaSlime',
      slime: 'Slime', blaze: 'Blaze', ghast: 'Ghast', cave_spider: 'CaveSpider', silverfish: 'Silverfish', zombie_pigman: 'PigZombie',
      iron_golem: 'VillagerGolem', snow_golem: 'SnowMan', armor_stand: 'ArmorStand', item: 'Item', experience_orb: 'XPOrb',
      arrow: 'Arrow', snowball: 'Snowball', egg: 'ThrownEgg', ender_pearl: 'ThrownEnderpearl', eye_of_ender: 'EyeOfEnderSignal',
      firework_rocket: 'FireworksRocketEntity', boat: 'Boat', minecart: 'MinecartRideable', tnt: 'PrimedTnt', falling_block: 'FallingSand',
      mooshroom: 'MushroomCow', squid: 'Squid', bat: 'Bat', witch: 'Witch', cat: 'Cat', donkey: 'EntityHorse', mule: 'EntityHorse',
      zombie_villager: 'ZombieVillager'
    },
    entity(id, pid) {
      id = String(id || '');
      if (C.at(pid, 'legacy-1.11')) return id;
      if (/^[@~^]/.test(id)) return id;
      const k = id.replace(/^minecraft:/, '');
      if (C.ENTITY_OLD[k]) return C.ENTITY_OLD[k];
      return k.split('_').filter(Boolean).map(s => s.charAt(0).toUpperCase() + s.slice(1)).join('');
    },
    // 1.21.5（25w02a）起文本组件改为 SNBT 传入命令，此前为 JSON 字符串
    jsonText(pid, s) {
      const spec = { text: String(s == null ? '' : s) };
      return MC.versions.atLeast(pid, '1.21.5') ? C.compSnbt(spec) : JSON.stringify(C.compJson(pid, spec));
    },
    // 文本组件：spec = { text, color?, bold?, italic?, underlined?, strikethrough?, obfuscated?, click?, hover?, extra?:[spec] }
    // 1.21.5 起，NBT/SNBT 里的文本组件改为结构化写法（click_event / hover_event）；
    // 之前的版本在 NBT 里仍写 JSON 字符串（clickEvent / hoverEvent）。
    compJson(pid, spec) {
      const o = { text: String(spec.text == null ? '' : spec.text) };
      if (spec.color) o.color = spec.color;
      if (spec.bold) o.bold = true;
      if (spec.italic) o.italic = true;
      if (spec.underlined) o.underlined = true;
      if (spec.strikethrough) o.strikethrough = true;
      if (spec.obfuscated) o.obfuscated = true;
      if (spec.click) o.clickEvent = { action: 'run_command', value: spec.click };
      if (spec.hover) o.hoverEvent = MC.versions.atLeast(pid, '1.16') ? { action: 'show_text', contents: spec.hover } : { action: 'show_text', value: spec.hover };
      if (spec.extra && spec.extra.length) o.extra = spec.extra.map(x => C.compJson(pid, x));
      return o;
    },
    compSnbt(spec) {
      const p = [`text:${F.snbt(spec.text == null ? '' : spec.text)}`];
      if (spec.color) p.push(`color:${F.snbt(spec.color)}`);
      if (spec.bold) p.push('bold:1b');
      if (spec.italic) p.push('italic:1b');
      if (spec.underlined) p.push('underlined:1b');
      if (spec.strikethrough) p.push('strikethrough:1b');
      if (spec.obfuscated) p.push('obfuscated:1b');
      if (spec.click) p.push(`click_event:{action:'run_command',command:${F.snbt(spec.click)}}`);
      if (spec.hover) p.push(`hover_event:{action:'show_text',value:${typeof spec.hover === 'string' ? F.snbt(spec.hover) : C.compSnbt(spec.hover)}}`);
      if (spec.extra && spec.extra.length) p.push(`extra:[${spec.extra.map(x => C.compSnbt(x)).join(',')}]`);
      return `{${p.join(',')}}`;
    },
    textSnbt(pid, spec) {
      return MC.versions.atLeast(pid, '1.21.5') ? C.compSnbt(spec) : C.snbt(pid, JSON.stringify(C.compJson(pid, spec)));
    },
    clickObj(pid, command, opts = {}) {
      const cmd = stripSlash(command);
      if (MC.versions.atLeast(pid, '1.21.5')) return `"click_event":{"action":"run_command","command":${JSON.stringify(cmd)}}`;
      return `"clickEvent":{"action":"run_command","value":${JSON.stringify(cmd)}}`;
    },
    // 通用物品 NBT（1.20.4 及以前的召唤物/掉落物）
    nbtItem(id, count, pid) {
      const name = id.startsWith('minecraft:') ? id : 'minecraft:' + id;
      if (MC.versions.atLeast(pid, '1.20.5')) return `{id:"${name}",count:${Math.max(1, Math.floor(count))}}`;
      return `{id:"${name}",Count:${Math.max(1, Math.floor(count))}b}`;
    },
    // 属性 NBT 条目（用于召唤物 Attributes）
    nbtAttrEntry(id, base, pid) {
      const attr = C.attrId(id, pid);
      if (MC.versions.atLeast(pid, '1.21')) return `{id:"${attr}",base:${Number(base)}}`;
      return `{Name:"${attr}",Base:${Number(base)}d}`;
    },
    // 旧版 give 是否可用
    itemArg(id) { return id.startsWith('minecraft:') ? id : 'minecraft:' + id; }
  };
  MC.C = C;
})();
