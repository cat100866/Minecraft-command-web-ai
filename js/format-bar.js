/* 原版 § 文本格式工具栏：颜色 / 粗体 / 斜体 / 下划线 / 中划线 / 乱码 ----------------
   工具栏把 § 码写入输入框；生成指令时由 commands.js 的 C.expandCodes 展开为真正的
   文本组件（1.8+ 为 JSON 字符串，1.21.5+ 为结构化 SNBT），因此不依赖客户端是否
   解析 JSON 内的 § 码。1.7.2 告示牌仅纯文本，§ 码直接保留在原版 NBT 中。 */
(function () {
  const MC = window.MC = window.MC || {};
  const HEX = {
    '0':'#000000','1':'#0000aa','2':'#00aa00','3':'#00aaaa','4':'#aa0000','5':'#aa00aa','6':'#ffaa00','7':'#aaaaaa',
    '8':'#555555','9':'#5555ff','a':'#55ff55','b':'#55ffff','c':'#ff5555','d':'#ff55ff','e':'#ffff55','f':'#ffffff'
  };
  const STYLE = { k:'fmt-obf', l:'fmt-b', m:'fmt-s', n:'fmt-u', o:'fmt-i' };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

  // 把含 § 码的文本渲染为网页预览
  function renderText(text) {
    const s = String(text == null ? '' : text);
    let html = '', style = '', color = '', htmlTmp = '';
    const flush = () => {
      if (htmlTmp) {
        html += `<span${style ? ' class="' + style.trim() + '"' : ''}${color ? ' style="color:' + color + '"' : ''}>${esc(htmlTmp)}</span>`;
        htmlTmp = '';
      }
    };
    for (let i = 0; i < s.length; i++) {
      if (s[i] === '§' && i + 1 < s.length) {
        const c = s[i + 1].toLowerCase();
        if (HEX[c]) { flush(); color = HEX[c]; i++; continue; }
        if (STYLE[c]) { flush(); style = (style.replace(/\bfmt-\S+/g, '') + ' ' + STYLE[c]).trim(); i++; continue; }
        if (c === 'r') { flush(); style = ''; color = ''; i++; continue; }
        if (c === 'x') {
          const m = /^§x(§[0-9a-f]§[0-9a-f]§[0-9a-f]§[0-9a-f]§[0-9a-f]§[0-9a-f])/i.exec(s.slice(i));
          if (m) { flush(); color = '#' + m[1].replace(/§/gi, ''); i += 13; continue; }
        }
      }
      htmlTmp += s[i];
    }
    flush();
    return html || '<span class="fmt-preview-empty">—</span>';
  }

  function codeOfHex(hex) {
    const h = String(hex || '').replace('#', '');
    if (!/^[0-9a-fA-F]{6}$/.test(h)) return '';
    return '§x' + h.toLowerCase().split('').map(c => '§' + c).join('');
  }

  // 记住最近一次「包裹选中文字」的范围，便于连续叠加多种格式
  let lastRange = null;
  function resetRange() { lastRange = null; }

  function apply(input, code) {
    if (!input || !code) return;
    const val = String(input.value || '');
    const start = input.selectionStart == null ? val.length : input.selectionStart;
    const end = input.selectionEnd == null ? start : input.selectionEnd;
    const sel = val.slice(start, end);
    let nextVal, pos, range = null;

    if (sel) {
      const insert = code === '§r' ? sel + '§r' : code + sel + '§r';
      nextVal = val.slice(0, start) + insert + val.slice(end);
      pos = start + insert.length;
      if (code !== '§r') range = { input, start: start + code.length, end: start + code.length + sel.length };
    } else if (code !== '§r' && lastRange && lastRange.input === input &&
               lastRange.start >= 0 && lastRange.end <= val.length) {
      // 连续点击样式：把新样式码插到上次选中文本的开头，与已有样式叠加
      nextVal = val.slice(0, lastRange.start) + code + val.slice(lastRange.start);
      pos = lastRange.start + code.length;
      range = { input, start: pos, end: lastRange.end + code.length };
    } else {
      nextVal = val.slice(0, start) + code + val.slice(end);
      pos = start + code.length;
      if (code === '§r') resetRange();
    }

    input.value = nextVal;
    try { input.focus({ preventScroll: true }); input.setSelectionRange(pos, pos); } catch (e) { /* ignore */ }
    lastRange = range;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
    updatePreview(input);
  }

  function updatePreview(input) {
    if (!input || !input.matches('[data-fmt-input]')) return;
    const bar = input.closest('.field').querySelector('[data-fmt-preview]');
    if (!bar) return;
    const body = bar.querySelector('[data-fmt-preview-body]');
    if (body) body.innerHTML = renderText(input.value);
  }

  function bind(root) {
    if (!root || root.dataset.fmtBound === '1') return;
    root.dataset.fmtBound = '1';
    let applying = false;
    // 阻止 mousedown 默认行为，保证点击工具栏时输入框选区不丢失
    root.addEventListener('mousedown', e => {
      if (e.target.closest('[data-fmt-bar] [data-fmt], [data-fmt-bar] .fmt-hex')) e.preventDefault();
    });
    root.addEventListener('click', e => {
      const btn = e.target.closest('[data-fmt]');
      if (!btn || !btn.closest('[data-fmt-bar]')) return;
      const name = btn.dataset.fmtName;
      const input = root.querySelector('[data-fmt-input][name="' + name + '"]');
      applying = true;
      try { apply(input, btn.dataset.fmt); } finally { applying = false; }
    });
    root.addEventListener('input', e => {
      if (e.target.matches('[data-fmt-hex]')) {
        const name = e.target.dataset.fmtHex;
        const input = root.querySelector('[data-fmt-input][name="' + name + '"]');
        applying = true;
        try { apply(input, codeOfHex(e.target.value)); } finally { applying = false; }
        return;
      }
      if (!applying && e.target.matches('[data-fmt-input]')) resetRange();
      updatePreview(e.target);
    });
    root.addEventListener('change', e => updatePreview(e.target));
    root.querySelectorAll('[data-fmt-input]').forEach(updatePreview);
  }

  MC.FormatBar = { bind, renderText, apply, codeOfHex };
})();
