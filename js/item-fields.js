/* 物品专属字段：按所选物品动态列出其可改属性（组件 / 旧版 NBT）。
   容器类（潜影盒、收纳袋）只做一层内容编辑：列出容器内物品，不递归编辑其数值。
   字段定义见 js/item-nbt.js（来源：Minecraft Wiki）。 */
(function () {
  const MC = window.MC, F = MC.F, V = MC.versions, C = MC.C;
  const esc = F.esc;


  // ── 旧版（1.20.5 前）NBT 标签映射 ──
  // 1.13 – 1.20.4：{tag:{...}}；1.8 – 1.12：{tag:{...}}；1.7 及更早无物品 NBT
  // 这里只映射语义明确、格式稳定的标签。
  // 旧版可写的字段（组件 → 旧版标签）
  // 旧版 NBT：每个组件映射到其外层标签（已由 1.16.5 / 1.12.2 官方服务端验证）
  const LEGACY_FIELD_TAGS = {
    food: { wrap: 'Food', fields: { nutrition: 'nutrition', saturation: 'saturation' } },
    charged_projectiles: { wrap: 'ChargedProjectiles', list: true },
    container: { wrap: 'BlockEntityTag', itemList: 'Items' },
    bundle_contents: { wrap: 'BundleContents', list: true },
    damage: { flat: { damage: 'Damage' } },
    max_stack_size: {},
  };

  // 已知的数值范围约束（来自服务端实测）
  const RANGE = { speed_multiplier: [0, 1] };

  // 字段范围：数据自带 range > 内置 RANGE 表
  function fieldRange(f) {
    if (f && Array.isArray(f.range) && f.range.length === 2 && isFinite(f.range[0]) && isFinite(f.range[1])) return f.range;
    if (f && RANGE[f.k]) return RANGE[f.k];
    return null;
  }

  function isEn() { return !!(MC.I18n && MC.I18n.lang === 'en'); }
  function labelOf(x) { return isEn() ? (x.en || x.label) : x.label; }
  function noteOf(x) { return isEn() ? (x.noteEn || x.note) : x.note; }

  function normId(v) { return String(v == null ? '' : v).trim().replace(/^minecraft:/, ''); }

  // 物品 → 所属分组
  function groupOf(itemId) {
    const reg = MC.ITEM_NBT || {};
    const id = normId(itemId);
    const groups = reg.groups || {};
    for (const gid of Object.keys(groups)) {
      if (groups[gid].items.indexOf(id) >= 0) return gid;
    }
    return null;
  }

  // 该物品可用的组件定义（分组专属 + 通用）
  // 组件是否在当前版本可用（按组件引入版本过滤）
  function compAvailable(pid, def) {
    if (!def || !def.since) return true;
    if (!pid) return true;
    try { return V.atLeast(pid, def.since); } catch (e) { return true; }
  }

  // 是否处于「数据组件」时代（1.20.5+）。此前用旧版 NBT 标签。
  function isLegacyItemVersion(pid) {
    if (!pid) return false;
    try { return V.before(pid, '1.20.5'); } catch (e) { return false; }
  }

  function compsFor(itemId, pid) {
    const reg = MC.ITEM_NBT || {};
    const groups = reg.groups || {}, generic = reg.generic || {};
    const gid = groupOf(itemId);
    const out = [];
    // 旧版（1.20.5 前）：不按组件版本过滤，而是只保留有旧版 NBT 标签映射的组件
    const legacyMode = isLegacyItemVersion(pid);
    const legacyOk = cid => !legacyMode || !!LEGACY_FIELD_TAGS[cid];
    if (gid && groups[gid]) {
      const g = groups[gid];
      (g.components || []).forEach(cid => {
        const def = g.compDefs && g.compDefs[cid];
        if (def && legacyOk(cid) && (legacyMode || compAvailable(pid, def))) out.push(Object.assign({ id: cid, group: gid }, def));
      });
    }
    // 通用组件：只补充分组里没有的，避免同一组件重复出现
    Object.keys(generic).forEach(cid => {
      const def = generic[cid];
      if (legacyOk(cid) && (legacyMode || compAvailable(pid, def)) && !out.some(c => c.id === cid)) out.push(Object.assign({ id: cid, group: null }, def));
    });
    return out;
  }

  function enumOptions(f) {
    const vals = f.values || [];
    const cn = f.cn || {};
    return vals.map(v => ({ v, l: (cn[v] && !isEn()) ? cn[v] + ' · ' + v : v }));
  }

  // 单字段控件
  function fieldHtml(f, name, hideLabel) {
    let ctrl = '';
    if (f.type === 'bool') {
      ctrl = `<label class="switch-row"><span class="switch"><input type="checkbox" name="${name}"><span class="switch-track"></span></span></label>`;
    } else if (f.type === 'enum') {
      const os = enumOptions(f).map(o => `<option value="${esc(o.v)}">${esc(o.l)}</option>`).join('');
      ctrl = `<div class="select-wrap"><select class="inp" name="${name}"><option value="">默认</option>${os}</select></div>`;
    } else if (f.type === 'int') {
      const rng = fieldRange(f);
      const a = rng ? ` min="${rng[0]}" max="${rng[1]}"` : '';
      ctrl = `<input type="number" class="inp mono" name="${name}" step="1" inputmode="numeric" data-int="1"${a}>`;
    } else if (f.type === 'float') {
      const rng = fieldRange(f);
      const a = rng ? ` min="${rng[0]}" max="${rng[1]}"` : '';
      ctrl = `<input type="number" class="inp mono" name="${name}" step="0.01" inputmode="decimal"${a}>`;
    } else if (f.type === 'snbt') {
      ctrl = `<input type="text" class="inp mono" name="${name}" placeholder="如 {a:1} 或 [I;0,0,0,0]" autocomplete="off">`;
    } else {
      ctrl = `<input type="text" class="inp mono" name="${name}" autocomplete="off">`;
    }
    const since = f.since ? `<span class="mini-badge">${esc(f.since)}+</span>` : '';
    const btn = `<button type="button" class="entf-more" data-entf-more="${esc(name)}" aria-expanded="false" title="${isEn() ? 'Details' : '查看说明'}" aria-label="${isEn() ? 'Details' : '查看说明'}">&gt;</button>`;
    const detail = `<div class="entf-note" id="entfn_${esc(name)}" hidden><div class="entf-note-in"><p>${esc(noteOf(f))}</p><p class="entf-meta"><code>${esc(f.k)}</code> · ${esc(f.type)}${f.since ? ' · ' + esc(f.since) + (isEn() ? '+' : ' 起可用') : ''}</p></div></div>`;
    return `<div class="entf-item${hideLabel ? ' entf-no-label' : ''}" data-entf-item="${esc(name)}">` +
      `<div class="entf-head">${hideLabel ? '' : `<span class="entf-label">${esc(labelOf(f))}</span>`}${since}${btn}</div>` +
      ctrl + detail + `</div>`;
  }

  // 容器内容行（一层：物品 ID + 数量）
  function containerRow(idx) {
    return `<div class="entf-cont-row" data-cont-row>` +
      `<div class="entf-cont-cell"><span>${isEn() ? 'Item ID' : '物品 ID'}</span>` +
      `<input type="text" class="inp mono" data-cont-id placeholder="minecraft:stone" autocomplete="off"></div>` +
      `<div class="entf-cont-cell"><span>${isEn() ? 'Count' : '数量'}</span>` +
      `<input type="number" class="inp mono" data-cont-count value="1" min="1" max="99" step="1"></div>` +
      `<button type="button" class="icon-btn dyn-del" data-cont-del title="${isEn() ? 'Remove' : '删除'}">×</button></div>`;
  }

  function containerHtml(compId, rows) {
    const n = rows || 1;
    let body = '';
    for (let i = 0; i < n; i++) body += containerRow(i);
    return `<div class="entf-group"><div class="entf-group-t">${isEn() ? 'Contents (one level only)' : '容器内容（仅一层）'}</div>` +
      `<div class="entf-cont" data-cont-list="${esc(compId)}">${body}</div>` +
      `<div class="dyn-actions"><button type="button" class="btn ghost small" data-cont-add="${esc(compId)}">${MC.icon ? MC.icon('plus', 14) : '+'} ${isEn() ? 'Add item' : '添加物品'}</button></div>` +
      `<div class="entf-note" style="margin-top:6px"><div class="entf-note-in"><p>${isEn() ? 'Only one level: each entry is an item ID plus a count. Nested container contents cannot be edited here.' : '只做一层：每条为物品 ID 加数量，容器内的物品不再递归编辑其数值，避免无限嵌套。'}</p></div></div>` +
      `</div>`;
  }

  // 组件区块
  function compHtml(c, contRows, skipCont) {
    const title = isEn() ? c.en : c.label;
    const since = c.since ? `<span class="mini-badge">${esc(c.since)}+</span>` : '';
    const btn = `<button type="button" class="entf-more" data-entf-more="c_${esc(c.id)}" aria-expanded="false" title="${isEn() ? 'Details' : '查看说明'}" aria-label="${isEn() ? 'Details' : '查看说明'}">&gt;</button>`;
    const detail = `<div class="entf-note" id="entfn_c_${esc(c.id)}" hidden><div class="entf-note-in"><p>${esc(noteOf(c))}</p><p class="entf-meta"><code>${esc(c.id)}</code>${c.since ? ' · ' + esc(c.since) + (isEn() ? '+' : ' 起可用') : ''}</p></div></div>`;
    let body = '';
    if (c.id === 'container' || c.id === 'bundle_contents') {
      body = skipCont ? '' : containerHtml(c.id, contRows);
    } else if (c.fields && c.fields.length) {
      // 只有一个字段时，组件标题已说明含义，不必再重复字段名
      const fields = c.fields.length === 1 ? [] : c.fields;
      body = fields.length
        ? `<div class="entf-grid">` + fields.map(f => fieldHtml(f, 'itf_' + c.id + '_' + f.k)).join('') + `</div>`
        : fieldHtml(c.fields[0], 'itf_' + c.id + '_' + c.fields[0].k, true);
    } else {
      body = `<div class="entf-empty">${isEn() ? 'This component has no editable sub-fields.' : '该组件没有可单独配置的子字段。'}</div>`;
    }
    return `<div class="entf-group" data-comp="${esc(c.id)}">` +
      `<div class="entf-head entf-comp-head"><span class="entf-label">${esc(title)}</span>${since}${btn}</div>` +
      detail + body + `</div>`;
  }

  function panelHtml(pid, itemId) {
    const comps = compsFor(itemId, pid);
    if (!comps.length) return '';
    const gid = groupOf(itemId);
    const reg = MC.ITEM_NBT || {};
    const g = gid && reg.groups ? reg.groups[gid] : null;
    const head = g ? `<div class="entf-note" style="margin-bottom:2px"><div class="entf-note-in"><p>${isEn() ? 'Category' : '物品分类'}：${esc(labelOf(g))}</p></div></div>` : '';
    // 容器内容编辑器只出现一次：潜影盒用 container，收纳袋用 bundle_contents
    let contShown = false;
    return head + comps.map(c => {
      let skip = false;
      if (c.id === 'container' || c.id === 'bundle_contents') {
        if (contShown) skip = true; else contShown = true;
      }
      return compHtml(c, 1, skip);
    }).join('');
  }

  // 读取容器内容行
  function readContainer(root, compId) {
    const list = root.querySelector('[data-cont-list="' + compId + '"]');
    if (!list) return [];
    return Array.from(list.querySelectorAll('[data-cont-row]')).map(r => ({
      id: (r.querySelector('[data-cont-id]') || {}).value || '',
      count: Math.max(1, Math.floor(Number((r.querySelector('[data-cont-count]') || {}).value) || 1))
    })).filter(x => normId(x.id));
  }

  // 数值字段截断：把越界输入收回到字段合法范围
  function clampField(f, v) {
    const n = Number(v);
    if (!Number.isFinite(n)) return null;
    const r = fieldRange(f);
    if (!r) return n;
    return Math.min(r[1], Math.max(r[0], n));
  }

  // 把「物品堆栈」类字段的裸物品 ID 规范成 {id:...,count:1}；已是 compound/list 的原样返回
  function normalizeStack(pid, v) {
    const t = String(v == null ? '' : v).trim();
    if (!t) return null;
    if (t.startsWith('{') || t.startsWith('[')) return t;
    // 去掉外层引号（'minecraft:egg' / "minecraft:egg"）
    let id = t.replace(/^['"]+|['"]+$/g, '').trim();
    if (!id) return null;
    if (id.indexOf(':') < 0) id = 'minecraft:' + id;
    return `{id:${C.snbt(pid, id)},count:1}`;
  }

  // 生成 SNBT / 组件值
  function buildCompValue(pid, comp, root) {
    const cid = comp.id;
    if (cid === 'container' || cid === 'bundle_contents') {
      const rows = readContainer(root, cid);
      if (!rows.length) return null;
      const items = rows.map(r => {
        const id = normId(r.id);
        const name = id.indexOf(':') >= 0 ? id : 'minecraft:' + id;
        return pid && V.atLeast(pid, '1.20.5')
          ? `{id:${C.snbt(pid, name)},count:${r.count}}`
          : `{id:${C.snbt(pid, name)},Count:${r.count}b}`;
      });
      return '[' + items.join(',') + ']';
    }
    // list 型组件：值本身就是列表，不包 compound
    const LIST_COMPS = { charged_projectiles: 1, container: 1, bundle_contents: 1 };
    if (LIST_COMPS[cid]) {
      const el = root.querySelector('[name="itf_' + cid + '_' + cid + '"]');
      if (!el) return null;
      const v = String(el.value == null ? '' : el.value).trim();
      if (!v) return null;
      return v.startsWith('[') ? v : '[' + v + ']';
    }
    // 单值组件（组件值 = 一个直接量，不包 compound）：如 max_stack_size=64、rarity:'epic'、damage=5
    if (comp.scalar && comp.fields && comp.fields.length === 1) {
      const f = comp.fields[0];
      const el = root.querySelector('[name="itf_' + cid + '_' + f.k + '"]');
      if (!el) return null;
      if (f.type === 'bool') return el.checked ? '1b' : null;
      const v = String(el.value == null ? '' : el.value).trim();
      if (!v) return null;
      if (f.type === 'int') { const n = clampField(f, v); return n === null ? null : String(Math.round(n)); }
      if (f.type === 'float') { const n = clampField(f, v); return n === null ? null : n + 'f'; }
      if (f.type === 'enum') return C.snbt(pid, v);
      if (f.type === 'snbt') {
        // use_remainder 的值是一个 ItemStack；裸写 minecraft:egg 会被服务端判为 Malformed
        // （组件把裸 token 当成 id 去解析，得到 minecraft:minecraft）。这里自动包成 {id:...,count:1}。
        if (cid === 'use_remainder') return normalizeStack(pid, v);
        return v;
      }
      return C.snbt(pid, v);
    }
    const parts = [];
    (comp.fields || []).forEach(f => {
      const el = root.querySelector('[name="itf_' + cid + '_' + f.k + '"]');
      if (!el) return;
      if (f.type === 'bool') { if (el.checked) parts.push(f.k + ':1b'); return; }
      const v = String(el.value == null ? '' : el.value).trim();
      if (!v) return;
      if (f.type === 'int') {
        const n = clampField(f, v); if (n === null) return;
        parts.push(f.k + ':' + Math.round(n));
      } else if (f.type === 'float') {
        const n = clampField(f, v); if (n === null) return;
        parts.push(f.k + ':' + n + 'f');
      } else if (f.type === 'enum') {
        parts.push(f.k + ':' + C.snbt(pid, v));
      } else if (f.type === 'snbt') {
        parts.push(f.k + ':' + v);
      } else {
        parts.push(f.k + ':' + C.snbt(pid, v));
      }
    });
    if (!parts.length) return null;
    // 1.21+ 的 tool 组件必须带 rules 键，否则服务端报 No key rules
    if (cid === 'tool' && !parts.some(x => x.indexOf('rules:') === 0)) parts.push('rules:[]');
    return '{' + parts.join(',') + '}';
  }

  // 生成该物品的组件串（1.20.5+ 形式：comp=value）
  function buildComponents(pid, itemId, root) {
    const comps = compsFor(itemId, pid);
    let parts = [];
    comps.forEach(c => {
      const v = buildCompValue(pid, c, root);
      if (v === null) return;
      parts.push(c.id + '=' + v);
    });
    // 可损耗物品（钻石剑等）不能带 max_stack_size：服务端报
    // 「Item cannot be both damageable and stackable」，所以对耐久物品丢弃它
    const durable = !!(MC.DURABLE_ITEMS && MC.DURABLE_ITEMS.has(normId(itemId)));
    if (durable) parts = parts.filter(x => x.indexOf('max_stack_size=') !== 0);
    // 普通物品：max_stack_size 与 damage 互斥（同时给 damage 时以堆叠优先，去掉 damage）
    const hasStack = parts.some(x => x.indexOf('max_stack_size=') === 0);
    const hasDamage = parts.some(x => x.indexOf('damage=') === 0);
    if (hasStack && hasDamage) return parts.filter(x => x.indexOf('damage=') !== 0);
    return parts;
  }


  // ── 旧版（1.20.5 前）NBT 生成 ──
  // 返回 {tag: '...'} 形式的 SNBT 片段（不含外层花括号），没有可写内容时返回空串。
  function buildLegacyNbt(pid, itemId, root) {
    const comps = compsFor(itemId, pid);
    const parts = [];
    const used = {};
    comps.forEach(c => {
      const map = LEGACY_FIELD_TAGS[c.id];
      if (!map) return;
      // 容器内容 / 收纳袋 / 弩装填：列表型
      if (map.itemList || map.list) {
        let items = [];
        if (map.itemList) {
          const rows = readContainer(root, c.id);
          items = rows.map(r => {
            const id = normId(r.id);
            const name = id.indexOf(':') >= 0 ? id : 'minecraft:' + id;
            return `{id:${C.snbt(pid, name)},Count:${r.count}b,Slot:${rows.indexOf(r)}b}`;
          });
        } else {
          const el = root.querySelector('[name="itf_' + c.id + '_' + c.id + '"]');
          const v = el ? String(el.value || '').trim() : '';
          if (v) items = [v.startsWith('[') ? v : '[' + v + ']'];
        }
        if (!items.length) return;
        const key = map.wrap;
        if (used[key]) return;
        const body = map.itemList ? `[${items.join(',')}]` : (items[0] || '[]');
        parts.push(`${key}:${body}`);
        used[key] = 1;
        return;
      }
      // wrap 型（Food 等）：字段合并进一个复合标签
      if (map.wrap && map.fields) {
        if (used[map.wrap]) return;
        const inner = [];
        (c.fields || []).forEach(f => {
          const key = map.fields[f.k];
          if (!key) return;
          const el = root.querySelector('[name="itf_' + c.id + '_' + f.k + '"]');
          if (!el) return;
          if (f.type === 'bool') { if (el.checked) inner.push(`${key}:1b`); return; }
          const v = String(el.value == null ? '' : el.value).trim();
          if (!v) return;
          if (f.type === 'int') { const n = clampField(f, v); if (n !== null) inner.push(`${key}:${Math.round(n)}`); }
          else if (f.type === 'float') { const n = clampField(f, v); if (n !== null) inner.push(`${key}:${n}f`); }
          else inner.push(`${key}:${C.snbt(pid, v)}`);
        });
        if (inner.length) { parts.push(`${map.wrap}:{${inner.join(',')}}`); used[map.wrap] = 1; }
        return;
      }
      // flat 型（Damage）
      if (map.flat) {
        (c.fields || []).forEach(f => {
          const key = map.flat[f.k];
          if (!key) return;
          if (used[key]) return;
          const el = root.querySelector('[name="itf_' + c.id + '_' + f.k + '"]');
          if (!el) return;
          const v = String(el.value == null ? '' : el.value).trim();
          if (!v) return;
          if (f.type === 'int') { const n = clampField(f, v); if (n !== null) { parts.push(`${key}:${Math.round(n)}`); used[key] = 1; } }
          else if (f.type === 'float') { const n = clampField(f, v); if (n !== null) { parts.push(`${key}:${n}f`); used[key] = 1; } }
        });
        return;
      }
    });
    return parts.join(',');
  }

  function refresh(rootEl, pid, itemId) {
    const box = rootEl.querySelector('#itf-box');
    if (!box) return;
    const html = panelHtml(pid, itemId);
    box.innerHTML = html || `<div class="entf-empty">${isEn() ? 'This item has no item-specific fields in this version.' : '该物品在此版本没有物品专属字段。'}</div>`;
    box.classList.toggle('is-empty', !html);
  }

  function bind(rootEl) {
    if (!rootEl || rootEl.dataset.itfBound === '1') return;
    rootEl.dataset.itfBound = '1';
    rootEl.addEventListener('click', e => {
      const btn = e.target.closest('[data-entf-more]');
      if (btn) {
        const name = btn.dataset.entfMore;
        const note = rootEl.querySelector('#entfn_' + name);
        if (note) {
          const open = note.hasAttribute('hidden');
          if (open) note.removeAttribute('hidden'); else note.setAttribute('hidden', '');
          btn.setAttribute('aria-expanded', open ? 'true' : 'false');
          btn.classList.toggle('active', open);
        }
        return;
      }
      // 添加容器物品行
      const add = e.target.closest('[data-cont-add]');
      if (add) {
        const cid = add.dataset.contAdd;
        const list = rootEl.querySelector('[data-cont-list="' + cid + '"]');
        if (list) {
          list.insertAdjacentHTML('beforeend', containerRow(0));
          // 只触发指令重算，不重绘面板（否则已填内容会丢失）
          add.dispatchEvent(new CustomEvent('itf-change', { bubbles: true, detail: { keepPanel: true } }));
        }
        return;
      }
      // 删除容器物品行
      const del = e.target.closest('[data-cont-del]');
      if (del) {
        const row = del.closest('[data-cont-row]');
        if (row) {
          row.remove();
          del.dispatchEvent(new CustomEvent('itf-change', { bubbles: true, detail: { keepPanel: true } }));
        }
      }
    });
  }

  MC.ItemFields = { groupOf, compsFor, panelHtml, buildComponents, buildCompValue, buildLegacyNbt, refresh, bind, normId };
})();
