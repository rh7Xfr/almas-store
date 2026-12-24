/* =====================================================
   الدوال المشتركة بين كل صفحات الموقع: window.ALMAS
   لازم يتحمل بعد config.js وقبل أي ملف ثاني.
   ===================================================== */
(function () {
  const C = window.ALMAS_CFG, A = window.ALMAS = window.ALMAS || {}, LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && !window.ALMAS_TEST;
  const DOCS = `projects/${C.fb.project}/databases/(default)/documents/`, API = "https://firestore.googleapis.com/v1/", KEY = "key=" + C.fb.key;

  A.API = API + DOCS; A.ROOT = DOCS.slice(0, -1); A.KEY = KEY; // عنوان قاعدة البيانات، للملفات اللي تحتاج طلب خاص

  /* ---------- App Check (اختياري): يشتغل إذا انحط مفتاحه بـ config.js ----------
     كل طلب للقاعدة يحمل إثبات إنه من موقعنا. بدون المفتاح ماكو أي شي من هذا يتحمل. */
  if (C.appCheck && !LOCAL) {
    const f0 = window.fetch.bind(window), BOXK = "almas-ac"; let job = null;
    const box = () => { try { const x = JSON.parse(localStorage.getItem(BOXK)); return x && x.x - 6e4 > Date.now() ? x : null; } catch { return null; } };
    const make = async () => {
      if (!(window.grecaptcha && window.grecaptcha.enterprise)) await new Promise((ok, no) => { const s = document.createElement("script"); s.src = "https://www.google.com/recaptcha/enterprise.js?render=" + encodeURIComponent(C.appCheck); s.onload = ok; s.onerror = no; document.head.append(s); }); await new Promise(ok => window.grecaptcha.enterprise.ready(ok));
      const t = await window.grecaptcha.enterprise.execute(C.appCheck, { action: "fire_app_check" }), r = await f0(`https://content-firebaseappcheck.googleapis.com/v1/projects/${C.fb.project}/apps/${C.fb.app}:exchangeRecaptchaEnterpriseToken?${KEY}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ recaptcha_enterprise_token: t }) }); if (!r.ok) throw Error("app-check " + r.status);
      const j = await r.json(), v = { t: j.token, x: Date.now() + parseFloat(j.ttl) * 1000 }; try { localStorage.setItem(BOXK, JSON.stringify(v)); } catch {} return v;
    };
    A.acToken = () => { const b = box(); return b ? Promise.resolve(b) : job = job || make().finally(() => { job = null; }); };
    window.fetch = async (u, o) => { if (!String((u && u.url) || u).startsWith(API)) return f0(u, o); let t = ""; try { t = (await A.acToken()).t; } catch {} return f0(u, t ? { ...o, headers: { ...((o && o.headers) || {}), "X-Firebase-AppCheck": t } } : o); };
  }

  /* ---------- نصوص وأرقام ---------- */
  A.esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  A.fmt = n => Number(n || 0).toLocaleString("en-US") + " د.ع";
  A.latin = s => String(s ?? "").replace(/[\u0660-\u0669]/g, d => d.charCodeAt(0) - 0x660).replace(/[\u06F0-\u06F9]/g, d => d.charCodeAt(0) - 0x6F0);
  A.num = v => { const n = parseInt(A.latin(v).replace(/[^\d]/g, ""), 10); return isNaN(n) ? null : n; };
  // توحيد الكتابة حتى البحث ما يتأثر بالهمزات والتاء المربوطة والأرقام العربية
  A.norm = s => A.latin(s).toLowerCase().replace(/[\u064B-\u0652\u0640]/g, "").replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/گ/g, "ك").replace(/ؤ/g, "و").replace(/ئ/g, "ي")
    .replace(/[-_.,،/\\()+]+/g, " ").replace(/\s+/g, " ").trim();
  // بيانات تجي من جهاز الزبون (الطلبات والفواتير): كل خانة ترجع لنوعها الصحيح قبل ما تنعرض، حتى ما تخرب الصفحة ولا ينحشر بيها كود
  const txt = (v, n = 600) => typeof v === "string" || typeof v === "number" ? String(v).slice(0, n) : "", nm = v => typeof v === "number" && isFinite(v) ? v : 0, list = v => (Array.isArray(v) ? v : []).filter(i => i && typeof i === "object").slice(0, 60), qty = v => Math.min(999, Math.max(1, Math.round(nm(v)) || 1));
  const opt = (o, k, f) => { if (o[k] != null) o[k] = f(o[k]); }; A.safeText = (o, ks) => { ks.forEach(k => opt(o, k, txt)); return o; };
  A.safeOrder = o => { A.safeText(o, ["no", "uid", "email", "name", "phone", "gov", "addr", "notes", "coupon", "deliveryDays", "status", "inv"]); ["subtotal", "discount", "points", "pointsDisc", "delivery", "total", "pts"].forEach(k => opt(o, k, nm)); o.priceUnknown = !!o.priceUnknown; o.items = list(o.items).map(i => ({ ...i, id: txt(i.id, 100), name: txt(i.name, 200), price: nm(i.price) || null, qty: qty(i.qty) })); return o; };
  A.safeInv = d => { A.safeText(d, ["src", "ref", "oid", "kind", "to", "phone", "uid", "note", "date"]); ["disc", "pts", "ship", "total", "n"].forEach(k => opt(d, k, nm)); d.items = list(d.items).map(i => ({ ...i, n: txt(i.n, 200), q: qty(i.q), p: nm(i.p) || null })); return d; };
  // رابط من بيانات خارجية: ينقبل بس إذا يبدي بـ https
  A.https = u => /^https:\/\/[^\s"'<>]+$/i.test(String(u || "").trim()) ? String(u).trim() : "";
  // رابط خرائط Google بس، ولو ملصوق وياه كلام. أي موقع ثاني يرجع فارغ
  A.gmaps = t => { const u = (String(t || "").match(/https?:\/\/[^\s"'<>]+/i) || [""])[0].replace(/^http:/i, "https:"); return u.length <= 1000 && /^https:\/\/(maps\.app\.goo\.gl\/|goo\.gl\/maps\/|(www\.)?google\.[a-z.]{2,7}\/maps\b|maps\.google\.[a-z.]{2,7}\/)/i.test(u) ? u : ""; };
  // كل تصليحات موديل بقائمة وحدة: الخانات القديمة (شاشة، بطارية، منفذ) وبعدها الأنواع الثانية
  A.PARTS = [["screen", "الشاشة"], ["battery", "البطارية"], ["port", "منفذ الشحن"]];
  A.fixes = r => [...A.PARTS.flatMap(([k, t]) => [["C", "تجاري"], ["O", "أصلي"]].filter(([q]) => r[k + q]).map(([q, n]) => ({ t, q: n, p: r[k + q], d: String((r.dur || {})[k + q] || "") }))), ...(Array.isArray(r.fix) ? r.fix : []).filter(x => x && x.t && x.p).map(x => ({ t: String(x.t), q: "", p: x.p, d: String(x.d || "") }))];
  // صورة من القاعدة: صورة محفوظة، أو رابط https، أو ملف من الموقع. أي شي ثاني يرجع فارغ
  A.src = s => { s = String(s || ""); return /^data:image\/(webp|png|jpe?g|gif);base64,[A-Za-z0-9+/=]+$/.test(s) || A.https(s) ? s : /^\/?[\w.-]+\.(webp|png|jpe?g|svg)$/i.test(s) ? "/" + s.replace(/^\//, "") : ""; };
  A.cover = p => p.thumb || p.img || p.cover || "";

  /* ---------- واتساب ---------- */
  A.intl = "964" + C.phone.replace(/\D/g, "").replace(/^0/, "");
  A.wa = msg => "https://wa.me/" + A.intl + (msg ? "?text=" + encodeURIComponent(msg) : "");
  A.phoneShow = C.phone.replace(/^(\d{4})(\d{3})(\d{4})$/, "$1 $2 $3");
  A.orderMsg = p => `مرحبا شركة الماس 👋\nأريد أطلب: ${p.name}${p.price ? "\nالسعر: " + A.fmt(p.price) : ""}\nعنوان التوصيل: `;

  /* ---------- ذاكرة المتصفح ---------- */
  A.store = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };


  /* ---------- قراءة قاعدة البيانات بدون تسجيل دخول ---------- */
  const val = A.val = v => { if (v == null || "nullValue" in v) return null; if ("integerValue" in v) return Number(v.integerValue); if ("timestampValue" in v) return Date.parse(v.timestampValue);
    if ("arrayValue" in v) return (v.arrayValue.values || []).map(val); if ("mapValue" in v) return obj(v.mapValue.fields); for (const k in v) return v[k]; return null; };
  const obj = f => Object.fromEntries(Object.entries(f || {}).map(([k, x]) => [k, val(x)]));
  const mask = l => (l || []).map(f => "mask.fieldPaths=" + f + "&").join("");
  A.doc = (path, fields) => fetch(API + DOCS + path.split("/").map(encodeURIComponent).join("/") + "?" + mask(fields) + KEY).then(r => r.ok ? r.json() : r.status === 404 ? null : Promise.reject(r.status)).then(j => j && keep(obj(j.fields)));
  A.list = async (col, fields) => { const out = []; let t = ""; do { const r = await fetch(`${API}${DOCS}${col}?pageSize=300&${mask(fields)}${t ? "pageToken=" + encodeURIComponent(t) + "&" : ""}${KEY}`); if (!r.ok) throw r.status; const j = await r.json(); (j.documents || []).forEach(d => out.push({ ...keep(obj(d.fields)), id: d.name.split("/").pop() })); t = j.nextPageToken || ""; } while (t); return out; };
  // كلام المحل (اسم المنتج، الوصف، الرأي) يبقى مثل ما هو بكل اللغات، إلا إذا المالك كتب إله ترجمة
  const L = window.ALMAS_I18N, KEEP = ["name", "desc", "title", "text", "model", "addr", "story", "note"], keep = o => { if (L && L.lang !== "ar" && o) KEEP.forEach(k => L.keep(o[k])); return o; };
  const once = f => { let p; return force => p = (force !== true && p) || f().catch(e => { p = null; throw e; }); };
  // آخر قائمة وصلت تنحفظ بالمتصفح، وتطلع فوراً بالزيارة الجاية لحد ما توصل الجديدة
  const BOX = "almas-data-1", box = () => window.caches ? caches.open(BOX) : Promise.reject(), keepList = (k, l) => box().then(c => c.put("/_data/" + k, new Response(JSON.stringify(l), { headers: { "Content-Type": "application/json" } }))).catch(() => {}), saved = async k => { try { const r = await (await box()).match("/_data/" + k), l = r ? await r.json() : []; return Array.isArray(l) ? l : []; } catch { return []; } };
  // الكيبل المحفوظ من قبل بقسم الشواحن يطلع بقسم الكيبلات
  A.catOf = p => (p.cat === "chargers" || p.cat === "other") && /كيبل|كابل|\bcable\b/i.test(p.name || "") && !/شاحن|charger|باور/i.test(p.name || "") ? "cables" : p.cat;
  const fresh = (a, b) => (b.created || 0) - (a.created || 0);
  const showP = l => l.map(p => { const t = L && p.tr && p.tr[L.lang]; if (t) { L.add(p.name, t.name); L.add(p.desc, t.desc); p.alt = [t.name, t.desc].filter(Boolean).join(" "); } else if (L && L.lang !== "ar") KEEP.forEach(k => L.keep(p[k])); p.cat = A.catOf(p); return p; }).sort(fresh);
  A.productsSaved = async () => showP(await saved("products"));
  A.products = once(async () => { const l = (await A.list("products", ["name", "desc", "price", "cat", "tag", "brand", "hidden", "thumb", "img", "imgCount", "created", "del", "out", "stock", "models", "specs", "video", "tr", "art.style"])).filter(p => p.name && !p.hidden && !p.del); keepList("products", l); return showP(l); });
  A.usedList = once(async () => { const [l, fx] = await Promise.all([A.list("usedDevices", ["model", "storage", "condition", "battery", "price", "currency", "warranty", "status", "cover", "picCount", "created", "del", "specs", "art.style"]), A.fx()]); const r = l.filter(d => d.model && d.status !== "sold" && !d.del).map(d => ({ ...d, ...A.toIqd(d.price, d.currency, fx) })).sort(fresh); keepList("used", r); return r; });
  A.usedSaved = async () => (await saved("used")).map(keep);

  /* ---------- سعر الدولار ---------- */
  A.fx = once(async () => { const f = await A.doc("settings/fx").catch(() => null); return f && f.rate > 0 ? { rate: f.rate, step: f.step > 0 ? f.step : C.fxStep, at: f.at || 0 } : null; });
  A.fxPrice = (usd, fx) => Math.round(usd * fx.rate / fx.step) * fx.step;
  // سعر مكتوب بالدولار يطلع للزبون بالدينار، بشرط المالك حاط سعر الصرف
  A.toIqd = (price, cur, fx) => typeof price === "number" && cur !== "IQD" && fx ? { price: A.fxPrice(price, fx), currency: "IQD" } : {};

  // العروض الشغالة هسه، وأسعارها بالدينار إذا سعر الصرف محطوط
  A.offers = once(async () => { const [l, fx] = await Promise.all([A.list("offers", ["title", "desc", "oldPrice", "newPrice", "currency", "ends", "active", "cover"]), A.fx()]);
    return l.filter(o => o.title && o.active !== false && o.ends > Date.now()).map(o => { const n = A.toIqd(o.newPrice, o.currency, fx), p = A.toIqd(o.oldPrice, o.currency, fx); return n.currency || p.currency ? { ...o, newPrice: n.price ?? o.newPrice, oldPrice: p.price ?? o.oldPrice, currency: "IQD" } : o; }).sort((a, b) => a.ends - b.ends); });

  /* ---------- النافذ من المخزن ---------- */
  A.isOut = p => !!p.out || p.stock === 0;

  /* ---------- موديلات الأجهزة ---------- */
  const DROP = /\b(apple|samsung|galaxy|xiaomi|huawei|honor|oppo|realme|infinix|tecno|vivo|oneplus|google|nokia|motorola|5g|4g|lte)\b|ابل|سامسونج|سامسونك|كلاكسي|شاومي|هواوي|هونر|اوبو|ريلمي|انفنكس|انفينكس|تكنو/g;
  A.modelKey = s => { const n = A.norm(s).replace(/ايفون|ايفن/g, "iphone").replace(/ريدمي/g, "redmi").replace(/نوت/g, "note").replace(/برو/g, "pro").replace(/ماكس/g, "max").replace(/الترا/g, "ultra").replace(/بلس|plus/g, "plus"); return n.replace(DROP, " ").replace(/\s+/g, "") || n.replace(/\s+/g, ""); };
  A.fits = (p, model) => { const m = p.models || []; if (!m.length) return true; const k = A.modelKey(model); return m.some(x => A.modelKey(x) === k); };

  /* ---------- دوام المحل والعطل ---------- */
  A.holidays = once(async () => { const h = await A.doc("settings/holidays").catch(() => null); return (h && h.list) || []; });
  const bag = t => new Date((t || Date.now()) + 108e5).toISOString(); // بتوقيت بغداد
  // العطلة: من يوم إلى يوم، وإذا مكتوب ساعات فالإغلاق بيها بس
  A.holidayAt = (list, t) => { const s = bag(t), d = s.slice(0, 10), h = s.slice(11, 16); return list.find(x => x.from <= d && (x.to || x.from) >= d && (!x.a || !x.b || (h >= x.a && h < x.b))) || null; };
  A.openAt = (list, t) => { const h = Number(bag(t).slice(11, 13)); return h >= C.open && h < C.close && !A.holidayAt(list, t); };
  const H12 = s => { const [h, m] = s.split(":").map(Number); return `${h % 12 || 12}${m ? ":" + String(m).padStart(2, "0") : ""} ${h < 12 ? "الصبح" : h < 17 ? "الظهر" : h < 19 ? "العصر" : "بالليل"}`; };
  A.dayShow = s => new Date(s + "T12:00:00Z").toLocaleDateString("ar-IQ-u-nu-latn", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
  A.holidayText = x => { const today = bag().slice(0, 10), many = (x.to || x.from) > today; return (x.a && x.b ? `المحل مسدود اليوم من ${H12(x.a)} لـ${H12(x.b)}` : many ? `المحل مسدود لحد يوم ${A.dayShow(x.to)}` : "المحل مسدود اليوم") + (x.why ? `، ${x.why}` : ""); };

  /* ---------- عدادات بدون أي معلومة شخصية ----------
     تزيد واحد بس (قواعد Firestore ما تسمح بغيرها): wa_المنتج، cart_المنتج، q_كلمة البحث */
  const commit = w => fetch(`${API}${DOCS.slice(0, -1)}:commit?${KEY}`, { method: "POST", keepalive: true, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ writes: [w] }) }).catch(() => {});
  const seen = new Set();
  A.count = (k, v) => {
    if (LOCAL) return; v = String(v || "").trim(); const id = k + "_" + v; if (!v || seen.has(id) || /[/]|^__/.test(v)) return; seen.add(id);
    const f = { k: { stringValue: k }, [k === "q" ? "q" : "p"]: { stringValue: v } };
    commit({ update: { name: DOCS + "counts/" + id, fields: f }, updateMask: { fieldPaths: Object.keys(f) }, updateTransforms: [{ fieldPath: "n", increment: { integerValue: "1" } }] });
  };
  // كلمة بحث ما طلعلها نتيجة. الأرقام الطويلة والإيميلات ما تنحفظ، لأن ممكن تكون رقم هاتف
  A.missed = q => { const s = A.norm(q).slice(0, 40); if (s.length < 2 || /\d{5,}|@/.test(s.replace(/\s/g, ""))) return; A.count("q", s); };

  /* ---------- أخطاء الموقع: تنحفظ حتى المالك يشوفها باللوحة ---------- */
  A.browser = () => { const u = navigator.userAgent, m = u.match(/(Edg|OPR|SamsungBrowser|Firefox|FxiOS|CriOS|Chrome|Version)\/(\d+)/) || [], n = { Edg: "Edge", OPR: "Opera", SamsungBrowser: "Samsung", FxiOS: "Firefox", CriOS: "Chrome", Version: "Safari" }; return `${n[m[1]] || m[1] || "متصفح"} ${m[2] || ""} / ${/Android/.test(u) ? "Android" : /iPhone|iPad/.test(u) ? "iOS" : /Windows/.test(u) ? "Windows" : /Mac/.test(u) ? "Mac" : "ثاني"}`; };
  const clean = s => String(s || "").replace(/\d{6,}/g, "#").replace(/\S+@\S+/g, "#"), errSeen = new Set();
  A.report = (msg, src) => {
    msg = clean(msg).slice(0, 300); src = clean(src).replace(location.origin, "").replace(/\?[^:]*/, "").slice(0, 160); if (LOCAL || !msg || msg === "Script error." || /extension:\/\/|^iabjs:/.test(src) || errSeen.has(msg + src)) return; errSeen.add(msg + src);
    const day = bag().slice(0, 10), e = A.store.get("almas-err", {}), n = e.d === day ? e.n : 0; if (n >= 20) return; A.store.set("almas-err", { d: day, n: n + 1 });
    const s = v => ({ stringValue: v }), f = { msg: s(msg), src: s(src), page: s(location.pathname.slice(0, 80)), ua: s(A.browser().slice(0, 80)) };
    commit({ update: { name: DOCS + "errors/" + Date.now().toString(36) + Math.random().toString(36).slice(2, 10), fields: f }, updateMask: { fieldPaths: Object.keys(f) }, updateTransforms: [{ fieldPath: "at", setToServerValue: "REQUEST_TIME" }], currentDocument: { exists: false } });
  };
  window.addEventListener("error", e => { if (e.message) A.report(e.message, `${e.filename || ""}:${e.lineno || 0}`); });
  window.addEventListener("unhandledrejection", e => { const r = e.reason; A.report("Promise: " + ((r && (r.message || r.code)) || r || "؟"), (String((r && r.stack) || "").match(/https?:\/\/[^\s)]+/) || [""])[0]); });

  /* ---------- إذا ملف ما وصل من النت (نت ضعيف): نعيد تحميله مرة وحدة، وباقي الأقسام تشتغل بدونه ---------- */
  const no = () => "", none = () => [];
  Object.assign(A, { // بدائل فارغة لدوال shop.js و hours.js، وتتبدل وحدها من يوصل الملف
    icons: {}, favs: none, isFav: () => false, heart: no, setFavs: no, paintFav: no, recent: none, see: no, strip: no, prune: no, cmp: none, cmpBtn: no, cmpUrl: () => "/compare.html", paintCmp: no,
    SPECS: [], specHTML: no, device: () => null, setDevice: no, modelMap: () => ({}), devicePicker: no, accFor: none, video: () => null, videoSlide: no, openWa: url => window.open(url, "_blank")
  });
  window.addEventListener("error", e => {
    const t = e.target, u = t && t.src; if (!u || t.dataset.again || !u.startsWith(location.origin + "/") || !/^(IMG|SCRIPT)$/.test(t.tagName)) return;
    t.dataset.again = 1; const v = u + (u.includes("?") ? "&" : "?") + "r=1";
    setTimeout(() => {
      if (t.tagName === "IMG") { t.src = v; return; }
      const s = document.createElement("script"); if (t.type) s.type = t.type; s.dataset.again = 1; s.src = v; s.onload = () => window.dispatchEvent(new Event("almas:device")); document.body.appendChild(s);
    }, 1500);
  }, true);

  /* ---------- تحليلات Vercel الرسمية: بدون كوكيز، والرابط ينبعث بدون اللي وره علامة الاستفهام ---------- */
  const PRIV = /^\/(admin|invoice)/.test(location.pathname);
  // بس إذا الموقع على Vercel. أي استضافة ثانية عدها تحليلاتها
  if (/\.vercel\.app$/.test(location.hostname) && !PRIV) window.addEventListener("load", () => {
    const cut = e => ({ ...e, url: String(e.url).split(/[?#]/)[0] });
    window.va = window.va || function () { (window.vaq = window.vaq || []).push(arguments); }; window.si = window.si || function () { (window.siq = window.siq || []).push(arguments); };
    window.va("beforeSend", cut); window.si("beforeSend", cut);
    ["/_vercel/insights/script.js", "/_vercel/speed-insights/script.js"].forEach(u => { const s = document.createElement("script"); s.defer = true; s.src = u; document.head.appendChild(s); });
  });
})();
