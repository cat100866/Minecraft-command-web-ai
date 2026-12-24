/* 原版文本调色盘：按字符片段着色与加样式 ----------------------------------------
   工具栏维护 { brush, ranges } 两段状态，保存在 [data-fmt-state] 的 JSON 中；
   输入框始终只放纯文本。两种用法：
     1) 选中文字后点颜色/样式 → 只作用于选中片段；
     2) 未选中时点颜色/样式 → 设置当前笔刷，之后输入的文字自动沿用。
   生成指令时由 commands.js 的 F.fmtComponent 把 ranges 切分为文本组件 extra 段：
   1.21.4 及以前写 JSON 字符串组件，1.21.5+ 写结构化 SNBT 组件。
   1.7.2 告示牌不加载此工具栏，保持纯文本 NBT。 */
(function () {
  const MC = window.MC = window.MC || {};
  const STYLES = MC.F.FMT_STYLES;
  const STYLE_CLASS = { bold: 'fmt-b', italic: 'fmt-i', underlined: 'fmt-u', strikethrough: 'fmt-s', obfuscated: 'fmt-obf' };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const F = MC.F;

  function colorHex(color) {
    if (!color) return '';
    if (/^#[0-9a-fA-F]{6}$/.test(color)) return color.toLowerCase();
    const row = F.COLORS.find(c => c[0] === color);
    return row ? row[2] : '';
  }
  const styleKey = spec => JSON.stringify(F.normalizeSpec(spec));

  // 合并相邻且样式完全一致的区间，去掉空样式段
  function mergeRanges(ranges) {
    const sorted = ranges.filter(r => r.e > r.s && Object.keys(F.normalizeSpec(r)).length)
      .map(r => Object.assign({ s: Math.max(0, Math.floor(r.s)), e: Math.max(0, Math.floor(r.e)) }, F.normalizeSpec(r)))
      .sort((a, b) => a.s - b.s || a.e - b.e);
    const out = [];
    sorted.forEach(r => {
      const prev = out[out.length - 1];
      if (prev && prev.e >= r.s && styleKey(prev) === styleKey(r)) prev.e = Math.max(prev.e, r.e);
      else if (!prev || prev.e <= r.s) out.push(r);
      else {
        // 重叠时后者覆盖前者
        if (prev.e > r.s) prev.e = r.s;
        out.push(r);
      }
    });
    return out.filter(r => r.e > r.s);
  }

  // 对 [s, e) 区间应用或取消单个属性，其余区间保持原样式
  function applyAttr(ranges, s, e, key, value) {
    const pts = new Set([s, e]);
    ranges.forEach(r => { pts.add(r.s); pts.add(r.e); });
    const sorted = Array.from(pts).sort((a, b) => a - b);
    const segs = [];
    for (let i = 0; i < sorted.length - 1; i++) {
      const a = sorted[i], b = sorted[i + 1];
      if (b <= a) continue;
      const spec = {};
      ranges.forEach(r => { if (r.s <= a && r.e >= b) Object.assign(spec, F.normalizeSpec(r)); });
      if (a >= s && b <= e) {
        if (value === null || value === undefined) delete spec[key];
        else spec[key] = value;
      }
      segs.push(Object.assign({ s: a, e: b }, spec));
    }
    return mergeRanges(segs);
  }

  function clearAttr(ranges, s, e) {
    return mergeRanges(ranges.map(r => {
      const spec = F.normalizeSpec(r);
      if (r.s < s && r.e > e) return [Object.assign({ s: r.s, e: s }, spec), Object.assign({ s: e, e: r.e })];
      if (r.s >= s && r.e <= e) return [];
      if (r.s < s) return [Object.assign({ s: r.s, e: s }, spec)];
      return [Object.assign({ s: e, e: r.e }, spec)];
    }).reduce((a, b) => a.concat(b), []));
  }

  // 用户输入文本后用公共前缀/后缀定位变更区间，平移区间并按笔刷给新字符着样式
  function rebase(oldText, newText, ranges, brush) {
    let p = 0;
    while (p < oldText.length && p < newText.length && oldText[p] === newText[p]) p++;
    let suf = 0;
    while (suf < oldText.length - p && suf < newText.length - p &&
      oldText[oldText.length - 1 - suf] === newText[newText.length - 1 - suf]) suf++;
    const oldEnd = oldText.length - suf, newEnd = newText.length - suf, delta = newText.length - oldText.length;
    const out = [];
    ranges.forEach(r => {
      if (r.e <= p) { out.push(Object.assign({}, r)); return; }
      if (r.s >= oldEnd) { out.push(Object.assign({}, r, { s: r.s + delta, e: r.e + delta })); return; }
      const spec = F.normalizeSpec(r);
      if (r.s < p) out.push(Object.assign({ s: r.s, e: p }, spec));
      if (r.e > oldEnd) out.push(Object.assign({ s: newEnd, e: r.e + delta }, spec));
    });
    if (newEnd > p) {
      let ins = F.normalizeSpec(brush);
      if (!Object.keys(ins).length) {
        const left = ranges.find(r => r.s < p && r.e >= p);
        const right = ranges.find(r => r.s <= oldEnd && r.e > oldEnd);
        ins = F.normalizeSpec(left || right || {});
      }
      if (Object.keys(ins).length) out.push(Object.assign({ s: p, e: newEnd }, ins));
    }
    return mergeRanges(out);
  }

  function stateInput(name) {
    const form = document.getElementById('form-fields');
    return form ? form.querySelector('[data-fmt-state="' + name + '"]') : null;
  }
  function stateOf(name) { return F.fmtState(name); }

  function renderSegments(segs) {
    if (!segs.some(s => s.text)) return '<span class="fmt-preview-empty">—</span>';
    return segs.map(seg => {
      const st = F.normalizeSpec(seg);
      const cls = STYLES.filter(k => st[k]).map(k => STYLE_CLASS[k]).join(' ');
      const hex = colorHex(st.color);
      const attrs = (cls ? ' class="' + cls + '"' : '') + (hex ? ' style="color:' + hex + '"' : '');
      return `<span${attrs}>${esc(seg.text).replace(/\r?\n/g, '<br>')}</span>`;
    }).join('');
  }

  function syncBar(bar, state, input) {
    if (!bar) return;
    const st = { brush: F.normalizeSpec(state && state.brush), ranges: mergeRanges((state && state.ranges) || []) };
    const hidden = bar.querySelector('[data-fmt-state]');
    if (hidden) {
      hidden.value = JSON.stringify(st);
      if (input) bar.dataset.fmtText = input.value;
    }
    bar.querySelectorAll('[data-fmt-color]').forEach(btn => {
      const key = btn.dataset.fmtColor;
      const on = key ? st.brush.color === key : !st.brush.color;
      btn.classList.toggle('active', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    bar.querySelectorAll('[data-fmt-style]').forEach(btn => {
      const on = !!st.brush[btn.dataset.fmtStyle];
      btn.classList.toggle('active', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    const hex = bar.querySelector('[data-fmt-hex]');
    if (hex && /^#[0-9a-fA-F]{6}$/.test(st.brush.color || '')) hex.value = st.brush.color;
    const body = bar.querySelector('[data-fmt-preview-body]');
    if (body) body.innerHTML = renderSegments(F.fmtSegments(bar.dataset.fmtBar, input ? input.value : ''));
  }

  function setState(name, state, trigger) {
    const hidden = stateInput(name);
    if (!hidden) return null;
    const bar = hidden.closest('[data-fmt-bar]');
    const input = bar && bar.parentElement ? bar.parentElement.querySelector('[data-fmt-input]') : null;
    const st = state === null ? stateOf(name) : state;
    syncBar(bar, st, input);
    if (trigger) {
      hidden.dispatchEvent(new Event('input', { bubbles: true }));
      hidden.dispatchEvent(new Event('change', { bubbles: true }));
    }
    return st;
  }

  // 兼容旧接口：把单个样式 spec 设为笔刷
  function setSpec(name, spec, trigger) {
    const st = stateOf(name);
    st.brush = F.normalizeSpec(spec);
    return setState(name, st, trigger);
  }

  // 反向解析用：把文本组件展平出的相对段写回 ranges
  function setSegments(name, segments, offset, trigger) {
    if (typeof offset === 'boolean') { trigger = offset; offset = 0; }
    const st = stateOf(name), base = Number(offset) || 0;
    const ranges = mergeRanges((segments || []).map(x => Object.assign({
      s: base + Math.floor(Number(x.s) || 0), e: base + Math.floor(Number(x.e) || 0)
    }, F.normalizeSpec(x))));
    return setState(name, { brush: st.brush, ranges }, trigger !== false);
  }

  function updateInput(input) {
    if (!input || !input.matches('[data-fmt-input]')) return;
    const bar = input.closest('.field') && input.closest('.field').querySelector('[data-fmt-bar]');
    if (!bar) return;
    const name = bar.dataset.fmtBar, st = stateOf(name);
    const oldText = bar.dataset.fmtText != null ? bar.dataset.fmtText : input.value;
    st.ranges = rebase(oldText, input.value, st.ranges, st.brush);
    setState(name, st, false);
  }

  function inputOf(bar) {
    return bar && bar.parentElement ? bar.parentElement.querySelector('[data-fmt-input]') : null;
  }
  function selectionOf(input) {
    if (!input || typeof input.selectionStart !== 'number') return null;
    const s = input.selectionStart, e = input.selectionEnd;
    return e > s ? { s, e } : null;
  }

  function bind(root) {
    if (!root || root.dataset.fmtBound === '1') return;
    root.dataset.fmtBound = '1';
    // 阻止按钮抢走输入框焦点，保留选区
    root.addEventListener('mousedown', e => {
      if (e.target.closest('[data-fmt-bar] button')) e.preventDefault();
    });
    root.addEventListener('click', e => {
      const bar = e.target.closest('[data-fmt-bar]');
      if (!bar) return;
      const btn = e.target.closest('button');
      if (!btn) return;
      const name = bar.dataset.fmtBar, st = stateOf(name);
      const input = inputOf(bar), sel = selectionOf(input);
      if (btn.hasAttribute('data-fmt-reset')) {
        if (sel) st.ranges = clearAttr(st.ranges, sel.s, sel.e);
        else { st.brush = {}; st.ranges = []; }
        setState(name, st, true);
        return;
      }
      let key, value;
      if (btn.hasAttribute('data-fmt-color')) {
        key = 'color';
        const color = btn.dataset.fmtColor || null;
        value = (color && st.brush.color === color) ? null : color;
      } else if (btn.hasAttribute('data-fmt-style')) {
        key = btn.dataset.fmtStyle;
        value = st.brush[key] ? null : true;
      } else return;
      if (value === null || value === undefined) delete st.brush[key];
      else st.brush[key] = value;
      if (sel) st.ranges = applyAttr(st.ranges, sel.s, sel.e, key, value);
      setState(name, st, true);
    });
    root.addEventListener('input', e => {
      const t = e.target;
      if (t.matches('[data-fmt-hex]')) {
        const name = t.dataset.fmtHex, st = stateOf(name);
        const bar = root.querySelector('[data-fmt-bar="' + name + '"]');
        const input = inputOf(bar), sel = selectionOf(input);
        st.brush.color = t.value;
        if (sel) st.ranges = applyAttr(st.ranges, sel.s, sel.e, 'color', t.value);
        setState(name, st, true);
        return;
      }
      if (t.matches('[data-fmt-input]')) updateInput(t);
    });
    root.querySelectorAll('[data-fmt-bar]').forEach(bar => {
      const input = inputOf(bar);
      syncBar(bar, stateOf(bar.dataset.fmtBar), input);
    });
  }

  MC.FormatBar = { bind, renderSegments, stateOf, setSpec, setSegments, setState, colorHex, normalize: F.normalizeSpec, mergeRanges, rebase };
})();
