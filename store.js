// السلة + حساب الزبون + زر المظهر — شركة الماس
import { FIREBASE_CONFIG, SDK } from "/firebase-config.js";

const GOVS = ["ميسان","بغداد","البصرة","ذي قار","واسط","بابل","كربلاء","النجف","القادسية","المثنى","ديالى","صلاح الدين","كركوك","نينوى","الأنبار","أربيل","السليمانية","دهوك","حلبجة"];
const $ = (s, r = document) => r.querySelector(s);
const { esc, fmt, store } = window.ALMAS; // من common.js

/* ---------- زر المظهر (فاتح / داكن) ---------- */
const SUN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
const MOON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>';
const theme = () => document.documentElement.getAttribute("data-theme") || "light";
function setTheme(t, save) {
  document.documentElement.setAttribute("data-theme", t);
  if (save) { try { localStorage.setItem("almas-theme", t); } catch {} }
  document.querySelectorAll(".x-theme").forEach(b => { b.innerHTML = t === "dark" ? SUN : MOON; b.title = t === "dark" ? "المظهر الفاتح" : "المظهر الداكن"; });
}
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", e => {
  let saved = null; try { saved = localStorage.getItem("almas-theme"); } catch {}
  if (!saved) setTheme(e.matches ? "dark" : "light", false);
});

/* ---------- تنسيقات ---------- */
const css = `
.x-hbtn{position:relative;width:40px;height:40px;border-radius:50%;display:grid;place-items:center;border:1.5px solid var(--line);background:var(--card,#fff);color:var(--navy);cursor:pointer;flex:none;padding:0}
.x-hbtn svg{width:20px;height:20px}
.x-badge{position:absolute;top:-4px;left:-4px;min-width:19px;height:19px;padding:0 5px;border-radius:999px;background:#e53935;color:#fff;font-size:.7rem;font-weight:800;display:grid;place-items:center;font-family:inherit}
.x-badge[hidden]{display:none}
.x-tools{display:flex;align-items:center;gap:8px}
html[data-theme="dark"] .x-hbtn{background:#111c2c;color:#e4ecf6;border-color:#22354d}
.x-ov{position:fixed;inset:0;background:rgba(7,31,61,.55);z-index:90;display:none}
.x-ov.on{display:block}
.x-dr{position:fixed;top:0;bottom:0;left:0;width:min(420px,100%);background:var(--bg);z-index:91;transform:translateX(-105%);transition:transform .25s ease;display:flex;flex-direction:column;box-shadow:0 0 40px rgba(0,0,0,.3)}
.x-dr.on{transform:none}
.x-dh{display:flex;align-items:center;justify-content:space-between;padding:14px 16px;border-bottom:1px solid var(--line);background:var(--card,#fff)}
.x-dh h3{color:var(--navy);font-size:1.15rem}
html[data-theme="dark"] .x-dh{background:#111c2c}
html[data-theme="dark"] .x-dh h3,html[data-theme="dark"] .x-it b,html[data-theme="dark"] .x-sum b,html[data-theme="dark"] .x-f label,html[data-theme="dark"] .x-done h4{color:#e4ecf6}
.x-x{width:36px;height:36px;border-radius:50%;border:0;background:var(--ice);color:var(--navy);font-size:1.3rem;cursor:pointer;line-height:1}
.x-db{flex:1;overflow:auto;padding:14px 16px}
.x-df{padding:14px 16px;border-top:1px solid var(--line);background:var(--card,#fff)}
html[data-theme="dark"] .x-df{background:#111c2c}
html[data-theme="dark"] .x-x{color:#e4ecf6;background:#1a2a40}
.x-it{display:flex;gap:10px;align-items:center;background:var(--card,#fff);border:1px solid var(--line);border-radius:14px;padding:8px;margin-bottom:8px}
html[data-theme="dark"] .x-it{background:#111c2c}
.x-th{width:56px;height:56px;border-radius:10px;background:var(--ice);overflow:hidden;flex:none;display:grid;place-items:center;color:var(--blue)}
.x-th img{width:100%;height:100%;object-fit:cover}
.x-in{flex:1;min-width:0}
.x-in b{display:block;color:var(--navy);font-size:.9rem;line-height:1.4}
.x-in small{color:var(--muted);font-size:.8rem}
.x-q{display:flex;align-items:center;gap:6px;margin-top:4px}
.x-q button{width:28px;height:28px;border-radius:8px;border:1.5px solid var(--line);background:transparent;color:var(--text);font-weight:800;cursor:pointer;font-family:inherit}
.x-q span{min-width:20px;text-align:center;font-weight:700}
.x-rm{border:0;background:none;color:#d93838;font-size:.8rem;font-weight:700;cursor:pointer;font-family:inherit}
.x-sum{display:flex;justify-content:space-between;align-items:center;margin-bottom:10px}
.x-sum b{color:var(--navy);font-size:1.15rem}
.x-note{font-size:.8rem;color:var(--muted);margin-bottom:10px}
.x-ship{display:flex;align-items:center;gap:8px;margin-bottom:10px}
.x-ship label{font-size:.85rem;font-weight:700;color:var(--muted);white-space:nowrap}
.x-ship select{flex:1;min-width:0;border:1.5px solid var(--line);background:var(--card,#fff);color:inherit;border-radius:12px;padding:9px 10px;font:inherit;font-size:16px}
.x-lines{border-top:1px dashed var(--line);padding-top:8px;margin-bottom:8px;font-size:.9rem}
.x-line{display:flex;justify-content:space-between;gap:10px;color:var(--muted);margin-bottom:4px}
.x-line b{color:var(--ink,#0f172a);font-weight:700}
.x-line small{font-size:.75rem}
html[data-theme="dark"] .x-ship select{background:#0d1726;border-color:#22354d}
html[data-theme="dark"] .x-line b{color:#e4ecf6}
.x-go{width:100%;border:0;border-radius:14px;padding:13px;font:inherit;font-weight:800;font-size:1rem;background:var(--blue);color:#fff;cursor:pointer}
.x-go:disabled{opacity:.6}
.x-go.g{background:#fff;color:#333;border:1.5px solid var(--line);display:flex;align-items:center;justify-content:center;gap:8px}
.x-go.g svg{width:20px;height:20px}
.x-empty{text-align:center;color:var(--muted);padding:40px 10px}
.x-f label{display:block;font-weight:700;font-size:.85rem;margin:10px 0 4px;color:var(--navy)}
.x-f input,.x-f select,.x-f textarea{width:100%;font:inherit;padding:10px 12px;border:1.5px solid var(--line);border-radius:12px;background:var(--card,#fff);color:var(--text)}
html[data-theme="dark"] .x-f input,html[data-theme="dark"] .x-f select,html[data-theme="dark"] .x-f textarea{background:#0d1726}
.x-f textarea{min-height:60px}
.x-err{color:#d93838;font-weight:700;font-size:.85rem;margin-top:8px}
.x-who{display:flex;align-items:center;gap:8px;font-size:.85rem;color:var(--muted);margin-bottom:4px}
.x-who img{width:26px;height:26px;border-radius:50%}
.x-done{text-align:center;padding:30px 10px}
.x-done .ok{width:70px;height:70px;border-radius:50%;background:#1fa855;color:#fff;display:grid;place-items:center;margin:0 auto 14px;font-size:2rem}
.x-done h4{color:var(--navy);font-size:1.2rem;margin-bottom:6px}
.x-done p{color:var(--muted)}
.x-done .no{display:inline-block;margin:12px 0;padding:6px 14px;border-radius:10px;background:var(--ice);color:var(--blue);font-weight:800;direction:ltr}
.x-cpbox{margin-bottom:8px}
.x-lp{display:flex;align-items:center;gap:12px;margin-bottom:10px;padding:10px 14px;border:1.5px solid #e6c36a;border-radius:12px;background:#fdf6e0;color:#5d4100}
.x-lp div{flex:1;min-width:0}.x-lp b{display:block}.x-lp small{font-size:.83rem;line-height:1.5}
.x-lp button{flex:none;min-height:42px;padding:0 16px;border:0;border-radius:10px;background:#5d4100;color:#fff;font:inherit;font-weight:800;cursor:pointer}
html[data-theme="dark"] .x-lp{background:#2c220b;border-color:#6d5518;color:#ffd98a}html[data-theme="dark"] .x-lp button{background:#ffd98a;color:#2c220b}
.x-cpf{display:flex;gap:8px}
.x-cpf input{flex:1;min-width:0;border:1.5px dashed var(--line);background:var(--card,#fff);color:inherit;border-radius:12px;padding:9px 12px;font:inherit;font-size:16px}
.x-cpf input:focus{outline:0;border-style:solid;border-color:var(--blue)}
.x-cpf button{border:1.5px solid var(--blue);background:transparent;color:var(--blue);border-radius:12px;padding:0 16px;min-height:44px;font:inherit;font-weight:800;cursor:pointer}
.x-cpon{display:flex;align-items:center;justify-content:space-between;gap:8px;background:#e9f9ef;border:1.5px solid #9fe0b6;color:#126b34;border-radius:12px;padding:4px 12px;font-size:.92rem;font-weight:700}
.x-cpon button{border:0;background:none;color:inherit;font:inherit;text-decoration:underline;min-height:40px;padding:0 4px;cursor:pointer}
.x-cpm{font-size:.83rem;color:var(--muted);margin-top:4px}.x-cpm.bad{color:#d93838;font-weight:700}
.x-disc,.x-line.x-disc b{color:#15803d}
html[data-theme="dark"] .x-cpf input{background:#0d1726;border-color:#2c4360}
html[data-theme="dark"] .x-cpf button{color:#8fe3f5;border-color:#8fe3f5}
html[data-theme="dark"] .x-cpon{background:#0f2a1b;border-color:#1f6b3d;color:#9fe0b6}
html[data-theme="dark"] .x-cpm.bad{color:#ff8a8a}
html[data-theme="dark"] .x-disc,html[data-theme="dark"] .x-line.x-disc b{color:#6ee7a0}
html[data-theme="dark"] .x-link,html[data-theme="dark"] .x-done .no{color:#8fe3f5}
.x-link{display:block;text-align:center;margin-top:10px;color:var(--blue);font-weight:700}
.x-pv{margin-top:8px;font-size:.82rem;color:var(--muted);text-align:center}.x-pv a{color:var(--blue);font-weight:700;text-decoration:underline;text-underline-offset:3px}html[data-theme="dark"] .x-pv a{color:#8fe3f5}
@media (max-width:420px){.x-tools{gap:5px}.x-hbtn{width:34px;height:34px}}
`;
const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

const ICON_CART = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.7 12.4a2 2 0 0 0 2 1.6h7.6a2 2 0 0 0 2-1.6L21 7H6"/></svg>';
const ICON_USER = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>';
const G_ICON = '<svg viewBox="0 0 48 48"><path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.6-.4-3.9z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.3 0-9.7-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z"/></svg>';

/* ---------- أزرار الهيدر ---------- */
const nav = $("header .nav") || $("header .wrap");
const tools = document.createElement("div"); tools.className = "x-tools";
const hasCart = !!document.getElementById("products"), FAVS = window.ALMAS && window.ALMAS.favs;
tools.innerHTML = `<button class="x-hbtn x-theme" aria-label="تبديل المظهر"></button>
  ${FAVS ? `<a class="x-hbtn" href="/favorites.html" aria-label="المفضلة"><svg class="hh" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20.500S3.500 15.600 3.500 9.400A4.700 4.700 0 0 1 12 6.700a4.700 4.700 0 0 1 8.500 2.700c0 6.200-8.500 11.100-8.500 11.100z"/></svg><span class="x-badge" id="x-favn" hidden>0</span></a>` : ""}
  <a class="x-hbtn" href="/account.html" aria-label="حسابي">${ICON_USER}</a>
  ${hasCart ? `<button class="x-hbtn" id="x-cartbtn" aria-label="السلة">${ICON_CART}<span class="x-badge" id="x-count" hidden>0</span></button>` : ""}`;
const waBtn = nav && nav.querySelector(".btn-wa");
if (waBtn) { waBtn.parentNode.insertBefore(tools, waBtn); tools.appendChild(waBtn); } else if (nav) nav.appendChild(tools);
tools.querySelector(".x-theme").onclick = () => setTheme(theme() === "dark" ? "light" : "dark", true);
setTheme(theme(), false); if (FAVS) window.ALMAS.paintFav();

// رقم الهاتف بصيغة وحدة 07XXXXXXXXX، حتى النقاط تنربط بيه
const phoneKey = p => { let d = String(p || "").replace(/[\u0660-\u0669]/g, x => x.charCodeAt(0) - 0x660).replace(/\D/g, "").replace(/^00/, ""); if (d.startsWith("964")) d = "0" + d.slice(3).replace(/^0/, ""); if (d.length === 10 && d[0] === "7") d = "0" + d; return /^07\d{9}$/.test(d) ? d : ""; };

/* ---------- Firebase (يتحمّل عند الحاجة) ---------- */
let fb = null;
async function firebase() {
  if (fb) return fb;
  const [{ initializeApp }, A, F] = await Promise.all([import(SDK + "firebase-app.js"), import(SDK + "firebase-auth.js"), import(SDK + "firebase-firestore.js")]);
  const app = initializeApp(FIREBASE_CONFIG);
  if (window.ALMAS_CFG.appCheck && window.ALMAS?.acToken) { const { initializeAppCheck, CustomProvider } = await import("/firebase-app-check.js"); initializeAppCheck(app, { provider: new CustomProvider({ getToken: async () => { const t = await window.ALMAS.acToken(); return { token: t.t, expireTimeMillis: t.x }; } }), isTokenAutoRefreshEnabled: true }); }
  fb = { A, F, auth: A.getAuth(app), db: F.getFirestore(app) };
  // أول دخول: نسوي حساب للزبون (الاسم والإيميل) حتى يبين بـ«حسابات الزبائن» باللوحة
  let seen = null;
  A.onAuthStateChanged(fb.auth, async u => {
    if (!u || seen === u.uid) return; seen = u.uid;
    try { const r = F.doc(fb.db, "users", u.uid); if (!(await F.getDoc(r)).exists()) await F.setDoc(r, { name: (u.displayName || "").slice(0, 80), email: u.email || "", created: F.serverTimestamp(), updated: F.serverTimestamp() }, { merge: true }); } catch {}
  });
  return fb;
}
export { firebase, esc, fmt, GOVS, G_ICON, phoneKey };

/* ---------- السلة ---------- */
if (hasCart) {
  let cart = store.get("almas-cart", []);
  const save = () => { store.set("almas-cart", cart); badge(); };
  const badge = () => { const n = cart.reduce((a, i) => a + i.qty, 0); const b = $("#x-count"); b.textContent = n; b.hidden = !n; };
  const prod = id => (window.ALMAS_PRODUCTS ? window.ALMAS_PRODUCTS() : []).find(p => p.id === id);

  window.addEventListener("almas:add", e => {
    const p = e.detail, it = cart.find(i => i.id === p.id);
    if (it) it.qty = Math.min(it.qty + 1, 20); else cart.push({ id: p.id, name: p.name, price: p.price ?? null, qty: 1 });
    save();
  });
  const fresh = () => { cart.forEach(i => { const p = prod(i.id); if (p) { i.name = p.name; i.price = p.price ?? null; } }); save(); if (dr.classList.contains("on")) view(); };
  window.addEventListener("almas:products", fresh);

  const ov = document.createElement("div"); ov.className = "x-ov";
  const dr = document.createElement("aside"); dr.className = "x-dr"; dr.setAttribute("aria-label", "السلة");
  dr.innerHTML = `<div class="x-dh"><h3>السلة</h3><button class="x-x" aria-label="إغلاق">×</button></div><div class="x-db"></div><div class="x-df"></div>`;
  document.body.append(ov, dr);
  const body = $(".x-db", dr), foot = $(".x-df", dr);
  setTimeout(fresh); // إذا المنتجات تحملت قبل السلة
  let step = "cart";
  const open = () => { step = "cart"; const sv = store.get("almas-coupon", ""); if (sv && !cpn) applyCoupon(sv, true).then(paintCp); view(); ov.classList.add("on"); dr.classList.add("on"); };
  const close = () => { ov.classList.remove("on"); dr.classList.remove("on"); };
  $("#x-cartbtn").onclick = open; ov.onclick = close; $(".x-x", dr).onclick = close;

  const total = () => cart.reduce((a, i) => a + (i.price || 0) * i.qty, 0);
  const unknown = () => cart.some(i => !i.price);
  const totTxt = () => total() ? fmt(total()) + (unknown() ? " +" : "") : "يتحدد بعد الطلب";

  /* ---- أجور التوصيل حسب المحافظة ---- */
  const SHIP = window.ALMAS_SHIP;
  let gov = store.get("almas-gov", "ميسان");
  const ship = () => SHIP && SHIP.get ? SHIP.get(gov) : null;
  /* ---- كود الخصم (ينسوى من لوحة التحكم، تبويب «العروض») ---- */
  let cpn = null, cpMsg = "", cpBad = false;
  const cnorm = s => String(s || "").replace(/[\u0660-\u0669]/g, d => d.charCodeAt(0) - 0x660).toUpperCase().replace(/[^A-Z0-9\u0621-\u064A_-]/g, "").slice(0, 30);
  const cpLow = () => !!cpn && total() < (cpn.min || 0);
  // الخصم على سعر المنتجات بس، والنسبة تتقرب لأقرب 250 لصالح الزبون
  const discount = () => !cpn || cpLow() ? 0 : Math.min(total(), cpn.type === "percent" ? Math.ceil(total() * cpn.value / 25000) * 250 : cpn.value);
  async function applyCoupon(raw, quiet) {
    const code = cnorm(raw); if (!code) { cpMsg = "اكتب كود الخصم"; cpBad = true; return; }
    try {
      const r = await fetch(`https://firestore.googleapis.com/v1/projects/${FIREBASE_CONFIG.projectId}/databases/(default)/documents/coupons/${encodeURIComponent(code)}?key=${FIREBASE_CONFIG.apiKey}`);
      if (!r.ok && r.status !== 404) throw 0;
      const f = r.ok ? (await r.json()).fields || {} : null, n = k => f[k] && f[k].integerValue ? Number(f[k].integerValue) : 0;
      const end = f && f.end && f.end.stringValue || "", today = new Date(Date.now() + 108e5).toISOString().slice(0, 10);
      const why = !f || !n("value") || !(f.on && f.on.booleanValue) ? "هذا الكود ما يشتغل، تأكد منه" : end && end < today ? "هذا الكود خلصت مدته" : "";
      if (why) { cpn = null; store.set("almas-coupon", ""); cpMsg = why; cpBad = true; return; }
      cpn = { code, type: f.type && f.type.stringValue === "percent" ? "percent" : "amount", value: n("value"), min: n("min") }; store.set("almas-coupon", code); cpMsg = ""; cpBad = false;
    } catch { if (!quiet) { cpMsg = "ما گدرنا نتأكد من الكود، جرب مرة ثانية"; cpBad = true; } }
  }
  const cpHTML = () => cpn
    ? `<div class="x-cpon"><span>كود <b dir="auto">${esc(cpn.code)}</b> · خصم ${cpn.type === "percent" ? cpn.value + "%" : fmt(cpn.value)}</span><button type="button" id="x-cprm">شيله</button></div>${cpLow() ? `<div class="x-cpm">يشتغل على منتجات بمجموع ${fmt(cpn.min)} وفوگ</div>` : ""}`
    : `<div class="x-cpf"><input id="x-cp" placeholder="كود خصم" aria-label="كود خصم" maxlength="30" autocomplete="off" autocapitalize="characters"><button type="button" id="x-cpgo">تطبيق</button></div>${cpMsg ? `<div class="x-cpm ${cpBad ? "bad" : ""}" role="status">${cpMsg}</div>` : ""}`;
  const paintCp = () => { const c = $(".x-cpbox", dr), s = $(".x-sumbox", dr); if (s) s.innerHTML = sumHTML(); if (!c) return; c.innerHTML = cpHTML();
    const go = $("#x-cpgo", dr), inp = $("#x-cp", dr), rm = $("#x-cprm", dr);
    if (rm) rm.onclick = () => { cpn = null; cpMsg = ""; store.set("almas-coupon", ""); paintCp(); };
    if (go) { go.onclick = async () => { const val = inp.value; go.disabled = true; go.textContent = "..."; await applyCoupon(val); paintCp(); const i2 = $("#x-cp", dr); if (i2) i2.value = cnorm(val); }; inp.onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); go.click(); } }; } };

  /* ---- نقاط الولاء: الرصيد مربوط برقم الهاتف، والأسعار من لوحة التحكم ---- */
  let loy = null, lbal = null, luse = false, lpWarn = false;
  const loyReady = fetch(`https://firestore.googleapis.com/v1/projects/${FIREBASE_CONFIG.projectId}/databases/(default)/documents/settings/loyalty?key=${FIREBASE_CONFIG.apiKey}`).then(r => r.ok ? r.json() : null).then(j => {
    const f = j && j.fields; if (!f || !(f.on && f.on.booleanValue)) return; const n = k => f[k] ? Number(f[k].integerValue ?? f[k].doubleValue) || 0 : 0;
    if (n("per") > 0 && n("val") > 0) loy = { per: n("per"), val: n("val"), min: n("min"), max: n("max") || 100, mix: !!(f.mix && f.mix.booleanValue) };
  }).catch(() => {});
  // الخصم مضاعفات 250 حتى الدفع نقداً يصير سهل
  const pdisc = () => !luse || !loy || !lbal || lbal < loy.min || (!loy.mix && discount()) ? 0 : Math.floor(Math.min(lbal * loy.val, (total() - discount()) * loy.max / 100) / 250) * 250;
  const ppts = () => pdisc() ? Math.ceil(pdisc() / loy.val) : 0;
  async function loadPoints(phone, F, db, u) {
    lbal = null; luse = false; const k = phoneKey(phone); await loyReady; if (!loy || k.length !== 11) return;
    try {
      const s = await F.getDoc(F.doc(db, "loyalty", k)), d = s.exists() ? s.data() : {}; let b = d.points || 0;
      // نقاط انحجزت بطلبات بعدها ما انحسبت باللوحة
      if (b) (await F.getDocs(F.query(F.collection(db, "orders"), F.where("uid", "==", u.uid)))).docs.forEach(x => { const o = x.data(); if (o.points && o.status !== "cancel" && phoneKey(o.phone) === k && (o.created?.seconds || 0) > (d.updated?.seconds || 0)) b -= o.points; });
      lbal = Math.max(0, b);
    } catch { lbal = null; }
  }
  const lpHTML = () => {
    if (!loy || lbal == null || !lbal) return "";
    const worth = fmt(lbal * loy.val), was = luse; luse = true; const can = pdisc(); luse = was;
    return `<div class="x-lp"><div><b>عندك ${lbal.toLocaleString("en-US")} نقطة</b><small>${lbal < loy.min ? `تگدر تستخدمها من توصل ${loy.min.toLocaleString("en-US")} نقطة` : !loy.mix && discount() ? "ما تشتغل ويا كود الخصم، شيل الكود إذا تريدها" : can ? `تساوي ${worth}${can < lbal * loy.val ? `، وتگدر تستخدم منها ${fmt(can)} بهذا الطلب` : ""}` : "مجموع الطلب قليل حتى تستخدمها"}</small></div>${can ? `<button type="button" id="x-lpgo">${luse ? "لا تستخدمها" : "استخدمها"}</button>` : ""}</div>`;
  };
  const paintLp = () => { const c = $(".x-lpbox", dr), s = $(".x-sumbox", dr); if (c) { c.innerHTML = lpHTML(); const g = $("#x-lpgo", dr); if (g) g.onclick = () => { luse = !luse; paintLp(); }; } if (s) s.innerHTML = sumHTML(); };

  const grand = () => total() - discount() - pdisc() + (ship() ? ship().price : 0);
  const govSel = id => `<select id="${id}">${GOVS.map(g => `<option ${g === gov ? "selected" : ""}>${g}</option>`).join("")}</select>`;
  const sumHTML = () => {
    const s = ship(), items = total();
    const shipTxt = s ? (s.price === 0 ? "مجاني" : fmt(s.price)) : "يتحدد عند التأكيد";
    const g = items ? fmt(grand()) + (unknown() ? " +" : "") : "يتحدد بعد الطلب";
    return `<div class="x-lines"><div class="x-line"><span>المنتجات</span><b>${totTxt()}</b></div>${discount() ? `
      <div class="x-line x-disc"><span>خصم (${esc(cpn.code)})</span><b>− ${fmt(discount())}</b></div>` : ""}${pdisc() ? `
      <div class="x-line x-disc"><span>خصم النقاط (${ppts()} نقطة)</span><b>− ${fmt(pdisc())}</b></div>` : ""}
      <div class="x-line"><span>التوصيل إلى ${esc(gov)}${s && s.days ? ` <small>(${esc(s.days)})</small>` : ""}</span><b>${shipTxt}</b></div></div>
      <div class="x-sum"><span>المجموع</span><b>${g}</b></div>`;
  };
  const bindGov = id => { const s = $("#" + id, dr); if (s) s.onchange = () => { gov = s.value; store.set("almas-gov", gov); const box = $(".x-sumbox", dr); if (box) box.innerHTML = sumHTML(); }; };
  window.addEventListener("almas:ship", () => { const box = $(".x-sumbox", dr); if (box) box.innerHTML = sumHTML(); });

  function view() {
    $("h3", dr).textContent = step === "cart" ? "السلة" : step === "form" ? "إكمال الطلب" : "تم الطلب";
    if (step === "cart") {
      if (!cart.length) { body.innerHTML = `<div class="x-empty">السلة فارغة.<br>اختار منتجات من قسم «منتجاتنا».</div>`; foot.innerHTML = ""; return; }
      body.innerHTML = cart.map(i => { const p = prod(i.id);
        return `<div class="x-it"><div class="x-th">${p && (p.thumb || p.img) ? `<img src="${esc(window.ALMAS.src(p.thumb || p.img))}" alt="">` : `<img src="/logo-256.webp" alt="" style="opacity:.5;padding:8px">`}</div>
          <div class="x-in"><b>${esc(i.name)}</b><small>${i.price ? fmt(i.price) : "السعر يتحدد بعد الطلب"}</small>
          <div class="x-q"><button data-m="${esc(i.id)}">−</button><span>${esc(i.qty)}</span><button data-p="${esc(i.id)}">+</button><button class="x-rm" data-r="${esc(i.id)}">حذف</button></div></div></div>`; }).join("");
      foot.innerHTML = `<div class="x-ship"><label for="x-cgov">التوصيل إلى</label>${govSel("x-cgov")}</div><div class="x-cpbox"></div><div class="x-sumbox">${sumHTML()}</div>
        ${unknown() ? `<div class="x-note">بعض المنتجات سعرها يتحدد بعد الطلب، ونتصل بيك نأكد السعر.</div>` : ""}
        <button class="x-go" id="x-next">إكمال الطلب</button>`;
      bindGov("x-cgov"); paintCp();
      $("#x-next").onclick = () => { step = "form"; view(); };
    } else if (step === "form") form();
  }
  body.addEventListener("click", e => {
    const t = e.target, id = t.dataset.m || t.dataset.p || t.dataset.r; if (!id) return;
    const it = cart.find(i => i.id === id); if (!it) return;
    if (t.dataset.p) it.qty = Math.min(it.qty + 1, 20);
    if (t.dataset.m) it.qty--;
    if (t.dataset.r || it.qty < 1) cart = cart.filter(i => i !== it);
    save(); view();
  });

  async function form() {
    body.innerHTML = `<div class="x-empty">جاري التحميل...</div>`; foot.innerHTML = "";
    let f;
    try { f = await firebase(); } catch { body.innerHTML = `<div class="x-empty">ما گدرنا نتصل. تأكد من الإنترنت وجرب مرة ثانية.</div>`; return; }
    const { A, F, auth, db } = f;
    await auth.authStateReady();
    const u = auth.currentUser;
    if (!u) {
      body.innerHTML = `<div class="x-empty">حتى تكمل الطلب وتتابعه، سجّل دخول بحساب Google.<br>مرة وحدة بس، وبعدها نتذكرك.</div>`;
      foot.innerHTML = `<button class="x-go g" id="x-login">${G_ICON}الدخول بحساب Google</button><div class="x-err" id="x-lerr"></div>
        <button class="x-link" style="border:0;background:none;width:100%;cursor:pointer;font:inherit" id="x-back">رجوع للسلة</button>`;
      $("#x-login").onclick = async () => { try { await A.signInWithPopup(auth, new A.GoogleAuthProvider()); form(); } catch (e) { $("#x-lerr").textContent = "ما تم تسجيل الدخول: " + (e.code || e.message); } };
      $("#x-back").onclick = () => { step = "cart"; view(); };
      return;
    }
    let prof = {};
    try { const s = await F.getDoc(F.doc(db, "users", u.uid)); if (s.exists()) prof = s.data(); } catch {}
    if (prof.gov && GOVS.includes(prof.gov) && store.get("almas-gov", null) == null) gov = prof.gov;
    body.innerHTML = `<div class="x-who">${u.photoURL ? `<img src="${esc(window.ALMAS.src(u.photoURL))}" alt="">` : ""}${esc(u.email)}</div>
      <div class="x-f">
        <label>الاسم الكامل *</label><input id="x-name" value="${esc(prof.name || u.displayName || "")}" autocomplete="name">
        <label>رقم الهاتف *</label><input id="x-phone" type="tel" inputmode="tel" dir="ltr" style="text-align:right" placeholder="07XXXXXXXXX" value="${esc(prof.phone || "")}" autocomplete="tel">
        <label>المحافظة *</label>${govSel("x-gov")}
        <label>العنوان بالتفصيل *</label><input id="x-addr" placeholder="المنطقة - الشارع - أقرب نقطة دالة" value="${esc(prof.addr || "")}">
        <label>ملاحظات (اختياري)</label><textarea id="x-notes" placeholder="مثلاً: لون الكفر، وقت التوصيل..."></textarea>
        <div class="x-note" style="margin-top:10px">الدفع نقداً عند الاستلام.</div>
      </div>`;
    foot.innerHTML = `<div class="x-lpbox"></div><div class="x-sumbox">${sumHTML()}</div>
      <button class="x-go" id="x-send">تأكيد الطلب</button><div class="x-err" id="x-serr"></div>
      <p class="x-pv">معلوماتك نستخدمها لطلبك بس. <a href="/privacy.html" target="_blank">سياسة الخصوصية</a></p>
      <button class="x-link" style="border:0;background:none;width:100%;cursor:pointer;font:inherit" id="x-back">رجوع للسلة</button>`;
    bindGov("x-gov");
    lpWarn = false; const lp = () => { if (pdisc()) lpWarn = true; return loadPoints($("#x-phone", dr).value, F, db, u).then(paintLp); }; lp(); $("#x-phone", dr).onchange = lp;
    $("#x-back").onclick = () => { step = "cart"; view(); };
    $("#x-send").onclick = async () => {
      const v = id => $(id, dr).value.trim();
      const phone = v("#x-phone").replace(/[\u0660-\u0669]/g, d => d.charCodeAt(0) - 0x660).replace(/[^\d+]/g, "");
      const err = m => $("#x-serr").textContent = m;
      if (!v("#x-name")) return err("اكتب اسمك");
      if (phone.length < 10 || phone.length > 15) return err("اكتب رقم هاتف صحيح");
      if (v("#x-addr").length < 4) return err("اكتب العنوان بالتفصيل");
      if (!cart.length) return err("السلة فارغة");
      const btn = $("#x-send"); btn.disabled = true; btn.textContent = "جاري الإرسال..."; err("");
      if (lpWarn) { lpWarn = false; paintLp(); btn.disabled = false; btn.textContent = "تأكيد الطلب"; return err("رقم الهاتف تغيّر، فالنقاط انشالت والمجموع صار " + fmt(grand()) + ". راجعه واضغط تأكيد مرة ثانية."); }
      if (cpn) { // نتأكد من الكود مرة ثانية قبل الإرسال
        const was = grand(); await applyCoupon(cpn.code, true);
        if (grand() !== was) { $(".x-sumbox", dr).innerHTML = sumHTML(); btn.disabled = false; btn.textContent = "تأكيد الطلب"; return err("كود الخصم تغيّر، والمجموع صار " + fmt(grand()) + ". راجعه واضغط تأكيد مرة ثانية."); }
      }
      const d = new Date(), no = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
      const order = { no, uid: u.uid, email: u.email || "", name: v("#x-name").slice(0, 80), phone: phone.slice(0, 20), gov: v("#x-gov"), addr: v("#x-addr").slice(0, 300), notes: v("#x-notes").slice(0, 500),
        items: cart.map(i => ({ id: String(i.id).slice(0, 100), name: String(i.name).slice(0, 200), price: i.price || null, qty: i.qty })),
        subtotal: total(), ...(discount() ? { coupon: cpn.code, discount: discount() } : {}), ...(pdisc() ? { points: ppts(), pointsDisc: pdisc() } : {}), delivery: ship() ? ship().price : null, deliveryDays: ship() ? ship().days || "" : "",
        total: grand(), priceUnknown: unknown(), status: "new", created: F.serverTimestamp() };
      try {
        // الطلب وفاتورته ينحفظون سوا. إذا الفاتورة ما انحفظت لأي سبب، الطلب ينحفظ وحده وما يضيع
        const { guard } = await import("/guard.js"), G = await guard(F, db, u.uid, btn);
        const ref = F.doc(F.collection(db, "orders")); let inv = "";
        try {
          const { orderInv, invTok, invDay } = await import("/bill.js"), id = invTok(), bt = F.writeBatch(db), now = F.serverTimestamp();
          bt.set(ref, { ...order, inv: id }); bt.set(F.doc(db, "invoices", id), { ...orderInv(order), oid: ref.id, total: order.total, date: invDay(), n: null, void: false, sent: null, created: now, updated: now }); await G.add(bt).commit(); inv = id;
        } catch (e) { if (e.code === "unavailable") throw e; await G.add(F.writeBatch(db).set(ref, order)).commit(); }
        G.sent();
        // نسخة التتبع العامة: الحالة والوقت بس، بدون اسم أو رقم أو عنوان
        F.setDoc(F.doc(db, "orderTrack", no), { oid: ref.id, status: "new", at: { new: F.serverTimestamp() } }).catch(() => {});
        F.setDoc(F.doc(db, "users", u.uid), { name: order.name, phone: order.phone, gov: order.gov, addr: order.addr, email: order.email, updated: F.serverTimestamp() }, { merge: true }).catch(() => {});
        const earn = loy ? Math.floor((total() - discount() - pdisc()) / loy.per) : 0;
        cart = []; save(); lbal = null; luse = false; cpn = null; cpMsg = ""; store.set("almas-coupon", ""); step = "done";
        $("h3", dr).textContent = "تم الطلب";
        body.innerHTML = `<div class="x-done"><div class="ok">✓</div><h4>وصلنا طلبك!</h4><p>رقم الطلب</p><div class="no">${esc(no)}</div>
          <p>${window.ALMAS && ALMAS.isOpen && !ALMAS.isOpen() ? `${esc(ALMAS.closedText())}، وراح نتصل بيك على ${esc(order.phone)} من نفتح حتى نأكد الطلب.` : `راح نتصل بيك على ${esc(order.phone)} حتى نأكد الطلب ونرتب التوصيل.`}</p>${earn > 0 ? `<p style="margin-top:8px;font-weight:700">من يوصل طلبك تنضاف إلك ${earn.toLocaleString("en-US")} نقطة.</p>` : ""}${inv ? `<a class="x-link" href="/invoice.html?i=${inv}">شوف فاتورتك ←</a>` : ""}<a class="x-link" href="/track.html?no=${encodeURIComponent(no)}">تتبع طلبك ←</a><a class="x-link" href="/account.html">كل طلباتي ←</a></div>`;
        foot.innerHTML = "";
      } catch (e) { btn.disabled = false; btn.textContent = "تأكيد الطلب"; err(e.nice ? e.message : e.code === "permission-denied" ? "ما انرسل الطلب. انتظر دقيقة وجرب مرة ثانية، أو دزه على الواتساب." : "ما انرسل الطلب: " + (e.code || e.message)); }
    };
  }
  badge();
}
