/* 生成指令栏 → 表单的双向同步解析器 --------------------------------------------
   用户在底部指令栏直接修改文本时，尽力把改动反向写回上方表单控件并重新生成指令。
   任何无法映射、版本不存在或重建结果不一致的情况，都返回 ok:false 与中文原因，
   由界面提示「修改可能无法执行」，并保留用户编辑的原始文本。 */
(function () {
  const MC = window.MC = window.MC || {};
  const root = () => document.getElementById('form-fields');
  const $el = name => { const r = root(); return r ? r.querySelector('[name="' + name + '"]') : null; };
  const normId = s => String(s == null ? '' : s).trim().replace(/^minecraft:/, '');

  // 按 Brigadier 风格切分：保留引号与 {} / [] 内的空格
  function tokenize(str) {
    const s = String(str == null ? '' : str).trim().replace(/^\/+/, '');
    const out = [];
    let i = 0;
    while (i < s.length) {
      while (i < s.length && /\s/.test(s[i])) i++;
      if (i >= s.length) break;
      let tok = '', depth = 0, quote = null;
      while (i < s.length) {
        const ch = s[i];
        if (quote) {
          tok += ch;
          if (ch === '\\' && i + 1 < s.length) tok += s[++i];
          else if (ch === quote) quote = null;
          i++;
          continue;
        }
        if (ch === '"' || ch === "'") { quote = ch; tok += ch; i++; continue; }
        if (ch === '{' || ch === '[') { depth++; tok += ch; i++; continue; }
        if (ch === '}' || ch === ']') { depth--; tok += ch; i++; continue; }
        if (depth === 0 && /\s/.test(ch)) break;
        tok += ch; i++;
      }
      out.push(tok);
    }
    return out;
  }

  function normCmd(s) {
    return String(s == null ? '' : s).trim().replace(/^\/+/, '').replace(/\s+/g, ' ')
      .replace(/minecraft:/g, '')
      .replace(/\\"/g, '"')
      .replace(/'(\{[^{}]*\})'/g, '$1')
      .replace(/"(\{[^{}]*\})"/g, '$1');
  }

  // 顶层分隔符切分（忽略引号与括号内部）
  function splitTop(s, sep) {
    const out = [];
    let cur = '', depth = 0, quote = null;
    for (let i = 0; i < s.length; i++) {
      const ch = s[i];
      if (quote) {
        cur += ch;
        if (ch === '\\' && i + 1 < s.length) cur += s[++i];
        else if (ch === quote) quote = null;
        continue;
      }
      if (ch === '"' || ch === "'") { quote = ch; cur += ch; continue; }
      if (ch === '{' || ch === '[') depth++;
      else if (ch === '}' || ch === ']') depth--;
      if (depth === 0 && ch === sep) { out.push(cur); cur = ''; } else cur += ch;
    }
    if (cur) out.push(cur);
    return out;
  }

  function splitFirst(s, sep) {
    const i = s.indexOf(sep);
    return i < 0 ? [s.trim(), ''] : [s.slice(0, i).trim(), s.slice(i + sep.length).trim()];
  }

  function unquote(s) {
    s = String(s == null ? '' : s).trim();
    if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
      const inner = s.slice(1, -1);
      if (s[0] === '"') { try { return JSON.parse('"' + inner.replace(/"/g, '\\"') + '"'); } catch (e) { /* fall through */ } }
      return inner.replace(/\\n/g, '\n').replace(/\\'/g, "'").replace(/\\"/g, '"').replace(/\\\\/g, '\\');
    }
    return s;
  }

  // 文本组件（JSON 字符串或 SNBT）→ { text, segments, fmt, complex }
  // 把 extra 分段与继承样式展平为相对字符区间，回写调色盘 ranges；输入框只保留纯文本。
  function compToSpec(raw) {
    let v = unquote(raw);
    let spec = null;
    if (v.startsWith('{')) {
      try { spec = JSON.parse(v); } catch (e) {
        spec = {};
        splitTop(v.replace(/^\{|\}$/g, ''), ',').forEach(part => {
          const [k, val] = splitFirst(part, ':');
          if (!k) return;
          const key = unquote(k);
          spec[key] = /^[\[{]/.test(val) ? val : unquote(val);
        });
      }
    }
    if (!spec || typeof spec !== 'object' || (spec.text === undefined && !Array.isArray(spec.extra))) return null;
    const norm = x => (MC.FormatBar && MC.FormatBar.normalize) ? MC.FormatBar.normalize(x) : {};
    const segments = [];
    let len = 0, plain = '', complex = false;
    function walk(node, inherited) {
      if (typeof node === 'string') {
        if (node) { segments.push(Object.assign({ s: len, e: len + node.length }, inherited)); len += node.length; plain += node; }
        return;
      }
      if (!node || typeof node !== 'object') return;
      if (node.click || node.clickEvent || node.hover || node.hoverEvent) complex = true;
      const own = Object.assign({}, inherited, norm(node));
      const t = typeof node.text === 'string' ? node.text : (node.text != null ? String(node.text) : '');
      if (t) { segments.push(Object.assign({ s: len, e: len + t.length }, own)); len += t.length; plain += t; }
      if (Array.isArray(node.extra)) node.extra.forEach(x => walk(x, own));
    }
    walk(spec, {});
    return { text: plain, segments, fmt: norm(spec), complex };
  }

  // 多条文本组件（如 Lore 多行）按分隔符拼接后合并为全局 ranges
  function partsToSegments(parts, sep) {
    const out = [];
    let offset = 0;
    parts.forEach(p => {
      (p.segments || []).forEach(s => {
        const norm = MC.FormatBar ? MC.FormatBar.normalize(s) : {};
        if (Object.keys(norm).length) out.push(Object.assign({ s: s.s + offset, e: s.e + offset }, norm));
      });
      offset += p.text.length + sep.length;
    });
    return out;
  }

  function setFmtState(name, segments, offset, trigger) {
    if (typeof offset === 'boolean') { trigger = offset; offset = 0; }
    if (MC.FormatBar && MC.FormatBar.setSegments) MC.FormatBar.setSegments(name, segments || [], offset || 0, trigger !== false);
  }

  function setCtrl(el, value) {
    if (!el) return false;
    const v = String(value == null ? '' : value);
    if (el.type === 'checkbox') el.checked = /^(1|true|on)$/i.test(v);
    else if (el.tagName === 'SELECT') {
      const ok = Array.from(el.options).some(o => o.value === v || normId(o.value) === normId(v));
      if (!ok) return false;
      el.value = v;
    } else if (el.type === 'hidden' && el.closest('[data-seg]')) {
      const wrap = el.closest('[data-seg]');
      const btn = wrap.querySelector('.seg-btn[data-v="' + v.replace(/"/g, '\\"') + '"]');
      if (btn) wrap.querySelectorAll('.seg-btn').forEach(b => b.classList.toggle('active', b === btn));
      el.value = v;
    } else {
      el.value = v;
    }
    const field = el.closest('[data-picker], [data-seg]');
    if (field && el.type === 'hidden' && field.dataset.picker && MC.syncPickerField) {
      try { MC.syncPickerField(field, el.value); } catch (e) { /* ignore */ }
    }
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  }

  const set = (name, value) => setCtrl($el(name), value);

  // 通用差异回写：把旧指令中变化位置的 token 匹配到值相同的表单控件
  function genericDiff(prev, next, used, issues) {
    const form = root(); if (!form) return;
    const ctrls = Array.from(form.querySelectorAll('[name]')).map(el => ({
      el, name: el.getAttribute('name'), value: String(el.value == null ? '' : el.value),
      kind: el.type || el.tagName.toLowerCase(), tag: el.tagName
    }));
    const taken = new Set();
    const lim = Math.max(prev.length, next.length);
    for (let i = 1; i < lim; i++) {
      if (used && used.has(i)) continue;
      const a = prev[i] || '', b = next[i] || '';
      if (a === b) continue;
      // B6：新增的 token（原命令对应位置为空）不能拿去匹配任意空控件（如 custom_name）
      if (!a) {
        issues.push('第 ' + i + ' 段「' + b + '」找不到对应表单项，修改可能无法执行');
        continue;
      }
      let cand = ctrls.find(c => !taken.has(c.el) && c.kind !== 'checkbox' && c.kind !== 'hidden' && c.value.trim() === a) ||
        ctrls.find(c => !taken.has(c.el) && c.kind !== 'checkbox' && c.kind !== 'hidden' && normId(c.value) === normId(a));
      if (!cand) cand = ctrls.find(c => !taken.has(c.el) && c.kind === 'hidden' && c.value.trim() === a) ||
        ctrls.find(c => !taken.has(c.el) && c.kind === 'hidden' && normId(c.value) === normId(a));
      if (cand) {
        taken.add(cand.el);
        if (!setCtrl(cand.el, b)) issues.push('值「' + b + '」无法填入表单项「' + cand.name + '」，修改可能无法执行');
        continue;
      }
      const ta = ctrls.find(c => !taken.has(c.el) && c.tag === 'TEXTAREA' && /^[{[]/.test(b));
      if (ta) { taken.add(ta.el); setCtrl(ta.el, b); continue; }
      issues.push('第 ' + i + ' 段「' + (b || '（缺失）') + '」找不到对应表单项，修改可能无法执行');
    }
  }

  // ── /give 专用解析 ──
  const KNOWN_NBT = new Set([
    'Enchantments', 'StoredEnchantments', 'ench', 'enchantments', 'stored_enchantments',
    'display', 'custom_name', 'customName', 'lore', 'Unbreakable', 'unbreakable', 'damage',
    'Potion', 'potion_contents', 'CustomModelData', 'custom_model_data', 'item_model', 'dyed_color',
    'attribute_modifiers', 'repair_cost'
  ]);

  function resetGiveNbt() {
    ['raw', 'name', 'lore', 'cmdLegacy', 'cmdFloats', 'cmdStrings', 'itemModel', 'potion', 'damage'].forEach(n => set(n, ''));
    ['useDye', 'unbreakable', 'forceEnch'].forEach(n => set(n, false));
    set('dyeColor', '#ff5555');
    set('enchType', 'enchantments');
    const form = root(); if (!form) return;
    const enchList = form.querySelector('#ench-rows'); if (enchList) enchList.innerHTML = '';
    const attrList = form.querySelector('#attr-rows'); if (attrList) attrList.innerHTML = '';
    ['name', 'lore'].forEach(n => setFmtState(n, [], 0, false));
  }

  function parseGive(next, ctx) {
    const pid = ctx.pid, used = new Set(), issues = [];
    resetGiveNbt();
    const V = MC.versions;
    if (!V.atLeast(pid, 'legacy-1.7')) {
      if (next.length >= 2) set('target', next[1]);
      if (next.length >= 3) {
        const id = normId(next[2]);
        const ok = (MC.pickerRows('legacy_item') || []).some(r => String(r[0]) === id);
        if (!ok) issues.push('当前版本不存在编号物品 ' + id + '，修改可能无法执行');
        set('legacyItem', id);
      }
      if (next.length >= 4) set('count', next[3]);
      [1, 2, 3].forEach(i => used.add(i));
      return { used, issues, complete: true };
    }
    if (next.length < 3) { issues.push('指令缺少物品参数，修改可能无法执行'); return { used, issues, complete: false }; }
    used.add(1); used.add(2);
    set('target', next[1]);

    let itemTok = next[2], count = next[3] || '', suffix = '';
    if (V.isLegacy(pid)) {
      // 1.7.2–1.12.2：give <player> <item> <count> [damage] [NBT]
      // 第 3、4、5 段统一由本解析器负责，避免删掉 NBT 后 genericDiff 误报缺失段
      used.add(3); used.add(4); used.add(5);
      if (next[5] !== undefined) suffix = next.slice(5).join(' ');
    } else {
      // 1.13+：give <target> <item[NBT|组件]> [count]
      if (next[3] !== undefined) used.add(3);
      const m = /^((?:minecraft:)?[a-z0-9_.-]+)([\{\[].*)?$/i.exec(itemTok);
      if (m) { itemTok = m[1]; suffix = m[2] || ''; }
    }

    const bare = normId(itemTok);
    if (V.isLegacy(pid)) {
      const numRows = MC.pickerRows('legacy_item') || [];
      const nameRows = MC.pickerRows('item') || [];
      if (/^\d+$/.test(bare)) {
        const ok = numRows.some(r => String(r[0]) === bare);
        if (!ok) issues.push('当前版本不存在编号物品 ' + bare + '，修改可能无法执行');
        set('idMode', 'num');
        set('legacyItem', bare);
      } else if ((MC.LEGACY_NAME_TO_ID || {})[bare] && nameRows.some(r => normId(r[0]) === bare)) {
        set('idMode', 'name');
        set('item', 'minecraft:' + bare);
        set('legacyItem', MC.LEGACY_NAME_TO_ID[bare]);
      } else {
        issues.push((/^\d+$/.test(bare) ? '当前版本不存在编号物品 ' : '当前版本不存在物品 minecraft:') + bare + '，修改可能无法执行');
      }
    } else {
      const exists = (MC.pickerRows('item') || []).some(r => normId(r[0]) === bare);
      if (!exists) issues.push('当前版本不存在物品 minecraft:' + bare + '，修改可能无法执行');
      set('item', 'minecraft:' + bare);
    }
    set('count', count || '1');

    if (!suffix) {
      set('raw', '');
      return { used, issues, complete: true };
    }
    // 解析 NBT / 数据组件到表单字段
    let body = suffix.trim();
    const isComp = body.startsWith('[') && body.endsWith(']');
    const isNbt = body.startsWith('{') && body.endsWith('}');
    if (!isComp && !isNbt) { set('raw', body); return { used, issues, complete: false }; }
    body = body.slice(1, -1);
    const entries = splitTop(body, isComp ? ',' : ',').map(part => splitFirst(part, isComp ? '=' : ':')).filter(p => p[0]);
    let complete = true;
    const enchRows = [];
    let enchStored = false;

    entries.forEach(([rawKey, val]) => {
      const key = unquote(rawKey).replace(/^"/, '');
      if (!KNOWN_NBT.has(key)) { complete = false; return; }
      if (/^(Enchantments|StoredEnchantments|ench|enchantments|stored_enchantments)$/.test(key)) {
        if (/StoredEnchantments|stored_enchantments/.test(key)) {
          enchStored = true;
          set('enchType', 'stored_enchantments');
          if (!V.isLegacy(pid) && !V.before(pid, '1.20.5')) set('forceEnch', true);
        }
        // 解析 [{id:...,lvl:...}] 或 {sharpness:5}
        let list = [];
        // B1：映射式 {sharpness:5} 要剥花括号，不能沿用剥方括号的 listStr
        const listStr = val.startsWith('{') ? val.replace(/^\{|\}$/g, '') : val.replace(/^\[|\]$/g, '');
        const stripSuffix = x => String(x == null ? '' : x).trim().replace(/[sSbBlLfFdD]$/, '');
        if (val.startsWith('[')) {
          list = splitTop(listStr, ',').map(item => {
            const inner = item.replace(/^\{|\}$/g, '');
            const parts = splitTop(inner, ',').map(p => splitFirst(p, ':'));
            const idp = parts.find(p => p[0] === 'id'), lvlp = parts.find(p => p[0] === 'lvl');
            // B2：旧版 NBT 的 16s / 5s 带 SNBT 数值类型后缀
            return { id: idp ? unquote(idp[1]) : '', lvl: lvlp ? (Number(stripSuffix(unquote(lvlp[1]))) || 1) : 1 };
          }).filter(x => x.id);
        } else if (val.startsWith('{')) {
          list = splitTop(listStr, ',').map(p => {
            const [k, l] = splitFirst(p, ':');
            return { id: unquote(k), lvl: Number(stripSuffix(unquote(l))) || 1 };
          }).filter(x => x.id);
        }
        list.forEach(e => {
          let id = unquote(e.id).replace(/^minecraft:/, '');
          // B2：仅对纯数字 id 剥后缀，避免误伤 thorns 等以 s 结尾的附魔名
          const numId = stripSuffix(id);
          if (V.isLegacy(pid) && /^\d+$/.test(numId)) {
            const rev = {};
            Object.keys(MC.ENCH_NUM || {}).forEach(k => { rev[MC.ENCH_NUM[k]] = k; });
            id = rev[Number(numId)] || numId;
          }
          enchRows.push({ id: id ? 'minecraft:' + id : '', lvl: e.lvl });
        });
        return;
      }
      const applyLore = raw => {
        const parts = splitTop(String(raw).replace(/^\[|\]$/g, ''), ',').map(compToSpec);
        if (parts.some(p => !p)) { complete = false; return; }
        set('lore', parts.map(p => p.text).join('\n'));
        setFmtState('lore', partsToSegments(parts, '\n'), 0, false);
        if (parts.some(p => p.complex)) complete = false;
      };
      if (key === 'display') {
        const inner = val.replace(/^\{|\}$/g, '');
        splitTop(inner, ',').map(p => splitFirst(p, ':')).forEach(([k, v]) => {
          const kk = unquote(k);
          if (kk === 'Name') {
            const p = compToSpec(v);
            if (p) { set('name', p.text); setFmtState('name', p.segments, 0, false); if (p.complex) complete = false; }
            else complete = false;
          } else if (kk === 'Lore') applyLore(v);
          else if (kk === 'color') {
            set('useDye', true);
            set('dyeColor', MC._rows.colorInt(String(unquote(v))) ? '#' + Number(unquote(v)).toString(16).padStart(6, '0') : '#ff5555');
          }
        });
        return;
      }
      if (key === 'custom_name' || key === 'customName') {
        const p = compToSpec(val);
        if (p) { set('name', p.text); setFmtState('name', p.segments, 0, false); if (p.complex) complete = false; }
        else complete = false;
        return;
      }
      if (key === 'lore') { applyLore(val); return; }
      if (key === 'Unbreakable' || key === 'unbreakable') { set('unbreakable', /^(1|true|1b|\{\})$/i.test(val)); return; }
      if (key === 'damage') { set('damage', unquote(val)); return; }
      if (key === 'Potion') { set('potion', unquote(val).replace(/^minecraft:/, '')); return; }
      if (key === 'potion_contents') {
        const m = /potion:\s*'?(?:minecraft:)?([a-z0-9_]+)'?/.exec(val);
        if (m) set('potion', m[1]); else complete = false;
        return;
      }
      if (key === 'CustomModelData') { set('cmdLegacy', unquote(val)); return; }
      if (key === 'custom_model_data') {
        const m = /floats:\[([^\]]*)\]/.exec(val), s = /strings:\[([^\]]*)\]/.exec(val);
        if (m || s) { set('cmdFloats', m ? m[1] : ''); set('cmdStrings', s ? s[1] : ''); }
        else set('cmdLegacy', unquote(val));
        return;
      }
      if (key === 'item_model') { set('itemModel', unquote(val)); return; }
      if (key === 'dyed_color') {
        set('useDye', true);
        const m = /^'?#?([0-9a-fA-F]{6})'?$/.exec(val) || /^(\d+)$/.exec(val);
        if (m && m[1].length === 6) set('dyeColor', '#' + m[1]);
        else if (m && m[1]) set('dyeColor', '#' + Number(m[1]).toString(16).padStart(6, '0'));
        return;
      }
      if (key === 'attribute_modifiers') { complete = false; return; }
      if (key === 'repair_cost') return;
    });

    // 重建附魔行
    const enchList = root() && root().querySelector('#ench-rows');
    if (enchList && MC._rows && MC._rows.enchRow) {
      enchList.innerHTML = enchRows.map(e => MC._rows.enchRow(e.id, e.lvl)).join('');
      if (MC.bindPickers) MC.bindPickers(enchList);
      enchList.dispatchEvent(new Event('input', { bubbles: true }));
      enchList.dispatchEvent(new Event('change', { bubbles: true }));
    } else if (enchRows.length) complete = false;
    if (enchStored && V.atLeast(pid, '1.20.5')) set('enchType', 'stored_enchantments');

    // 无法完全识别的 NBT / 组件放进高级覆盖框保真，避免静默丢失
    if (complete) set('raw', '');
    else set('raw', suffix);
    return { used, issues, complete };
  }

  // 其他带调色盘字段的命令：把编辑后的文本组件同步回纯文本输入框与调色盘状态
  const FMT_FIELD = {
    tellraw: ['text'], title: ['text'], summon: ['name'], itemmodel: ['name'],
    book: ['customName', 'pages'], sign: ['line1', 'line2', 'line3', 'line4']
  };

  function syncTextComponents(next, ctx, used) {
    const fields = FMT_FIELD[ctx.cmdId] || [];
    if (!fields.length || !root()) return;
    const hasFmt = n => !!root().querySelector('[data-fmt-state="' + n + '"]');
    const put = (name, p, offset = 0) => {
      if (!fields.includes(name) || !hasFmt(name) || !p) return false;
      set(name, p.text);
      setFmtState(name, p.segments, offset, false);
      return true;
    };
    next.forEach((tok, i) => {
      if (i === 0 || used.has(i) || !/[{\[]/.test(tok)) return;
      const direct = compToSpec(tok);
      if (direct) {
        const name = fields.find(f => f !== 'pages' && $el(f) && String($el(f).value) === direct.text) ||
          (fields.length === 1 ? fields[0] : null);
        if (name && put(name, direct)) used.add(i);
        return;
      }
      const inner = tok.replace(/^['"]?[{[]/, '').replace(/[\]}]['"]?$/, '');
      let hit = false;
      splitTop(inner, ',').map(p => splitFirst(p, ':')).forEach(([k, v]) => {
        const key = unquote(k).replace(/^"|"$/g, '');
        if ((key === 'CustomName' || key === 'custom_name' || key === 'Name') && fields.includes('name')) {
          if (put('name', compToSpec(v))) hit = true;
        } else if (/^Text[1-4]$/.test(key) && fields.includes('line' + key[4])) {
          if (put('line' + key[4], compToSpec(v))) hit = true;
        } else if (key === 'messages' && /^\[/.test(v) && ctx.cmdId === 'sign') {
          splitTop(v.replace(/^\[|\]$/g, ''), ',').forEach((part, idx) => {
            if (put('line' + (idx + 1), compToSpec(part))) hit = true;
          });
        } else if (key === 'pages' && /^\[/.test(v) && fields.includes('pages')) {
          const first = splitTop(v.replace(/^\[|\]$/g, ''), ',')[0];
          const p = compToSpec(first || '');
          if (p) { set('pages', p.text); setFmtState('pages', p.segments, 0, false); hit = true; }
        } else if (key === 'lore' && /^\[/.test(v) && fields.includes('lore')) {
          const parts = splitTop(v.replace(/^\[|\]$/g, ''), ',').map(compToSpec);
          if (parts.length && parts.every(Boolean)) {
            set('lore', parts.map(p => p.text).join('\n'));
            setFmtState('lore', partsToSegments(parts, '\n'), 0, false);
            hit = true;
          }
        }
      });
      if (hit) used.add(i);
    });
  }

  const parsers = { give: parseGive };

  function apply(raw, ctx) {
    const text = String(raw == null ? '' : raw).trim();
    const next = tokenize(text);
    if (!next.length) return { ok: false, reason: '指令为空，修改可能无法执行' };
    const prev = tokenize(ctx.prevCmd || '');
    if (prev.length && prev[0].toLowerCase() !== next[0].toLowerCase())
      return { ok: false, reason: '指令类型与当前表单不一致（不是 /' + ctx.cmdId + '），修改可能无法执行' };

    const issues = [], used = new Set();
    let fullyParsed = false;
    const parser = parsers[ctx.cmdId];
    if (parser) {
      const r = parser(next, ctx) || {};
      (r.used || []).forEach(i => used.add(i));
      (r.issues || []).forEach(x => issues.push(x));
      fullyParsed = !!r.complete;
    }
    syncTextComponents(next, ctx, used);
    genericDiff(prev, next, used, issues);

    if (MC.App && MC.App.rebuild) MC.App.rebuild();
    const out = (MC.App && MC.App.lastCmd) || '';
    if (!fullyParsed && normCmd(out) !== normCmd(text) && !issues.length)
      issues.push('修改未完全同步到表单，可能无法执行');
    return { ok: issues.length === 0, reason: issues[0] || '', detail: issues.join('；') };
  }

  MC.Reverse = { tokenize, normCmd, compToSpec, setFmtState, syncTextComponents, apply, setCtrl };
})();
