/* 通用命令树构造器（向导模式）------------------------------------------------------
   对于只需按官方 Brigadier 命令树逐层选择/填值的指令（/bossbar、/scoreboard、/team、
   /advancement、/recipe、/worldborder、/whitelist、/ban、/say … 共 40+ 条），
   这里直接读取 MC.tree（由 26.4.1 官方服务端数据生成器导出的命令树），
   以“当前节点可选字面量 + 参数输入”的方式一步步拼出指令，并为注册表类参数接入滑动选择器。 */
(function () {
  const MC = window.MC, F = MC.F, V = MC.versions;
  const esc = F.esc;

  const LIT = {
    add: '添加', remove: '移除', set: '设置', get: '获取', list: '列出', query: '查询', clear: '清除', reset: '重置', create: '创建', delete: '删除', enable: '启用', disable: '禁用', on: '开启', off: '关闭', start: '开始', stop: '停止', give: '给予', take: '收回', grant: '授予', revoke: '撤销', run: '执行', entity: '实体', block: '方块', storage: '存储', value: '数值', max: '最大值', name: '名称', color: '颜色', style: '样式', players: '玩家', visible: '可见', all: '全部', everyone: '所有人', from: '从…起', until: '直到…', through: '经过…', only: '仅', everything: '全部', progress: '进度条', notched_6: '6 段刻度', notched_10: '10 段刻度', notched_12: '12 段刻度', notched_20: '20 段刻度', blue: '蓝色', green: '绿色', pink: '粉色', purple: '紫色', red: '红色', white: '白色', yellow: '黄色', warn: '警告', hide: '隐藏', show: '显示', reload: '重载', save: '保存', load: '加载', cancel: '取消', world: '世界', position: '位置', distance: '距离', time: '时间', center: '中心', damage: '伤害', warning: '警告', amount: '数值', buffer: '缓冲', after: '之后', before: '之前', list: '列表', put: '写入', insert: '插入', append: '追加', prepend: '前置', merge: '合并', modify: '修改', replace: '替换', copy: '复制', move: '移动', destroy: '破坏', keep: '保留', strict: '严格', normal: '普通', force: '强制', masked: '遮罩', filtered: '过滤', hollow: '空心', outline: '外框', nearest: '最近', furthest: '最远', random: '随机', arbitrary: '任意', mainhand: '主手', offhand: '副手', subcommand: '子指令'
  };
  const hintOf = lit => LIT[lit] ? LIT[lit] : '';

  // ── 参数控件 ────────────────────────────────────────────────────────────
  const REG_KIND = {
    'minecraft:item': 'item', 'minecraft:block': 'block', 'minecraft:entity_type': 'entity', 'minecraft:mob_effect': 'effect',
    'minecraft:enchantment': 'enchant', 'minecraft:attribute': 'attribute', 'minecraft:worldgen/biome': 'biome',
    'minecraft:particle_type': 'particle', 'minecraft:damage_type': 'damage', 'minecraft:worldgen/structure': 'structure',
    'minecraft:structure': 'structure', 'minecraft:potion': 'potion'
  };
  const TF = { 1: '整数', 2: '整数', 3: '整数', 4: '整数', 5: '小数', 6: '小数', 7: '小数', 8: '文本', 9: '文本', 10: '文本', 11: '文本', 12: '文本', 13: '文本', 14: '文本', 15: '文本', 21: '文本', 24: '文本', 25: '文本', 31: '文本', 34: '文本', 38: '文本', 43: '文本', 48: '文本' };
  function argKind(node) {
    const t = node.t || '', p = node.p || '';
    if (REG_KIND[p]) return REG_KIND[p];
    if (t === 'entity') return 'entity';
    if (t === 'game_profile') return 'profile';
    if (t === 'item_stack' || t === 'item_predicate') return 'item';
    if (t === 'block_state' || t === 'block_predicate') return 'blockstate';
    if (t === 'column_pos') return 'column';
    if (t === 'vec3' || t === 'block_pos') return 'vec3';
    if (t === 'vec2' || t === 'rotation') return 'vec2';
    if (t === 'bool') return 'bool';
    if (t === 'operation') return 'operation';
    if (t === 'nbt_tag' || t === 'nbt_compound_tag' || t === 'nbt_path') return t === 'nbt_path' ? 'text' : 'nbt';
    if (t === 'integer') return 'int';
    if (t === 'double' || t === 'float' || t === 'time') return 'num';
    if (t === 'hex_color') return 'hex';
    if (t === 'team_color') return 'teamcolor';
    if (t === 'swing_animation') return 'swing';
    if (t === 'template_mirror') return 'mirror';
    if (t === 'template_rotation') return 'trotate';
    if (t === 'scoreboard_slot') return 'sbslot';
    if (t === 'item_slot') return 'slot';
    if (t === 'resource_or_tag' && p === 'minecraft:worldgen/biome') return 'biome';
    if (t === 'resource_or_tag' && p === 'minecraft:mob_effect') return 'effect';
    if (t === 'resource' && p === 'minecraft:entity_type') return 'entity';
    if (t === 'resource' && p === 'minecraft:item') return 'item';
    if (t === 'resource' && p === 'minecraft:block') return 'block';
    if (t === 'resource' && p === 'minecraft:enchantment') return 'enchant';
    if (t === 'resource' && p === 'minecraft:attribute') return 'attribute';
    if (t === 'resource' && p === 'minecraft:damage_type') return 'damage';
    if (t === 'resource' && p === 'minecraft:worldgen/biome') return 'biome';
    if (t === 'resource' && p === 'minecraft:particle_type') return 'particle';
    if (t === 'resource' && p === 'minecraft:worldgen/structure') return 'structure';
    if (t === 'resource' && p === 'minecraft:worldgen/processor_list') return 'text';
    if (t === 'time') return 'num';
    return 'text';
  }
  function typeTag(node) {
    const t = node.t || '';
    if (node.p) return node.p.replace('minecraft:', '');
    return t || '文本';
  }
  const OPTS = {
    operation: [['add', 'add · 加'], ['assign', 'assign · 赋值'], ['subtract', 'subtract · 减'], ['multiply', 'multiply · 乘'], ['divide', 'divide · 除'], ['mod', 'mod · 取余'], ['<', '< · 取较小'], ['>', '> · 取较大'], ['><', '>< · 交换']],
    swing: [['mainhand', 'mainhand · 主手'], ['offhand', 'offhand · 副手']],
    mirror: [['none', 'none · 不镜像'], ['left_right', 'left_right · 左右镜像'], ['front_back', 'front_back · 前后镜像']],
    trotate: [['none', 'none · 不旋转'], ['clockwise_90', 'clockwise_90 · 顺时针 90°'], ['180', '180 · 180°'], ['counterclockwise_90', 'counterclockwise_90 · 逆时针 90°']],
    teamcolor: ['black', 'dark_blue', 'dark_green', 'dark_aqua', 'dark_red', 'dark_purple', 'gold', 'gray', 'dark_gray', 'blue', 'green', 'aqua', 'red', 'light_purple', 'yellow', 'white', 'reset'].map(c => [c, c])
  };
  const sbslot = pid => V.atLeast(pid, '1.20.3')
    ? [['list', 'list · 玩家列表'], ['sidebar', 'sidebar · 侧边栏'], ['below_name', 'below_name · 名称下方']]
    : [['list', 'list · 玩家列表'], ['sidebar', 'sidebar · 侧边栏'], ['belowname', 'belowname · 名称下方']];

  function pickerBlock(kind, name, defVal, optional) {
    let html = F.pickerInline(kind, defVal);
    if (optional) { const f = document.createElement('div'); f.innerHTML = html; const el = f.firstElementChild; el.dataset.optional = '1'; html = el.outerHTML; }
    return `<div class="wz-pick" data-pick="${kind}">${html}</div>`;
  }
  function argControl(a, node, pid) {
    const k = argKind(node), nm = a.replace(/^</, '');
    const val = (v) => esc(v == null ? '' : v);
    const tag = `<span class="wz-type">${esc(typeTag(node))}</span>`;
    switch (k) {
      case 'entity':
        return `<div class="wz-combo"><div class="wz-pick">${F.pickerInline('entity', '')}</div><input type="text" class="inp mono wz-entity-text" placeholder="或直接填选择器，如 @s、@p、@a、@e、玩家名" autocomplete="off" spellcheck="false"></div>` +
          `<div class="wz-ent-chips"><span>快速选择器</span><button type="button" class="chip" data-wz-ent="@s">@s 执行者</button><button type="button" class="chip" data-wz-ent="@p">@p 最近玩家</button><button type="button" class="chip" data-wz-ent="@a">@a 所有玩家</button><button type="button" class="chip" data-wz-ent="@e">@e 所有实体</button><button type="button" class="chip" data-wz-ent="@e[type=minecraft:zombie,limit=1]">最近的僵尸</button></div>`;
      case 'profile':
        return `<input type="text" class="inp mono" data-wz-in value="${val(node.t === 'game_profile' ? '' : '')}" placeholder="玩家名或 UUID，例如 Steve" autocomplete="off">`;
      case 'item': return pickerBlock('item', nm, 'minecraft:diamond', false) + `<input type="text" class="inp mono wz-extra" placeholder="可选：物品计数 / NBT，如 1 或 {…}（一般留空）" autocomplete="off">`;
      case 'blockstate': return pickerBlock('block', nm, 'minecraft:stone', false) + `<input type="text" class="inp mono wz-extra" placeholder="可选：方块状态，如 [facing=east]（一般留空）" autocomplete="off">`;
      case 'block': return pickerBlock('block', nm, 'minecraft:stone', false);
      case 'effect': return pickerBlock('effect', nm, 'minecraft:speed', true);
      case 'enchant': return pickerBlock('enchant', nm, 'minecraft:sharpness', true);
      case 'attribute': return pickerBlock('attribute', nm, 'minecraft:max_health', true);
      case 'biome': return pickerBlock('biome', nm, 'minecraft:plains', true);
      case 'particle': return pickerBlock('particle', nm, 'minecraft:flame', true);
      case 'damage': return pickerBlock('damage', nm, 'minecraft:generic', true);
      case 'structure': return pickerBlock('structure', nm, 'minecraft:village_plains', true);
      case 'potion': return pickerBlock('potion', nm, 'minecraft:water', true);
      case 'vec3': { const dv = ['~', '~', '~']; return `<div class="wz-vec">` + ['x', 'y', 'z'].map((ax, i) => `<label><span>${ax.toUpperCase()}</span><input type="text" class="inp mono" data-axis="${ax}" value="${dv[i]}" autocomplete="off" spellcheck="false"></label>`).join('') + `</div>`; }
      case 'vec2': { return `<div class="wz-vec cols-2">` + ['yaw', 'pitch'].map((ax) => `<label><span>${ax === 'yaw' ? '水平' : '俯仰'}</span><input type="text" class="inp mono" data-axis="${ax}" value="~" autocomplete="off" spellcheck="false"></label>`).join('') + `</div>`; }
      case 'column': { return `<div class="wz-vec cols-2">` + ['x', 'z'].map((ax) => `<label><span>${ax.toUpperCase()}</span><input type="text" class="inp mono" data-axis="${ax}" value="~" autocomplete="off" spellcheck="false"></label>`).join('') + `</div>`; }
      case 'bool': return `<div class="select-wrap"><select class="inp mono" data-wz-in><option value="true">true · 是</option><option value="false">false · 否</option></select></div>`;
      case 'operation': return `<div class="select-wrap"><select class="inp mono" data-wz-in>${OPTS.operation.map(o => `<option value="${esc(o[0])}">${esc(o[1])}</option>`).join('')}</select></div>`;
      case 'nbt': return `<textarea class="inp mono" data-wz-in rows="2" spellcheck="false" placeholder="{NoAI:1b}"></textarea>`;
      case 'int': return `<input type="number" class="inp mono" data-wz-in step="1" ${node.min !== undefined ? `min="${node.min}"` : ''} ${node.max !== undefined ? `max="${node.max}"` : ''} value="${node.min !== undefined ? Math.min(Math.max(1, node.min), node.max !== undefined ? node.max : 1) : 1}" inputmode="numeric">`;
      case 'num': return `<input type="number" class="inp mono" data-wz-in step="any" ${node.min !== undefined ? `min="${node.min}"` : ''} ${node.max !== undefined ? `max="${node.max}"` : ''} value="${node.min !== undefined ? node.min : 1}" inputmode="decimal">`;
      case 'hex': return `<input type="text" class="inp mono" data-wz-in value="#ff5555" placeholder="#RRGGBB" autocomplete="off" spellcheck="false">`;
      case 'teamcolor': return `<div class="select-wrap"><select class="inp mono" data-wz-in>${OPTS.teamcolor.map(o => `<option value="${esc(o[0])}">${esc(o[1])}</option>`).join('')}</select></div>`;
      case 'swing': return `<div class="select-wrap"><select class="inp mono" data-wz-in>${OPTS.swing.map(o => `<option value="${esc(o[0])}">${esc(o[1])}</option>`).join('')}</select></div>`;
      case 'mirror': return `<div class="select-wrap"><select class="inp mono" data-wz-in>${OPTS.mirror.map(o => `<option value="${esc(o[0])}">${esc(o[1])}</option>`).join('')}</select></div>`;
      case 'trotate': return `<div class="select-wrap"><select class="inp mono" data-wz-in>${OPTS.trotate.map(o => `<option value="${esc(o[0])}">${esc(o[1])}</option>`).join('')}</select></div>`;
      case 'sbslot': return `<div class="select-wrap"><select class="inp mono" data-wz-in>${sbslot(pid).map(o => `<option value="${esc(o[0])}">${esc(o[1])}</option>`).join('')}</select></div>`;
      case 'slot': return `<input type="text" class="inp mono" data-wz-in list="slot-list" value="weapon.mainhand" autocomplete="off" spellcheck="false">`;
      default: {
        let ph = '输入文本';
        if (/objective/.test(nm)) ph = '计分项名称，如 obj';
        else if (/target|source|holder/.test(nm)) ph = '计分板持有者，如 @s 或玩家名';
        else if (/team/.test(nm)) ph = '队伍名称，如 red';
        else if (/criteria/.test(nm)) ph = '准则，如 dummy、trigger、health';
        else if (/function/.test(nm)) ph = '函数 ID，如 namespace:path';
        else if (/advancement|recipe|loot/.test(nm)) ph = '资源 ID，如 minecraft:… 或自定义 namespace:path';
        else if (/reason|message/.test(nm)) ph = '要显示的消息文本';
        else if (/command/.test(nm)) ph = '不带斜杠的指令，如 say 你好';
        return `<input type="text" class="inp mono" data-wz-in value="" placeholder="${esc(ph)}" autocomplete="off" spellcheck="false">`;
      }
    }
  }

  // ── 状态 ────────────────────────────────────────────────────────────────
  const S = { cmd: '', pid: '', steps: [], pending: false, rootEl: null, def: null };
  MC.Wiz = { S };

  function treeOf(cmd) { return MC.tree[cmd] || null; }
  // 解析重定向节点（如 /tell → /msg、/w → /msg 在命令树里是 {r:"msg"}）
  function follow(n) { let g = 0; while (n && typeof n.r === 'string' && MC.tree[n.r] && g++ < 8) n = MC.tree[n.r]; return n; }
  function nodeAt(steps) {
    let n = follow(treeOf(S.cmd)); if (!n) return null;
    for (const st of steps) { const c = n.c && n.c[st.name]; if (!c) return null; n = follow(c); }
    return n;
  }
  function tokenOf(st) { return st.k === 'lit' ? st.name : st.value; }

  // MC.tree 导出自 26.4.1，部分字面量/可执行终点在旧版服务端并不存在；
  // 以下门槛均已在对应官方服务端逐一实测确认（不能凭空按大版本一刀切）。
  function litAvail(cmd, lit, pid) {
    if (cmd === 'datapack' && lit === 'create') return V.atLeast(pid, '1.21.6');
    if (cmd === 'debug' && lit === 'function') return V.atLeast(pid, '1.17');
    if (cmd === 'scoreboard' && (lit === 'display' || lit === 'displayautoupdate')) return V.atLeast(pid, '1.20.3');
    return true;
  }
  function execNodeOK(node, stepCount) {
    if (!node || !node.e) return false;
    // 1.12.2 及更早的 /trigger 必须写 <objective> <add|set> <value>，不能只给 objective
    if (S.cmd === 'trigger' && stepCount === 1 && V.before(S.pid, '1.13')) return false;
    return true;
  }

  function readArg(argName) {
    const el = S.rootEl && S.rootEl.querySelector(`.wz-arg[data-arg="${argName}"]`);
    if (!el) return '';
    const pick = el.querySelector('.wz-pick .picker-field input[type="hidden"]');
    const extra = el.querySelector('.wz-extra');
    const et = el.querySelector('.wz-entity-text');
    if (pick) {
      let v = pick.value || '';
      if (et && et.value.trim()) v = et.value.trim();
      // 1.7 – 1.10.2 的实体参数需要旧式名称（Zombie / Item / LavaSlime …）
      if (MC.App && MC.App.state && MC.App.state.pid) {
        const pf = el.querySelector('.wz-pick .picker-field');
        if (pf && pf.dataset.picker === 'entity' && !/^[@~^]/.test(v)) v = MC.C.entity(v, MC.App.state.pid);
      }
      if (extra && extra.value.trim()) v = v + extra.value.trim();
      return v;
    }
    if (et) return et.value.trim();
    const axes = el.querySelectorAll('[data-axis]');
    if (axes.length) return Array.from(axes).map(x => x.value.trim() || (axes.length === 3 ? '~' : '~')).join(' ');
    const inp = el.querySelector('[data-wz-in]');
    return inp ? String(inp.value).trim() : '';
  }
  function currentPendingValue() {
    const n = nodeAt(S.steps); if (!n || !n.c) return null;
    const argKeys = Object.keys(n.c).filter(k => k[0] === '<');
    for (const k of argKeys) {
      const el = S.rootEl && S.rootEl.querySelector(`.wz-arg[data-arg="${k}"]`);
      if (el && el.dataset.touched === '1') {
        const v = readArg(k);
        if (v !== '') return { name: k, value: v, node: n.c[k] };
      }
    }
    return null;
  }

  function render(pid, def, rootEl) {
    S.cmd = def.id; S.pid = pid; S.steps = []; S.rootEl = rootEl; S.def = def; S.pending = false;
    const tree = treeOf(def.id);
    if (!tree) return F.section('命令树不可用', '', F.note('未找到该指令的命令树数据。', 'warn'));
    return `<div class="wz" data-wz><div class="wz-card">${wzBody(pid)}</div></div>`;
  }
  function wzBody(pid) {
    pid = pid || S.pid;
    const tree = treeOf(S.cmd), node = nodeAt(S.steps) || tree;
    const cur = ['/'] + S.cmd + (S.steps.length ? ' ' + S.steps.map(tokenOf).join(' ') : '');
    const crumbs = [`<button type="button" class="wz-crumb root" data-wz-back="-1">/${esc(S.cmd)}</button>`];
    S.steps.forEach((st, i) => crumbs.push(`<span class="wz-sep">›</span><button type="button" class="wz-crumb ${st.k}" data-wz-back="${i}" title="点击回到这一步">${st.k === 'lit' ? esc(st.name) : `<span class="wz-argname">${esc(st.name)}</span>${esc(st.value)}`}</button>`));
    const c = node.c || {};
    const lits = Object.keys(c).filter(k => k[0] !== '<' && litAvail(S.cmd, k, pid)), args = Object.keys(c).filter(k => k[0] === '<');
    let optsHtml = '';
    if (lits.length) {
      optsHtml += `<div class="wz-group"><div class="wz-gtitle">${MC.icon('list', 15)} 选择子指令 / 字面量</div><div class="wz-lits">` +
        lits.map(k => `<button type="button" class="wz-lit" data-wz-lit="${esc(k)}"><span class="wz-lit-name">${esc(k)}</span>${hintOf(k) ? `<span class="wz-lit-hint">${esc(hintOf(k))}</span>` : ''}</button>`).join('') + `</div></div>`;
    }
    if (args.length) {
      optsHtml += `<div class="wz-group"><div class="wz-gtitle">${MC.icon('sliders', 15)} 填写参数</div><div class="wz-args">` +
        args.map(a => `<div class="wz-arg" data-arg="${esc(a)}" data-touched="${S._touched === a ? '1' : '0'}">` +
          `<div class="wz-arg-head"><code>${esc(a)}</code>${typeTag(node.c[a]) ? `<span class="wz-type">${esc(typeTag(node.c[a]))}</span>` : ''}<span class="wz-arg-label">${esc(argLabel(a))}</span>` +
          `<button type="button" class="btn primary small wz-ok" data-wz-ok="${esc(a)}">确定并继续 ${MC.icon('arrow', 14)}</button></div>` +
          `<div class="wz-control">${argControl(a, node.c[a], pid)}</div></div>`).join('') + `</div></div>`;
    }
    if (!lits.length && !args.length) optsHtml = F.note('这条路径已经走到尽头，没有更多可填写的参数了。点击上方任意步骤可以回退修改。', 'info');
    const done = (execNodeOK(node, S.steps.length) && (S.steps.length > 0 || (!lits.length && !args.length)));
    return `<div class="wz-top"><div class="wz-path">${crumbs.join('')}</div><div class="wz-tools">` +
      (S.steps.length ? `<button type="button" class="btn ghost small" data-wz-back="${S.steps.length - 2}">${MC.icon('kick', 14)} 回退一步</button><button type="button" class="btn ghost small" data-wz-reset>${MC.icon('refresh', 14)} 清空重选</button>` : '') + `</div></div>` +
      `<div class="wz-current"><code>${esc(cur)}</code>${done ? `<span class="wz-ready">${MC.icon('check', 14)} 语法完整，可直接复制</span>` : `<span class="wz-wait">${MC.icon('info', 14)} 继续选择或填写参数</span>`}</div>` +
      optsHtml;
  }
  function argLabel(a) {
    const n = a.replace(/^</, '');
    const m = { targets: '目标（选择器或玩家名）', target: '目标', targetObjective: '目标与计分项', objective: '计分项', source: '来源', sourceObjective: '来源计分项', path: 'NBT 路径', pos: '坐标', block: '方块', item: '物品', id: 'ID', name: '名称', value: '数值', max: '最大值', message: '消息文本', reason: '原因', destination: '目标位置', location: '坐标', scale: '缩放', slot: '槽位', count: '数量', criteria: '准则', displayName: '显示名称', amount: '数值', time: '时间', from: '起点', to: '终点', team: '队伍', score: '分数', players: '玩家', hostname: '主机名', port: '端口', allowCommands: '是否允许指令', visible: '是否可见', color: '颜色', style: '样式', anchor: '锚点', rule: '规则', gamerule: '游戏规则' };
    return m[n] || ('参数 ' + n);
  }
  // 向导事件（只绑定一次到 #form-fields）
  function bind(rootEl) {
    if (rootEl._wzBound) return; rootEl._wzBound = true;
    rootEl.addEventListener('click', e => {
      if (!S.rootEl) return;
      const entq = e.target.closest('[data-wz-ent]');
      if (entq && entq.closest('.wz')) {
        const arg = entq.closest('.wz-arg'); const t = arg && arg.querySelector('.wz-entity-text'); const h = arg && arg.querySelector('.wz-pick input[type="hidden"]');
        if (h) h.value = ''; if (t) { t.value = entq.dataset.wzEnt; t.dispatchEvent(new Event('input', { bubbles: true })); }
        return;
      }
      const lit = e.target.closest('[data-wz-lit]');
      if (lit) { pushLit(lit.dataset.wzLit); return; }
      const ok = e.target.closest('[data-wz-ok]');
      if (ok) { commitArg(ok.dataset.wzOk); return; }
      const back = e.target.closest('[data-wz-back]');
      if (back && back.closest('.wz')) { const n = Number(back.dataset.wzBack); truncate(n); return; }
      if (e.target.closest('[data-wz-reset]')) { truncate(-1); return; }
    });
    rootEl.addEventListener('input', e => {
      if (!S.rootEl) return; const arg = e.target.closest('.wz-arg'); if (!arg) return;
      arg.dataset.touched = '1'; S._touched = arg.dataset.arg;
      rootEl.querySelectorAll('.wz-arg').forEach(x => { if (x !== arg && !x.dataset.keep) x.dataset.touched = x.dataset.touched; });
      if (MC.App && MC.App.rebuild) MC.App.rebuild();
    });
    rootEl.addEventListener('keydown', e => {
      if (e.key !== 'Enter') return; const arg = e.target.closest('.wz-arg'); if (!arg) return;
      e.preventDefault(); commitArg(arg.dataset.arg);
    });
  }
  function pushLit(name) {
    const node = nodeAt(S.steps); if (!node || !node.c || !node.c[name]) return;
    S.steps.push({ k: 'lit', name }); S._touched = null; refresh();
  }
  function commitArg(name) {
    const node = nodeAt(S.steps); if (!node || !node.c || !node.c[name]) return;
    const v = readArg(name); if (v === '') { if (MC.App && MC.App.toast) MC.App.toast('请先填写或选择参数值'); const el = S.rootEl.querySelector(`.wz-arg[data-arg="${name}"]`); if (el) el.classList.add('wz-shake'); setTimeout(() => el.classList.remove('wz-shake'), 400); return; }
    S.steps.push({ k: 'arg', name, value: v }); S._touched = null; refresh();
  }
  function truncate(backIdx) {
    if (backIdx < 0) S.steps = []; else S.steps = S.steps.slice(0, backIdx + 1);
    S._touched = null; refresh();
  }
  function refresh() {
    if (!S.rootEl) return;
    S.rootEl.innerHTML = `<div class="wz" data-wz><div class="wz-card">${wzBody(S.pid)}</div></div>`;
    MC.bindPickers(S.rootEl);
    if (MC.App && MC.App.rebuild) MC.App.rebuild();
  }
  MC.Wiz.mount = function (pid, def, rootEl) { const html = render(pid, def, rootEl); requestAnimationFrame(() => bind(rootEl)); return html; };
  MC.Wiz.build = function () {
    const pid = (MC.App && MC.App.state && MC.App.state.pid) || '';
    // 1.12 及更早的 /kill 必须带目标（1.4.2 实测控制台无参数报 You must specify which player）；@s 仅 1.12+，1.3.1 及更早无选择器
    const fix = out => (out === '/kill' && pid && MC.versions.before(pid, '1.13')) ? ('/kill ' + (MC.versions.noSelector(pid) ? 'Steve' : MC.versions.selfSel(pid))) : out;
    const tree = treeOf(S.cmd); if (!tree) return fix('/' + S.cmd);
    const parts = S.steps.map(tokenOf);
    const pend = currentPendingValue(); if (pend) parts.push(pend.value);
    return fix('/' + S.cmd + (parts.length ? ' ' + parts.join(' ') : ''));
  };
  MC.Wiz.isComplete = function () {
    const tree = treeOf(S.cmd); if (!tree) return false;
    const node = nodeAt(S.steps); if (!node) return false;
    if (currentPendingValue()) { const pend = currentPendingValue(); const pn = pend.node; return execNodeOK(pn, S.steps.length + 1); }
    return (execNodeOK(node, S.steps.length) && (S.steps.length > 0 || !Object.keys(node.c || {}).length));
  };

  // ── 为 forms-f 中标记 tree:true 的指令装配向导 ─────────────────────────────
  MC.installTreeCommands = function () {
    Object.keys(MC.cmdMap).forEach(id => {
      const def = MC.cmdMap[id];
      if (def.tree && !def._wizInstalled) {
        def._wizInstalled = true;
        def.wizard = true;
        def.render = function (pid) { return MC.Wiz.mount(pid, def, MC.form.root()); };
        def.afterRender = function () { MC.bindPickers(MC.form.root()); };
        def.build = function () { return MC.Wiz.build(); };
      }
    });
  };
})();
