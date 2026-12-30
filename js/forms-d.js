/* 表单 D：NBT、物品栏、execute、战利品、随机、计划与函数 */
(function () {
  const MC = window.MC, F = MC.F, C = MC.C, V = MC.versions;
  const { val, checked, coords, vec2 } = MC.form;
  const esc = F.esc;
  const int = (v, d = 0) => { const n = Math.floor(Number(v)); return Number.isFinite(n) ? n : d; };
  const float = (v, d = 0) => { const n = Number(v); return Number.isFinite(n) ? n : d; };
  const wrap = (s, l, r) => { s = String(s || '').trim(); if (!s) return ''; if (s.startsWith(l) && s.endsWith(r)) return s; return l + s.replace(new RegExp('^' + (l === '{' ? '\\{' : '\\[')), '').replace(new RegExp((r === '}' ? '\\}' : '\\]') + '$'), '') + r; };
  // /item modify：26.3 起内联修饰器键名由 function 改为 type；1.20.4 及更早不支持内联 SNBT，只收资源位置 ID
  const itemModDefault = pid => V.before(pid, '1.20.5') ? 'minecraft:example' : (V.atLeast(pid, '26.3') ? '{type:"minecraft:set_count",count:5}' : '{function:"minecraft:set_count",count:5}');
  MC.dataKindDefault = kind => kind === 'block' ? '~ ~ ~' : kind === 'storage' ? 'test:data' : '@s';
  // 切换 dtype/srcKind 或手动改错目标类型时的兜底：方块须为 3 维坐标，命令存储不能是选择器/坐标
  MC.dataFixTarget = (kind, raw) => {
    const d = MC.dataKindDefault(kind), t = String(raw || '').trim();
    if (!t) return d;
    if (kind === 'block') return (/^@/.test(t) || t.split(/\s+/).length !== 3) ? d : t;
    if (kind === 'storage') return (/^@/.test(t) || /[~^]/.test(t) || /\s/.test(t)) ? d : t;
    if (/^@/.test(t)) return t;
    return (/[\s~^]/.test(t) || t.indexOf(':') >= 0) ? d : t;
  };

  // ══════════ /item 物品栏编辑 ══════════
  MC.defCmd({
    id: 'item', cat: 'data', icon: 'box', name: '编辑物品栏', usage: '/item replace entity <目标> <槽位> with <物品> [数量]',
    desc: '直接替换或修改方块、实体的物品栏槽位，支持从其他容器复制或使用战利品修饰器。26.3+ 新增 fill / override。',
    render(pid) {
      const acts = [{ v: 'replace', l: 'replace · 替换' }, { v: 'modify', l: 'modify · 修饰' }];
      if (V.atLeast(pid, '26.3')) acts.push({ v: 'fill', l: 'fill · 循环填满' }, { v: 'override', l: 'override · 覆盖并清空多余' });
      const slots = ['weapon.mainhand','weapon.offhand','armor.head','armor.chest','armor.legs','armor.feet','inventory.0','hotbar.0','container.0','enderchest.0','horse.saddle'];
      return F.section('目标与槽位', '', F.segment('act', '操作', acts, 'replace') +
        F.grid(F.segment('targetType', '目标类型', [{ v: 'entity', l: 'entity · 实体' }, { v: 'block', l: 'block · 方块容器' }], 'entity') +
          F.text('target', '目标（实体选择器 / 方块坐标）', '@s', { mono: true, help: 'entity 填 @s、@a 或 UUID；block 填坐标，如 ~ ~ ~。' }), 2) +
        F.text('slot', '槽位 / slot source', 'weapon.mainhand', { mono: true, list: 'slot-list', help: '例如 weapon.mainhand、armor.chest、inventory.0、container.0；26.3+ 支持 slot source 表达式。' }), { icon: 'box' }) +
        F.section('替换 / 修饰内容', '',
          F.grid(F.select('source', '物品来源（replace / fill / override）', [{ v: 'with', l: 'with · 直接指定物品' }, { v: 'from_block', l: 'from block · 从方块槽位复制' }, { v: 'from_entity', l: 'from entity · 从实体槽位复制' }], 'with') +
            F.picker('item', 'item', '物品（with）', 'minecraft:diamond_sword'), 2) +
          F.grid(F.number('count', '物品数量（with）', 1, { min: 1, max: 6400 }) +
            F.text('srcTarget', '来源：方块坐标 / 实体选择器', '~ ~ ~', { mono: true, help: 'from_block 填坐标；from_entity 填选择器。' }), 2) +
          F.text('srcSlot', '来源槽位（from_*）', 'container.0', { mono: true, help: '来源容器或实体的槽位，如 container.0、weapon.mainhand。' }) +
          F.textarea('modifier', '战利品修饰器（modify 模式）', itemModDefault(pid), { mono: true, rows: 2, help: '26.3+ 内联修饰器用 <code>type</code>；1.20.5–26.2 用 <code>function</code>；1.20.4 及更早只收数据包修饰器 ID（如 <code>minecraft:example</code>）。也可直接填资源位置 ID 引用。' }), { icon: 'wand' });
    },
    afterRender(rootEl) {
      const tt = rootEl.querySelector('[name="targetType"]'), tg = rootEl.querySelector('[name="target"]');
      const src = rootEl.querySelector('[name="source"]'), st = rootEl.querySelector('[name="srcTarget"]');
      if (tt && tg) tt.addEventListener('change', () => { tg.value = tt.value === 'block' ? '~ ~ ~' : '@s'; });
      if (src && st) src.addEventListener('change', () => { if (src.value === 'from_block') st.value = '~ ~ ~'; else if (src.value === 'from_entity') st.value = '@s'; });
    },
    build(pid) {
      const act = val('act', 'replace'), tt = val('targetType', 'entity'), slot = val('slot', 'weapon.mainhand') || 'weapon.mainhand';
      let target = val('target', '@s') || '@s';
      if (tt === 'block' && /^@/.test(target.trim())) target = '~ ~ ~'; // 方块目标收到选择器默认值时回退坐标
      if (act === 'modify') {
        const modRaw = (val('modifier', '') || itemModDefault(pid)).trim();
        const mod = modRaw.startsWith('{') ? wrap(modRaw, '{', '}') : modRaw;
        return `/item modify ${tt} ${target} ${slot} ${mod}`;
      }
      const src = val('source', 'with');
      let tail;
      if (src === 'from_block') {
        let st = val('srcTarget', '~ ~ ~') || '~ ~ ~';
        if (/^@/.test(st.trim())) st = '~ ~ ~';
        tail = `from block ${st} ${val('srcSlot', 'container.0') || 'container.0'}`;
      }
      else if (src === 'from_entity') { let st = val('srcTarget', '@s') || '@s'; if (/\s/.test(st.trim())) st = '@s'; tail = `from entity ${st} ${val('srcSlot', 'weapon.mainhand') || 'weapon.mainhand'}`; }
      else tail = `with ${val('item', 'minecraft:diamond_sword') || 'minecraft:diamond_sword'} ${Math.max(1, int(val('count', '1'), 1))}`;
      return `/item ${act} ${tt} ${target} ${slot} ${tail}`;
    }
  });

  // ══════════ /data NBT 数据 ══════════
  MC.defCmd({
    id: 'data', cat: 'data', icon: 'chip', name: 'NBT 数据', usage: '/data get|merge|modify|remove <block|entity|storage> …',
    desc: '读取、合并、修改或删除方块实体、实体与命令存储中的 NBT 数据。',
    render(pid) {
      const ops = [{ v: 'set', l: 'set · 设为' }, { v: 'merge', l: 'merge · 合并' }, { v: 'append', l: 'append · 追加到列表' }, { v: 'prepend', l: 'prepend · 插入列表头部' }, { v: 'insert', l: 'insert · 插入到指定下标' }];
      // compute 是 26.3+ 才有的来源方式，不作为「修改方式」
      const srcOps = [{ v: 'value', l: 'value · 直接 SNBT 值' }, { v: 'from', l: 'from · 从其他目标复制' }, { v: 'string', l: 'string · 截取字符串' }];
      if (V.atLeast(pid, '26.3')) srcOps.push({ v: 'compute', l: 'compute · 计算值（26.3+）' });
      return F.section('操作对象', '', F.segment('act', '操作', [{ v: 'get', l: 'get · 读取' }, { v: 'merge', l: 'merge · 合并' }, { v: 'modify', l: 'modify · 修改' }, { v: 'remove', l: 'remove · 删除' }], 'get') +
        F.grid(F.segment('dtype', '数据类型', [{ v: 'block', l: 'block · 方块实体' }, { v: 'entity', l: 'entity · 实体' }, { v: 'storage', l: 'storage · 命令存储' }], 'entity') +
          F.text('target', '目标', '@s', { mono: true, help: 'block 填坐标（~ ~ ~）；entity 填选择器（@s / @e[type=chest_minecart,limit=1]）；storage 填命名空间 ID（如 test:data）。' }), 2) +
        F.grid(F.text('path', 'NBT 路径', 'Pos', { mono: true, placeholder: '例如 Pos、Inventory[0].Count、foo.bar', help: 'modify / remove 必填；get 可留空读取全部。' }) +
          F.number('scale', '数值倍率（get，可选）', 1, { min: 0, max: 2147483647, step: 0.1, help: '仅当路径结果为数字时有效；为 1 时省略。' }), 2), { icon: 'chip' }) +
        F.section('实体专属路径（可选）', '选择实体类型后，可从该实体的专属 NBT 字段中挑一个填入路径；点字段右侧的 &gt; 查看用途说明。',
          F.picker('entity', 'entType', '实体类型（用于路径补全）', 'minecraft:zombie', { optional: true, badge: MC.pickerRows('entity').length + ' 种实体' }) +
          `<div id="entpath-box" class="entf-box"></div>`, { icon: 'layers' }) +
        F.section('写入与修改', '根据操作填写对应字段：merge 填 NBT；modify 先选修改方式，再选值来源（value / from / string），两者是「操作 + 来源」的层级关系，可组合使用。',
          F.textarea('nbt', 'NBT 复合标签（merge）', V.atLeast(pid, '1.21.5') ? "{CustomName:{text:'宝箱'}}" : '{CustomName:\'{"text":"宝箱"}\'}', { mono: true, rows: 2, placeholder: '{foo:1,bar:"text"}', help: V.atLeast(pid, '1.21.5') ? '1.21.5+ 的文本组件为结构化 SNBT，不再写 JSON 字符串。' : '1.21.4 及更早的 CustomName 为 JSON 文本组件字符串。' }) +
          F.grid(F.select('mop', 'modify 方式', ops, 'set') +
            F.number('index', 'insert 下标', 0, { min: 0, max: 2147483647, step: 1, help: '仅 insert 方式使用。' }), 2) +
          F.grid(F.select('source', 'modify 值来源', srcOps, 'value', { help: 'value = 直接给一个 SNBT 值；from = 从另一个目标复制；string = 从另一个目标截取一段字符串。' }) +
            F.text('value', '值（value 方式）', '5', { mono: true, help: '仅 value 方式使用：填 SNBT，如 5、"text"、{a:1}。' }), 2) +
          F.grid(F.select('srcKind', 'from 来源类型', [{ v: 'block', l: 'block · 方块' }, { v: 'entity', l: 'entity · 实体' }, { v: 'storage', l: 'storage · 命令存储' }], 'entity') +
            F.text('srcTarget', 'from 目标', '@s', { mono: true, help: 'block 填坐标（~ ~ ~）；entity 填实体选择器（@s / @e[...]）；storage 填存储 ID（test:data）。' }), 2) +
          F.grid(F.text('srcPath', '来源路径（from / string）', 'Pos', { mono: true, optional: true, help: 'from 方式可留空（取整个来源）；string 方式必填。' }) +
            F.number('srcStart', 'string 起始位置', 0, { min: 0, max: 2147483647, step: 1, help: '仅 string 方式使用。' }) +
            F.number('srcEnd', 'string 结束位置', 3, { min: 0, max: 2147483647, step: 1, help: '仅 string 方式使用。' }), 3), { icon: 'wand' });
    },
    afterRender(rootEl) {
      // 按操作类型 / 值来源切换字段显隐：只留当前会用到的输入
      const q = n => rootEl.querySelector('[name="' + n + '"]');
      const fieldOf = n => { const e = q(n); return e ? e.closest('.field') : null; };
      const toggle = (name, show) => { const f = fieldOf(name); if (f) f.classList.toggle('hidden', !show); };
      const sync = () => {
        const act = q('act') ? q('act').value : 'get';
        const isMod = act === 'modify';
        const src = q('source') ? q('source').value : 'value';
        // 操作专属字段
        toggle('scale', act === 'get');
        toggle('nbt', act === 'merge');
        toggle('mop', isMod); toggle('index', isMod && (q('mop') && q('mop').value === 'insert'));
        toggle('source', isMod);
        toggle('value', isMod && src === 'value');
        toggle('srcKind', isMod && (src === 'from' || src === 'string'));
        toggle('srcTarget', isMod && (src === 'from' || src === 'string'));
        toggle('srcPath', isMod && (src === 'from' || src === 'string'));
        toggle('srcStart', isMod && src === 'string');
        toggle('srcEnd', isMod && src === 'string');
      };
      ['act', 'mop', 'source'].forEach(n => { const e = q(n); if (e) { e.addEventListener('change', sync); e.addEventListener('input', sync); } });
      const dtype = q('dtype'), target = q('target'), srcKind = q('srcKind'), srcTarget = q('srcTarget');
      if (dtype && target) {
        const onDtype = () => { target.value = MC.dataKindDefault(dtype.value); };
        dtype.addEventListener('change', onDtype);
        dtype.addEventListener('input', onDtype);
      }
      if (srcKind && srcTarget) {
        const onSrcKind = () => { srcTarget.value = MC.dataKindDefault(srcKind.value); };
        srcKind.addEventListener('change', onSrcKind);
        srcKind.addEventListener('input', onSrcKind);
      }
      sync();
      if (!rootEl.querySelector('#entpath-box')) return;
      MC.EntFields.bind(rootEl);
      const pid = MC.App.state.pid;
      const entInput = rootEl.querySelector('[name="entType"]');
      const refresh = () => MC.EntFields.refreshPaths(rootEl, pid, entInput ? entInput.value : '');
      refresh();
      if (entInput) {
        entInput.addEventListener('change', refresh);
        entInput.addEventListener('input', refresh);
      }
    },
    build(pid) {
      const act = val('act', 'get'), dtype = val('dtype', 'entity'), path = val('path', ''), scale = float(val('scale', '1'), 1);
      const target = MC.dataFixTarget(dtype, val('target', ''));
      if (act === 'get') return `/data get ${dtype} ${target}${path ? ' ' + path : ''}${scale !== 1 ? ' ' + scale : ''}`;
      if (act === 'merge') return `/data merge ${dtype} ${target} ${wrap(val('nbt', '{}'), '{', '}')}`;
      if (act === 'remove') return `/data remove ${dtype} ${target}${path ? ' ' + path : ''}`;
      const mop = val('mop', 'set'), src = val('source', 'value');
      let tail;
      if (src === 'value') {
        tail = `value ${val('value', '5') || '5'}`;
      } else if (src === 'from') {
        const kind = val('srcKind', 'entity');
        const tgt = MC.dataFixTarget(kind, val('srcTarget', ''));
        const sp = val('srcPath', '');
        // from 的来源路径可省略（取整个来源）
        tail = `from ${kind} ${tgt}` + (sp ? ` ${sp}` : '');
      } else if (src === 'string') {
        const kind = val('srcKind', 'entity');
        const tgt = MC.dataFixTarget(kind, val('srcTarget', ''));
        const sp = val('srcPath', '') || '';
        const stv = val('srcStart', ''), env = val('srcEnd', '');
        const st = stv === '' ? '' : String(Math.max(0, Math.min(2147483647, int(stv, 0))));
        const en = env === '' ? '' : String(Math.max(0, Math.min(2147483647, int(env, 3))));
        tail = `string ${kind} ${tgt} ${sp}` + (st !== '' ? ` ${st}` : '') + (en !== '' ? ` ${en}` : '');
      } else {
        tail = `compute default integer ${val('value', '5') || '5'}`;
      }
      const mid = mop === 'insert' ? `insert ${Math.max(0, int(val('index', '0'), 0))}` : mop;
      return `/data modify ${dtype} ${target}${path ? ' ' + path : ''} ${mid} ${tail}`;
    }
  });

  // ══════════ /execute 执行链 ══════════
  MC.defCmd({
    id: 'execute', cat: 'data', icon: 'terminal', name: 'execute 执行链', usage: '/execute <子指令…> run <指令>',
    desc: '通过上下文、条件与存储组合出强大的执行链：改变执行者/位置、判断条件、保存返回值，再运行一条指令。',
    render(pid) {
      if (!V.atLeast(pid, '1.13')) {
        const hasDetect = V.atLeast(pid, 'legacy-1.8'); // 1.8 起才有 detect 子句
        return F.section('旧版 execute（1.13 之前）', '1.12 及更早的 execute 没有 run 关键字：先指定执行者与坐标，可选地检测一个方块后再执行指令' + (hasDetect ? '（1.8 起支持 detect）' : '（1.7.10 及更早没有 detect，也不支持坐标后的其他子句）') + '。', F.grid(
          F.text('lSel', '执行者选择器', '@p', { mono: true, help: '例如 @p、@a、@e[type=zombie] 或 Steve。' }) +
          F.coords('lPos', '执行坐标', ['~', '~', '~']), 2) +
          (hasDetect ? F.grid(F.picker('block', 'lBlock', '检测方块（可选）', '', { optional: true, help: '留空表示不检测；填写后会在“检测坐标”处检测该方块，匹配时才执行。' }) +
            F.text('lData', '方块数据值 / 状态', '0', { mono: true, help: '1.12 可填数据值（如 0）或方块状态（如 facing=east）；1.8 – 1.10 只能填数据值。' }), 2) +
          F.coords('lDetect', '检测坐标（仅检测方块时使用）', ['~', '~-1', '~']) : '') +
          F.textarea('lRun', '要执行的指令（不需要斜杠）', 'say 你好，世界！', { mono: true, rows: 2 }), { icon: 'terminal' });
      }
      const condBase = [{ v: 'none', l: '不设置条件' }, { v: 'entity', l: 'entity · 存在实体' }, { v: 'block', l: 'block · 方块匹配' }, { v: 'blocks', l: 'blocks · 区域匹配' }, { v: 'score', l: 'score · 计分板分数' }];
      // 1.14（18w43a）加入 if data；1.19.3（22w46a）加入 if biome；1.19.4（23w03a）加入 if dimension / loaded；1.20.5（24w10a）加入 if items
      if (V.atLeast(pid, '1.14')) condBase.push({ v: 'data_entity', l: 'data entity · 实体 NBT' }, { v: 'data_block', l: 'data block · 方块 NBT' });
      if (V.atLeast(pid, '1.19.3')) condBase.push({ v: 'biome', l: 'biome · 群系' });
      if (V.atLeast(pid, '1.19.4')) condBase.push({ v: 'dimension', l: 'dimension · 维度' }, { v: 'loaded', l: 'loaded · 区块已加载' });
      if (V.atLeast(pid, '1.20.5')) condBase.push({ v: 'items_entity', l: 'items entity · 实体物品栏' }, { v: 'items_block', l: 'items block · 容器槽位' });
      return F.section('上下文', '按需填写；留空表示不改写对应上下文。', F.grid(
        F.text('as', 'as · 以谁执行（可选）', '', { mono: true, optional: true, placeholder: '@a / @e[type=zombie]' }) +
        F.text('at', 'at · 以谁的位置执行（可选）', '', { mono: true, optional: true, placeholder: '@s / @e[type=marker,limit=1]' }), 2) +
        F.grid(F.coords('pos', 'positioned · 坐标（可选）', ['', '', ''], { help: '三项留空表示不改写位置。' }) +
          F.text('rot', 'rotated · 朝向（可选）', '', { mono: true, optional: true, placeholder: '0 0 或 as @p' }), 2) +
        F.grid(F.select('anchored', 'anchored · 锚点', [{ v: '', l: '不设置' }, { v: 'eyes', l: 'eyes · 眼睛' }, { v: 'feet', l: 'feet · 脚' }], '') +
          F.select('dimension', 'in · 维度', [{ v: '', l: '不设置' }, { v: 'minecraft:overworld', l: 'overworld · 主世界' }, { v: 'minecraft:the_nether', l: 'the_nether · 下界' }, { v: 'minecraft:the_end', l: 'the_end · 末地' }], ''), 2), { icon: 'terminal' }) +
        F.section('条件判断（if / unless）', '选择一种条件并填写对应字段；不需要条件时保持“不设置条件”。', F.grid(
          F.segment('condPolarity', '判断方式', [{ v: 'if', l: 'if · 如果满足' }, { v: 'unless', l: 'unless · 除非满足' }], 'if') +
          F.select('condType', '条件类型', condBase, 'none'), 2) +
          F.text('cEntity', 'entity · 目标选择器', '@e[type=zombie]', { mono: true }) +
          F.grid(F.coords('cPos', 'block / biome / loaded / items block 坐标', ['~', '~', '~']) +
            F.picker('block', 'cBlock', 'block · 方块', 'minecraft:stone'), 2) +
          F.grid(F.coords('cPos2', 'blocks · 区域终点', ['~', '~', '~']) + F.coords('cDest', 'blocks · 目标区域起点', ['~', '~', '~']), 2) +
          F.grid(F.segment('cBlocksMode', 'blocks 匹配模式', [{ v: 'all', l: 'all · 全部匹配' }, { v: 'masked', l: 'masked · 仅非空气' }], 'all') +
            F.picker('biome', 'cBiome', 'biome · 群系', 'minecraft:plains'), 2) +
          F.grid(F.text('cDim', 'dimension · 目标维度', 'minecraft:overworld', { mono: true }) +
            F.text('cSlot', 'items · 槽位', 'weapon.mainhand', { mono: true }), 2) +
          F.grid(F.text('cTarget', 'score · 计分目标', '@s', { mono: true }) + F.text('cObj', 'score · 目标记分项', 'points', { mono: true }) +
            F.select('cOp', 'score · 比较运算', [{ v: '>=', l: '≥ 大于等于' }, { v: '<=', l: '≤ 小于等于' }, { v: '=', l: '= 等于' }, { v: '>', l: '> 大于' }, { v: '<', l: '< 小于' }, { v: 'matches', l: 'matches · 范围匹配' }], '>='), 3) +
          F.grid(F.text('cSrc', 'score · 对比目标（运算）', '@s', { mono: true }) + F.text('cSrcObj', 'score · 对比记分项', 'points2', { mono: true }) +
            F.text('cRange', 'score · 范围（matches）', '1..10', { mono: true }), 3) +
          F.text('cItem', 'items · 物品谓词', 'minecraft:diamond_sword', { mono: true, help: '可填物品 ID、#标签、带组件物品或 *。' }) +
          F.grid(F.text('cDataTarget', 'data · 目标', '@s', { mono: true }) + F.text('cDataPath', 'data · NBT 路径（必填）', 'Inventory[0]', { mono: true, help: '/execute if data 的 path 不可省略；data entity 填实体路径，data block 填方块路径（如 Items[0]）。' }), 2), { icon: 'filter' }) +
        F.section('存储返回值（store）', '把后续指令的 result 或 success 写入计分板 / Boss 栏。', F.grid(
          F.select('storeMode', '存储类型', [{ v: '', l: '不存储' }, { v: 'result', l: 'result · 指令返回值' }, { v: 'success', l: 'success · 成功次数' }], '') +
          F.select('storeTarget', '存储目标', [{ v: 'score', l: 'score · 计分板' }, { v: 'bossbar', l: 'bossbar · Boss 栏' }], 'score'), 2) +
          F.grid(F.text('storeHolder', '计分板持有者', '@s', { mono: true }) + F.text('storeObj', '计分板记分项', 'result', { mono: true }), 2) +
          F.grid(F.text('storeBar', 'Boss 栏 ID', 'test:bar', { mono: true }) + F.select('storeBarField', 'Boss 栏字段', [{ v: 'value', l: 'value · 当前值' }, { v: 'max', l: 'max · 最大值' }], 'value'), 2), { icon: 'save' }) +
        F.section('执行指令（run）', '最后要运行的指令，不需要写前导斜杠。', F.textarea('run', 'run 后的指令', 'say 你好，世界！', { mono: true, rows: 2, placeholder: 'give @s minecraft:diamond 1' }), { icon: 'play' });
    },
    afterRender(rootEl) {
      // 根据条件类型折叠无关字段：给所有非当前条件字段所在 .field 添加 data-cond 以便切换
      const sel = rootEl.querySelector('[name="condType"]'); if (!sel) return;
      const map = { entity: ['cEntity'], block: ['cPos', 'cBlock'], blocks: ['cPos', 'cPos2', 'cDest', 'cBlocksMode'], score: ['cTarget', 'cObj', 'cOp', 'cSrc', 'cSrcObj', 'cRange'], biome: ['cPos', 'cBiome'], dimension: ['cDim'], loaded: ['cPos'], items_entity: ['cEntity', 'cSlot', 'cItem'], items_block: ['cPos', 'cSlot', 'cItem'], data_entity: ['cDataTarget', 'cDataPath'], data_block: ['cDataTarget', 'cDataPath'] };
      const all = new Set(); Object.values(map).forEach(a => a.forEach(x => all.add(x)));
      const fields = Array.from(rootEl.querySelectorAll('.field'));
      const belongs = f => { const inp = f.querySelector('[name]'); return inp ? inp.getAttribute('name').split('.')[0] : null; };
      fields.forEach(f => { const n = belongs(f); if (n && all.has(n)) f.dataset.condField = n; });
      const sync = () => { const t = sel.value; fields.forEach(f => { const n = f.dataset.condField; if (n) f.classList.toggle('hidden', !(map[t] || []).includes(n)); }); const dt = rootEl.querySelector('[name="cDataTarget"]'), dp = rootEl.querySelector('[name="cDataPath"]'); if (t === 'data_entity' || t === 'data_block') { if (dt) dt.value = t === 'data_entity' ? '@s' : '~ ~ ~'; if (dp) dp.value = t === 'data_entity' ? 'Inventory[0]' : 'Items[0]'; } };
      sel.addEventListener('change', sync); sync();
    },
    build(pid) {
      if (!V.atLeast(pid, '1.13')) {
        const sel = val('lSel', '@p') || '@p', pos = coords('lPos', '~ ~ ~'), blk = V.atLeast(pid, 'legacy-1.8') ? val('lBlock', '') : '';
        const det = blk ? ` detect ${coords('lDetect', '~ ~-1 ~')} ${blk} ${val('lData', '0') || '0'}` : '';
        return `/execute ${sel} ${pos}${det} ${F.stripSlash(val('lRun', 'say 你好，世界！') || 'say 你好，世界！')}`;
      }
      let out = '/execute';
      const as = val('as', ''), at = val('at', ''); if (as) out += ` as ${as}`; if (at) out += ` at ${at}`;
      const pos = coords('pos', ''); if (pos) out += ` positioned ${pos}`;
      const rot = val('rot', ''); if (rot) out += ` rotated ${rot}`;
      const anch = val('anchored', ''); if (anch) out += ` anchored ${anch}`;
      const dim = val('dimension', ''); if (dim) out += ` in ${dim}`;
      const ct = val('condType', 'none'), pol = val('condPolarity', 'if');
      if (ct !== 'none') {
        let c = '';
        if (ct === 'entity') c = `entity ${val('cEntity', '@e[type=zombie]') || '@e[type=zombie]'}`;
        else if (ct === 'block') c = `block ${coords('cPos', '~ ~ ~')} ${val('cBlock', 'minecraft:stone') || 'minecraft:stone'}`;
        else if (ct === 'blocks') c = `blocks ${coords('cPos', '~ ~ ~')} ${coords('cPos2', '~ ~ ~')} ${coords('cDest', '~ ~ ~')} ${val('cBlocksMode', 'all')}`;
        else if (ct === 'score') {
          const t = val('cTarget', '@s') || '@s', o = val('cObj', 'points') || 'points', op = val('cOp', '>=');
          c = op === 'matches' ? `score ${t} ${o} matches ${val('cRange', '1..10') || '1..10'}` : `score ${t} ${o} ${op} ${val('cSrc', '@s') || '@s'} ${val('cSrcObj', 'points2') || 'points2'}`;
        }
        else if (ct === 'biome') c = `biome ${coords('cPos', '~ ~ ~')} ${val('cBiome', 'minecraft:plains') || 'minecraft:plains'}`;
        else if (ct === 'dimension') c = `dimension ${val('cDim', 'minecraft:overworld') || 'minecraft:overworld'}`;
        else if (ct === 'loaded') c = `loaded ${coords('cPos', '~ ~ ~')}`;
        else if (ct === 'items_entity') c = `items entity ${val('cEntity', '@s') || '@s'} ${val('cSlot', 'weapon.mainhand') || 'weapon.mainhand'} ${val('cItem', 'minecraft:diamond_sword') || 'minecraft:diamond_sword'}`;
        else if (ct === 'items_block') c = `items block ${coords('cPos', '~ ~ ~')} ${val('cSlot', 'container.0') || 'container.0'} ${val('cItem', 'minecraft:diamond_sword') || 'minecraft:diamond_sword'}`;
        else if (ct === 'data_entity') c = `data entity ${val('cDataTarget', '@s') || '@s'} ${val('cDataPath', 'Inventory[0]') || 'Inventory[0]'}`;
        else if (ct === 'data_block') { let dt = val('cDataTarget', '~ ~ ~') || '~ ~ ~'; if (/^@/.test(dt.trim())) dt = '~ ~ ~'; c = `data block ${dt} ${val('cDataPath', 'Items[0]') || 'Items[0]'}`; }
        if (c) out += ` ${pol} ${c}`;
      }
      const sm = val('storeMode', '');
      if (sm) {
        if (val('storeTarget', 'score') === 'bossbar') out += ` store ${sm} bossbar ${val('storeBar', 'test:bar') || 'test:bar'} ${val('storeBarField', 'value')}`;
        else out += ` store ${sm} score ${val('storeHolder', '@s') || '@s'} ${val('storeObj', 'result') || 'result'}`;
      }
      return out + ` run ${F.stripSlash(val('run', 'say 你好，世界！') || 'say 你好，世界！')}`;
    }
  });

  // ══════════ /loot 战利品 ══════════
  MC.defCmd({
    id: 'loot', cat: 'data', icon: 'chest', name: '战利品', usage: '/loot give <玩家> loot <战利品表>', desc: '从战利品表、击杀、挖掘或钓鱼结果生成物品，给予玩家、掉落到世界或写入容器。',
    render(pid) {
      return F.section('输出方式', '', F.select('act', '战利品去向', [{ v: 'give', l: 'give · 给予玩家' }, { v: 'spawn', l: 'spawn · 生成掉落物' }, { v: 'insert', l: 'insert · 插入容器' }, { v: 'replace_block', l: 'replace block · 替换容器槽位' }, { v: 'replace_entity', l: 'replace entity · 替换实体槽位' }], 'give') +
        F.grid(F.text('target', '目标（玩家 / 容器坐标 / 实体）', '@s', { mono: true, help: 'give：玩家选择器；spawn / insert：坐标；replace_block：坐标；replace_entity：实体选择器。' }) +
          F.text('slot', '槽位（replace 模式）', 'container.0', { mono: true, list: 'slot-list' }), 2), { icon: 'chest' }) +
        F.section('战利品来源', '', F.select('source', '来源', [{ v: 'loot', l: 'loot · 战利品表' }, { v: 'kill', l: 'kill · 实体掉落' }, { v: 'mine', l: 'mine · 方块挖掘' }], 'loot') +
          F.text('table', '战利品表 ID', 'minecraft:chests/simple_dungeon', { mono: true, help: '示例：chests/simple_dungeon、chests/end_city_treasure、gameplay/fishing、entities/zombie。' }) +
          F.grid(F.text('killTarget', 'kill · 实体选择器', '@e[type=zombie,limit=1]', { mono: true }) +
            F.select('tool', 'mine · 工具', [{ v: 'mainhand', l: 'mainhand · 主手' }, { v: 'offhand', l: 'offhand · 副手' }], 'mainhand'), 2) +
          F.coords('pos', 'spawn / insert / mine 坐标', ['~', '~', '~']), { icon: 'spark' });
    },
    afterRender(rootEl) {
      const act = rootEl.querySelector('[name="act"]'), tg = rootEl.querySelector('[name="target"]');
      if (act && tg) act.addEventListener('change', () => { tg.value = (act.value === 'give' || act.value === 'replace_entity') ? '@s' : '~ ~ ~'; });
    },
    build() {
      const act = val('act', 'give'), src = val('source', 'loot');
      let target = val('target', '@s') || '@s';
      if (act === 'replace_block' && /^@/.test(target.trim())) target = '~ ~ ~';
      let s;
      if (src === 'kill') s = `kill ${val('killTarget', '@e[type=zombie,limit=1]') || '@e[type=zombie,limit=1]'}`;
      else if (src === 'mine') s = `mine ${coords('pos', '~ ~ ~')} ${val('tool', 'mainhand')}`;
      else s = `loot ${val('table', 'minecraft:chests/simple_dungeon') || 'minecraft:chests/simple_dungeon'}`;
      if (act === 'give') return `/loot give ${target} ${s}`;
      if (act === 'spawn') return `/loot spawn ${coords('pos', '~ ~ ~')} ${s}`;
      if (act === 'insert') return `/loot insert ${coords('pos', '~ ~ ~')} ${s}`;
      if (act === 'replace_block') return `/loot replace block ${target} ${val('slot', 'container.0') || 'container.0'} ${s}`;
      return `/loot replace entity ${target} ${val('slot', 'weapon.mainhand') || 'weapon.mainhand'} ${s}`;
    }
  });

  // ══════════ /random ══════════
  MC.defCmd({
    id: 'random', cat: 'data', icon: 'dice', name: '随机数', usage: '/random roll <范围> [序列]', desc: '从范围中随机抽取一个整数并返回，或使用指定随机序列 / 种子，便于可复现的随机。',
    render() {
      return F.section('随机设置', '', F.segment('act', '操作', [{ v: 'roll', l: 'roll · 抽取并返回' }, { v: 'value', l: 'value · 读取当前值' }, { v: 'reset', l: 'reset · 重置序列' }], 'roll') +
        F.grid(F.text('range', '范围', '1..6', { mono: true, help: '格式：最小值..最大值，例如 1..6、1..100、0..1。' }) +
          F.text('sequence', '随机序列 ID（可选）', '', { mono: true, optional: true, placeholder: '例如 test:loot（reset 时可用 * 表示全部）' }), 2) +
        F.grid(F.number('seed', 'reset · 种子（可选）', '', { min: -2147483648, max: 2147483647, placeholder: '留空 = 随机' }) +
          F.select('includeWorldSeed', '包含世界种子', [{ v: 'true', l: 'true' }, { v: 'false', l: 'false' }], 'true') +
          F.select('includeSequenceId', '包含序列 ID', [{ v: 'true', l: 'true' }, { v: 'false', l: 'false' }], 'true'), 3), { icon: 'dice' });
    },
    build() {
      const act = val('act', 'roll'), range = val('range', '1..6') || '1..6', seq = val('sequence', '');
      if (act === 'reset') {
        const seed = val('seed', '');
        return `/random reset ${seq || '*'}${seed !== '' ? ` ${seed} ${val('includeWorldSeed', 'true')} ${val('includeSequenceId', 'true')}` : ''}`;
      }
      return `/random ${act} ${range}${seq ? ' ' + seq : ''}`;
    }
  });

  // ══════════ /tick ══════════
  MC.defCmd({
    id: 'tick', cat: 'data', icon: 'clock', name: '游戏刻控制', usage: '/tick freeze|unfreeze|query|rate|step|sprint', desc: '冻结、单步、查询或调整游戏刻速率，常用于红石调试与慢动作展示。',
    render() {
      return F.section('游戏刻', '', F.segment('act', '操作', [{ v: 'query', l: 'query · 查询' }, { v: 'freeze', l: 'freeze · 冻结' }, { v: 'unfreeze', l: 'unfreeze · 解冻' }, { v: 'step', l: 'step · 单步' }, { v: 'sprint', l: 'sprint · 快进' }, { v: 'rate', l: 'rate · 设置速率' }], 'query') +
        F.grid(F.text('time', 'step / sprint 步进量', '', { optional: true, mono: true, placeholder: '20t、3d；sprint 留空默认 1t；sprint stop 提前停止', help: 'step 留空默认推进 1t；sprint 必须带步进量或 stop（留空自动补 1t）。' }) +
          F.number('rate', 'rate · 每刻目标速率', 20, { min: 1, max: 10000, step: 1 }), 2), { icon: 'clock' });
    },
    build() {
      const act = val('act', 'query'), t = val('time', '');
      if (act === 'rate') return `/tick rate ${Math.max(1, Math.floor(float(val('rate', '20'), 20)))}`;
      if (act === 'sprint') return `/tick sprint ${t || '1t'}`;
      if (act === 'step') return `/tick step${t ? ' ' + t : ''}`;
      return `/tick ${act}`;
    }
  });

  // ══════════ /schedule ══════════
  MC.defCmd({
    id: 'schedule', cat: 'data', icon: 'calendar', name: '定时执行函数', usage: '/schedule function <函数> <时间> [append|replace]', desc: '在指定时间后运行一个函数，支持追加多个计划或替换同一函数的旧计划。',
    render(pid) {
      const legacy = V.before(pid, '1.15');
      return F.section('计划任务', '', (legacy ? '' : F.segment('act', '操作', [{ v: 'function', l: 'function · 安排函数' }, { v: 'clear', l: 'clear · 取消函数' }], 'function')) +
        F.text('func', '函数 ID', 'test:countdown', { mono: true, placeholder: '例如 test:countdown（需存在于数据包中）' }) +
        F.grid(F.text('time', '延迟时间', '5s', { mono: true, help: '示例：5s、100t、1d（1d = 24000 刻）。' }) +
          (legacy ? '' : F.segment('mode', '重复安排时', [{ v: 'replace', l: 'replace · 替换' }, { v: 'append', l: 'append · 追加' }], 'replace')), 2) +
        (legacy ? F.note('1.14 的 /schedule 只支持 <code>/schedule function &lt;函数&gt; &lt;时间&gt;</code>，1.15 起才加入 append / replace 与 clear。', 'info') : ''), { icon: 'calendar' });
    },
    build(pid) {
      const a = val('act', 'function'), f = val('func', 'test:countdown') || 'test:countdown';
      if (V.before(pid, '1.15')) return `/schedule function ${f} ${val('time', '5s') || '5s'}`;
      if (a === 'clear') return `/schedule clear ${f}`;
      return `/schedule function ${f} ${val('time', '5s') || '5s'} ${val('mode', 'replace')}`;
    }
  });

  // ══════════ /function ══════════
  MC.defCmd({
    id: 'function', cat: 'data', icon: 'code', name: '运行函数', usage: '/function <函数> [参数]', desc: '运行数据包中的函数文件，可传入参数（1.20.2+）或从方块、实体、命令存储读取参数。',
    render(pid) {
      const hasArgs = V.atLeast(pid, '1.20.2');
      return F.section('函数', '', F.text('func', '函数 ID', 'test:hello', { mono: true, placeholder: '例如 test:hello（对应 data/test/function/hello.mcfunction）' }) +
        (hasArgs ? F.select('argMode', '参数传递', [{ v: 'none', l: '不传参数' }, { v: 'compound', l: '直接 NBT 复合标签' }, { v: 'block', l: 'with block · 方块 NBT' }, { v: 'entity', l: 'with entity · 实体 NBT' }, { v: 'storage', l: 'with storage · 命令存储' }], 'none') +
          F.textarea('args', 'NBT 复合标签（compound）', '{name:"Steve",count:3}', { mono: true, rows: 2 }) +
          F.grid(F.text('src', '来源方块坐标 / 实体选择器 / 存储 ID', '~ ~ ~', { mono: true }) + F.text('path', '来源 NBT 路径', 'args', { mono: true }), 2) : F.note('1.20.2 起 /function 才支持参数传递；旧版本仅生成无参调用。', 'info')), { icon: 'code' });
    },
    afterRender(rootEl) {
      const m = rootEl.querySelector('[name="argMode"]'), src = rootEl.querySelector('[name="src"]');
      if (m && src) m.addEventListener('change', () => {
        if (m.value === 'block') src.value = '~ ~ ~';
        else if (m.value === 'entity') src.value = '@s';
        else if (m.value === 'storage') src.value = 'test:data';
      });
    },
    build(pid) {
      const f = val('func', 'test:hello') || 'test:hello';
      if (!V.atLeast(pid, '1.20.2')) return `/function ${f}`;
      const m = val('argMode', 'none');
      if (m === 'compound') return `/function ${f} ${wrap(val('args', '{}'), '{', '}')}`;
      if (m === 'block') { let sv = val('src', '~ ~ ~') || '~ ~ ~'; if (/^@/.test(sv.trim())) sv = '~ ~ ~'; return `/function ${f} with block ${sv} ${val('path', 'args') || 'args'}`; }
      if (m === 'entity') return `/function ${f} with entity ${val('src', '@s') || '@s'} ${val('path', 'args') || 'args'}`;
      if (m === 'storage') { let sv = val('src', 'test:data') || 'test:data'; if (/\s/.test(sv.trim())) sv = 'test:data'; return `/function ${f} with storage ${sv} ${val('path', 'args') || 'args'}`; }
      return `/function ${f}`;
    }
  });

  // ══════════ /return ══════════
  MC.defCmd({
    id: 'return', cat: 'data', icon: 'return', name: '返回值', usage: '/return <值> | fail | run <指令>', desc: '在函数中提前结束并返回一个整数、失败，或运行一条指令并返回其结果。',
    render(pid) {
      const opts = [{ v: 'value', l: 'value · 返回整数' }, { v: 'fail', l: 'fail · 返回失败' }];
      if (V.atLeast(pid, '1.20.2')) opts.push({ v: 'run', l: 'run · 运行指令并返回' });
      return F.section('返回', '', F.segment('mode', '模式', opts, 'value') +
        F.number('value', '整数值', 1, { min: -2147483648, max: 2147483647, step: 1 }) +
        F.text('cmd', 'run 的指令', 'say done', { mono: true, placeholder: '不需要写前导斜杠' }), { icon: 'return' });
    },
    build(pid) {
      const m = val('mode', 'value');
      if (m === 'fail') return '/return fail';
      if (m === 'run') return `/return run ${F.stripSlash(val('cmd', 'say done') || 'say done')}`;
      return `/return ${int(val('value', '1'), 1)}`;
    }
  });
})();
