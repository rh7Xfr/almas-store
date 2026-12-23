/* =====================================================
   لغات الموقع: العربية (الافتراضية)، English، وكوردی.
   النصوص بثلاث ملفات بنفس المفاتيح: ar.json و en.json و ku.json.
   الصفحات مكتوبة بالعربي مثل ما هي. إذا الزبون اختار لغة ثانية، هذا الملف يدور على النص العربي
   بالصفحة ويبدله بترجمته، حتى النصوص اللي تنضاف بعدين (السلة، المساعد، نتائج البحث).
   النص اللي ما إله ترجمة يبقى عربي. {1} و {2} مكان الكلام المتغير مثل الأرقام والأسماء.
   رسائل الواتساب والفاتورة المصورة تبقى عربي، لأن المحل يقراها. لوحة التحكم ما تستخدم هذا الملف.
   ===================================================== */
(function () {
  const LANGS = { ar: "العربية", en: "English", ku: "کوردی" }, KEY = "almas-lang", root = document.documentElement;
  let lang = "ar"; try { const s = localStorage.getItem(KEY); if (LANGS[s]) lang = s; } catch {}
  const W = window.ALMAS_I18N = { lang, LANGS, miss: new Set(), add() {}, keep() {}, t: s => s, set(l) { try { localStorage.setItem(KEY, l); } catch {} location.reload(); } };
  root.lang = lang === "ku" ? "ckb" : lang; root.dir = lang === "en" ? "ltr" : "rtl"; root.dataset.lang = lang;

  /* ---------- زر اللغة بالهيدر، بكل الصفحات ---------- */
  const css = document.createElement("style"); css.textContent = `
  .lgw{position:relative;flex:none}
  .lgb{display:grid;place-items:center;width:40px;height:40px;padding:0;border-radius:50%;border:1.5px solid var(--line);background:var(--card);color:var(--navy);cursor:pointer}
  html[data-theme="dark"] .lgb{color:#e4ecf6}
  .lgb svg{width:21px;height:21px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
  .lgm{position:absolute;z-index:80;top:calc(100% + 8px);inset-inline-start:0;min-width:152px;padding:6px;border-radius:14px;border:1px solid var(--line);background:var(--card);box-shadow:0 18px 44px -14px rgba(4,18,40,.5)}
  .nav>.lgw .lgm{inset-inline-start:auto;inset-inline-end:0}
  .lgm[hidden]{display:none}
  .lgm button{display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;min-height:44px;padding:0 12px;border:0;border-radius:10px;background:none;color:var(--text);font:inherit;font-weight:700;font-size:1rem;text-align:start;cursor:pointer}
  .lgm button:hover{background:var(--ice)}
  .lgm button[aria-checked="true"]{background:var(--ice);color:var(--blue)}
  html[data-theme="dark"] .lgm button[aria-checked="true"]{color:#8fe3f5}
  .lgb:focus-visible,.lgm button:focus-visible{outline:3px solid var(--cyan,#1fb5d4);outline-offset:2px}
  @media(max-width:420px){.lgb{width:32px;height:32px}.lgb svg{width:18px;height:18px}.x-tools.x-tools{gap:4px}.x-tools .x-hbtn{width:32px;height:32px}.x-tools .x-hbtn svg{width:18px;height:18px}}
  html.lg-wait body{visibility:hidden}
  /* كلمات الإنكليزي والكوردي أطول، فالقوائم والأزرار تنزل سطر بدل ما تطلع برا الشاشة */
  html:not([data-lang="ar"]) .nav .links{min-width:0;overflow-x:auto;scrollbar-width:none}
  html[data-lang="ku"] .links{gap:12px;font-size:.84rem}
  html:not([data-lang="ar"]) .hero .cta{flex-wrap:wrap}
  html:not([data-lang="ar"]) .x-q .x-rm{width:auto;padding:0 9px}
  html[dir="ltr"] [dir="ltr"],html[dir="ltr"] .device-card h3{text-align:left!important}
  html[data-lang="ku"] body,html[data-lang="ku"] button,html[data-lang="ku"] input,html[data-lang="ku"] select,html[data-lang="ku"] textarea{font-family:'IBM Plex Sans Arabic','Cairo',system-ui,sans-serif}`;
  document.head.appendChild(css);
  function button() {
    const nav = document.querySelector("header .nav"); if (!nav || nav.querySelector(".lgw")) return;
    const w = document.createElement("div"); w.className = "lgw"; w.setAttribute("translate", "no");
    w.innerHTML = `<button type="button" class="lgb" aria-haspopup="menu" aria-expanded="false" aria-label="${{ ar: "اللغة", en: "Language", ku: "زمان" }[lang]}"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.500 2.600 3.800 5.600 3.800 9s-1.300 6.400-3.800 9c-2.500-2.600-3.800-5.600-3.800-9S9.500 5.600 12 3z"/></svg></button><div class="lgm" role="menu" hidden>${Object.entries(LANGS).map(([k, n]) => `<button type="button" role="menuitemradio" aria-checked="${k === lang}" data-l="${k}" lang="${k === "ku" ? "ckb" : k}">${n}</button>`).join("")}</div>`;
    const b = w.firstChild, m = w.lastChild, close = f => { m.hidden = true; b.setAttribute("aria-expanded", "false"); if (f) b.focus(); };
    b.onclick = () => { m.hidden = !m.hidden; b.setAttribute("aria-expanded", String(!m.hidden)); if (!m.hidden) m.querySelector('[aria-checked="true"]').focus({ preventScroll: true }); };
    m.onclick = e => { const l = e.target.closest("[data-l]"); if (!l) return; if (l.dataset.l === lang) close(true); else W.set(l.dataset.l); };
    m.onkeydown = e => { const l = [...m.children], i = l.indexOf(document.activeElement); if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); l[(i + (e.key === "ArrowDown" ? 1 : 2)) % 3].focus(); } if (e.key === "Escape") { e.stopPropagation(); close(true); } };
    document.addEventListener("click", e => { if (!w.contains(e.target)) close(); });
    // جنب أزرار السلة والحساب إذا موجودة، وإلا آخر الهيدر
    const place = () => { const x = nav.querySelector(".x-tools"); if (x) { if (w.parentNode !== x) x.prepend(w); return true; } if (!w.parentNode) nav.appendChild(w); return false; };
    if (!place()) { const o = new MutationObserver(() => { if (place()) o.disconnect(); }); o.observe(nav, { childList: true }); setTimeout(() => o.disconnect(), 15000); }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", button); else button();
  if (lang === "ar") return;

  /* ---------- الترجمة ---------- */
  ["alert", "confirm", "prompt"].forEach(k => { const f = window[k].bind(window); window[k] = (m, ...a) => f(W.t(String(m ?? "")), ...a); });
  root.classList.add("lg-wait"); const show = () => root.classList.remove("lg-wait"); setTimeout(show, 3000);
  if (lang === "ku") { const l = document.createElement("link"); l.rel = "stylesheet"; l.href = "https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&display=swap"; document.head.appendChild(l); }
  const AR = /[\u0621-\u064a\u06a9\u06af\u06cc\u0686\u067e\u0660-\u0669]/, dg = s => s.replace(/[\u0660-\u0669]/g, d => d.charCodeAt(0) - 0x660).replace(/[\u200e\u200f]/g, ""), one = s => String(s).replace(/\s+/g, " ").trim();
  // الرموز والنقاط بأول وآخر الجملة ما تأثر على المطابقة: «اطلب الآن ←» نفس «اطلب الآن»
  const EDGE = "[\\s✓←→↕⏱:.,…؟?!،؛;«»\"()·*•—\\-\\u200e\\u200f\\u2066-\\u2069\\u{1F300}-\\u{1FAFF}\\u2600-\\u27BF\\uFE0F\\u200d]*", CORE = new RegExp(`^(${EDGE})([\\s\\S]*?)(${EDGE})$`, "u");
  const split = s => { const m = s.match(CORE); return m ? [m[1], m[2], m[3]] : ["", s, ""]; };
  const mark = s => lang === "en" ? s.replace(/،/g, ",").replace(/؟/g, "?").replace(/؛/g, ";").replace(/←/g, "→").replace(/«/g, "“").replace(/»/g, "”") : s;
  const map = new Map(), pats = [], cache = new Map(); let ready = false, MON = null;
  const put = (a, v) => { a = one(a); const [p, c, q] = split(a); if (c) map.set(c, { v, p, q, c: split(v)[1] || v }); };
  // كلام المحل والزبائن (أسماء المنتجات، الأوصاف، الآراء) يبقى مثل ما هو، حتى لو يشبه نص من الموقع
  W.keep = s => { if (typeof s === "string" && AR.test(s)) { const k = one(s); if (!own.has(k)) { own.set(k, null); s.split("\n").forEach(x => { x = one(x); if (x && !own.has(x)) own.set(x, null); }); } } };
  W.add = (a, v) => { if (a && v) { own.set(one(a), v); cache.clear(); if (ready) walk(document.body); } };
  const own = new Map(), has = s => AR.test(s.replace(/\u0001[^\u0001]*\u0001/g, "")), bare = s => s.replace(/\u0001/g, ""); // \u0001 حول كلام ترجمناه أصلاً
  const wrap = (e, p, q) => e.p === p && e.q === q ? e.v : mark(p) + e.c + mark(q);
  function tr(raw) {
    const s = dg(one(raw)); if (!s || !AR.test(s)) return s === one(raw) ? raw : mark(s); if (own.has(s)) return own.get(s) ?? raw; if (cache.has(s)) return cache.get(s);
    let out = line(s); if (out != null) out = bare(out); if (out == null && raw.includes("\n")) { let hit = false; const l = raw.split("\n").map(x => { if (!AR.test(x)) return x; const r = tr(x); if (r !== x) hit = true; return r; }); if (hit) return l.join("\n"); }
    if (out == null) { W.miss.add(s); out = raw; } else cache.set(s, out); return out;
  }
  // التاريخ ينترجم أول، ويدخل بالجملة ككلمة وحدة
  const date = s => MON ? s.replace(MON, (_, d, m, y) => { const n = map.get(m).c; return "\u0001" + (lang === "en" ? `${n} ${d}${y ? "," + y : ""}` : `${d}ی ${n}${y || ""}`) + "\u0001"; }) : s;
  function line(s0, deep = 0) {
    const s = date(s0); if (!has(s)) return mark(s);
    const [p, c, q] = split(s), e = map.get(c); if (e) return wrap(e, p, q);
    for (const x of pats) { const m = c.match(x.r); if (!m) continue; let bad = false; const v = m.slice(1).map(g => { if (!has(g)) return mark(g); if (own.has(one(g))) return own.get(one(g)) ?? g; const r = deep < 3 ? line(g, deep + 1) : null; if (r == null) bad = true; return r ?? g; }); if (bad && x.strict) continue;
      const f = t => t.replace(/\{(\d)\}/g, (_, i) => v[x.o.indexOf(i)] ?? ""); return x.p === p && x.q === q ? f(x.v) : mark(p) + f(x.c) + mark(q); }
    // قائمة مفصولة بفواصل: تنترجم إذا كل أجزاءها معروفة
    for (const sep of ["، ", " · ", " • ", " — ", " - "]) if (c.includes(sep)) { const l = c.split(sep).map(x => !has(x) ? x : own.has(x) ? own.get(x) ?? x : deep < 3 ? line(x, deep + 1) : null); if (l.every(x => x != null)) return mark(p) + l.join(mark(sep)) + mark(q); }
    return null;
  }
  W.t = s => ready ? tr(s) : s;

  const ATTR = ["placeholder", "aria-label", "title", "alt"], SKIP = "script,style,textarea,[translate=no],[contenteditable]";
  function text(n) { const v = n.data; if (n.__t === v || !AR.test(v)) return; const pr = n.parentElement; if (!pr || pr.closest(SKIP)) return; if (pr.tagName === "OPTION" && !pr.hasAttribute("value")) pr.setAttribute("value", pr.text.trim());
    const r = tr(v); if (r === v) return; const a = v.match(/^\s*/)[0], b = v.match(/\s*$/)[0]; n.data = n.__t = (/\n/.test(v) && r.includes("\n")) ? r : (a && " ") + String(r).trim() + (b && " "); }
  function attrs(el) { if (!el.closest || el.closest("[translate=no]")) return; for (const k of ATTR) { const v = el.getAttribute(k); if (v && AR.test(v) && el["__" + k] !== v) { const r = tr(v); if (r !== v) { el["__" + k] = r; el.setAttribute(k, r); } } } }
  function walk(root) { if (!root) return; if (root.nodeType === 3) { text(root); return; } if (root.nodeType !== 1 && root.nodeType !== 9 && root.nodeType !== 11) return; if (root.nodeType === 1) attrs(root); const w = document.createTreeWalker(root, 5); let n; while ((n = w.nextNode())) n.nodeType === 3 ? text(n) : attrs(n); }
  const get = l => fetch(`/${l}.json`).then(r => r.ok ? r.json() : Promise.reject(r.status));
  Promise.all([get("ar"), get(lang)]).then(([a, b]) => {
    for (const k in a) { const v = b[k]; if (!v) continue; const s = one(a[k]); if (!/\{\d\}/.test(s)) { put(s, v); continue; }
      const [p, c, q] = split(s), o = [], r = c.replace(/[.*+?^$()|[\]\\]/g, "\\$&").replace(/\{(\d)\}/g, (_, i) => (o.push(i), "(.+?)")); pats.push({ r: new RegExp(`^${r}$`), o, v, p, q, c: split(v)[1], n: c.replace(/\{\d\}/g, "").length, strict: /[\u0621-\u064a]/.test(c) && c.replace(/\{\d\}/g, "").trim().length < 6 }); }
    pats.sort((x, y) => y.n - x.n); const M = ["كانون الثاني", "شباط", "آذار", "نيسان", "أيار", "حزيران", "تموز", "آب", "أيلول", "تشرين الأول", "تشرين الثاني", "كانون الأول"].filter(m => map.has(m)); if (M.length) MON = new RegExp(`(\\d{1,2}) (${M.join("|")})( \\d{4})?`, "g");
    ready = true; const go = () => { walk(document); show(); };
    new MutationObserver(l => { for (const x of l) { if (x.type === "characterData") text(x.target); else if (x.type === "attributes") attrs(x.target); else x.addedNodes.forEach(walk); } }).observe(document, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTR });
    go(); window.dispatchEvent(new Event("almas:lang"));
  }).catch(() => { root.dir = "rtl"; root.lang = "ar"; show(); });
})();
