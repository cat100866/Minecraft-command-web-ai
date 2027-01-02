/* 基岩版表单 A：基础设施、选择器接入、通用官方签名模板引擎与 give / gamerule 专用表单
   适配 Minecraft 基岩版 26.71（官方专用服务端 BDS 1.26.71.1，参数均经服务端实测） */
(function () {
  const MC = window.MC, F = MC.F, D = MC.bdata;
  const { val, checked, coords } = MC.form;
  const esc = F.esc;

  // ── 独立命令注册表与分类 ──
  const categories = [
    { id: 'item', name: '物品与背包', icon: 'sword', tone: 'amber', desc: '给予、清除、替换物品与战利品' },
    { id: 'entity', name: '生物与实体', icon: 'creeper', tone: 'green', desc: '召唤、伤害、事件、骑乘与标签' },
    { id: 'world', name: '世界与方块', icon: 'block', tone: 'sky', desc: '放置、填充、克隆、时间、天气与结构' },
    { id: 'player', name: '玩家与状态', icon: 'heart', tone: 'rose', desc: '效果、附魔、模式、经验、传送与重生点' },
    { id: 'data', name: '执行与逻辑', icon: 'chip', tone: 'violet', desc: 'execute 链、测试、计分板、函数与计划' },
    { id: 'text', name: '文本与界面', icon: 'chat', tone: 'pink', desc: '聊天、标题、RawText、音乐与音效' },
    { id: 'server', name: '服务器与管理', icon: 'shield', tone: 'slate', desc: '权限、白名单、规则与运维管理' }
  ];
  const B = MC.bedrock = {
    categories, cmdMap: {}, cmdOrder: [],
    defCmd(def) {
      if (!this.cmdMap[def.id]) this.cmdOrder.push(def.id);
      this.cmdMap[def.id] = def;
    },
    cmdCount() { return this.cmdOrder.length; }
  };

  if (MC.versions && MC.versions.byId && !MC.versions.byId['bedrock-latest']) {
    MC.versions.byId['bedrock-latest'] = {
      id: 'bedrock-latest', title: '基岩版最新版', codename: 'Bedrock Edition', year: '最新版 26.71', era: 'bedrock', rank: 999,
      releases: ['1.26.71.1'], changes: ['统一以最新基岩版正式版（26.71）为准'], commands: D.commands.slice()
    };
  }

  // ── 选择器（b_* 类别）与像素图标接入 ──
  const KINDS = {
    b_item: { rows: 'items', tile: 'item', icon: 'sword', title: '选择物品（基岩版）', short: '物品（基岩版）', ns: false, fb: 'diamond' },
    b_block: { rows: 'blocks', tile: 'block', icon: 'block', title: '选择方块（基岩版）', short: '方块（基岩版）', ns: false, fb: 'stone' },
    b_entity: { rows: 'entities', tile: 'entity', icon: 'creeper', title: '选择实体（基岩版）', short: '实体（基岩版）', ns: false, fb: 'zombie' },
    b_effect: { rows: 'effects', tile: 'effect', icon: 'flask', title: '选择状态效果（基岩版）', short: '效果（基岩版）', ns: false, fb: 'speed' },
    b_enchant: { rows: 'enchantments', tile: 'enchant', icon: 'spark', title: '选择附魔（基岩版）', short: '附魔（基岩版）', ns: false, fb: 'sharpness' },
    b_biome: { rows: 'biomes', tile: 'block', icon: 'globe', title: '选择群系（基岩版）', short: '群系（基岩版）', ns: true, fb: 'minecraft:plains' },
    b_structure: { rows: 'structures', tile: 'block', icon: 'map', title: '选择结构（基岩版）', short: '结构（基岩版）', ns: false, fb: 'village' }
  };
  MC.kindMeta = MC.kindMeta || {};
  const rowMaps = {};
  Object.keys(KINDS).forEach(k => {
    const m = KINDS[k];
    MC.kindMeta[k] = {
      title: m.title, short: m.short, icon: m.icon, tile: m.tile, labelPrefix: m.ns ? 'minecraft:' : '',
      value: id => (m.ns ? 'minecraft:' + id : id)
    };
    rowMaps[k] = new Map(D[m.rows].map(r => [r[0], r]));
  });
  const prevPickerRows = MC.pickerRows;
  MC.pickerRows = function (kind) {
    if (KINDS[kind]) return D[KINDS[kind].rows];
    return prevPickerRows.apply(this, arguments);
  };
  const prevDesc = MC.Desc;
  MC.Desc = function (kind, value, optional) {
    if (!KINDS[kind]) return prevDesc.apply(this, arguments);
    const m = KINDS[kind];
    const raw = String(value == null ? '' : value).trim();
    const enMode = !!(MC.I18n && MC.I18n.lang === 'en');
    if (!raw) {
      return {
        zh: enMode ? (optional ? 'Not selected (optional)' : 'Not selected') : (optional ? '未选择（可选）' : '未选择'),
        id: enMode ? 'blank' : '留空', en: '', glyph: MC.icon(m.icon, 18), empty: true
      };
    }
    const bareId = raw.replace(/^minecraft:/, '');
    const row = rowMaps[kind].get(bareId) || rowMaps[kind].get(raw);
    if (row) {
      return {
        zh: enMode ? (row[2] || row[1] || row[0]) : (row[1] || row[2] || row[0]),
        id: m.ns ? ('minecraft:' + row[0]) : row[0],
        en: row[2] || row[0], glyph: MC.tileHtml(m.tile, row[0]), empty: false, raw: row[0]
      };
    }
    return { zh: bareId, id: raw, en: '', glyph: MC.icon(m.icon, 18), empty: false, unknown: true };
  };

  // ── 通用工具函数 ──
  const E = D.enums;
  const bare = (v, def) => {
    const s = String(v == null ? '' : v).trim().replace(/^minecraft:/, '');
    return s || def || '';
  };
  const compactJson = s => {
    const t = String(s || '').trim();
    if (!t) return '';
    try { return JSON.stringify(JSON.parse(t)); } catch (e) { return t.replace(/\s+/g, ' '); }
  };
  const quoteStr = s => (/\s/.test(s) && s.indexOf('"') < 0) ? '"' + s + '"' : s;

  const OPT_LABELS = {
    'true': 'true · 是', 'false': 'false · 否', 'survival': 'survival · 生存', 'creative': 'creative · 创造',
    'adventure': 'adventure · 冒险', 'spectator': 'spectator · 旁观', 'peaceful': 'peaceful · 和平', 'easy': 'easy · 简单',
    'normal': 'normal · 普通', 'hard': 'hard · 困难', 'overworld': 'overworld · 主世界', 'nether': 'nether · 下界',
    'the_end': 'the_end · 末地', 'day': 'day · 白天', 'night': 'night · 夜晚', 'noon': 'noon · 正午', 'midnight': 'midnight · 午夜',
    'sunrise': 'sunrise · 日出', 'sunset': 'sunset · 日落', 'daytime': 'daytime · 白天时间', 'gametime': 'gametime · 游戏时间'
  };
  const selOpts = list => (list || []).map(v => (typeof v === 'string' ? { v, l: OPT_LABELS[v] || v } : v));

  // 选择器输入 + 快捷芯片 + 可折叠筛选参数
  function selField(name, label, def = '@p', opts = {}) {
    const chips = F.chips('常用目标', opts.player ? [
      { l: '@p 最近玩家', v: '@p' }, { l: '@s 执行者', v: '@s' }, { l: '@a 所有玩家', v: '@a' }, { l: '@r 随机玩家', v: '@r' }
    ] : [
      { l: '@p', v: '@p' }, { l: '@s', v: '@s' }, { l: '@a', v: '@a' }, { l: '@e 全部实体', v: '@e' }, { l: '@r', v: '@r' }
    ], name);
    let extra = '';
    if (opts.filters !== false) {
      extra = `<details class="b-sel-more"><summary>选择器筛选条件（可选，自动写入 [ ] 参数）</summary><div class="b-sel-body">` +
        F.grid(
          F.text(name + '__type', '实体类型 type', '', { mono: true, optional: true, placeholder: 'zombie 或 !skeleton' }) +
          F.text(name + '__tag', '标签 tag', '', { mono: true, optional: true, placeholder: 'team_red' }) +
          F.text(name + '__name', '名称 name', '', { optional: true, placeholder: 'Boss' }) +
          F.select(name + '__m', '模式 m', [{ v: '', l: '不限' }, { v: 'survival', l: 'survival' }, { v: 'creative', l: 'creative' }, { v: 'adventure', l: 'adventure' }, { v: 'spectator', l: 'spectator' }], '', { optional: true }) +
          F.text(name + '__c', '数量 c', '', { mono: true, optional: true, placeholder: '1' }) +
          F.text(name + '__r', '最大半径 r', '', { mono: true, optional: true, placeholder: '10' }) +
          F.text(name + '__rm', '最小半径 rm', '', { mono: true, optional: true }) +
          F.text(name + '__l', '最大等级 l', '', { mono: true, optional: true }) +
          F.text(name + '__lm', '最小等级 lm', '', { mono: true, optional: true }), 3) + `</div></details>`;
    }
    return F.text(name, label, def, { mono: true, help: opts.help || '支持 @p / @a / @s / @r / @e 选择器或玩家名；也可展开筛选条件组合参数。' }) + chips + extra;
  }
  function readSel(name, fallback) {
    const raw = (val(name) || (fallback || '')).trim();
    if (!raw) return fallback || '';
    if (raw.indexOf('[') >= 0 || !/^@[a-z]/.test(raw)) return raw;
    const args = [];
    const push = (k, s) => { const v = val(name + '__' + s).trim(); if (v) args.push(k + '=' + v); };
    push('type', 'type'); push('tag', 'tag'); push('name', 'name'); push('m', 'm');
    push('c', 'c'); push('r', 'r'); push('rm', 'rm'); push('l', 'l'); push('lm', 'lm');
    return args.length ? raw + '[' + args.join(',') + ']' : raw;
  }

  // 条件分组（支持同一表单内多个不同字段各自控制对应区块）
  function groupWhen(watchName, values, html) {
    return `<div data-b-group="1" data-b-watch="${esc(watchName)}" data-b-vals="${esc(values.join(','))}">${html}</div>`;
  }
  function bindGroups(form) {
    const update = () => {
      form.querySelectorAll('[data-b-group]').forEach(el => {
        const w = el.getAttribute('data-b-watch');
        const cur = val(w);
        const vals = (el.getAttribute('data-b-vals') || '').split(',');
        el.classList.toggle('hidden', vals.indexOf(cur) < 0);
      });
    };
    form.addEventListener('change', update);
    form.addEventListener('click', e => {
      if (e.target.closest('.seg-btn')) setTimeout(update, 0);
    });
    update();
  }

  // ── 官方签名通用模板引擎（仅使用经 BDS 1.26.71.1 实测通过的模板变体） ──
  function sampleVal(p) {
    if (p.target) return '@p';
    if (p.json && p.def) return p.def;
    if (p.kind === 'item') return 'diamond';
    if (p.kind === 'block') return 'stone';
    if (p.kind === 'entity') return 'zombie';
    if (p.kind === 'effect') return 'speed';
    if (p.kind === 'enchant') return 'sharpness';
    if (p.kind === 'biome') return 'minecraft:plains';
    if (p.kind === 'coords') return '~ ~ ~';
    if (p.kind === 'num') return '1';
    if (p.kind === 'select') return (p.opts && p.opts[0]) || 'true';
    if (p.kind === 'cmd') return 'say Hi';
    if (p.kind === 'tpick') return 'village';
    return p.def || (p.mono ? 'test' : 'test');
  }

  function paramHtml(p) {
    const label = p.label + (p.opt ? '（可选）' : '');
    const suffixNote = p.suffix ? '（生成时自动附加 ' + p.suffix + '）' : '';
    if (p.kind === 'item' || p.kind === 'block' || p.kind === 'entity' || p.kind === 'effect' || p.kind === 'enchant' || p.kind === 'biome') {
      const pk = 'b_' + p.kind;
      return F.picker(pk, p.n, label, p.def, { optional: p.opt, badge: p.opt ? '可选' : '', help: p.opt ? '在弹窗底部点击「清除选择」可留空省略该可选参数；默认不选择时自动省略。' : '' });
    }
    if (p.kind === 'coords') {
      const def = p.def ? p.def.split(/\s+/) : (p.opt ? ['', '', ''] : ['~', '~', '~']);
      return F.coords(p.n, label, def, { optional: p.opt, help: (p.opt ? '全部留空则省略该坐标参数；支持 ~ 与 ^。' : '支持绝对坐标与相对坐标 ~。') });
    }
    if (p.kind === 'num') {
      return F.text(p.n, label + suffixNote, p.def, { mono: true, optional: p.opt, placeholder: p.opt ? '留空省略' : '数值' });
    }
    if (p.kind === 'select') {
      const opts = p.opt ? [{ v: '', l: '（省略 / 默认）' }].concat(selOpts(p.opts)) : selOpts(p.opts);
      return F.select(p.n, label, opts, p.def, { optional: p.opt, help: suffixNote });
    }
    if (p.kind === 'cmd') {
      return F.text(p.n, label, p.def, { mono: true, optional: p.opt, placeholder: 'say Hello（无需开头 /）', help: '要执行的命令内容，自动去除开头多余的 /。' });
    }
    if (p.kind === 'tpick') {
      return F.textWithPicker(p.n, label, p.def, { kind: 'b_structure', optional: p.opt, pickTitle: '选择结构', placeholder: p.opt ? '留空省略' : 'village', help: '可手填结构名称，也可点击左侧按钮从常用结构中挑选。' });
    }
    const mono = p.mono !== undefined ? p.mono : true;
    return F.text(p.n, label, p.def, {
      mono, optional: p.opt, placeholder: p.hint || (p.opt ? '留空则省略' : ''),
      help: p.hint || (p.json ? 'JSON 对象会自动压缩为紧凑格式。' : (p.target ? '支持基岩版选择器或玩家名。' : (p.mono ? '包含空格时会自动加双引号。' : '')))
    });
  }

  function buildParts(cmdId, parts) {
    const out = [];
    const skippedNum = [];
    parts.forEach(p => {
      if (typeof p === 'string') { out.push(p); return; }
      let v = '';
      if (p.kind === 'coords') {
        const xs = ['x', 'y', 'z'].map(a => val(p.n + '.' + a, ''));
        if (xs.some(x => x !== '')) v = xs.map(x => x === '' ? '~' : x).join(' ');
      } else if (p.kind === 'item' || p.kind === 'block' || p.kind === 'entity' || p.kind === 'effect' || p.kind === 'enchant') {
        v = bare(val(p.n), '');
      } else if (p.kind === 'biome') {
        const raw = val(p.n);
        if (raw) v = raw.indexOf(':') >= 0 ? raw : ('minecraft:' + raw);
      } else {
        v = String(val(p.n) || '').trim();
      }
      if (!v) {
        if (p.opt) { if (p.kind === 'num') skippedNum.push(p); return; }
        v = sampleVal(p);
      }
      if (p.json && skippedNum.length) {
        // 基岩版 data 槽位在组件 JSON 之前：若填写 JSON 而省略了中间的数值参数，自动补 0
        out.push('0');
      }
      skippedNum.length = 0;
      if (p.kind === 'cmd') v = F.stripSlash(v);
      if (p.json) v = compactJson(v);
      if (p.mono && !p.json && !p.target && !p.suffix && p.kind !== 'coords') v = quoteStr(v);
      out.push(v + (p.suffix || ''));
    });
    return '/' + cmdId + (out.length ? ' ' + out.join(' ') : '');
  }

  function tplForm(cmdId) {
    const list = D.templates[cmdId] || [];
    return function render() {
      if (!list.length) return `<div class="notice notice-warn">暂无可用模板。</div>`;
      const enMode = !!(MC.I18n && MC.I18n.lang === 'en');
      const opts = list.map((t, i) => `<option value="${i}">${esc(enMode ? (t.labelEn || t.label) : t.label)}</option>`).join('');
      return `<div class="b-tpl-root" data-b-tpl-cmd="${esc(cmdId)}">` + F.section('语法模板选择', '下方每个模板均来自官方 /help 并通过 BDS 1.26.71.1 服务端实测。选择子模式后下方自动列出对应参数。', F.grid(
        `<div class="field wide"><div class="field-label"><span>指令形式 / 子模式</span></div><div class="select-wrap"><select class="inp" name="tplVar">${opts}</select></div></div>`, 1) +
        `<div class="quick-chips" style="margin-top:10px"><button type="button" class="chip" data-b-tpl-fillopt>填入当前全部可选参数示例</button><span class="field-help" style="margin:0">勾选可选参数时可点击此按钮一键补齐示例值；默认仅输出必填项，最简洁可靠。</span></div>`) +
        `<div id="b-tpl-parts">${renderPartsHtml(list[0].parts)}</div></div>`;
    };
  }
  function renderPartsHtml(parts) {
    const fields = parts.filter(p => typeof p !== 'string').map(paramHtml).join('');
    return F.section('参数填写', '可选参数留空即自动省略，参数顺序严格按所选官方签名输出。', F.grid(fields, 2), { icon: 'sliders' });
  }
  function tplAfter(cmdId) {
    const list = D.templates[cmdId] || [];
    return function afterRender(form) {
      const host = form.querySelector(`.b-tpl-root[data-b-tpl-cmd="${cmdId}"]`);
      if (!host) return;
      const sel = host.querySelector('[name="tplVar"]');
      const box = host.querySelector('#b-tpl-parts');
      const curTpl = () => list[Number(sel && sel.value) || 0] || list[0];
      const renderCur = () => {
        if (!box || !curTpl()) return;
        box.innerHTML = renderPartsHtml(curTpl().parts);
        if (MC.bindPickers) MC.bindPickers(box);
      };
      if (sel) sel.addEventListener('change', () => { renderCur(); if (MC.App && MC.App.rebuild) MC.App.rebuild(); });
      host.addEventListener('click', e => {
        const btn = e.target.closest('[data-b-tpl-fillopt]');
        if (!btn || !curTpl()) return;
        const t = curTpl();
        t.parts.forEach(p => {
          if (typeof p === 'string' || !p.opt) return;
          const sv = sampleVal(p);
          if (p.kind === 'coords') {
            sv.split(' ').forEach((x, i) => { const el = form.querySelector(`[name="${p.n}.${'xyz'[i]}"]`); if (el) el.value = x; });
          } else {
            const el = form.querySelector(`[name="${p.n}"]`);
            if (el) {
              el.value = sv;
              const pf = el.closest('.picker-field');
              if (pf && MC.syncPickerField) MC.syncPickerField(pf, el.value);
            }
          }
        });
        if (MC.App && MC.App.rebuild) MC.App.rebuild();
      });
      // 已选中的可选 picker 初始值若用户手动清空输入，保持可选
    };
  }
  function tplBuild(cmdId) {
    const list = D.templates[cmdId] || [];
    return function build() {
      const t = list[Number(val('tplVar', '0')) || 0] || list[0];
      return t ? buildParts(cmdId, t.parts) : '/' + cmdId;
    };
  }

  // 共享给第二个表单文件
  B.helpers = {
    E, bare, compactJson, quoteStr, selOpts, selField, readSel, groupWhen, bindGroups,
    tplForm, tplBuild, tplAfter, buildParts, sampleVal
  };

  // ══════════ 专用表单：/give ══════════
  B.defCmd({
    id: 'give', cat: 'item', icon: 'sword', name: '给予物品', usage: '/give <player> <itemName> [amount] [data] [components]',
    desc: '基岩版给予物品：支持 1707 种实测物品、数量、data 数据值与物品组件 JSON（components）。',
    render() {
      return '<div class="b-give-wrap">' + F.section('物品与目标', '物品使用基岩版裸 ID（如 diamond），全部经过 BDS 1.26.71.1 解析器实测。', F.grid(
        F.picker('b_item', 'item', '选择物品', 'diamond', { badge: D.items.length.toLocaleString() + ' 种物品' }) +
        selField('target', '目标玩家', '@p', { player: true, filters: false }), 2) +
        F.grid(
          F.number('amount', '数量', 1, { min: 1, max: 2304, help: '默认 1；常规堆叠上限为 64。' }) +
          F.number('data', '数据值 data（可选）', '', { min: 0, max: 65535, optional: true, help: '旧版数据值；留空省略。若填写了组件 JSON 而 data 留空会自动补 0。' }), 2), { icon: 'sword' }) +
        F.section('物品组件（components）', '基岩版现代物品组件以 JSON 对象传入，生成时自动压缩为紧凑 JSON。', F.grid(
          F.text('components', '组件 JSON', '', { mono: true, optional: true, placeholder: '{"minecraft:keep_on_death":{}}' }) +
          `<div class="field"><div class="field-label"><span>快速填入示例组件</span></div>` +
          `<div class="b-chip-examples">${[
            ['死亡不掉落（keep_on_death）', '{"minecraft:keep_on_death":{}}'],
            ['锁定在背包（item_lock）', '{"minecraft:item_lock":{"mode":"lock_in_inventory"}}'],
            ['锁定在槽位（lock_in_slot）', '{"minecraft:item_lock":{"mode":"lock_in_slot"}}']
          ].map(x => `<button type="button" class="chip b-chip-full" data-b-fill="components" data-b-val="${esc(x[1])}">${esc(x[0])} · 填入示例</button>`).join('')}</div></div>`, 2), { icon: 'spark' }) + '</div>';
    },
    afterRender(form) {
      const wrap = form.querySelector('.b-give-wrap');
      if (!wrap) return;
      wrap.addEventListener('click', e => {
        const b = e.target.closest('[data-b-fill]');
        if (!b) return;
        const inp = form.querySelector('[name="' + b.getAttribute('data-b-fill') + '"]');
        if (inp) { inp.value = b.getAttribute('data-b-val'); inp.dispatchEvent(new Event('input', { bubbles: true })); }
      });
    },
    build() {
      const item = bare(val('item'), 'diamond');
      const amount = val('amount') || '1';
      const data = val('data');
      const comp = compactJson(val('components'));
      let out = '/give ' + readSel('target', '@p') + ' ' + item + ' ' + amount;
      if (data !== '' || comp) out += ' ' + (data !== '' ? data : '0');
      if (comp) out += ' ' + comp;
      return out;
    }
  });

  // ══════════ 专用表单：/gamerule ══════════
  const RULE_ZH = {
    commandBlockOutput: '命令方块输出', commandBlocksEnabled: '启用命令方块', doDayLightCycle: '昼夜更替', doEntityDrops: '实体掉落',
    doFireTick: '火焰蔓延', doImmediateRespawn: '立即重生', doInsomnia: '幻翼失眠机制', doLimitedCrafting: '限制合成',
    doMobLoot: '生物掉落物', doMobSpawning: '生物自然生成', doTileDrops: '方块掉落物', doWeatherCycle: '天气更替',
    drowningDamage: '溺水伤害', fallDamage: '摔落伤害', fireDamage: '火焰伤害', freezeDamage: '冰冻伤害',
    invisibleArmor: '隐身时隐藏盔甲', keepInventory: '死亡不掉落', mobGriefing: '生物破坏方块', naturalRegeneration: '自然生命恢复',
    projectilesCanBreakBlocks: '弹射物破坏方块', pvp: '玩家互相伤害', recipesUnlock: '配方自动解锁', respawnBlocksExplode: '重生方块爆炸',
    sendCommandFeedback: '发送命令反馈', showBorderEffect: '边界效果', showCoordinates: '显示坐标', showDaysPlayed: '显示游玩天数',
    showDeathMessages: '显示死亡消息', showRecipeMessages: '显示配方提示', showTags: '显示物品标签', tntExplodes: 'TNT 爆炸',
    tntExplosionDropDecay: 'TNT 爆炸掉落衰减',
    functionCommandLimit: '函数指令上限', maxCommandChainLength: '命令链最大长度', playersSleepingPercentage: '入睡所需玩家比例',
    randomTickSpeed: '随机刻速度', spawnRadius: '出生点半径', playerwaypoints: '玩家路径点显示'
  };
  B.defCmd({
    id: 'gamerule', cat: 'server', icon: 'sliders', name: '游戏规则', usage: '/gamerule <rule> [value]',
    desc: '基岩版规则使用 camelCase 命名（如 keepInventory、doDayLightCycle），与 Java 26.x 的 snake_case 不同。',
    render() {
      const bOpts = D.boolRules.map(r => ({ v: r, l: r + (RULE_ZH[r] ? ' · ' + RULE_ZH[r] : '') }));
      const iOpts = D.intRules.map(r => ({ v: r, l: r + (RULE_ZH[r] ? ' · ' + RULE_ZH[r] : '') }));
      return '<div class="b-gr-wrap">' + F.section('规则设置', '布尔规则 33 条、整数规则 5 条与 playerwaypoints 均经服务端验证；playerwaypoints 可填 everyone 或 off（不接受 on）。',
        F.segment('grKind', '规则类型', [
          { v: 'bool', l: '布尔规则（true/false）' }, { v: 'int', l: '整数规则' }, { v: 'pw', l: 'playerwaypoints' }, { v: 'queryAll', l: '查询全部规则' }
        ], 'bool') +
        groupWhen('grKind', ['bool'], F.grid(
          F.select('grBool', '布尔规则名称', bOpts, 'keepInventory') +
          F.select('grBoolVal', '规则值', [{ v: 'true', l: 'true · 开启' }, { v: 'false', l: 'false · 关闭' }], 'true'), 2)) +
        groupWhen('grKind', ['int'], F.grid(
          F.select('grInt', '整数规则名称', iOpts, 'randomTickSpeed') +
          F.number('grIntVal', '整数值', 20, { min: 0, max: 2147483647 }), 2)) +
        groupWhen('grKind', ['pw'], F.grid(
          F.select('grPwVal', 'playerwaypoints 取值', [{ v: 'everyone', l: 'everyone · 所有人可见' }, { v: 'off', l: 'off · 关闭' }], 'everyone') +
          F.note('playerwaypoints 在基岩版无布尔值，选 everyone 或 off', 'info'), 2)), { icon: 'sliders' }) + '</div>';
    },
    afterRender(form) { bindGroups(form.querySelector('.b-gr-wrap') || form); },
    build() {
      const k = val('grKind', 'bool');
      if (k === 'queryAll') return '/gamerule';
      if (k === 'int') return '/gamerule ' + val('grInt', 'randomTickSpeed') + ' ' + (val('grIntVal') || '0');
      if (k === 'pw') return '/gamerule playerwaypoints ' + val('grPwVal', 'everyone');
      return '/gamerule ' + val('grBool', 'keepInventory') + ' ' + val('grBoolVal', 'true');
    }
  });
})();
