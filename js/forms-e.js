/* 表单 E：文本、音效、粒子、新版本指令与选择器 */
(function () {
  const MC = window.MC, F = MC.F, C = MC.C, V = MC.versions;
  const { val, checked, coords, vec2 } = MC.form;
  const esc = F.esc;
  const int = (v, d = 0) => { const n = Math.floor(Number(v)); return Number.isFinite(n) ? n : d; };
  const float = (v, d = 0) => { const n = Number(v); return Number.isFinite(n) ? n : d; };
  const wrapBrace = s => { s = String(s || '').trim(); if (!s) return ''; return s.startsWith('{') && s.endsWith('}') ? s : '{' + s.replace(/^\{/, '').replace(/\}$/, '') + '}'; };

  // ══════════ /title 标题 ══════════
  MC.defCmd({
    id: 'title', cat: 'text', icon: 'monitor', name: '屏幕标题', usage: '/title <目标> title|subtitle|actionbar|times|clear|reset <内容>', desc: '在玩家屏幕中央显示大标题、副标题、动作栏文字，或设置淡入淡出时间。',
    render(pid) {
      const acts = [{ v: 'title', l: 'title · 主标题' }, { v: 'subtitle', l: 'subtitle · 副标题' }];
      if (V.atLeast(pid, '1.11')) acts.push({ v: 'actionbar', l: 'actionbar · 动作栏' }); // 1.11（16w32b）起才有 actionbar
      if (V.atLeast(pid, 'legacy-1.8')) acts.push({ v: 'times', l: 'times · 时间' }, { v: 'clear', l: 'clear · 清除' }, { v: 'reset', l: 'reset · 重置' });
      const hint = V.atLeast(pid, 'legacy-1.8') && V.before(pid, '1.11') ? '1.8 – 1.10.2 的 /title 只支持 title / subtitle / times / clear / reset（actionbar 1.11 起）。' : '';
      return F.section('标题设置', hint, F.text('target', '目标玩家', '@a', { mono: true }) +
        F.segment('act', '显示位置 / 操作', acts, 'title') +
        F.text('text', '显示文本', '欢迎来到我的世界', { placeholder: '支持上方原版格式工具；1.21.5+ 自动转为 SNBT 文本组件，此前为 JSON', format: true, hex: V.atLeast(pid, '1.16') }) +
        F.grid(F.number('fadeIn', '淡入（刻）', 10, { min: 0 }) + F.number('stay', '停留（刻）', 70, { min: 0 }) + F.number('fadeOut', '淡出（刻）', 20, { min: 0 }), 3), { icon: 'monitor' });
    },
    build(pid) {
      const t = val('target', '@a') || '@a', act = val('act', 'title');
      if (act === 'times') return `/title ${t} times ${int(val('fadeIn', '10'), 10)} ${int(val('stay', '70'), 70)} ${int(val('fadeOut', '20'), 20)}`;
      if (act === 'clear' || act === 'reset') return `/title ${t} ${act}`;
      // 1.21.5 起文本组件改为 SNBT，此前为 JSON 字符串
      return `/title ${t} ${act} ${C.jsonText(pid, val('text', '欢迎来到我的世界'))}`;
    }
  });

  // ══════════ /tellraw 富文本 ══════════
  MC.defCmd({
    id: 'tellraw', cat: 'text', icon: 'chat', name: '富文本消息', usage: '/tellraw <目标> <文本组件>', desc: '发送可带颜色、粗体、斜体与点击事件的富文本消息；1.21.5+ 使用 SNBT，此前使用 JSON，点击事件格式随版本自动切换。',
    render(pid) {
      return F.section('消息内容', '', F.text('target', '目标玩家', '@a', { mono: true }) +
        F.textarea('text', '文本内容', '点击这里领取奖励！', { rows: 2, format: true, hex: V.atLeast(pid, '1.16'), help: '支持上方原版格式工具；生成时自动转义为文本组件。' }) +
        F.grid(F.select('color', '文字颜色', [{ v: '', l: '默认' }, { v: 'white', l: 'white' }, { v: 'gold', l: 'gold' }, { v: 'yellow', l: 'yellow' }, { v: 'aqua', l: 'aqua' }, { v: 'green', l: 'green' }, { v: 'red', l: 'red' }, { v: 'light_purple', l: 'light_purple' }, { v: 'gray', l: 'gray' }, { v: 'dark_red', l: 'dark_red' }], 'gold') +
          F.text('clickCmd', '点击时执行指令（可选）', 'give ' + V.selfSel(pid) + ' minecraft:bread 8', { mono: true, optional: true }), 2) +
        F.grid(F.toggle('bold', '粗体 bold', true) + F.toggle('italic', '斜体 italic', false) + F.toggle('underlined', '下划线 underlined', false) + F.toggle('strikethrough', '删除线', false), 4), { icon: 'chat' });
    },
    build(pid) {
      const spec = { text: val('text', '') };
      const color = val('color', ''); if (color) spec.color = color;
      if (checked('bold')) spec.bold = true; if (checked('italic')) spec.italic = true; if (checked('underlined')) spec.underlined = true; if (checked('strikethrough')) spec.strikethrough = true;
      const click = F.stripSlash(val('clickCmd', ''));
      if (click) spec.click = click;
      // 1.21.5（25w02a）起文本组件用 SNBT 传入命令；此前为 JSON 字符串
      return `/tellraw ${val('target', '@a') || '@a'} ${V.atLeast(pid, '1.21.5') ? C.compSnbt(spec) : JSON.stringify(C.compJson(pid, spec))}`;
    }
  });

  // ══════════ /particle 粒子 ══════════
  MC.defCmd({
    id: 'particle', cat: 'text', icon: 'sparkles', name: '粒子效果', usage: '/particle <粒子> <坐标> <扩散> <速度> <数量> [force|normal]', desc: '在指定位置生成粒子效果，可控制扩散范围、速度、数量与可见距离。',
    render() {
      return F.section('粒子设置', '', F.picker('particle', 'particle', '粒子类型', 'minecraft:flame', { badge: MC.pickerRows('particle').length + ' 种粒子', help: '仅列出该版本已有的粒子。' }) +
        F.text('extra', '粒子附加参数（可选）', '', { mono: true, optional: true, placeholder: '例如 {block_state:"minecraft:stone"}，仅 block / item 等带参数粒子需要', help: '会紧跟在粒子 ID 后面。' }) +
        F.coords('pos', '生成坐标', ['~', '~1', '~']) +
        F.grid(F.text('dx', '扩散 X', '0.2', { mono: true }) + F.text('dy', '扩散 Y', '0.2', { mono: true }) + F.text('dz', '扩散 Z', '0.2', { mono: true }), 3) +
        F.grid(F.number('speed', '速度', 0.05, { step: 0.01, min: 0 }) + F.number('count', '数量', 20, { min: 0, max: 100000 }) + F.segment('mode', '渲染模式', [{ v: 'normal', l: 'normal · 64 格内' }, { v: 'force', l: 'force · 全距离' }], 'normal'), 3), { icon: 'sparkles' });
    },
    build(pid) {
      let p = val('particle', 'minecraft:flame') || 'minecraft:flame'; if (V.isLegacy(pid)) p = p.replace(/^minecraft:/, '');
      const extra = val('extra', ''); const mode = val('mode', 'normal');
      return `/particle ${p}${extra ? ' ' + extra : ''} ${coords('pos', '~ ~1 ~')} ${val('dx', '0.2') || '0'} ${val('dy', '0.2') || '0'} ${val('dz', '0.2') || '0'} ${float(val('speed', '0.05'), 0.05)} ${Math.max(0, int(val('count', '20'), 20))}${mode === 'force' && V.atLeast(pid, 'legacy-1.8') ? ' force' : ''}`;
    }
  });

  // ══════════ /playsound 与 /stopsound ══════════
  MC.defCmd({
    id: 'playsound', cat: 'text', icon: 'volume', name: '播放音效', usage: '/playsound <音效> <类别> <目标> <坐标> <音量> <音调>', desc: '在指定位置为玩家播放一个音效，可调整音源类别、音量、音调与最小音量。',
    render(pid) {
      const hasCat = V.atLeast(pid, 'legacy-1.9'); const cats = [{ v: 'master', l: 'master · 主音量' }, { v: 'music', l: 'music · 音乐' }, { v: 'record', l: 'record · 唱片机' }, { v: 'weather', l: 'weather · 天气' }, { v: 'block', l: 'block · 方块' }, { v: 'hostile', l: 'hostile · 敌对生物' }, { v: 'neutral', l: 'neutral · 中立生物' }, { v: 'player', l: 'player · 玩家' }, { v: 'ambient', l: 'ambient · 环境' }, { v: 'voice', l: 'voice · 语音' }].concat(V.atLeast(pid, '1.21.6') ? [{ v: 'ui', l: 'ui · 界面' }] : []);
      return F.section('音效设置', '', F.picker('sound', 'sound', '音效 ID', 'minecraft:entity.experience_orb.pickup', { badge: MC.pickerRows('sound').length.toLocaleString() + ' 个音效', help: '仅列出该版本可用的音效 ID。' }) +
        F.grid((hasCat ? F.select('category', '音源类别', cats, 'master') : '') + F.text('target', '目标玩家', '@a', { mono: true }) +
          F.coords('pos', '播放坐标', ['~', '~', '~']), 2) +
        F.grid(F.number('volume', '音量', 1, { min: 0, max: 1000, step: 0.1 }) + F.number('pitch', '音调', 1, { min: 0.5, max: 2, step: 0.1 }) +
          F.text('minVolume', '最小音量（可选）', '', { optional: true, mono: true, placeholder: '0.0 – 1.0' }), 3), { icon: 'volume' });
    },
    build(pid) {
      let s = val('sound', 'minecraft:entity.experience_orb.pickup') || 'minecraft:entity.experience_orb.pickup'; if (V.isLegacy(pid)) s = s.replace(/^minecraft:/, '');
      const t = val('target', '@a') || '@a', pos = coords('pos', '~ ~ ~'), vol = float(val('volume', '1'), 1), pitch = float(val('pitch', '1'), 1), min = val('minVolume', '');
      const tail = `${vol} ${pitch}${min !== '' ? ' ' + min : ''}`;
      // 1.8 及更早没有音源类别参数；1.9 起为 <音效> <类别> <目标> …
      if (!V.atLeast(pid, 'legacy-1.9')) return `/playsound ${s} ${t} ${pos} ${tail}`;
      return `/playsound ${s} ${val('category', 'master')} ${t} ${pos} ${tail}`;
    }
  });
  MC.defCmd({
    id: 'stopsound', cat: 'text', icon: 'mute', name: '停止音效', usage: '/stopsound <目标> [类别] [音效]', desc: '停止指定玩家正在播放的音效，可按音源类别或具体音效过滤。',
    render(pid) {
      const cats = [{ v: '*', l: '* · 全部类别' }, { v: 'master', l: 'master' }, { v: 'music', l: 'music' }, { v: 'record', l: 'record' }, { v: 'weather', l: 'weather' }, { v: 'block', l: 'block' }, { v: 'hostile', l: 'hostile' }, { v: 'neutral', l: 'neutral' }, { v: 'player', l: 'player' }, { v: 'ambient', l: 'ambient' }, { v: 'voice', l: 'voice' }].concat(V.atLeast(pid, '1.21.6') ? [{ v: 'ui', l: 'ui' }] : []);
      return F.section('停止音效', '', F.grid(F.text('target', '目标玩家', '@a', { mono: true }) + F.select('category', '音源类别', cats, '*'), 2) +
        F.picker('sound', 'sound', '指定音效 ID（可选）', '', { optional: true, help: '留空则停止所选类别的全部音效；选择“* 全部类别”且留空音效时，等价于直接填目标（停止该玩家的全部音效）。' }), { icon: 'mute' });
    },
    build(pid) {
      const t = val('target', '@a') || '@a', c = val('category', '*'), s = val('sound', '');
      if (V.isLegacy(pid)) return `/stopsound ${t}${c !== '*' ? ' ' + c : ''}${s ? ' ' + s.replace(/^minecraft:/, '') : ''}`;
      // 26.x 起 `*` 只能作为“音效”通配符并紧跟具体音效；停止全部音效时省略类别与音效
      if (c === '*') return s ? `/stopsound ${t} * ${s}` : `/stopsound ${t}`;
      return `/stopsound ${t} ${c}${s ? ' ' + s : ''}`;
    }
  });

  // ══════════ /waypoint 路径点 ══════════
  MC.defCmd({
    id: 'waypoint', cat: 'text', icon: 'pin', name: '路径点', usage: '/waypoint list | modify <路径点> color|style …', desc: '列出或修改路径点实体的颜色与图标样式。1.21.6+ 可用。',
    render() {
      const teamColors = ['white','orange','magenta','light_blue','yellow','lime','pink','gray','light_gray','cyan','purple','blue','brown','green','red','black'];
      return F.section('路径点操作', '', F.segment('act', '操作', [{ v: 'list', l: 'list · 列出路径点' }, { v: 'modify', l: 'modify · 修改路径点' }], 'list') +
        F.text('target', '路径点实体（modify）', '@n', { mono: true, help: '单个实体：玩家名、UUID 或只选中一个实体的选择器，如 @n（最近的实体）、@e[type=pig,limit=1]。' }) +
        F.segment('mtype', '修改内容', [{ v: 'color', l: 'color · 颜色' }, { v: 'style', l: 'style · 样式' }], 'color') +
        F.grid(F.segment('colorMode', '颜色方式', [{ v: 'team', l: '预设颜色' }, { v: 'hex', l: '十六进制颜色' }, { v: 'reset', l: '重置为默认' }], 'hex') +
          F.select('teamColor', '预设颜色', teamColors, 'gold') +
          F.text('hex', '十六进制颜色', 'ffaa00', { mono: true, help: '6 位十六进制 RRGGBB，不带 #，例如 ffaa00（3 位 RGB 亦可）。' }), 2) +
        F.text('style', '样式资源 ID', 'minecraft:default', { mono: true, placeholder: '例如 minecraft:default 或数据包自定义样式' }) +
        F.segment('styleMode', '样式操作', [{ v: 'set', l: 'set · 设置样式' }, { v: 'reset', l: 'reset · 重置样式' }], 'set'), { icon: 'pin' });
    },
    build() {
      if (val('act', 'list') === 'list') return '/waypoint list';
      const t = val('target', '@n') || '@n';
      if (val('mtype', 'color') === 'color') {
        const cm = val('colorMode', 'hex');
        if (cm === 'reset') return `/waypoint modify ${t} color reset`;
        if (cm === 'team') return `/waypoint modify ${t} color ${val('teamColor', 'gold')}`;
        // 26.4.1 要求 hex 颜色为不带 # 的 RRGGBB（3 位 RGB 也接受）
        const hex = (val('hex', 'ffaa00') || 'ffaa00').trim().replace(/^#/, '').replace(/^0x/i, '');
        return `/waypoint modify ${t} color hex ${hex}`;
      }
      return val('styleMode', 'set') === 'reset' ? `/waypoint modify ${t} style reset` : `/waypoint modify ${t} style set ${val('style', 'minecraft:default') || 'minecraft:default'}`;
    }
  });

  // ══════════ /dialog 对话框 ══════════
  MC.defCmd({
    id: 'dialog', cat: 'text', icon: 'window', name: '显示对话框', usage: '/dialog show <目标> <对话框>', desc: '向玩家展示服务端定义的对话框（数据包 dialog 文件），或关闭当前对话框。1.21.6+ 可用。',
    render() {
      return F.section('对话框', '', F.segment('act', '操作', [{ v: 'show', l: 'show · 显示对话框' }, { v: 'clear', l: 'clear · 关闭对话框' }], 'show') +
        F.text('target', '目标玩家', '@a', { mono: true }) +
        F.text('dialog', '对话框 ID', 'minecraft:quick_actions', { mono: true, list: 'dialog-list', help: '原版内置：minecraft:quick_actions、server_links、custom_options；也可填数据包自定义 ID。' }), { icon: 'window' });
    },
    build() { return val('act', 'show') === 'clear' ? `/dialog clear ${val('target', '@a') || '@a'}` : `/dialog show ${val('target', '@a') || '@a'} ${val('dialog', 'minecraft:quick_actions') || 'minecraft:quick_actions'}`; }
  });

  // ══════════ /stopwatch 秒表 ══════════
  MC.defCmd({
    id: 'stopwatch', cat: 'data', icon: 'timer', name: '秒表', usage: '/stopwatch create|query|remove|restart <ID>', desc: '创建、重置、移除或查询一个基于游戏刻的命名秒表。1.21.11+ 可用。',
    render() {
      return F.section('秒表', '', F.segment('act', '操作', [{ v: 'create', l: 'create · 创建' }, { v: 'query', l: 'query · 查询' }, { v: 'restart', l: 'restart · 重新计时' }, { v: 'remove', l: 'remove · 删除' }], 'create') +
        F.grid(F.text('id', '秒表 ID', 'test:timer', { mono: true, help: '命名空间 ID，例如 test:timer。' }) +
          F.number('scale', '查询倍率（query）', 1, { step: 0.1 }), 2), { icon: 'timer' });
    },
    build() { const a = val('act', 'create'), id = val('id', 'test:timer') || 'test:timer', sc = float(val('scale', '1'), 1); return a === 'query' ? `/stopwatch query ${id}${sc !== 1 ? ' ' + sc : ''}` : `/stopwatch ${a} ${id}`; }
  });

  // ══════════ /swing 摆臂 ══════════
  MC.defCmd({
    id: 'swing', cat: 'entity', icon: 'hand', name: '实体摆臂', usage: '/swing <目标> [mainhand|offhand]', desc: '让实体播放手臂挥动动画，可用于玩家模型与盔甲架等。26.1+ 可用。',
    render() {
      return F.section('摆臂', '', F.text('target', '目标实体', '@s', { mono: true }) +
        F.segment('hand', '使用哪只手', [{ v: 'mainhand', l: 'mainhand · 主手' }, { v: 'offhand', l: 'offhand · 副手' }], 'mainhand'), { icon: 'hand' });
    },
    build() { return `/swing ${val('target', '@s') || '@s'} ${val('hand', 'mainhand')}`; }
  });

  // ══════════ /fetchprofile 查询玩家档案 ══════════
  MC.defCmd({
    id: 'fetchprofile', cat: 'server', icon: 'id', name: '查询玩家档案', usage: '/fetchprofile name|id|entity <…>', desc: '按玩家名、UUID 或实体查询并输出游戏档案信息（皮肤、UUID 等）。1.21.9+ 可用。',
    render() {
      return F.section('档案查询', '', F.segment('mode', '查询方式', [{ v: 'name', l: 'name · 按玩家名' }, { v: 'id', l: 'id · 按 UUID' }, { v: 'entity', l: 'entity · 按实体' }], 'name') +
        F.grid(F.text('name', '玩家名（name）', 'Steve', { mono: true }) + F.text('id', 'UUID（id）', '069a79f4-44e9-4726-a5be-fca90e38aaf5', { mono: true }), 2) +
        F.text('entity', '实体选择器（entity）', '@p', { mono: true }), { icon: 'id' });
    },
    build() { const m = val('mode', 'name'); return m === 'id' ? `/fetchprofile id ${val('id', '') || '069a79f4-44e9-4726-a5be-fca90e38aaf5'}` : m === 'entity' ? `/fetchprofile entity ${val('entity', '@p') || '@p'}` : `/fetchprofile name ${val('name', 'Steve') || 'Steve'}`; }
  });

  // ══════════ 目标选择器（pseudo） ══════════
  MC.defCmd({
    id: 'selector', pseudo: true, since: '1.13', cat: 'entity', icon: 'target', name: '目标选择器', usage: '@e[type=…,limit=…,sort=…,distance=…]', desc: '可视化拼装实体选择器：按类型、距离、标签、名称、分数、NBT、游戏模式与数量筛选目标，输出可直接粘贴的选择器片段。',
    render(pid) {
      return F.section('基础选择', '', F.grid(
        F.segment('base', '选择器变量', [{ v: '@e', l: '@e 所有实体' }, { v: '@a', l: '@a 所有玩家' }, { v: '@p', l: '@p 最近玩家' }, { v: '@r', l: '@r 随机玩家' }, { v: '@s', l: '@s 执行者' }], '@e') +
        F.text('limit', '数量上限 limit（可选）', '', { mono: true, optional: true, placeholder: '例如 1（留空不限制）' }), 2) +
        F.select('sort', '排序方式 sort', [{ v: '', l: '默认排序' }, { v: 'nearest', l: 'nearest · 最近' }, { v: 'furthest', l: 'furthest · 最远' }, { v: 'random', l: 'random · 随机' }, { v: 'arbitrary', l: 'arbitrary · 任意（最快）' }], '') +
        F.chips('快速模板', [{ l: '最近的僵尸', v: '@e[type=minecraft:zombie,limit=1,sort=nearest]' }, { l: '10 格内玩家', v: '@a[distance=..10]' }, { l: '带 boss 标签', v: '@e[tag=boss,limit=1]' }, { l: '随机一只动物', v: '@e[type=!player,limit=1,sort=random]' }], 'manual', { paste: true }) +
        F.textarea('manual', '直接编辑选择器（可选）', '', { mono: true, rows: 2, optional: true, placeholder: '@e[type=minecraft:zombie,limit=1,sort=nearest]', help: '点击上方快速模板会覆盖此处；此处有内容时优先使用，留空则由下方筛选条件自动拼装。' }), { icon: 'target' }) +
        F.section('筛选条件', '不填写的条件不会出现在选择器中。', F.grid(
          F.picker('entity', 'type', '实体类型 type（可选）', '', { optional: true, help: '仅对 @e 与 @a 生效；其他变量会忽略此条件。' }) +
          F.text('name', '名称 name（可选）', '', { optional: true, mono: true, placeholder: '例如 Steve 或 Boss' }), 2) +
          F.grid(F.text('tag', '标签 tag（可选）', '', { optional: true, mono: true, placeholder: '允许用 ! 取反，如 !my_tag' }) +
            F.text('team', '队伍 team（可选）', '', { optional: true, mono: true, placeholder: '例如 red 或 !red' }), 2) +
          F.grid(F.select('gamemode', '游戏模式 gamemode', [{ v: '', l: '不限制' }, { v: 'survival', l: 'survival' }, { v: 'creative', l: 'creative' }, { v: 'adventure', l: 'adventure' }, { v: 'spectator', l: 'spectator' }], '') +
            F.text('level', '等级 level（可选）', '', { optional: true, mono: true, placeholder: '例如 5、5..、..10、5..10' }), 2) +
          F.grid(F.text('distance', '距离 distance（可选）', '', { optional: true, mono: true, placeholder: '..10、5..、2..8' }) +
            F.text('scores', '分数 scores（可选）', '', { optional: true, mono: true, placeholder: 'obj=1..5,obj2=..10' }), 2) +
          F.coords('origin', '原点 x y z（可选）', ['', '', ''], { help: '若填写，三个轴都要有值；与 distance、dx/dy/dz 配合。' }) +
          F.grid(F.text('dx', '区域 dx', '', { mono: true, optional: true, placeholder: '例如 10' }) + F.text('dy', '区域 dy', '', { mono: true, optional: true }) + F.text('dz', '区域 dz', '', { mono: true, optional: true }), 3) +
          F.textarea('nbt', 'NBT 条件 nbt（可选）', '', { mono: true, rows: 2, optional: true, placeholder: '{NoAI:1b,Health:10f}', help: '1.13+ 可用；自动包裹花括号。' }), { icon: 'filter' });
    },
    build(pid) {
      const manual = val('manual', ''); if (manual) return manual.replace(/^\/+/, '');
      const base = val('base', '@e'), parts = [];
      const baseKind = base.slice(0, 2);
      const type = val('type', ''); if (type && (base === '@e' || base === '@a')) parts.push(`type=${type}`);
      const name = val('name', ''); if (name) parts.push(`name=${JSON.stringify(name).replace(/^"|"$/g, '')}`.includes(' ') ? `name=${C.textSnbt(pid, { text: name })}` : `name=${name}`);
      const tag = val('tag', ''); if (tag) parts.push(`tag=${tag}`);
      const team = val('team', ''); if (team) parts.push(`team=${team}`);
      const gm = val('gamemode', ''); if (gm) parts.push(`gamemode=${gm}`);
      const lvl = val('level', ''); if (lvl) parts.push(`level=${lvl}`);
      const dist = val('distance', ''); if (dist) parts.push(`distance=${dist}`);
      const scores = val('scores', ''); if (scores) parts.push(`scores=${wrapBrace(scores)}`);
      const ox = val('origin.x', ''), oy = val('origin.y', ''), oz = val('origin.z', ''); if (ox && oy && oz) parts.push(`x=${ox},y=${oy},z=${oz}`);
      const dx = val('dx', ''), dy = val('dy', ''), dz = val('dz', '');
      if (dx !== '') parts.push(`dx=${dx}`); if (dy !== '') parts.push(`dy=${dy}`); if (dz !== '') parts.push(`dz=${dz}`);
      const limit = val('limit', ''); if (limit) parts.push(`limit=${Math.max(1, int(limit, 1))}`);
      const sort = val('sort', ''); if (sort) parts.push(`sort=${sort}`);
      const nbt = val('nbt', ''); if (nbt) parts.push(`nbt=${wrapBrace(nbt)}`);
      return `${base}${parts.length ? '[' + parts.join(',') + ']' : ''}`;
    }
  });
})();
