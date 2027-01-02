/* 基岩版表单 B：其余 88 个官方命令注册（基于服务端实测模板）+ execute 现代链构建器
   适配 Minecraft 基岩版 26.71（BDS 1.26.71.1） */
(function () {
  const MC = window.MC, F = MC.F, B = MC.bedrock, H = B.helpers;
  const { val } = MC.form;
  const esc = F.esc;
  const { tplForm, tplAfter, tplBuild } = H;

  // [id, cat, icon, 中文名, 英文用途简述(内部记录), usage, 中文描述]
  const META = [
    ['aimassist', 'player', 'target', '辅助瞄准', '/aimassist <players> clear | set', '为玩家设置或清除辅助瞄准（基岩版特性），可配置角度、最大距离与目标模式。'],
    ['allowlist', 'server', 'shield', '白名单（allowlist）', '/allowlist <add|remove|list|reload> [name]', '管理服务器白名单；allowlist 与 whitelist 在基岩版中均可使用。'],
    ['alwaysday', 'world', 'cloud', '锁定白天', '/alwaysday [lock: Boolean]', '锁定或解除昼夜锁定（等价于 daylock），可选 true / false。'],
    ['camera', 'player', 'eye', '相机视角', '/camera <players> <subcommand>', '基岩版专属相机系统：切换预设、设置位置/旋转/偏移、缓动曲线、跟随实体与淡入淡出。'],
    ['camerashake', 'player', 'spark', '屏幕震动', '/camerashake <add|stop> <players> ...', '给目标玩家添加或停止屏幕震动，可设强度、持续时间与震动类型。'],
    ['changesetting', 'server', 'sliders', '更改世界设置', '/changesetting <setting> <value>', '修改服务器运行设置（allow-cheats 等），选项与布尔值均经服务端实测。'],
    ['clear', 'item', 'box', '清除物品', '/clear [player] [item] [data] [maxCount]', '从目标玩家背包中清除指定物品；物品留空可清除全部物品。'],
    ['clearspawnpoint', 'world', 'map', '清除重生点', '/clearspawnpoint [player]', '清除指定玩家（或全部玩家）的重生点设置。'],
    ['clone', 'world', 'layers', '克隆方块区域', '/clone <from> <to> <destination> [maskMode] [cloneMode]', '将一个区域的方块复制到另一位置，支持 replace/masked/filtered 与 normal/force/move。'],
    ['connect', 'server', 'globe', '连接服务器', '/connect <serverUri>', '让客户端连接到指定服务器地址（用于服务器内部跳转）。'],
    ['controlscheme', 'player', 'sliders', '控制方案', '/controlscheme <players> clear | set', '设置或重置玩家的相机控制方案（camera_relative / player_relative）。'],
    ['damage', 'entity', 'heart', '造成伤害', '/damage <target> <amount> [cause]', '对目标造成指定数值的伤害，可选择 30 种伤害来源并指定攻击者实体。'],
    ['daylock', 'world', 'cloud', '昼夜锁定', '/daylock [lock: Boolean]', '锁定当前时间不再流逝（等价于 alwaysday）。'],
    ['deop', 'server', 'shield', '撤销管理员权限', '/deop <player>', '撤销目标玩家的服务器 OP 管理员权限。'],
    ['dialogue', 'entity', 'chat', 'NPC 对话', '/dialogue <change|open> <npc> ...', '打开 NPC 对话界面或更改当前对话场景（主要用于地图制作与教育版 NPC）。'],
    ['difficulty', 'world', 'sliders', '游戏难度', '/difficulty <difficulty>', '设置世界难度：peaceful / easy / normal / hard（不接受数字别名，已按实测精简）。'],
    ['editor-allowlist', 'server', 'shield', '编辑器白名单重载', '/editor-allowlist reload', '重新加载编辑器白名单配置。'],
    ['effect', 'player', 'spark', '状态效果', '/effect <player> <effect> [seconds] [amplifier] [hideParticles]', '给予或清除玩家状态效果；支持 give/clear 模式与 37 种实测效果选择器。'],
    ['enchant', 'player', 'book', '附魔物品', '/enchant <player> <enchantment> [level]', '为玩家主手物品附加附魔（默认附魔选择器，另提供数字 ID 变体）。'],
    ['event', 'entity', 'spark', '触发实体事件', '/event entity <target> <eventName>', '向目标实体发送一个实体事件（如 minecraft:entity_spawned），用于行为包逻辑。'],
    ['fill', 'world', 'block', '填充方块', '/fill <from> <to> <block> [blockStates] [mode]', '用指定方块填充长方体区域，支持方块状态（默认 []）与 replace/destroy/keep/hollow/outline。'],
    ['fog', 'player', 'cloud', '迷雾效果', '/fog <victim> <push|pop|remove> ...', '为玩家推送或移除自定义迷雾；服务端实测有效模式为 push、pop、remove（help 中的 delete 为失效文本）。'],
    ['function', 'data', 'play', '执行函数', '/function <filepath>', '执行行为包中的 .mcfunction 函数；包含空格的路径会自动加双引号。'],
    ['gamemode', 'player', 'sliders', '游戏模式', '/gamemode <gameMode> [player]', '切换玩家游戏模式：survival / creative / adventure / spectator（另含数字模式变体）。'],
    ['gametest', 'data', 'bug', 'GameTest 测试', '/gametest <subcommand>', '运行与管理 GameTest 结构测试（create、run、runset、stopall 等）。'],
    ['help', 'server', 'help', '帮助信息', '/help [page|command]', '在聊天栏输出指令帮助页或指定命令用法。'],
    ['hud', 'player', 'monitor', 'HUD 界面元素', '/hud <targets> <hide|reset> [hudElement]', '隐藏或重置玩家 HUD 元素（hotbar、crosshair、health 等 9 种实测元素）。'],
    ['inputpermission', 'player', 'sliders', '输入权限', '/inputpermission <query|set> ...', '查询或设置玩家某项输入权限（camera / movement / jump / sneak）的启用状态。'],
    ['kick', 'server', 'kick', '踢出玩家', '/kick <name> [reason]', '将目标玩家踢出服务器，可附带显示原因。'],
    ['kill', 'entity', 'skull', '杀死实体', '/kill [target]', '立即杀死指定目标实体或玩家；留空目标时由游戏默认规则处理。'],
    ['list', 'server', 'list', '在线玩家列表', '/list', '列出当前在线玩家数量与名单（无参数）。'],
    ['locate', 'world', 'map', '定位结构/群系', '/locate structure|biome|poi ...', '查找最近的结构、群系或兴趣点（POI）。群系 ID 自动带 minecraft: 前缀；另含直接 structure 变体。'],
    ['loot', 'item', 'chest', '战利品表', '/loot <give|spawn|insert|replace> ...', '从战利品表生成或发放物品。战利品表路径无需写 loot_tables/ 前缀（BDS 会自动补全）。'],
    ['me', 'text', 'chat', '个人动作消息', '/me <message>', '以执行者身份发送一条动作叙述消息到聊天栏。'],
    ['mobevent', 'entity', 'creeper', '生物事件开关', '/mobevent <event> [value]', '开关指定生物事件（劫掠者巡逻、流浪商人、末影龙事件），留空值可查询状态。'],
    ['msg', 'text', 'chat', '私信玩家', '/msg <target> <message>', '向指定玩家发送私聊消息（与 tell、w 同义）。'],
    ['music', 'text', 'play', '音乐播放', '/music <play|queue|stop|pause|resume> ...', '控制玩家音乐播放：播放曲目、加入队列、暂停、恢复或停止。'],
    ['op', 'server', 'shield', '授予管理员', '/op <player>', '授予目标玩家服务器 OP 管理员权限。'],
    ['ops', 'server', 'shield', 'OP 权限管理', '/ops <set|list|reload>', '新版 OP 权限管理指令（set / list / reload），与 permission 指令对应。'],
    ['packstack', 'server', 'layers', '包栈信息', '/packstack <client|server>', '在聊天栏输出客户端或服务端行为包/资源包栈信息，支持 verbose 等选项。'],
    ['particle', 'world', 'spark', '生成粒子', '/particle <effect> [position]', '在指定位置生成粒子效果（如 minecraft:basic_flame_particle）。'],
    ['permission', 'server', 'shield', '玩家权限等级', '/permission <set|list|reload> ...', '查询或设置玩家权限等级（member / operator / visitor），需配合目标与等级参数。'],
    ['place', 'world', 'frame', '放置结构/地物', '/place structure|feature|jigsaw ...', '在世界中放置完整结构、地物或拼图池。常用结构可通过选择按钮挑选。'],
    ['playanimation', 'entity', 'play', '播放动画', '/playanimation <entity> <animation> ...', '让目标实体播放指定的客户端动画（如 animation.zombie.swimming）。'],
    ['playsound', 'text', 'spark', '播放音效', '/playsound <sound> [player] [position] [volume] [pitch] [minimumVolume]', '在指定位置向玩家播放音效（如 random.pop）。'],
    ['recipe', 'item', 'book', '配方解锁', '/recipe <give|take> <player> <recipe>', '解锁或收回玩家已知的合成配方（配方 ID 可含命名空间）。'],
    ['reload', 'server', 'reload', '重载行为包函数', '/reload', '重新加载服务器行为包中的函数等数据（实验性功能/函数开发常用）。'],
    ['reloadconfig', 'server', 'reload', '重载配置', '/reloadconfig', '重新加载服务器配置（如权限与白名单相关配置）。'],
    ['reloadpacketlimitconfig', 'server', 'reload', '重载数据包限制', '/reloadpacketlimitconfig', '重新加载网络数据包频率限制配置。'],
    ['replaceitem', 'item', 'chest', '替换槽位物品', '/replaceitem <block|entity> ...', '将指定方块容器或实体装备槽位的物品替换为新物品，支持数量、data 与组件 JSON。'],
    ['ride', 'entity', 'creeper', '骑乘关系', '/ride <riders> ...', '设置实体骑乘关系（start_riding、stop_riding、evict_riders 等），可设传送与填充规则。'],
    ['save', 'server', 'save', '世界存档保存', '/save <hold|query|resume>', '控制世界存档写入挂起、查询状态或恢复（配合服务端备份脚本使用）。'],
    ['say', 'text', 'chat', '广播消息', '/say <message>', '以服务器或执行者身份向所有玩家广播聊天消息。'],
    ['schedule', 'data', 'clock', '计划任务', '/schedule <delay|on_area_loaded|clear> ...', '延迟或在区域加载后执行函数。时间支持 D（天）/ S（秒）/ T（刻）后缀自动拼接。'],
    ['scoreboard', 'data', 'trophy', '计分板', '/scoreboard <objectives|players> ...', '创建/删除计分板目标、修改玩家分数、运算与列表显示；模板覆盖 11 种实测用法。'],
    ['script', 'data', 'chip', '脚本调试器', '/script debugger ...', '控制脚本引擎调试器连接（close 等子命令）。'],
    ['scriptevent', 'data', 'chip', '发送脚本事件', '/scriptevent <messageId> <message>', '向行为包脚本环境发送自定义事件消息（供 @minecraft/server 监听）。'],
    ['sendshowstoreoffer', 'player', 'package', '推送商城商品', '/sendshowstoreoffer <player> ...', '向玩家发送商城推荐商品或跳转页面指令。'],
    ['serveridentity', 'server', 'shield', '服务器身份信息', '/serveridentity status', '查询服务器身份相关信息（status）。'],
    ['setblock', 'world', 'block', '放置单个方块', '/setblock <position> <block> [blockStates] [mode]', '在指定坐标放置一个方块，支持方块状态（默认 []）与 replace/destroy/keep。'],
    ['setmaxplayers', 'server', 'shield', '最大在线人数', '/setmaxplayers <maxPlayers>', '设置当前服务器允许的最大同时在线玩家数量。'],
    ['setworldspawn', 'world', 'globe', '设置世界出生点', '/setworldspawn [spawnPoint]', '设置世界的默认出生点坐标（留空坐标框可省略参数）。'],
    ['spawnpoint', 'player', 'map', '玩家重生点', '/spawnpoint [player] [spawnPos]', '设置指定玩家或当前玩家的个人重生点位置。'],
    ['spreadplayers', 'player', 'globe', '分散玩家/实体', '/spreadplayers <x> <z> <spreadDistance> <maxRange> <target>', '将目标实体围绕中心坐标随机分散到指定范围外，可设最大高度。'],
    ['stop', 'server', 'stop', '关闭服务器', '/stop', '安全保存并关闭服务端（危险运维指令，请确认后使用）。'],
    ['stopsound', 'text', 'spark', '停止音效', '/stopsound <targets> [sound]', '停止指定玩家正在播放的全部或某一种音效。'],
    ['structure', 'world', 'save', '结构方块保存/加载', '/structure save|load|delete ...', '将区域保存为命名结构或从结构文件加载到世界，支持旋转、镜像、完整度等参数。'],
    ['summon', 'entity', 'creeper', '召唤实体', '/summon <entityType> [nameTag|pos] [spawnPos]', '在指定位置召唤生物（103 种实测实体选择器），提供名称标签、旋转角度与生成事件变体。'],
    ['tag', 'entity', 'target', '实体标签', '/tag <entity> <add|remove> <tag>', '为实体添加或移除指定标签（tag），配合选择器 tag= 条件使用。'],
    ['teleport', 'player', 'target', '传送（teleport）', '/teleport <victim|destination> [destination] ...', '将目标传送到指定坐标或另一实体处，支持朝向、偏航/俯仰与维度参数变体。'],
    ['tell', 'text', 'chat', '私信（tell）', '/tell <target> <message>', '向指定玩家发送私聊消息（msg / w 的同义指令）。'],
    ['tellraw', 'text', 'chat', 'RawText 富文本消息', '/tellraw <target> <raw json message>', '发送带格式、点击事件或选择器的 RawText JSON 消息，自动压缩为紧凑 JSON。'],
    ['testfor', 'data', 'test', '检测目标', '/testfor <target>', '检测是否有匹配选择器的实体存在（常用于旧式命令方块条件检测）。'],
    ['testforblock', 'data', 'test', '检测方块', '/testforblock <position> <tileName> [dataValue]', '检测指定坐标是否为某种方块（可附带方块状态参数）。'],
    ['testforblocks', 'data', 'test', '检测区域方块', '/testforblocks <begin> <end> <destination> [masked|all]', '检测两个区域的方块是否匹配，支持 masked 或 all 扫描模式。'],
    ['tickingarea', 'world', 'clock', '常加载区块', '/tickingarea <add|remove|list> ...', '添加、移除或列出常加载区块（ ticking area ），保持区域无需玩家也在运行。'],
    ['time', 'world', 'clock', '时间控制', '/time add|set|query|pause|resume ...', '调整、查询或暂停/恢复时间，支持 day/noon 等时间预设与自定义时钟名称。'],
    ['title', 'text', 'chat', '屏幕标题', '/title <player> <title|subtitle|actionbar> <titleText>', '在玩家屏幕中央、副标题或快捷栏上方显示标题文字。'],
    ['titleraw', 'text', 'chat', 'RawText 标题', '/titleraw <player> <titleLocation> <json>', '用 RawText JSON 在玩家屏幕显示富文本标题、副标题或快捷栏提示。'],
    ['toggledownfall', 'world', 'cloud', '切换降雨/雷暴', '/toggledownfall', '切换当前世界的降雨或雷暴天气开关（无参数）。'],
    ['tp', 'player', 'target', '传送（tp）', '/tp <victim|destination> [destination] ...', 'teleport 的简写指令，支持全部 10 种已实测位置/朝向变体。'],
    ['transfer', 'server', 'globe', '转移玩家服务器', '/transfer <pfidOrMSA> <server> [port]', '将指定玩家转移到另一台服务器地址与端口。'],
    ['w', 'text', 'chat', '私信（w）', '/w <target> <message>', '向指定玩家发送私聊消息（tell / msg 的同义指令）。'],
    ['weather', 'world', 'cloud', '天气设置', '/weather <clear|rain|thunder> [duration]', '设置天气为晴天、雨天或雷暴，可附带持续秒数或查询当前天气。'],
    ['whitelist', 'server', 'shield', '白名单（whitelist）', '/whitelist <add|remove|list|reload> [name]', '白名单管理的兼容名称（与 allowlist 等价），提供相同的实测操作选项。'],
    ['wsserver', 'server', 'globe', 'WebSocket 连接', '/wsserver <serverUri>', '连接指定的 WebSocket 服务（用于旧版代码连接器）。'],
    ['xp', 'player', 'spark', '经验值/等级', '/xp <amount> [player]', '给予玩家经验值或经验等级（等级模式自动附加 L 后缀，如 xp 5L @p）。'],
  ];
  // 补全 list 图标中不存在的键
  META.forEach(m => { if (m[2] === 'list' || m[2] === 'reload' || m[2] === 'stop' || m[2] === 'test' || m[2] === 'clock') m[2] = ({ list: 'trophy', reload: 'layers', stop: 'box', test: 'target', clock: 'monitor' })[m[2]] || 'sliders'; });
  // 'clock' icon 是否存在不影响（MC.icon 对未知 key 有回退），此处仍统一映射为已确认图标

  META.forEach(([id, cat, icon, name, usage, desc]) => {
    B.defCmd({
      id, cat, icon, name, usage, desc,
      render: tplForm(id),
      afterRender: tplAfter(id),
      build: tplBuild(id)
    });
  });

  // ══════════ 专用表单：现代 execute 子句链构建器 ══════════
  const CLAUSE_TYPES = [
    ['as', 'as 切换执行者'], ['at', 'at 切换位置视角'], ['positioned', 'positioned 指定坐标'],
    ['positioned as', 'positioned as 对齐实体坐标'], ['rotated', 'rotated 指定朝向角度'], ['rotated as', 'rotated as 对齐实体朝向'],
    ['facing', 'facing 面向坐标'], ['facing entity', 'facing entity 面向实体'], ['in', 'in 切换维度'],
    ['anchored', 'anchored 锚点（眼/脚）'], ['align', 'align 对齐坐标轴'],
    ['if block', 'if block 检测方块'], ['if blocks', 'if blocks 比较区域'],
    ['if entity', 'if entity 检测实体'], ['if score matches', 'if score ... matches 分数区间'],
    ['if score =', 'if score 分数比较'], ['unless block', 'unless block 方块非条件'],
    ['unless blocks', 'unless blocks 区域非条件'], ['unless entity', 'unless entity 实体非条件'],
    ['unless score matches', 'unless score ... matches 分数非条件']
  ];
  const CLAUSE_LABEL = Object.fromEntries(CLAUSE_TYPES);
  let chain = [{ type: 'as', target: '@a' }];
  let chainHost = null;

  function clauseFields(c, i) {
    const p = 'ex_' + i + '_';
    const t = c.type;
    const target = (k, lbl, dv) => F.text(p + k, lbl, c[k] != null ? c[k] : dv, { mono: true, optional: false });
    const num = (k, lbl, dv) => F.text(p + k, lbl, c[k] != null ? c[k] : dv, { mono: true });
    const co = (k, lbl) => F.coords(p + k, lbl, [c[k + '.x'] || '~', c[k + '.y'] || '~', c[k + '.z'] || '~'], { optional: false });
    const sel = (k, lbl, opts, dv) => F.select(p + k, lbl, opts, c[k] || dv, { optional: false });
    switch (t) {
      case 'as': case 'at': case 'positioned as': case 'rotated as':
        return target('target', '目标实体 / 选择器', '@p');
      case 'positioned': case 'facing':
        return co('pos', '坐标位置');
      case 'rotated':
        return num('yaw', '偏航角 yaw', '0') + num('pitch', '俯仰角 pitch', '0');
      case 'facing entity':
        return target('target', '看向的实体', '@p') + sel('anchor', '锚点', [{ v: 'eyes', l: 'eyes · 眼睛' }, { v: 'feet', l: 'feet · 脚部' }], 'eyes');
      case 'in':
        return sel('dim', '目标维度', H.selOpts(H.E.dimensions), 'overworld');
      case 'anchored':
        return sel('anchor', '锚点位置', [{ v: 'eyes', l: 'eyes · 眼睛' }, { v: 'feet', l: 'feet · 脚部' }], 'eyes');
      case 'align':
        return F.text(p + 'axes', '对齐轴（x/y/z 组合，如 xyz 或 xz）', c.axes || 'xyz', { mono: true });
      case 'if block': case 'unless block':
        return co('pos', '检测坐标') + F.text(p + 'block', '方块 ID', c.block || 'stone', { mono: true });
      case 'if blocks': case 'unless blocks':
        return co('b1', '区域起点') + co('b2', '区域终点') + co('dst', '对比目标坐标') + sel('scan', '扫描模式', H.selOpts(H.E.blockScanModes), 'all');
      case 'if entity': case 'unless entity':
        return target('target', '检测目标实体', '@e[type=zombie]');
      case 'if score matches': case 'unless score matches':
        return target('target', '目标实体', '@p') + F.text(p + 'obj', '计分板名称', c.obj || 'score', { mono: true }) + F.text(p + 'range', '分数区间（如 1..10 或 5）', c.range || '1..10', { mono: true });
      case 'if score =':
        return target('target', '目标实体', '@p') + F.text(p + 'obj', '目标计分板', c.obj || 'score', { mono: true }) +
          sel('op', '比较运算符', H.selOpts(H.E.cmpOps), '=') + target('src', '来源实体', '@p') + F.text(p + 'sobj', '来源计分板', c.sobj || 'score2', { mono: true });
      default:
        return '';
    }
  }

  function readChainFromDom() {
    if (!chainHost) return;
    chainHost.querySelectorAll('[data-ex-row]').forEach(rowEl => {
      const i = Number(rowEl.getAttribute('data-ex-row'));
      const c = chain[i];
      if (!c) return;
      const p = 'ex_' + i + '_';
      rowEl.querySelectorAll('input, select').forEach(inp => {
        const nm = inp.getAttribute('name') || '';
        if (nm.indexOf(p) !== 0) return;
        const key = nm.slice(p.length);
        c[key] = inp.value;
      });
    });
  }

  function coordVals(c, base) {
    // F.coords names are ex_i_pos.x etc -> stored as 'pos.x'
    const x = c[base + '.x'] || '~', y = c[base + '.y'] || '~', z = c[base + '.z'] || '~';
    return x + ' ' + y + ' ' + z;
  }

  function clauseTokens(c) {
    switch (c.type) {
      case 'as': case 'at': case 'positioned as': case 'rotated as':
        return [c.type, (c.target || '@p').trim()];
      case 'positioned': case 'facing':
        return [c.type, coordVals(c, 'pos')];
      case 'rotated':
        return ['rotated', c.yaw || '0', c.pitch || '0'];
      case 'facing entity':
        return ['facing', 'entity', c.target || '@p', c.anchor || 'eyes'];
      case 'in':
        return ['in', c.dim || 'overworld'];
      case 'anchored':
        return ['anchored', c.anchor || 'eyes'];
      case 'align':
        return ['align', (c.axes || 'xyz').replace(/[^xyz]/gi, '') || 'xyz'];
      case 'if block': case 'unless block':
        return c.type.split(' ').concat([coordVals(c, 'pos'), H.bare(c.block || 'stone', 'stone')]);
      case 'if blocks': case 'unless blocks':
        return c.type.split(' ').concat([coordVals(c, 'b1'), coordVals(c, 'b2'), coordVals(c, 'dst'), c.scan || 'all']);
      case 'if entity': case 'unless entity':
        return c.type.split(' ').concat([c.target || '@e[type=zombie]']);
      case 'if score matches': case 'unless score matches':
        return [c.type.split(' ')[0], 'score', c.target || '@p', c.obj || 'score', 'matches', (c.range || '1..10').trim()];
      case 'if score =':
        return ['if', 'score', c.target || '@p', c.obj || 'score', c.op || '=', c.src || '@p', c.sobj || 'score2'];
      default:
        return [];
    }
  }

  function renderChainBox() {
    if (!chainHost) return;
    if (!chain.length) {
      chainHost.innerHTML = `<div class="notice notice-warn" style="margin-bottom:12px">当前没有条件子句，将直接以当前位置执行 run 命令（等价于 execute run ...）。</div>`;
      return;
    }
    chainHost.innerHTML = chain.map((c, i) =>
      `<div class="b-ex-clause" data-ex-row="${i}" style="border:1px solid var(--line, rgba(255,255,255,.12));border-radius:10px;padding:12px;margin-bottom:10px">` +
        `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">` +
          `<strong>#${i + 1} · ${esc(CLAUSE_LABEL[c.type] || c.type)}</strong>` +
          `<button type="button" class="chip" data-ex-del="${i}">移除该子句</button>` +
        `</div>` + F.grid(clauseFields(c, i), 2) +
      `</div>`
    ).join('');
    if (MC.bindPickers) MC.bindPickers(chainHost);
  }

  B.defCmd({
    id: 'execute', cat: 'data', icon: 'chip', name: '命令执行链（execute）',
    usage: '/execute <subcommands...> run <command>',
    desc: '现代 execute 子句链构建器：按任意顺序叠加 as / at / positioned / rotated / in / if / unless 子句，最后以 run 执行命令。旧式 execute @e ~ ~ ~ 语法在 1.26.71 已被服务端移除，此处只生成实测可用的现代语法。',
    render() {
      const typeOpts = CLAUSE_TYPES.map(([v, l]) => `<option value="${esc(v)}">${esc(l)}</option>`).join('');
      const html = F.section('现代 execute 链', '按需叠加子句（顺序自由，与 Java 版 execute 链逻辑一致但语法按基岩版实测规则输出）。所有子句类型均已通过 BDS 1.26.71.1 实测。',
        `<div class="quick-chips" style="margin:0 0 12px"><span>快速示例</span>` +
        `<button type="button" class="chip" data-ex-preset="as_at">as @a at @s</button>` +
        `<button type="button" class="chip" data-ex-preset="ifblock">if block ~ ~ ~ air</button>` +
        `<button type="button" class="chip" data-ex-preset="dim">in nether + as @p</button>` +
        `<button type="button" class="chip" data-ex-preset="clear">清空子句</button></div>` +
        `<div class="field-grid cols-2" style="align-items:end">` +
          `<div class="field"><div class="field-label"><span>选择要添加的子句类型</span></div><div class="select-wrap"><select class="inp" id="ex-new-type">${typeOpts}</select></div></div>` +
          `<div class="field"><button type="button" class="btn primary" data-ex-add style="width:100%">＋ 添加子句到链末尾</button></div>` +
        `</div>` +
        `<div id="b-ex-list" style="margin-top:14px"></div>`, { icon: 'chip' }) +
        F.section('最终执行命令（run）', '自动拼接在链末尾的 run 之后；无需输入开头的 /。', F.grid(
          F.text('exRun', '要执行的命令', 'say Hello', { mono: true, placeholder: 'say Hello 或 give @s diamond', help: '示例：say Hello、tp @s ~ ~ 10、scoreboard players add @a score 1' }), 1), { icon: 'play' });
      return '<div class="b-ex-wrap">' + html + '</div>';
    },
    afterRender(form) {
      const wrap = form.querySelector('.b-ex-wrap');
      if (!wrap) return;
      chainHost = wrap.querySelector('#b-ex-list');
      if (!chain.length) chain = [{ type: 'as', target: '@a' }];
      renderChainBox();
      wrap.addEventListener('click', e => {
        const addBtn = e.target.closest('[data-ex-add]');
        if (addBtn) {
          readChainFromDom();
          const sel = form.querySelector('#ex-new-type');
          const t = sel ? sel.value : 'as';
          chain.push({ type: t });
          renderChainBox();
          if (MC.App && MC.App.rebuild) MC.App.rebuild();
          return;
        }
        const delBtn = e.target.closest('[data-ex-del]');
        if (delBtn) {
          readChainFromDom();
          chain.splice(Number(delBtn.getAttribute('data-ex-del')), 1);
          renderChainBox();
          if (MC.App && MC.App.rebuild) MC.App.rebuild();
          return;
        }
        const pr = e.target.closest('[data-ex-preset]');
        if (pr) {
          const k = pr.getAttribute('data-ex-preset');
          if (k === 'clear') chain = [];
          else if (k === 'as_at') chain = [{ type: 'as', target: '@a' }, { type: 'at', target: '@s' }];
          else if (k === 'ifblock') chain = [{ type: 'if block' }];
          else if (k === 'dim') chain = [{ type: 'in', dim: 'nether' }, { type: 'as', target: '@p' }];
          renderChainBox();
          if (MC.App && MC.App.rebuild) MC.App.rebuild();
        }
      });
    },
    build() {
      readChainFromDom();
      const flat = [];
      chain.forEach(c => { clauseTokens(c).forEach(t => t.split(/\s+/).filter(Boolean).forEach(x => flat.push(x))); });
      flat.push('run');
      const rc = String(val('exRun', 'say Hello') || 'say Hello').trim().replace(/^\/+/, '');
      if (rc) flat.push(...rc.split(/\s+/));
      return '/execute ' + flat.join(' ');
    }
  });

  // 更新版本档案的指令顺序：give 在最前，其余按分类与注册顺序排列
  const catOrder = B.categories.map(c => c.id);
  B.cmdOrder.sort((a, b) => {
    if (a === 'give') return -1;
    if (b === 'give') return 1;
    const ia = catOrder.indexOf((B.cmdMap[a] || {}).cat), ib = catOrder.indexOf((B.cmdMap[b] || {}).cat);
    return ia - ib;
  });
  if (MC.versions && MC.versions.byId && MC.versions.byId['bedrock-latest']) {
    MC.versions.byId['bedrock-latest'].commands = B.cmdOrder.slice();
  }
})();
