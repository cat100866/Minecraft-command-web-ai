/* 中英双语（i18n）引擎：中文为源文案，英文在 DOM 层按词典 + 规则翻译 ----------------
   - 词典在 js/i18n-dict.js（中文原文 → English），本文件只放匹配规则与运行时逻辑。
   - 中文模式下不处理任何节点；英文模式下用 MutationObserver 自动翻译新增/变化的
     文本节点与 placeholder / title / aria-label / alt / optgroup label 属性。
   - 代码块、指令预览、文本域内容不翻译，避免改动命令语法本身。 */
(function () {
  const MC = window.MC = window.MC || {};
  const EN = MC.i18nEn || {};
  const CODEN = MC.i18nCodenames || {};
  const LS_LANG = 'mcgen.lang.v1';
  const I = MC.I18n = { lang: 'zh' };

  try { if (localStorage.getItem(LS_LANG) === 'en') I.lang = 'en'; } catch (e) { /* ignore */ }
  if (I.lang === 'en') document.documentElement.lang = 'en';

  const cjk = /[\u3400-\u9fff]/;
  // 折叠空白后的词典，用于匹配带换行 / 连续空格的占位文案
  const EN_NORM = {};
  Object.keys(EN).forEach(k => { EN_NORM[k.replace(/\s+/g, ' ').trim()] = EN[k]; });

  const TITLE_META = {
    title: 'MC Command Studio · Minecraft Java & Bedrock Edition Command Generator',
    desc: 'Minecraft Java & Bedrock Edition command generator: Java covers all 105 releases from 1.0 to 26.4.1 in 37 version groups, plus Bedrock latest release 26.71 with server-verified syntax, bilingual pickers, and pixel icons.'
  };

  const KIND = {
    '物品': 'items', '方块': 'blocks', '实体': 'entities', '状态效果': 'status effects', '附魔': 'enchantments', '属性': 'attributes',
    '药水': 'potions', '粒子': 'particles', '群系': 'biomes', '伤害类型': 'damage types', '结构': 'structures',
    '音效': 'sounds', '对话框': 'dialogs', '槽位': 'slots', '选项': 'options',
    '物品（基岩版）': 'Bedrock items', '方块（基岩版）': 'Bedrock blocks', '实体（基岩版）': 'Bedrock entities',
    '效果（基岩版）': 'Bedrock effects', '附魔（基岩版）': 'Bedrock enchantments', '群系（基岩版）': 'Bedrock biomes', '结构（基岩版）': 'Bedrock structures'
  };
  const COUNT_KIND = {
    '物品': 'items', '方块': 'blocks', '实体': 'entities', '效果': 'status effects', '附魔': 'enchantments', '属性': 'attributes',
    '粒子': 'particles', '群系': 'biomes', '伤害类型': 'damage types', '结构': 'structures', '音效': 'sounds'
  };
  const SEL = {
    '物品': 'Select Item', '方块': 'Select Block', '实体': 'Select Entity', '状态效果': 'Select Status Effect',
    '附魔': 'Select Enchantment', '属性': 'Select Attribute', '药水': 'Select Potion', '粒子': 'Select Particle',
    '群系': 'Select Biome', '伤害类型': 'Select Damage Type', '结构': 'Select Structure', '音效': 'Select Sound',
    '对话框': 'Select Dialog', '槽位': 'Select Slot', '选项': 'Select Option',
    '编号物品': 'Select Numeric Item'
  };

  function notesEn(str) {
    return String(str || '').split(/[；;]/).map(s => s.trim()).filter(Boolean).map(s => {
      if (/^页面是 HTTPS/.test(s)) return 'the page is HTTPS, so requests to an HTTP address may be blocked as mixed content (same for in-app WebViews)';
      let m = /^页面当前运行在 (.+) 上，127\.0\.0\.1 指向打开页面的这台设备自身，不是运行 AI 服务的电脑$/.exec(s);
      if (m) return 'the page is currently served from ' + m[1] + ', so 127.0.0.1 refers to the device showing the page, not the computer running the AI service';
      return s;
    }).join('; ');
  }

  // ── 动态句式规则（按顺序匹配，命中即返回）────────────────────────────────
  const RULES = [
    [/^连接失败：HTTP (\d+)：API Key 无效、缺失或无权限(.*?)；请填写该服务要求的密钥（不需要密钥的本地接口可留空再试）（仍可直接保存后尝试对话）$/, (m, code, rest) => `Connection failed — HTTP ${code}: invalid, missing or unauthorized API key${rest}; enter the key this service requires (leave blank for local APIs that need none) (you can still save and try chatting)`],
    [/^true · 是$/, 'true · Yes'],
    [/^false · 否$/, 'false · No'],
    [/^回退一步$/, 'Back one step'],
    [/^清空重选$/, 'Clear & restart'],
    [/^速度$/, 'Speed'],
    [/^'\{"text":"破晓"\}'$/, '\'{"text":"Dawn"}\''],
    [/^([\d,]+) 字符$/, '$1 characters'],
    [/^([\d,]+) 条指令与工具 · 均适用于 (.+)$/, '$1 commands & tools · all usable on $2'],
    [/^筛选出 ([\d,]+) \/ ([\d,]+) 条$/, 'Showing $1 / $2'],
    [/^修改可能无法执行：(.*)$/, 'This edit may not work: $1'],
    [/^可直接修改下方指令并同步到上方表单；已按 (.+) 的语法生成$/, 'Edit the command below to sync back to the form; generated with $1 syntax'],
    [/^指令类型与当前表单不一致（不是 \/(.+?)），修改可能无法执行$/, 'Command type does not match this form (not /$1), so this edit may not work'],
    [/^指令为空，修改可能无法执行$/, 'Empty command; this edit may not work'],
    [/^指令缺少物品参数，修改可能无法执行$/, 'Command is missing the item argument; this edit may not work'],
    [/^当前版本不存在物品 (.+?)，修改可能无法执行$/, 'Item $1 does not exist in this version; this edit may not work'],
    [/^第 (\d+) 段「(.+?)」找不到对应表单项，修改可能无法执行$/, 'Segment $1 (\"$2\") has no matching form field; this edit may not work'],
    [/^值「(.+?)」无法填入表单项「(.+?)」，修改可能无法执行$/, 'Value \"$1\" does not fit form field \"$2\"; this edit may not work'],
    [/^修改未完全同步到表单，可能无法执行$/, 'The edit did not fully sync to the form and may not work'],
    [/^解析失败：(.*)$/, 'Parse failed: $1'],
    [/^已按 (.+) 的语法生成，点击右侧复制$/, 'Generated with $1 syntax — click Copy on the right'],
    [/^正在按 (.+) 的语法生成…$/, 'Generating with $1 syntax…'],
    [/^自 (.+) 起$/, 'Since $1'],
    [/^最新 (.+)$/, 'Latest $1'],
    [/^进入 (.+) 的指令生成器$/, 'Open the generator for $1'],
    [/^共 ([\d,]+) 个可选(.+)$/, (m, n, tail) => {
      const parts = tail.split(' · ');
      const en = KIND[parts[0]] || parts[0] || 'options';
      if (parts.length > 1) {
        const v = parts[1].replace(/\s*可用$/, '');
        return `${n} ${en} available · ${v}`;
      }
      return `${n} ${en}`;
    }],
    [/^([\d,]+) 种(.+)$/, (m, n, k) => `${n} ${COUNT_KIND[k] || k}`],
    [/^([\d,]+) 种物品$/, '$1 items'],
    [/^([\d,]+) 个 Java 正式版，一个都不少$/, '$1 Java releases — not a single one missing'],
    [/^但物品 · ([\d,]+) 方块 · ([\d,]+) 实体$/, 'Items · $1 blocks · $2 entities'],
    [/^物品 · ([\d,]+) 方块 · ([\d,]+) 实体$/, 'Items · $1 blocks · $2 entities'],
    [/^· 覆盖 Minecraft Java Edition (.+) 全部 ([\d,]+) 个正式版$/, '· Covers all $2 releases of Minecraft Java Edition $1'],
    [/^支持中文名、English Name 与物品 ID 搜索；当前版本可用 ([\d,]+) 件物品（已按版本过滤）。$/, 'Search by Chinese name, English name or item ID; $1 items available in this version (filtered by version).'],
    [/^按中文名、英文名、编号或旧版 ID 搜索；当前版本可用 ([\d,]+) 个编号物品。$/, 'Search by Chinese name, English name, number or legacy ID; $1 numeric items available in this version.'],
    [/^\+(\d+) (新指令|指令|能力)$/, (m, n, what) => `+${n} ${what === '新指令' ? 'new commands' : what === '指令' ? 'commands' : 'features'}`],
    [/^已连接 · (.+)$/, 'Connected · $1'],
    [/^分组：(.+)$/, 'Group: $1'],
    [/^“(.+)” 匹配 ([\d,]+) \/ ([\d,]+) 项$/, '“$1” matched $2 / $3'],
    [/^选择(.+)$/, (m, k) => SEL[k] || null],
    [/^参数 (.+)$/, 'Parameter $1'],
    [/^第 (\d+) 行$/, 'Line $1'],
    [/^死亡消息模板：(.*)$/, 'Death message template: $1'],
    [/^死亡消息：(.*)$/, 'Death message: $1'],
    [/^已复制：(.*)$/, 'Copied: $1'],
    [/^✓ 语法通过：(.*)$/, '✓ Syntax accepted: $1'],
    [/^✗ 语法被拒绝：(.*)$/, '✗ Syntax rejected: $1'],
    [/^无法连接验证服务：(.*)$/, 'Cannot reach validation service: $1'],
    [/^连接失败：(.*)$/, 'Connection failed: $1'],
    [/^正在请求 (.+) \/models …$/, 'Requesting $1/models …'],
    [/^连接成功（该服务需要 \/v1 前缀，已自动把 Base URL 补全为 (.+?)，记得保存）$/, 'Connected (this service needs the /v1 prefix; Base URL was completed to $1 — remember to save)'],
    [/^连接成功，接口可用模型 (\d+) 个$/, 'Connected — $1 models available'],
    [/^接口返回 HTTP (\d+)：(.*)$/, 'API returned HTTP $1: $2'],
    [/^Base URL 格式无效：(.+)$/, 'Invalid Base URL: $1'],
    [/^当前 Base URL 解析为 (.+) 地址；相对路径 \/ai 需要页面通过 http\(s\) 打开（用 server\/local_hub\.py 托管后再访问）$/, 'The current Base URL resolves to a $1 address; the relative path /ai requires the page served over http(s) (host it with server/local_hub.py first)'],
    [/^HTTP (\d+)：API Key 无效、缺失或无权限(.*)；请填写该服务要求的密钥（不需要密钥的本地接口可留空再试）$/, 'HTTP $1: Invalid, missing or unauthorized API Key$2; enter the key this service requires (leave blank for local APIs that do not need one)'],
    [/^接口返回 HTTP (\d+)：(.*)$/, 'API returned HTTP $1: $2'],
    [/^HTTP 404：接口路径不存在，请确认 Base URL 是否需要 \/v1 前缀（例如 http:\/\/127\.0\.0\.1:7863\/v1）(.*)$/, (m, rest) => 'HTTP 404: Endpoint not found — check whether the Base URL needs a /v1 prefix (e.g. http://127.0.0.1:7863/v1)' + (rest ? '; ' + rest.replace(/^；\s*/, '') : '')],
    [/^HTTP (\d+)：(.*)$/, 'HTTP $1: $2'],
    [/^API Key 无效、缺失或无权限（(.*)）；请填写该服务要求的密钥，不需要密钥的本地接口可留空$/, "Invalid, missing or unauthorized API Key ($1); enter the key this service requires — local APIs that don't need one can be left blank"],
    [/^服务可达，但浏览器因跨域（CORS）禁止读取响应（公网隧道只解决连通，不补跨域头）：本地接口需返回 Access-Control-Allow-Origin 并允许 Authorization 头。(?:另：(.+?)。)?解决：用 server\/local_hub\.py 同源代理，Base URL 填 \/ai。$/, (m, notes) => 'The service is reachable, but the browser blocks reading the response due to CORS (a public tunnel only provides connectivity, not CORS headers): the local API must return Access-Control-Allow-Origin and allow the Authorization header.' + (notes ? ' Also: ' + notesEn(notes) + '.' : '') + ' Fix: use the server/local_hub.py same-origin proxy and set Base URL to /ai.'],
    [/^请求未到达服务(?:（(.+?)）)?：请确认 AI 服务已启动、地址和端口正确；手机\/其他设备上 127\.0\.0\.1 指该设备自身；App 内嵌页或 HTTPS 页可能拦截对本机 HTTP 的请求。可改用 server\/local_hub\.py 打印的 http 站点地址打开。$/, (m, notes) => 'The request never reached the service' + (notes ? ' (' + notesEn(notes) + ')' : '') + ': check that the AI service is running and the address/port are correct; on a phone or other device 127.0.0.1 refers to that device itself; in-app WebViews or HTTPS pages may block requests to local HTTP. Open the http site address printed by server/local_hub.py instead.']
  ];

  // 中文代号片段 → 英文（用于「English · 中文」或「English · 中文 · 年份」这类拼接文案）
  const ZH2EN = {};
  Object.keys(CODEN).forEach(k => {
    if (!cjk.test(k)) return;
    k.split(' · ').forEach(p => { if (cjk.test(p)) ZH2EN[p] = CODEN[k]; });
  });

  function codenames(core) {
    const parts = core.split(' · ');
    const out = []; let changed = false;
    for (let p of parts) {
      let t = null;
      if (Object.prototype.hasOwnProperty.call(CODEN, p)) t = CODEN[p];
      else if (Object.prototype.hasOwnProperty.call(EN, p)) t = EN[p];
      else if (Object.prototype.hasOwnProperty.call(ZH2EN, p)) t = ZH2EN[p];
      if (t != null && t !== p) { p = t; changed = true; }
      if (out.length && out[out.length - 1].toLowerCase() === p.toLowerCase()) { changed = true; continue; }
      out.push(p);
    }
    return changed ? out.join(' · ') : null;
  }

  function translateCore(core) {
    if (Object.prototype.hasOwnProperty.call(EN, core)) return EN[core];
    const norm = core.replace(/\s+/g, ' ').trim();
    if (Object.prototype.hasOwnProperty.call(EN_NORM, norm)) return EN_NORM[norm];
    for (const [re, rep] of RULES) {
      re.lastIndex = 0;
      if (re.test(core)) {
        const out = core.replace(re, rep);
        if (out && out !== core) return out;
      }
    }
    return codenames(core);
  }

  function tr(s) {
    if (I.lang !== 'en' || !s || !cjk.test(s)) return s;
    const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(s);
    const core = m[2]; if (!cjk.test(core)) return s;
    const out = translateCore(core);
    return out == null ? s : m[1] + out + m[3];
  }
  I.t = (s) => (I.lang === 'en' ? (tr(String(s)) || s) : s);
  I.tr = tr;

  // ── DOM 翻译 ─────────────────────────────────────────────────────────────
  const SKIP_TAGS = { SCRIPT: 1, STYLE: 1, NOSCRIPT: 1, CODE: 1, PRE: 1, KBD: 1, SAMP: 1, TEXTAREA: 1, TEMPLATE: 1 };
  function skipEl(el) {
    if (!el || el.nodeType !== 1) return false;
    if (SKIP_TAGS[el.tagName]) return true;
    if (el.getAttribute && el.getAttribute('data-no-i18n') != null) return true;
    const cls = el.className;
    if (typeof cls === 'string' && /\b(ai-code|no-i18n)\b/.test(cls)) return true;
    return false;
  }
  function inSkip(el) {
    while (el) { if (skipEl(el)) return true; el = el.parentElement; }
    return false;
  }
  const ATTRS = ['placeholder', 'title', 'aria-label', 'alt'];
  function attrList(el) {
    const out = ATTRS;
    if (el.tagName === 'OPTGROUP') return out.concat(['label']);
    return out;
  }
  function doAttr(el, name) {
    if (!el || el.nodeType !== 1) return;
    // 文本域自身的文本不翻译，但 placeholder 需要翻译
    if (el.tagName === 'TEXTAREA' ? inSkip(el.parentElement) : inSkip(el)) return;
    const v = el.getAttribute(name);
    if (v == null || !cjk.test(v)) return;
    const out = tr(v);
    if (out !== v) el.setAttribute(name, out);
  }
  // 被行内标签拆开的纯标点（如强调词之间的顿号、句号）
  const PUNCT = { '、': ', ', '，': ', ', '。': '. ', '；': '; ', '：': ': ', '（': ' (', '）': ') ', '！': '! ', '？': '? ' };
  function doText(node) {
    if (!node || node.nodeType !== 3) return;
    const v = node.nodeValue; if (!v) return;
    if (I.lang === 'en' && PUNCT[v]) { node.nodeValue = PUNCT[v]; return; }
    if (!cjk.test(v)) return;
    if (inSkip(node.parentElement)) return;
    const out = tr(v);
    if (out !== v) node.nodeValue = out;
  }
  function doAttrs(el) {
    if (!el || el.nodeType !== 1) return;
    if (el.tagName === 'TEXTAREA' ? inSkip(el.parentElement) : inSkip(el)) return;
    for (const a of attrList(el)) doAttr(el, a);
  }
  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) { doText(root); return; }
    if (root.nodeType !== 1 && root.nodeType !== 9 && root.nodeType !== 11) return;
    if (root.nodeType === 1) {
      if (skipEl(root) && root.tagName !== 'TEXTAREA') return;
      doAttrs(root);
    }
    const w = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
      acceptNode(n) {
        if (n.nodeType === 1) return skipEl(n) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_SKIP;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    let n;
    while ((n = w.nextNode())) { if (n.nodeType === 3) doText(n); }
    if (root.nodeType === 1) {
      const els = root.querySelectorAll('[placeholder],[title],[aria-label],[alt],optgroup[label]');
      for (const el of els) doAttrs(el);
    }
  }
  I.apply = walk;

  let mo = null;
  function observe() {
    if (I.lang !== 'en' || !document.body || mo) return;
    mo = new MutationObserver(muts => {
      for (const m of muts) {
        if (m.type === 'childList') { for (const n of m.addedNodes) walk(n); }
        else if (m.type === 'characterData') doText(m.target);
        else if (m.type === 'attributes') doAttr(m.target, m.attributeName);
      }
    });
    mo.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['placeholder', 'title', 'aria-label', 'alt', 'label'] });
  }

  function boot() {
    const btn = document.getElementById('btn-lang');
    if (btn) {
      btn.textContent = I.lang === 'en' ? '中文' : 'EN';
      btn.setAttribute('aria-label', I.lang === 'en' ? 'Switch to Chinese' : 'Switch to English');
      btn.setAttribute('title', I.lang === 'en' ? '切换到中文' : 'Switch to English');
      btn.addEventListener('click', () => setLang(I.lang === 'en' ? 'zh' : 'en'));
    }
    if (I.lang !== 'en') return;
    try { document.title = TITLE_META.title; const m = document.querySelector('meta[name="description"]'); if (m) m.setAttribute('content', TITLE_META.desc); } catch (e) { /* ignore */ }
    walk(document.body);
    observe();
  }
  function setLang(lang) {
    I.lang = lang === 'en' ? 'en' : 'zh';
    try { localStorage.setItem(LS_LANG, I.lang); } catch (e) { /* ignore */ }
    document.documentElement.lang = I.lang === 'en' ? 'en' : 'zh-CN';
    location.reload();
  }
  I.setLang = setLang;
  I.toggle = () => setLang(I.lang === 'en' ? 'zh' : 'en');

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
