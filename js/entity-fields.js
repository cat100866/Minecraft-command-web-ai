/* 实体专属 NBT 字段：按所选实体动态列出其专属属性。
   每个字段带可展开的「>」注释，说明该字段的用途。
   字段定义见 js/entity-nbt.js（来源：Minecraft Wiki 各实体页面 Entity data 段）。 */
(function () {
  const MC = window.MC, F = MC.F, V = MC.versions, C = MC.C;
  const esc = F.esc;

  // 当前语言：英文模式下使用数据自带的英文字段名与说明
  function isEn() { return !!(MC.I18n && MC.I18n.lang === 'en'); }
  function labelOf(f) { return isEn() ? (f.en || f.label) : f.label; }
  function noteOf(f) { return isEn() ? (f.noteEn || f.note) : f.note; }

  // 字段范围：数据自带 range
  function rangeOf(f) {
    if (f && Array.isArray(f.range) && f.range.length === 2 && isFinite(f.range[0]) && isFinite(f.range[1])) return f.range;
    return null;
  }
  function clampField(f, v) {
    const n = Number(v);
    if (!Number.isFinite(n)) return null;
    const r = rangeOf(f);
    if (!r) return n;
    return Math.min(r[1], Math.max(r[0], n));
  }

  function entKey(id) {
    return String(id || '').replace(/^minecraft:/, '').toLowerCase();
  }

  // 该版本可用的实体专属字段
  function fieldsFor(pid, entityId) {
    const reg = MC.ENTITY_NBT || {};
    const key = entKey(entityId);
    const rec = reg[key];
    if (!rec) return null;
    const out = [];
    rec.fields.forEach(f => {
      // 字段版本晚于当前版本则不显示
      if (f.since && !V.atLeast(pid, f.since)) return;
      out.push(f);
    });
    return out.length ? out : [];
  }

  function enumOptions(f) {
    const vals = f.values || [];
    const cn = f.cn || {};
    return vals.map(v => ({ v, l: (cn[v] && !isEn()) ? cn[v] + ' · ' + v : v }));
  }

  // 单个字段的控件
  function fieldHtml(f, name) {
    const id = 'entf_' + name;
    let ctrl = '';
    if (f.type === 'bool') {
      ctrl = `<label class="switch-row"><span class="switch"><input type="checkbox" name="${name}" id="${id}"><span class="switch-track"></span></span></label>`;
    } else if (f.type === 'enum') {
      const os = enumOptions(f).map(o => `<option value="${esc(o.v)}">${esc(o.l)}</option>`).join('');
      ctrl = `<div class="select-wrap"><select class="inp" name="${name}" id="${id}"><option value="">默认</option>${os}</select></div>`;
    } else if (f.type === 'int') {
      const r = rangeOf(f);
      ctrl = `<input type="number" class="inp mono" name="${name}" id="${id}" step="1" inputmode="numeric" data-int="1"${r ? ` min="${r[0]}" max="${r[1]}"` : ''}>`;
    } else if (f.type === 'float') {
      const r = rangeOf(f);
      ctrl = `<input type="number" class="inp mono" name="${name}" id="${id}" step="0.01" inputmode="decimal"${r ? ` min="${r[0]}" max="${r[1]}"` : ''}>`;
    } else if (f.type === 'item') {
      ctrl = `<input type="text" class="inp mono" name="${name}" id="${id}" placeholder="minecraft:stone" autocomplete="off">`;
    } else if (f.type === 'block') {
      ctrl = `<input type="text" class="inp mono" name="${name}" id="${id}" placeholder="minecraft:stone 或 {id:...,properties:{...}}" autocomplete="off">`;
    } else if (f.type === 'snbt') {
      ctrl = `<input type="text" class="inp mono" name="${name}" id="${id}" placeholder="如 [I;1,2,3]" autocomplete="off">`;
    } else {
      ctrl = `<input type="text" class="inp mono" name="${name}" id="${id}" autocomplete="off">`;
    }
    const since = f.since ? `<span class="mini-badge">${esc(f.since)}+</span>` : '';
    // 可展开注释：> 按钮
    const noteBtn = `<button type="button" class="entf-more" data-entf-more="${esc(name)}" aria-expanded="false" title="${isEn() ? 'Details' : '查看说明'}" aria-label="${isEn() ? 'Details' : '查看说明'}">&gt;</button>`;
    const detail = `<div class="entf-note" id="entfn_${esc(name)}" hidden><div class="entf-note-in"><p>${esc(noteOf(f))}</p><p class="entf-meta"><code>${esc(f.k)}</code> · ${esc(f.type)}${f.since ? ' · ' + esc(f.since) + (isEn() ? '+' : ' 起可用') : ''}</p></div></div>`;
    return `<div class="entf-item" data-entf-item="${esc(name)}">` +
      `<div class="entf-head"><span class="entf-label">${esc(labelOf(f))}</span>${since}${noteBtn}</div>` +
      ctrl + detail + `</div>`;
  }

  function panelHtml(pid, entityId) {
    const fields = fieldsFor(pid, entityId);
    if (!fields) return '';
    if (!fields.length) {
      return `<div class="entf-empty">该实体在此版本没有可单独配置的专属字段。</div>`;
    }
    const groups = groupFields(fields);
    return groups.map(g => {
      const items = g.fields.map((f, i) => fieldHtml(f, 'entf_' + g.key + '_' + f.k)).join('');
      return `<div class="entf-group"><div class="entf-group-t">${esc(g.title)}</div><div class="entf-grid">${items}</div></div>`;
    }).join('');
  }

  // 字段分组：按类型分大类
  function groupFields(fields) {
    const buckets = { text: [], enum: [], bool: [], num: [], comp: [] };
    fields.forEach(f => {
      if (f.type === 'bool') buckets.bool.push(f);
      else if (f.type === 'enum') buckets.enum.push(f);
      else if (f.type === 'int' || f.type === 'float') buckets.num.push(f);
      else if (f.type === 'snbt' || f.type === 'item' || f.type === 'block') buckets.comp.push(f);
      else buckets.text.push(f);
    });
    const en = isEn();
    const defs = [
      { key: 'text', title: en ? 'Text and appearance' : '文本与外观', list: buckets.text },
      { key: 'enum', title: en ? 'Variants and options' : '变种与选项', list: buckets.enum },
      { key: 'bool', title: en ? 'Boolean flags' : '开关标记', list: buckets.bool },
      { key: 'num', title: en ? 'Numeric values' : '数值参数', list: buckets.num },
      { key: 'comp', title: en ? 'Items and compound data' : '物品与复合数据', list: buckets.comp }
    ];
    const gs = defs.filter(d => d.list.length).map(d => ({ key: d.key, title: d.title, fields: d.list }));
    gs.forEach(g => g.fields.forEach(f => { f._grp = g.key; }));
    return gs;
  }

  // 生成 NBT 片段
  function buildNbt(pid, entityId) {
    const fields = fieldsFor(pid, entityId);
    if (!fields || !fields.length) return '';
    const root = MC.form.root();
    if (!root) return '';
    const out = [];
    fields.forEach(f => {
      // 控件名与 panelHtml 的命名规则一致：entf_<group>_<key>
      const name = 'entf_' + (f._grp || 'x') + '_' + f.k;
      const el = root.querySelector('[name="' + name + '"]');
      if (!el) return;
      if (f.type === 'bool') {
        if (el.checked) out.push(`${f.k}:1b`);
        return;
      }
      const v = String(el.value == null ? '' : el.value).trim();
      if (!v) return;
      if (f.type === 'int') {
        const n = clampField(f, v);
        if (n === null) return;
        out.push(`${f.k}:${Math.round(n)}`);
      } else if (f.type === 'float') {
        const n = clampField(f, v);
        if (n === null) return;
        out.push(`${f.k}:${n}f`);
      } else if (f.type === 'enum') {
        out.push(`${f.k}:${C.snbt(pid, v)}`);
      } else if (f.type === 'item') {
        out.push(`${f.k}:${C.nbtItem(v, 1, pid)}`);
      } else if (f.type === 'block') {
        out.push(`${f.k}:${blockState(v, pid)}`);
      } else if (f.type === 'snbt') {
        out.push(`${f.k}:${v}`);
      } else {
        out.push(`${f.k}:${C.snbt(pid, v)}`);
      }
    });
    return out.join(',');
  }

  // 方块状态：纯 ID 或 {id:...,properties:{...}}
  function blockState(v, pid) {
    v = String(v || '').trim();
    if (v.startsWith('{')) return v;
    return `{id:${C.snbt(pid, v)}}`;
  }

  // 路径补全面板：列出该实体的专属字段，点击即填入 NBT 路径
  function pathPanelHtml(pid, entityId) {
    const fields = fieldsFor(pid, entityId);
    if (!fields) return '';
    if (!fields.length) return `<div class="entf-empty">${isEn() ? 'This entity has no separately configurable fields in this version.' : '该实体在此版本没有可单独配置的专属字段。'}</div>`;
    const items = fields.map(f => {
      const since = f.since ? `<span class="mini-badge">${esc(f.since)}+</span>` : '';
      const noteBtn = `<button type="button" class="entf-more" data-entf-more="p_${esc(f.k)}" aria-expanded="false" title="${isEn() ? 'Details' : '查看说明'}" aria-label="${isEn() ? 'Details' : '查看说明'}">&gt;</button>`;
      const detail = `<div class="entf-note" id="entfn_p_${esc(f.k)}" hidden><div class="entf-note-in"><p>${esc(noteOf(f))}</p><p class="entf-meta"><code>${esc(f.k)}</code> · ${esc(f.type)}${f.since ? ' · ' + esc(f.since) + (isEn() ? '+' : ' 起可用') : ''}</p></div></div>`;
      return `<div class="entf-item entf-path" data-entf-path="${esc(f.k)}">` +
        `<div class="entf-head"><span class="entf-label">${esc(labelOf(f))}</span>${since}${noteBtn}</div>` +
        `<code class="entf-path-id">${esc(f.k)}</code>` + detail + `</div>`;
    }).join('');
    return `<div class="entf-group"><div class="entf-group-t">${isEn() ? 'Fields usable as a path' : '可填入路径的字段'}</div><div class="entf-grid">${items}</div></div>`;
  }

  function refreshPaths(rootEl, pid, entityId) {
    const box = rootEl.querySelector('#entpath-box');
    if (!box) return;
    const html = pathPanelHtml(pid, entityId);
    box.innerHTML = html || '<div class="entf-empty">该实体在此版本没有专属字段。</div>';
    box.classList.toggle('is-empty', !html);
  }

  // 在表单里插入 / 刷新实体专属字段面板
  function refresh(rootEl, pid, entityId) {
    const box = rootEl.querySelector('#entf-box');
    if (!box) return;
    const html = panelHtml(pid, entityId);
    box.innerHTML = html || '<div class="entf-empty">该实体在此版本没有专属字段。</div>';
    box.classList.toggle('is-empty', !html);
  }

  // 绑定展开注释的交互
  function bind(rootEl) {
    if (!rootEl || rootEl.dataset.entfBound === '1') return;
    rootEl.dataset.entfBound = '1';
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
      // 路径补全：点击字段 → 填入 NBT 路径
      const path = e.target.closest('[data-entf-path]');
      if (path) {
        const input = rootEl.querySelector('[name="path"]');
        if (input) {
          input.value = path.dataset.entfPath;
          input.dispatchEvent(new Event('input', { bubbles: true }));
          input.dispatchEvent(new Event('change', { bubbles: true }));
          input.focus({ preventScroll: true });
        }
      }
    });
  }

  MC.EntFields = { fieldsFor, panelHtml, pathPanelHtml, refreshPaths, buildNbt, refresh, bind, entKey };
})();
