/* 原版文本调色盘：颜色 / 粗体 / 斜体 / 下划线 / 中划线 / 乱码 --------------------
   工具栏只维护状态（保存在 [data-fmt-state] 的 JSON 中），输入框始终只放纯文本。
   生成指令时由 commands.js 的 F.fmtText 直接写入文本组件的 color / bold /
   italic / underlined / strikethrough / obfuscated 字段：
   1.21.4 及以前写 JSON 字符串组件，1.21.5+ 写结构化 SNBT 组件。
   1.7.2 告示牌不加载此工具栏，保持纯文本 NBT。 */
(function () {
  const MC = window.MC = window.MC || {};
  const STYLES = ['bold', 'italic', 'underlined', 'strikethrough', 'obfuscated'];
  const STYLE_CLASS = { bold: 'fmt-b', italic: 'fmt-i', underlined: 'fmt-u', strikethrough: 'fmt-s', obfuscated: 'fmt-obf' };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

  function colorHex(color) {
    if (!color) return '';
    if (/^#[0-9a-fA-F]{6}$/.test(color)) return color.toLowerCase();
    const row = (MC.F && MC.F.COLORS || []).find(c => c[0] === color);
    return row ? row[2] : '';
  }

  // 规范化工具栏状态，防止脏字段进入文本组件
  function normalize(spec) {
    const out = {};
    if (!spec || typeof spec !== 'object') return out;
    const c = spec.color;
    if (typeof c === 'string' && (colorHex(c) || /^#[0-9a-fA-F]{6}$/.test(c))) out.color = c;
    STYLES.forEach(k => { if (spec[k] === true || spec[k] === 1 || spec[k] === '1b') out[k] = true; });
    return out;
  }

  function stateInput(name) {
    const form = document.getElementById('form-fields');
    return form ? form.querySelector('[data-fmt-state="' + name + '"]') : null;
  }

  function specOf(name) {
    const el = stateInput(name);
    if (!el) return {};
    try { return normalize(JSON.parse(el.value || '{}')); } catch (e) { return {}; }
  }

  // 按调色盘状态渲染网页预览
  function renderText(text, spec) {
    const s = String(text == null ? '' : text);
    const st = normalize(spec);
    const cls = STYLES.filter(k => st[k]).map(k => STYLE_CLASS[k]).join(' ');
    const hex = colorHex(st.color);
    const attrs = (cls ? ' class="' + cls + '"' : '') + (hex ? ' style="color:' + hex + '"' : '');
    if (!s.trim()) return '<span class="fmt-preview-empty">—</span>';
    return s.split(/\r?\n/).map(line => `<span${attrs}>${esc(line || ' ')}</span>`).join('<br>');
  }

  function syncBar(bar, spec) {
    if (!bar) return;
    const st = normalize(spec);
    const state = bar.querySelector('[data-fmt-state]');
    if (state) state.value = JSON.stringify(st);
    bar.querySelectorAll('[data-fmt-color]').forEach(btn => {
      const key = btn.dataset.fmtColor;
      const on = key ? st.color === key : !st.color;
      btn.classList.toggle('active', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    bar.querySelectorAll('[data-fmt-style]').forEach(btn => {
      const on = !!st[btn.dataset.fmtStyle];
      btn.classList.toggle('active', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    const hex = bar.querySelector('[data-fmt-hex]');
    if (hex && /^#[0-9a-fA-F]{6}$/.test(st.color || '')) hex.value = st.color;
    const body = bar.querySelector('[data-fmt-preview-body]');
    const input = bar.parentElement && bar.parentElement.querySelector('[data-fmt-input]');
    if (body) body.innerHTML = renderText(input ? input.value : '', st);
  }

  // spec 为 null 时读取当前状态；trigger 为 true 时通知表单重建指令
  function setSpec(name, spec, trigger) {
    const bar = stateInput(name);
    if (!bar) return null;
    const next = spec === null ? specOf(name) : normalize(spec);
    syncBar(bar.closest('[data-fmt-bar]'), next);
    if (trigger) {
      bar.dispatchEvent(new Event('input', { bubbles: true }));
      bar.dispatchEvent(new Event('change', { bubbles: true }));
    }
    return next;
  }

  function updatePreview(rootEl, input) {
    if (!input || !input.matches('[data-fmt-input]')) return;
    const bar = input.closest('.field') && input.closest('.field').querySelector('[data-fmt-bar]');
    if (!bar) return;
    const body = bar.querySelector('[data-fmt-preview-body]');
    if (body) body.innerHTML = renderText(input.value, specOf(input.name));
  }

  function bind(root) {
    if (!root || root.dataset.fmtBound === '1') return;
    root.dataset.fmtBound = '1';
    // 阻止按钮抢走输入框焦点，仅用于不依赖选区的调色盘同样保持焦点稳定
    root.addEventListener('mousedown', e => {
      if (e.target.closest('[data-fmt-bar] button')) e.preventDefault();
    });
    root.addEventListener('click', e => {
      const bar = e.target.closest('[data-fmt-bar]');
      if (!bar) return;
      const name = bar.dataset.fmtBar;
      const btn = e.target.closest('button');
      if (!btn) return;
      const st = specOf(name);
      if (btn.hasAttribute('data-fmt-color')) {
        const color = btn.dataset.fmtColor;
        if (!color) delete st.color;
        else if (st.color === color) delete st.color;
        else st.color = color;
        setSpec(name, st, true);
      } else if (btn.hasAttribute('data-fmt-style')) {
        const key = btn.dataset.fmtStyle;
        if (st[key]) delete st[key]; else st[key] = true;
        setSpec(name, st, true);
      } else if (btn.hasAttribute('data-fmt-reset')) {
        setSpec(name, {}, true);
      }
    });
    root.addEventListener('input', e => {
      const t = e.target;
      if (t.matches('[data-fmt-hex]')) {
        const name = t.dataset.fmtHex;
        const st = specOf(name);
        st.color = t.value;
        setSpec(name, st, true);
        return;
      }
      if (t.matches('[data-fmt-input]')) updatePreview(root, t);
    });
    root.addEventListener('change', e => updatePreview(root, e.target));
    root.querySelectorAll('[data-fmt-bar]').forEach(bar => syncBar(bar, specOf(bar.dataset.fmtBar)));
  }

  MC.FormatBar = { bind, renderText, specOf, setSpec, syncBar, colorHex, normalize };
})();
