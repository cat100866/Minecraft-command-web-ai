/* 表单 A：物品、模型、成书、告示牌、掉落物、方块与世界 */
(function () {
  const MC = window.MC, F = MC.F, C = MC.C, V = MC.versions;
  const { val, checked, coords, vec2 } = MC.form;
  const esc = F.esc;

  // 动态附魔行
  function enchRow(id = '', lvl = 1) {
    return `<div class="dyn-row" data-ench-row><div class="dyn-main">${F.pickerInline('enchant', id)}</div>` +
      `<div class="dyn-mini"><span>等级</span><input type="number" class="inp mono ench-lvl" min="1" max="255" value="${lvl}"></div>` +
      `<button type="button" class="icon-btn dyn-del" data-del-row title="删除">×</button></div>`;
  }
  function attrRow() {
    const op = `<div class="select-wrap"><select class="inp attr-op"><option value="add_value">add_value · 加算</option><option value="add_multiplied_base">add_multiplied_base · 基值乘算</option><option value="add_multiplied_total">add_multiplied_total · 总乘算</option></select></div>`;
    const slot = `<div class="select-wrap"><select class="inp attr-slot"><option value="mainhand">mainhand</option><option value="offhand">offhand</option><option value="hand">hand</option><option value="head">head</option><option value="chest">chest</option><option value="legs">legs</option><option value="feet">feet</option><option value="body">body</option><option value="any">any</option></select></div>`;
    return `<div class="dyn-row attr-row" data-attr-row><div class="dyn-main">${F.pickerInline('attribute', '')}</div><div class="dyn-mini"><span>数值</span><input type="number" class="inp mono attr-amount" step="0.1" value="5" min="-2147483648" max="2147483647"></div><div class="dyn-mini">${op}</div><div class="dyn-mini">${slot}</div><button type="button" class="icon-btn dyn-del" data-del-row title="删除">×</button></div>`;
  }
  function readEnchRows(scope) {
    return Array.from((scope || document).querySelectorAll('[data-ench-row]')).map(row => ({
      id: row.querySelector('.ench-id, input[type=hidden]').value.trim(),
      lvl: Math.max(1, Math.round(Number(row.querySelector('.ench-lvl').value) || 1))
    })).filter(r => r.id);
  }
  function readAttrRows(scope) {
    return Array.from((scope || document).querySelectorAll('[data-attr-row]')).map(row => ({
      id: (row.querySelector('input[type=hidden]') || {}).value || '',
      amount: Number(row.querySelector('.attr-amount').value) || 0,
      op: row.querySelector('.attr-op').value,
      slot: row.querySelector('.attr-slot').value
    })).filter(r => r.id);
  }
  // 指令书：可点击按钮行
  function bookLinkRow(page = 1, label = '', cmd = '', hover = '') {
    return `<div class="dyn-row book-row" data-book-row>` +
      `<div class="bl-cell bl-page-cell"><span>页码</span><input type="number" class="inp mono bl-page" min="1" max="99" value="${Math.max(1, Math.floor(Number(page) || 1))}"></div>` +
      `<div class="bl-cell bl-label-cell"><span>按钮文字 <em>留空=整页</em></span><input type="text" class="inp bl-label" value="${esc(label)}" placeholder="领取礼包" autocomplete="off"></div>` +
      `<div class="bl-cell bl-cmd-cell"><span>点击执行指令（无需 /）</span><input type="text" class="inp mono bl-cmd" value="${esc(cmd)}" placeholder="give @s minecraft:diamond 8" autocomplete="off" spellcheck="false"></div>` +
      `<div class="bl-cell bl-hover-cell"><span>悬停提示 <em>可选</em></span><input type="text" class="inp bl-hover" value="${esc(hover)}" placeholder="点击领取" autocomplete="off"></div>` +
      `<button type="button" class="icon-btn dyn-del" data-del-row title="删除">×</button></div>`;
  }
  function readBookRows(scope) {
    return Array.from((scope || document).querySelectorAll('[data-book-row]')).map(row => ({
      page: Math.max(1, Math.floor(Number(row.querySelector('.bl-page').value) || 1)),
      label: row.querySelector('.bl-label').value.trim(),
      cmd: F.stripSlash(row.querySelector('.bl-cmd').value.trim()),
      hover: row.querySelector('.bl-hover').value.trim()
    })).filter(r => r.cmd);
  }
  function colorInt(hex) { const s = String(hex || '').replace('#', ''); if (!/^[0-9a-fA-F]{6}$/.test(s)) return null; return parseInt(s, 16); }
  const normItem = v => String(v == null ? '' : v).trim().replace(/^minecraft:/, '');
  // 按当前物品 + 当前版本计算可用附魔与组件（1.20.5+ NBT 强制附魔可绕过物品/互斥限制，但版本不存在仍不可写）
  function giveCompat(itemRaw, force) {
    const id = normItem(itemRaw);
    const avail = MC.pickerRows('enchant').map(r => r[0]);
    const isBook = id === MC.ENCHANTED_BOOK;
    const ok = (MC.ITEM_ENCHS && MC.ITEM_ENCHS[id]) || [];
    // 附魔书可存储该版本任意附魔；强制模式也可绕过物品类别限制
    const allowed = new Set((force || isBook) ? avail : avail.filter(e => ok.indexOf(e) >= 0));
    return {
      id, force: !!force, allowed, avail,
      isBook: id === MC.ENCHANTED_BOOK,
      isPotion: !!(MC.POTION_ITEMS && MC.POTION_ITEMS.has(id)),
      isDye: !!(MC.LEATHER_DYE && MC.LEATHER_DYE.has(id)),
      isDurable: !!(MC.DURABLE_ITEMS && MC.DURABLE_ITEMS.has(id)),
      firstEnch: avail.find(e => allowed.has(e)) || ''
    };
  }
  function setRowEnch(row, id) {
    const field = row.querySelector('.picker-field[data-picker="enchant"]');
    const input = field && field.querySelector('input[type="hidden"]');
    if (input) { input.value = id ? 'minecraft:' + id : ''; MC.syncPickerField(field, input.value); }
  }

  // ══════════ /give 物品 ══════════
  MC.defCmd({
    id: 'give', cat: 'item', icon: 'sword', name: '给予物品', usage: '/give <目标> <物品> [数量]',
    desc: '把任意物品直接放进玩家背包，可附带附魔、自定义名称、描述、属性修饰、染色、药水与物品模型。',
    render(pid) {
      const modern = V.atLeast(pid, '1.20.5'), legacy = V.isLegacy(pid), ancient = !V.atLeast(pid, 'legacy-1.7');
      const noSel = V.noSelector(pid);
      const target = F.grid(
        F.text('target', noSel ? '目标玩家名（1.3.1 及更早不支持选择器）' : '目标选择器', noSel ? 'Steve' : '@p', { placeholder: noSel ? '在线玩家名，如 Steve' : '@p / @s / @a / 玩家名', help: noSel ? '1.3.1 及更早没有 @p/@s 选择器，必须填写在线玩家名。' : '例如 @p、@a、@s 或 Steve。' }) +
        (noSel ? '' : F.chips('快速选择', [{ l: '@p 最近玩家', v: '@p' }].concat(V.atLeast(pid, '1.12') ? [{ l: '@s 执行者', v: '@s' }] : []).concat([{ l: '@a 所有玩家', v: '@a' }, { l: '@r 随机玩家', v: '@r' }]), 'target')),
        2);
      const numCount = MC.pickerRows('legacy_item').length;
      if (ancient) {
        return F.section('旧版给予', '1.0 – 1.6.4 使用数字物品 ID；这里只生成最基础的 /give。', F.grid(
          F.picker('legacy_item', 'legacyItem', '数字物品 ID', '264', { badge: '按版本过滤', help: `按中文名、英文名、编号或旧版 ID 搜索；当前版本可用 ${numCount.toLocaleString()} 个编号物品。` }) +
          F.number('count', '数量', 1, { min: 1, max: 64 }), 2)) + target;
      }
      const itemCount = MC.pickerRows('item').length;
      const idMode = legacy ? F.segment('idMode', '物品写法', [{ v: 'num', l: '数字编号（旧版）' }, { v: 'name', l: '名称 ID' }], 'num') : '';
      const numPicker = `<div data-give-idmode="num">${F.picker('legacy_item', 'legacyItem', '选择编号物品', '276', { badge: '按版本过滤', help: `按中文名、英文名、编号或旧版 ID 搜索；当前版本可用 ${numCount.toLocaleString()} 个编号物品。` })}</div>`;
      const namePicker = `<div data-give-idmode="name"${legacy ? ' class="hidden"' : ''}>${F.picker('item', 'item', '选择物品', 'minecraft:diamond_sword', { badge: '中 / 英搜索', help: `支持中文名、English Name 与物品 ID 搜索；当前版本可用 ${itemCount.toLocaleString()} 件物品（已按版本过滤）。` })}</div>`;
      const d = legacy ? idMode + numPicker + namePicker : namePicker;
      const quality = F.grid(
        F.number('count', '数量', 1, { min: 1, max: 6400, step: 1, help: modern ? '超出堆叠上限时指令会报错；可使用 /give 的分次给予。' : '1–64 为常规堆叠。' }) +
        F.text('name', '自定义名称', '', { placeholder: '例如：Excalibur（留空则不改名）', format: true, hex: V.atLeast(pid, '1.16'), help: '选中文字后点上方调色盘只改该片段，或先选颜色再输入；输入框只填纯文本，生成时写入文本组件。' }),
        2) +
        F.textarea('lore', '物品描述（Lore）', '', { rows: 2, placeholder: '每行一条描述，例如：\n传说中被选中的剑\n攻击力 +5', format: true, hex: V.atLeast(pid, '1.16'), help: '每行文字生成一条 Lore；选中文字后点调色盘可为片段单独着色，或先选颜色再输入。' });
      const defEnchList = MC.pickerRows('enchant').map(r => r[0]);
      const swordEnch = (MC.ITEM_ENCHS && MC.ITEM_ENCHS['diamond_sword']) || [];
      const defEnch = (defEnchList.includes('sharpness') && swordEnch.includes('sharpness')) ? 'sharpness' :
        (defEnchList.find(e => swordEnch.includes(e)) || '');
      const ench = `<div class="dyn-list" id="ench-rows">${enchRow(defEnch ? 'minecraft:' + defEnch : '', 5)}</div><div class="dyn-actions"><button type="button" class="btn ghost small" data-add-ench>${MC.icon ? MC.icon('plus', 14) : '+'} 添加附魔</button></div>`;
      const enchSection = F.section('附魔', '附魔候选按所选物品与该版本注册表自动分组；1.21+ 使用 enchantments 组件，1.20.5+ 映射为 {附魔:等级}，旧版写入 Enchantments 列表。',
        F.grid(
          F.toggle('forceEnch', '强制附加任意附魔', false, { help: '关闭时只列出适用于当前物品的附魔；开启后可使用该版本全部附魔（NBT 强制写入，能绕过物品类型与互斥限制，但不适用于该物品的附魔会被游戏忽略）。' }) +
          `<div data-give-only="book">${F.select('enchType', '附魔类型', [{ v: 'enchantments', l: '普通附魔（enchantments）' }, { v: 'stored_enchantments', l: '存储附魔（附魔书 stored_enchantments）' }], 'enchantments', { help: '给附魔书添加内容时请选择“存储附魔”。' })}</div>`, 2) + ench, { icon: 'spark' });
      const attrSection = V.atLeast(pid, '1.21.2') ? F.section('属性修饰', '作为物品组件 attribute_modifiers 直接改写手持或穿戴时的属性。', `<div class="dyn-list" id="attr-rows">${attrRow()}</div><div class="dyn-actions"><button type="button" class="btn ghost small" data-add-attr>${MC.icon ? MC.icon('plus', 14) : '+'} 添加属性修饰</button></div>`, { icon: 'heart' }) : '';
      const dyeField = name => `<div data-give-only="dye">${F.toggle('useDye', '为可染色物品上色', false, { help: '写入 dyed_color / display:{color:...}，仅皮革盔甲与可染色物品有效。' })}</div>` +
        `<div id="dye-wrap" class="hidden">${F.field('染色', `<input type="color" class="color-input" name="dyeColor" value="#ff5555">`)}</div>`;
      const model = V.atLeast(pid, '1.21.4') ? F.grid(
        F.textWithPicker('itemModel', 'item_model 模型 ID', '', { kind: 'item', pickTitle: '选择物品', placeholder: 'minecraft:diamond_sword（留空不改）', optional: true, help: '指定物品使用的模型资源路径，1.21.4+ 可用；也可点右侧按钮从当前版本的物品中选择。' }) +
        F.text('cmdFloats', 'custom_model_data · floats', '', { mono: true, placeholder: '1, 2.5（逗号分隔）', optional: true, help: '1.21.4+ 起 custom_model_data 变为复合映射。' }) +
        F.text('cmdStrings', 'custom_model_data · strings', '', { mono: true, placeholder: 'blade, fire（逗号分隔）', optional: true }) +
        dyeField(), 2) :
        (modern ? F.grid(
          F.number('cmdLegacy', 'custom_model_data', 0, { min: 0, max: 2147483647, step: 1, help: '1.20.5 – 1.21.3 的 custom_model_data 是整数（0 表示不写入）。' }) +
          dyeField(), 2) :
          F.grid(
            F.number('cmdLegacy', 'CustomModelData（旧版 NBT）', 0, { min: 0, max: 2147483647, step: 1, help: '0 表示不写入；适用于 1.13 – 1.20.4 的 CustomModelData / 1.8 – 1.12 的 dataTag。' }) +
            dyeField(), 2));
      const extra = F.section('特殊组件与高级覆盖', '按所选物品显示可用选项：药水内容、不可破坏、耐久损耗与原始组件输入。',
        F.grid(
          F.toggle('unbreakable', '不可破坏（unbreakable）', false) +
          `<div data-give-only="durable">${F.number('damage', '已损耗耐久（damage）', 0, { min: 0, max: 2147483647, help: '0 表示新物品，不写入 damage 组件。' })}</div>`, 2) +
        `<div data-give-only="potion">${F.picker('potion', 'potion', '药水内容（potion_contents）', '', { optional: true, help: '仅对药水、喷溅药水、滞留药水、药箭有效；留空不写入。' })}</div>` +
        F.textarea('raw', modern ? '自定义组件（高级，可选）' : '自定义 NBT（高级，可选）', '', { mono: true, rows: 2, placeholder: modern ? '[enchantments={sharpness:5},unbreakable={}]' : '{Enchantments:[{id:"sharpness",lvl:5}]}', optional: true, help: modern ? '填写后将完全覆盖上方生成的所有组件（含方括号）。' : '填写后将完全覆盖上方生成的 NBT（含花括号；1.13+ 放在物品名后，1.8–1.12 放在数量与数据值之后）。' }),
        { icon: 'chip' });
      const itemfSection = F.section('物品专属属性', '按所选物品自动列出它可改的属性（食物恢复值、食用时间与动画、弩的装填、堆叠上限、容器内容等）；点字段右侧的 &gt; 可展开说明。',
        `<div id="itf-box" class="entf-box"></div>`, { icon: 'layers' });
      return target + F.section('选择物品', '搜索并选择要给予的物品与数量；下方附魔、染色、药水等选项随物品自动分组。', d + quality, { icon: 'box' }) + enchSection + attrSection + itemfSection + F.section('模型、外观与特殊数据', '模型替换、自定义模型数据、染色、药水与高级覆盖。', model + extra, { icon: 'wand' });
    },
    afterRender(rootEl) {
      // 物品专属属性面板（先于 sync 定义，确保 sync 内可调用）
      let refreshItf = () => {};
      if (rootEl.querySelector('#itf-box')) {
        MC.ItemFields.bind(rootEl);
        const pidItf = (MC.App && MC.App.state && MC.App.state.pid) || '26.4.1';
        refreshItf = () => {
          const itemIn2 = rootEl.querySelector('[name="item"]');
          const modeIn2 = rootEl.querySelector('input[name="idMode"]');
          const numIn2 = rootEl.querySelector('[name="legacyItem"]');
          const numMode2 = !modeIn2 || modeIn2.value === 'num';
          let cur = 'minecraft:diamond_sword';
          if (numMode2 && numIn2 && numIn2.value) {
            cur = 'minecraft:' + ((MC.LEGACY_ID_TO_NAME || {})[String(numIn2.value).trim()] || 'diamond_sword');
          } else if (itemIn2 && itemIn2.value) cur = itemIn2.value;
          MC.ItemFields.refresh(rootEl, pidItf, cur);
        };
        rootEl.addEventListener('itf-change', e => {
          // keepPanel：容器行增删后不重绘面板（避免已填内容丢失），只重算指令
          if (e && e.detail && e.detail.keepPanel) {
            try {
              const pidK = (MC.App && MC.App.state && MC.App.state.pid) || '26.4.1';
              const defK = MC.cmdMap.give;
              const outK = defK && defK.build ? (defK.build(pidK) || '') : '';
              if (MC.App) { MC.App.lastCmd = outK; MC.App.lastComplete = !!outK; }
              const codeK = document.querySelector('#cmd-out');
              if (codeK && !MC.App.editorDirty) codeK.value = outK;
            } catch (err) { /* ignore */ }
            return;
          }
          refreshItf();
        });
      }
      const add = rootEl.querySelector('[data-add-ench]');
      if (add) add.addEventListener('click', () => {
        const pid = (MC.App && MC.App.state && MC.App.state.pid) || '26.4.1';
        const c = giveCompat(activeItem(), checked('forceEnch'));
        rootEl.querySelector('#ench-rows').insertAdjacentHTML('beforeend', enchRow(c.firstEnch ? 'minecraft:' + c.firstEnch : '', 1));
        MC.bindPickers(rootEl);
        if (sync) sync();
      });
      const addA = rootEl.querySelector('[data-add-attr]');
      if (addA) addA.addEventListener('click', () => { rootEl.querySelector('#attr-rows').insertAdjacentHTML('beforeend', attrRow()); MC.bindPickers(rootEl); });
      const dye = rootEl.querySelector('[name="useDye"]'), wrap = rootEl.querySelector('#dye-wrap');
      let syncDye = () => {};
      if (dye && wrap) { syncDye = () => wrap.classList.toggle('hidden', !dye.checked); dye.addEventListener('change', syncDye); }
      const itemIn = rootEl.querySelector('input[name="item"]'), forceIn = rootEl.querySelector('[name="forceEnch"]');
      const modeIn = rootEl.querySelector('input[name="idMode"]'), numIn = rootEl.querySelector('input[name="legacyItem"]');
      const numWrap = rootEl.querySelector('[data-give-idmode="num"]'), nameWrap = rootEl.querySelector('[data-give-idmode="name"]');
      const activeItem = () => {
        const numMode = !modeIn || modeIn.value === 'num';
        if (numMode) {
          const id = String(numIn ? numIn.value : '276').trim();
          return 'minecraft:' + ((MC.LEGACY_ID_TO_NAME || {})[id] || 'diamond_sword');
        }
        return itemIn ? itemIn.value : 'minecraft:diamond_sword';
      };
      function sync() {
        if (numWrap) numWrap.classList.toggle('hidden', !!modeIn && modeIn.value !== 'num');
        if (nameWrap) nameWrap.classList.toggle('hidden', !!modeIn && modeIn.value === 'num');
        const c = giveCompat(activeItem(), forceIn && forceIn.checked);
        MC.PickerFilters.enchant = row => c.allowed.has(row[0]);
        MC.PickerContext.enchant = c.force ? '强制模式 · 该版本全部附魔' : ('仅适用于 ' + (c.id || '当前物品'));
        rootEl.querySelectorAll('[data-give-only]').forEach(el => {
          const k = el.dataset.giveOnly;
          const show = k === 'book' ? (c.isBook || c.force) :
            k === 'potion' ? c.isPotion : k === 'dye' ? c.isDye : k === 'durable' ? c.isDurable : true;
          el.classList.toggle('hidden', !show);
          if (!show) el.querySelectorAll('input').forEach(i => {
            if (i.type === 'checkbox') i.checked = false;
            else if (i.type === 'hidden') i.value = '';
            else if (i.type === 'number') i.value = '0';
          });
        });
        rootEl.querySelectorAll('[data-ench-row]').forEach(row => {
          const f = row.querySelector('.picker-field[data-picker="enchant"]');
          const inp = f && f.querySelector('input[type="hidden"]');
          const cur = inp ? normItem(inp.value) : '';
          if (cur && !c.allowed.has(cur)) setRowEnch(row, c.firstEnch);
        });
        syncDye();
        refreshItf();
      }
      refreshItf();

      [itemIn, numIn, modeIn].forEach(el => {
        if (el) { el.addEventListener('change', sync); el.addEventListener('input', sync); }
      });
      if (forceIn) forceIn.addEventListener('change', sync);
      sync();
    },
    build(pid) {
      const noSel = V.noSelector(pid);
      const target = noSel ? (val('target', 'Steve') || 'Steve') : (val('target', '@p') || '@p'), count = Math.max(1, Math.min(6400, Math.floor(Number(val('count', '1')) || 1)));
      if (!V.atLeast(pid, 'legacy-1.7')) return `/give ${target} ${val('legacyItem', '264') || '264'} ${count}`;
      const numMode = V.isLegacy(pid) && val('idMode', 'num') === 'num';
      const item = numMode ? (val('legacyItem', '276') || '276') : (val('item', 'minecraft:diamond_sword') || 'minecraft:diamond_sword');
      const compatName = numMode ? ('minecraft:' + ((MC.LEGACY_ID_TO_NAME || {})[item.trim()] || 'diamond_sword')) : item;
      const modern = V.atLeast(pid, '1.20.5'), raw = val('raw', '');
      const name = val('name', '');
      const lore = F.linesWithOffset(val('lore', '')).map(x => {
        const lead = x.text.length - x.text.trimStart().length;
        return { text: x.text.trim(), start: x.start + lead };
      }).filter(x => x.text);
      const c = giveCompat(compatName, checked('forceEnch'));
      const enchType = (c.isBook || c.force) ? val('enchType', 'enchantments') : 'enchantments';
      const enchRows = readEnchRows(MC.form.root()).filter(r => c.allowed.has(normItem(r.id)));
      const dyeOn = c.isDye && checked('useDye'), dye = colorInt(val('dyeColor', '#ff5555'));
      const potion = c.isPotion ? val('potion', '') : '';

      // 旧版 1.7.2 – 1.12.2：/give <player> <item> <count> <damage> <nbt>
      if (V.isLegacy(pid)) {
        if (raw) return `/give ${target} ${item} ${count} 0 ${raw.startsWith('{') ? raw : '{' + raw + '}'}`;
        const n = [];
        const enchField = C.enchNbt(enchRows, pid, enchType === 'stored_enchantments');
        if (enchField) n.push(enchField);
        if (name || lore.length || (dyeOn && dye !== null)) {
          const disp = [];
          if (name) disp.push(`Name:${F.fmtText(pid, 'name', name)}`);
          if (lore.length) disp.push(`Lore:[${lore.map(l => F.fmtText(pid, 'lore', l.text, l.start)).join(',')}]`);
          if (dyeOn && dye !== null) disp.push(`color:${dye}`);
          n.push(`display:{${disp.join(',')}}`);
        }
        if (checked('unbreakable')) n.push('Unbreakable:1b');
        const cmd = Math.max(0, Math.min(2147483647, Math.floor(Number(val('cmdLegacy', '0')) || 0))); if (cmd > 0) n.push(`CustomModelData:${cmd}`);
        if (potion) n.push(`Potion:"${potion}"`);
        return n.length ? `/give ${target} ${item} ${count} 0 {${n.join(',')}}` : `/give ${target} ${item} ${count} 0`;
      }

      // 1.13 – 1.20.4：NBT 紧跟物品
      if (!modern) {
        if (raw) return `/give ${target} ${item}${raw.startsWith('{') ? raw : '{' + raw + '}'} ${count}`;
        const n = [];
        const enchField = C.enchNbt(enchRows, pid, enchType === 'stored_enchantments');
        if (enchField) n.push(enchField);
        const disp = [];
        if (name) disp.push(`Name:${F.fmtText(pid, 'name', name)}`);
        if (lore.length) disp.push(`Lore:[${lore.map(l => F.fmtText(pid, 'lore', l.text, l.start)).join(',')}]`);
        if (dyeOn && dye !== null) disp.push(`color:${dye}`);
        if (disp.length) n.push(`display:{${disp.join(',')}}`);
        if (checked('unbreakable')) n.push('Unbreakable:1b');
        const cmd = Math.max(0, Math.min(2147483647, Math.floor(Number(val('cmdLegacy', '0')) || 0))); if (cmd > 0) n.push(`CustomModelData:${cmd}`);
        if (potion) n.push(`Potion:"${potion}"`);
        // 物品专属旧版 NBT（食物恢复值 / 食用时间 / 弩装填 / 容器内容 等）
        const legacyItem = MC.ItemFields.buildLegacyNbt(pid, compatName, MC.form.root());
        if (legacyItem) n.push(legacyItem);
        return n.length ? `/give ${target} ${item}{${n.join(',')}} ${count}` : `/give ${target} ${item} ${count}`;
      }

      // 1.20.5+：数据组件
      if (raw) return `/give ${target} ${item}${raw.startsWith('[') ? raw : '[' + raw + ']'} ${count}`;
      const comps = [];
      if (enchRows.length) comps.push(`${enchType === 'stored_enchantments' ? 'stored_enchantments' : 'enchantments'}=${C.enchMap(enchRows)}`);
      if (name) comps.push(`custom_name=${F.fmtText(pid, 'name', name)}`);
      if (lore.length) comps.push(`lore=[${lore.map(l => F.fmtText(pid, 'lore', l.text, l.start)).join(',')}]`);
      if (checked('unbreakable')) comps.push('unbreakable={}');
      const dmg = c.isDurable ? Math.max(0, Math.min(2147483647, Math.floor(Number(val('damage', '0')) || 0))) : 0; if (dmg > 0) comps.push(`damage=${dmg}`);
      if (V.atLeast(pid, '1.21.4')) {
        const floats = val('cmdFloats', '').split(/[,\s]+/).filter(Boolean).map(x => { const v = Number(x); return Number.isFinite(v) ? (Number.isInteger(v) ? v.toFixed(1) + 'f' : v + 'f') : null; }).filter(Boolean);
        const strs = val('cmdStrings', '').split(/[,\s，]+/).map(s => s.trim()).filter(Boolean);
        if (floats.length || strs.length) comps.push(`custom_model_data={${floats.length ? 'floats:[' + floats.join(',') + ']' : ''}${floats.length && strs.length ? ',' : ''}${strs.length ? 'strings:[' + strs.map(s => F.snbt(s)).join(',') + ']' : ''}}`);
        const im = val('itemModel', ''); if (im) comps.push(`item_model='${im.startsWith('minecraft:') || im.includes(':') ? im : 'minecraft:' + im}'`);
      } else {
        const cmd = Math.max(0, Math.min(2147483647, Math.floor(Number(val('cmdLegacy', '0')) || 0))); if (cmd !== 0) comps.push(`custom_model_data=${cmd}`);
      }
      if (dyeOn && dye !== null) comps.push(`dyed_color=${dye}`);
      if (potion) comps.push(`potion_contents={potion:'${potion}'}`);
      const attrs = readAttrRows(MC.form.root());
      if (attrs.length && V.atLeast(pid, '1.21.2')) comps.push(`attribute_modifiers=[${attrs.map(a => `{type:'${C.attrId(a.id, pid)}',id:'test:give_${a.id.replace(/^minecraft:/, '')}',amount:${a.amount},operation:'${a.op}',slot:'${a.slot}'}`).join(',')}]`);
      // 物品专属组件（食物属性 / 食用动画 / 弩装填 / 堆叠上限 / 容器内容 …）
      const itemComps = MC.ItemFields.buildComponents(pid, compatName, MC.form.root());
      itemComps.forEach(c => { if (!comps.some(x => x.split('=')[0] === c.split('=')[0])) comps.push(c); });
      return `/give ${target} ${item}${comps.length ? '[' + comps.join(',') + ']' : ''} ${count}`;
    }
  });

  // ══════════ 物品模型（pseudo） ══════════
  MC.defCmd({
    id: 'itemmodel', pseudo: true, since: '1.14', cat: 'item', icon: 'wand', name: '物品模型', usage: '/give … item_model / custom_model_data',
    desc: '专注于物品模型覆盖：1.21.4+ 使用 item_model 与自定义模型浮点/字符串；1.20.5–1.21.3 使用整数 custom_model_data；旧版使用 NBT。',
    render(pid) {
      const modern = V.atLeast(pid, '1.20.5'), m214 = V.atLeast(pid, '1.21.4');
      return F.section('目标与物品', '', F.grid(F.text('target', '目标选择器', '@s') + F.picker('item', 'item', '物品', 'minecraft:diamond_sword'), 2) +
        F.grid(F.number('count', '数量', 1, { min: 1, max: 6400 }) + F.text('name', '自定义名称（可选）', '', { placeholder: '留空不改名', optional: true, format: true, hex: V.atLeast(pid, '1.16') }), 2), { icon: 'box' }) +
        F.section('模型设置', m214 ? '1.21.4+：item_model + custom_model_data 复合映射。' : (modern ? '1.20.5 – 1.21.3：custom_model_data 为整数。' : '1.13 – 1.20.4：写入 NBT CustomModelData。'),
          m214 ? F.grid(F.textWithPicker('itemModel', 'item_model 模型 ID', 'minecraft:diamond_sword', { kind: 'item', pickTitle: '选择物品', help: '模型资源路径，例如 minecraft:item/diamond_sword 或自定义命名空间；也可点右侧按钮从当前版本的物品中选择。' }) +
            F.text('cmdFloats', 'custom_model_data · floats', '1', { mono: true, help: '逗号分隔的浮点数，作为模型选择参数。' }) +
            F.text('cmdStrings', 'custom_model_data · strings', '', { mono: true, optional: true, placeholder: 'blade, fire' }) +
            F.text('cmdFlags', 'custom_model_data · flags', '', { mono: true, optional: true, placeholder: 'true, false（一般留空）' }), 2) :
            F.grid(F.number('cmdLegacy', 'custom_model_data 数值', 123, { min: 0, max: 2147483647, step: 1 }) + F.text('name', '占位', '', { className: 'hidden' }), 2), { icon: 'wand' });
    },
    build(pid) {
      const t = val('target', '@s'), item = val('item', 'minecraft:diamond_sword'), count = Math.max(1, Math.min(6400, Math.floor(Number(val('count', '1')) || 1))), name = val('name', '');
      if (V.isLegacy(pid)) {
        if (!V.atLeast(pid, 'legacy-1.8')) return `/give ${t} ${item} ${count}`;
        const cm = Math.max(0, Math.floor(Number(val('cmdLegacy', '123')) || 0));
        return `/give ${t} ${item} ${count} 0 {${name ? `display:{Name:${F.fmtText(pid, 'name', name)}},` : ''}CustomModelData:${cm}}`;
      }
      if (V.atLeast(pid, '1.21.4')) {
        const im = val('itemModel', ''); const fl = val('cmdFloats', '').split(/[,\s]+/).filter(Boolean).map(x => Number(x)).filter(Number.isFinite).map(v => Number.isInteger(v) ? v.toFixed(1) + 'f' : v + 'f');
        const st = val('cmdStrings', '').split(/[,\s，]+/).map(s => s.trim()).filter(Boolean);
        const comps = [];
        if (name) comps.push(`custom_name=${F.fmtText(pid, 'name', name)}`);
        if (im) comps.push(`item_model='${im.includes(':') ? im : 'minecraft:' + im}'`);
        const parts = []; if (fl.length) parts.push('floats:[' + fl.join(',') + ']'); if (st.length) parts.push(`strings:[${st.map(s => F.snbt(s)).join(',')}]`);
        if (parts.length) comps.push(`custom_model_data={${parts.join(',')}}`);
        return `/give ${t} ${item}${comps.length ? '[' + comps.join(',') + ']' : ''} ${count}`;
      }
      if (V.atLeast(pid, '1.20.5')) {
        const comps = []; if (name) comps.push(`custom_name=${F.fmtText(pid, 'name', name)}`);
        comps.push(`custom_model_data=${Math.max(0, Math.floor(Number(val('cmdLegacy', '123')) || 0))}`);
        return `/give ${t} ${item}[${comps.join(',')}] ${count}`;
      }
      const n = []; if (name) n.push(`display:{Name:${F.fmtText(pid, 'name', name)}}`); n.push(`CustomModelData:${Math.max(0, Math.floor(Number(val('cmdLegacy', '123')) || 0))}`);
      return `/give ${t} ${item}{${n.join(',')}} ${count}`;
    }
  });

  // ══════════ 成书 / 指令书（pseudo） ══════════
  MC.defCmd({
    id: 'book', pseudo: true, since: '1.8', cat: 'item', icon: 'book', name: '成书 / 指令书', usage: '/give … written_book',
    desc: '生成可点击运行指令的成书（指令书）：每页自动转为文本组件，可给整页文字或附加按钮绑定 run_command 点击事件，点击后以点击者身份执行指令。',
    render(pid) {
      const rows = `<div class="dyn-list" id="book-rows">${bookLinkRow(1, '领取礼包', 'give ' + V.selfSel(pid) + ' minecraft:diamond 8', '点击领取 8 颗钻石')}</div>` +
        `<div class="dyn-actions"><button type="button" class="btn ghost small" data-add-booklink>${MC.icon ? MC.icon('plus', 14) : '+'} 添加点击按钮</button></div>`;
      return F.section('书本信息', '标题、作者与数量。', F.grid(
        F.text('target', '目标选择器', V.selfSel(pid)) + F.text('title', '书名', '指令书') +
        F.text('author', '作者', 'Steve') + F.number('count', '数量', 1, { min: 1, max: 64 }), 2) +
        (V.atLeast(pid, '1.20.5') ? F.text('customName', '物品自定义名称（可选）', '', { optional: true, placeholder: '留空则显示原版“成书”', format: true, hex: V.atLeast(pid, '1.16') }) : ''), { icon: 'book' }) +
        F.section('书页内容', '用单独一行 --- 分页，每页自动转换为对应版本的文本组件；选中文字后点调色盘可为片段单独着色。', F.textarea('pages', '书页文字（单独一行 --- 分页）',
          '欢迎翻开这本指令书。\n点击下方按钮即可领取新手礼包。\n---\n第二页：\n可以继续写说明文字，或为其他页码添加按钮。', { rows: 7, format: true, hex: V.atLeast(pid, '1.16'), help: '换行直接回车；≤1.21.4 写 JSON 文本组件（JSON 字符串），1.21.5+ 写结构化 SNBT 组件。' }), { icon: 'book' }) +
        F.section('点击运行指令（指令书）', '为某一页绑定指令：填写按钮文字会在页面末尾追加一个可点击按钮；按钮文字留空则整页文字都可点击。点击时以点击者身份执行指令（需要 OP 权限，单人世界需开启作弊）。',
          rows + F.note('点击事件随版本自动切换：1.21.5+ 为 <code>click_event:{action:"run_command",command:"…"}</code>，1.20.5–1.21.4 及更早为 <code>clickEvent</code>。指令无需写前导 <code>/</code>。', 'info'), { icon: 'chat' });
    },
    afterRender(rootEl) {
      const add = rootEl.querySelector('[data-add-booklink]');
      if (add) add.addEventListener('click', () => {
        const list = rootEl.querySelector('#book-rows');
        const next = list ? list.querySelectorAll('[data-book-row]').length + 1 : 1;
        if (list) list.insertAdjacentHTML('beforeend', bookLinkRow(next, '', '', ''));
      });
    },
    build(pid) {
      const t = val('target', V.selfSel(pid)) || V.selfSel(pid), title = val('title', '未命名') || '未命名', author = val('author', 'Steve') || 'Steve', count = Math.max(1, Math.min(6400, Math.floor(Number(val('count', '1')) || 1)));
      const rawPages = val('pages', ''), bounds = [];
      const sep = /^[ \t]*---[ \t]*$/gm;
      let lastPos = 0, sm;
      while ((sm = sep.exec(rawPages)) !== null) { bounds.push([lastPos, sm.index]); lastPos = sm.index + sm[0].length; }
      bounds.push([lastPos, rawPages.length]);
      const pages = bounds.map(([a, b]) => {
        const seg = rawPages.slice(a, b), lead = seg.length - seg.trimStart().length;
        return { text: seg.trim(), start: a + lead };
      }).filter(x => x.text);
      if (!pages.length) pages.push({ text: '', start: 0 });
      const links = readBookRows(MC.form.root());
      links.forEach(l => { while (pages.length < l.page) pages.push({ text: '', start: 0 }); });
      const pageNbt = pages.map(({ text, start }, i) => {
        const spec = F.fmtComponent('pages', text, start);
        const mine = links.filter(l => l.page === i + 1);
        const whole = mine.find(l => !l.label);
        if (whole) { spec.click = whole.cmd; spec.hover = whole.hover || ('点击执行：/' + whole.cmd); }
        const btns = mine.filter(l => l.label);
        if (btns.length) {
          spec.extra = btns.map(l => ({
            text: '\n[ ' + l.label + ' ]', color: 'green', underlined: true,
            click: l.cmd, hover: l.hover || ('点击执行：/' + l.cmd)
          }));
        }
        return C.textSnbt(pid, spec);
      });
      if (V.isLegacy(pid) && V.before(pid, '1.13')) {
        return `/give ${t} minecraft:written_book ${count} 0 {title:${C.snbt(pid, title)},author:${C.snbt(pid, author)},pages:[${pageNbt.join(',')}],resolved:1b}`;
      }
      if (V.atLeast(pid, '1.20.5')) {
        const comps = [`written_book_content={title:${F.snbt(title)},author:${F.snbt(author)},pages:[${pageNbt.join(',')}]}`];
        const cn = val('customName', ''); if (cn) comps.push(`custom_name=${F.fmtText(pid, 'customName', cn)}`);
        return `/give ${t} minecraft:written_book[${comps.join(',')}] ${count}`;
      }
      // 1.13 – 1.20.4：NBT 紧跟物品；1.13 – 1.13.2 的 SNBT 字符串必须是双引号，且不需要 resolved 标签
      const nbt = `{title:${C.snbt(pid, title)},author:${C.snbt(pid, author)},pages:[${pageNbt.join(',')}]}`;
      if (V.isLegacy(pid)) return `/give ${t} minecraft:written_book ${count} 0 ${nbt}`;
      return `/give ${t} minecraft:written_book${nbt} ${count}`;
    }
  });

  // ══════════ 告示牌内嵌指令（pseudo） ══════════
  MC.defCmd({
    id: 'sign', pseudo: true, since: '1.7.2', cat: 'text', icon: 'sign', name: '告示牌内嵌指令', usage: '/setblock … oak_sign{front_text:{…}}',
    desc: '生成带文字的告示牌，并可让玩家点击某一行时执行指令。支持 1.20+ 的 front_text、1.21.5+ 的 click_event，以及 26.3+ 的 sign_text_front / waxed 专用组件。',
    render(pid) {
      const lines = [1, 2, 3, 4].map(i => F.text('line' + i, `第 ${i} 行`, ['欢迎来到服务器', '点击这里', '领取新手礼包！', ''][i - 1] || '', { placeholder: i === 4 ? '可留空' : '', format: V.atLeast(pid, 'legacy-1.8'), hex: V.atLeast(pid, '1.16') })).join('');
      const line = F.grid(lines, 2);
      return F.section('放置方式', '', F.grid(
        F.segment('mode', '输出方式', [{ v: 'setblock', l: '放置到世界 /setblock' }, { v: 'give', l: '给予告示牌物品 /give' }], 'setblock') +
        F.picker('block', 'signBlock', '告示牌方块', 'minecraft:oak_sign', { help: '支持全部木质告示牌与悬挂式告示牌。' }), 2) +
        F.grid(F.text('target', '目标选择器（give 模式）', V.selfSel(pid)) + `<div></div>`, 2) +
        F.coords('pos', '放置坐标（setblock 模式）', ['~', '~', '~']), { icon: 'sign' }) +
        F.section('告示牌文字', V.atLeast(pid, 'legacy-1.8') ? '每行自带调色盘，自动包装为文本组件；最多 4 行。' : '1.7.2 的告示牌仅支持纯文本；JSON 文本组件与点击指令需 1.8+。', line + (V.atLeast(pid, 'legacy-1.8') ? F.grid(
          F.text('clickLine', '哪一行绑定点击指令', '2', { mono: true, help: '填 1–4；留空表示不绑定。' }) + '<div></div>', 2) +
          F.text('clickCmd', '点击时执行的指令', 'give ' + V.selfSel(pid) + ' minecraft:bread 8', { mono: true, placeholder: 'say 你好（不需要写前导 /）', help: '玩家左键/右键告示牌时以该玩家身份执行。' }) +
          F.toggle('waxed', '涂蜡（防止玩家改字）', true) : '') +
          (V.atLeast(pid, '26.3') ? F.note('26.3+ 起文字写入专用组件 <code>sign_text_front</code>、涂蜡用 <code>waxed:{}</code>，并自动附加 <code>allow_op_features:1b</code>——没有它点击指令在 26.3+ 不会执行。', 'info') : ''), { icon: 'chat' });
    },
    build(pid) {
      const block = val('signBlock', 'minecraft:oak_sign') || 'minecraft:oak_sign';
      const clickLine = Math.floor(Number(val('clickLine', '0')) || 0), clickCmd = F.stripSlash(val('clickCmd', ''));
      // 1.7.2 告示牌只支持纯文本行；1.8 14w25a 起才支持 JSON 文本组件与点击事件
      if (!V.atLeast(pid, 'legacy-1.8')) {
        const nbt = [1, 2, 3, 4].map(i => `Text${i}:${C.snbt(pid, val('line' + i, ''))}`).join(',');
        if (val('mode', 'setblock') === 'setblock') return `/setblock ${coords('pos', '~ ~ ~')} minecraft:standing_sign 0 replace {${nbt}}`;
        const dft = V.selfSel(pid), target = val('target', dft) || dft;
        return `/give ${target} minecraft:sign 1 0 {BlockEntityTag:{${nbt}}}`;
      }
      const lines = [];
      for (let i = 1; i <= 4; i++) {
        const spec = F.fmtComponent('line' + i, val('line' + i, ''));
        if (i === clickLine && clickCmd) spec.click = clickCmd;
        // ≤1.21.4：JSON 字符串组件；1.21.5+：结构化 SNBT（否则 JSON 串会被当作字面文本）
        lines.push(C.textSnbt(pid, spec));
      }
      const modern = V.atLeast(pid, '1.20'), modernBE = V.atLeast(pid, '1.20.5'), newSign = V.atLeast(pid, '26.3');
      const beId = /hanging_sign/.test(block) ? 'minecraft:hanging_sign' : 'minecraft:sign';
      const hasClick = clickLine >= 1 && clickLine <= 4 && !!clickCmd;
      const waxed = checked('waxed');
      let root;
      if (modern) root = `front_text:{messages:[${lines.join(',')}]}${waxed ? ',is_waxed:1b' : ''}`;
      else root = lines.map((l, i) => `Text${i + 1}:${l}`).join(',') + (waxed ? ',Lock:""' : '');
      const pre113 = !V.atLeast(pid, '1.13');
      const oldSign = pid === '1.13' || pid === '1.13.1'; // 1.13 – 1.13.2 只有 sign / wall_sign，物品也叫 sign
      if (val('mode', 'setblock') === 'setblock') {
        // 26.3+ 的方块实体 NBT 仍直接保存 front_text / is_waxed，但要让点击指令生效必须带 allow_op_features:1b
        const nbt = newSign ? `${root}${hasClick ? ',allow_op_features:1b' : ''}` : root;
        const pos = coords('pos', '~ ~ ~');
        if (pre113) return `/setblock ${pos} minecraft:standing_sign 0 replace {${nbt}}`;
        if (oldSign) return `/setblock ${pos} minecraft:sign{${nbt}}`;
        return `/setblock ${pos} ${block}{${nbt}}`;
      }
      const dft = V.selfSel(pid), target = val('target', dft) || dft;
      if (newSign) {
        // 26.3+：front_text / is_waxed 会被专用组件覆盖，文字必须写入 sign_text_front，涂蜡用 waxed:{}；block_entity_data 只负责 allow_op_features
        const comps = [`sign_text_front={messages:[${lines.join(',')}]}`];
        if (waxed) comps.push('waxed={}');
        comps.push(`block_entity_data={id:"${beId}"${hasClick ? ',allow_op_features:1b' : ''}}`);
        return `/give ${target} ${block}[${comps.join(',')}] 1`;
      }
      if (modernBE) return `/give ${target} ${block}[block_entity_data={id:"${beId}",${root}}] 1`;
      const nbt = `{${root}}`;
      if (pre113) return `/give ${target} minecraft:sign 1 0 {BlockEntityTag:${nbt}}`;
      if (oldSign) return `/give ${target} minecraft:sign{BlockEntityTag:${nbt}} 1`;
      if (V.isLegacy(pid)) return `/give ${target} ${block} 1 0 {BlockEntityTag:${nbt}}`;
      return `/give ${target} ${block}{BlockEntityTag:${nbt}} 1`;
    }
  });

  // ══════════ 掉落物（pseudo） ══════════
  MC.defCmd({
    id: 'drop', pseudo: true, since: '1.7.2', cat: 'entity', icon: 'box', name: '生成掉落物', usage: '/summon item … {Item:{…}}',
    desc: '在世界中生成一个可拾取的物品实体，可设置数量、拾取延迟与初速度。',
    render(pid) {
      return F.section('掉落物内容', '', F.grid(F.picker('item', 'item', '物品', 'minecraft:diamond') + F.number('count', '数量', 1, { min: 1, max: 6400 }), 2) +
        F.coords('pos', '生成坐标', ['~', '~1', '~']) +
        F.grid(F.number('delay', '拾取延迟（刻）', 10, { min: 0, max: 32767, help: '20 刻 = 1 秒；0 表示立刻可拾取。' }) +
          F.number('age', '已存在时间（刻）', 0, { min: 0, max: 6000, help: '6000 刻（5 分钟）后掉落物消失，可留 0。' }), 2) +
        F.grid(F.text('mx', '初速度 X', '0', { mono: true }) + F.text('my', '初速度 Y', '0.2', { mono: true }) + F.text('mz', '初速度 Z', '0', { mono: true }), 3) +
        (V.atLeast(pid, 'legacy-1.9') ? F.toggle('nograv', '不受重力（NoGravity）', false) : ''), { icon: 'box' });
    },
    build(pid) {
      const item = val('item', 'minecraft:diamond'), count = Math.max(1, Math.min(6400, Math.floor(Number(val('count', '1')) || 1)));
      const n = [`Item:${MC.C.nbtItem(item, count, pid)}`];
      const delay = Math.max(0, Math.floor(Number(val('delay', '10')) || 0)); if (delay > 0) n.push(`PickupDelay:${Math.min(32767, delay)}s`);
      const age = Math.max(0, Math.floor(Number(val('age', '0')) || 0)); if (age > 0) n.push(`Age:${Math.min(6000, age)}s`);
      const mx = Number(val('mx', '0')) || 0, my = Number(val('my', '0')) || 0, mz = Number(val('mz', '0')) || 0;
      if (mx || my || mz) n.push(`Motion:[${mx}d,${my}d,${mz}d]`);
      if (checked('nograv')) n.push('NoGravity:1b');
      // 1.11 起实体 ID 命名空间化；1.7 – 1.10.2 的掉落物实体名是 Item
      const ent = V.before(pid, 'legacy-1.11') ? 'Item' : 'minecraft:item';
      return `/summon ${ent} ${coords('pos', '~ ~1 ~')} {${n.join(',')}}`;
    }
  });

  // 暴露给同页其他表单复用
  MC._rows = { enchRow, attrRow, readEnchRows, readAttrRows, colorInt };
})();
