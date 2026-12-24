/* 表单 C：玩家状态、实体操作与位置 */
(function () {
  const MC = window.MC, F = MC.F, C = MC.C, V = MC.versions;
  const { val, checked, coords, vec2 } = MC.form;
  const esc = F.esc;
  const int = (v, d = 0) => { const n = Math.floor(Number(v)); return Number.isFinite(n) ? n : d; };
  const float = (v, d = 0) => { const n = Number(v); return Number.isFinite(n) ? n : d; };

  // ── 版本语法辅助 ──
  // 1.13 起 /gamemode 使用英文名；1.3.1 – 1.12.2 使用数字 ID（0 生存 / 1 创造 / 2 冒险 / 3 旁观，旁观 1.8+）；1.0 – 1.2.5 只有 0/1 且玩家在前。
  const gmNum = m => ({ survival: '0', creative: '1', adventure: '2', spectator: '3' }[m] || '0');
  // 1.13 起 /difficulty 使用英文名；1.4.2 – 1.12.2 使用数字 0–3。
  const diffNum = d => ({ peaceful: '0', easy: '1', normal: '2', hard: '3' }[d] || '2');
  // 1.7.2 及更早 /clear 没有 maxCount（/clear <player> [item] [data]）；1.8 起加入 maxCount。
  // 旧版目标玩家：1.3.1 及更早（noSelector）只能填玩家名。
  // 1.4.2 – 1.12.2 的附魔 ID（1.13 移除数字附魔，改为命名空间 ID）。
  const ENCH_OLD = { protection: 0, fire_protection: 1, feather_falling: 2, blast_protection: 3, projectile_protection: 4, respiration: 5, aqua_affinity: 6, thorns: 7, depth_strider: 8, frost_walker: 9, binding_curse: 10, sharpness: 16, smite: 17, bane_of_arthropods: 18, knockback: 19, fire_aspect: 20, looting: 21, sweeping: 22, efficiency: 32, silk_touch: 33, unbreaking: 34, fortune: 35, power: 48, punch: 49, flame: 50, infinity: 51, luck_of_the_sea: 61, lure: 62, mending: 70, vanishing_curse: 71 };
  // 1.5.1 – 1.12.2 的状态效果 ID（1.13 改为命名空间 ID）。
  const EFFECT_OLD = { speed: 1, slowness: 2, haste: 3, mining_fatigue: 4, strength: 5, instant_health: 6, instant_damage: 7, jump_boost: 8, nausea: 9, regeneration: 10, resistance: 11, fire_resistance: 12, water_breathing: 13, invisibility: 14, blindness: 15, night_vision: 16, hunger: 17, weakness: 18, poison: 19, wither: 20, health_boost: 21, absorption: 22, saturation: 23, glowing: 24, levitation: 25, luck: 26, unluck: 27, slow_falling: 28, conduit_power: 29, dolphins_grace: 30 };

  // ══════════ /effect 状态效果 ══════════
  MC.defCmd({
    id: 'effect', cat: 'player', icon: 'potion', name: '状态效果', usage: '/effect give <目标> <效果> [秒数] [等级] [隐藏粒子]',
    desc: '给予或清除生物的状态效果，可设置持续时间（支持 infinite）、等级与是否隐藏粒子。',
    render(pid) {
      const leg = V.isLegacy(pid), inf = V.atLeast(pid, '1.19.4');
      const canClear = V.atLeast(pid, 'legacy-1.6');  // 1.6.1 pre 起才有 clear 子操作（1.5 没有）
      const acts = leg && !canClear ? [{ v: 'give', l: '给予效果' }] : [{ v: 'give', l: 'give · 给予效果' }, { v: 'clear', l: 'clear · 清除效果' }];
      return F.section(leg ? '效果操作（旧版语法：/effect <目标> <效果> [秒] [等级] [隐藏粒子]）' : '效果操作', '', F.grid(F.segment('act', '操作', acts, 'give') +
        F.text('target', V.noSelector(pid) ? '目标玩家名（1.3.1 不支持选择器）' : '目标选择器', V.noSelector(pid) ? 'Steve' : V.selfSel(pid)), 2) +
        F.picker('effect', 'effect', '状态效果', 'minecraft:speed', { badge: MC.pickerRows('effect').length + ' 种效果', optional: true, help: leg ? '1.5 – 1.12 使用数字效果 ID 自动换算；仅列出该版本已有的效果。' : '仅列出该版本已有的状态效果。' }) +
        F.grid((inf ? F.select('durationMode', '持续时间方式', [{ v: 'num', l: '数字秒（1–1000000）' }, { v: 'infinite', l: 'infinite · 永久' }], 'num') + F.number('durationNum', '持续时间（秒）', 30, { min: 1, max: 1000000, step: 1 }) : F.number('durationNum', '持续时间（秒）', 30, { min: 1, max: 1000000, step: 1, help: '1–1000000 秒；1000000 约等于 13 小时。' })) +
          F.number('amp', '等级（amplifier）', 0, { min: 0, max: 255, help: '0 = I 级，1 = II 级，以此类推（0–255）。' }), 2) +
        (V.before(pid, 'legacy-1.8') ? '' : F.segment('hide', '粒子显示', [{ v: 'false', l: '显示粒子' }, { v: 'true', l: '隐藏粒子' }], 'false')), { icon: 'potion' });
    },
    build(pid) {
      const t = V.noSelector(pid) ? (val('target', 'Steve') || 'Steve') : (val('target', V.selfSel(pid)) || V.selfSel(pid));
      const act = val('act', 'give');
      const effAvail = MC.pickerRows('effect').map(r => r[0]);
      let eff = val('effect', 'minecraft:speed');
      if (!effAvail.includes(eff.replace(/^minecraft:/, ''))) eff = effAvail.includes('speed') ? 'minecraft:speed' : (effAvail[0] ? 'minecraft:' + effAvail[0] : 'minecraft:speed');
      const leg = V.isLegacy(pid);
      let e = eff || 'minecraft:speed';
      if (leg) { const k = e.replace(/^minecraft:/, ''); e = String(EFFECT_OLD[k] !== undefined ? EFFECT_OLD[k] : k); }
      if (act === 'clear') return leg ? `/effect ${t} clear` : `/effect clear ${t}${eff ? ' ' + e : ''}`;
      let dur = (val('durationMode', 'num') === 'infinite') ? 'infinite' : String(Math.max(1, Math.min(1000000, Math.round(Number(val('durationNum', '30')) || 30))));
      const ampRaw = int(val('amp', '0'), 0);
      const amp = Math.max(0, Math.min(255, ampRaw)), hide = val('hide', 'false') === 'true';
      // 服务端限制：整数时长 1–1000000；amp 0–255（实测 1.21.5）
      const clampDur = d => String(Math.max(1, Math.min(1000000, Math.round(Number(d)))));
      if (leg) {
        if (dur === 'infinite') dur = '1000000';
        else dur = clampDur(dur);
        return `/effect ${t} ${e} ${dur} ${amp}${hide ? ' true' : ''}`;
      }
      if (dur !== 'infinite') dur = clampDur(dur);
      return `/effect give ${t} ${e} ${dur} ${amp}${hide ? ' true' : ''}`;
    }
  });

  // ══════════ /enchant 附魔 ══════════
  MC.defCmd({
    id: 'enchant', cat: 'player', icon: 'spark', name: '附魔', usage: '/enchant <目标> <附魔> [等级]',
    desc: '给主手或指定实体手持的物品添加一个附魔。1.21+ 使用数据驱动附魔注册表。',
    render(pid) {
      if (V.isLegacy(pid)) {
        return F.section('附魔（旧版）', '1.4.2 – 1.12.2 使用数字附魔 ID；上面选择附魔后会自动换算成数字。', F.grid(
          F.picker('enchant', 'enchantOld', '选择附魔', 'minecraft:sharpness', { badge: MC.pickerRows('enchant').length + ' 种附魔', help: '仅列出该版本已有的附魔。' }) +
          F.text('legacyId', '数字附魔 ID（可覆盖）', '', { mono: true, optional: true, placeholder: '例如 16 = 锋利、34 = 耐久' }), 2) +
          F.text('target', V.noSelector(pid) ? '目标玩家名' : '目标选择器', V.noSelector(pid) ? 'Steve' : V.selfSel(pid)) +
          F.number('level', '等级', 5, { min: 1, max: 127 }), { icon: 'spark' });
      }
      return F.section('附魔设置', '', F.grid(F.text('target', '目标选择器', '@s') + F.number('level', '等级', 5, { min: 1, max: 255, help: '通常不超过该附魔的最大等级；/enchant 允许更高但可能被视为无效。' }), 2) +
        F.picker('enchant', 'enchant', '选择附魔', 'minecraft:sharpness', { badge: MC.pickerRows('enchant').length + ' 种附魔', help: '仅列出该版本已有的附魔。' }), { icon: 'spark' });
    },
    build(pid) {
      const lvl = Math.max(1, int(val('level', '5'), 5));
      if (V.isLegacy(pid)) {
        const t = V.noSelector(pid) ? (val('target', 'Steve') || 'Steve') : (val('target', V.selfSel(pid)) || V.selfSel(pid));
        const avail = MC.pickerRows('enchant').map(r => r[0]);
        let pick = String(val('enchantOld', 'minecraft:sharpness') || 'minecraft:sharpness').replace(/^minecraft:/, '');
        if (!avail.includes(pick)) pick = avail.includes('sharpness') ? 'sharpness' : (avail[0] || 'sharpness');
        const auto = ENCH_OLD[pick] !== undefined ? String(ENCH_OLD[pick]) : '16';
        return `/enchant ${t} ${val('legacyId', '') || auto} ${lvl}`;
      }
      const t = val('target', '@s') || '@s';
      const avail = MC.pickerRows('enchant').map(r => r[0]);
      let ench = String(val('enchant', 'minecraft:sharpness') || 'minecraft:sharpness');
      if (!avail.includes(ench.replace(/^minecraft:/, ''))) ench = avail.includes('sharpness') ? 'minecraft:sharpness' : (avail[0] ? 'minecraft:' + avail[0] : 'minecraft:sharpness');
      return `/enchant ${t} ${ench} ${lvl}`;
    }
  });

  // ══════════ /attribute 属性 ══════════
  MC.defCmd({
    id: 'attribute', cat: 'player', icon: 'chart', name: '实体属性', usage: '/attribute <目标> <属性> …',
    desc: '读取或修改实体的属性（最大生命、移动速度、攻击伤害、护甲等），支持基值与属性修饰符。',
    render(pid) {
      const mod = V.atLeast(pid, '1.21'), reset = V.atLeast(pid, '1.21.4');
      const acts = [{ v: 'get', l: 'get · 读取最终值' }, { v: 'base_set', l: 'base set · 设置基值' }, { v: 'base_get', l: 'base get · 读取基值' }];
      if (reset) acts.push({ v: 'base_reset', l: 'base reset · 重置基值' });
      acts.push({ v: 'mod_add', l: 'modifier add · 添加修饰符' }, { v: 'mod_remove', l: 'modifier remove · 移除修饰符' }, { v: 'mod_get', l: 'modifier value get · 修饰符值' });
      return F.section('目标与属性', '', F.grid(F.text('target', '目标选择器（需为单个实体）', '@s') +
        F.picker('attribute', 'attribute', '属性', 'minecraft:max_health', { badge: MC.pickerRows('attribute').length + ' 种属性', help: V.before(pid, '1.21.2') ? '该版本会自动把属性映射为 minecraft:generic.<名称>。' : '' }), 2) +
        F.select('action', '操作', acts, 'get', { help: '1.21+ 的属性修饰符使用命名空间 ID；1.16 – 1.20.6 使用 UUID + 名称。' }), { icon: 'chart' }) +
        F.section('操作参数', '只需要填写当前操作会用到的字段，其余会被自动忽略。', F.grid(
          F.number('value', '数值（set / modifier add）', 40, { min: -2147483648, max: 2147483647, step: 0.1, help: 'base set 的目标值，或修饰符的 amount。' }) +
          F.number('scale', '倍率（get / modifier value get）', 1, { min: 0, max: 2147483647, step: 0.1, help: '只影响显示结果，不改变实际值；为 1 时省略。' }), 2) +
          F.grid(F.text('modId', mod ? '修饰符 ID（namespace:path）' : '修饰符 UUID（旧版）', mod ? 'test:bonus' : '00000000-0000-0000-0000-000000000001', { mono: true }) +
            F.text('modName', '修饰符名称（仅 1.16 – 1.20.6 需要）', 'test_bonus', { mono: true }), 2) +
          F.select('op', '修饰符运算', mod ? [{ v: 'add_value', l: 'add_value · 加算' }, { v: 'add_multiplied_base', l: 'add_multiplied_base · 基值乘算' }, { v: 'add_multiplied_total', l: 'add_multiplied_total · 总乘算' }] :
            [{ v: 'add_value', l: 'add（加算）' }, { v: 'add_multiplied_base', l: 'multiply_base（基值乘算）' }, { v: 'add_multiplied_total', l: 'multiply（总乘算）' }], 'add_value'), { icon: 'sliders' });
    },
    build(pid) {
      const t = val('target', '@s') || '@s', attr = C.attrId(val('attribute', 'minecraft:max_health'), pid);
      const act = val('action', 'get'), scale = float(val('scale', '1'), 1), value = float(val('value', '40'), 40);
      const mod = V.atLeast(pid, '1.21');
      const id = val('modId', mod ? 'test:bonus' : '00000000-0000-0000-0000-000000000001') || (mod ? 'test:bonus' : '00000000-0000-0000-0000-000000000001');
      const name = val('modName', 'test_bonus') || 'test_bonus';
      let op = val('op', 'add_value');
      if (!mod) op = { add_value: 'add', add_multiplied_base: 'multiply_base', add_multiplied_total: 'multiply' }[op] || 'add';
      const sc = scale === 1 ? '' : ' ' + scale;
      if (act === 'base_set') return `/attribute ${t} ${attr} base set ${value}`;
      if (act === 'base_get') return `/attribute ${t} ${attr} base get${sc}`;
      if (act === 'base_reset') return `/attribute ${t} ${attr} base reset`;
      if (act === 'mod_add') return mod ? `/attribute ${t} ${attr} modifier add ${id} ${value} ${op}` : `/attribute ${t} ${attr} modifier add ${id} ${name} ${value} ${op}`;
      if (act === 'mod_remove') return `/attribute ${t} ${attr} modifier remove ${id}`;
      if (act === 'mod_get') return mod ? `/attribute ${t} ${attr} modifier value get ${id}${sc}` : `/attribute ${t} ${attr} modifier value get ${id}${sc}`;
      return `/attribute ${t} ${attr} get${sc}`;
    }
  });

  // ══════════ /clear 清除物品 ══════════
  MC.defCmd({
    id: 'clear', cat: 'item', icon: 'trash', name: '清除物品', usage: '/clear <目标> [物品] [最大数量]',
    desc: '清空玩家背包，或只清除指定物品；可限制最多清除的数量。',
    render(pid) {
      const leg = V.isLegacy(pid), old8 = V.before(pid, 'legacy-1.8');
      return F.section(leg ? (old8 ? '清除设置（1.4.2 – 1.7.10：/clear <玩家> [物品]）' : '清除设置（1.8 – 1.12.2：/clear <玩家> [物品] [数据值] [数量]）') : '清除设置', '', F.grid(F.text('target', V.noSelector(pid) ? '目标玩家名' : '目标选择器', V.noSelector(pid) ? 'Steve' : V.selfSel(pid)) +
        F.picker('item', 'item', '指定物品（可选）', '', { optional: true, help: '留空表示清除整个背包。' }), 2) +
        (old8 ? '' : F.number('maxCount', '最多清除数量', 0, { min: 0, max: 6400, help: '0 或留空 = 不限制数量。1.8 起支持。' })) +
        (leg && !old8 ? F.text('data', '物品数据值（旧版，可选）', '0', { mono: true, optional: true, help: '1.8 – 1.12.2 需要填写数字数据值，通常为 0。' }) : ''), { icon: 'trash' });
    },
    build(pid) {
      const t = V.noSelector(pid) ? (val('target', 'Steve') || 'Steve') : (val('target', V.selfSel(pid)) || V.selfSel(pid)), item = val('item', ''), n = int(val('maxCount', '0'), 0);
      if (V.isLegacy(pid)) {
        const data = val('data', '0') || '0';
        if (!item) return `/clear ${t}`;
        const it = item.replace(/^minecraft:/, '');
        // 1.4.2 12w38a 只加了 item；data 到 1.8 14w02a 才加入
        if (V.before(pid, 'legacy-1.8')) return `/clear ${t} ${it}`;
        return `/clear ${t} ${it} ${data}${n > 0 ? ' ' + n : ''}`;
      }
      if (!item) return `/clear ${t}`;
      return `/clear ${t} ${item}${n > 0 ? ' ' + n : ''}`;
    }
  });

  // ══════════ /experience & /xp ══════════
  function xpRender(pid) {
    const leg = V.isLegacy(pid), noSel = V.noSelector(pid), old = pid === 'legacy-1.0', lv = V.atLeast(pid, 'legacy-1.4.2');
    return F.section(leg ? (old ? '经验（1.0 – 1.2.5：/xp <玩家名> <经验球数>）' : (lv ? '经验（1.4.2 – 1.12.2：/xp <数量>[L] <玩家>）' : '经验（1.3.1 – 1.3.2：/xp <经验球数> [玩家]）')) : '经验操作', '', F.grid(F.segment('act', '操作', leg ? [{ v: 'add', l: '给予 / 扣除' }] : [{ v: 'add', l: 'add · 增加/扣除' }, { v: 'set', l: 'set · 设为' }, { v: 'query', l: 'query · 查询' }], 'add') +
      F.text('target', noSel ? '目标玩家名（1.3.1 及更早不支持选择器）' : '目标选择器', noSel ? 'Steve' : V.selfSel(pid), noSel ? { placeholder: '在线玩家名' } : {}), 2) +
      (leg ? (lv ? F.segment('unit', '单位', [{ v: 'points', l: '经验点' }, { v: 'levels', l: 'L · 等级' }], 'points') : '') : F.segment('unit', '单位', [{ v: 'points', l: 'points · 经验点' }, { v: 'levels', l: 'levels · 等级' }], 'levels')) +
      F.number('amount', '数值', 10, { min: -2147483648, max: 2147483647, step: 1, help: leg ? '正数增加经验，负数扣除。' : 'add 可为负数；set 为目标的最终数值。' }), { icon: 'star' });
  }
  function xpBuild(pid, cmd) {
    const noSel = V.noSelector(pid);
    const leg = V.isLegacy(pid);
    const t = noSel ? (val('target', 'Steve') || 'Steve') : (val('target', V.selfSel(pid)) || V.selfSel(pid));
    const amt = int(val('amount', '10'), 10), unit = val('unit', 'points');
    if (pid === 'legacy-1.0') return `/${cmd} ${t} ${amt}`; // 1.0 – 1.2.5：/xp <玩家名> <经验球数>
    if (leg) {
      // 1.3.1 12w16a 改为 <数量> [玩家]，玩家可选；1.4.2 12w39a 起支持 L 后缀
      if (V.before(pid, 'legacy-1.4.2')) return `/${cmd} ${amt} ${t}`;
      const lv = unit === 'levels';
      return `/${cmd} ${amt}${lv ? 'L' : ''} ${t}`;
    }
    // query 只接受 <目标> <levels|points>，不能带数值
    if (val('act', 'add') === 'query') return `/${cmd} query ${t} ${unit === 'points' ? 'points' : 'levels'}`;
    return `/${cmd} ${val('act', 'add')} ${t} ${amt} ${unit}`;
  }
  MC.defCmd({ id: 'experience', cat: 'player', icon: 'star', name: '经验', usage: '/experience add <目标> <数值> [points|levels]', desc: '增加、设置或查询玩家的经验点与经验等级。', render: xpRender, build: p => xpBuild(p, 'experience') });
  MC.defCmd({ id: 'xp', cat: 'player', icon: 'star', name: '经验（/xp）', usage: '/xp <数量>[L] <玩家>', desc: '/experience 的短别名；旧版 1.0 – 1.12.2 只提供 /xp。', render: xpRender, build: p => xpBuild(p, 'xp') });

  // ══════════ /gamemode、/defaultgamemode、/difficulty ══════════
  const gmOpts = pid => { const o = [{ v: 'survival', l: 'survival · 生存' }, { v: 'creative', l: 'creative · 创造' }]; if (!V.before(pid, 'legacy-1.5')) o.push({ v: 'adventure', l: 'adventure · 冒险' }); if (V.atLeast(pid, 'legacy-1.8')) o.push({ v: 'spectator', l: 'spectator · 旁观' }); return o; };
  MC.defCmd({
    id: 'gamemode', cat: 'player', icon: 'gamepad', name: '切换游戏模式', usage: '/gamemode <模式> [目标]',
    desc: '修改一个或多个玩家的游戏模式（生存、创造、冒险、旁观）。', render(pid) {
      const leg = V.isLegacy(pid);
      return F.section(leg ? '游戏模式（旧版数字 ID：0 生存 / 1 创造 / 2 冒险 / 3 旁观）' : '游戏模式', '', F.segment('mode', '模式', gmOpts(pid), 'creative') +
        (leg ? F.grid(F.text('target', '目标玩家（1.12 及更早必须指定）', V.noSelector(pid) ? 'Steve' : V.selfSel(pid), { placeholder: V.noSelector(pid) ? '在线玩家名' : V.atLeast(pid, '1.12') ? '@s / @p / @a / @r / 玩家名' : '@p / @a / @r / 玩家名', help: '1.12 及更早的 /gamemode 不会默认作用于自己，必须填写目标玩家；@s 自 1.12 起可用，此前用 @p。1.3.1 及更早只能填玩家名。' }) + '<div></div>', 2) : F.text('target', '目标选择器', '@s', { placeholder: '@s', help: '可填 @s、@a、@p 或玩家名；留空等价于 @s。' })), { icon: 'gamepad' });
    },
    build(pid) {
      const m = val('mode', 'creative'), leg = V.isLegacy(pid);
      if (leg) {
        const dft = V.noSelector(pid) ? 'Steve' : V.selfSel(pid);
        const t = val('target', dft) || dft;
        if (pid === 'legacy-1.0') return `/gamemode ${t} ${m === 'creative' ? '1' : '0'}`; // 1.0 – 1.2.5：玩家在前，只有 0/1
        return `/gamemode ${gmNum(m)} ${t}`; // 1.3.1 – 1.12.2：模式为数字
      }
      const t = val('target', '@s');
      return `/gamemode ${m}${t ? ' ' + t : ''}`;
    }
  });
  MC.defCmd({
    id: 'defaultgamemode', cat: 'player', icon: 'gamepad', name: '默认游戏模式', usage: '/defaultgamemode <模式>', desc: '设置新玩家加入服务器时的默认游戏模式。',
    render(pid) { return F.section('默认游戏模式', '', F.segment('mode', '模式', gmOpts(pid), 'survival'), { icon: 'gamepad' }); },
    build(pid) {
      const m = val('mode', 'survival');
      if (V.isLegacy(pid)) return `/defaultgamemode ${gmNum(m)}`; // 1.3.1 – 1.12.2 使用数字
      return `/defaultgamemode ${m}`;
    }
  });
  MC.defCmd({
    id: 'difficulty', cat: 'world', icon: 'skull', name: '游戏难度', usage: '/difficulty <peaceful|easy|normal|hard>', desc: '设置世界的游戏难度；若锁定难度会同时解锁。',
    render(pid) { return F.section(V.isLegacy(pid) ? '难度（旧版数字 ID：0 和平 / 1 简单 / 2 普通 / 3 困难）' : '难度', '', F.segment('level', '难度', [{ v: 'peaceful', l: 'peaceful · 和平' }, { v: 'easy', l: 'easy · 简单' }, { v: 'normal', l: 'normal · 普通' }, { v: 'hard', l: 'hard · 困难' }], 'normal'), { icon: 'skull' }); },
    build(pid) { const d = val('level', 'normal'); return `/difficulty ${V.isLegacy(pid) ? diffNum(d) : d}`; }
  });

  // ══════════ /teleport 与 /tp ══════════
  function tpRender(pid) {
    if (pid === 'legacy-1.0') {
      return F.section('传送（1.0 – 1.2.5）', '1.2.5 的 /tp 只支持“把玩家 A 传送到玩家 B 身边”，不支持坐标、朝向与选择器。', F.grid(
        F.text('tpFrom', '被传送的玩家', 'Steve', { placeholder: '在线玩家名' }) +
        F.text('tpTo', '目标玩家', 'Alex', { placeholder: '在线玩家名' }), 2), { icon: 'target' });
    }
    if (pid === 'legacy-1.3') {
      return F.section('传送（1.3.1 – 1.3.2）', '1.3.1 的 /tp 支持“把玩家 A 传到玩家 B 身边”或坐标，但只能填写玩家名。', F.grid(
        F.text('target', '被传送的玩家', 'Steve', { placeholder: '在线玩家名' }) +
        F.segment('mode', '目的地类型', [{ v: 'coords', l: '传送到坐标' }, { v: 'entity', l: '传送到玩家' }], 'entity'), 2) +
        F.coords('pos', '目标坐标', ['~', '~', '~']) + F.text('dest', '目标玩家', 'Alex', { placeholder: '在线玩家名' }), { icon: 'target' });
    }
    return F.section('传送目标', '', F.grid(F.text('target', '要被传送的实体', V.selfSel(pid), { placeholder: V.atLeast(pid, '1.12') ? '@s / @a / @e[type=pig]' : '@p / @a' + (V.atLeast(pid, 'legacy-1.8') ? ' / @e[type=pig]' : '') }) +
      F.segment('mode', '目的地类型', [{ v: 'coords', l: '传送到坐标' }, { v: 'entity', l: '传送到实体' }], 'coords'), 2) +
      F.coords('pos', '目标坐标', ['~', '~', '~']) +
      F.grid(F.text('dest', '目标实体（entity 模式）', '@p', { mono: true, placeholder: '@p / @e[type=armor_stand,limit=1]' }) +
        F.text('rot', '朝向 yaw pitch（可选）', '', { optional: true, mono: true, placeholder: '0 0 或 ~ ~', help: '填写两个值：水平偏航角与俯仰角，用空格分隔。' }), 2), { icon: 'target' });
  }
  function tpBuild(cmd, pid) {
    if (pid === 'legacy-1.0') {
      const a = val('tpFrom', 'Steve') || 'Steve', b = val('tpTo', 'Alex') || 'Alex';
      return `/${cmd} ${a} ${b}`;
    }
    if (pid === 'legacy-1.3') {
      // 1.3.1 的 /tp 控制台只有 [目标玩家] <目标玩家> 或 [目标玩家] <x> <y> <z>，且只接受玩家名
      const a = val('target', 'Steve') || 'Steve';
      if (val('mode', 'coords') === 'entity') return `/${cmd} ${a} ${val('dest', 'Alex') || 'Alex'}`;
      return `/${cmd} ${a} ${coords('pos', '~ ~ ~')}`;
    }
    const t = val('target', V.selfSel(pid)) || V.selfSel(pid);
    if (val('mode', 'coords') === 'entity') return `/${cmd} ${t} ${val('dest', '@p') || '@p'}`;
    const rot = val('rot', '').trim();
    return `/${cmd} ${t} ${coords('pos', '~ ~ ~')}${rot ? ' ' + rot : ''}`;
  }
  MC.defCmd({ id: 'teleport', cat: 'player', icon: 'target', name: '传送', usage: '/teleport <目标> <坐标|实体> [朝向]', desc: '把实体传送到指定坐标或另一个实体身边，可设置朝向。', render: tpRender, build: pid => tpBuild('teleport', pid) });
  MC.defCmd({ id: 'tp', cat: 'player', icon: 'target', name: '传送（/tp）', usage: '/tp <目标> <坐标|实体> [朝向]', desc: '/teleport 的短别名，用法完全相同。', render: tpRender, build: pid => tpBuild('tp', pid) });

  // ══════════ /spawnpoint 与 /setworldspawn ══════════
  MC.defCmd({
    id: 'spawnpoint', cat: 'player', icon: 'flag', name: '个人重生点', usage: '/spawnpoint <目标> <坐标> [朝向]', desc: '设置玩家或实体的个人重生点。',
    render(pid) {
      return F.section('重生点', '', F.text('target', V.noSelector(pid) ? '目标玩家名（1.3.1 及更早不支持选择器）' : '目标选择器', V.noSelector(pid) ? 'Steve' : V.selfSel(pid)) + F.coords('pos', '重生坐标', ['~', '~', '~']) +
        (V.atLeast(pid, '1.16') ? F.text('rot', '重生朝向角度（可选）', '', { optional: true, mono: true, placeholder: '0 或 ~（单个 yaw 角度；1.16.2 20w29a 起）' }) : ''), { icon: 'flag' });
    },
    build(pid) { const rot = V.atLeast(pid, '1.16') ? val('rot', '').trim() : ''; const dft = V.noSelector(pid) ? 'Steve' : V.selfSel(pid); return `/spawnpoint ${val('target', dft) || dft} ${coords('pos', '~ ~ ~')}${rot ? ' ' + rot : ''}`; }
  });
  MC.defCmd({
    id: 'setworldspawn', cat: 'world', icon: 'flag', name: '世界出生点', usage: '/setworldspawn <坐标> [朝向]', desc: '设置世界的全局出生点，新玩家将在此处出现。',
    render(pid) {
      return F.section('世界出生点', '', F.coords('pos', '出生点坐标', ['~', '~', '~']) +
        (V.atLeast(pid, '1.16') ? F.text('rot', '重生朝向角度（可选）', '', { optional: true, mono: true, placeholder: '0 或 ~（单个 yaw 角度；1.16.2 20w29a 起）' }) : ''), { icon: 'flag' });
    },
    build(pid) { const rot = V.atLeast(pid, '1.16') ? val('rot', '').trim() : ''; return `/setworldspawn ${coords('pos', '~ ~ ~')}${rot ? ' ' + rot : ''}`; }
  });

  // ══════════ /damage ══════════
  MC.defCmd({
    id: 'damage', cat: 'entity', icon: 'heart-crack', name: '造成伤害', usage: '/damage <目标> <伤害值> [伤害类型] [来源]',
    desc: '对实体造成指定类型与数值的伤害，可指定伤害发生位置、攻击者与伤害来源实体。',
    render() {
      return F.section('伤害设置', '', F.grid(F.text('target', '目标实体', '@s') + F.number('amount', '伤害值', 5, { min: 0, max: 100000, step: 0.5 }), 2) +
        F.picker('damage', 'damageType', '伤害类型', 'minecraft:generic', { badge: MC.pickerRows('damage').length + ' 种伤害类型', help: '仅列出该版本已有的伤害类型。' }) +
        F.grid(F.segment('source', '伤害来源', [{ v: 'none', l: '不指定' }, { v: 'at', l: 'at · 位置' }, { v: 'by', l: 'by · 攻击者' }], 'none') + F.text('entity', '攻击者（by）', '@s', { mono: true }), 2) +
        F.coords('at', '伤害位置（at）', ['~', '~', '~']) +
        F.text('cause', '直接来源实体（from，可选）', '', { optional: true, mono: true, placeholder: '例如箭、火球的实体选择器' }), { icon: 'heart-crack' });
    },
    build() {
      const t = val('target', '@s') || '@s', a = float(val('amount', '5'), 5), dt = val('damageType', 'minecraft:generic') || 'minecraft:generic';
      let out = `/damage ${t} ${a} ${dt}`;
      const src = val('source', 'none');
      if (src === 'at') out += ` at ${coords('at', '~ ~ ~')}`;
      if (src === 'by') { out += ` by ${val('entity', '@s') || '@s'}`; const c = val('cause', ''); if (c) out += ` from ${c}`; }
      return out;
    }
  });

  // ══════════ /ride ══════════
  MC.defCmd({
    id: 'ride', cat: 'entity', icon: 'creeper', name: '骑乘', usage: '/ride <目标> mount <载具> | dismount', desc: '让实体骑乘另一个实体，或从载具上下来。',
    render() { return F.section('骑乘设置', '', F.grid(F.text('target', '骑乘者 / 目标实体', '@s') + F.segment('act', '操作', [{ v: 'mount', l: 'mount · 骑上去' }, { v: 'dismount', l: 'dismount · 下来' }], 'mount'), 2) + F.text('vehicle', '载具实体（mount）', '@e[type=minecart,limit=1]', { mono: true, help: '通常使用 limit=1 只选中一个载具。' }), { icon: 'creeper' }); },
    build() { const t = val('target', '@s') || '@s'; return val('act', 'mount') === 'dismount' ? `/ride ${t} dismount` : `/ride ${t} mount ${val('vehicle', '@e[type=minecart,limit=1]') || '@e[type=minecart,limit=1]'}`; }
  });

  // ══════════ /rotate ══════════
  MC.defCmd({
    id: 'rotate', cat: 'entity', icon: 'rotate', name: '旋转实体', usage: '/rotate <目标> <yaw> <pitch>', desc: '直接设置实体的朝向，或让它面向某个坐标 / 另一个实体。1.21.2+ 可用。',
    render() {
      return F.section('旋转设置', '', F.text('target', '目标实体（单个）', '@s') + F.segment('mode', '方式', [{ v: 'rot', l: '指定角度' }, { v: 'pos', l: '面向坐标' }, { v: 'entity', l: '面向实体' }], 'rot') +
        F.text('rot', '旋转角度 yaw pitch', '0 0', { mono: true, help: '两个数值：水平偏航角（-180–180）与俯仰角（-90–90）。' }) +
        F.coords('pos', '面向坐标（pos 模式）', ['~', '~', '~']) +
        F.grid(F.text('entity', '面向的实体（entity 模式）', '@p', { mono: true }) + F.segment('anchor', '瞄准锚点', [{ v: 'eyes', l: 'eyes · 眼睛' }, { v: 'feet', l: 'feet · 脚' }], 'eyes'), 2), { icon: 'rotate' });
    },
    build() {
      const t = val('target', '@s') || '@s', mode = val('mode', 'rot');
      if (mode === 'pos') return `/rotate ${t} facing ${coords('pos', '~ ~ ~')}`;
      if (mode === 'entity') return `/rotate ${t} facing entity ${val('entity', '@p') || '@p'} ${val('anchor', 'eyes')}`;
      return `/rotate ${t} ${val('rot', '0 0') || '0 0'}`;
    }
  });

  // ══════════ /spreadplayers ══════════
  MC.defCmd({
    id: 'spreadplayers', cat: 'entity', icon: 'scatter', name: '随机分散实体', usage: '/spreadplayers <中心> <间距> <范围> <同队> <目标>', desc: '把实体随机传送到指定中心周围的区域内，可选择是否按队伍分组。',
    render(pid) {
      // 1.16（20w21a）才加入 under <maxHeight>，且必须放在 <respectTeams> 之前
      const under = V.atLeast(pid, '1.16');
      return F.section('散布设置', '', F.coords2('center', '中心坐标 X Z', ['0', '0']) +
        F.grid(F.number('spread', '实体间最小间距', 5, { min: 0, max: 2147483647, step: 0.5 }) + F.number('range', '最大范围半径', 20, { min: 1, max: 2147483647, step: 1 }), 2) +
        (under ? F.number('under', '最高 Y 坐标（under，可选）', '', { min: -64, max: 320, placeholder: '留空不限制', help: '1.16 20w21a 起可用，位于 <respectTeams> 之前。' }) : '') +
        F.grid(F.segment('teams', '同队一起传送', [{ v: 'false', l: 'false · 各自分散' }, { v: 'true', l: 'true · 同队同处' }], 'false') + F.text('targets', '目标实体', '@a', { mono: true }), 2), { icon: 'scatter' });
    },
    build(pid) {
      const c = vec2('center', '0 0'), sp = float(val('spread', '5'), 5), ra = float(val('range', '20'), 20), teams = val('teams', 'false'), t = val('targets', '@a') || '@a';
      const under = V.atLeast(pid, '1.16') ? val('under', '') : '';
      return `/spreadplayers ${c} ${sp} ${ra}${under !== '' ? ' under ' + under : ''} ${teams} ${t}`;
    }
  });

  // ══════════ /tag 标签 ══════════
  MC.defCmd({
    id: 'tag', cat: 'data', icon: 'tag', name: '实体标签', usage: '/tag <目标> add|remove <标签>', desc: '为实体添加、移除或列出计分板标签，常与选择器 tag= 配合使用。',
    render() {
      return F.section('标签操作', '', F.text('target', '目标选择器', '@s') +
        F.segment('act', '操作', [{ v: 'add', l: 'add · 添加' }, { v: 'remove', l: 'remove · 移除' }, { v: 'list', l: 'list · 查看' }], 'add') +
        F.text('name', '标签名', 'my_tag', { mono: true, help: '区分大小写，最多 1024 字符，不能包含空格。' }), { icon: 'tag' });
    },
    build() { const t = val('target', '@s') || '@s', act = val('act', 'add'); return act === 'list' ? `/tag ${t} list` : `/tag ${t} ${act} ${val('name', 'my_tag') || 'my_tag'}`; }
  });
})();
