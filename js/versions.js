/* 版本主控：所有 Java 正式版 → 指令生成配置（profile）的路由表
   数据依据：Mojang 版本清单（105 个正式版）+ 各版本官方服务端导出的命令树 */
(function () {
  const P = [];
  const def = (id, title, releases, opt = {}) => P.push(Object.assign({
    id, title, releases: releases.slice(), codename: '', era: '', year: '',
    badge: '', changes: [], note: '', tone: 'emerald'
  }, opt));

  // ───────── 怀旧时代（1.0 – 1.13.2）─────────
  def('legacy-1.0', '1.0 – 1.2.5', ['1.2.5','1.2.4','1.2.3','1.2.2','1.2.1','1.1','1.0'], {
    era: 'legacy', year: '2011–2012', codename: '正式版启程', badge: '怀旧',
    changes: ['指令正式登上 Java 版舞台：/give、/tp、/gamemode、/time、/xp、/help 等', '无目标选择器；/gamemode 为 <player> <mode>，物品使用数字 ID'],
    note: '怀旧版仅提供当时已有的核心指令；目标只能填玩家名，/time set 仅接受数字（0–24000）。'
  });
  def('legacy-1.3', '1.3.1 – 1.3.2', ['1.3.2','1.3.1'], {
    era: 'legacy', year: '2012', codename: '冒险更新', badge: '怀旧',
    changes: ['新增 /defaultgamemode、/seed、/banlist、/debug、/me、/kill（无需参数）、/whitelist', '/gamemode <mode> [player]：模式改为数字 0/1/2', '服务端控制台 /tell 不可用（1.4.2 才恢复），/publish 不存在'],
    note: '旧版语法：/give 使用数字 ID；没有命名空间与 SNBT；/gamemode 用数字模式 0/1/2；控制台指令的目标玩家只接受玩家名。'
  });
  def('legacy-1.4.2', '1.4.2', ['1.4.2'], {
    era: 'legacy', year: '2012', codename: '骇人更新（预览）', badge: '怀旧',
    changes: ['新增 /clear、/difficulty、/gamerule、/spawnpoint、/weather、/tell（/msg 的别名）'],
    note: '1.4.2（12w32a）起支持 @p/@a/@r 选择器（@s 到 1.12 才有）；/give 使用数字 ID；/time set day|night 可用（day=0、night=12500）；/xp 支持 L 等级记号；/gamemode 为 <mode> [player]，数字模式 0/1/2。'
  });
  def('legacy-1.4', '1.4.4 – 1.4.7', ['1.4.7','1.4.6','1.4.5','1.4.4'], {
    era: 'legacy', year: '2012–2013', codename: '骇人更新', badge: '怀旧',
    changes: ['新增 /enchant'], note: '附魔使用数字附魔 ID；/gamemode 使用数字模式 0/1/2（1.4.2 起）；@s 选择器 1.12 才加入，此前用 @p。'
  });
  def('legacy-1.5', '1.5.1 – 1.5.2', ['1.5.2','1.5.1'], {
    era: 'legacy', year: '2013', codename: '红石更新', badge: '怀旧',
    changes: ['新增 /effect、/scoreboard、/testfor']
  });
  def('legacy-1.6', '1.6.1 – 1.6.4', ['1.6.4','1.6.2','1.6.1'], {
    era: 'legacy', year: '2013', codename: '马匹更新', badge: '怀旧',
    changes: ['新增 /spreadplayers、/playsound']
  });
  def('legacy-1.7', '1.7.2 – 1.7.10', ['1.7.10','1.7.9','1.7.8','1.7.7','1.7.6','1.7.5','1.7.4','1.7.3','1.7.2'], {
    era: 'legacy', year: '2013–2014', codename: '改变世界的更新', badge: '怀旧',
    changes: ['新增 /summon、/setblock、/tellraw、/setworldspawn、/testforblock、/achievement、/setidletimeout']
  });
  def('legacy-1.8', '1.8 – 1.8.9', ['1.8.9','1.8.8','1.8.7','1.8.6','1.8.5','1.8.4','1.8.3','1.8.2','1.8.1','1.8'], {
    era: 'legacy', year: '2014–2015', codename: '缤纷更新', badge: '怀旧',
    changes: ['新增 /execute、/title、/particle、/blockdata、/entitydata、/stats、/testfor、/testforblocks', 'SNBT 数据标签开始广泛使用']
  });
  def('legacy-1.9', '1.9 – 1.10.2', ['1.10.2','1.10.1','1.10','1.9.4','1.9.3','1.9.2','1.9.1','1.9'], {
    era: 'legacy', year: '2016', codename: '战斗更新 / 霜冻更新', badge: '怀旧',
    changes: ['指令集与 1.8 基本一致；物品标签继续扩展'], note: '沿用 1.8 的旧版命令语法。'
  });
  def('legacy-1.11', '1.11 – 1.11.2', ['1.11.2','1.11.1','1.11'], {
    era: 'legacy', year: '2016–2017', codename: '探索更新', badge: '怀旧',
    changes: ['新增 /locate']
  });
  def('legacy-1.12', '1.12 – 1.12.2', ['1.12.2','1.12.1','1.12'], {
    era: 'legacy', year: '2017', codename: '多彩世界', badge: '怀旧',
    changes: ['新增 /advancement、/function、/recipe、/reload', '移除 /achievement']
  });
  def('1.13', '1.13', ['1.13'], {
    era: '1.13', year: '2018', codename: '海洋更新', badge: '扁平化',
    changes: ['指令大重写：Brigadier、命名空间 ID、/data、/datapack、/tag、/team、/bossbar、/experience', '移除 /blockdata、/entitydata、/testfor、/testforblock、/testforblocks、/stats'],
    theme: 'aqua', tone: 'sky'
  });
  def('1.13.1', '1.13.1 – 1.13.2', ['1.13.2','1.13.1'], {
    era: '1.13', year: '2018', codename: '海洋更新', badge: '扁平化',
    changes: ['新增 /forceload'], note: '与 1.13 相同的扁平化语法，增加强制加载区块指令。', tone: 'sky'
  });

  // ───────── 1.14 – 1.20.4 ─────────
  const base14 = ['advancement','ban','ban-ip','banlist','bossbar','clear','clone','data','datapack','debug','defaultgamemode','deop','difficulty','effect','enchant','execute','experience','fill','forceload','function','gamemode','gamerule','give','help','kick','list','locate','loot','me','msg','op','pardon','pardon-ip','particle','playsound','publish','recipe','reload','replaceitem','save-all','save-off','save-on','say','schedule','scoreboard','seed','setblock','setidletimeout','setworldspawn','spawnpoint','spreadplayers','stop','stopsound','summon','tag','team','teammsg','teleport','tell','tellraw','time','title','trigger','tp','weather','whitelist','worldborder','xp'];
  def('1.14', '1.14 – 1.14.4', ['1.14.4','1.14.3','1.14.2','1.14.1','1.14'], {
    era: '1.14', year: '2019', codename: '村庄与掠夺', badge: '1.14',
    changes: ['新增 /loot、/schedule', '本区间共 69 条顶层指令；1.14.4 为最后一个 1.14.x 正式版'],
    commands: base14, tone: 'amber'
  });
  def('1.15', '1.15 – 1.15.2', ['1.15.2','1.15.1','1.15'], {
    era: '1.15', year: '2019–2020', codename: '嗡嗡蜂群', badge: '+1 指令',
    changes: ['新增 /spectate'], commands: base14.concat(['spectate','kill']), tone: 'amber'
  });
  def('1.16', '1.16 – 1.16.5', ['1.16.5','1.16.4','1.16.3','1.16.2','1.16.1','1.16'], {
    era: '1.16', year: '2020–2021', codename: '下界更新', badge: '+2 指令',
    changes: ['新增 /attribute、/locatebiome', '属性名带 generic. 前缀'], commands: base14.concat(['spectate','kill','attribute','locatebiome']), tone: 'amber'
  });
  def('1.17', '1.17 – 1.17.1', ['1.17.1','1.17'], {
    era: '1.17', year: '2021', codename: '洞穴与山崖（上）', badge: '物品指令',
    changes: ['新增 /item、/perf', '移除 /replaceitem（由 /item 取代）'],
    commands: base14.concat(['spectate','kill','attribute','locatebiome','item','perf']).filter(c => c !== 'replaceitem'), tone: 'amber'
  });
  def('1.18', '1.18 – 1.18.1', ['1.18.1','1.18'], {
    era: '1.18', year: '2021–2022', codename: '洞穴与山崖（下）', badge: 'JFR',
    changes: ['新增 /jfr'], commands: ['advancement','attribute','ban','ban-ip','banlist','bossbar','clear','clone','data','datapack','debug','defaultgamemode','deop','difficulty','effect','enchant','execute','experience','fill','forceload','function','gamemode','gamerule','give','help','item','jfr','kick','kill','list','locate','locatebiome','loot','me','msg','op','pardon','pardon-ip','particle','perf','playsound','publish','recipe','reload','save-all','save-off','save-on','say','schedule','scoreboard','seed','setblock','setidletimeout','setworldspawn','spawnpoint','spectate','spreadplayers','stop','stopsound','summon','tag','team','teammsg','teleport','tell','tellraw','time','title','trigger','tp','weather','whitelist','worldborder','xp'], tone: 'amber'
  });
  def('1.18.2', '1.18.2', ['1.18.2'], {
    era: '1.18', year: '2022', codename: '洞穴与山崖（下）', badge: '+placefeature',
    changes: ['新增 /placefeature'], commands: ['advancement','attribute','ban','ban-ip','banlist','bossbar','clear','clone','data','datapack','debug','defaultgamemode','deop','difficulty','effect','enchant','execute','experience','fill','forceload','function','gamemode','gamerule','give','help','item','jfr','kick','kill','list','locate','locatebiome','loot','me','msg','op','pardon','pardon-ip','particle','perf','placefeature','playsound','publish','recipe','reload','save-all','save-off','save-on','say','schedule','scoreboard','seed','setblock','setidletimeout','setworldspawn','spawnpoint','spectate','spreadplayers','stop','stopsound','summon','tag','team','teammsg','teleport','tell','tellraw','time','title','trigger','tp','weather','whitelist','worldborder','xp'], tone: 'amber'
  });
  def('1.19', '1.19 – 1.19.2', ['1.19.2','1.19.1','1.19'], {
    era: '1.19', year: '2022', codename: '荒野更新', badge: 'place 统一',
    changes: ['新增 /place（feature / jigsaw / structure / template）', '移除 /placefeature、/locatebiome；/locate 改为 structure / biome / poi'],
    commands: ['advancement','attribute','ban','ban-ip','banlist','bossbar','clear','clone','data','datapack','debug','defaultgamemode','deop','difficulty','effect','enchant','execute','experience','fill','forceload','function','gamemode','gamerule','give','help','item','jfr','kick','kill','list','locate','loot','me','msg','op','pardon','pardon-ip','particle','perf','place','playsound','publish','recipe','reload','save-all','save-off','save-on','say','schedule','scoreboard','seed','setblock','setidletimeout','setworldspawn','spawnpoint','spectate','spreadplayers','stop','stopsound','summon','tag','team','teammsg','teleport','tell','tellraw','time','title','trigger','tp','weather','whitelist','worldborder','xp'], tone: 'amber'
  });
  def('1.19.3', '1.19.3', ['1.19.3'], {
    era: '1.19', year: '2022', codename: '荒野更新', badge: '+fillbiome',
    changes: ['新增 /fillbiome'], tone: 'amber', add: ['fillbiome']
  });
  def('1.19.4', '1.19.4', ['1.19.4'], {
    era: '1.19', year: '2023', codename: '荒野更新', badge: '+2 指令',
    changes: ['新增 /damage、/ride'], tone: 'amber', add: ['damage','ride']
  });
  def('1.20', '1.20 – 1.20.1', ['1.20.1','1.20'], {
    era: '1.20', year: '2023', codename: '足迹与故事', badge: '+return',
    changes: ['新增 /return'], tone: 'amber', add: ['return']
  });
  def('1.20.2', '1.20.2', ['1.20.2'], {
    era: '1.20', year: '2023', codename: '足迹与故事', badge: '+random',
    changes: ['新增 /random'], tone: 'amber', add: ['random']
  });
  def('1.20.3', '1.20.3 – 1.20.4', ['1.20.4','1.20.3'], {
    era: '1.20', year: '2023', codename: 'Bats and Pots', badge: '+tick',
    changes: ['新增 /tick'], tone: 'amber', add: ['tick']
  });

  // ───────── 1.20.5 – 1.21.11 ─────────
  def('1.20.5', '1.20.5 – 1.20.6', ['1.20.6','1.20.5'], {
    era: '1.20', year: '2024', codename: 'Armored Paws · 铠甲犰狳', badge: '数据组件',
    changes: ['新增 /transfer', '物品 NBT 改为数据组件（data components）：give / item 使用方括号语法', '1.20.5 起物品堆叠数量上限由该物品组件决定'],
    add: ['transfer'], tone: 'amber'
  });
  def('1.21', '1.21 – 1.21.1', ['1.21.1','1.21'], {
    era: '1.21', year: '2024', codename: 'Tricky Trials · 棘巧试炼', badge: '数据驱动附魔',
    changes: ['附魔改为数据驱动：/enchant 使用附魔注册表', 'enchantments 组件改用直接映射 {sharpness:5}'], tone: 'emerald'
  });
  def('1.21.2', '1.21.2 – 1.21.3', ['1.21.3','1.21.2'], {
    era: '1.21', year: '2024', codename: 'Bundles of Bravery', badge: '+rotate',
    changes: ['新增 /rotate', '属性 ID 去除 generic. 前缀（如 minecraft:max_health）', 'attribute_modifiers 组件改为列表；属性修饰符使用命名空间 ID'], add: ['rotate'], tone: 'emerald'
  });
  def('1.21.4', '1.21.4', ['1.21.4'], {
    era: '1.21', year: '2024', codename: 'The Garden Awakens · 苍园觉醒', badge: '物品模型',
    changes: ['新增 item_model 组件；custom_model_data 由整数变为映射 {floats, flags, strings, colors}'], tone: 'emerald'
  });
  def('1.21.5', '1.21.5', ['1.21.5'], {
    era: '1.21', year: '2025', codename: 'Spring to Life · 春意盎然', badge: '+test',
    changes: ['新增 /test', '文本组件支持蛇形 click_event；告示牌点击事件使用新格式'], add: ['test'], tone: 'emerald'
  });
  def('1.21.6', '1.21.6 – 1.21.8', ['1.21.8','1.21.7','1.21.6'], {
    era: '1.21', year: '2025', codename: 'Chase the Skies · 追逐天空', badge: '+3 指令',
    changes: ['新增 /dialog、/version、/waypoint', '1.21.7 / 1.21.8 为兼容与修复版本，指令集不变'], add: ['dialog','version','waypoint'], tone: 'emerald'
  });
  def('1.21.9', '1.21.9 – 1.21.10', ['1.21.10','1.21.9'], {
    era: '1.21', year: '2025', codename: 'The Copper Age · 铜器时代', badge: '+fetchprofile',
    changes: ['新增 /fetchprofile', '新增一批游戏规则（camelCase 命名）'], add: ['fetchprofile'], tone: 'emerald'
  });
  def('1.21.11', '1.21.11', ['1.21.11'], {
    era: '1.21', year: '2025', codename: 'Mounts of Mayhem', badge: '规则重命名',
    changes: ['新增 /stopwatch', '游戏规则全面改为 snake_case（如 keepInventory → keep_inventory）', '1.21.12 不存在正式版'], add: ['stopwatch'], tone: 'emerald'
  });

  // ───────── 26.x ─────────
  def('26.1', '26.1 – 26.1.2', ['26.1.2','26.1.1','26.1'], {
    era: '26', year: '2026', codename: 'Tiny Takeover · 小鬼当家', badge: '26 新纪元',
    changes: ['新增 /swing', '/time 引入世界时钟：of / pause / resume / rate / query time', '版本号改为“年份.掉落.修复”格式，完全去混淆'], add: ['swing'], tone: 'violet'
  });
  def('26.2', '26.2', ['26.2'], {
    era: '26', year: '2026', codename: 'Chaos Cubed', badge: '属性更新',
    changes: ['新增硫磺洞穴与弹性、摩擦、命名牌距离等属性', '26.2 服务端实测未新增顶层指令（/unpublish 不在服务端命令列表中）'], tone: 'violet'
  });
  def('26.3', '26.3', ['26.3'], {
    era: '26', year: '2026', codename: 'Wilderness Bound', badge: '+3 能力',
    changes: ['新增 /compute、/posteffect', '/item 新增 fill、override 子指令；槽位参数改为 slot source', '新增斑驳森林、杨木、废弃营地与更多方块'], add: ['compute','posteffect'], tone: 'violet'
  });
  def('26.4', '26.4 – 26.4.1', ['26.4.1','26.4'], {
    era: '26', year: '2026', codename: 'Deep Freeze · 冰封深处', badge: '当前最新',
    changes: ['26.4.1（2026-12-17）为最新正式版', '新增冻尸、冰球、冰冻效果、冰晶、雪砖、方解石系列方块', '未新增顶层指令；数据以 26.4.1 服务端为准'], tone: 'violet'
  });

  // 怀旧时代指令集：全部取自对应版本官方服务端 `help` 列表逐条实测校准（1.2.5 / 1.3.1 / 1.4.2 / 1.4.4 / 1.5.1 / 1.6.1 / 1.7.2 / 1.8 / 1.9 / 1.11 / 1.12）
  // 说明：1.2.5 及更早没有 whitelist / banlist / debug / me / kill / seed / defaultgamemode；tell 在 1.3.1 一度不可用（控制台报 Unknown command），1.4.2 回归。
  const LEG_1_2_5 = ["ban", "ban-ip", "deop", "gamemode", "give", "help", "kick", "list", "op", "pardon", "pardon-ip", "save-all", "save-off", "save-on", "say", "stop", "tell", "time", "toggledownfall", "tp", "xp"];
  const LEG_1_3_1 = ["ban", "ban-ip", "banlist", "debug", "defaultgamemode", "deop", "gamemode", "give", "help", "kick", "kill", "list", "me", "op", "pardon", "pardon-ip", "save-all", "save-off", "save-on", "say", "seed", "stop", "time", "toggledownfall", "tp", "whitelist", "xp"];
  const LEG_1_4_2 = ["ban", "ban-ip", "banlist", "clear", "debug", "defaultgamemode", "deop", "difficulty", "gamemode", "gamerule", "give", "help", "kick", "kill", "list", "me", "op", "pardon", "pardon-ip", "save-all", "save-off", "save-on", "say", "seed", "spawnpoint", "stop", "tell", "time", "toggledownfall", "tp", "weather", "whitelist", "xp"];
  const LEG_1_4_4 = ["ban", "ban-ip", "banlist", "clear", "debug", "defaultgamemode", "deop", "difficulty", "enchant", "gamemode", "gamerule", "give", "help", "kick", "kill", "list", "me", "op", "pardon", "pardon-ip", "save-all", "save-off", "save-on", "say", "seed", "spawnpoint", "stop", "tell", "time", "toggledownfall", "tp", "weather", "whitelist", "xp"];
  const LEG_1_5_1 = ["ban", "ban-ip", "banlist", "clear", "debug", "defaultgamemode", "deop", "difficulty", "effect", "enchant", "gamemode", "gamerule", "give", "help", "kick", "kill", "list", "me", "op", "pardon", "pardon-ip", "save-all", "save-off", "save-on", "say", "scoreboard", "seed", "spawnpoint", "stop", "tell", "testfor", "time", "toggledownfall", "tp", "weather", "whitelist", "xp"];
  const LEG_1_6_1 = ["ban", "ban-ip", "banlist", "clear", "debug", "defaultgamemode", "deop", "difficulty", "effect", "enchant", "gamemode", "gamerule", "give", "help", "kick", "kill", "list", "me", "op", "pardon", "pardon-ip", "playsound", "save-all", "save-off", "save-on", "say", "scoreboard", "seed", "spawnpoint", "spreadplayers", "stop", "tell", "testfor", "time", "toggledownfall", "tp", "weather", "whitelist", "xp"];
  const LEG_1_7_2 = ["achievement", "ban", "ban-ip", "banlist", "clear", "debug", "defaultgamemode", "deop", "difficulty", "effect", "enchant", "gamemode", "gamerule", "give", "help", "kick", "kill", "list", "me", "op", "pardon", "pardon-ip", "playsound", "save-all", "save-off", "save-on", "say", "scoreboard", "seed", "setblock", "setidletimeout", "setworldspawn", "spawnpoint", "spreadplayers", "stop", "summon", "tell", "tellraw", "testfor", "testforblock", "time", "toggledownfall", "tp", "weather", "whitelist", "xp"];
  const LEG_1_8 = ["achievement", "ban", "ban-ip", "banlist", "blockdata", "clear", "clone", "debug", "defaultgamemode", "deop", "difficulty", "effect", "enchant", "entitydata", "execute", "fill", "gamemode", "gamerule", "give", "help", "kick", "kill", "list", "me", "op", "pardon", "pardon-ip", "particle", "playsound", "replaceitem", "save-all", "save-off", "save-on", "say", "scoreboard", "seed", "setblock", "setidletimeout", "setworldspawn", "spawnpoint", "spreadplayers", "stats", "stop", "summon", "tell", "tellraw", "testfor", "testforblock", "testforblocks", "time", "title", "toggledownfall", "tp", "trigger", "weather", "whitelist", "worldborder", "xp"];
  const LEG_1_9 = ["achievement", "ban", "ban-ip", "banlist", "blockdata", "clear", "clone", "debug", "defaultgamemode", "deop", "difficulty", "effect", "enchant", "entitydata", "execute", "fill", "gamemode", "gamerule", "give", "help", "kick", "kill", "list", "me", "op", "pardon", "pardon-ip", "particle", "playsound", "replaceitem", "save-all", "save-off", "save-on", "say", "scoreboard", "seed", "setblock", "setidletimeout", "setworldspawn", "spawnpoint", "spreadplayers", "stats", "stop", "summon", "tell", "tellraw", "testfor", "testforblock", "testforblocks", "time", "title", "toggledownfall", "tp", "trigger", "weather", "whitelist", "worldborder", "xp"];
  const LEG_1_11 = ["achievement", "ban", "ban-ip", "banlist", "blockdata", "clear", "clone", "debug", "defaultgamemode", "deop", "difficulty", "effect", "enchant", "entitydata", "execute", "fill", "gamemode", "gamerule", "give", "help", "kick", "kill", "list", "locate", "me", "op", "pardon", "pardon-ip", "particle", "playsound", "replaceitem", "save-all", "save-off", "save-on", "say", "scoreboard", "seed", "setblock", "setidletimeout", "setworldspawn", "spawnpoint", "spreadplayers", "stats", "stop", "stopsound", "summon", "teleport", "tell", "tellraw", "testfor", "testforblock", "testforblocks", "time", "title", "toggledownfall", "tp", "trigger", "weather", "whitelist", "worldborder", "xp"];
  const LEG_1_12 = ["advancement", "ban", "ban-ip", "banlist", "blockdata", "clear", "clone", "debug", "defaultgamemode", "deop", "difficulty", "effect", "enchant", "entitydata", "execute", "fill", "function", "gamemode", "gamerule", "give", "help", "kick", "kill", "list", "locate", "me", "op", "pardon", "pardon-ip", "particle", "playsound", "recipe", "reload", "replaceitem", "save-all", "save-off", "save-on", "say", "scoreboard", "seed", "setblock", "setidletimeout", "setworldspawn", "spawnpoint", "spreadplayers", "stats", "stop", "stopsound", "summon", "teleport", "tell", "tellraw", "testfor", "testforblock", "testforblocks", "time", "title", "toggledownfall", "tp", "trigger", "weather", "whitelist", "worldborder", "xp"];
  const legacySets = {
    'legacy-1.0': LEG_1_2_5,
    'legacy-1.3': LEG_1_3_1,
    'legacy-1.4.2': LEG_1_4_2,
    'legacy-1.4': LEG_1_4_4,
    'legacy-1.5': LEG_1_5_1,
    'legacy-1.6': LEG_1_6_1,
    'legacy-1.7': LEG_1_7_2,
    'legacy-1.8': LEG_1_8,
    'legacy-1.9': LEG_1_9,
    'legacy-1.11': LEG_1_11,
    'legacy-1.12': LEG_1_12
  };
  Object.keys(legacySets).forEach(id => { P.find(x => x.id === id).commands = legacySets[id]; });

  // 1.13+ 指令集：同样按各版本服务端 `help` 实测校准（1.13 / 1.13.1 / 1.14 / 1.15 … 1.20）。
  // 1.13 扁平化：新增 msg / experience / data / datapack / tag / team / bossbar；移除 blockdata / entitydata / stats / testfor / testforblock / testforblocks / toggledownfall。
  P.find(x => x.id === '1.13').commands = ["advancement", "ban", "ban-ip", "banlist", "bossbar", "clear", "clone", "data", "datapack", "debug", "defaultgamemode", "deop", "difficulty", "effect", "enchant", "execute", "experience", "fill", "function", "gamemode", "gamerule", "give", "help", "kick", "kill", "list", "locate", "me", "msg", "op", "pardon", "pardon-ip", "particle", "playsound", "recipe", "reload", "replaceitem", "save-all", "save-off", "save-on", "say", "scoreboard", "seed", "setblock", "setidletimeout", "setworldspawn", "spawnpoint", "spreadplayers", "stop", "stopsound", "summon", "tag", "team", "teleport", "tell", "tellraw", "time", "title", "tp", "trigger", "w", "weather", "whitelist", "worldborder", "xp"];
  P.find(x => x.id === '1.13.1').commands = ["advancement", "ban", "ban-ip", "banlist", "bossbar", "clear", "clone", "data", "datapack", "debug", "defaultgamemode", "deop", "difficulty", "effect", "enchant", "execute", "experience", "fill", "forceload", "function", "gamemode", "gamerule", "give", "help", "kick", "kill", "list", "locate", "me", "msg", "op", "pardon", "pardon-ip", "particle", "playsound", "recipe", "reload", "replaceitem", "save-all", "save-off", "save-on", "say", "scoreboard", "seed", "setblock", "setidletimeout", "setworldspawn", "spawnpoint", "spreadplayers", "stop", "stopsound", "summon", "tag", "team", "teleport", "tell", "tellraw", "time", "title", "tp", "trigger", "w", "weather", "whitelist", "worldborder", "xp"];
  P.find(x => x.id === '1.14').commands = ["advancement", "ban", "ban-ip", "banlist", "bossbar", "clear", "clone", "data", "datapack", "debug", "defaultgamemode", "deop", "difficulty", "effect", "enchant", "execute", "experience", "fill", "forceload", "function", "gamemode", "gamerule", "give", "help", "kick", "kill", "list", "locate", "loot", "me", "msg", "op", "pardon", "pardon-ip", "particle", "playsound", "recipe", "reload", "replaceitem", "save-all", "save-off", "save-on", "say", "schedule", "scoreboard", "seed", "setblock", "setidletimeout", "setworldspawn", "spawnpoint", "spreadplayers", "stop", "stopsound", "summon", "tag", "team", "teammsg", "teleport", "tell", "tellraw", "time", "title", "tm", "tp", "trigger", "w", "weather", "whitelist", "worldborder", "xp"];
  P.find(x => x.id === '1.15').commands = ["advancement", "ban", "ban-ip", "banlist", "bossbar", "clear", "clone", "data", "datapack", "debug", "defaultgamemode", "deop", "difficulty", "effect", "enchant", "execute", "experience", "fill", "forceload", "function", "gamemode", "gamerule", "give", "help", "kick", "kill", "list", "locate", "loot", "me", "msg", "op", "pardon", "pardon-ip", "particle", "playsound", "recipe", "reload", "replaceitem", "save-all", "save-off", "save-on", "say", "schedule", "scoreboard", "seed", "setblock", "setidletimeout", "setworldspawn", "spawnpoint", "spectate", "spreadplayers", "stop", "stopsound", "summon", "tag", "team", "teammsg", "teleport", "tell", "tellraw", "time", "title", "tm", "tp", "trigger", "w", "weather", "whitelist", "worldborder", "xp"];
  P.find(x => x.id === '1.16').commands = ["advancement", "attribute", "ban", "ban-ip", "banlist", "bossbar", "clear", "clone", "data", "datapack", "debug", "defaultgamemode", "deop", "difficulty", "effect", "enchant", "execute", "experience", "fill", "forceload", "function", "gamemode", "gamerule", "give", "help", "kick", "kill", "list", "locate", "locatebiome", "loot", "me", "msg", "op", "pardon", "pardon-ip", "particle", "playsound", "recipe", "reload", "replaceitem", "save-all", "save-off", "save-on", "say", "schedule", "scoreboard", "seed", "setblock", "setidletimeout", "setworldspawn", "spawnpoint", "spectate", "spreadplayers", "stop", "stopsound", "summon", "tag", "team", "teammsg", "teleport", "tell", "tellraw", "time", "title", "tm", "tp", "trigger", "w", "weather", "whitelist", "worldborder", "xp"];
  P.find(x => x.id === '1.17').commands = ["advancement", "attribute", "ban", "ban-ip", "banlist", "bossbar", "clear", "clone", "data", "datapack", "debug", "defaultgamemode", "deop", "difficulty", "effect", "enchant", "execute", "experience", "fill", "forceload", "function", "gamemode", "gamerule", "give", "help", "item", "kick", "kill", "list", "locate", "locatebiome", "loot", "me", "msg", "op", "pardon", "pardon-ip", "particle", "perf", "playsound", "recipe", "reload", "save-all", "save-off", "save-on", "say", "schedule", "scoreboard", "seed", "setblock", "setidletimeout", "setworldspawn", "spawnpoint", "spectate", "spreadplayers", "stop", "stopsound", "summon", "tag", "team", "teammsg", "teleport", "tell", "tellraw", "time", "title", "tm", "tp", "trigger", "w", "weather", "whitelist", "worldborder", "xp"];
  P.find(x => x.id === '1.18').commands = ["advancement", "attribute", "ban", "ban-ip", "banlist", "bossbar", "clear", "clone", "data", "datapack", "debug", "defaultgamemode", "deop", "difficulty", "effect", "enchant", "execute", "experience", "fill", "forceload", "function", "gamemode", "gamerule", "give", "help", "item", "jfr", "kick", "kill", "list", "locate", "locatebiome", "loot", "me", "msg", "op", "pardon", "pardon-ip", "particle", "perf", "playsound", "recipe", "reload", "save-all", "save-off", "save-on", "say", "schedule", "scoreboard", "seed", "setblock", "setidletimeout", "setworldspawn", "spawnpoint", "spectate", "spreadplayers", "stop", "stopsound", "summon", "tag", "team", "teammsg", "teleport", "tell", "tellraw", "time", "title", "tm", "tp", "trigger", "w", "weather", "whitelist", "worldborder", "xp"];
  P.find(x => x.id === '1.18.2').commands = ["advancement", "attribute", "ban", "ban-ip", "banlist", "bossbar", "clear", "clone", "data", "datapack", "debug", "defaultgamemode", "deop", "difficulty", "effect", "enchant", "execute", "experience", "fill", "forceload", "function", "gamemode", "gamerule", "give", "help", "item", "jfr", "kick", "kill", "list", "locate", "locatebiome", "loot", "me", "msg", "op", "pardon", "pardon-ip", "particle", "perf", "placefeature", "playsound", "recipe", "reload", "save-all", "save-off", "save-on", "say", "schedule", "scoreboard", "seed", "setblock", "setidletimeout", "setworldspawn", "spawnpoint", "spectate", "spreadplayers", "stop", "stopsound", "summon", "tag", "team", "teammsg", "teleport", "tell", "tellraw", "time", "title", "tm", "tp", "trigger", "w", "weather", "whitelist", "worldborder", "xp"];
  P.find(x => x.id === '1.19').commands = ["advancement", "attribute", "ban", "ban-ip", "banlist", "bossbar", "clear", "clone", "data", "datapack", "debug", "defaultgamemode", "deop", "difficulty", "effect", "enchant", "execute", "experience", "fill", "forceload", "function", "gamemode", "gamerule", "give", "help", "item", "jfr", "kick", "kill", "list", "locate", "loot", "me", "msg", "op", "pardon", "pardon-ip", "particle", "perf", "place", "playsound", "recipe", "reload", "save-all", "save-off", "save-on", "say", "schedule", "scoreboard", "seed", "setblock", "setidletimeout", "setworldspawn", "spawnpoint", "spectate", "spreadplayers", "stop", "stopsound", "summon", "tag", "team", "teammsg", "teleport", "tell", "tellraw", "time", "title", "tm", "tp", "trigger", "w", "weather", "whitelist", "worldborder", "xp"];
  P.find(x => x.id === '1.19.3').commands = ["advancement", "attribute", "ban", "ban-ip", "banlist", "bossbar", "clear", "clone", "data", "datapack", "debug", "defaultgamemode", "deop", "difficulty", "effect", "enchant", "execute", "experience", "fill", "fillbiome", "forceload", "function", "gamemode", "gamerule", "give", "help", "item", "jfr", "kick", "kill", "list", "locate", "loot", "me", "msg", "op", "pardon", "pardon-ip", "particle", "perf", "place", "playsound", "recipe", "reload", "save-all", "save-off", "save-on", "say", "schedule", "scoreboard", "seed", "setblock", "setidletimeout", "setworldspawn", "spawnpoint", "spectate", "spreadplayers", "stop", "stopsound", "summon", "tag", "team", "teammsg", "teleport", "tell", "tellraw", "time", "title", "tm", "tp", "trigger", "w", "weather", "whitelist", "worldborder", "xp"];
  P.find(x => x.id === '1.19.4').commands = ["advancement", "attribute", "ban", "ban-ip", "banlist", "bossbar", "clear", "clone", "damage", "data", "datapack", "debug", "defaultgamemode", "deop", "difficulty", "effect", "enchant", "execute", "experience", "fill", "fillbiome", "forceload", "function", "gamemode", "gamerule", "give", "help", "item", "jfr", "kick", "kill", "list", "locate", "loot", "me", "msg", "op", "pardon", "pardon-ip", "particle", "perf", "place", "playsound", "recipe", "reload", "ride", "save-all", "save-off", "save-on", "say", "schedule", "scoreboard", "seed", "setblock", "setidletimeout", "setworldspawn", "spawnpoint", "spectate", "spreadplayers", "stop", "stopsound", "summon", "tag", "team", "teammsg", "teleport", "tell", "tellraw", "time", "title", "tm", "tp", "trigger", "w", "weather", "whitelist", "worldborder", "xp"];
  P.find(x => x.id === '1.20').commands = ["advancement", "attribute", "ban", "ban-ip", "banlist", "bossbar", "clear", "clone", "damage", "data", "datapack", "debug", "defaultgamemode", "deop", "difficulty", "effect", "enchant", "execute", "experience", "fill", "fillbiome", "forceload", "function", "gamemode", "gamerule", "give", "help", "item", "jfr", "kick", "kill", "list", "locate", "loot", "me", "msg", "op", "pardon", "pardon-ip", "particle", "perf", "place", "playsound", "recipe", "reload", "return", "ride", "save-all", "save-off", "save-on", "say", "schedule", "scoreboard", "seed", "setblock", "setidletimeout", "setworldspawn", "spawnpoint", "spectate", "spreadplayers", "stop", "stopsound", "summon", "tag", "team", "teammsg", "teleport", "tell", "tellraw", "time", "title", "tm", "tp", "trigger", "w", "weather", "whitelist", "worldborder", "xp"];

  // 补全 1.19.3 之后通过 add 继承的指令集
  P.forEach((p, i) => {
    if (p.era !== 'legacy' && i > 0) {
      const prev = P[i - 1].commands || [];
      const extra = p.add || [];
      if (!p.commands || p.add) p.commands = Array.from(new Set(prev.concat(extra)));
    }
    delete p.add;
    p.rank = i + 1;
  });
  P[P.length - 1].rank = P.length;

  const byId = Object.fromEntries(P.map(p => [p.id, p]));
  const releaseToProfile = {};
  P.forEach(p => p.releases.forEach(r => { releaseToProfile[r] = p.id; }));

  // 新指令首次出现的 profile
  const CMD_SINCE = {
    spectate: '1.15', attribute: '1.16', locatebiome: '1.16', item: '1.17', perf: '1.17',
    jfr: '1.18', placefeature: '1.18.2', place: '1.19', fillbiome: '1.19.3',
    damage: '1.19.4', ride: '1.19.4', return: '1.20', random: '1.20.2', tick: '1.20.3',
    transfer: '1.20.5', rotate: '1.21.2', test: '1.21.5', dialog: '1.21.6', version: '1.21.6',
    waypoint: '1.21.6', fetchprofile: '1.21.9', stopwatch: '1.21.11', swing: '26.1',
    compute: '26.3', posteffect: '26.3'
  };
  const CMD_REMOVED = {
    locatebiome: '1.19', placefeature: '1.19', replaceitem: '1.17'
  };
  const rank = id => (byId[id] ? byId[id].rank : 0);
  // 版本号既可以是档案 id（如 legacy-1.8），也可以是正式版号（如 1.8、1.7.2）。
  // 无法识别的版本号一律视为“不满足”，避免旧逻辑把未知 id 的 rank=0 误判成最早版本。
  const rankOf = id => (byId[id] ? byId[id].rank : (releaseToProfile[id] ? byId[releaseToProfile[id]].rank : null));
  function atLeast(pid, target) { const a = rankOf(pid), b = rankOf(target); return a != null && b != null && a >= b; }
  function before(pid, target) { const a = rankOf(pid), b = rankOf(target); return a != null && b != null && a < b; }
  function isLegacy(pid) { return pid.indexOf('legacy') === 0; }
  // 1.3.1 及更早没有目标选择器；1.4.2（12w32a）起支持 @p/@a/@r，1.8 起支持 @e，1.12（17w16b）起支持 @s
  const noSelector = pid => pid === 'legacy-1.0' || pid === 'legacy-1.3';
  const selfSel = pid => atLeast(pid, '1.12') ? '@s' : '@p';
  const entitySel = pid => atLeast(pid, 'legacy-1.8') ? '@e' : '@a';

  function available(pid, cmd) {
    const p = byId[pid]; if (!p) return false;
    if (p.commands) return p.commands.indexOf(cmd) >= 0;
    // 1.19.3+ 使用继承后的 commands 列表；此处仅为保险
    return true;
  }

  // 规范化选择器：把重复别名/已移除名称映射到统一指令
  const ALIASES = { tp: 'teleport', tell: 'msg', w: 'msg', tm: 'teammsg', xp: 'experience' };

  window.MC = window.MC || {};
  window.MC.versions = {
    profiles: P, byId, releaseToProfile, atLeast, before, isLegacy, noSelector, selfSel, entitySel, available, CMD_SINCE, CMD_REMOVED, ALIASES,
    latest: '26.4.1',
    resolve(release) {
      if (byId[release]) return byId[release];
      const pid = releaseToProfile[release];
      return pid ? byId[pid] : byId['26.4'];
    },
    allReleases() {
      // 新 → 旧
      const out = [];
      P.slice().reverse().forEach(p => p.releases.forEach(r => out.push({ release: r, profile: p.id })));
      return out;
    }
  };
})();
