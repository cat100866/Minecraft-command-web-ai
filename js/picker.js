/* 通用滑动选择器：中文名 / 英文名 / 英文 ID 搜索，分块渲染 + 滚动加载更多 ------------- */
(function () {
  const MC = window.MC = window.MC || {};
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const KIND_TITLE = { item: '物品', legacy_item: '编号物品', block: '方块', entity: '实体', effect: '状态效果', enchant: '附魔', attribute: '属性', potion: '药水', particle: '粒子', biome: '群系', damage: '伤害类型', structure: '结构', sound: '音效', dialog: '对话框', slot: '槽位' };
  const KIND_ICON = { item: 'sword', legacy_item: 'box', block: 'block', entity: 'creeper', effect: 'spark', enchant: 'book', attribute: 'heart', potion: 'flask', particle: 'spark', biome: 'globe', damage: 'zap', structure: 'frame', sound: 'megaphone', dialog: 'chat', slot: 'package' };
  const kmOf = k => (MC.kindMeta && MC.kindMeta[k]) || null;
  const kindTitle = k => { const m = kmOf(k); return m ? m.title : (KIND_TITLE[k] || '选项'); };
  const kindIcon = k => { const m = kmOf(k); return m ? m.icon : (KIND_ICON[k] || 'box'); };

  let ov, modal, listEl, searchEl, titleEl, metaEl, footEl, sentinel, emptyEl, clearBtn;
  const S = { kind: '', rows: [], filtered: [], rendered: 0, sel: -1, onPick: null, optional: false, io: null, returnFocus: null };
  const CHUNK = 80;
  // 所有注册表类选择项都按当前版本过滤；上下文过滤（如 give 按物品过滤附魔）由表单设置
  MC.PickerFilters = MC.PickerFilters || {};
  MC.PickerContext = MC.PickerContext || {};
  const VERSIONED_KINDS = () => Object.keys(MC.OPTION_SINCE || {}).concat(['item', 'legacy_item', 'block', 'potion', 'attribute']);

  function verTag() {
    const st = MC.App && MC.App.state;
    if (!st || !VERSIONED_KINDS().includes(S.kind)) return '';
    const v = st.release || st.pid;
    return v ? ` · ${v} 可用` : '';
  }
  function metaText() {
    const ctx = MC.PickerContext[S.kind] || '';
    const km = kmOf(S.kind);
    const short = km && km.short ? km.short : kindTitle(S.kind);
    return `共 ${S.rows.length.toLocaleString()} 个可选${short}${verTag()}${ctx ? ' · ' + ctx : ''}`;
  }

  function build() {
    ov = document.createElement('div'); ov.className = 'picker-overlay hidden'; ov.id = 'picker-overlay';
    ov.innerHTML =
      `<div class="picker-modal" role="dialog" aria-modal="true" aria-labelledby="picker-title">` +
      `<div class="picker-head"><div class="ph-title"><span class="ph-icon" id="picker-icon"></span><div><h3 id="picker-title">选择</h3><p id="picker-meta"></p></div></div>` +
      `<button type="button" class="icon-btn picker-close" data-picker-close aria-label="关闭">${MC.icon('close', 20)}</button></div>` +
      `<div class="picker-search"><span class="ps-icon">${MC.icon('search', 18)}</span><input id="picker-search" type="search" autocomplete="off" spellcheck="false" placeholder="搜索中文名、英文名或英文 ID…"><kbd>Esc</kbd></div>` +
      `<div class="picker-hint" id="picker-hint">↑ ↓ 选择 · Enter 确认 · 支持中文 / 英文 / ID 模糊搜索</div>` +
      `<div class="picker-list" id="picker-list" role="listbox"></div>` +
      `<div class="picker-foot" id="picker-foot"></div>` +
      `<div class="picker-empty hidden" id="picker-empty">${MC.icon('search', 26)}<div><strong>没有找到匹配的选项</strong><span>换一个关键词试试，例如中文名“钻石剑”或英文 ID“diamond_sword”。</span></div></div>` +
      `</div>`;
    document.body.appendChild(ov);
    modal = ov.querySelector('.picker-modal'); listEl = ov.querySelector('#picker-list'); searchEl = ov.querySelector('#picker-search');
    titleEl = ov.querySelector('#picker-title'); metaEl = ov.querySelector('#picker-meta'); footEl = ov.querySelector('#picker-foot');
    emptyEl = ov.querySelector('#picker-empty'); sentinel = document.createElement('div'); sentinel.className = 'picker-sentinel';
    ov.addEventListener('mousedown', e => { if (e.target === ov) close(); });
    ov.querySelector('[data-picker-close]').addEventListener('click', close);
    searchEl.addEventListener('input', () => { clearTimeout(S._t); S._t = setTimeout(applyFilter, 60); });
    searchEl.addEventListener('keydown', onSearchKey);
    listEl.addEventListener('click', e => { const row = e.target.closest('.picker-row'); if (!row) return; const i = Number(row.dataset.i); choose(S.filtered[i]); });
    listEl.addEventListener('mousemove', e => { const row = e.target.closest('.picker-row'); if (row && Number(row.dataset.i) !== S.sel) { setSel(Number(row.dataset.i), false); } });
  }

  function open(kind, opts = {}) {
    if (!ov) build();
    S.kind = kind; S.onPick = opts.onPick || null; S.optional = !!opts.optional; S.sel = -1; S.rendered = 0;
    const filter = opts.filter || MC.PickerFilters[kind] || null;
    const baseRows = MC.pickerRows(kind) || [];
    S.rows = filter ? baseRows.filter(filter) : baseRows;
    S.returnFocus = document.activeElement;
    const km = kmOf(kind);
    titleEl.textContent = (opts.title || (km ? km.title : ('选择' + kindTitle(kind))));
    ov.querySelector('#picker-icon').innerHTML = MC.icon(kindIcon(kind), 18);
    metaEl.textContent = metaText();
    const cur = MC.normId(opts.value || '');
    searchEl.value = '';
    clearBtn = null;
    if (S.optional) {
      clearBtn = document.createElement('button'); clearBtn.type = 'button'; clearBtn.className = 'picker-clear';
      clearBtn.innerHTML = `${MC.icon('unban', 16)} 清除选择（留空）`;
      clearBtn.addEventListener('click', () => finish(''));
      footEl.innerHTML = ''; footEl.appendChild(clearBtn);
      footEl.classList.remove('hidden');
    } else { footEl.innerHTML = ''; footEl.classList.add('hidden'); }
    applyFilter(cur);
    ov.classList.remove('hidden'); document.body.classList.add('picker-open');
    requestAnimationFrame(() => { ov.classList.add('show'); searchEl.focus({ preventScroll: true }); });
  }
  function close() {
    if (!ov) return;
    ov.classList.remove('show'); document.body.classList.remove('picker-open');
    setTimeout(() => ov.classList.add('hidden'), 140);
    if (S.io) { S.io.disconnect(); S.io = null; }
    if (S.returnFocus && S.returnFocus.focus) { try { S.returnFocus.focus({ preventScroll: true }); } catch (e) { /* ignore */ } }
  }
  function finish(raw) {
    const cb = S.onPick; close(); if (cb) cb(raw);
  }
  function choose(row) { if (!row) return; const km = kmOf(S.kind); if (km) return finish(km.value ? km.value(row[0]) : ('minecraft:' + row[0])); finish(S.kind === 'legacy_item' ? String(row[0]) : 'minecraft:' + row[0]); }

  function applyFilter(currentRaw) {
    const q = searchEl.value.trim().toLowerCase();
    const cur = currentRaw !== undefined ? currentRaw : MC.normId(S._current || '');
    if (currentRaw !== undefined) S._current = currentRaw;
    let rows = S.rows;
    if (q) {
      const terms = q.split(/\s+/).filter(Boolean);
      const scored = [];
      for (let i = 0; i < rows.length; i++) {
        const r = rows[i]; const id = String(r[0]).toLowerCase(), zh = String(r[1] || '').toLowerCase(), en = String(r[2] || '').toLowerCase();
        const ns = S.kind === 'legacy_item' ? String(r[4] || '').toLowerCase() : '';
        let ok = true, score = 0;
        for (const t of terms) {
          let s = 0;
          if (id === t || zh === t || en === t || (ns && ns === t)) s = 100;
          else if (id.startsWith(t) || zh.startsWith(t) || en.startsWith(t) || (ns && ns.startsWith(t))) s = 70;
          else if (id.indexOf(t) >= 0 || zh.indexOf(t) >= 0 || en.indexOf(t) >= 0 || (ns && ns.indexOf(t) >= 0)) s = 40;
          else if (t.length >= 2 && (id.replace(/_/g, '').indexOf(t.replace(/_/g, '')) >= 0)) s = 20;
          if (!s) { ok = false; break; }
          score += s;
        }
        if (ok) scored.push([score, i, r]);
      }
      scored.sort((a, b) => b[0] - a[0] || a[1] - b[1]);
      S.filtered = scored.map(x => x[2]);
    } else {
      S.filtered = rows;
    }
    S.rendered = 0; S.sel = -1; S._current = cur;
    listEl.innerHTML = ''; listEl.scrollTop = 0;
    emptyEl.classList.toggle('hidden', S.filtered.length > 0);
    if (q) metaEl.textContent = `“${searchEl.value.trim()}” 匹配 ${S.filtered.length.toLocaleString()} / ${S.rows.length.toLocaleString()} 项`;
    else metaEl.textContent = metaText();
    renderMore();
    // 定位到当前值
    if (!q && cur) {
      const curBare = cur.replace(/^minecraft:/, '');
      const idx = S.filtered.findIndex(r => String(r[0]) === cur || (kmOf(S.kind) && String(r[0]) === curBare));
      if (idx >= 0) {
        while (S.rendered <= idx + 20 && S.rendered < S.filtered.length) renderMore(true);
        const el = listEl.querySelector(`.picker-row[data-i="${idx}"]`);
        if (el) { setSel(idx, false); requestAnimationFrame(() => el.scrollIntoView({ block: 'center' })); }
      }
    }
    if (!S.io) {
      S.io = new IntersectionObserver(entries => { if (entries.some(e => e.isIntersecting)) renderMore(); }, { root: listEl, rootMargin: '240px' });
    }
    S.io.disconnect(); if (listEl.lastElementChild !== sentinel) listEl.appendChild(sentinel); S.io.observe(sentinel);
  }
  function renderMore(silent) {
    if (S.rendered >= S.filtered.length) return;
    const km = kmOf(S.kind);
    const end = Math.min(S.filtered.length, S.rendered + CHUNK);
    const html = [];
    for (let i = S.rendered; i < end; i++) {
      const r = S.filtered[i], raw = String(r[0]);
      if (km) {
        const enMode = !!(MC.I18n && MC.I18n.lang === 'en');
        const zhName = r[1] || r[2] || raw, enName = r[2] || r[1] || raw;
        const mainName = enMode ? (enName || zhName) : (zhName || enName);
        const subName = enMode ? ((zhName && zhName !== enName) ? zhName + ' · ' : '') : ((enName && enName !== zhName) ? enName + ' · ' : '');
        const pref = km.labelPrefix !== undefined ? km.labelPrefix : 'minecraft:';
        const labelId = raw.indexOf(':') >= 0 ? raw : pref + raw;
        const tk = km.tile || 'item';
        html.push(`<button type="button" class="picker-row" role="option" data-i="${i}"><span class="tile tile-${tk}">${MC.tileHtml(tk, raw)}</span>` +
          `<span class="pr-main"><span class="pr-zh">${esc(mainName)}</span><span class="pr-en">${esc(subName)}${esc(labelId)}</span></span></button>`);
        continue;
      }
      if (S.kind === 'legacy_item') {
        const enMode = !!(MC.I18n && MC.I18n.lang === 'en');
        const zh = enMode ? (r[2] || r[1] || raw) : (r[1] || r[2] || raw);
        const sub = enMode ? ((r[1] && r[1] !== zh ? r[1] + ' · ' : '') + '#' + raw + ' · ' + (r[4] || '')) :
          ('#' + raw + ' · ' + (r[4] || ''));
        const sinceRaw = MC.pickerSince ? MC.pickerSince(S.kind, r) : (typeof r[3] === 'string' ? r[3] : '');
        const since = sinceRaw ? `<span class="pr-since">${esc(sinceRaw)}+</span>` : '';
        html.push(`<button type="button" class="picker-row" role="option" data-i="${i}"><span class="tile tile-item">${MC.tileHtml('item', r[4] || raw)}</span>` +
          `<span class="pr-main"><span class="pr-zh">${esc(zh)}</span><span class="pr-en">${esc(sub)}</span></span>${since}</button>`);
        continue;
      }
      const isSound = S.kind === 'sound';
      const enMode = !!(MC.I18n && MC.I18n.lang === 'en');
      const pretty = raw.replace(/[_\/]+/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
      let zh = S.kind === 'damage' ? pretty : (isSound || S.kind === 'particle' ? (r[2] || raw) : (r[1] || r[2] || raw));
      const en = r[2] || '';
      let enLine = S.kind === 'damage' ? (en ? '死亡消息：' + en : '') : (en && en !== zh ? en + ' · ' : '');
      if (enMode) {
        // 英文界面：主名称用英文名，副标题保留中文名与 ID（双语对照）
        if (S.kind === 'damage') { zh = pretty; enLine = en ? 'Death message: ' + en + ' · ' : ''; }
        else {
          const enName = r[2] || r[1] || raw;
          const zhName = r[1] || '';
          enLine = (zhName && zhName !== enName ? zhName + ' · ' : '');
          zh = enName;
        }
      }
      const sinceRaw = MC.pickerSince ? MC.pickerSince(S.kind, r) : (typeof r[3] === 'string' ? r[3] : '');
      const since = sinceRaw ? `<span class="pr-since">${esc(sinceRaw)}+</span>` : '';
      html.push(`<button type="button" class="picker-row" role="option" data-i="${i}"><span class="tile tile-${S.kind}">${MC.tileHtml(S.kind, raw)}</span>` +
        `<span class="pr-main"><span class="pr-zh">${esc(zh)}</span><span class="pr-en">${esc(enLine)}${esc(isSound || S.kind === 'particle' ? '' : 'minecraft:')}${esc(raw)}</span></span>${since}</button>`);
    }
    S.rendered = end;
    if (listEl.lastElementChild === sentinel) sentinel.remove();
    listEl.insertAdjacentHTML('beforeend', html.join(''));
    if (S.rendered < S.filtered.length) listEl.appendChild(sentinel);
  }
  function setSel(i, scroll) {
    const rows = listEl.querySelectorAll('.picker-row');
    rows.forEach(el => el.classList.toggle('sel', Number(el.dataset.i) === i));
    S.sel = i;
    if (i >= 0) { while (S.rendered <= i && S.rendered < S.filtered.length) renderMore(true); }
    if (scroll) { const el = listEl.querySelector(`.picker-row[data-i="${i}"]`); if (el) el.scrollIntoView({ block: 'nearest' }); }
  }
  function onSearchKey(e) {
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault(); if (!S.filtered.length) return;
      let n = S.sel + (e.key === 'ArrowDown' ? 1 : -1);
      if (n < 0) n = S.filtered.length - 1; if (n >= S.filtered.length) n = 0;
      setSel(n, true);
    } else if (e.key === 'Enter') {
      e.preventDefault(); const i = S.sel >= 0 ? S.sel : 0; if (S.filtered[i]) choose(S.filtered[i]);
    }
  }
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && ov && !ov.classList.contains('hidden')) close(); });

  // 点击页面上任意 .picker-field 的按钮 → 打开对应类别的选择器
  function syncField(field, raw) {
    const kind = field.dataset.picker; const d = MC.Desc(kind, raw, field.dataset.optional === '1');
    const input = field.querySelector('input[type="hidden"]'); if (input) input.value = raw;
    const iconEl = field.querySelector('[data-picker-icon]');
    if (iconEl) {
      const tileKind = kind === 'legacy_item' ? 'item' : kind;
      const tileRaw = kind === 'legacy_item' ? ((MC.LEGACY_ID_TO_NAME || {})[MC.normId(raw)] || MC.normId(raw)) : MC.normId(raw);
      const km = kmOf(kind);
      iconEl.innerHTML = d.empty ? MC.icon(km ? km.icon : (KIND_ICON[kind] || 'box'), 18) : MC.tileHtml(km ? km.tile : tileKind, MC.normId(raw));
    }
    const zhEl = field.querySelector('[data-picker-zh]'); if (zhEl) zhEl.textContent = d.zh;
    const idEl = field.querySelector('[data-picker-id]'); if (idEl) idEl.textContent = d.id;
    field.classList.toggle('is-empty', !!d.empty);
  }
  MC.syncPickerField = syncField;
  document.addEventListener('click', e => {
    // 文本框旁的「选择」按钮：打开对应类别的选择器并回填
    const tbtn = e.target.closest('[data-text-pick]');
    if (tbtn) {
      e.preventDefault();
      const kind = tbtn.dataset.textPick;
      const name = tbtn.dataset.textPickName;
      const input = tbtn.parentElement && tbtn.parentElement.querySelector('input[name="' + name + '"]');
      open(kind, { value: input ? input.value : '', optional: true, onPick(raw) {
        if (!input) return;
        input.value = raw || '';
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
      } });
      return;
    }
    const btn = e.target.closest('[data-picker-open]'); if (!btn) return;
    e.preventDefault();
    const field = btn.closest('.picker-field'); if (!field) return;
    const kind = field.dataset.picker; const input = field.querySelector('input[type="hidden"]');
    open(kind, { value: input ? input.value : '', optional: field.dataset.optional === '1', onPick(raw) {
      syncField(field, raw);
      if (input) {
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
      }
    } });
  });
  MC.Picker = { open, close };
  // 动态插入的行无需重新绑定（全局事件委托）；保留接口供表单 afterRender 调用
  MC.bindPickers = function (scope) {
    if (!scope) return 0;
    Array.from(scope.querySelectorAll('.picker-field')).forEach(f => {
      if (f.dataset.bound === '1') return; f.dataset.bound = '1';
      const input = f.querySelector('input[type="hidden"]');
      if (input && f.dataset.picker) syncField(f, input.value);
    });
    return scope.querySelectorAll('.picker-field').length;
  };
})();
