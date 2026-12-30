/* 表单 B：生物、方块、世界、时间、规则、结构与位置 */
(function () {
  const MC = window.MC, F = MC.F, C = MC.C, V = MC.versions;
  const { val, checked, coords, vec2 } = MC.form;
  const esc = F.esc;

  // ── 方块状态编辑器 ──
  const BS_DEFAULTS = { waterlogged: 'false', powered: 'false', lit: 'false', open: 'false', attached: 'false', occupied: 'false', snowy: 'false', in_wall: 'false', hanging: 'false', locked: 'false', enabled: 'true', eye: 'false', persistent: 'false', distance: '7', power: '0', stage: '0', level: '0', age: '0', rotation: '0', bites: '0', moisture: '0', delay: '1', conditional: 'false', triggered: 'false', signal_fire: 'false', has_bottle_0: 'false', has_bottle_1: 'false', has_bottle_2: 'false', berries: 'false', bloom: 'false', candelabra: 'false', bottom: 'true', top: 'true', tip: 'true', up: 'true', down: 'true', north: 'true', south: 'true', east: 'true', west: 'true', axis: 'y', half: 'bottom', facing: 'north', face: 'floor', part: 'bottom' };
  function blockKeyOf(id) { return String(id || '').replace(/^minecraft:/, ''); }
  function bsHtml(blockId) {
    const props = MC.data.blockProps[blockKeyOf(blockId)];
    if (!props || !props.length) return `<div class="hint-line">${MC.icon ? MC.icon('info', 15) : ''} 该方块没有可配置的方块状态，将直接使用默认状态。</div>`;
    return `<div class="bs-grid">` + props.map(([p, vals]) => {
      const def = BS_DEFAULTS[p] !== undefined && vals.indexOf(BS_DEFAULTS[p]) >= 0 ? BS_DEFAULTS[p] : vals[0];
      return `<label class="bs-item"><span>${esc(p)}</span><div class="select-wrap"><select class="inp mono" data-bs="${esc(p)}">${vals.map(v => `<option value="${esc(v)}" ${v === def ? 'selected' : ''}>${esc(v)}</option>`).join('')}</select></div></label>`;
    }).join('') + `</div>`;
  }
  function readBS(rootEl) {
    const els = Array.from((rootEl || document).querySelectorAll('[data-bs]'));
    return els.length ? '[' + els.map(e => `${e.dataset.bs}=${e.value}`).join(',') + ']' : '';
  }
  function bindBS(rootEl) {
    const box = rootEl.querySelector('#bs-box'); if (!box) return;
    const source = box.dataset.source || 'block';
    const input = rootEl.querySelector('[name="' + source + '"]');
    const refresh = () => { box.innerHTML = bsHtml(input ? input.value : ''); };
    refresh();
    if (input) input.addEventListener('change', refresh);
  }
  MC._bs = { bsHtml, readBS, bindBS };

  // ══════════ /summon 召唤生物 ══════════
  MC.defCmd({
    id: 'summon', cat: 'entity', icon: 'creeper', name: '召唤生物', usage: '/summon <实体> <坐标> [NBT]',
    desc: '召唤任意原版实体，并可配置名称、标签、AI、生命值、武器装备与任意生物 NBT。',
    render(pid) {
      const leg = V.isLegacy(pid);
      const basic = F.grid(F.picker('entity', 'entity', '选择实体', 'minecraft:zombie', { badge: MC.pickerRows('entity').length + ' 种实体', help: '仅列出该版本已有的实体，含生物、投掷物、展示实体、掉落物、船与矿车等。' }) +
        F.coords('pos', '生成坐标', ['~', '~', '~']), 2) +
        F.grid(F.text('name', '自定义名称', '', { placeholder: '例如：守卫队长（留空不命名）', format: true, hex: V.atLeast(pid, '1.16') }) +
          F.text('tags', '计分板标签（Tags）', '', { mono: true, placeholder: 'boss, quest_1（英文逗号分隔）' }), 2) +
        F.grid(F.number('health', '最大生命值（可选）', '', { min: 1, max: 100000, placeholder: '留空不改', help: '设置后会同时写入 attributes 与当前生命值 Health。' }) +
          F.text('extra', '生物 NBT（高级）', '', { mono: true, placeholder: 'powered:1b,NoGravity:1b', help: '直接追加在 { } 内的 SNBT 字段；末尾无需逗号。' }), 2) +
        F.chips('NBT 片段', [{ l: '闪电苦力怕', v: 'powered:1b' }, { l: '幼年', v: 'IsBaby:1b' }, { l: '不消失', v: 'PersistenceRequired:1b' }, { l: '坐下', v: 'Sitting:1b' }, { l: '村民无AI', v: 'NoAI:1b' }], 'extra');
      if (leg) {
        return F.section('召唤实体（旧版语法）', '1.7.2 – 1.12.2 的 NBT 语法与新版不同，这里提供基础名称与标签。', basic + F.toggle('noai', '不执行 AI（NoAI）', false) + F.toggle('silent', '静音（Silent）', false), { icon: 'creeper' });
      }
      const flags = F.grid(F.toggle('noai', 'NoAI · 禁用 AI', false) + F.toggle('silent', 'Silent · 静音', false) + F.toggle('invul', 'Invulnerable · 无敌', false) + F.toggle('nograv', 'NoGravity · 无重力', false) + F.toggle('glow', 'Glowing · 发光轮廓', false) + F.toggle('persist', 'PersistenceRequired · 不自然消失', false), 3);
      const hand = `<div class="equip-grid">` +
        F.picker('item', 'mainhand', '主手', '', { optional: true }) + F.picker('item', 'offhand', '副手', '', { optional: true }) +
        F.picker('item', 'head', '头盔', '', { optional: true }) + F.picker('item', 'chest', '胸甲', '', { optional: true }) +
        F.picker('item', 'legs', '护腿', '', { optional: true }) + F.picker('item', 'feet', '靴子', '', { optional: true }) + `</div>`;
      const entf = `<section class="form-section"><div class="fs-head"><div class="fs-icon">${MC.icon ? MC.icon('layers', 18) : ''}</div><div><h3>实体专属属性</h3><p>随所选实体自动列出该实体的特有 NBT 字段；点字段右侧的 &gt; 可展开说明。</p></div></div><div class="fs-body"><div id="entf-box" class="entf-box"></div></div></section>`;
      return F.section('实体与位置', '先选择生物，再决定它出现在哪里。', basic, { icon: 'creeper' }) +
        F.section('状态标记', '勾选后写入对应的 NBT 布尔字段。', flags, { icon: 'spark' }) +
        (leg ? '' : entf) +
        F.section('手持与装备', '留空的槽位保持为空；装备对僵尸、骷髅、盔甲架、玩家模型等可穿戴实体生效。', hand, { icon: 'sword' });
    },
    afterRender(rootEl) {
      if (!rootEl.querySelector('#entf-box')) return;
      MC.EntFields.bind(rootEl);
      const pid = MC.App.state.pid;
      const entInput = rootEl.querySelector('[name="entity"]');
      const refresh = () => MC.EntFields.refresh(rootEl, pid, entInput ? entInput.value : '');
      refresh();
      if (entInput) {
        entInput.addEventListener('change', refresh);
        entInput.addEventListener('input', refresh);
      }
    },
    build(pid) {
      const ent = C.entity(val('entity', 'minecraft:zombie') || 'minecraft:zombie', pid), pos = coords('pos', '~ ~ ~');
      const n = [];
      const name = val('name', ''); if (name) n.push(`CustomName:${F.fmtText(pid, 'name', name)}`);
      const tags = val('tags', '').split(/[,，\s]+/).filter(Boolean); if (tags.length) n.push(`Tags:[${tags.map(t => C.snbt(pid, t)).join(',')}]`);
      if (checked('noai')) n.push('NoAI:1b');
      if (checked('silent')) n.push('Silent:1b');
      if (checked('invul')) n.push('Invulnerable:1b');
      if (checked('nograv')) n.push('NoGravity:1b');
      if (checked('glow')) n.push('Glowing:1b');
      if (checked('persist')) n.push('PersistenceRequired:1b');
      const hpRaw = val('health', ''), hp = hpRaw === '' ? null : Number(hpRaw);
      if (hp !== null && Number.isFinite(hp) && hp > 0) {
        // 1.21（24w18a）起实体属性 NBT 改为小写 attributes:[{id,base}]；此前为 Attributes:[{Name,Base}]
        if (V.before(pid, '1.21')) n.push(`Attributes:[{Name:"minecraft:generic.max_health",Base:${hp}d}]`);
        else n.push(`attributes:[${C.nbtAttrEntry('max_health', hp, pid)}]`);
        n.push(`Health:${hp}f`);
      }
      if (!V.isLegacy(pid)) {
        const slots = ['mainhand','offhand','head','chest','legs','feet'].map(k => val(k, ''));
        if (slots.some(Boolean)) {
          const it = (id) => id ? C.nbtItem(id, 1, pid) : '{}';
          n.push(`HandItems:[${it(slots[0])},${it(slots[1])}]`);
          n.push(`ArmorItems:[${it(slots[5])},${it(slots[4])},${it(slots[3])},${it(slots[2])}]`);
        }
      }
      const entfNbt = MC.EntFields ? MC.EntFields.buildNbt(pid, val('entity', 'minecraft:zombie')) : '';
      if (entfNbt) n.push(entfNbt);
      const extra = val('extra', '').replace(/^\{|\}$/g, '').replace(/,\s*$/, ''); if (extra) n.push(extra);
      return `/summon ${ent} ${pos}${n.length ? ' {' + n.join(',') + '}' : ''}`;
    }
  });

  // ══════════ /setblock ══════════
  MC.defCmd({
    id: 'setblock', cat: 'world', icon: 'block', name: '放置方块', usage: '/setblock <坐标> <方块>[状态]{NBT} [模式]',
    desc: '在指定坐标放置一个方块，可选择方块状态、方块实体 NBT 与替换模式。',
    render(pid) {
      const leg = V.isLegacy(pid), modes = [{ v: 'replace', l: 'replace · 替换' }, { v: 'destroy', l: 'destroy · 破坏掉落' }, { v: 'keep', l: 'keep · 仅空气' }];
      if (V.atLeast(pid, '26.3')) modes.push({ v: 'strict', l: 'strict · 严格' });
      return F.section('位置与方块', '', F.coords('pos', '目标坐标', ['~', '~', '~']) +
        F.grid(F.picker('block', 'block', '选择方块', 'minecraft:stone', { badge: MC.pickerRows('block').length.toLocaleString() + ' 种方块' }) + F.segment('mode', '放置模式', modes, 'replace'), 2) +
        (leg ? F.note('旧版 1.8 – 1.12 的 /setblock 使用方块数字数据值，这里仅生成基础形态，不附加方块状态。', 'info') :
          F.textarea('nbt', '方块实体 NBT（可选）', '', { mono: true, rows: 2, placeholder: '{Items:[],Lock:"locked"}', optional: true, help: '仅对箱子、告示牌、命令方块等方块实体有效；填写时请包含花括号。' })), { icon: 'block' }) +
        (leg ? '' : F.section('方块状态', '根据所选方块自动列出全部可用状态。', `<div id="bs-box" data-source="block" class="bs-box"></div>`, { icon: 'layers' }));
    },
    afterRender(rootEl) { if (rootEl.querySelector('#bs-box')) bindBS(rootEl); },
    build(pid) {
      const pos = coords('pos', '~ ~ ~'), block = C.block(val('block', 'minecraft:stone') || 'minecraft:stone', pid), mode = val('mode', 'replace');
      const leg = V.isLegacy(pid);
      if (!V.atLeast(pid, '1.13')) {
        let nbt = val('nbt', ''); if (nbt && !nbt.startsWith('{')) nbt = '{' + nbt + '}';
        return `/setblock ${pos} ${block} 0 ${mode}${nbt ? ' ' + nbt : ''}`;
      }
      const st = readBS(MC.form.root()), nbt = val('nbt', '');
      return `/setblock ${pos} ${block}${st}${nbt ? nbt.replace(/^([^{])/, '{$1') : ''} ${mode}`.replace(' {', ' {');
    }
  });

  // ══════════ /fill ══════════
  MC.defCmd({
    id: 'fill', cat: 'world', icon: 'layers', name: '填充区域', usage: '/fill <起点> <终点> <方块>[状态] [模式]',
    desc: '用同一种方块填满长方体区域，也可只替换外框、挖空内部或按方块过滤替换。',
    render(pid) {
      const leg = V.isLegacy(pid);
      const modes = [{ v: 'replace', l: 'replace · 全部替换' }, { v: 'replace_filter', l: 'replace + 过滤方块' }, { v: 'hollow', l: 'hollow · 空心' }, { v: 'outline', l: 'outline · 外框' }, { v: 'destroy', l: 'destroy · 破坏掉落' }, { v: 'keep', l: 'keep · 仅空气' }];
      if (V.atLeast(pid, '26.3')) modes.push({ v: 'strict', l: 'strict' });
      return F.section('区域范围', '起点与终点构成一个包含边界的立方体。', F.grid(F.coords('from', '起点', ['~', '~', '~']) + F.coords('to', '终点', ['~', '~', '~']), 2) +
        `<div class="quick-chips"><span>快速填充</span><button type="button" class="chip" data-quick-coords="from:to" data-fill="~-3 ~-1 ~-3 | ~3 ~3 ~3">10×5×7 区域</button></div>`, { icon: 'block' }) +
        F.section('填充内容与模式', '', F.grid(F.picker('block', 'block', '填充方块', 'minecraft:stone_bricks') + F.segment('mode', '填充模式', modes, 'replace'), 2) +
          (V.atLeast(pid, '1.14') ? F.picker('block', 'filter', '过滤方块（仅“replace + 过滤”模式使用）', '', { optional: true, help: '只替换该方块，例如 minecraft:stone。' }) : ''), { icon: 'layers' }) +
        (leg ? '' : F.section('方块状态', '按所选填充方块配置状态；旧版本会自动忽略状态。', `<div id="bs-box" data-source="block" class="bs-box"></div>`, { icon: 'sliders' }));
    },
    afterRender(rootEl) { if (rootEl.querySelector('#bs-box')) bindBS(rootEl); },
    build(pid) {
      const from = coords('from', '~ ~ ~'), to = coords('to', '~ ~ ~'), mode = val('mode', 'replace');
      const rawBlock = val('block', 'minecraft:stone_bricks') || 'minecraft:stone_bricks';
      const block = C.block(rawBlock, pid);
      if (!V.atLeast(pid, '1.13')) return `/fill ${from} ${to} ${block} 0 ${mode === 'replace_filter' ? 'replace' : mode}`;
      const st = readBS(MC.form.root());
      if (mode === 'replace_filter') { const f = val('filter', ''); if (f) return `/fill ${from} ${to} ${block}${st} replace ${f}`; }
      return `/fill ${from} ${to} ${block}${st} ${mode === 'replace_filter' ? 'replace' : mode}`;
    }
  });

  // ══════════ /clone ══════════
  MC.defCmd({
    id: 'clone', cat: 'world', icon: 'copy', name: '克隆区域', usage: '/clone <起点> <终点> <目标> [模式]',
    desc: '复制一个区域到新的位置，可设置遮罩、过滤方块以及是否移动源区域。',
    render(pid) {
      return F.section('源区域与目标', '', F.grid(F.coords('begin', '源区域起点', ['~-2', '~', '~-2']) + F.coords('end', '源区域终点', ['~2', '~4', '~2']), 2) +
        F.coords('dest', '目标起点（最小角坐标）', ['~6', '~', '~'], { help: '目标区域不能与源区域重叠；确实需要重叠时，把下方“源区域处理”改为 force 或 move。' }), { icon: 'copy' }) +
        F.section('复制模式', '', F.grid(F.segment('mode', '方块筛选', [{ v: 'replace', l: 'replace · 全部复制' }, { v: 'masked', l: 'masked · 仅复制非空气' }, { v: 'filtered', l: 'filtered · 指定方块' }], 'replace') +
          F.segment('movement', '源区域处理', [{ v: 'normal', l: 'normal · 保留' }, { v: 'force', l: 'force · 强制重叠' }, { v: 'move', l: 'move · 移动' }], 'normal'), 2) +
          F.picker('block', 'filter', '过滤方块（filtered 模式）', 'minecraft:stone', { optional: true }), { icon: 'layers' });
    },
    build(pid) {
      const b = coords('begin', '~-2 ~ ~-2'), e = coords('end', '~2 ~4 ~2'), d = coords('dest', '~6 ~ ~');
      const mode = val('mode', 'replace'), mv = val('movement', 'normal'), suffix = mv === 'normal' ? '' : ' ' + mv;
      if (!V.atLeast(pid, '1.13')) {
        if (mode === 'replace') return `/clone ${b} ${e} ${d} replace${suffix}`;
        if (mode === 'masked') return `/clone ${b} ${e} ${d} masked${suffix}`;
        const f = C.block(val('filter', 'minecraft:stone') || 'minecraft:stone', pid); return `/clone ${b} ${e} ${d} filtered ${f}${suffix}`;
      }
      if (mode === 'filtered') {
        const f = val('filter', 'minecraft:stone') || 'minecraft:stone';
        return `/clone ${b} ${e} ${d} filtered ${f}${suffix}`;
      }
      return `/clone ${b} ${e} ${d} ${mode}${suffix}`;
    }
  });

  // ══════════ /fillbiome ══════════
  MC.defCmd({
    id: 'fillbiome', cat: 'world', icon: 'leaf', name: '填充群系', usage: '/fillbiome <起点> <终点> <群系> [replace <群系>]',
    desc: '把指定区域内的生物群系替换为目标群系，可只替换某一种群系。',
    render(pid) {
      return F.section('群系区域', '', F.grid(F.coords('from', '起点', ['~-16', '~-8', '~-16']) + F.coords('to', '终点', ['~16', '~24', '~16']), 2) +
        F.grid(F.picker('biome', 'biome', '目标群系', 'minecraft:plains', { badge: MC.pickerRows('biome').length + ' 种群系' }) + F.text('filter', '仅替换此群系 / 标签（可选）', '', { optional: true, mono: true, placeholder: 'minecraft:forest 或 #minecraft:is_overworld', help: '留空表示替换区域内全部群系，对应 replace 子指令。' }), 2), { icon: 'leaf' });
    },
    build(pid) {
      const from = coords('from', '~-16 ~-8 ~-16'), to = coords('to', '~16 ~24 ~16'), biome = val('biome', 'minecraft:plains') || 'minecraft:plains', filter = val('filter', '');
      if (V.atLeast(pid, '1.21.5') && filter) return `/fillbiome ${from} ${to} ${biome} replace ${filter}`;
      return `/fillbiome ${from} ${to} ${biome}${filter ? ' replace ' + filter : ''}`;
    }
  });

  // ══════════ /place 结构生成 ══════════
  MC.defCmd({
    id: 'place', cat: 'world', icon: 'map', name: '生成结构 / 地物', usage: '/place structure <结构> [坐标]',
    desc: '在指定位置生成结构、地物、模板或拼图。结构列表含 52 个 26.4.1 注册项（村庄、试炼密室、废弃营地等）。',
    render(pid) {
      return F.section('生成类型', '', F.segment('ptype', '类型', [{ v: 'structure', l: 'structure · 结构' }, { v: 'feature', l: 'feature · 地物' }, { v: 'template', l: 'template · 模板' }, { v: 'jigsaw', l: 'jigsaw · 拼图' }], 'structure') +
        F.picker('structure', 'structure', '选择结构', 'minecraft:village_plains', { badge: MC.pickerRows('structure').length + ' 种' }) +
        F.text('feature', 'feature 地物 ID（feature 类型）', 'minecraft:oak', { optional: true, mono: true, placeholder: 'minecraft:oak' }) +
        F.text('template', 'template 模板 ID（template 类型）', 'minecraft:village/plains/houses/plains_small_house_1', { optional: true, mono: true }) +
        F.select('rotation', 'template 旋转', [{ v: 'none', l: 'none' }, { v: 'clockwise_90', l: 'clockwise_90' }, { v: 'clockwise_180', l: 'clockwise_180' }, { v: 'counterclockwise_90', l: 'counterclockwise_90' }], 'none') +
        F.select('mirror', 'template 镜像', [{ v: 'none', l: 'none' }, { v: 'left_right', l: 'left_right' }, { v: 'front_back', l: 'front_back' }], 'none') +
        F.text('pool', 'jigsaw 模板池 ID', 'minecraft:village/plains/town_centers', { optional: true, mono: true }) +
        F.text('jtarget', 'jigsaw 目标池名（target，资源位置）', 'minecraft:street', { optional: true, mono: true, help: 'jigsaw 连接用的目标池命名空间 ID（resource_location），不是坐标。' }) +
        F.grid(F.coords('pos', '生成坐标', ['~', '~', '~']) +
          F.text('depth', 'jigsaw 最大深度', '6', { mono: true, optional: true }), 2), { icon: 'map' });
    },
    afterRender(rootEl) {
      const q = n => rootEl.querySelector('[name="' + n + '"]');
      const show = (name, yes) => { const e = q(name), f = e && e.closest('.field'); if (f) f.classList.toggle('hidden', !yes); };
      const sync = () => {
        const t = q('ptype') ? q('ptype').value : 'structure';
        show('structure', t === 'structure');
        show('feature', t === 'feature');
        show('template', t === 'template');
        show('rotation', t === 'template');
        show('mirror', t === 'template');
        show('pool', t === 'jigsaw');
        show('jtarget', t === 'jigsaw');
        show('depth', t === 'jigsaw');
      };
      ['ptype'].forEach(n => { const e = q(n); if (e) { e.addEventListener('change', sync); e.addEventListener('input', sync); } });
      sync();
    },
    build(pid) {
      const type = val('ptype', 'structure'), pos = coords('pos', '~ ~ ~');
      if (type === 'structure') return `/place structure ${val('structure', 'minecraft:village_plains') || 'minecraft:village_plains'} ${pos}`;
      if (type === 'feature') return `/place feature ${val('feature', 'minecraft:oak') || 'minecraft:oak'} ${pos}`;
      if (type === 'template') {
        const rot = val('rotation', 'none') || 'none', mir = val('mirror', 'none') || 'none';
        return `/place template ${val('template', 'minecraft:village/plains/houses/plains_small_house_1')} ${pos} ${rot} ${mir}`;
      }
      const depth = val('depth', '6') || '6';
      return `/place jigsaw ${val('pool', 'minecraft:village/plains/town_centers')} ${val('jtarget', 'minecraft:street') || 'minecraft:street'} ${depth} ${pos}`;
    }
  });

  // ══════════ /locate ══════════
  MC.defCmd({
    id: 'locate', cat: 'world', icon: 'compass', name: '定位结构 / 群系', usage: '/locate structure <结构>',
    desc: '查找最近的结构、群系或兴趣点并返回坐标。1.14–1.18 使用 /locate <结构>；1.19+ 拆分为三个子指令。',
    render(pid) {
      if (V.isLegacy(pid) || V.before(pid, '1.14')) {
        const opts13 = [{ v: 'Village', l: 'Village · 村庄' }, { v: 'Temple', l: 'Temple · 神庙（含沙漠神殿、丛林神庙、女巫小屋、雪屋）' }, { v: 'Stronghold', l: 'Stronghold · 要塞' }, { v: 'Fortress', l: 'Fortress · 下界要塞' }, { v: 'Monument', l: 'Monument · 海底神殿' }, { v: 'Mansion', l: 'Mansion · 林地府邸' }, { v: 'EndCity', l: 'EndCity · 末地城' }];
        // 1.13 起 Temple 拆分为 Desert_Pyramid / Jungle_Pyramid / Swamp_Hut / Igloo，不再接受 Temple（已从 1.13 服务端 jar 核对）
        const opts = V.isLegacy(pid) ? opts13 : [
          { v: 'Village', l: 'Village · 村庄' }, { v: 'Desert_Pyramid', l: 'Desert_Pyramid · 沙漠神殿' },
          { v: 'Jungle_Pyramid', l: 'Jungle_Pyramid · 丛林神庙' }, { v: 'Swamp_Hut', l: 'Swamp_Hut · 女巫小屋' },
          { v: 'Igloo', l: 'Igloo · 雪屋' }, { v: 'Stronghold', l: 'Stronghold · 要塞' },
          { v: 'Fortress', l: 'Fortress · 下界要塞' }, { v: 'Monument', l: 'Monument · 海底神殿' },
          { v: 'Mansion', l: 'Mansion · 林地府邸' }, { v: 'EndCity', l: 'EndCity · 末地城' },
          { v: 'Ocean_Ruin', l: 'Ocean_Ruin · 海底废墟' }, { v: 'Shipwreck', l: 'Shipwreck · 沉船' },
          { v: 'Buried_Treasure', l: 'Buried_Treasure · 埋藏的宝藏' }
        ];
        return F.section(V.isLegacy(pid) ? '定位结构（旧版）' : '定位结构（1.13）', '1.11 – 1.13 的 /locate 直接跟固定的结构类型名（区分大小写），此时还没有 /locate biome 与 /locate structure。', F.select('locClassic', '结构类型', opts, 'Village'), { icon: 'compass' });
      }
      if (V.before(pid, '1.16')) {
        return F.section('定位结构（1.14 – 1.15）', '1.14 起神庙拆分为具体结构名，并新增掠夺者前哨站等；/locate 仍直接跟结构类型名。', F.select('locClassic', '结构类型', [{ v: 'Village', l: 'Village · 村庄' }, { v: 'Pillager_Outpost', l: 'Pillager_Outpost · 掠夺者前哨站' }, { v: 'Ocean_Ruin', l: 'Ocean_Ruin · 海底废墟' }, { v: 'Shipwreck', l: 'Shipwreck · 沉船' }, { v: 'Buried_Treasure', l: 'Buried_Treasure · 埋藏的宝藏' }, { v: 'Igloo', l: 'Igloo · 雪屋' }, { v: 'Desert_Pyramid', l: 'Desert_Pyramid · 沙漠神殿' }, { v: 'Jungle_Pyramid', l: 'Jungle_Pyramid · 丛林神庙' }, { v: 'Swamp_Hut', l: 'Swamp_Hut · 沼泽小屋' }, { v: 'Stronghold', l: 'Stronghold · 要塞' }, { v: 'Fortress', l: 'Fortress · 下界要塞' }, { v: 'Monument', l: 'Monument · 海底神殿' }, { v: 'Mansion', l: 'Mansion · 林地府邸' }, { v: 'EndCity', l: 'EndCity · 末地城' }], 'Village'), { icon: 'compass' });
      }
      if (V.before(pid, '1.18.2')) {
        return F.section('定位结构（1.16 – 1.18.1）', '1.16 起 /locate 改为小写结构 ID，且不接受 minecraft: 命名空间前缀（1.18.2 才支持命名空间 ID）。', F.select('loc116', '结构 ID', [{ v: 'village', l: 'village · 村庄' }, { v: 'pillager_outpost', l: 'pillager_outpost · 掠夺者前哨站' }, { v: 'ocean_ruin', l: 'ocean_ruin · 海底废墟' }, { v: 'shipwreck', l: 'shipwreck · 沉船' }, { v: 'buried_treasure', l: 'buried_treasure · 埋藏的宝藏' }, { v: 'igloo', l: 'igloo · 雪屋' }, { v: 'desert_pyramid', l: 'desert_pyramid · 沙漠神殿' }, { v: 'jungle_pyramid', l: 'jungle_pyramid · 丛林神庙' }, { v: 'swamp_hut', l: 'swamp_hut · 沼泽小屋' }, { v: 'stronghold', l: 'stronghold · 要塞' }, { v: 'fortress', l: 'fortress · 下界要塞' }, { v: 'bastion_remnant', l: 'bastion_remnant · 堡垒遗迹' }, { v: 'ruined_portal', l: 'ruined_portal · 废弃传送门（1.16.2+）' }, { v: 'monument', l: 'monument · 海底神殿' }, { v: 'mansion', l: 'mansion · 林地府邸' }, { v: 'end_city', l: 'end_city · 末地城' }], 'village'), { icon: 'compass' });
      }
      const modern = V.atLeast(pid, '1.19');
      return F.section('定位目标', '', (modern ? F.segment('ltype', '定位类型', [{ v: 'structure', l: '结构 structure' }, { v: 'biome', l: '群系 biome' }, { v: 'poi', l: '兴趣点 poi' }], 'structure') : F.note('该版本使用旧语法 <code>/locate &lt;结构&gt;</code>，只支持定位结构；群系定位请使用 1.16–1.18.2 的“定位群系”指令。', 'info')) +
        F.picker('structure', 'structure', '选择结构', 'minecraft:village_plains') +
        (modern ? F.picker('biome', 'biome', '选择群系（biome 类型）', 'minecraft:plains') + F.text('poi', '兴趣点 ID（poi 类型）', 'minecraft:meeting', { mono: true, optional: true }) : ''), { icon: 'compass' });
    },
    build(pid) {
      if (V.isLegacy(pid) || V.before(pid, '1.16')) return `/locate ${val('locClassic', 'Village') || 'Village'}`;
      if (V.before(pid, '1.18.2')) return `/locate ${val('loc116', 'village') || 'village'}`;
      if (!V.atLeast(pid, '1.19')) return `/locate ${val('structure', 'minecraft:village_plains') || 'minecraft:village_plains'}`;
      const t = val('ltype', 'structure');
      if (t === 'biome') return `/locate biome ${val('biome', 'minecraft:plains') || 'minecraft:plains'}`;
      if (t === 'poi') return `/locate poi ${val('poi', 'minecraft:meeting') || 'minecraft:meeting'}`;
      return `/locate structure ${val('structure', 'minecraft:village_plains') || 'minecraft:village_plains'}`;
    }
  });
  MC.defCmd({
    id: 'locatebiome', cat: 'world', icon: 'leaf', name: '定位群系（旧版）', usage: '/locatebiome <群系>', since: '1.16', removed: '1.19',
    desc: '1.16 – 1.18.2 的群系定位指令，1.19 起并入 /locate biome。',
    render() { return F.section('定位群系', '', F.picker('biome', 'biome', '选择群系', 'minecraft:plains'), { icon: 'leaf' }); },
    build() { return `/locatebiome ${val('biome', 'minecraft:plains') || 'minecraft:plains'}`; }
  });
  MC.defCmd({
    id: 'placefeature', cat: 'world', icon: 'map', name: '生成地物（旧版）', usage: '/placefeature <地物> [坐标]', since: '1.18.2', removed: '1.19',
    desc: '1.18.2 的地物生成指令，1.19 起由 /place feature 取代。',
    render() { return F.section('生成地物', '', F.text('feature', '地物 ID', 'minecraft:oak', { mono: true }) + F.coords('pos', '坐标', ['~', '~', '~']), { icon: 'map' }); },
    build() { return `/placefeature ${val('feature', 'minecraft:oak') || 'minecraft:oak'} ${coords('pos', '~ ~ ~')}`; }
  });
  MC.defCmd({
    id: 'replaceitem', cat: 'item', icon: 'box', name: '替换物品栏（旧版）', usage: '/replaceitem entity <目标> <槽位> <物品> [数量]', since: '1.8', removed: '1.17',
    desc: '1.8 – 1.16.5 的物品栏替换指令；1.8 – 1.12.2 用 slot.container.0 等槽位写法，1.13 起用 weapon.mainhand 等名称；1.17 起由 /item replace 取代。',
    render(pid) {
      const oldSlot = V.before(pid, '1.13');
      return F.section('替换物品栏', oldSlot ? '1.8 – 1.12.2 的槽位必须写成 slot.<类型>.<编号>；weapon.mainhand 是 1.13 才加入的。' : '', F.grid(F.segment('rtype', '目标类型', [{ v: 'entity', l: 'entity · 实体' }, { v: 'block', l: 'block · 方块（容器）' }], 'entity') +
        F.text('target', '实体选择器 / 方块坐标', V.selfSel(pid), { mono: true, help: 'entity 模式填选择器（@s 仅 1.12+），block 模式填坐标如 ~ ~ ~。' }), 2) +
        F.grid(F.text('slot', '槽位', oldSlot ? 'slot.container.0' : 'weapon.mainhand', oldSlot ? { mono: true, help: '例如 slot.container.0、slot.hotbar.0、slot.inventory.0、slot.armor.head。' } : { mono: true, list: 'slot-list', help: '例如 weapon.mainhand、armor.head、inventory.0、container.0。' }) +
          F.picker('item', 'item', '物品', 'minecraft:diamond_sword'), 2) +
        F.number('count', '数量', 1, { min: 1, max: 64 }), { icon: 'box' });
    },
    build(pid) {
      const dftSlot = V.before(pid, '1.13') ? 'slot.container.0' : 'weapon.mainhand';
      return `/replaceitem ${val('rtype', 'entity')} ${val('target', V.selfSel(pid))} ${val('slot', dftSlot)} ${val('item', 'minecraft:diamond_sword')} ${Math.max(1, Math.min(64, Math.floor(Number(val('count', '1')) || 1)))}`;
    }
  });

  // ══════════ /time ══════════
  MC.defCmd({
    id: 'time', cat: 'world', icon: 'clock', name: '时间', usage: '/time set day', desc: '设置、增加或查询世界时间；26.1+ 支持独立世界时钟的暂停、恢复与速率。',
    render(pid) {
      const clocked = V.atLeast(pid, '26.1'), leg = V.isLegacy(pid);
      if (leg) {
        if (pid === 'legacy-1.0') {
          return F.section('旧版时间（1.0 – 1.2.5）', '1.2.5 及更早的 /time 只接受数字刻数（0–24000），不支持 day / night 关键字。', F.grid(
            F.segment('action', '操作', [{ v: 'set', l: 'set · 设置' }, { v: 'add', l: 'add · 增加' }], 'set') +
            F.number('value', '刻数 / 增量', 1000, { min: 0, max: 24000 }), 2), { icon: 'clock' });
        }
        const acts = [{ v: 'set', l: 'set · 设置' }, { v: 'add', l: 'add · 增加' }];
        if (V.atLeast(pid, 'legacy-1.8')) acts.push({ v: 'query', l: 'query · 查询' }); // 1.8 14w29a 加入
        const qTypes = [{ v: 'daytime', l: 'daytime · 当天时间' }, { v: 'gametime', l: 'gametime · 世界总刻数' }];
        if (V.atLeast(pid, 'legacy-1.9')) qTypes.push({ v: 'day', l: 'day · 已过天数' }); // 1.9 15w49b 加入
        return F.section(V.before(pid, 'legacy-1.7') ? '旧版时间（1.3 – 1.6）' : '旧版时间（1.7 – 1.12）', (V.before(pid, 'legacy-1.7') ? '1.3 – 1.6 的 day = 0 刻、night = 12500 刻；' : '1.7 起 day = 1000 刻、night = 13000 刻；') + '/time set <day|night|数字> 或 /time add <刻>；1.8 起支持 /time query。', F.grid(
          F.segment('action', '操作', acts, 'set') +
          F.select('marker', '时间', [{ v: 'day', l: 'day · 白天' }, { v: 'night', l: 'night · 夜晚' }, { v: 'number', l: '指定刻数（0–24000）' }], 'day'), 2) +
          F.grid(F.number('value', '刻数 / 增量', 1000, { min: 0, max: 24000 }) +
            (V.atLeast(pid, 'legacy-1.8') ? F.select('qLegacy', 'query 目标', qTypes, 'daytime') : ''), 2), { icon: 'clock' });
      }
      const actions = [{ v: 'set', l: 'set · 设置' }, { v: 'add', l: 'add · 增加' }, { v: 'query', l: 'query · 查询' }];
      if (clocked) actions.push({ v: 'pause', l: 'pause · 暂停' }, { v: 'resume', l: 'resume · 恢复' }, { v: 'rate', l: 'rate · 速率' });
      return F.section('时间操作', '', F.segment('action', '操作', actions, 'set') +
        (clocked ? F.text('clock', '世界时钟 ID（可选）', '', { optional: true, mono: true, placeholder: 'minecraft:overworld', help: '留空使用当前维度默认时钟；填写后输出 /time of <时钟> …。' }) : '') +
        F.grid(F.select('setMode', 'set 方式', [{ v: 'marker', l: '时间标记（day / noon / night / midnight）' }, { v: 'value', l: '指定刻数（0 – 24000）' }], 'marker') +
          F.select('marker', '时间标记', [{ v: 'day', l: 'day · 1000 刻' }, { v: 'noon', l: 'noon · 6000 刻' }, { v: 'night', l: 'night · 13000 刻' }, { v: 'midnight', l: 'midnight · 18000 刻' }], 'day'), 2) +
        F.grid(F.number('value', '刻数 / 增量', 1000, { min: 0, max: 24000 }) +
          (clocked ? F.select('queryType', 'query 目标', [{ v: 'gametime', l: 'gametime · 世界总刻数' }, { v: 'time', l: 'time · 当前时钟刻数' }], 'gametime') :
            F.select('queryType', 'query 目标', [{ v: 'daytime', l: 'daytime · 当天时间（0–24000）' }, { v: 'day', l: 'day · 已过天数' }, { v: 'gametime', l: 'gametime · 世界总刻数' }], 'daytime')), 2) +
        F.number('rate', 'rate · 时间流速倍数', 1, { min: 0.00001, max: 1000, step: 0.1 }), { icon: 'clock' });
    },
    build(pid) {
      const action = val('action', 'set');
      if (V.isLegacy(pid)) {
        if (action === 'add') return `/time add ${Math.max(0, Math.floor(Number(val('value', '1000')) || 0))}`;
        if (action === 'query' && V.atLeast(pid, 'legacy-1.8')) return `/time query ${val('qLegacy', 'daytime')}`;
        const m = val('marker', 'day');
        const num = Math.max(0, Math.floor(Number(val('value', '1000')) || 0));
        return `/time set ${pid === 'legacy-1.0' || m === 'number' ? num : m}`;
      }
      const clocked = V.atLeast(pid, '26.1'), clock = clocked ? val('clock', '') : '';
      const pre = clock ? `/time of ${clock}` : '/time';
      if (action === 'set') {
        const v = val('setMode', 'marker') === 'marker' ? val('marker', 'day') : String(Math.max(0, Math.min(24000, Math.floor(Number(val('value', '1000')) || 0))));
        return `${pre} set ${v}`;
      }
      if (action === 'add') return `${pre} add ${Math.max(0, Math.floor(Number(val('value', '1000')) || 0))}`;
      if (action === 'query') return `${pre} query ${val('queryType', clocked ? 'gametime' : 'daytime')}`;
      if (action === 'rate') return `${pre} rate ${Math.min(1000, Math.max(0.00001, Number(val('rate', '1')) || 1))}`;
      return `${pre} ${action}`;
    }
  });

  // ══════════ /weather ══════════
  MC.defCmd({
    id: 'weather', cat: 'world', icon: 'cloud', name: '天气', usage: '/weather <clear|rain|thunder> [持续时间]',
    desc: '切换世界的天气，可选设置持续时间（刻）。',
    render(pid) {
      const modern = V.atLeast(pid, '1.19.4');
      return F.section('天气' + (modern ? '' : '（旧版：持续时间单位为秒）'), '', F.segment('wtype', '天气类型', [{ v: 'clear', l: 'clear · 晴天' }, { v: 'rain', l: 'rain · 下雨' }, { v: 'thunder', l: 'thunder · 雷暴' }], 'clear') +
        F.text('duration', modern ? '持续时间（刻，可选）' : '持续时间（秒，可选）', '', { optional: true, mono: true, placeholder: modern ? '例如 6000 或 300s（留空使用默认）' : '例如 300（秒，留空使用默认）', help: modern ? '填数字或带单位时间，如 6000、300s。' : '1.19.4 之前 duration 为整数秒；填 0 会立即停止当前天气。' }), { icon: 'cloud' });
    },
    build(pid) {
      const d = val('duration', '');
      if (!V.atLeast(pid, '1.19.4') && d) {
        const n = Math.max(0, Math.floor(Number(d.replace(/s$/i, '')) || 0));
        return `/weather ${val('wtype', 'clear')} ${n}`;
      }
      return `/weather ${val('wtype', 'clear')}${d ? ' ' + d : ''}`;
    }
  });

  // ══════════ /gamerule ══════════
  const INT_RULES = new Set(['maxEntityCramming','max_entity_cramming','randomTickSpeed','random_tick_speed','spawnRadius','spawn_radius','spawnChunkRadius','respawn_radius','playersSleepingPercentage','players_sleeping_percentage','playersNetherPortalCreativeDelay','players_nether_portal_creative_delay','playersNetherPortalDefaultDelay','players_nether_portal_default_delay','fire_spread_radius_around_player','max_block_modifications','max_command_forks','max_command_fork_count','max_command_sequence_length','maxCommandChainLength','maxCommandForkCount','minecartMaxSpeed','max_minecart_speed','snowAccumulationHeight','max_snow_accumulation_height','commandModificationBlockLimit']);
  const isIntRule = n => INT_RULES.has(String(n || '').replace(/^minecraft:/, ''));
  const intRuleDef = n => (/randomTick/i.test(n) ? '3' : '1');
  const GR_KEYS = ['1.14','1.15','1.16','1.17','1.18','1.19','1.19.3','1.19.4','1.20','1.20.2','1.20.3','1.20.5','1.21','1.21.2','1.21.4','1.21.5','1.21.6','1.21.9','1.21.11','26.1','26.2','26.3','26.4'];
  MC.defCmd({
    id: 'gamerule', cat: 'world', icon: 'sliders', name: '游戏规则', usage: '/gamerule <规则> <值>',
    desc: '查看或修改世界规则。规则名称随版本变化：1.21.11 前为 camelCase，之后为 snake_case；列表按当前版本自动切换。',
    render(pid) {
      if (V.before(pid, '1.14')) {
        return F.section('游戏规则（旧版）', '1.13 及更早版本请填写规则名与值；规则名称区分大小写（如 keepInventory、doFireTick）。1.4.2 – 1.7.10 只有 7 条规则（commandBlockOutput、doFireTick、doMobLoot、doMobSpawning、doTileDrops、keepInventory、mobGriefing），1.8 起逐步增加。', F.grid(
          F.text('ruleOld', '规则名', 'keepInventory', { mono: true }) +
          F.text('value', '值', 'false', { mono: true }), 2), { icon: 'sliders' });
      }
      let key = GR_KEYS[0]; GR_KEYS.forEach(k => { if (V.atLeast(pid, k)) key = k; });
      const rules = (MC.gamerulesByProfile && MC.gamerulesByProfile[key]) || [];
      const names = rules.map(r => r[0]);
      const prefer = ['keep_inventory','keepInventory','show_advancement_messages','showAdvancementMessages','announceAdvancements'];
      let def = names.find(n => prefer.indexOf(n) >= 0) || names[0] || 'keepInventory';
      const opts = rules.map(r => ({ v: r[0], l: `${r[0]}  ·  ${r[1]}${r[2] !== undefined && r[2] !== null ? ' ≥ ' + r[2] : ''}${r[3] !== undefined && r[3] !== null ? ' ≤ ' + r[3] : ''}` }));
      const changed = V.atLeast(pid, '1.21.11');
      return F.section('选择游戏规则', `${key} 共 ${rules.length} 条可用规则。`, F.select('rule', '规则名称', opts, def) +
        F.text('value', '规则值', 'false', { mono: true, help: '布尔规则填 true / false；整数规则填数字（如 randomTickSpeed 填 3）。' }) +
        F.chips('常用规则', [{ l: '保留物品栏', v: changed ? 'keep_inventory' : 'keepInventory' }, { l: '生物破坏', v: changed ? 'mob_griefing' : 'mobGriefing' }, { l: '自然回血', v: changed ? 'natural_health_regeneration' : 'naturalRegeneration' }, { l: '死亡不掉落', v: changed ? 'keep_inventory' : 'keepInventory' }], 'rule_quick'),
        { icon: 'sliders' });
    },
    afterRender(rootEl) {
      const sel = rootEl.querySelector('[name="rule"]'), inp = rootEl.querySelector('[name="value"]');
      if (!sel || !inp || sel._grBound) return;
      sel._grBound = true;
      sel.addEventListener('change', () => { inp.value = isIntRule(sel.value) ? intRuleDef(sel.value) : 'true'; });
    },
    build(pid) {
      if (V.before(pid, '1.14')) {
        const name = val('ruleOld', 'keepInventory') || 'keepInventory', v = val('value', '') ;
        return `/gamerule ${name}${v === '' ? '' : ' ' + v}`; // 1.8+ 可只写规则名查询
      }
      const rn = val('rule', '');
      let v = val('value', 'false');
      if (isIntRule(rn) && !/^-?\d+$/.test(String(v).trim())) v = intRuleDef(rn);
      return `/gamerule ${rn} ${v === '' ? (isIntRule(rn) ? intRuleDef(rn) : 'false') : v}`;
    }
  });
})();
