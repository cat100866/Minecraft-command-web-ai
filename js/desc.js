/* 图标、描述查询与程序化像素贴图 ------------------------------------------------
   所有可选类别的图标均由本文件用 16×16 像素栅格即时绘制（不依赖任何外部图片），
   并按 (类别, ID) 做确定性哈希，保证同一物品每次看到的贴图一致。            */
(function () {
  const MC = window.MC = window.MC || {};
  const D = MC.data;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ── 线性图标（24×24，描边） ─────────────────────────────────────────────
  const P = {
    sword: 'M14.5 3.5l6 6-3 3-6-6zM11 11l-7 7M4 18l2 2M9 13l2 2',
    sword2: 'M5 19L19 5M14 5h5v5M5 15l4 4',
    creeper: 'M4 4h16v16H4zM8 9h2v2H8zM14 9h2v2h-2zM7 14h2v2h2v-2h2v2h2v2h-2v-2h-2v2H9v-2H7z',
    block: 'M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9',
    heart: 'M12 20s-7-4.35-7-10a4 4 0 017-2.65A4 4 0 0119 10c0 5.65-7 10-7 10z',
    chip: 'M7 7h10v10H7zM10 10h4v4h-4zM9 3v4M15 3v4M9 17v4M15 17v4M3 9h4M3 15h4M17 9h4M17 15h4',
    chat: 'M4 5h16v11H9l-5 4zM8 9h8M8 12h5',
    shield: 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z',
    spark: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.7 2 2 .7-2 .7L19 22l-.7-2.6-2-.7 2-.7z',
    info: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 11v5M12 8h.01',
    alert: 'M12 4l9 16H3zM12 10v4M12 17h.01',
    plus: 'M12 5v14M5 12h14',
    target: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 16a4 4 0 100-8 4 4 0 000 8zM12 12h.01',
    copy: 'M9 9h11v11H9zM5 15H4V4h11v1',
    layers: 'M12 3l9 5-9 5-9-5zM3 13l9 5 9-5M3 17l9 5 9-5',
    sliders: 'M4 7h10M18 7h2M4 17h2M10 17h10M14 4v6M8 14v6',
    box: 'M3 8l9-5 9 5v8l-9 5-9-5zM3 8l9 5 9-5M12 13v8',
    wand: 'M4 20L15 9M14 4l1 3 3 1-3 1-1 3-1-3-3-1 3-1zM19 13l.6 2 2 .6-2 .6-.6 2-.6-2-2-.6 2-.6z',
    book: 'M5 4h11a3 3 0 013 3v13H8a3 3 0 01-3-3zM5 17a3 3 0 013-3h11M9 8h6',
    chest: 'M3 9h18v11H3zM3 9l2-4h14l2 4M12 9v4M10 13h4v2h-4z',
    globe: 'M12 21a9 9 0 100-18 9 9 0 000 18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18',
    frame: 'M4 4h16v16H4zM8 8h8v8H8z',
    cloud: 'M7 18h10a4 4 0 001-7.9A6 6 0 006 9.5 4.5 4.5 0 007 18zM10 11l2 3 2-3M12 14v3',
    trophy: 'M8 4h8v5a4 4 0 01-8 0zM8 5H5v2a3 3 0 003 3M16 5h3v2a3 3 0 01-3 3M12 13v4M8 20h8M9 17h6',
    eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 100-6 3 3 0 000 6z',
    filter: 'M3 5h18l-7 8v6l-4 2v-8z',
    play: 'M7 4l13 8-13 8z',
    save: 'M5 4h11l3 3v13H5zM8 4v5h7V4M8 15h8v5H8z',
    map: 'M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14',
    monitor: 'M3 5h18v11H3zM8 20h8M12 16v4',
    package: 'M12 3l8 4v10l-8 4-8-4V7zM12 3v8M4 7l8 4 8-4M12 11v10',
    bug: 'M8 8h8v7a4 4 0 01-8 0zM9 8V6a3 3 0 016 0v2M4 11h4M16 11h4M4 17l4-2M20 17l-4-2M5 7l3 2M19 7l-3 2',
    help: 'M12 21a9 9 0 100-18 9 9 0 000 18zM9.5 9.5a2.5 2.5 0 115 0c0 2-2.5 2-2.5 4M12 17h.01',
    kick: 'M5 12h13M13 6l6 6-6 6',
    skull: 'M5 11a7 7 0 0114 0v4l-2 2v3H7v-3l-2-2zM8 12h3M13 12h3M11 15h2',
    unban: 'M12 21a9 9 0 100-18 9 9 0 000 18zM5.6 5.6l12.8 12.8',
    chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
    camera: 'M3 7h4l2-3h6l2 3h4v12H3zM12 17a4 4 0 100-8 4 4 0 000 8z',
    refresh: 'M20 11a8 8 0 00-14.5-4M4 4v4h4M4 13a8 8 0 0014.5 4M20 20v-4h-4',
    megaphone: 'M4 10v4h4l8 4V6l-8 4zM16 9a4 4 0 010 6M7 14l1 5h3l-1-4',
    timer: 'M12 21a8 8 0 100-16 8 8 0 000 16zM12 9v4l2 2M9 2h6M12 3v2',
    power: 'M12 3v9M6.5 6.5a8 8 0 1011 0',
    users: 'M9 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM2 20a7 7 0 0114 0M16 4.5a3.5 3.5 0 010 6.8M18 14a6 6 0 014 6',
    flask: 'M9 3h6M10 3v6l-5 9a2 2 0 002 3h10a2 2 0 002-3l-5-9V3M7.5 15h9',
    send: 'M3 11l18-8-8 18-2-8z',
    zap: 'M13 2L4 14h7l-1 8 9-12h-7z',
    lock: 'M6 11h12v10H6zM8 11V8a4 4 0 018 0v3',
    arrow: 'M4 12h16M14 6l6 6-6 6',
    search: 'M11 18a7 7 0 100-14 7 7 0 000 14zM16 16l5 5',
    close: 'M6 6l12 12M18 6L6 18',
    check: 'M4 12l5 5L20 6',
    sun: 'M12 17a5 5 0 100-10 5 5 0 000 10zM12 2v2M12 20v2M4 12H2M22 12h-2M5 5l1.5 1.5M17.5 17.5L19 19M19 5l-1.5 1.5M6.5 17.5L5 19',
    moon: 'M20 14A8 8 0 1110 4a7 7 0 0010 10z',
    terminal: 'M4 5h16v14H4zM7 9l3 3-3 3M12 15h5',
    settings: 'M12 15a3 3 0 100-6 3 3 0 000 6zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2',
    home: 'M3 11l9-8 9 8M5 10v10h14V10M10 20v-6h4v6',
    palette: 'M12 21a9 9 0 110-18c5 0 9 3 9 7 0 3-2 4-4 4h-2a2 2 0 00-1 3.5A1.5 1.5 0 0112 21zM7.5 11h.01M10 7h.01M14.5 7h.01',
    clock: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 7v5l3 2',
    list: 'M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01',
    dice: 'M4 4h16v16H4zM8 8h.01M16 8h.01M12 12h.01M8 16h.01M16 16h.01',
    key: 'M14 10a4 4 0 10-3 4l-1 2-3 0 0 3 -3 0 0 3 -3 0 0-5 7-7a4 4 0 006 0z',
    star: 'M12 3l2.7 5.8 6.3.8-4.6 4.4 1.2 6.2L12 17.2 6.4 20.2l1.2-6.2L3 9.6l6.3-.8z',
    tag: 'M3 12V4h8l10 10-8 8zM7.5 8.5h.01',
    id: 'M3 5h18v14H3zM7 9a2 2 0 100 4 2 2 0 000-4zM5 16c.5-1.5 3.5-1.5 4 0M13 9h5M13 12h5M13 15h3',
    feather: 'M19 4c-7 0-12 5-12 12v3l-3 1M8 15h6M11 11h5',
    scale: 'M12 3v18M7 21h10M5 7h14M5 7l-3 7a3.5 3.5 0 006 0zM19 7l3 7a3.5 3.5 0 01-6 0z',
    mail: 'M3 6h18v12H3zM3 7l9 7 9-7'
  };
  function icon(name, size = 18) {
    const d = P[name] || P.spark;
    return `<svg class="ic" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
  }
  MC.icon = icon;
  MC.iconNames = Object.keys(P);

  // ── 描述查询 ────────────────────────────────────────────────────────────
  const KIND_META = {
    item:        { list: 'items',        icon: 'sword',    label: '物品' },
    legacy_item: { list: 'legacy_items', icon: 'box',      label: '编号物品' },
    block:       { list: 'blocks',       icon: 'block',    label: '方块' },
    entity:      { list: 'entities',     icon: 'creeper',  label: '实体' },
    effect:      { list: 'effects',      icon: 'spark',    label: '状态效果' },
    enchant:     { list: 'enchantments', icon: 'book',     label: '附魔' },
    attribute:   { list: 'attributes',   icon: 'heart',    label: '属性' },
    potion:      { list: 'potions',      icon: 'flask',    label: '药水' },
    particle:    { list: 'particles',    icon: 'spark',    label: '粒子' },
    biome:       { list: 'biomes',       icon: 'globe',    label: '群系' },
    damage:      { list: 'damages',      icon: 'zap',      label: '伤害类型' },
    structure:   { list: 'structures',   icon: 'frame',    label: '结构' },
    sound:       { list: 'sounds',       icon: 'megaphone',label: '音效' },
    dialog:      { list: 'dialogs',      icon: 'window',   label: '对话框' },
    slot:        { list: 'slots',        icon: 'package',  label: '槽位' }
  };
  const DIALOGS = [['quick_actions', '快捷操作', 'Quick Actions'], ['server_links', '服务器链接', 'Server Links'], ['custom_options', '自定义选项', 'Custom Options']];
  const EXTRA = { dialog: DIALOGS.map(d => [d[0], d[1], d[2], '']) };
  // 索引缓存
  const idx = {};
  function indexOf(kind) {
    if (idx[kind]) return idx[kind];
    const meta = KIND_META[kind]; if (!meta) return null;
    const map = new Map();
    const rows = kind === 'legacy_item' ? (MC.LEGACY_ITEMS || []) :
      (kind === 'sound' ? D.sounds.map(s => [s, s, s, '']) : (kind === 'dialog' ? EXTRA.dialog : (D[meta.list] || [])));
    rows.forEach(r => map.set(String(r[0]), r));
    idx[kind] = { map, rows, meta };
    return idx[kind];
  }
  MC.KIND_META = KIND_META;
  // 26.4.1 才有的全部属性；按各版本真实属性注册表校准最早可用版本（已用官方服务端逐版探测）
  const ATTR_SINCE = {
    camera_distance: '1.21.6', waypoint_receive_range: '1.21.6', waypoint_transmit_range: '1.21.6',
    air_drag_modifier: '26.2', below_name_distance: '26.2', bounciness: '26.2', friction_modifier: '26.2', name_tag_distance: '26.2'
  };

  // ── 物品 / 方块 / 药水的“最早加入版本” ──────────────────────────────────
  // 26.4.1 数据把完整物品版本表挂在这两个注册表条目上：
  //   entities 里的 item（掉落物实体）第 4 项 = { 物品 ID: 最早加入的正式版 }
  //   items 里的 potion（药水物品）第 4 项 = { 药水 ID: 最早加入的正式版 }
  const ITEM_SINCE = (() => {
    const row = (D.entities || []).find(r => r[0] === 'item');
    return row && row[3] && typeof row[3] === 'object' ? row[3] : {};
  })();
  const POTION_SINCE = (() => {
    const row = (D.items || []).find(r => r[0] === 'potion');
    return row && row[3] && typeof row[3] === 'object' ? row[3] : {};
  })();
  // 数据表把 1.14 之前就存在的物品统一记为 1.14（基线），不能因此把旧版物品全部隐藏。
  // 但真正的 1.14 新增物（与 1.13.2 官方注册表逐项对比得出）在 1.13 及更早版本不存在，需要单独剔除。
  const VERSION_BASELINE = '1.14';
  const ADDED_IN_1_14 = new Set([
    'acacia_sign','andesite_slab','andesite_stairs','andesite_wall','bamboo','barrel','bell','birch_sign',
    'black_dye','blast_furnace','blue_dye','brick_wall','brown_dye','campfire','cartography_table','cat_spawn_egg',
    'composter','cornflower','creeper_banner_pattern','crossbow','cut_red_sandstone_slab','cut_sandstone_slab',
    'dark_oak_sign','diorite_slab','diorite_stairs','diorite_wall','end_stone_brick_slab','end_stone_brick_stairs',
    'end_stone_brick_wall','fletching_table','flower_banner_pattern','fox_spawn_egg','globe_banner_pattern',
    'granite_slab','granite_stairs','granite_wall','green_dye','grindstone','jigsaw','jungle_sign','lantern',
    'leather_horse_armor','lectern','lily_of_the_valley','loom','mojang_banner_pattern','mossy_cobblestone_slab',
    'mossy_cobblestone_stairs','mossy_stone_brick_slab','mossy_stone_brick_stairs','mossy_stone_brick_wall',
    'nether_brick_wall','oak_sign','panda_spawn_egg','pillager_spawn_egg','polished_andesite_slab',
    'polished_andesite_stairs','polished_diorite_slab','polished_diorite_stairs','polished_granite_slab',
    'polished_granite_stairs','prismarine_wall','ravager_spawn_egg','red_dye','red_nether_brick_slab',
    'red_nether_brick_stairs','red_nether_brick_wall','red_sandstone_wall','sandstone_wall','scaffolding',
    'skull_banner_pattern','smithing_table','smoker','smooth_quartz_slab','smooth_quartz_stairs',
    'smooth_red_sandstone_slab','smooth_red_sandstone_stairs','smooth_sandstone_slab','smooth_sandstone_stairs',
    'smooth_stone_slab','spruce_sign','stone_brick_wall','stone_stairs','stonecutter','suspicious_stew',
    'sweet_berries','trader_llama_spawn_egg','wandering_trader_spawn_egg','white_dye','wither_rose','yellow_dye'
  ]);
  // 按正式版细粒度排序（同一档案内也能区分 1.21.6 / 1.21.7 / 1.21.8 等补丁版本）
  const RELEASE_RANK = (() => {
    const map = {};
    if (!MC.versions || !MC.versions.allReleases) return map;
    MC.versions.allReleases().slice().reverse().forEach((r, i) => { map[r.release] = i + 1; });
    return map;
  })();
  function versionAtLeast(cur, since) {
    if (RELEASE_RANK[cur] != null && RELEASE_RANK[since] != null) return RELEASE_RANK[cur] >= RELEASE_RANK[since];
    return !!(MC.versions && MC.versions.atLeast && MC.versions.atLeast(cur, since));
  }
  function availableSince(cur, since, id, exact) {
    if (!cur) return true;
    if (id && ADDED_IN_1_14.has(id) && !versionAtLeast(cur, VERSION_BASELINE)) return false;
    if (!since || (!exact && since === VERSION_BASELINE)) return true;
    return versionAtLeast(cur, since);
  }
  // 方块注册表里有 157 个不可拾取/派生方块（墙上的告示牌、花盆、作物等），
  // 用命名规则回溯到对应物品，从而继承其加入版本；回溯不到的技术方块视为始终存在。
  const BLOCK_SINCE = {};
  const BLOCK_ALIASES = {
    candle_cake: ['candle'], beetroots: ['beetroot'], carrots: ['carrot'], potatoes: ['potato'],
    lava_cauldron: ['cauldron'], water_cauldron: ['water_bucket'], powder_snow_cauldron: ['powder_snow_bucket'],
    powder_snow: ['powder_snow_bucket'], frosted_ice: ['ice'], cave_vines: ['glow_berries'],
    cave_vines_plant: ['glow_berries'], twisting_vines_plant: ['twisting_vines'], weeping_vines_plant: ['weeping_vines'],
    kelp_plant: ['kelp'], cocoa: ['cocoa_beans'], melon_stem: ['melon_seeds'], pumpkin_stem: ['pumpkin_seeds'],
    attached_melon_stem: ['melon'], attached_pumpkin_stem: ['pumpkin'], big_dripleaf_stem: ['big_dripleaf'],
    pitcher_crop: ['pitcher_pod'], torchflower_crop: ['torchflower_seeds'], bamboo_sapling: ['bamboo'],
    sweet_berry_bush: ['sweet_berries'], soul_fire: ['soul_sand'], wall_torch: ['torch'],
    redstone_wire: ['redstone'], tripwire: ['string']
  };
  function blockSince(id) {
    if (BLOCK_SINCE[id] !== undefined) return BLOCK_SINCE[id];
    if (ITEM_SINCE[id]) return (BLOCK_SINCE[id] = ITEM_SINCE[id]);
    const cands = (BLOCK_ALIASES[id] || []).slice();
    const add = x => { if (x && x !== id) cands.push(x); };
    let m;
    if ((m = /^potted_(.+)$/.exec(id))) { add(m[1]); add(m[1].replace(/_bush$/, '')); }
    if ((m = /^(.+)_wall_hanging_sign$/.exec(id))) add(m[1] + '_hanging_sign');
    if ((m = /^(.+)_wall_sign$/.exec(id))) add(m[1] + '_sign');
    if ((m = /^(.+)_wall_banner$/.exec(id))) add(m[1] + '_banner');
    if ((m = /^(.+)_wall_torch$/.exec(id))) add(m[1] + '_torch');
    if ((m = /^(.+)_wall_head$/.exec(id))) add(m[1] + '_head');
    if ((m = /^(.+)_wall_skull$/.exec(id))) add(m[1] + '_skull');
    if ((m = /^(.+)_candle_cake$/.exec(id))) { add(m[1] + '_candle'); add('candle_cake'); }
    if ((m = /^attached_(.+)_stem$/.exec(id))) { add(m[1]); add(m[1] + '_stem'); }
    if (/_coral_wall_fan$/.test(id)) { const base = id.replace(/_wall_fan$/, ''); add(base); add(base.replace(/^dead_/, '')); }
    for (const c of cands) if (ITEM_SINCE[c]) return (BLOCK_SINCE[id] = ITEM_SINCE[c]);
    return (BLOCK_SINCE[id] = '');
  }
  function sinceFor(kind, id) {
    // 所有可选择项的精确版本归属（附魔 / 状态效果 / 药水 / 属性 / 粒子 / 群系 / 实体 /
    // 伤害类型 / 结构 / 对话框 / 音效），由官方服务端注册表与 Minecraft Wiki 校准。
    const table = MC.OPTION_SINCE && MC.OPTION_SINCE[kind];
    if (table && Object.prototype.hasOwnProperty.call(table, id)) return table[id];
    if (kind === 'item') return ITEM_SINCE[id] || '';
    if (kind === 'legacy_item') { const r = lookup('legacy_item', id); return r ? r[3] : ''; }
    if (kind === 'potion') return POTION_SINCE[id] || '';
    if (kind === 'block') return blockSince(id);
    if (kind === 'attribute') return ATTR_SINCE[id] || '';
    return '';
  }
  MC.sinceFor = sinceFor;
  MC.itemSince = id => ITEM_SINCE[id] || '';
  MC.pickerSince = function (kind, row) {
    const id = String(row && row[0] || '');
    const since = sinceFor(kind, id);
    if (kind === 'legacy_item') return since && since !== '1.0' ? since : '';
    // 基线 1.14 无法区分“旧版已有”和“1.14 新增”，不显示角标；之后的版本都准确标注。
    return since && since !== VERSION_BASELINE ? since : '';
  };
  MC.pickerRows = function (kind) {
    const ix = indexOf(kind); if (!ix) return [];
    const st = MC.App && MC.App.state;
    const cur = (st && (st.release || st.pid)) || '';
    if (!cur) return ix.rows;
    return ix.rows.filter(r => {
      const id = String(r[0]);
      const exact = !!(MC.OPTION_SINCE && MC.OPTION_SINCE[kind] && Object.prototype.hasOwnProperty.call(MC.OPTION_SINCE[kind], id));
      return availableSince(cur, sinceFor(kind, id), id, exact);
    });
  };
  MC.normId = (v) => String(v == null ? '' : v).trim().replace(/^minecraft:/, '');

  function lookup(kind, value) {
    const ix = indexOf(kind); if (!ix) return null;
    return ix.map.get(MC.normId(value)) || null;
  }
  function Desc(kind, value, optional) {
    const meta = KIND_META[kind] || { icon: 'box', label: '选项' };
    const raw = String(value == null ? '' : value).trim();
    const enMode = !!(MC.I18n && MC.I18n.lang === 'en');
    if (!raw) {
      return {
        zh: enMode ? (optional ? 'Not selected (optional)' : 'Not selected') : (optional ? '未选择（可选）' : '未选择'),
        id: enMode ? 'blank' : '留空', en: '', glyph: icon(meta.icon, 18), empty: true
      };
    }
    const row = lookup(kind, raw);
    if (row && kind === 'legacy_item') {
      const num = '#' + row[0], nameZh = row[1], nameEn = row[2] || row[4] || '';
      return {
        zh: enMode ? (nameEn + ' · ' + num) : (nameZh + ' · ' + num),
        id: enMode ? (row[4] + ' · ' + num) : (num + ' · ' + row[4]),
        en: nameEn, glyph: tileHtml('item', row[4]), empty: false, raw: row[0]
      };
    }
    if (row) {
      const id = kind === 'sound' ? raw.replace(/^minecraft:/, '') : 'minecraft:' + row[0];
      const pretty = String(row[0]).replace(/[_\/]+/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
      const zhName = kind === 'damage' ? pretty : (kind === 'particle' || kind === 'sound' ? (row[2] || row[0]) : (row[1] || row[2] || row[0]));
      const enName = kind === 'damage' ? (row[2] ? (enMode ? 'Death message template: ' : '死亡消息模板：') + row[2] : row[0]) : (row[2] || row[0]);
      // 英文界面下名称列优先显示英文名（中文名仍保留在中文界面与选择器副标题中）
      const zh = enMode ? (row[2] || row[0]) : zhName;
      return { zh, id, en: enName, glyph: tileHtml(kind, row[0]), empty: false, raw: row[0] };
    }
    return { zh: raw.replace(/^minecraft:/, ''), id: raw, en: '', glyph: icon(meta.icon, 18), empty: false, unknown: true };
  }
  MC.Desc = Desc;

  // ── 16×16 像素贴图生成 ─────────────────────────────────────────────────
  const C = {
    white: ['#dfe3e8', '#f4f7fa', '#b8c0cc'], light_gray: ['#9aa1ab', '#b9c0c9', '#7c838d'], gray: ['#666d78', '#7f8792', '#4f555e'], black: ['#1c1d22', '#2e3038', '#0f1013'], brown: ['#6b4a2b', '#8a6238', '#4d341d'],
    red: ['#a82a25', '#d6453e', '#7d1d1a'], orange: ['#c9741d', '#e8963a', '#995313'], yellow: ['#c9b02a', '#edd24a', '#9b8418'], lime: ['#6fae2f', '#8fd046', '#4f7f1f'], green: ['#3d7a2c', '#56a03c', '#2a571e'], cyan: ['#1e8c8c', '#33b3b0', '#136363'],
    light_blue: ['#5e9fd6', '#84c0ee', '#3f77a8'], blue: ['#2b4ea8', '#3e6bd6', '#1d3780'], purple: ['#7a35a8', '#9c52cc', '#5a2280'], magenta: ['#b03a9c', '#d65ac0', '#842a76'], pink: ['#d9709f', '#f295bf', '#a84f78'],
    gold: ['#c99a1e', '#f0c53c', '#9a7212'], iron: ['#9ea4ab', '#cfd5db', '#737980'], diamond: ['#39b3b0', '#7fe6e0', '#23807d'], emerald: ['#2f9e54', '#55d47c', '#1e713b'], lapis: ['#264a9c', '#3f6fd0', '#18316b'], redstone: ['#a8231d', '#e0413a', '#751410'],
    netherite: ['#3b3538', '#575055', '#262123'], copper: ['#a65a34', '#d08055', '#7a3c1f'], amethyst: ['#7b4bb0', '#a87ad8', '#57317f'], quartz: ['#cfc6b4', '#efe8da', '#a89e8a'], coal: ['#2a2a2e', '#3e3e45', '#17171a'],
    oak: ['#9a7a48', '#b8945c', '#755a31'], birch: ['#c9bf98', '#e3dbb8', '#a39a75'], spruce: ['#5f4526', '#7c5d38', '#443018'], jungle: ['#9b7a55', '#b89069', '#735840'], acacia: ['#a55a32', '#c4744a', '#7c3f1f'], dark_oak: ['#432c18', '#5d4025', '#2f1d0e'], mangrove: ['#74402f', '#905443', '#522a1d'], cherry: ['#c58b8b', '#e6a9a9', '#9c6767'], bamboo: ['#7d8a35', '#a2ad4d', '#5c6723'], crimson: ['#6a2a44', '#8c3b5b', '#4b1b2e'], warped: ['#1d6b6b', '#2b9494', '#114a4a'], pale_oak: ['#b7b3a5', '#d6d2c4', '#918d80']
  };
  const WOODS = ['oak', 'birch', 'spruce', 'jungle', 'acacia', 'dark_oak', 'mangrove', 'cherry', 'bamboo', 'crimson', 'warped', 'pale_oak'];
  const COLOR_KEYS = ['light_blue', 'light_gray', 'white', 'orange', 'magenta', 'yellow', 'lime', 'green', 'cyan', 'purple', 'brown', 'black', 'gray', 'blue', 'pink', 'red'];
  function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function prng(seed) { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function shade(hex, f) { // f>0 提亮, f<0 压暗
    const n = parseInt(hex.slice(1), 16); let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    if (f >= 0) { r += (255 - r) * f; g += (255 - g) * f; b += (255 - b) * f; } else { r *= 1 + f; g *= 1 + f; b *= 1 + f; }
    return '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  }
  // 根据 ID 关键字找调色板
  function palOf(kind, id, rnd) {
    const s = id.toLowerCase();
    const pick = (k) => C[k];
    // 材质词优先
    for (const k of ['netherite', 'diamond', 'emerald', 'lapis', 'redstone', 'amethyst', 'quartz', 'copper', 'gold', 'iron', 'coal']) if (s.indexOf(k) >= 0) return pick(k);
    // 颜色词（匹配独立词段）
    for (const k of COLOR_KEYS) if (new RegExp('(^|_)' + k + '(_|$)').test(s)) return pick(k);
    for (const w of WOODS) if (s.indexOf(w) >= 0) return pick(w);
    if (/stone|andesite|diorite|granite|deepslate|tuff|cobble|basalt|blackstone|cobbled/.test(s)) return ['#6f7378', '#8e9399', '#55595e'];
    if (/dirt|mud|soul|clay|terracotta|brick/.test(s)) return ['#7a5238', '#996949', '#5a3a25'];
    if (/sand|sandstone|end_stone|bone/.test(s)) return ['#c9bb8a', '#e3d7ab', '#a2966b'];
    if (/grass|moss|leaf|leaves|kelp|vine|sapling|flower|fern|crop|wheat|seeds/.test(s)) return ['#3f7a2e', '#5ea843', '#2b5720'];
    if (/water|ice|snow|frost/.test(s)) return ['#3d7fb8', '#6fb3e0', '#2a5c8c'];
    if (/nether|magma|crimson|wart|blaze/.test(s)) return ['#7a2323', '#a83a32', '#551414'];
    if (/ender|end_|purpur|chorus|shulker/.test(s)) return ['#4a3a6e', '#6e5a9a', '#33264f'];
    if (/prismarine|sea|turtle|dolphin|guardian|conduit|kelp/.test(s)) return ['#2f8f86', '#52b8ac', '#1f655e'];
    // 其余按哈希从一组明快调色板中取
    const bag = [C.red, C.orange, C.yellow, C.lime, C.green, C.cyan, C.light_blue, C.blue, C.purple, C.magenta, C.pink, C.brown, C.gray, C.iron, C.gold];
    return bag[Math.floor(rnd() * bag.length)];
  }
  function Spr() {
    const px = new Array(256).fill(null);
    const S = {
      px,
      set(x, y, c) { if (x >= 0 && x < 16 && y >= 0 && y < 16) px[y * 16 + x] = c; },
      rect(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) S.set(x + i, y + j, c); },
      hline(x, y, w, c) { S.rect(x, y, w, 1, c); },
      vline(x, y, h, c) { S.rect(x, y, 1, h, c); },
      frame(x, y, w, h, c) { S.hline(x, y, w, c); S.hline(x, y + h - 1, w, c); S.vline(x, y, h, c); S.vline(x + w - 1, y, h, c); },
      diag(x0, y0, n, c) { for (let i = 0; i < n; i++) S.set(x0 + i, y0 + i, c); },
      line(x0, y0, x1, y1, c) { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)); for (let i = 0; i <= n; i++) S.set(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), c); },
      noise(rnd, colors, density, x = 0, y = 0, w = 16, h = 16) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (rnd() < density) S.set(x + i, y + j, colors[Math.floor(rnd() * colors.length)]); }
    };
    return S;
  }
  // 块状等距立方体
  function cube(S, p, rnd, tex) {
    const [dk, md, lt] = p, hi = shade(lt, 0.25), lo = shade(dk, -0.15);
    // 顶面
    for (let y = 1; y <= 6; y++) { const half = y - 1; for (let x = 8 - (6 - y) - 1; x <= 8 + (6 - y) - 1; x++) { if (x >= 1 && x <= 14) S.set(x, y - 1 + 1, (tex === 'planks' && (y % 2 === 0)) ? hi : lt); } }
    // 左面 / 右面
    for (let y = 6; y <= 13; y++) {
      const w = 14 - y; // 宽度收缩
      for (let i = 0; i < 7; i++) { S.set(1 + i, y, (i + y) % 5 === 0 ? md : (tex === 'planks' && y % 3 === 0 ? shade(md, 0.12) : md)); }
      for (let i = 0; i < 7; i++) { S.set(8 + i, y, (i + y) % 5 === 0 ? lo : dk); }
    }
    // 顶面重绘（菱形）
    for (let dy = -4; dy <= 4; dy++) for (let dx = -7; dx <= 7; dx++) { if (Math.abs(dx) + Math.abs(dy) * 2 <= 7 && (Math.abs(dx) + Math.abs(dy) * 2) > 0) S.set(7.5 + dx + 0.5 | 0, 6 + dy, ((dx + dy) & 3) === 0 ? hi : lt); }
    // 修正顶点
    S.set(1, 6, md); S.set(14, 6, dk);
    if (tex === 'ore') { for (let i = 0; i < 5; i++) { const x = 2 + Math.floor(rnd() * 5), y = 7 + Math.floor(rnd() * 5); S.set(x, y, hi); S.set(x + 1, y, hi); S.set(x, y + 1, shade(hi, -0.2)); } for (let i = 0; i < 4; i++) { const x = 9 + Math.floor(rnd() * 4), y = 8 + Math.floor(rnd() * 4); S.set(x, y, hi); S.set(x, y + 1, hi); } }
    if (tex === 'leaves') { S.noise(rnd, [dk, hi, md], 0.35, 1, 1, 14, 6); S.noise(rnd, [dk, lo], 0.25, 1, 6, 7, 8); S.noise(rnd, [dk, lo, md], 0.2, 8, 6, 7, 8); }
    if (tex === 'bricks') { for (let y = 7; y <= 13; y++) for (let x = 1; x <= 14; x++) if ((y % 2 === 0) || (x % 4 === 0)) S.set(x, y, lo); }
  }
  // 主绘制入口
  function draw(kind, id) {
    const S = Spr(), rnd = prng(hash(kind + ':' + id) || 7), s = id.toLowerCase();
    const p = palOf(kind, id, rnd), [dk, md, lt] = p, hi = shade(lt, 0.35), lo = shade(dk, -0.25);
    const has = (...ws) => ws.some(w => s.indexOf(w) >= 0);

    if (kind === 'block') return drawFlatBlock(S, id, p, rnd, has);
    if (kind === 'entity') return drawEntity(S, id, rnd, p, has, hi, lo, lt, md, dk);
    if (kind === 'effect') return drawEffect(S, id, p, rnd, has, hi, lo);
    if (kind === 'enchant') return drawEnchant(S, p, hi, lo, has);
    if (kind === 'attribute') return drawAttribute(S, id, p, rnd, has, hi, lo);
    if (kind === 'potion') return drawPotion(S, id, p, has);
    if (kind === 'particle') return drawSparkle(S, id, rnd, p, hi, lo);
    if (kind === 'biome') return drawBiome(S, id, rnd, has, hi, lo);
    if (kind === 'damage') return drawSparkle(S, id, rnd, [C.red[0], C.red[1], C.red[2]], hi, lo);
    if (kind === 'structure') return drawStructure(S, id, p, rnd, has, hi, lo, lt, md);
    if (kind === 'sound') return drawSound(S, id, rnd, p, hi);
    if (kind === 'dialog') { S.rect(2, 3, 12, 10, md); S.frame(2, 3, 12, 10, dk); S.rect(3, 4, 10, 2, lt); S.rect(4, 8, 8, 1, dk); S.rect(4, 10, 5, 1, dk); return S; }
    if (kind === 'slot') { S.rect(3, 3, 10, 10, md); S.frame(3, 3, 10, 10, dk); S.rect(5, 5, 6, 6, lt); return S; }
    return drawItem(S, id, p, rnd, has, hi, lo, lt, md, dk);
  }
  // ── 方块 ──
  function drawFlatBlock(S, id, p, rnd, has) {
    const [dk, md, lt] = p, hi = shade(lt, 0.3), lo = shade(dk, -0.25);
    const small3d = ['stairs', 'slab', 'fence', 'gate', 'wall', 'pane', 'bars', 'door', 'trapdoor', 'button', 'pressure_plate', 'carpet', 'rail', 'torch', 'lantern', 'chain', 'candle', 'sign', 'banner', 'bed', 'sapling', 'flower', 'tulip', 'orchid', 'poppy', 'dandelion', 'cornflower', 'lily', 'vine', 'kelp', 'grass', 'fern', 'mushroom', 'coral', 'crop', 'wheat', 'beetroots', 'carrots', 'potatoes', 'sugar_cane', 'bamboo', 'sweet_berry', 'nether_wart', 'chorus', 'fire', 'portal', 'web', 'lever', 'repeater', 'comparator', 'tripwire', 'ladder', 'scaffolding', 'bell', 'anvil', 'lectern', 'composter', 'cauldron', 'brewing', 'enchanting', 'beacon', 'spawner', 'chest', 'barrel', 'shulker', 'hopper', 'dropper', 'dispenser', 'furnace', 'smoker', 'blast', 'campfire', 'grindstone', 'stonecutter', 'loom', 'smithing', 'cartography', 'fletching', 'decorated_pot', 'flower_pot', 'skull', 'head', 'creeper_head', 'dragon_head', 'piglin_head', 'conduit', 'respawn_anchor', 'cake', 'candle_cake', 'potted'];
    if (small3d.some(k => id.indexOf(k) >= 0)) {
      // 以物品式样绘制这些非整方块
      return drawItem(S, id, p, rnd, has, hi, lo, lt, md, dk);
    }
    const tex = has('ore') ? 'ore' : has('plank', 'purpur', 'bamboo_block', 'bamboo_mosaic') ? 'planks' : has('leaves') ? 'leaves' : has('brick', 'tile') ? 'bricks' : 'plain';
    if (has('glass', 'ice')) { S.rect(2, 3, 12, 11, shade(lt, 0.15)); S.frame(2, 3, 12, 11, hi); S.diag(4, 5, 4, hi); S.diag(8, 5, 2, hi); S.set(10, 5, hi); S.set(5, 8, hi); return S; }
    cube(S, p, rnd, tex);
    if (has('water', 'lava') ) { S.noise(rnd, [hi, md], 0.3, 2, 2, 12, 5); }
    return S;
  }
  // ── 生物 / 实体 ──
  function drawEntity(S, id, rnd, p, has, hi, lo, lt, md, dk) {
    if (has('boat', 'raft')) { S.rect(2, 7, 12, 6, md); S.rect(3, 8, 10, 2, dk); S.rect(1, 6, 2, 5, lt); S.rect(13, 6, 2, 5, lt); S.rect(7, 9, 2, 5, dk); S.rect(6, 13, 4, 2, lo); return S; }
    if (has('minecart')) { S.rect(2, 6, 12, 6, md); S.rect(3, 7, 10, 2, lt); S.frame(2, 6, 12, 6, dk); S.rect(3, 12, 3, 3, dk); S.rect(10, 12, 3, 3, dk); S.rect(5, 9, 6, 2, dk); return S; }
    if (has('arrow', 'trident', 'spectral')) { return drawItem(S, id, p, rnd, has, hi, lo, lt, md, dk); }
    if (has('item', 'falling_block', 'experience_orb', 'eye_of_ender', 'snowball', 'egg', 'fireball', 'firework', 'ender_pearl', 'potion', 'dragon_fireball', 'wither_skull', 'breeze_wind', 'wind_charge', 'fishing_bobber', 'llama_spit', 'shulker_bullet', 'small_fireball', 'tnt', 'interaction', 'marker', 'light', 'display')) { return drawItem(S, id, p, rnd, has, hi, lo, lt, md, dk); }
    // 头部底色（覆盖部分调色板）
    let base = p;
    if (has('creeper')) base = ['#2c7a2c', '#46a846', '#1d5a1d'];
    else if (has('zombie', 'drowned', 'husk')) base = ['#3d6b3d', '#5a9a5a', '#2c4f2c'];
    else if (has('skeleton', 'wither')) base = ['#8e8e8e', '#c8c8c8', '#696969'];
    else if (has('pig', 'hoglin')) base = ['#b06a6a', '#e09a9a', '#8a4f4f'];
    else if (has('enderman')) base = ['#141318', '#221f2a', '#0a090c'];
    else if (has('spider', 'silverfish', 'endermite')) base = ['#2a2420', '#413833', '#171310'];
    else if (has('blaze', 'magma')) base = ['#a8511e', '#e68a2e', '#6e3210'];
    else if (has('ghast', 'allay', 'vex', 'breeze')) base = ['#c8d2e0', '#eef4fb', '#9aa6b8'];
    else if (has('slime')) base = ['#4c9a3d', '#7bd162', '#35752a'];
    else if (has('squid', 'glow_squid')) base = ['#2f6a8c', '#48a0c8', '#1f4a63'];
    else if (has('warden')) base = ['#0c2a2e', '#155058', '#071a1c'];
    else if (has('goat', 'sheep', 'cow', 'mooshroom')) base = ['#b8aa98', '#e8dccb', '#8c7f70'];
    else if (has('chicken')) base = ['#d8d2c2', '#f5f1e6', '#aba595'];
    else if (has('wolf')) base = ['#9a9a9a', '#d0d0d0', '#6f6f6f'];
    else if (has('cat', 'ocelot')) base = ['#c88a3e', '#f0b565', '#96632a'];
    else if (has('fox')) base = ['#c86a2a', '#f0924a', '#964a18'];
    else if (has('frog')) base = ['#5a9a3a', '#84c85a', '#3e6e26'];
    else if (has('axolotl')) base = ['#d86a9a', '#f7a0c4', '#a34870'];
    else if (has('bee')) base = ['#c8a020', '#f2cc3c', '#967416'];
    else if (has('parrot')) base = ['#2a8a5a', '#46c88a', '#1c5e3c'];
    else if (has('bat')) base = ['#4a3a30', '#6e5848', '#2f241c'];
    else if (has('rabbit')) base = ['#b0a08a', '#e0d0b8', '#84765f'];
    else if (has('villager', 'wandering_trader', 'witch', 'illager', 'pillager', 'vindicator', 'evoker', 'ravager')) base = ['#6a4a3a', '#9a6e58', '#4c3327'];
    else if (has('guardian')) base = ['#4a8a8a', '#6cb8b4', '#336363'];
    else if (has('phantom')) base = ['#2a3a5a', '#40588a', '#1b2740'];
    else if (has('dragon')) base = ['#1a1a22', '#2e2e3c', '#0f0f15'];
    else if (has('golem')) base = ['#b0a898', '#e0d8c8', '#867f70'];
    const [d, m, l] = base, h2 = shade(l, 0.32), l2 = shade(d, -0.22);
    if (has('creeper')) {
      S.rect(2, 2, 12, 12, m); S.frame(2, 2, 12, 12, l2);
      S.rect(4, 5, 2, 2, '#101410'); S.rect(10, 5, 2, 2, '#101410');
      S.rect(7, 7, 2, 3, '#101410'); S.rect(5, 9, 2, 2, '#101410'); S.rect(9, 9, 2, 2, '#101410'); S.rect(6, 11, 4, 1, '#101410');
      S.rect(3, 2, 4, 1, h2); return S;
    }
    // 通用方圆脸：顶部高光、两颊阴影、眼睛
    S.rect(2, 3, 12, 11, m); S.frame(2, 3, 12, 11, l2);
    S.rect(2, 3, 12, 2, h2); S.rect(4, 3, 3, 1, l); S.rect(9, 3, 4, 1, l);
    S.rect(4, 8, 3, 2, h2); S.rect(9, 8, 3, 2, '#f4f4f4');
    const eye = has('enderman', 'spider', 'endermite', 'silverfish', 'warden') ? '#d84ae0' : has('zombie', 'drowned', 'husk', 'skeleton', 'wither', 'golem') ? '#1a1a1a' : '#1c2430';
    S.rect(5, 8, 1, 2, eye); S.rect(10, 8, 1, 2, eye);
    if (has('spider')) { S.rect(4, 7, 2, 1, '#e03a2a'); S.rect(10, 7, 2, 1, '#e03a2a'); S.set(5, 8, '#e03a2a'); S.set(10, 8, '#e03a2a'); }
    if (has('skeleton', 'wither')) { S.rect(5, 8, 2, 2, '#1a1a1a'); S.rect(9, 8, 2, 2, '#1a1a1a'); S.vline(6, 11, 2, '#3a3a3a'); S.vline(9, 11, 2, '#3a3a3a'); S.hline(6, 12, 4, '#3a3a3a'); }
    else if (has('cow', 'mooshroom', 'pig', 'hoglin', 'sheep', 'goat')) { S.rect(5, 10, 6, 3, shade(m, -0.25)); S.set(6, 11, l2); S.set(9, 11, l2); S.rect(3, 11, 2, 2, h2); S.rect(11, 11, 2, 2, h2); }
    else if (has('chicken')) { S.rect(6, 10, 3, 2, '#e8a020'); S.rect(7, 12, 2, 2, '#c83a2a'); }
    else if (has('villager', 'trader', 'witch', 'illager')) { S.rect(6, 9, 3, 4, shade(m, -0.2)); S.rect(4, 7, 3, 1, l2); S.rect(9, 7, 3, 1, l2); if (has('illager', 'pillager', 'vindicator', 'evoker')) { S.rect(4, 6, 3, 1, '#2a2a2a'); S.rect(9, 6, 3, 1, '#2a2a2a'); S.rect(5, 9, 2, 1, '#2a2a2a'); } }
    else if (has('wolf', 'cat', 'ocelot', 'fox')) { S.rect(2, 2, 3, 3, m); S.rect(11, 2, 3, 3, m); S.rect(6, 11, 4, 2, '#f0e8e0'); S.rect(7, 12, 2, 2, '#3a2a2a'); if (has('wolf')) { S.rect(7, 9, 2, 2, '#2a2a2a'); } }
    else if (has('rabbit')) { S.rect(4, 1, 2, 4, m); S.rect(10, 1, 2, 4, m); S.rect(4, 2, 1, 2, '#e8a0b0'); S.rect(11, 2, 1, 2, '#e8a0b0'); S.rect(7, 11, 2, 2, '#e8a0a8'); }
    else if (has('bee')) { S.rect(2, 6, 1, 5, '#e8f4ff'); S.rect(13, 6, 1, 5, '#e8f4ff'); S.rect(3, 10, 10, 1, '#2a2a2a'); S.rect(3, 12, 10, 1, '#2a2a2a'); }
    else if (has('slime')) { S.rect(4, 6, 3, 3, shade(l, 0.2)); S.rect(9, 6, 3, 3, shade(l, 0.2)); S.rect(5, 7, 1, 2, '#1f4a1c'); S.rect(10, 7, 1, 2, '#1f4a1c'); S.rect(7, 11, 2, 1, '#2f6a26'); }
    else if (has('blaze', 'magma')) { S.rect(2, 2, 12, 3, '#f2c63a'); S.rect(4, 8, 3, 2, '#f7e46a'); S.rect(9, 8, 3, 2, '#f7e46a'); S.rect(6, 11, 4, 2, '#6e3210'); }
    else if (has('ghast', 'allay', 'vex')) { S.rect(5, 8, 2, 2, '#4a5a78'); S.rect(9, 8, 2, 2, '#4a5a78'); S.rect(7, 11, 2, 2, '#8a98b0'); }
    else { S.rect(6, 11, 4, 1, l2); }
    return S;
  }
  // ── 状态效果：药水漩涡星 ──
  function drawEffect(S, id, p, rnd, has, hi, lo) { return drawSparkle(S, id, rnd, p, hi, lo, true); }
  function drawSparkle(S, id, rnd, p, hi, lo, swirl) {
    const [dk, md, lt] = p;
    S.rect(6, 6, 4, 4, hi); S.rect(5, 7, 6, 2, md); S.rect(7, 5, 2, 6, md);
    S.set(3, 3, hi); S.set(4, 4, md); S.set(2, 2, md);
    S.set(12, 4, hi); S.set(11, 5, md); S.set(13, 3, md);
    S.set(4, 12, hi); S.set(5, 11, md); S.set(3, 13, lo);
    S.set(11, 11, hi); S.set(10, 12, md); S.set(12, 12, lo);
    if (swirl) { S.set(7, 2, md); S.set(8, 3, md); S.set(7, 13, md); S.set(8, 12, md); S.set(2, 8, md); S.set(13, 8, lo); }
    return S;
  }
  // ── 附魔书 ──
  function drawEnchant(S, p, hi, lo, has) {
    S.rect(3, 3, 10, 11, '#7a3fb8'); S.frame(3, 3, 10, 11, '#4c2378');
    S.rect(4, 4, 8, 9, '#9b63d8'); S.vline(6, 3, 11, '#e6d4ff');
    S.rect(8, 6, 3, 1, '#ffe680'); S.rect(9, 5, 1, 3, '#ffe680'); S.set(12, 5, '#ffffff'); S.set(8, 11, '#f0d0ff');
    return S;
  }
  // ── 属性 ──
  function drawAttribute(S, id, p, rnd, has, hi, lo) {
    const [dk, md, lt] = p;
    if (has('health', 'absorption', 'regeneration')) { S.rect(3, 4, 4, 4, hi); S.rect(9, 4, 4, 4, hi); S.rect(2, 6, 12, 3, md); S.rect(4, 9, 8, 2, md); S.rect(6, 11, 4, 2, md); S.rect(7, 13, 2, 1, md); S.set(4, 5, '#ffffff'); return S; }
    if (has('armor', 'toughness', 'knockback', 'resistance')) { S.rect(4, 2, 8, 3, md); S.rect(3, 3, 10, 8, md); S.rect(5, 11, 6, 2, md); S.rect(7, 13, 2, 1, md); S.rect(5, 5, 3, 3, hi); S.rect(4, 3, 8, 2, lt); return S; }
    if (has('attack', 'damage', 'crit')) { S.diag(4, 11, 8, md); S.diag(4, 12, 8, dk); S.rect(11, 3, 2, 2, hi); S.rect(12, 2, 2, 2, hi); S.rect(3, 9, 2, 5, '#8a6238'); S.rect(2, 12, 6, 2, '#8a6238'); return S; }
    if (has('speed', 'flying', 'movement', 'step', 'jump', 'sneak', 'swim')) { S.rect(5, 2, 4, 6, md); S.rect(9, 8, 5, 4, md); S.rect(4, 13, 9, 2, dk); S.rect(6, 3, 2, 4, hi); S.rect(10, 9, 3, 1, hi); return S; }
    if (has('luck')) { S.rect(10, 9, 2, 6, md); S.rect(6, 3, 4, 4, '#5ec85a'); S.rect(8, 5, 4, 4, '#5ec85a'); S.rect(10, 7, 4, 4, '#5ec85a'); S.rect(6, 7, 4, 4, '#3f9a3c'); return S; }
    if (has('scale', 'range', 'distance', 'gravity', 'safe_fall', 'fall_damage', 'burning', 'mining', 'interaction', 'oxygen', 'water', 'waypoint')) { S.rect(3, 3, 10, 10, md); S.frame(3, 3, 10, 10, dk); S.rect(5, 5, 6, 6, hi); S.rect(7, 7, 2, 2, dk); S.set(11, 11, hi); return S; }
    // 通用：六边形宝石 + 星
    S.rect(5, 3, 6, 2, md); S.rect(3, 5, 10, 6, md); S.rect(5, 11, 6, 2, md); S.rect(6, 5, 2, 4, hi); S.rect(8, 4, 2, 2, lt); S.rect(9, 9, 2, 2, dk);
    return S;
  }
  // ── 药水 ──
  function drawPotion(S, id, p, has) {
    let col = p[1], hi = p[2];
    if (has('healing', 'regeneration')) { col = '#e0508a'; hi = '#f79ac0'; }
    else if (has('strength')) { col = '#b83a2a'; hi = '#e87a5a'; }
    else if (has('swiftness')) { col = '#3aa0c8'; hi = '#7fd6f0'; }
    else if (has('poison')) { col = '#3f9a3a'; hi = '#7ed070'; }
    else if (has('fire_resistance')) { col = '#d0742a'; hi = '#f2a55a'; }
    else if (has('night_vision')) { col = '#2a3a8a'; hi = '#5a70d0'; }
    else if (has('water_breathing', 'water')) { col = '#2a5ab0'; hi = '#6a9ae8'; }
    else if (has('leaping')) { col = '#4aa83a'; hi = '#8fe070'; }
    else if (has('slow_falling', 'turtle_master')) { col = '#6a8a9a'; hi = '#a8c8d8'; }
    else if (has('invisibility')) { col = '#8a96a8'; hi = '#c8d2e0'; }
    else if (has('weakness')) { col = '#5a5a70'; hi = '#8a8aa8'; }
    else if (has('slowness')) { col = '#4a4a5a'; hi = '#7a7a90'; }
    else if (has('harming')) { col = '#4a2050'; hi = '#8a4a90'; }
    else if (has('luck')) { col = '#e8c83a'; hi = '#fff08a'; }
    // 玻璃瓶
    S.rect(6, 1, 4, 2, '#c8d0d8'); S.rect(6, 3, 4, 2, '#a8b0b8');
    S.rect(4, 5, 8, 9, '#cfe4f0'); S.rect(5, 6, 6, 7, col); S.rect(5, 6, 6, 2, hi);
    S.frame(4, 5, 8, 9, '#7a8a98'); S.rect(3, 7, 1, 5, '#cfe4f0'); S.rect(12, 7, 1, 5, '#cfe4f0');
    S.set(5, 7, '#ffffff'); S.set(6, 8, '#ffffff'); S.rect(5, 12, 6, 1, shade(col, -0.3));
    if (has('splash', 'lingering')) { S.rect(2, 9, 2, 1, '#a8b8c8'); S.rect(12, 9, 2, 1, '#a8b8c8'); S.set(2, 8, hi); S.set(13, 8, hi); }
    if (has('arrow')) { S.rect(6, 3, 4, 2, '#c8b070'); S.rect(7, 5, 2, 6, '#d8c080'); S.rect(5, 11, 6, 1, '#8a7a4a'); S.rect(6, 12, 4, 2, col); }
    return S;
  }
  function drawBiome(S, id, rnd, has, hi, lo) {
    let sky = '#8fd0f0', g1 = '#5ea843', g2 = '#3f7a2e', top = null;
    if (has('snow', 'frozen', 'ice', 'grove', 'peak', 'frost')) { g1 = '#e8f2fb'; g2 = '#b8cfe0'; top = '#ffffff'; }
    else if (has('desert', 'badlands', 'savanna', 'beach')) { g1 = '#e0c878'; g2 = '#c0a050'; }
    else if (has('jungle', 'bamboo', 'lush', 'mangrove', 'swamp', 'forest')) { g1 = '#3f9a3a'; g2 = '#256b28'; }
    else if (has('ocean', 'river', 'deep', 'warm_ocean', 'lukewarm')) { sky = '#7fc0ea'; g1 = '#2a7ab8'; g2 = '#1a4f80'; top = '#4a9ad8'; }
    else if (has('nether', 'crimson', 'warped', 'soul')) { sky = '#5a1414'; g1 = '#8a2a24'; g2 = '#4a1210'; top = '#b04a30'; }
    else if (has('end')) { sky = '#14101e'; g1 = '#c8b888'; g2 = '#8a7a5a'; }
    else if (has('mushroom')) { sky = '#3a4a5a'; g1 = '#6a5a9a'; g2 = '#4a3f70'; top = '#c85a5a'; }
    else if (has('mountain', 'peak', 'jagged', 'stony', 'caves', 'dripstone')) { g1 = '#8a8f96'; g2 = '#5f646b'; top = '#e8ecf0'; }
    S.rect(0, 0, 16, 8, sky); S.set(3, 2, '#ffffff'); S.set(4, 2, '#ffffff'); S.set(10, 3, '#ffffff'); S.set(11, 3, '#ffffff');
    S.rect(0, 8, 16, 3, g1); S.rect(0, 11, 16, 5, g2); S.noise(rnd, [g1, hi], 0.2, 0, 8, 16, 3);
    if (top) S.rect(0, 8, 16, 1, top);
    if (has('forest', 'plains', 'meadow', 'taiga', 'jungle', 'dark_forest')) { S.rect(4, 4, 2, 5, '#5a3a20'); S.rect(2, 3, 6, 3, '#2f6a2a'); S.rect(3, 2, 4, 2, '#3f8a36'); }
    S.set(12, 6, '#f2d24a'); return S;
  }
  function drawStructure(S, id, p, rnd, has, hi, lo, lt, md) {
    const [dk, md2, lt2] = p, h = shade(lt2, 0.3), l = shade(dk, -0.2);
    S.rect(2, 2, 2, 12, md2); S.rect(12, 2, 2, 12, md2); S.rect(1, 1, 14, 2, dk); S.frame(1, 1, 14, 14, dk);
    S.rect(4, 4, 8, 9, l);
    if (has('village', 'mansion', 'outpost', 'camp')) { S.rect(6, 7, 4, 6, '#8a6238'); S.rect(7, 10, 2, 3, '#4a3018'); S.rect(5, 5, 6, 2, '#a83a2a'); }
    else if (has('bastion', 'fortress', 'nether')) { S.rect(5, 6, 6, 7, '#3a2a3a'); S.rect(6, 8, 4, 5, '#c85a2a'); S.set(7, 10, '#f2c63a'); S.set(8, 11, '#f2c63a'); }
    else if (has('end_city', 'end')) { S.rect(5, 4, 6, 9, '#d8ccb0'); S.rect(6, 6, 4, 4, '#6a3a9a'); S.rect(3, 3, 10, 1, '#b8a888'); }
    else if (has('ruined_portal', 'portal')) { S.rect(5, 5, 6, 8, '#7a35a8'); S.rect(6, 6, 4, 6, '#b06ae0'); S.set(7, 7, '#e6c8ff'); }
    else if (has('shipwreck', 'ocean', 'monument')) { S.rect(4, 8, 8, 5, '#8a6238'); S.rect(7, 4, 1, 7, '#6a4a28'); S.rect(8, 5, 3, 3, '#e0d8c8'); S.rect(2, 12, 12, 2, '#2a7ab8'); }
    else if (has('mineshaft')) { S.rect(5, 5, 6, 8, '#5a4228'); S.rect(6, 7, 4, 6, '#2a1c10'); S.rect(4, 4, 8, 1, '#8a6a3a'); S.vline(5, 5, 8, '#8a6a3a'); S.vline(10, 5, 8, '#8a6a3a'); }
    else if (has('trial', 'ancient_city', 'stronghold', 'dungeon', 'temple', 'archaeology', 'trail')) { S.rect(5, 6, 6, 7, '#4a4a5a'); S.rect(6, 6, 4, 7, '#2a2a38'); S.rect(4, 4, 8, 2, '#8a8a9a'); S.set(7, 8, '#e6a030'); S.set(8, 8, '#e6a030'); }
    else { S.rect(5, 6, 6, 7, dk); S.rect(6, 5, 4, 1, h); S.set(7, 8, h); S.set(8, 8, h); }
    return S;
  }
  function drawSound(S, id, rnd, p, hi) {
    const [dk, md, lt] = p;
    S.rect(3, 6, 3, 4, lt); S.rect(5, 5, 2, 6, md); S.rect(7, 4, 2, 8, md);
    S.rect(10, 5, 1, 6, hi); S.rect(12, 4, 1, 8, hi); S.rect(14, 3, 1, 10, hi);
    return S;
  }
  // ── 物品 ──
  function drawItem(S, id, p, rnd, has, hi, lo, lt, md, dk) {
    // 刷怪蛋
    if (has('spawn_egg')) {
      S.rect(5, 2, 6, 1, md); S.rect(4, 3, 8, 1, md); S.rect(3, 4, 10, 2, lt); S.rect(2, 6, 12, 7, md); S.rect(3, 13, 10, 1, dk); S.rect(4, 14, 8, 1, dk);
      S.rect(5, 4, 2, 2, hi); S.set(4, 3, hi);
      const ent = id.replace(/_spawn_egg$/, '');
      const ep = { creeper: '#2f7a2f', zombie: '#4a8a4a', skeleton: '#c8c8c8', pig: '#e09a9a', cow: '#8a6238', sheep: '#e8e0d0', chicken: '#f2e4a0', enderman: '#2a2238', spider: '#2a2420', blaze: '#e68a2e', ghast: '#eef4fb', slime: '#5ec84a', villager: '#8a6238', wolf: '#c0c0c0', cat: '#e0a050', fox: '#e07a30', bee: '#f2c83a', axolotl: '#f79ac0', frog: '#6ec84a', allay: '#7fd0ff', vex: '#5ac0e0', dolphin: '#5a9ad0', squall: '#4a9a8a' }[ent];
      if (ep) { S.rect(6, 7, 2, 2, ep); S.rect(10, 5, 2, 2, ep); S.rect(9, 11, 2, 2, ep); S.rect(5, 10, 1, 1, ep); }
      else { S.rect(6, 7, 2, 2, dk); S.rect(10, 9, 2, 2, dk); S.rect(7, 11, 1, 1, dk); }
      return S;
    }
    // 工具 / 武器
    if (has('_sword')) { S.diag(4, 10, 8, lt); S.diag(5, 11, 7, md); S.line(6, 9, 12, 3, hi); S.rect(11, 3, 3, 3, hi); S.rect(6, 9, 2, 2, md); S.rect(3, 11, 5, 2, '#6a4a28'); S.rect(2, 13, 3, 3, '#8a6238'); S.rect(2, 9, 5, 1, dk); S.rect(4, 12, 2, 1, '#4a3018'); return S; }
    if (has('_pickaxe', '_mace', '_hammer')) { S.rect(3, 2, 11, 3, lt); S.rect(3, 5, 2, 2, md); S.rect(12, 5, 2, 2, md); S.rect(4, 2, 9, 1, hi); S.diag(7, 6, 4, md); S.diag(8, 6, 4, dk); S.rect(10, 11, 3, 2, '#8a6238'); S.set(13, 12, '#4a3018'); return S; }
    if (has('_axe')) { S.rect(3, 3, 6, 6, md); S.rect(3, 3, 5, 2, hi); S.rect(5, 4, 4, 4, lt); S.rect(6, 8, 2, 2, dk); S.diag(7, 9, 5, md); S.diag(8, 9, 5, dk); S.rect(11, 12, 3, 3, '#8a6238'); return S; }
    if (has('_shovel')) { S.rect(10, 2, 4, 5, md); S.rect(10, 2, 3, 2, hi); S.rect(13, 3, 1, 2, hi); S.rect(12, 7, 3, 1, dk); S.diag(4, 10, 6, md); S.diag(5, 10, 6, dk); S.rect(2, 12, 3, 3, '#4a3018'); return S; }
    if (has('_hoe')) { S.rect(9, 2, 5, 2, md); S.rect(9, 2, 4, 1, hi); S.rect(9, 4, 2, 3, lt); S.diag(6, 6, 6, md); S.diag(7, 6, 6, dk); S.rect(11, 11, 3, 3, '#4a3018'); return S; }
    if (has('_spear')) { S.diag(3, 12, 8, md); S.rect(11, 2, 2, 2, hi); S.rect(12, 3, 2, 3, lt); S.set(11, 5, md); S.rect(2, 11, 3, 3, '#6a4a28'); return S; }
    if (has('bow') || has('crossbow')) { S.line(4, 12, 8, 3, '#8a6238'); S.line(4, 12, 11, 11, '#8a6238'); S.line(8, 3, 11, 11, '#e8e0d0'); S.diag(5, 10, 5, lt); S.rect(9, 9, 2, 2, dk); if (has('crossbow')) { S.rect(6, 6, 4, 2, md); S.rect(9, 8, 2, 5, md); } return S; }
    if (has('trident')) { S.vline(8, 2, 12, md); S.vline(8, 2, 11, lt); S.rect(5, 2, 2, 4, hi); S.rect(10, 2, 2, 4, hi); S.rect(6, 5, 5, 2, md); S.rect(7, 13, 3, 2, '#8a6238'); S.set(9, 3, md); return S; }
    if (has('shield')) { S.rect(4, 2, 8, 9, md); S.rect(5, 11, 6, 2, md); S.rect(7, 13, 2, 1, md); S.frame(4, 2, 8, 10, dk); S.rect(5, 3, 6, 2, lt); S.rect(7, 5, 2, 6, hi); S.rect(5, 6, 6, 2, hi); return S; }
    // 护甲
    if (has('helmet', 'head', 'mask', 'hood')) { S.rect(4, 3, 8, 4, md); S.rect(3, 6, 10, 5, md); S.rect(5, 10, 2, 3, md); S.rect(9, 10, 2, 3, md); S.rect(5, 7, 6, 3, dk); S.rect(4, 3, 8, 2, hi); S.rect(5, 4, 2, 1, lt); return S; }
    if (has('chestplate', 'tunic', 'robe')) { S.rect(3, 3, 4, 3, md); S.rect(9, 3, 4, 3, md); S.rect(5, 3, 6, 9, md); S.rect(3, 5, 3, 4, md); S.rect(10, 5, 3, 4, md); S.rect(6, 4, 4, 2, hi); S.rect(7, 7, 2, 4, dk); S.rect(4, 4, 2, 1, lt); S.rect(10, 4, 2, 1, lt); return S; }
    if (has('leggings', 'pants')) { S.rect(4, 2, 8, 3, md); S.rect(4, 4, 3, 10, md); S.rect(9, 4, 3, 10, md); S.rect(4, 2, 8, 1, hi); S.rect(7, 3, 2, 2, dk); S.rect(5, 11, 1, 2, lt); return S; }
    if (has('boots')) { S.rect(3, 3, 4, 8, md); S.rect(9, 3, 4, 8, md); S.rect(2, 10, 6, 3, md); S.rect(8, 10, 6, 3, md); S.rect(3, 3, 3, 1, hi); S.rect(9, 3, 3, 1, hi); S.rect(2, 12, 6, 1, dk); S.rect(8, 12, 6, 1, dk); return S; }
    if (has('elytra', 'wings')) { S.rect(2, 3, 4, 10, md); S.rect(10, 3, 4, 10, md); S.rect(5, 5, 6, 6, dk); S.rect(4, 4, 2, 4, hi); S.rect(10, 4, 2, 4, hi); S.rect(3, 11, 2, 2, lo); S.rect(11, 11, 2, 2, lo); return S; }
    if (has('horse_armor', 'wolf_armor', 'harness')) { S.rect(3, 3, 10, 9, md); S.rect(4, 4, 8, 3, lt); S.rect(5, 7, 6, 4, dk); S.rect(2, 5, 2, 5, dk); S.rect(12, 5, 2, 5, dk); S.rect(6, 2, 4, 1, md); return S; }
    // 船 / 矿车 / 运输
    if (has('boat', 'raft')) { S.rect(1, 8, 14, 4, md); S.rect(2, 9, 12, 2, dk); S.rect(3, 7, 10, 1, lt); S.rect(2, 12, 12, 1, lo); S.rect(7, 4, 2, 5, '#8a6238'); if (has('chest')) { S.rect(5, 6, 4, 3, '#c88a2a'); S.rect(6, 7, 2, 1, '#6a4a18'); } return S; }
    if (has('minecart')) { S.rect(2, 7, 12, 5, md); S.rect(3, 8, 10, 2, lt); S.frame(2, 7, 12, 5, dk); S.rect(3, 12, 3, 3, dk); S.rect(10, 12, 3, 3, dk); S.rect(5, 9, 6, 2, '#8a6238'); return S; }
    // 告示牌 / 门 / 栅栏 / 台阶等
    if (has('sign')) { S.rect(2, 2, 12, 8, md); S.frame(2, 2, 12, 8, dk); S.rect(3, 4, 9, 1, hi); S.rect(3, 6, 7, 1, hi); S.rect(7, 10, 2, 5, '#6a4a28'); S.rect(6, 14, 4, 1, dk); return S; }
    if (has('door')) { S.rect(4, 1, 8, 14, md); S.frame(4, 1, 8, 14, dk); S.rect(5, 2, 6, 2, lt); S.rect(5, 6, 6, 3, dk); S.rect(10, 8, 1, 2, hi); return S; }
    if (has('trapdoor')) { S.rect(2, 5, 12, 7, md); S.frame(2, 5, 12, 7, dk); S.rect(4, 7, 3, 3, dk); S.rect(9, 7, 3, 3, dk); S.rect(2, 5, 12, 1, hi); return S; }
    if (has('fence_gate')) { S.rect(2, 4, 2, 10, md); S.rect(12, 4, 2, 10, md); S.rect(4, 6, 8, 2, md); S.rect(4, 10, 8, 2, md); S.rect(7, 6, 2, 6, dk); S.rect(2, 4, 2, 2, hi); return S; }
    if (has('fence')) { S.rect(3, 4, 2, 10, md); S.rect(11, 4, 2, 10, md); S.rect(2, 6, 12, 2, md); S.rect(2, 10, 12, 2, md); S.rect(3, 4, 2, 1, hi); S.rect(11, 4, 2, 1, hi); return S; }
    if (has('slab', 'step')) { S.rect(2, 8, 12, 6, md); S.rect(2, 8, 12, 2, lt); S.rect(2, 13, 12, 1, dk); S.frame(2, 8, 12, 6, dk); return S; }
    if (has('stairs')) { S.rect(2, 8, 6, 6, md); S.rect(7, 5, 4, 9, md); S.rect(11, 2, 3, 12, md); S.rect(2, 8, 6, 1, lt); S.rect(7, 5, 4, 1, lt); S.rect(11, 2, 3, 1, hi); S.rect(2, 13, 12, 1, dk); return S; }
    if (has('wall')) { S.rect(4, 3, 8, 11, md); S.rect(2, 6, 2, 8, md); S.rect(12, 6, 2, 8, md); S.rect(4, 3, 8, 2, lt); S.rect(4, 3, 2, 3, hi); return S; }
    if (has('pane', 'bars', 'chain')) { S.rect(7, 1, 2, 14, md); S.rect(7, 1, 1, 14, hi); S.rect(2, 4, 12, 1, lt); S.rect(2, 10, 12, 1, lt); S.rect(2, 4, 1, 1, hi); S.rect(13, 10, 1, 1, dk); return S; }
    if (has('torch', 'lantern', 'candle', 'lamp', 'light', 'glowstone', 'sea_lantern', 'shroomlight', 'froglight', 'ochre_froglight', 'verdant_froglight', 'pearlescent_froglight')) {
      if (has('lantern')) { S.rect(5, 2, 6, 2, dk); S.rect(4, 4, 8, 10, md); S.rect(5, 6, 6, 6, '#ffe680'); S.rect(6, 7, 4, 3, '#fff6c0'); S.frame(4, 4, 8, 10, dk); return S; }
      if (has('candle')) { S.rect(6, 6, 4, 8, md); S.rect(6, 6, 4, 2, lt); S.rect(7, 3, 2, 3, '#ffd24a'); S.rect(7, 5, 2, 1, '#fff2b0'); S.set(7, 2, '#ff9a2a'); return S; }
      S.rect(7, 4, 2, 10, md); S.rect(7, 4, 1, 10, lt); S.rect(6, 2, 4, 3, '#ffb02a'); S.rect(7, 3, 2, 2, '#fff2a0'); return S;
    }
    if (has('sapling') || has('flower') || has('tulip') || has('orchid') || has('poppy') || has('dandelion') || has('cornflower') || has('lily') || has('allium') || has('rose') || has('peony') || has('lilac') || has('daisy') || has('bluet') || has('torchflower') || has('pitcher') || has('cactus', 'bush', 'fern', 'grass')) {
      S.vline(8, 8, 7, '#3f7a2e'); S.set(6, 11, '#3f7a2e'); S.set(10, 10, '#3f7a2e'); S.set(5, 9, '#3f7a2e'); S.set(11, 8, '#3f7a2e');
      if (has('grass', 'fern')) { for (let i = 0; i < 5; i++) S.line(7, 14, 2 + i * 3, 4 + Math.abs(2 - i), '#56a03c'); }
      else if (has('sapling')) { S.rect(4, 3, 8, 6, md); S.rect(3, 5, 10, 3, md); S.rect(5, 3, 4, 2, hi); S.noise(rnd, [hi, dk], 0.25, 3, 2, 10, 6); }
      else { S.rect(5, 3, 6, 5, has('dandelion', 'sunflower', 'torchflower') ? '#f2d24a' : has('cornflower', 'blue') ? '#5a8ae8' : has('allium', 'lilac', 'peony') ? '#c06ae0' : has('tulip', 'poppy', 'rose') ? '#e04a4a' : '#f0e0e8'); S.rect(7, 5, 2, 2, has('dandelion') ? '#c8901a' : '#f2d24a'); S.rect(6, 3, 2, 1, hi); }
      return S;
    }
    if (has('leaves')) { return drawFlatBlock(S, id, p, rnd, () => false); }
    if (has('log') || has('wood') || has('hyphae') || has('stem')) { S.rect(4, 2, 8, 12, md); S.frame(4, 2, 8, 12, dk); S.rect(5, 3, 6, 3, lt); S.rect(6, 4, 4, 1, dk); S.vline(6, 6, 7, dk); S.vline(9, 6, 7, dk); S.vline(7, 7, 6, lo); S.rect(4, 13, 8, 1, dk); S.set(5, 13, lt); S.set(10, 13, lt); return S; }
    if (has('planks') || has('mosaic')) { S.rect(2, 3, 12, 11, md); S.frame(2, 3, 12, 11, dk); for (let y = 6; y < 14; y += 3) S.hline(2, y, 12, dk); S.hline(6, 3, 1, dk); S.hline(10, 6, 1, dk); S.hline(5, 9, 1, dk); S.hline(9, 12, 1, dk); S.rect(3, 4, 3, 1, lt); S.rect(7, 7, 2, 1, lt); return S; }
    if (has('wool', 'carpet') || has('concrete') || has('terracotta') || has('glass') || has('shulker_box')) {
      if (has('shulker_box')) { S.rect(3, 4, 10, 10, md); S.frame(3, 4, 10, 10, dk); S.rect(2, 3, 12, 3, lt); S.rect(6, 6, 4, 3, dk); S.rect(7, 7, 2, 2, hi); return S; }
      if (has('glass')) { S.rect(2, 2, 12, 12, shade(lt, 0.2)); S.frame(2, 2, 12, 12, hi); S.diag(4, 5, 4, hi); S.set(10, 4, hi); S.set(5, 9, hi); return S; }
      S.rect(2, 2, 12, 12, md); S.frame(2, 2, 12, 12, dk); S.noise(rnd, [hi, lo], 0.12, 3, 3, 10, 10); S.rect(2, 2, 12, 2, lt); return S;
    }
    if (has('_ore')) { const stone = ['#6f7378', '#8e9399', '#55595e']; S.rect(2, 2, 12, 12, stone[1]); S.frame(2, 2, 12, 12, stone[2]); S.rect(3, 3, 4, 2, stone[0]); S.rect(5, 5, 3, 3, md); S.rect(6, 6, 2, 1, hi); S.rect(9, 8, 3, 3, md); S.set(10, 9, hi); S.rect(4, 10, 2, 2, md); return S; }
    if (has('_ingot')) { S.rect(3, 6, 10, 5, md); S.rect(2, 5, 9, 2, lt); S.rect(5, 4, 9, 2, md); S.rect(4, 5, 5, 1, hi); S.rect(3, 10, 10, 1, dk); S.set(11, 5, hi); return S; }
    if (has('_nugget')) { S.rect(6, 6, 5, 4, md); S.rect(5, 7, 7, 2, md); S.rect(7, 5, 3, 2, lt); S.rect(7, 6, 2, 1, hi); S.set(10, 9, dk); return S; }
    if (has('_dust', 'powder', 'redstone', 'sugar', 'gunpowder') && !has('concrete')) { S.rect(5, 9, 6, 3, md); S.rect(4, 10, 8, 3, md); S.rect(6, 8, 4, 2, lt); S.rect(7, 7, 2, 1, hi); S.noise(rnd, [hi, dk], 0.4, 4, 7, 8, 6); S.set(3, 11, md); S.set(12, 11, md); S.set(9, 12, md); return S; }
    if (has('diamond', 'emerald', 'lapis', 'quartz', 'amethyst_shard', 'prismarine', 'echo_shard', 'heart_of_the_sea', 'nether_star', 'glowstone', 'shulker_shell', 'nautilus_shell', 'turtle_scute', 'phantom_membrane', 'pearl', 'ball', 'brick', 'scrap', 'sherd', 'template', 'pattern', 'gem', 'crystal', 'shard', 'eye', 'charge', 'breath', 'slimeball', 'honeycomb', 'scute', 'shell', 'star')) {
      if (has('pearl', 'ball', 'slimeball', 'eye', 'charge', 'breath')) { S.rect(5, 4, 6, 8, md); S.rect(4, 6, 8, 4, md); S.rect(10, 7, 4, 3, md); S.rect(6, 5, 3, 2, hi); S.set(5, 7, hi); S.rect(4, 10, 6, 1, dk); S.set(12, 9, dk); return S; }
      if (has('template', 'pattern')) { S.rect(3, 3, 10, 11, lt); S.frame(3, 3, 10, 11, dk); S.rect(5, 5, 6, 7, md); S.rect(6, 6, 4, 2, hi); S.rect(7, 9, 2, 2, dk); S.set(4, 4, hi); return S; }
      if (has('sherd')) { S.rect(4, 3, 8, 10, md); S.set(3, 5, md); S.set(4, 12, md); S.rect(6, 5, 4, 2, hi); S.rect(6, 8, 1, 3, dk); S.rect(8, 8, 2, 2, dk); S.set(10, 4, lt); return S; }
      if (has('brick', 'scrap', 'shell', 'shulker')) { S.rect(4, 4, 8, 8, md); S.frame(4, 4, 8, 8, dk); S.rect(5, 5, 3, 2, hi); S.rect(9, 8, 2, 3, lo); return S; }
      // 菱形宝石
      S.rect(6, 2, 4, 2, md); S.rect(4, 4, 8, 2, md); S.rect(3, 6, 10, 4, md); S.rect(5, 10, 6, 2, md); S.rect(7, 12, 2, 2, md);
      S.rect(6, 3, 2, 2, hi); S.rect(5, 5, 2, 2, hi); S.set(4, 6, hi); S.rect(8, 7, 3, 2, lt); S.rect(6, 10, 4, 1, dk); S.set(11, 8, dk);
      return S;
    }
    if (has('potion', 'bottle', 'bucket', 'milk')) {
      if (has('bucket')) { S.rect(3, 5, 10, 9, md); S.rect(4, 6, 8, 7, dk); S.rect(4, 7, 8, 5, has('lava') ? '#e8721e' : has('milk', 'powder_snow') ? '#eef2f4' : has('fish', 'cod', 'salmon', 'pufferfish', 'tropical_fish', 'axolotl', 'tadpole') ? '#c86a3a' : '#3a8ad8'); S.rect(3, 5, 10, 1, hi); S.rect(5, 7, 2, 1, '#ffffff'); S.rect(12, 4, 2, 2, md); return S; }
      return drawPotion(S, id, p, has);
    }
    if (has('apple', 'bread', 'stew', 'soup', 'cooked', 'beef', 'porkchop', 'chicken', 'mutton', 'fish', 'cod', 'salmon', 'pufferfish', 'tropical', 'potato', 'carrot', 'beetroot', 'pie', 'cookie', 'melon', 'rabbit', 'flesh', 'kelp', 'berries', 'chorus', 'cake', 'egg', 'honey', 'candy', 'banana', 'coconut')) {
      if (has('apple')) { const g = has('golden', 'enchanted') ? C.gold : has('diamond') ? C.diamond : C.red; S.rect(4, 5, 8, 7, g[1]); S.rect(5, 4, 6, 1, g[1]); S.rect(5, 12, 6, 2, g[1]); S.rect(7, 13, 2, 1, g[1]); S.rect(5, 5, 3, 2, g[2]); S.rect(6, 4, 1, 2, '#4a3018'); S.rect(8, 2, 3, 2, '#56a03c'); S.rect(8, 9, 1, 3, g[0]); return S; }
      if (has('bread', 'cookie', 'pie', 'cake', 'cooked', 'beef', 'porkchop', 'chicken', 'mutton')) { S.rect(3, 6, 10, 6, has('bread') ? '#c8903a' : '#b06a3a'); S.rect(4, 5, 8, 2, has('bread') ? '#e0b060' : '#d08a5a'); S.rect(3, 11, 10, 1, '#7a4a22'); S.noise(rnd, ['#e0b060', '#8a5a28'], 0.2, 4, 6, 8, 4); if (has('cookie')) { S.rect(6, 8, 1, 1, '#4a2a18'); S.rect(10, 7, 1, 1, '#4a2a18'); S.rect(8, 10, 1, 1, '#4a2a18'); } return S; }
      if (has('fish', 'cod', 'salmon', 'puffer')) { S.rect(4, 6, 8, 5, has('puffer') ? '#e0c85a' : has('salmon') ? '#e07a5a' : '#8ab0c8'); S.rect(2, 7, 2, 3, md); S.rect(6, 5, 4, 1, md); S.rect(6, 11, 4, 1, md); S.rect(10, 7, 1, 2, '#1a1a1a'); S.rect(8, 8, 2, 1, '#ffffff'); return S; }
      if (has('egg')) { S.rect(6, 2, 4, 2, md); S.rect(5, 4, 6, 2, lt); S.rect(4, 6, 8, 7, md); S.rect(5, 13, 6, 1, dk); S.set(6, 5, hi); S.set(7, 4, hi); S.set(10, 9, dk); return S; }
      S.rect(6, 3, 4, 2, md); S.rect(5, 5, 6, 2, lt); S.rect(4, 7, 8, 6, md); S.rect(6, 13, 4, 1, dk); S.rect(6, 8, 2, 3, hi); S.set(10, 7, '#56a03c'); return S;
    }
    if (has('book')) { const g = has('enchanted') ? '#9b63d8' : has('red') ? '#b83a2a' : '#7a5a3a'; S.rect(3, 2, 10, 12, g); S.frame(3, 2, 10, 12, shade(g, -0.4)); S.rect(4, 3, 2, 10, '#e8dcc8'); S.rect(6, 5, 5, 1, '#f2e6c8'); S.rect(6, 8, 4, 1, '#f2e6c8'); S.rect(3, 2, 10, 2, shade(g, 0.25)); return S; }
    if (has('map', 'paper', 'letter', 'scroll')) { S.rect(3, 4, 10, 9, lt); S.frame(3, 4, 10, 9, dk); S.rect(4, 5, 8, 7, has('map') ? '#d8c890' : '#f2ead8'); S.hline(5, 8, 5, '#8a7a5a'); S.hline(5, 10, 4, '#8a7a5a'); if (has('map')) { S.rect(8, 6, 2, 2, '#c84a3a'); S.set(10, 9, '#3a7a3a'); S.set(9, 10, '#3a7a3a'); } return S; }
    if (has('arrow')) { S.diag(4, 11, 8, md); S.diag(3, 10, 8, dk); S.rect(11, 2, 2, 2, hi); S.rect(12, 3, 2, 2, hi); S.rect(5, 12, 2, 2, md); S.rect(3, 11, 2, 2, '#e8e0d0'); S.rect(2, 12, 2, 1, '#e8e0d0'); if (has('tipped', 'spectral')) S.rect(11, 3, 2, 2, '#8a4ae0'); return S; }
    if (has('dye')) { S.rect(5, 8, 6, 5, md); S.rect(4, 9, 8, 3, md); S.rect(6, 6, 4, 2, lt); S.rect(7, 5, 2, 1, hi); S.set(4, 10, hi); S.set(11, 11, dk); return S; }
    if (has('bed')) { S.rect(1, 6, 14, 6, md); S.rect(2, 4, 4, 5, '#f2f2f2'); S.rect(3, 5, 3, 2, '#c8c8d8'); S.rect(1, 10, 14, 2, dk); S.rect(13, 3, 2, 9, '#8a6238'); S.rect(1, 3, 2, 9, '#8a6238'); return S; }
    if (has('banner')) { S.rect(7, 1, 2, 14, '#8a6238'); S.rect(3, 2, 10, 9, md); S.rect(3, 2, 10, 2, lt); S.rect(5, 5, 6, 2, hi); S.set(3, 11, md); S.set(12, 11, md); return S; }
    if (has('skull', 'head')) { S.rect(4, 2, 8, 3, lt); S.rect(3, 5, 10, 8, md); S.rect(5, 6, 2, 3, '#1a1a1a'); S.rect(9, 6, 2, 3, '#1a1a1a'); S.rect(7, 9, 2, 2, '#1a1a1a'); S.rect(5, 13, 6, 1, dk); S.rect(4, 3, 3, 1, hi); return S; }
    if (has('disc')) { S.rect(6, 2, 4, 2, md); S.rect(4, 4, 8, 2, dk); S.rect(2, 6, 12, 4, md); S.rect(4, 10, 8, 2, dk); S.rect(6, 12, 4, 2, md); S.rect(6, 6, 4, 4, lt); S.rect(7, 7, 2, 2, '#1a1a1a'); S.rect(5, 4, 2, 1, hi); return S; }
    if (has('rail')) { S.rect(7, 1, 1, 14, '#9aa1ab'); S.rect(8, 1, 1, 14, '#6f757c'); S.rect(3, 3, 10, 2, '#a86a3a'); S.rect(3, 8, 10, 2, '#a86a3a'); S.rect(3, 12, 10, 2, '#a86a3a'); if (has('powered', 'detector', 'activator')) S.rect(5, 6, 6, 2, '#d84a3a'); return S; }
    if (has('comparator', 'repeater')) { S.rect(2, 8, 12, 5, md); S.frame(2, 8, 12, 5, dk); S.rect(4, 6, 2, 2, '#e04a3a'); S.rect(10, 6, 2, 2, '#e04a3a'); S.rect(7, 5, 2, 3, dk); S.rect(3, 9, 9, 1, hi); S.rect(3, 11, 5, 1, dk); return S; }
    if (has('lever', 'button', 'pressure_plate', 'tripwire')) { S.rect(3, 9, 10, 4, md); S.frame(3, 9, 10, 4, dk); S.rect(3, 9, 10, 1, lt); S.rect(7, 3, 2, 7, '#8a6238'); S.rect(6, 2, 4, 2, hi); return S; }
    if (has('compass', 'clock', 'spyglass', 'recovery')) { S.rect(4, 4, 8, 8, md); S.rect(5, 5, 6, 6, lt); S.frame(4, 4, 8, 8, dk); S.rect(6, 2, 4, 2, dk); if (has('clock')) { S.rect(7, 6, 2, 3, dk); S.rect(8, 8, 3, 1, dk); } else { S.rect(8, 5, 1, 4, '#e04a3a'); S.rect(8, 8, 3, 1, '#e04a3a'); } return S; }
    if (has('shears', 'flint_and_steel', 'brush', 'lead', 'name_tag')) { S.diag(4, 11, 6, lt); S.diag(5, 12, 6, md); S.diag(10, 5, 6, lt); S.diag(11, 5, 6, md); S.rect(5, 6, 3, 3, dk); S.rect(8, 6, 3, 3, dk); S.rect(7, 7, 2, 2, '#c8c8c8'); return S; }
    if (has('rod', 'stick', 'bone', 'blaze_rod', 'breeze_rod')) { S.diag(3, 12, 10, md); S.diag(4, 12, 10, dk); S.diag(3, 11, 10, hi); if (has('bone')) { S.rect(2, 12, 3, 2, lt); S.rect(11, 2, 3, 2, lt); } if (has('blaze')) { S.rect(11, 2, 3, 3, '#ffd24a'); } return S; }
    if (has('feather', 'string', 'web', 'leather', 'hide', 'membrane', 'wing', 'fin', 'scale', 'horn', 'claw', 'tooth', 'tongue', 'tentacle', 'antenna', 'plating', 'carapace', 'snout', 'gill', 'sac')) { S.rect(9, 2, 3, 7, md); S.rect(8, 5, 5, 4, md); S.rect(7, 8, 5, 4, lt); S.vline(7, 8, 8, dk); S.set(10, 3, hi); S.set(11, 6, hi); S.set(9, 10, hi); return S; }
    if (has('firework', 'rocket')) { S.rect(7, 2, 2, 10, md); S.rect(6, 4, 4, 6, lt); S.rect(6, 4, 1, 6, hi); S.rect(5, 13, 2, 2, '#e8b030'); S.rect(9, 13, 2, 2, '#e8b030'); S.set(7, 1, md); S.set(8, 1, md); S.rect(7, 6, 2, 2, '#e04a3a'); return S; }
    if (has('saddle')) { S.rect(3, 5, 10, 6, md); S.rect(4, 4, 3, 2, lt); S.rect(9, 4, 3, 2, lt); S.rect(5, 10, 2, 3, md); S.rect(10, 10, 2, 3, md); S.rect(3, 8, 10, 1, dk); S.rect(7, 5, 2, 2, hi); return S; }
    if (has('goat_horn', 'horn')) { S.rect(3, 8, 3, 3, md); S.rect(5, 6, 3, 4, md); S.rect(7, 4, 3, 4, md); S.rect(9, 3, 3, 4, md); S.rect(11, 5, 2, 3, lt); S.rect(4, 6, 2, 2, hi); S.rect(12, 3, 2, 2, hi); return S; }
    if (has('bundle')) { S.rect(4, 5, 8, 9, md); S.rect(3, 7, 10, 5, md); S.rect(6, 2, 4, 3, dk); S.rect(5, 4, 6, 2, lt); S.rect(6, 8, 4, 4, dk); S.rect(7, 9, 2, 2, hi); S.set(4, 6, hi); return S; }
    // 通用物品：带高光的圆角小方块或袋状
    const shape = hash(id) % 4;
    if (shape === 0) { S.rect(4, 3, 8, 2, md); S.rect(3, 5, 10, 8, md); S.rect(4, 13, 8, 1, md); S.rect(4, 4, 3, 2, hi); S.rect(5, 5, 2, 2, hi); S.rect(10, 10, 2, 2, dk); S.rect(5, 11, 5, 1, dk); }
    else if (shape === 1) { S.rect(6, 2, 4, 2, md); S.rect(4, 4, 8, 2, md); S.rect(3, 6, 10, 4, md); S.rect(4, 10, 8, 3, md); S.rect(6, 13, 4, 1, dk); S.rect(6, 4, 2, 2, hi); S.set(4, 6, hi); S.rect(8, 7, 4, 2, lt); }
    else if (shape === 2) { S.rect(3, 3, 10, 10, md); S.frame(3, 3, 10, 10, dk); S.rect(4, 4, 8, 2, lt); S.rect(5, 9, 6, 1, dk); S.rect(5, 11, 4, 1, dk); S.rect(4, 4, 2, 2, hi); }
    else { S.rect(5, 2, 6, 3, md); S.rect(3, 5, 10, 7, md); S.rect(4, 12, 8, 2, md); S.rect(6, 3, 2, 1, hi); S.rect(4, 6, 2, 2, hi); S.rect(8, 7, 3, 3, dk); S.rect(5, 10, 3, 1, dk); }
    return S;
  }
  function toCanvas(S) {
    const cv = document.createElement('canvas'); cv.width = 16; cv.height = 16; const g = cv.getContext('2d');
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const c = S.px[y * 16 + x]; if (c) { g.fillStyle = c; g.fillRect(x, y, 1, 1); } }
    return cv;
  }
  // 8×8 低分辨率衍生贴图（共享调色板 + 每图 64 字节索引），未命中时回退到上面的程序化绘制
  let lowPalette = null;
  function tileLowUrl(kind, raw) {
    const T = MC.itemTiles;
    if (!T || !T.map || !T.palette) return '';
    const b64 = T.map[kind + ':' + MC.normId(raw)];
    if (!b64) return '';
    if (!lowPalette) lowPalette = atob(T.palette);
    const idx = atob(b64);
    const cv = document.createElement('canvas'); cv.width = cv.height = 8;
    const g = cv.getContext('2d'), im = g.createImageData(8, 8);
    for (let i = 0; i < 64; i++) {
      const p = idx.charCodeAt(i) * 4, q = i * 4;
      im.data[q] = lowPalette.charCodeAt(p);
      im.data[q + 1] = lowPalette.charCodeAt(p + 1);
      im.data[q + 2] = lowPalette.charCodeAt(p + 2);
      im.data[q + 3] = lowPalette.charCodeAt(p + 3);
    }
    g.putImageData(im, 0, 0);
    const out = document.createElement('canvas'); out.width = out.height = 32;
    const g2 = out.getContext('2d'); g2.imageSmoothingEnabled = false;
    g2.drawImage(cv, 0, 0, 32, 32);
    return out.toDataURL('image/png');
  }
  const tileCache = new Map();
  function tileUrl(kind, raw) {
    const key = kind + ':' + raw; let u = tileCache.get(key);
    if (u) return u;
    try { u = tileLowUrl(kind, raw) || toCanvas(draw(kind, String(raw))).toDataURL('image/png'); } catch (e) { u = ''; }
    tileCache.set(key, u); return u;
  }
  MC.tileUrl = tileUrl;
  function tileHtml(kind, raw, cls = '') {
    const u = tileUrl(kind, raw);
    return u ? `<img class="px ${cls}" src="${u}" width="32" height="32" alt="" draggable="false">` : icon((KIND_META[kind] || {}).icon || 'box', 18);
  }
  MC.tileHtml = tileHtml;

  // 应用内“贴图墙”统计（调试/展示用）
  MC._desc = { hash, palOf, draw };
})();
