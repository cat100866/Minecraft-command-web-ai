/* 命令树构造器模式：为剩余指令补全中文元数据，具体参数由通用命令树逐步选择 */
(function () {
  const MC = window.MC;
  const metas = [
    ['forceload','强制加载区块','map','强制加载或卸载指定区块，使其在无玩家时仍保持实体与红石运行。'],
    ['advancement','进度','award','显示或收回玩家的进度 / 准则，以及设置进度显示。'],
    ['ban','封禁玩家','ban','把玩家加入服务器黑名单，可选填写原因。'],
    ['ban-ip','封禁 IP','ban','把指定 IP 加入黑名单。'],
    ['banlist','查看黑名单','ban','列出被 ban 的玩家或 IP。'],
    ['bossbar','Boss 栏','monitor','创建、修改、查询或移除自定义 Boss 血量条，支持颜色、样式、数值与玩家集合。'],
    ['compute','数值提供器求值','terminal','在默认、方块或实体的战利品上下文中对数值提供器求值（26.3+）。'],
    ['datapack','数据包管理','package','列出、启用或禁用已安装的数据包。'],
    ['debug','调试指令','bug','启动 / 停止调试性能分析或函数调试。'],
    ['deop','撤销管理员','shield','移除玩家的 OP 管理员权限。'],
    ['help','帮助','help','查看指令帮助列表，可指定指令名。'],
    ['jfr','JFR 性能记录','chart','启动或停止 Java Flight Recorder 性能采样。'],
    ['kick','踢出玩家','kick','把玩家从服务器踢出，可填写原因。'],
    ['kill','清除实体','skull','杀死指定实体（玩家会死亡并掉落物品）。'],
    ['list','在线玩家列表','list','列出服务器当前在线玩家及数量，可附带 UUID。'],
    ['me','动作消息','chat','以“* 玩家 做了某事”的形式发送动作消息。'],
    ['msg','私聊消息','chat','向指定玩家发送私聊消息；别名 /tell、/w。'],
    ['tell','私聊消息（/tell）','chat','向指定玩家发送私聊消息，与 /msg 等价。'],
    ['op','授予管理员','shield','给予玩家 OP 管理员权限。'],
    ['pardon','解除玩家封禁','unban','把玩家从黑名单中移除。'],
    ['pardon-ip','解除 IP 封禁','unban','把指定 IP 从黑名单中移除。'],
    ['perf','性能分析','chart','启动或停止服务端性能分析。'],
    ['posteffect','后处理效果','camera','为玩家添加、移除后处理效果或列出已有效果（26.3+）。'],
    ['publish','局域网开放','globe','把单人游戏（内置服务端）开放到局域网，可设置端口与是否允许指令；专用服务端不使用此指令。'],
    ['recipe','解锁 / 锁定配方','book','给予或收回玩家指定的合成配方。'],
    ['reload','重载数据包','refresh','重新加载数据包、进度、战利品表与函数。'],
    ['save-all','保存世界','save','立即保存所有世界数据，可只刷新存档。'],
    ['save-off','关闭自动保存','save','暂停服务端的自动存档。'],
    ['save-on','开启自动保存','save','恢复服务端的自动保存。'],
    ['say','广播消息','megaphone','向所有玩家广播一条带 [Server] 前缀的消息。'],
    ['scoreboard','计分板','trophy','管理计分项、玩家分数、显示位置、队伍与运算，是地图与服务器逻辑的核心工具。'],
    ['seed','查看世界种子','seed','显示当前世界的种子；无参数版本会隐藏种子值。'],
    ['setidletimeout','挂机超时','timer','设置无操作玩家被踢出的等待分钟数。'],
    ['spectate','旁观实体','eye','让玩家以旁观模式观察指定实体；不带目标则退出旁观。'],
    ['stop','关闭服务器','power','保存世界并安全关闭服务器。'],
    ['team','队伍管理','users','创建、修改和删除队伍，管理成员、颜色、前缀后缀与友伤规则。'],
    ['teammsg','队伍聊天','users','向自己所在队伍的成员发送消息。'],
    ['test','游戏测试','flask','运行与验证游戏测试实例（1.21.5+），覆盖创建、运行、重置、清理等子指令。'],
    ['transfer','转移玩家','send','把玩家转移到另一个 Minecraft 服务器（主机名 + 端口）。'],
    ['trigger','触发器','zap','让玩家触发自己的计分板触发器（通常配合 /scoreboard players enable）。'],
    ['version','版本信息','info','显示服务端版本信息（1.21.6+）。'],
    ['whitelist','白名单','lock','开启、关闭、查看或编辑服务器白名单。'],
    ['worldborder','世界边界','frame','设置、移动、查询世界边界的大小、中心、伤害、警告距离与时间。']
  ];
  metas.forEach(([id, name, icon, desc]) => MC.defCmd({ id, tree: true, cat: id === 'bossbar' || id === 'scoreboard' || id === 'team' || id === 'trigger' || id === 'advancement' || id === 'recipe' || id === 'compute' ? 'data' : (id === 'kick' || id === 'ban' || id === 'ban-ip' || id === 'banlist' || id === 'deop' || id === 'op' || id === 'pardon' || id === 'pardon-ip' || id === 'whitelist' || id === 'list' || id === 'help' || id === 'stop' || id === 'save-all' || id === 'save-off' || id === 'save-on' || id === 'reload' || id === 'seed' || id === 'setidletimeout' || id === 'debug' || id === 'jfr' || id === 'perf' || id === 'datapack' || id === 'publish' || id === 'unpublish' || id === 'transfer' || id === 'version' ? 'server' : (id === 'say' || id === 'me' || id === 'msg' || id === 'tell' || id === 'teammsg' ? 'text' : (id === 'kick' ? 'entity' : (id === 'kill' || id === 'test' || id === 'spectate' ? 'entity' : (id === 'posteffect' ? 'text' : 'data'))))), name, icon, desc }));

  // ── 已移除的怀旧指令（1.8 – 1.12.2）──
  const { val, checked, coords } = MC.form, F = MC.F, V = MC.versions;
  MC.defCmd({ id: 'toggledownfall', cat: 'world', icon: 'cloud', name: '切换天气（旧版）', desc: '在晴天与下雨之间切换。1.13 起由 /weather 取代。', render() { return F.section('切换天气', '', F.note('该指令不需要参数，执行一次切换一次天气。', 'info')); }, build() { return '/toggledownfall'; } });
  MC.defCmd({ id: 'achievement', cat: 'player', icon: 'trophy', name: '成就（旧版）', desc: '给予或移除玩家的成就。1.12 起由 /advancement 取代。', render() { return F.section('成就', '', F.grid(F.segment('act', '操作', [{ v: 'give', l: 'give · 给予' }, { v: 'take', l: 'take · 移除' }], 'give') + F.text('name', '成就 ID', 'achievement.openInventory', { mono: true, help: '例如 achievement.openInventory、achievement.buildWorkBench、achievement.diamonds' }), 2) + F.text('player', '目标玩家（可选）', '', { optional: true, placeholder: '留空表示自己' }), { icon: 'trophy' }); }, build() { const p = val('player', ''); return `/achievement ${val('act', 'give')} ${val('name', 'achievement.openInventory')}${p ? ' ' + p : ''}`; } });
  MC.defCmd({ id: 'blockdata', cat: 'data', icon: 'chip', name: '方块数据（旧版）', desc: '修改方块实体的 NBT 数据。1.13 起由 /data merge block 取代。', render() { return F.section('方块 NBT', '', F.coords('pos', '方块坐标', ['~', '~', '~']) + F.textarea('nbt', 'NBT 复合标签', '{Lock:""}', { mono: true, rows: 2 }), { icon: 'chip' }); }, build() { const n = val('nbt', '{}'); return `/blockdata ${coords('pos', '~ ~ ~')} ${n.startsWith('{') ? n : '{' + n + '}'}`; } });
  MC.defCmd({ id: 'entitydata', cat: 'data', icon: 'chip', name: '实体数据（旧版）', desc: '修改实体的 NBT 数据。1.13 起由 /data merge entity 取代。', render(pid) { return F.section('实体 NBT', '', F.text('target', '目标选择器', V.selfSel(pid)) + F.textarea('nbt', 'NBT 复合标签', '{NoAI:1b}', { mono: true, rows: 2 }), { icon: 'chip' }); }, build(pid) { const n = val('nbt', '{}'); const dft = V.selfSel(pid); return `/entitydata ${val('target', dft) || dft} ${n.startsWith('{') ? n : '{' + n + '}'}`; } });
  MC.defCmd({ id: 'testfor', cat: 'entity', icon: 'target', name: '检测实体（旧版）', desc: '检测是否存在符合条件的实体。1.13 起由 /execute if entity 取代。', render(pid) { const hasE = V.atLeast(pid, 'legacy-1.8'), old = hasE && V.before(pid, 'legacy-1.11'); return F.section('检测实体', '', F.text('target', '目标选择器', hasE ? (old ? '@e[type=Zombie]' : '@e[type=zombie]') : '@a', { mono: true, help: hasE ? (old ? '1.8 – 1.10 的 type= 需使用旧式实体名（如 Zombie、Skeleton、Creeper）。' : '') : '1.5 – 1.7 没有 @e 与 type= 条件，只能检测玩家（@a / @p）。' }) + F.text('nbt', 'NBT 条件（可选）', '', { mono: true, optional: true, placeholder: '{NoAI:1b}' }), { icon: 'target' }); }, build(pid) { const n = val('nbt', ''); const hasE = V.atLeast(pid, 'legacy-1.8'); let t = val('target', V.entitySel(pid)) || V.entitySel(pid); if (hasE && V.before(pid, 'legacy-1.11')) t = t.replace(/\btype=([a-z_]+)/g, (m, id) => 'type=' + MC.C.entity('minecraft:' + id, pid)); return `/testfor ${t}${n ? ' ' + (n.startsWith('{') ? n : '{' + n + '}') : ''}`; } });
  MC.defCmd({ id: 'testforblock', cat: 'world', icon: 'block', name: '检测方块（旧版）', desc: '检测指定位置的方块。1.13 起由 /execute if block 取代。', render() { return F.section('检测方块', '', F.coords('pos', '方块坐标', ['~', '~', '~']) + F.grid(F.picker('block', 'block', '方块', 'minecraft:stone') + F.number('data', '数据值', 0, { min: 0, max: 15 }), 2) + F.text('nbt', 'NBT 条件（可选）', '', { mono: true, optional: true, placeholder: '{Lock:""}' }), { icon: 'block' }); }, build(pid) { const n = val('nbt', ''); return `/testforblock ${coords('pos', '~ ~ ~')} ${MC.C.block(val('block', 'minecraft:stone') || 'minecraft:stone', pid)} ${Math.max(0, Math.floor(Number(val('data', '0')) || 0))}${n ? ' ' + (n.startsWith('{') ? n : '{' + n + '}') : ''}`; } });
  MC.defCmd({ id: 'testforblocks', cat: 'world', icon: 'copy', name: '检测区域方块（旧版）', desc: '比较两个区域内的方块是否一致。1.13 起由 /execute if blocks 取代。', render() { return F.section('比较区域', '', F.grid(F.coords('a', '源区域起点', ['~-2', '~', '~-2']) + F.coords('b', '源区域终点', ['~2', '~4', '~2']), 2) + F.coords('dest', '目标区域起点', ['~', '~', '~']) + F.segment('mode', '匹配模式', [{ v: 'all', l: 'all · 全部匹配' }, { v: 'masked', l: 'masked · 忽略空气' }], 'all'), { icon: 'copy' }); }, build() { return `/testforblocks ${coords('a', '~-2 ~ ~-2')} ${coords('b', '~2 ~4 ~2')} ${coords('dest', '~ ~ ~')} ${val('mode', 'all')}`; } });
  MC.defCmd({ id: 'stats', cat: 'data', icon: 'chart', name: '统计记录（旧版）', desc: '把实体或方块的指令统计写入计分板。1.13 起由 /execute store 取代。', render(pid) { const dft = V.selfSel(pid); return F.section('统计来源', '', F.segment('act', '操作', [{ v: 'set', l: 'set · 开始记录' }, { v: 'clear', l: 'clear · 停止记录' }], 'set') + F.grid(F.segment('stype', '来源类型', [{ v: 'entity', l: 'entity · 实体' }, { v: 'block', l: 'block · 方块' }], 'entity') + F.text('target', '统计来源：实体选择器 / 方块坐标', dft, { mono: true }), 2) + F.grid(F.text('stat', '统计项', 'SuccessCount', { mono: true, help: '例如 SuccessCount、AffectedBlocks、DamageDealt、SneakTime。' }) + F.text('out', '写入目标选择器', dft, { mono: true, help: '把统计值写入哪个实体的计分板，1.12 及更早用 @p。' }), 2) + F.text('objective', '计分项', 'stats', { mono: true }), { icon: 'chart' }); }, build(pid) { const dft = V.selfSel(pid); const a = val('act', 'set'), t = val('stype', 'entity'), tg = val('target', dft) || dft; if (a === 'clear') return `/stats ${t} ${tg} clear`; return `/stats ${t} ${tg} set ${val('stat', 'SuccessCount') || 'SuccessCount'} ${val('out', dft) || dft} ${val('objective', 'stats') || 'stats'}`; } });
})();
