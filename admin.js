import { initializeApp } from "/firebase-app.js";
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged } from "/firebase-auth.js";
import { getFirestore, collection, doc, addDoc, updateDoc, deleteDoc, getDocs, getDoc, setDoc, onSnapshot, serverTimestamp, arrayUnion, increment, writeBatch, runTransaction, query, orderBy, limit, deleteField, setLog } from "/admin-log.js";
import { FIREBASE_CONFIG, OWNERS } from "/firebase-config.js";
import { artist } from "/admin-art.js";
import { orderInv as orderBill, invTok, drawBill, billFiles, down, invCalc, invRows, invState, invSpec, drawCard, blobOf, invWhen } from "/bill.js";

const app = initializeApp(FIREBASE_CONFIG);
if (window.ALMAS_CFG.appCheck && window.ALMAS.acToken) { const { initializeAppCheck, CustomProvider } = await import("/firebase-app-check.js"); initializeAppCheck(app, { provider: new CustomProvider({ getToken: async () => { const t = await window.ALMAS.acToken(); return { token: t.t, expireTimeMillis: t.x }; } }), isTokenAutoRefreshEnabled: true }); }
const auth = getAuth(app), db = getFirestore(app);
const $ = id => document.getElementById(id);
const CATN = { chargers:"شواحن", cables:"كيبلات", cases:"كفرات", audio:"سماعات", screen:"لزگات", phones:"هواتف", other:"إكسسوارات" };
const A = window.ALMAS, C = window.ALMAS_CFG;
const bus = new EventTarget(), ping = k => bus.dispatchEvent(new Event(k)); // ملفات اللوحة الثانية تسمع التغييرات من هنا
const show = v => document.querySelectorAll(".view").forEach(x => x.classList.toggle("on", x.id === v));
const ic = n => `<svg class="i" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const toast = t => { const e = $("toast"), ok = t.includes("✓"), bad = /^ما (?!لگي)|ما تحدثت|ما انقرت/.test(t); e.className = "toast" + (bad ? " bad" : ""); e.innerHTML = (ok ? ic("check") : bad ? ic("alert") : "") + "<span></span>"; e.lastChild.textContent = t.replace(/ ?✓/, "");
  e.style.display = "flex"; clearTimeout(e._t); e._t = setTimeout(() => e.style.display = "none", bad ? 5000 : 2800); };
// سؤال تأكيد بدل نافذة المتصفح
let askDone = null;
const ask = (t, ok = "حذف", p = ok === "حذف" ? "بعد الحذف ما يرجع." : "") => new Promise(res => { askDone = res; $("ask-t").textContent = t; $("ask-p").textContent = p; $("ask-ok").textContent = ok; $("ask").classList.add("on"); });
const askEnd = v => { $("ask").classList.remove("on"); const d = askDone; askDone = null; d?.(v); };
$("ask-ok").onclick = () => askEnd(true); $("ask-no").onclick = () => askEnd(false);
const copyT = async (t, msg) => { try { await navigator.clipboard.writeText(t); } catch { const a = document.createElement("textarea"); a.value = t; document.body.appendChild(a); a.select(); document.execCommand("copy"); a.remove(); } toast(msg + " ✓"); };
// خانة فارغة: توضح شنو تسوي. press = زر موجود ينضغط بدلها
const empty = (icon, t, p = "", press, label) => `<div class="empty"><span class="ei">${ic(icon)}</span><b>${t}</b>${p ? `<p>${p}</p>` : ""}${press ? `<button class="btn btn-p" data-press="${press}">${ic("plus")}${label}</button>` : ""}</div>`;
const LOC = "ar-IQ-u-nu-latn";
const clock = d => d.toLocaleTimeString(LOC, { hour: "numeric", minute: "2-digit" });
const when = s => { if (!s) return ""; const d = new Date(s * 1000), k = x => x.toDateString(), n = new Date(), y = new Date(Date.now() - 864e5);
  return k(d) === k(n) ? "اليوم " + clock(d) : k(d) === k(y) ? "أمس " + clock(d) : d.toLocaleDateString(LOC, { day: "numeric", month: "long", ...(d.getFullYear() === n.getFullYear() ? {} : { year: "numeric" }) }) + "، " + clock(d); };
const dayOf = s => s ? new Date(s * 1000).toLocaleDateString(LOC, { day: "numeric", month: "long", year: "numeric" }) : "";
const cnt = (n, one, two, few, many) => n === 1 ? one : n === 2 ? two : n >= 3 && n <= 10 ? `${n} ${few}` : `${n} ${many}`;
const inOrd = n => n === 1 ? "بطلب واحد" : n === 2 ? "بطلبين" : "بـ " + cnt(n, "", "", "طلبات", "طلب");
const oops = e => empty("alert", "ما گدرنا نحمّل البيانات", "تأكد من الإنترنت وحدّث الصفحة. (" + esc(e.code || e.message) + ")");
// رقم الهاتف: للاتصال وللمقارنة بين الطلبات والصيانة
const phDigits = p => { let d = String(p || "").replace(/[\u0660-\u0669]/g, x => x.charCodeAt(0) - 0x660).replace(/\D/g, "").replace(/^00/, ""); if (d.startsWith("964")) d = "0" + d.slice(3).replace(/^0/, ""); if (d.length === 10 && d[0] === "7") d = "0" + d; return d; };
const phShow = p => { const d = phDigits(p); return /^07\d{9}$/.test(d) ? `${d.slice(0, 4)} ${d.slice(4, 7)} ${d.slice(7)}` : String(p || ""); };
const intlOf = p => { const d = phDigits(p); return d.startsWith("0") ? "964" + d.slice(1) : d; };
const esc = A.esc;
let items = [], editId = null, imgs = []; const trash = { products: [], usedDevices: [] };
// القيمة القديمة لسجل التعديلات، من اللي محمّل باللوحة
const oldOf = (c, id) => { const f = (l, k = "id") => l?.find(x => x[k] === id); return c === "products" ? f(items) || f(trash.products) : c === "usedDevices" ? f(used) || f(trash.usedDevices) : c === "offers" ? f(offers) : c === "coupons" ? f(cps, "code") : c === "repairs" ? f(reps, "no") : c === "repairPrices" ? f(prices) : c === "orders" ? f(orders) : c === "warranties" ? f(wars, "no") : c === "reviews" ? f(rvs) : c === "admins" ? f(admins) : c === "invoices" ? f(invs) : undefined; };
const MAXI = 5;

/* ---------- صلاحيات المشرفين ---------- */
// perms على admins/{الإيميل}: كل صلاحية مفتوحة تنكتب true، والمسدودة ما تنكتب. all = مثل المالك.
// مشرف قديم بدون perms: كل الأقسام مفتوحة، بس بدون حذف الطلبات وبدون إدارة المشرفين.
// نفس الشروط موجودة بقواعد Firebase، فالمنع حقيقي مو بس إخفاء أزرار.
let isOwner = false, perms = null, unsubMe = null;
const PG = [["الشغل اليومي", { orders: "الطلبات", repairs: "الصيانة", cust: "حسابات الزبائن", quote: "عروض الأسعار", inv: "الفواتير" }],
  ["البيع", { products: "المنتجات", offers: "العروض والكودات", loyal: "نقاط الولاء", used: "المستعمل" }],
  ["الأسعار", { prices: "أسعار التصليح" }],
  ["الموقع", { works: "أعمالنا", reviews: "الآراء", war: "وصولات الضمان" }],
  ["المتابعة", { stat: "شنو يدورون الزبائن", err: "أخطاء الموقع" }],
  ["صلاحيات حساسة", { del: "حذف الطلبات ووصولات الصيانة", admins: "إضافة وحذف المشرفين وتغيير صلاحياتهم" }]];
const SENS = ["del", "admins"], PN = Object.assign({}, ...PG.map(g => g[1])), SECT = Object.keys(PN).filter(k => !SENS.includes(k) && !["fx", "stat", "log", "err"].includes(k));
const PRE = [["كل الأقسام", Object.keys(PN)], ["الطلبات والزبائن", ["orders", "cust", "quote", "inv"]], ["الصيانة", ["repairs", "prices", "war", "works", "inv"]], ["المنتجات والعروض", ["products", "offers", "used"]]];
const hasP = (p, k) => p ? !!(p.all || p[k]) : !SENS.includes(k), VIRT = { home: () => true, watch: () => any("stat", "log", "err"), sales: () => isOwner, debts: () => isOwner, notice: () => isOwner, import: () => isOwner, guard: () => isOwner, ...Object.fromEntries(["fx", "credit", "ship", "loc", "about", "hours", "log", "set"].map(k => [k, () => isOwner])) }, can = k => VIRT[k] ? VIRT[k]() : isOwner || hasP(perms, k), any = (...ks) => ks.some(can);
const seeLoy = () => any("loyal", "cust"); // يشوف الطلبات والتصليح والسجل كله، فيگدر يحسب الرصيد
const permSig = p => p ? Object.keys(p).filter(k => p[k]).sort().join() : "old";
function applyPerms() {
  document.querySelectorAll("[data-t]").forEach(b => { b.hidden = !can(b.dataset.t); });
  document.querySelectorAll(".ng").forEach(g => { g.hidden = ![...g.querySelectorAll("[data-t]")].some(b => !b.hidden); });
  document.querySelector(".dock").style.gridTemplateColumns = `repeat(${[...document.querySelectorAll(".dock button")].filter(b => !b.hidden).length},1fr)`;
  Object.keys(PN).forEach(k => document.body.classList.toggle("no-" + k, !can(k))); document.body.classList.toggle("no-own", !isOwner);
}
const firstSect = () => "home";
// إذا المالك غيّر صلاحياته أو شاله وهو فاتح اللوحة، تنطبق عليه بوقتها
function watchMe(email) {
  unsubMe?.(); unsubMe = null; if (isOwner) return; const was = permSig(perms);
  unsubMe = onSnapshot(doc(db, "admins", email), s => { if (!s.exists()) { unsubMe?.(); signOut(auth); $("login-err").textContent = "المالك شال هذا الحساب من اللوحة."; } else if (permSig(s.data().perms) !== was) { toast("المالك غيّر صلاحياتك، راح تتحدث الصفحة"); setTimeout(() => location.reload(), 1800); } }, () => {});
}

/* ---------- خروج تلقائي بعد مدة بدون استخدام ----------
   آخر حركة تنحفظ بالجهاز، فإذا انسد المتصفح ورجع بعد المدة، يطلع قبل ما يتحمل أي شي. */
const IDLE = [15, 30, 60, 120, 240], idleGet = () => { let v = 0; try { v = Number(localStorage.getItem("almas-idle")); } catch {} return IDLE.includes(v) ? v : C.idleMin || 30; }, idleSet = v => { try { localStorage.setItem("almas-idle", v); } catch {} };
const lastUse = () => { try { return Number(localStorage.getItem("almas-use")) || 0; } catch { return 0; } }, used1 = (force) => { const n = Date.now(); if (force || n - lastUse() > 5e3) try { localStorage.setItem("almas-use", n); } catch {} };
const idleOut = () => { const l = lastUse(); return l && Date.now() - l > idleGet() * 6e4; };
async function lockOut() { try { sessionStorage.removeItem("almas-in"); } catch {} await signOut(auth); show("v-login"); $("login-err").textContent = `طلعناك من اللوحة لأن مرت ${idleGet()} دقيقة بدون استخدام. ادخل مرة ثانية.`; }
["pointerdown", "keydown", "touchstart", "wheel"].forEach(k => addEventListener(k, () => { if (auth.currentUser && !idleOut()) used1(); }, { passive: true, capture: true }));
let idleSaid = false; const idleTick = () => { if (!auth.currentUser || !$("v-app").classList.contains("on")) return; if (idleOut()) { lockOut(); return; } const left = idleGet() * 6e4 - (Date.now() - lastUse()); if (left < 6e4 && !idleSaid) { idleSaid = true; toast("راح تطلع من اللوحة بعد دقيقة إذا ما استخدمتها"); } if (left >= 6e4) idleSaid = false; };
setInterval(idleTick, 15e3); document.addEventListener("visibilitychange", () => { if (!document.hidden) idleTick(); });
// كل فتحة للوحة تنكتب بسجل الدخول: منو، شوكت، ومن أي جهاز
async function logIn(u, email, name) { try { if (sessionStorage.getItem("almas-in") === u.uid) return; } catch {} try { await addDoc(collection(db, "logins"), { at: serverTimestamp(), uid: u.uid, by: email, who: name.slice(0, 80), dev: `${A.browser()}، شاشة ${screen.width}×${screen.height}`.slice(0, 120) }); try { sessionStorage.setItem("almas-in", u.uid); } catch {} } catch {} }

$("b-login").onclick = async () => {
  $("login-err").textContent = ""; used1(true);
  try { await signInWithPopup(auth, new GoogleAuthProvider()); }
  catch (e) { $("login-err").textContent = "ما گدرنا نسجل الدخول: " + (e.code || e.message); }
};

onAuthStateChanged(auth, async u => {
  if (!u) { $("who").innerHTML = ""; document.querySelectorAll(".modal.on").forEach(m => m.classList.remove("on")); show("v-login"); return; }
  if (idleOut()) { await lockOut(); return; } used1(true);
  const email = (u.email || "").toLowerCase();
  isOwner = OWNERS.includes(u.uid);
  let ok = isOwner;
  perms = null; if (!ok) { try { const s = await getDoc(doc(db, "admins", email)); ok = s.exists(); perms = s.exists() ? s.data().perms || null : null; } catch { ok = false; } }
  if (!ok) {
    $("login-err").textContent = "الحساب " + u.email + " ما عنده صلاحية دخول اللوحة.";
    await signOut(auth); return;
  }
  const nm = u.displayName || email.split("@")[0]; setLog({ db, who: () => ({ email, name: nm }), old: oldOf });
  $("who").innerHTML = `<span class="av ${isOwner ? "own" : ""}" aria-hidden="true">${u.photoURL ? `<img src="${esc(A.src(u.photoURL))}" alt="" referrerpolicy="no-referrer">` : esc(nm[0])}</span><div><b>${esc(nm)}</b><small>${isOwner ? "مالك" : perms?.all ? "مشرف، كل الصلاحيات" : "مشرف"}</small></div>`;
  logIn(u, email, nm); applyPerms(); watchMe(email); show("v-app"); loadFx(); load(); loadPrices(); loadUsed(); loadOffers(); loadShip(); loadCredit(); loadLoc(); loadWar(); loyP = loadLoyalty(); loadChannel(); loadAbout();
  // كل قائمة تتحمل إذا عنده قسم يحتاجها بس
  if (any("orders", "cust", "loyal")) watchOrders(); if (can("orders")) watchTracks(); if (any("repairs", "cust", "loyal")) loadRepairs(); if (any("reviews", "cust")) watchReviews();
  if (any("war", "cust", "repairs")) loadWarr(); if (any("offers", "orders")) loadCoupons(); if (can("cust")) loadUsers(); if (any("quote", "cust")) loadQuotes(); if (any("inv", "cust")) loadInvs(); if (can("admins")) loadAdmins();
  const [t0, s0] = location.hash.slice(1).split("/"); go(t0 || "home", s0 && decodeURIComponent(s0)); ping("signed");
});

$("b-out").onclick = () => { try { sessionStorage.removeItem("almas-in"); } catch {} signOut(auth); };

/* ---------- المظهر ---------- */
const paintTheme = () => { const d = document.documentElement.dataset.theme === "dark"; $("b-theme").innerHTML = ic(d ? "sun" : "moon") + `<span class="lb">${d ? "فاتح" : "داكن"}</span>`; $("b-theme").title = d ? "المظهر الفاتح" : "المظهر الداكن"; $("b-theme").setAttribute("aria-label", $("b-theme").title); };
$("b-theme").onclick = () => { const t = document.documentElement.dataset.theme === "dark" ? "light" : "dark"; document.documentElement.dataset.theme = t; try { localStorage.setItem("almas-theme", t); } catch {} paintTheme(); };
paintTheme();

/* ---------- التنقل ---------- */
const side = open => { $("side").classList.toggle("open", open); $("scrim").classList.toggle("on", open); $("b-more").setAttribute("aria-expanded", open); };
function go(t, sub) {
  if (!$("p-" + t) || !can(t)) t = firstSect();
  document.querySelectorAll("[data-t]").forEach(b => { const on = b.dataset.t === t; b.classList.toggle("on", on); on ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current"); });
  $("b-more").classList.toggle("on", !document.querySelector(`.dock [data-t="${t}"]`));
  document.querySelectorAll(".pane").forEach(p => p.classList.toggle("on", p.id === "p-" + t));
  side(false); window.scrollTo(0, 0);
  $("rvbar")?.classList.remove("on");
  if (t === "works" && auth.currentUser) openWorks(); bus.dispatchEvent(new CustomEvent("go", { detail: { t, sub } }));
  if (t === "cust") { cuOpen = sub || null; if (usersOk) renderCust(); }
  try { history.replaceState(null, "", t === "home" ? location.pathname : "#" + t + (sub ? "/" + encodeURIComponent(sub) : "")); } catch {}
}
$("b-more").onclick = () => side(!$("side").classList.contains("open"));
$("scrim").onclick = () => side(false);
document.addEventListener("click", e => {
  const t = e.target.closest("[data-t]"); if (t) { if (t.dataset.t === "products") setPF("all"); if (t.dataset.t === "offers") { ofSoon = false; renderOffers(); } go(t.dataset.t); if (t.dataset.sub) $("cp-tabs").querySelector(`[data-w="${t.dataset.sub}"]`).click(); return; }
  const c = e.target.closest("[data-cu]"); if (c) { go("cust", c.dataset.cu); return; }
  const p = e.target.closest("[data-press]"); if (p) { $(p.dataset.press).click(); return; }
  const y = e.target.closest("[data-copy]"); if (y) { copyT(y.dataset.copy, "انتسخ"); return; }
  const x = e.target.closest(".sh-x"); if (x) x.closest(".modal").querySelector(".foot .btn-g").click();
});
// Esc يسد آخر نافذة، والتركيز يرجع للزر اللي فتحها
document.addEventListener("keydown", e => { if (e.key !== "Escape") return; const m = [...document.querySelectorAll(".modal.on")].pop(); if (m) m.querySelector(".foot .btn-g").click(); else side(false); });
document.querySelectorAll(".modal").forEach(m => { let from = null, was = false; new MutationObserver(() => { const on = m.classList.contains("on"); if (on === was) return; was = on;
  if (on) { from = document.activeElement; m.querySelector(".sh-b").scrollTop = 0; const f = matchMedia("(pointer:fine)").matches && m.querySelector(".sh-b input:not([type=file]):not(:disabled)"); (f || m.querySelector(".foot .btn-g")).focus({ preventScroll: true }); }
  else if (from?.isConnected) from.focus({ preventScroll: true }); }).observe(m, { attributes: true, attributeFilter: ["class"] }); });
// أقسام بالموقع بعدها فارغة: تبين فوگ الطلبات لحد ما تكمل
const SETUP = {}, SETUP_T = { ship: "أجور التوصيل", credit: "أسعار الرصيد", loc: "مكان المحل", war: "نص الضمان", chan: "قناة العروض", about: "صفحة من نحن" };
function setup(k, ok) {
  SETUP[k] = ok; ping("data"); const left = Object.keys(SETUP_T).filter(x => SETUP[x] === false && can(["chan", "war"].includes(x) ? "set" : x)); $("setup").hidden = !left.length;
  $("setup").innerHTML = `<h2>${cnt(left.length, "باقي شي واحد", "باقي شيئين", "أشياء باقية", "شي باقي")} حتى يكمل الموقع</h2><p>هاي المعلومات ما تبين للزبائن لحد ما تعبيها.</p><div>${left.map(x => `<button class="btn btn-g btn-s" ${x === "chan" ? `data-t="offers" data-sub="chan"` : `data-t="${x}"`}>${SETUP_T[x]}</button>`).join("")}</div>`;
}
function renderTodo() {
  ping("data");
  const a = can("repairs") ? reps.filter(r => r.status === "ready").length : 0, b = !can("reviews") ? 0 : (rvs || []).filter(r => r.status === "pending").length;
  const v = can("inv") ? (invs || []).filter(d => !d.sent && !d.void).length : 0;
  $("todo").innerHTML = (v ? `<button id="td-v">${ic("bill")}${cnt(v, "فاتورة وحدة", "فاتورتين", "فواتير", "فاتورة")} ما اندزت</button>` : "") + (a ? `<button id="td-r">${ic("wrench")}${cnt(a, "جهاز واحد جاهز", "جهازين جاهزين", "أجهزة جاهزة", "جهاز جاهز")} ينتظر الاستلام</button>` : "") + (b ? `<button data-t="reviews">${ic("star")}${cnt(b, "رأي واحد", "رأيين", "آراء", "رأي")} ينتظر موافقتك</button>` : "");
  if (v) $("td-v").onclick = () => { ivFil = "unsent"; renderInvs(); go("inv"); };
  if (a) $("td-r").onclick = () => { rfil = "ready"; renderRepairs(); go("repairs"); };
}

/* ---------- الطلبات ---------- */
const ST = { new: ["جديد", "st-new"], prep: ["قيد التجهيز", "st-prep"], given: ["انسلم لأوفى", "st-given"], ship: ["بالطريق", "st-ship"], done: ["وصل", "st-done"], cancel: ["ملغي", "st-cancel"] };
const PIPE = ["new", "prep", "given", "ship", "done"], pipe = (i, n, t, fin) => `<div class="pipe ${fin ? "fin" : ""}" role="img" aria-label="المرحلة ${i + 1} من ${n}: ${t}">${Array.from({ length: n }, (_, k) => `<i class="${k <= i ? "f" : ""}"></i>`).join("")}</div>`;
const NEXT = { new: ["prep", "ابدي التجهيز"], prep: ["given", "انسلم لأوفى"], given: ["ship", "صار بالطريق"], ship: ["done", "وصل للزبون"] };
let orders = [], ofil = "active", firstSnap = true, unsubO = null;
// صفحة التتبع العامة تقرا من orderTrack (الحالة والوقت بس). هنا نخليها دايماً تطابق الطلبات.
let tracks = null, unsubT = null; const trOff = new Set();
function watchTracks() {
  if (unsubT) unsubT();
  unsubT = onSnapshot(collection(db, "orderTrack"), s => { tracks = new Map(s.docs.map(d => [d.id, d.data()])); syncTracks(); }, () => { tracks = null; });
}
function syncTracks() {
  if (!tracks || firstSnap) return;
  orders.forEach(o => {
    if (!/^\d{6}-[A-Z0-9]{1,6}$/.test(o.no || "") || trOff.has(o.no)) return;
    const t = tracks.get(o.no); if (t && (t.status === o.status || t.oid !== o.id)) return;
    const now = serverTimestamp(), at = t ? { [o.status]: now } : { new: o.created || now, [o.status]: (o.status === "new" ? o.created : o.updated) || now };
    // نحدّث النسخة المحلية أول، حتى ما تنعاد الكتابة قبل ما يوصل الرد
    trOff.add(o.no); tracks.set(o.no, { ...t, oid: o.id, status: o.status });
    setDoc(doc(db, "orderTrack", o.no), { oid: o.id, status: o.status, at }, { merge: true })
      .then(() => { trOff.delete(o.no); syncTracks(); }, e => toast("صفحة التتبع ما تحدثت: " + (e.code || e.message)));
  });
}
const fmt = A.fmt;
function watchOrders() {
  if (unsubO) unsubO();
  unsubO = onSnapshot(collection(db, "orders"), snap => {
    const before = new Set(orders.map(o => o.id));
    orders = snap.docs.map(d => A.safeOrder({ id: d.id, ...d.data() })).sort((a, b) => (b.created?.seconds || Date.now() / 1000) - (a.created?.seconds || Date.now() / 1000));
    if (!firstSnap && orders.some(o => !before.has(o.id) && o.status === "new")) { toast("وصل طلب جديد"); try { navigator.vibrate?.(200); } catch {} }
    firstSnap = false; renderOrders(); renderReviews(); renderCoupons(); syncTracks(); syncLoy(); renderLoy(); if (usersOk) renderCust();
  }, e => { $("olist").innerHTML = oops(e); });
}
// محتوى الطلب، ينعرض بالطلبات وبحساب الزبون
const orderItems = o => `<ul class="oi">${(o.items || []).map(i => `<li><span>${esc(i.name)}</span><span>×${esc(i.qty)}</span><b>${i.price ? fmt(i.price * i.qty) : "يتحدد"}</b></li>`).join("")}${o.discount ? `<li class="dc"><span>خصم بالكود <span dir="auto">${esc(o.coupon || "")}</span></span><span></span><b>− ${fmt(o.discount)}</b></li>` : ""}${o.pointsDisc ? `<li class="dc"><span>خصم ${pts(o.points)} ولاء</span><span></span><b>− ${fmt(o.pointsDisc)}</b></li>` : ""}</ul>`;
const orderPlace = o => `<div>${ic("pin")}<span>${esc(o.gov)}، ${esc(o.addr)}</span></div>${o.notes ? `<div>${ic("note")}<span>${esc(o.notes)}</span></div>` : ""}`;
const orderTotal = o => o.total ? fmt(o.total) + (o.priceUnknown ? " +" : "") : "يتحدد";
const orderShip = o => o.delivery != null ? (o.delivery ? "منها توصيل " + fmt(o.delivery) : "التوصيل مجاني") : o.subtotal != null ? "والتوصيل يتحدد" : "";
const OF = { active: ["الحالية", o => !["done", "cancel"].includes(o.status)], new: ["الجديدة", o => o.status === "new"], done: ["المكتملة", o => o.status === "done"], cancel: ["الملغية", o => o.status === "cancel"], all: ["الكل", () => true] };
const chips = (F, cur, all) => Object.entries(F).map(([k, [t, f]]) => `<button data-f="${k}" class="${k === cur ? "on" : ""}" aria-pressed="${k === cur}">${t}<i>${all.filter(f).length}</i></button>`).join("");
function renderOrders() {
  const nNew = orders.filter(o => o.status === "new").length;
  ["n-new", "n-new2"].forEach(i => { $(i).hidden = !nNew; $(i).textContent = nNew; });
  document.title = (nNew ? `(${nNew}) ` : "") + "لوحة شركة الماس";
  $("ofilter").innerHTML = chips(OF, ofil, orders);
  const q = $("od-q").value.trim().toLowerCase(), qd = phDigits(q);
  const list = orders.filter(OF[ofil][1]).filter(o => !q || [o.no, o.name, o.email].some(x => String(x || "").toLowerCase().includes(q)) || (qd.length > 3 && phDigits(o.phone).includes(qd)));
  $("olist").innerHTML = list.length ? list.map(o0 => { const o = eff(o0), s = ST[o.status] || ST.new, intl = intlOf(o.phone), at = PIPE.indexOf(o.status), warn = [prWarn(o0), cpWarn(o0), lyWarn(o0)].filter(Boolean).join("<br>");
    return `<article class="ord ${o.status === "new" ? "new" : ""}">
      <div class="oh"><h3 dir="ltr">${esc(o.no || o.id.slice(0, 6))}</h3><span class="st ${s[1]}">${s[0]}</span><time title="${o.created ? new Date(o.created.seconds * 1000).toLocaleString(LOC) : ""}">${when(o.created?.seconds)}</time>
        <div class="ot"><b>${orderTotal(o)}</b><small>${orderShip(o)}</small></div></div>
      ${at < 0 ? "" : pipe(at, 5, s[0], o.status === "done")}
      <div class="ob"><div>${orderItems(o)}${warn ? `<div class="alert">${ic("alert")}<span>${warn}</span></div>` : ""}</div>
        <div class="oc"><div>${ic("user")}<span>${o.uid ? `<button class="lnk" data-cu="${esc(o.uid)}">${esc(o.name)}</button>` : esc(o.name)}</span></div><div>${ic("call")}<span dir="ltr">${esc(phShow(o.phone))}</span></div>${orderPlace(o)}</div></div>
      <div class="oa">${NEXT[o.status] ? `<button class="btn btn-p btn-s" data-nx="${esc(o.id)}">${NEXT[o.status][1]}</button>` : ""}<a class="btn btn-w btn-s" href="https://wa.me/${intl}" target="_blank" rel="noopener">${ic("chat")}واتساب</a>${o.status === "done" ? revBtn(o.name, o.phone, "المنتج") : ""}<a class="btn btn-g btn-s" href="tel:+${intl}">${ic("call")}اتصال</a>${o.status === "cancel" && !o.inv ? "" : `<button class="btn btn-g btn-s" data-ib="o:${esc(o.id)}">${ic("bill")}الفاتورة</button>`}<span class="sp"></span>
        <select data-s="${esc(o.id)}" aria-label="حالة الطلب ${esc(o.no || "")}">${Object.entries(ST).map(([k, [t]]) => `<option value="${k}" ${k === o.status ? "selected" : ""}>${t}</option>`).join("")}</select>
        ${can("del") ? `<button class="ib del" data-od="${esc(o.id)}" aria-label="حذف الطلب" title="حذف الطلب">${ic("trash")}</button>` : ""}</div></article>`; }).join("")
    : q ? empty("search", "ماكو طلب بهذا البحث", "جرب رقم الطلب أو رقم الهاتف.") : ofil === "active" || ofil === "new" ? empty("box", "ماكو طلبات هنا", "أول ما يطلب زبون من السلة، يطلع طلبه هنا.") : empty("box", "ماكو طلبات هنا");
}
$("od-q").oninput = renderOrders;
$("ofilter").onclick = e => { const b = e.target.closest("[data-f]"); if (b) { ofil = b.dataset.f; renderOrders(); } };
const setOrder = async (id, status) => {
  try { const o0 = orders.find(x => x.id === id) || {}, rl = status !== "cancel" && o0.status === "new" ? real(o0) : null, o = rl ? eff(o0) : o0, n = status === "done" ? await ordPts(o) : 0; const { diff, ...fix } = rl || {}; await updateDoc(doc(db, "orders", id), { ...(diff ? fix : {}), status, updated: serverTimestamp(), ...(status === "done" ? { doneAt: serverTimestamp(), pts: n } : {}) }); loyBump(o.phone, n, o.status === "done" ? o.pts : 0); toast(`حالة الطلب صارت: ${ST[status][0]}${n ? `، وانضافتله ${pts(n)}` : ""} ✓`); if (status === "done") revBar(`الطلب ${o.no || ""} وصل للزبون`, revBtn(o.name, o.phone, "المنتج")); if (["prep", "given", "ship", "done"].includes(status)) orderInv(o, status); else if (o.inv) setInv(o.inv, { void: status === "cancel" }).catch(() => {}); } catch (err) { toast("ما انحدث: " + (err.code || err.message)); renderOrders(); } };
$("olist").onchange = e => { const id = e.target.dataset.s; if (id) setOrder(id, e.target.value); };
$("olist").onclick = async e => { const nx = e.target.dataset.nx, cur = nx && orders.find(o => o.id === nx); if (cur && NEXT[cur.status]) { e.target.disabled = true; setOrder(nx, NEXT[cur.status][0]); return; }
  const id = e.target.dataset.od; if (!id || !(await ask("تريد تحذف هذا الطلب؟"))) return;
  const no = orders.find(o => o.id === id)?.no;
  try { const o = orders.find(x => x.id === id); if (o?.status === "done") await keepPoints(o.phone, o.name, good(o.pts) - good(o.points), "طلب " + iso(o.no) + " (انحذف)"); await deleteDoc(doc(db, "orders", id)); if (no && tracks?.get(no)?.oid === id) deleteDoc(doc(db, "orderTrack", no)).catch(() => {}); toast("انحذف الطلب"); } catch (err) { toast("ما انحذف: " + (err.code || err.message)); } };

/* ---------- الصيانة ---------- */
const RS = { received: "استلمناه", checking: "قيد الفحص", repairing: "قيد التصليح", ready: "جاهز للاستلام", delivered: "تم التسليم" };
const RP = Object.keys(RS), RNEXT = { received: ["checking", "ابدي الفحص"], checking: ["repairing", "ابدي التصليح"], repairing: ["ready", "صار جاهز"], ready: ["delivered", "استلمه الزبون"] };
const SITE = location.origin;
// بعد التسليم: رسالة واتساب جاهزة بيها رابط صفحة التقييم. المالك هو اللي يدزها
const askRev = (name, phone, what) => `https://wa.me/${intlOf(phone)}?text=${encodeURIComponent(`مرحبا ${name || ""} 👋\nشكراً لثقتك بشركة الماس. نتمنى ${what} عجبك.\nإذا عندك دقيقة، اكتب رأيك بينا من هنا:\n${SITE}/review`)}`;
const revBtn = (name, phone, what) => intlOf(phone) ? `<a class="btn btn-w btn-s" data-rev href="${esc(askRev(name, phone, what))}" target="_blank" rel="noopener">${ic("star")}اطلب تقييم</a>` : "";
let rvT; const revBar = (t, h) => { if (!h) return; let b = $("rvbar"); if (!b) { b = document.createElement("div"); b.id = "rvbar"; b.setAttribute("role", "status"); document.body.append(b); b.onclick = e => { if (e.target.closest("a,button")) b.classList.remove("on"); }; } b.innerHTML = `<span>${esc(t)}</span>${h}<button type="button" class="ib" aria-label="إغلاق">${ic("x")}</button>`; b.classList.add("on"); clearTimeout(rvT); rvT = setTimeout(() => b.classList.remove("on"), 15000); };
let reps = [], rfil = "active", rEdit = null;
const rnorm = s => String(s || "").trim().toUpperCase().replace(/\s+/g, "").replace(/[\u0660-\u0669]/g, d => d.charCodeAt(0) - 0x660).replace(/[^A-Z0-9-]/g, "");
$("r-status").innerHTML = Object.entries(RS).map(([k, t]) => `<option value="${k}">${t}</option>`).join("");
async function loadRepairs() {
  try {
    const [a, b] = await Promise.all([getDocs(collection(db, "repairs")), getDocs(collection(db, "repairsPrivate"))]);
    const priv = {}; b.docs.forEach(d => priv[d.id] = d.data());
    reps = a.docs.map(d => ({ no: d.id, ...d.data(), ...(priv[d.id] || {}) })).sort((x, y) => (y.updated?.seconds || 0) - (x.updated?.seconds || 0));
    repsOk = true; renderRepairs(); syncLoy(); loyPaint();
  } catch (e) { $("rlist").innerHTML = oops(e); }
}
// وقت ما تبلّغ الزبون بالواتساب إنه جهازه جاهز. إذا رجع الجهاز للتصليح وصار جاهز مرة ثانية، التبليغ القديم ما ينحسب
const toldAt = r => { const h = (r.history || []).filter(x => x.s === "ready").pop(), t = r.told?.seconds || 0; return t && t * 1000 + 6e4 >= (h?.t || 0) ? t : 0; };
// جاهز وينتظر: من يوم ما صار جاهز لهسه
const readyDays = r => { const h = (r.history || []).filter(x => x.s === "ready").pop(), t = h ? h.t : (r.updated?.seconds || 0) * 1000; return t ? (Date.now() - t) / 864e5 : 0; };
const RF = { active: ["الحالية", r => r.status !== "delivered"], received: [RS.received, r => r.status === "received"], checking: [RS.checking, r => r.status === "checking"], repairing: [RS.repairing, r => r.status === "repairing"], late: ["جاهزة من أكثر من 3 أيام", r => r.status === "ready" && readyDays(r) > 3], ready: ["جاهزة", r => r.status === "ready"], delivered: ["المسلّمة", r => r.status === "delivered"], all: ["الكل", () => true] };
function renderRepairs() {
  renderTodo(); $("rfilter").innerHTML = chips(Object.fromEntries(Object.entries(RF).filter(([k, f]) => !["received", "checking", "repairing", "late"].includes(k) || k === rfil || reps.some(f[1]))), rfil, reps);
  const q = $("r-q").value.trim().toLowerCase();
  const list = reps.filter(RF[rfil][1]).filter(r => !q || [r.no, r.device, r.name, r.phone, r.issue].some(x => String(x || "").toLowerCase().includes(q)));
  $("rlist").innerHTML = list.length ? list.map(r => { const intl = intlOf(r.phone), at = Math.max(0, RP.indexOf(r.status)), w = (wars || []).find(x => x.no === r.no);
    const link = `${SITE}/repair.html?no=${encodeURIComponent(r.no)}`;
    const msg = `مرحبا ${r.name || ""} 👋\nهذا تحديث على جهازك (${r.device || ""}) من شركة الماس.\nالحالة: ${RS[r.status] || ""}${r.price ? "\nالسعر: " + fmt(r.price) : ""}\nتگدر تتابعه من هنا: ${link}`;
    return `<article class="ord"><div class="oh"><h3>${esc(r.device)}</h3><span class="st st-${esc(r.status)}">${RS[r.status] || ""}</span><time>وصل <span dir="ltr">${esc(r.no)}</span>، ${when(r.updated?.seconds)}</time>
        <div class="ot"><b>${r.price ? fmt(r.price) : "يتحدد"}</b><small>${r.price ? "" : "بعد الفحص"}</small></div></div>
      ${pipe(at, 5, RS[r.status] || "", r.status === "delivered")}
      <div class="ob"><div class="oc">${r.issue ? `<div>${ic("wrench")}<span>${esc(r.issue)}</span></div>` : ""}${r.intake ? `<div>${ic("image")}<button class="lnk" data-ip="${esc(r.no)}">${r.intake.n ? cnt(r.intake.n, "صورة وحدة", "صورتين", "صور", "صورة") + " عند الاستلام" : "ملاحظة الاستلام"}</button></div>` : ""}${toldAt(r) ? `<div class="told">${ic("check")}<span>تبلّغ الزبون إنه جاهز، ${when(toldAt(r))}</span></div>` : ""}${w ? `<div>${ic("shield")}<span>${wLeft(w) >= 0 ? "بالضمان لحد " : "خلص ضمانه يوم "}${wDay(w.end)}</span></div>` : ""}</div>
        <div class="oc"><div>${ic("user")}<span>${phDigits(r.phone).length >= 10 ? `<button class="lnk" data-cu="${esc(cuByPhone(r.phone))}">${esc(r.name || "زبون بدون اسم")}</button>` : esc(r.name || "بدون اسم")}</span></div>${r.phone ? `<div>${ic("call")}<span dir="ltr">${esc(phShow(r.phone))}</span></div>` : ""}</div></div>
      <div class="oa">${RNEXT[r.status] ? `<button class="btn btn-p btn-s" data-rnx="${esc(r.no)}">${RNEXT[r.status][1]}</button>` : ""}${intl ? r.status === "ready" ? `<button class="btn btn-w btn-s" data-rdy="${esc(r.no)}">${ic("chat")}${toldAt(r) ? "بلّغه مرة ثانية" : "بلّغه: جهازك جاهز"}</button>` : `<a class="btn btn-w btn-s" href="https://wa.me/${intl}?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">${ic("chat")}أرسل الحالة</a>` : ""}${r.status === "delivered" ? revBtn(r.name, r.phone, "التصليح") : ""}${intl ? `<a class="btn btn-g btn-s" href="tel:+${intl}">${ic("call")}اتصال</a>` : ""}${wars && can("war") && r.status === "delivered" ? `<button class="btn btn-g btn-s" data-rw="${esc(r.no)}">${ic("shield")}${w ? "الضمان" : "سجّل ضمان"}</button>` : ""}${r.price ? `<button class="btn btn-g btn-s" data-ib="r:${esc(r.no)}">${ic("bill")}الفاتورة</button>` : ""}<span class="sp"></span>
        <select data-rs="${esc(r.no)}" aria-label="حالة وصل ${esc(r.no)}">${Object.entries(RS).map(([k, t]) => `<option value="${k}" ${k === r.status ? "selected" : ""}>${t}</option>`).join("")}</select><button class="ib" data-rp="${esc(r.no)}" aria-label="اطبع الوصل" title="اطبع الوصل">${ic("print")}</button><button class="ib" data-re="${esc(r.no)}" aria-label="تعديل الوصل" title="تعديل">${ic("edit")}</button>${can("del") ? `<button class="ib del" data-rd="${esc(r.no)}" aria-label="حذف الوصل" title="حذف">${ic("trash")}</button>` : ""}</div></article>`; }).join("")
    : q ? empty("search", "ماكو وصل بهذا البحث") : reps.length ? empty("wrench", "ماكو وصولات هنا") : empty("wrench", "ماكو وصولات صيانة بعد", "سجّل أول جهاز، وانطي الزبون رقم الوصل حتى يتابعه.", "b-radd", "وصل جديد");
}
$("r-q").oninput = renderRepairs;
$("rfilter").onclick = e => { const b = e.target.closest("[data-f]"); if (b) { rfil = b.dataset.f; renderRepairs(); } };
function openRepair(r) {
  rEdit = r ? r.no : null;
  $("rm-title").textContent = r ? "تعديل وصل" : "وصل صيانة جديد";
  $("r-no").value = r?.no || ""; $("r-no").disabled = !!r;
  $("r-status").value = r?.status || "received"; $("r-device").value = r?.device || ""; $("r-issue").value = r?.issue || "";
  $("r-price").value = r?.price || ""; $("r-name").value = r?.name || ""; $("r-phone").value = r?.phone || "";
  bus.dispatchEvent(new CustomEvent("repair-open", { detail: r || null })); $("rmodal").classList.add("on");
}
$("b-radd").onclick = () => openRepair(null);
$("r-cancel").onclick = () => $("rmodal").classList.remove("on");
$("r-save").onclick = async () => {
  const no = rEdit || rnorm($("r-no").value), device = $("r-device").value.trim();
  if (!no) { toast("اكتب رقم الوصل (أرقام أو حروف إنگليزية)"); return; }
  if (!device) { toast("اكتب نوع الجهاز"); return; }
  const pr = num($("r-price").value), status = $("r-status").value;
  const old = reps.find(r => r.no === no);
  if (!rEdit && old) { toast("هذا رقم الوصل موجود، اختار رقم ثاني أو عدّل القديم"); return; }
  const now = Date.now();
  const pub = { device: device.slice(0, 120), issue: $("r-issue").value.trim().slice(0, 300), price: isNaN(pr) ? null : pr, status, updated: serverTimestamp() };
  if (!old) { pub.created = serverTimestamp(); pub.history = [{ s: status, t: now }]; }
  else if (old.status !== status) pub.history = arrayUnion({ s: status, t: now });
  $("r-save").disabled = true;
  try {
    const n = status !== "delivered" ? 0 : old?.status === "delivered" && old.pts && old.price === pub.price ? old.pts : await repPts(pub.price, $("r-phone").value), bt = writeBatch(db);
    bt.set(doc(db, "repairs", no), pub, { merge: true });
    bt.set(doc(db, "repairsPrivate", no), { name: $("r-name").value.trim().slice(0, 80), phone: $("r-phone").value.replace(/[\u0660-\u0669]/g, d => d.charCodeAt(0) - 0x660).replace(/[^\d+]/g, "").slice(0, 20), ...(n || old?.pts ? { pts: n } : {}), updated: serverTimestamp() }, { merge: true });
    await bt.commit(); loyBump($("r-phone").value, n, old?.status === "delivered" ? old.pts : 0); if (status === "delivered" && pub.price && (old?.status !== "delivered" || !old?.inv)) setTimeout(async () => { await loadRepairs(); const x = reps.find(y => y.no === no); if (x) repairInv(x); }); else if (old?.inv && (old.price !== pub.price || old.device !== pub.device || old.issue !== pub.issue || (old.phone || "") !== $("r-phone").value.trim() || (old.name || "") !== $("r-name").value.trim())) { const x = ivClean(fromRepair({ ...old, ...pub, no, name: $("r-name").value.trim(), phone: $("r-phone").value })); if (pub.price) setInv(old.inv, x).catch(() => {}); }
    try { await repairSaved(no, $("r-phone").value, old); } catch (e) { toast("انحفظ الوصل، بس صور الاستلام ما انحفظت: " + (e.code || e.message)); loadRepairs(); $("rmodal").classList.remove("on"); $("r-save").disabled = false; return; }
    $("rmodal").classList.remove("on"); toast(`انحفظ وصل ${no} ✓`); loadRepairs().then(() => { if (status === "ready" && old?.status !== "ready") bus.dispatchEvent(new CustomEvent("repair-ready", { detail: no })); });
  } catch (e) { toast("ما انحفظ: " + (e.code || e.message)); }
  $("r-save").disabled = false;
};
let repairSaved = async () => {}; const onRepairSaved = f => { repairSaved = f; }; // admin-more.js يحفظ صور الاستلام ويا الوصل
const setRepair = async (no, s) => {
  try { const o = reps.find(r => r.no === no) || {}, n = s === "delivered" ? await repPts(o.price, o.phone) : 0, bt = writeBatch(db);
    bt.update(doc(db, "repairs", no), { status: s, history: arrayUnion({ s, t: Date.now() }), updated: serverTimestamp() }); if (n) bt.set(doc(db, "repairsPrivate", no), { pts: n }, { merge: true });
    await bt.commit(); loyBump(o.phone, n, o.status === "delivered" ? o.pts : 0); toast(`حالة الجهاز صارت: ${RS[s]}${n ? `، وانضافتله ${pts(n)}` : ""} ✓`); await loadRepairs(); if (s === "ready" && o.status !== "ready") bus.dispatchEvent(new CustomEvent("repair-ready", { detail: no })); if (s === "delivered") revBar(`الجهاز ${o.device || ""} استلمه الزبون`, revBtn(o.name, o.phone, "التصليح")); if (s === "delivered" && o.price) repairInv(reps.find(x => x.no === no) || o); }
  catch (err) { toast("ما انحدثت: " + (err.code || err.message)); renderRepairs(); } };
$("rlist").onchange = e => { const no = e.target.dataset.rs; if (no) setRepair(no, e.target.value); };
$("rlist").onclick = async e => {
  const nx = e.target.dataset.rnx, cur = nx && reps.find(r => r.no === nx); if (cur && RNEXT[cur.status]) { e.target.disabled = true; setRepair(nx, RNEXT[cur.status][0]); return; }
  const ed = e.target.closest("[data-re]"); if (ed) { openRepair(reps.find(r => r.no === ed.dataset.re)); return; }
  const dl = e.target.closest("[data-rd]"); if (!dl || !(await ask(`تريد تحذف وصل ${dl.dataset.rd}؟`))) return;
  try { const o = reps.find(x => x.no === dl.dataset.rd); if (o?.status === "delivered" && o.pts) await keepPoints(o.phone, o.name, o.pts, "وصل " + iso(o.no) + " (انحذف)"); const bt = writeBatch(db); bt.delete(doc(db, "repairs", dl.dataset.rd)); bt.delete(doc(db, "repairsPrivate", dl.dataset.rd)); await bt.commit(); bus.dispatchEvent(new CustomEvent("repair-gone", { detail: o })); toast("انحذف الوصل"); loadRepairs(); }
  catch (err) { toast("ما انحذف: " + (err.code || err.message)); } };

/* ---------- الرصيد والبطاقات ---------- */
const CR_COS = [["asiacell", "آسياسيل"], ["zain", "زين"]];
const CR_DEF = [5000, 10000, 15000, 25000, 50000, 100000];
let crCards = {};
async function loadCredit() {
  try {
    const s = await getDoc(doc(db, "settings", "credit")), saved = s.exists() ? (s.data().cards || {}) : null;
    CR_COS.forEach(([id]) => crCards[id] = saved ? (saved[id] || []).map(c => ({ ...c })) : CR_DEF.map(amount => ({ amount, price: null, on: true })));
    setup("credit", !!saved); if (!saved) $("cr-note").innerHTML = `<p class="warnb" id="cr-warn" style="margin-bottom:16px">هاي الفئات مقترحة وبعدها ما تبين بالموقع. اكتب أسعارك واضغط حفظ.</p>`;
    renderCredit();
  } catch (e) { $("crlist").innerHTML = oops(e); }
}
const crFmt = v => v == null || v === "" ? "" : Number(v).toLocaleString("en-US");
function renderCredit() {
  $("crlist").innerHTML = CR_COS.map(([id, name]) => `<div class="crbox" data-co="${esc(id)}"><h3>${name}<button class="btn btn-g btn-s" data-cadd="${esc(id)}">${ic("plus")}فئة</button></h3>${crCards[id].length ? `<div class="crh"><span>الفئة</span><span>السعر (دينار)</span><span>متوفر</span><span></span></div>` : ""}${crCards[id].map((c, i) => `<div class="crrow ${c.on === false ? "off" : ""}" data-i="${i}">
      <div class="cau"><input class="ca" inputmode="numeric" value="${crFmt(c.amount)}" placeholder="${c.cur === "USD" ? "5" : "10,000"}" aria-label="الفئة"><select class="cu" aria-label="نوع الفئة"><option value="IQD">د.ع</option><option value="USD" ${c.cur === "USD" ? "selected" : ""}>$</option></select></div><input class="cp" inputmode="numeric" value="${crFmt(c.price)}" placeholder="السعر" aria-label="السعر بالدينار">
      <input type="checkbox" class="co" aria-label="متوفر" ${c.on === false ? "" : "checked"}><button class="ib del" data-cdel aria-label="حذف الفئة">${ic("x")}</button></div>`).join("") || `<p class="no" style="padding:6px 0">ماكو فئات بعد.</p>`}</div>`).join("");
}
const syncCredit = () => document.querySelectorAll("#crlist .crbox").forEach(b => crCards[b.dataset.co] = [...b.querySelectorAll(".crrow")].map(r => ({ amount: num(r.querySelector(".ca").value), cur: r.querySelector(".cu").value, price: num(r.querySelector(".cp").value), on: r.querySelector(".co").checked })));
$("crlist").onclick = e => {
  const ad = e.target.closest("[data-cadd]"), dl = e.target.closest("[data-cdel]"); if (!ad && !dl) return;
  syncCredit();
  if (ad) crCards[ad.dataset.cadd].push({ amount: null, price: null, on: true, cur: crCards[ad.dataset.cadd].at(-1)?.cur || "IQD" });
  else crCards[dl.closest(".crbox").dataset.co].splice(Number(dl.closest(".crrow").dataset.i), 1);
  renderCredit();
  if (ad) [...document.querySelectorAll(`.crbox[data-co="${ad.dataset.cadd}"] .ca`)].pop().focus();
};
$("crlist").onchange = e => {
  if (e.target.classList.contains("co")) e.target.closest(".crrow").classList.toggle("off", !e.target.checked);
  else if (e.target.classList.contains("cu")) e.target.previousElementSibling.placeholder = e.target.value === "USD" ? "5" : "10,000";
  else e.target.value = crFmt(num(e.target.value));
};
$("cr-save").onclick = async () => {
  syncCredit(); const cards = {};
  for (const [id, name] of CR_COS) {
    const l = crCards[id].filter(c => c.amount != null || c.price != null);
    if (l.some(c => !c.amount)) { toast(`${name}: أكو سطر بيه سعر بدون فئة`); return; }
    const low = l.find(c => (c.cur !== "USD" && c.amount < 250) || (c.price != null && c.price < 250)); if (low) { toast(low.price != null && low.price < 250 ? `${name}: اكتب السعر كامل بالدينار، مثلاً 7,500` : `${name}: إذا الفئة بالدولار مثل 5$، اختار $ جنبها. وإذا بالدينار اكتبها كاملة`); return; }
    if (new Set(l.map(c => c.cur + c.amount)).size !== l.length) { toast(`${name}: أكو فئة مكررة`); return; }
    cards[id] = l.sort((a, b) => a.cur === b.cur ? a.amount - b.amount : a.cur === "USD" ? -1 : 1);
  }
  $("cr-save").disabled = true;
  try { await setDoc(doc(db, "settings", "credit"), { cards, updated: serverTimestamp() }); crCards = cards; renderCredit(); $("cr-warn")?.remove(); setup("credit", true); toast("انحفظ الرصيد ✓ ويبين بالموقع هسه"); }
  catch (e) { toast("ما انحفظ: " + (e.code || e.message)); }
  $("cr-save").disabled = false;
};

/* ---------- أجور التوصيل ---------- */
const SH_GOVS = ["ميسان", "بغداد", "البصرة", "ذي قار", "واسط", "بابل", "كربلاء", "النجف", "القادسية", "المثنى", "ديالى", "صلاح الدين", "كركوك", "نينوى", "الأنبار", "أربيل", "السليمانية", "دهوك", "حلبجة"];
// أسعار مقترحة أولية — تتعدل وتنحفظ من هنا
const SH_DEF = { "ميسان": [3000, "نفس اليوم - يوم"], "بغداد": [5000, "1-2 يوم"], "البصرة": [5000, "1-2 يوم"], "ذي قار": [5000, "1-2 يوم"], "واسط": [5000, "1-2 يوم"],
  "بابل": [5000, "2-3 أيام"], "كربلاء": [5000, "2-3 أيام"], "النجف": [5000, "2-3 أيام"], "القادسية": [5000, "2-3 أيام"], "المثنى": [5000, "2-3 أيام"],
  "ديالى": [6000, "2-3 أيام"], "صلاح الدين": [6000, "2-3 أيام"], "كركوك": [6000, "2-3 أيام"], "نينوى": [6000, "2-4 أيام"], "الأنبار": [6000, "2-4 أيام"],
  "أربيل": [7000, "3-4 أيام"], "السليمانية": [7000, "3-4 أيام"], "دهوك": [7000, "3-5 أيام"], "حلبجة": [7000, "3-5 أيام"] };
let shRates = null, shOk = false; const newOrders = () => { if (orders.some(o => o.status === "new")) renderOrders(); };
async function loadShip() {
  try {
    const s = await getDoc(doc(db, "settings", "shipping"));
    shRates = s.exists() ? (s.data().rates || {}) : null; shOk = true; newOrders();
    setup("ship", !!shRates); $("sh-note").innerHTML = shRates ? "" : `<p class="warnb" style="margin-bottom:16px">هاي أسعار مقترحة بس، وبعدها ما تبين للزبائن. راجعها واضغط حفظ حتى تنشر.</p>`;
    renderShip();
  } catch (e) { $("shlist").innerHTML = oops(e); }
}
function renderShip() {
  $("shlist").innerHTML = `<div class="shhead"><span>المحافظة</span><span>الأجرة (د.ع)</span><span>المدة التقريبية</span><span></span></div>` + SH_GOVS.map(g => {
    const r = shRates ? shRates[g] : null, d = SH_DEF[g];
    const price = r ? (r.price ?? "") : d[0], days = r ? (r.days || "") : d[1], off = r ? !!r.off : false;
    return `<div class="shrow ${off ? "off" : ""}" data-g="${esc(g)}"><b>${g}</b><input class="sp" inputmode="numeric" value="${price}" aria-label="أجرة ${g}"><input class="sd" value="${esc(days)}" placeholder="مثلاً 1-2 يوم" maxlength="30" aria-label="مدة ${g}">
      <label><input type="checkbox" class="so" ${off ? "" : "checked"}>متاح</label></div>`; }).join("");
}
$("shlist").onchange = e => { if (e.target.classList.contains("so")) e.target.closest(".shrow").classList.toggle("off", !e.target.checked); };
$("sh-apply").onclick = () => { const n = num($("sh-all").value); if (n == null) { toast("اكتب السعر أول"); return; } document.querySelectorAll("#shlist .sp").forEach(i => i.value = n); toast("انطبق على الكل، لا تنسى تحفظ"); };
$("sh-save").onclick = async () => {
  const rates = {};
  for (const row of document.querySelectorAll("#shlist .shrow")) {
    const p = num(row.querySelector(".sp").value);
    rates[row.dataset.g] = { price: p, days: row.querySelector(".sd").value.trim().slice(0, 30), off: !row.querySelector(".so").checked };
  }
  $("sh-save").disabled = true;
  try { await setDoc(doc(db, "settings", "shipping"), { rates, updated: serverTimestamp() }); shRates = rates; setup("ship", true); $("sh-note").innerHTML = ""; toast("انحفظت أجور التوصيل ✓ وتبين بالموقع هسه"); }
  catch (e) { toast("ما انحفظت: " + (e.code || e.message)); }
  $("sh-save").disabled = false;
};

/* ---------- موقع المحل على الخريطة ---------- */
let locSaved = null, locNow = null, locAcc = 0;
// يقبل: أرقام (31.5, 47.3)، درجات ودقائق، أو رابط خرائط Google الطويل
function parseLoc(raw) {
  let s = String(raw || "").replace(/[\u0660-\u0669]/g, d => d.charCodeAt(0) - 0x660).replace(/\u066b/g, ".").replace(/\u060c/g, ",").replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, "").trim();
  if (!s) return null;
  try { s = decodeURIComponent(s); } catch {}
  let p = null, m;
  if ((m = [...s.matchAll(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/g)].pop())) p = [m[1], m[2]];
  else if ((m = s.match(/[?&](?:q|query|ll|destination|daddr)=(?:loc:)?(-?\d+\.\d+),[\s+]*(-?\d+\.\d+)/i))) p = [m[1], m[2]];
  else if ((m = s.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/))) p = [m[1], m[2]];
  else if (/goo\.gl|g\.co\//i.test(s)) return { err: "هذا رابط مختصر وما بيه أرقام. افتحه، ودوس دوسة طويلة على المكان، وانسخ الأرقام اللي تطلع." };
  else if ((m = s.match(/(\d{1,3})\s*°\s*(\d{1,2})\s*['′’]\s*([\d.]+)\s*["″”]*\s*N[\s,+]*(\d{1,3})\s*°\s*(\d{1,2})\s*['′’]\s*([\d.]+)\s*["″”]*\s*E/i))) p = [+m[1] + m[2] / 60 + m[3] / 3600, +m[4] + m[5] / 60 + m[6] / 3600];
  else if ((m = s.match(/(-?\d{1,3}\.\d+)[°\s,;+NnEe]+(-?\d{1,3}\.\d+)/))) p = [m[1], m[2]];
  if (!p) return { err: "ما گدرت ألگى إحداثيات. لازم تكون رقمين مثل: 31.xxxxxx, 47.xxxxxx" };
  let [lat, lng] = p.map(x => Math.round(+x * 1e6) / 1e6);
  if (lat > 38.5 && lng < 38) [lat, lng] = [lng, lat];
  if (lat < 29 || lat > 37.5 || lng < 38.5 || lng > 49) return { err: "هاي الإحداثيات برا العراق، تأكد منها." };
  return { lat, lng };
}
const locKm = (a, b) => { const r = Math.PI / 180, x = (b.lng - a.lng) * r * Math.cos((a.lat + b.lat) / 2 * r), y = (b.lat - a.lat) * r; return Math.hypot(x, y) * 6371; };
function showLoc(p) {
  locNow = p && !p.err ? p : null;
  const msg = $("lc-msg"); msg.className = ""; msg.textContent = "";
  if (p?.err) { msg.className = "bad"; msg.textContent = p.err; }
  else if (locNow) {
    const km = locKm(locNow, { lat: 31.5247, lng: 47.2919 });
    if (km > 15) { msg.className = "warn"; msg.textContent = `انتبه: هذا المكان يبعد تقريباً ${Math.round(km)} كم عن مركز قلعة صالح. تأكد من الخريطة قبل الحفظ.`; }
    else if (locAcc > 60) { msg.className = "warn"; msg.textContent = `الدقة ضعيفة (${Math.round(locAcc)} متر تقريباً). جرب من التلفون والـGPS شغال، أو حط الإحداثيات بإيدك.`; }
    else msg.textContent = "تأكد إن العلامة على المحل بالضبط، وبعدها احفظ.";
    if (locSaved && locSaved.lat === locNow.lat && locSaved.lng === locNow.lng) { msg.className = ""; msg.textContent = "هذا المكان محفوظ، ويبين بالموقع هسه ✓"; }
  }
  const src = locNow ? `https://maps.google.com/maps?q=${locNow.lat},${locNow.lng}&z=17&hl=ar&output=embed` : "", f = $("lc-map").querySelector("iframe");
  if (!src) $("lc-map").innerHTML = ""; else if (!f || f.getAttribute("src") !== src) $("lc-map").innerHTML = `<iframe src="${esc(src)}" title="معاينة مكان المحل"></iframe>`;
  $("lc-save").disabled = !locNow || !!(locSaved && locSaved.lat === locNow.lat && locSaved.lng === locNow.lng); $("lc-del").hidden = !locSaved;
}
async function loadLoc() {
  try { const s = await getDoc(doc(db, "settings", "location")), v = s.exists() ? s.data() : null; locSaved = v && v.lat != null ? { lat: v.lat, lng: v.lng } : null; gmSaved = gmOk(v?.url); $("gm-in").value = gmSaved; gmDraw();
    $("lc-in").value = locSaved ? `${locSaved.lat}, ${locSaved.lng}` : ""; locAcc = 0; showLoc(locSaved); setup("loc", !!locSaved); }
  catch (e) { showLoc({ err: "ما گدرنا نقرا الموقع المحفوظ: " + (e.code || e.message) }); }
}
let locT; $("lc-in").oninput = () => { clearTimeout(locT); locNow = null; $("lc-save").disabled = true; locT = setTimeout(() => { locAcc = 0; showLoc(parseLoc($("lc-in").value)); }, 400); };
$("lc-gps").onclick = () => {
  if (!navigator.geolocation) { showLoc({ err: "هذا المتصفح ما يدعم تحديد الموقع." }); return; }
  const b = $("lc-gps"), t = b.textContent; b.disabled = true; b.textContent = "جاري تحديد موقعك...";
  const end = () => { b.disabled = false; b.textContent = t; };
  navigator.geolocation.getCurrentPosition(g => { end(); locAcc = g.coords.accuracy || 0; const p = parseLoc(`${g.coords.latitude.toFixed(6)}, ${g.coords.longitude.toFixed(6)}`); if (!p.err) $("lc-in").value = `${p.lat}, ${p.lng}`; showLoc(p); },
    e => { end(); showLoc({ err: e.code === 1 ? "لازم تسمح للمتصفح يستخدم موقعك، أو حط الإحداثيات بإيدك." : "ما گدرنا نحدد موقعك. شغل الـGPS وجرب مرة ثانية." }); }, { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 });
};
$("lc-save").onclick = async () => {
  if (!locNow) return; const p = locNow, b = $("lc-save"); b.disabled = true;
  try { await setDoc(doc(db, "settings", "location"), { ...p, updated: serverTimestamp() }, { merge: true }); locSaved = p; setup("loc", true); toast("انحفظ المكان ✓ والخريطة تبين بالموقع هسه"); } catch (e) { toast("ما انحفظ: " + (e.code || e.message)); }
  showLoc(p);
};
$("lc-del").onclick = async () => {
  if (!(await ask("تشيل الخريطة من الموقع؟", "شيلها", "الزبائن ما يشوفون الخريطة لحد ما تحط مكان جديد."))) return;
  try { if (gmSaved) await updateDoc(doc(db, "settings", "location"), { lat: deleteField(), lng: deleteField(), updated: serverTimestamp() }); else await deleteDoc(doc(db, "settings", "location")); locSaved = null; $("lc-in").value = ""; showLoc(null); setup("loc", false); toast("انشالت الخريطة"); } catch (e) { toast("ما انشالت: " + (e.code || e.message)); }
};
/* رابط المحل على خرائط Google: زر «موقعنا على الخريطة» بالتواصل والفوتر. للمالك بس */
let gmSaved = ""; const gmOk = A.gmaps;
function gmDraw() { $("gm-box").hidden = !isOwner; const t = $("gm-in").value.trim(), u = gmOk(t), m = $("gm-msg"); m.className = t && !u ? "bad" : ""; m.textContent = !t ? gmSaved ? "إذا حفظتها فارغة، الزر ينشال من الموقع." : "بعدها فارغة، والزر ما يبين للزبون." : !u ? "هذا مو رابط خرائط Google. افتح محلك بالخرائط، اضغط «مشاركة»، وانسخ الرابط." : u === gmSaved ? "محفوظ، والزر يبين بالموقع ✓" : "الرابط صحيح. اضغط حفظ حتى يبين الزر."; $("gm-save").disabled = t ? !u || u === gmSaved : !gmSaved; const o = $("gm-open"); o.hidden = !u; if (u) o.href = u; }
$("gm-in").oninput = gmDraw;
$("gm-save").onclick = async () => { const u = gmOk($("gm-in").value); $("gm-save").disabled = true; try { await setDoc(doc(db, "settings", "location"), { url: u || deleteField(), updated: serverTimestamp() }, { merge: true }); gmSaved = u; $("gm-in").value = u; toast(u ? "انحفظ ✓ وزر الخريطة يبين بالموقع هسه" : "انشال زر الخريطة ✓"); } catch (e) { toast("ما انحفظ: " + (e.code || e.message)); } gmDraw(); };

/* ---------- كودات الخصم ---------- */
let cps = null, cpEdit = null;
const cpNorm = s => String(s || "").replace(/[\u0660-\u0669]/g, d => d.charCodeAt(0) - 0x660).toUpperCase().replace(/[^A-Z0-9\u0621-\u064A_-]/g, "").slice(0, 30);
// نفس حساب السلة: على سعر المنتجات، والنسبة تتقرب لأقرب 250 لصالح الزبون
const cpDisc = (c, sub) => sub < (c.min || 0) ? 0 : Math.min(sub, c.type === "percent" ? Math.ceil(sub * c.value / 25000) * 250 : c.value);
const cpTxt = c => c.type === "percent" ? `${esc(c.value)}%` : fmt(c.value);
const cpState = c => !c.on ? ["موقوف", "st-delivered"] : c.end && c.end < wToday() ? ["خلصت مدته", "st-cancel"] : ["فعّال", "st-done"];
$("cp-tabs").onclick = e => { const b = e.target.closest("[data-w]"); if (!b) return; $("cp-tabs").querySelectorAll("button").forEach(x => x.classList.toggle("on", x === b)); Object.entries({ offers: ["cp-offers", "cp-ob"], codes: ["cp-head", "cp-codes"], chan: ["cp-h3", "cp-chan"] }).forEach(([w, a]) => a.forEach(i => { $(i).hidden = b.dataset.w !== w; })); };
async function loadCoupons() {
  try { const s = await getDocs(collection(db, "coupons")); cps = s.docs.map(d => ({ code: d.id, ...d.data() })).sort((a, b) => (b.created?.seconds || 0) - (a.created?.seconds || 0)); renderCoupons(); renderOrders(); }
  catch (e) { $("cplist").innerHTML = oops(e); }
}
function renderCoupons() {
  if (!cps) return;
  $("cplist").innerHTML = cps.length ? `<div class="pl">${cps.map(c => { const s = cpState(c), n = orders.filter(o => o.coupon === c.code && o.status !== "cancel").length;
    return `<div class="pr-row"><div class="t"><b><span class="code" dir="auto">${esc(c.code)}</span> خصم ${cpTxt(c)}</b> <span class="st ${s[1]}">${s[0]}</span>
      <small>${c.end ? "لحد " + wDay(c.end) : "بدون تاريخ انتهاء"}${c.min ? `، للطلبات من ${fmt(c.min)}` : ""}.${firstSnap ? "" : n ? ` انستخدم ${inOrd(n)}.` : " بعده ما انستخدم."}</small></div>
      <div class="r"><button class="btn btn-g btn-s" data-ct="${esc(c.code)}">${c.on ? "إيقاف" : "تفعيل"}</button><button class="ib" data-cc="${esc(c.code)}" aria-label="نسخ الكود" title="نسخ">${ic("copy")}</button><button class="ib" data-ce="${esc(c.code)}" aria-label="تعديل الكود" title="تعديل">${ic("edit")}</button><button class="ib del" data-cd="${esc(c.code)}" aria-label="حذف الكود" title="حذف">${ic("trash")}</button></div></div>`; }).join("")}</div>`
    : empty("ticket", "ماكو كودات بعد", "سوّي كود للعيد أو لزبائنك الدائمين، وانطيهم ياه.", "cp-add", "كود جديد");
}
const cpEx = () => { const p = $("cp-type").value === "percent", v = num($("cp-val").value), m = num($("cp-min").value) || 0; $("cp-vl").textContent = p ? "النسبة % *" : "مبلغ الخصم بالدينار *";
  const sub = Math.max(50000, m); $("cp-ex").textContent = v && (!p || v <= 100) ? `مثال: منتجات بـ ${fmt(sub)} تصير ${fmt(sub - cpDisc({ type: p ? "percent" : "amount", value: v, min: m }, sub))}، والتوصيل ينضاف عليها.` : ""; };
["cp-type", "cp-val", "cp-min"].forEach(i => { $(i).oninput = cpEx; });
function openCoupon(c) {
  cpEdit = c || null; $("cp-title").textContent = c ? "تعديل كود" : "كود خصم جديد";
  $("cp-code").value = c?.code || ""; $("cp-code").disabled = !!c; $("cp-type").value = c?.type || "percent"; $("cp-val").value = c?.value || ""; $("cp-min").value = c?.min || ""; $("cp-end").value = c?.end || ""; cpEx();
  $("cpmodal").classList.add("on");
}
$("cp-add").onclick = () => openCoupon(null);
$("cp-cancel").onclick = () => $("cpmodal").classList.remove("on");
$("cp-save").onclick = async () => {
  const code = cpEdit ? cpEdit.code : cpNorm($("cp-code").value), type = $("cp-type").value, value = num($("cp-val").value), end = $("cp-end").value;
  if (code.length < 3) { toast("اكتب كود من 3 حروف أو أرقام وفوگ"); return; }
  if (!value) { toast(type === "percent" ? "اكتب نسبة الخصم" : "اكتب مبلغ الخصم"); return; }
  if (type === "percent" && value > 100) { toast("النسبة لازم تكون من 1 إلى 100"); return; }
  if (end && end < wToday()) { toast("تاريخ الانتهاء فات"); return; }
  if (!cpEdit && (cps || []).some(c => c.code === code)) { toast("هذا الكود موجود، عدّله من القائمة"); return; }
  if (type === "percent" && value > 50 && !(await ask(`خصم ${value}% كبير، متأكد؟`, "إي، احفظه"))) return;
  $("cp-save").disabled = true;
  try { await setDoc(doc(db, "coupons", code), { type, value, min: num($("cp-min").value) || 0, end: end || "", on: cpEdit ? !!cpEdit.on : true, created: cpEdit?.created || serverTimestamp() }); $("cpmodal").classList.remove("on"); toast(`انحفظ الكود ${code} ✓`); loadCoupons(); }
  catch (e) { toast("ما انحفظ: " + (e.code || e.message)); }
  $("cp-save").disabled = false;
};
$("cplist").onclick = async e => {
  const d = e.target.dataset, c = (cps || []).find(x => x.code === (d.cc || d.ce || d.ct || d.cd)); if (!c) return;
  if (d.cc) { copyT(c.code, "انتسخ الكود"); return; }
  if (d.ce) { openCoupon(c); return; }
  if (d.cd && !(await ask(`تريد تحذف الكود ${c.code}؟`))) return;
  try { if (d.cd) await deleteDoc(doc(db, "coupons", c.code)); else await updateDoc(doc(db, "coupons", c.code), { on: !c.on }); toast(d.cd ? "انحذف الكود" : c.on ? "انوگف الكود" : "تفعّل الكود ✓"); loadCoupons(); }
  catch (err) { toast("ما صار: " + (err.code || err.message)); }
};
// تنبيه بالطلب الجديد إذا الخصم المكتوب ما يطابق الكود
// سعر الطلب الجديد ينحسب هنا من منتجاتك وكوداتك وأجور توصيلك بالقاعدة، مو من الأرقام اللي دزها جهاز الزبون. من توافق على الطلب ينحفظ بيه المحسوب
let itemsOk = false, loyOk = false;
function real(o) {
  if (o.status !== "new" || !itemsOk) return null; const sum = l => l.reduce((a, i) => a + (i.price || 0) * i.qty, 0);
  const its = o.items.map(i => { const p = items.find(x => x.id === i.id) || trash.products.find(x => x.id === i.id); return { id: i.id, name: p ? p.name : i.name, price: (p && p.price) || null, qty: i.qty }; }), sub = sum(its);
  const c = o.discount && cps ? cps.find(x => x.code === o.coupon) : null, disc = !o.discount ? 0 : !cps ? Math.min(good(o.discount), sub) : c && c.on && !(c.end && c.end < wToday()) ? cpDisc(c, sub) : 0;
  const pd = !o.pointsDisc ? 0 : !loyOk ? Math.min(good(o.pointsDisc), sub - disc) : !loySet?.on ? 0 : Math.floor(Math.min(good(o.pointsDisc), good(o.points) * loySet.val, (sub - disc) * loySet.max / 100)), sr = shRates && shRates[o.gov], dl = !shOk ? o.delivery ?? null : !shRates ? null : sr && !sr.off && sr.price != null ? sr.price : null;
  const n = { items: its, subtotal: sub, discount: disc, pointsDisc: pd, delivery: dl, total: sub - disc - pd + (dl || 0), priceUnknown: its.some(i => !i.price), ...(o.points && !pd ? { points: 0 } : {}) };
  n.diff = its.some((x, k) => (x.price || null) !== (o.items[k].price || null)) || n.total !== (o.total || 0); return n;
}
const eff = o => { const n = real(o); if (!n) return o; const { diff, ...x } = n; return { ...o, ...x }; };
const prWarn = o => { const n = real(o); if (!n) return ""; const l = o.items.map((i, k) => { const p = n.items[k], had = items.some(x => x.id === i.id) || trash.products.some(x => x.id === i.id); return !had ? `«${esc(i.name)}» ما موجود بمنتجاتك، فما انحسب سعره${i.price ? `. جهاز الزبون كاتبه ${fmt(i.price)}` : ""}` : (p.price || null) !== (i.price || null) ? `«${esc(p.name)}» جهاز الزبون دز سعره ${i.price ? fmt(i.price) : "فارغ"}، وسعرك ${p.price ? fmt(p.price) : "فارغ"}` : ""; }).filter(Boolean);
  if (n.diff && n.total !== (o.total || 0)) l.push(`المجموع اللي دزه الزبون ${fmt(o.total)}، والمحسوب من أسعارك ${fmt(n.total)}`); return l.length ? l.slice(0, 5).join("<br>") + "<br>الأرقام اللي تشوفها بالطلب من أسعارك إنت، وهي اللي تنحفظ من توافق." : ""; };
const cpWarn = o => { if (!o.discount || o.status !== "new" || !cps) return ""; const c = cps.find(x => x.code === o.coupon); return !c ? "هذا الكود ما موجود باللوحة، تأكد قبل ما توافق" : !c.on || (c.end && c.end < wToday()) ? "هذا الكود موقوف أو خلصت مدته، فالخصم ما محسوب" : !itemsOk && cpDisc(c, o.subtotal || 0) !== o.discount ? "الخصم ما يطابق الكود، تأكد قبل ما توافق" : ""; };

/* ---------- وصولات الضمان ---------- */
let wars = null, waEdit = null;
const wToday = () => new Date(Date.now() + 108e5).toISOString().slice(0, 10); // بتوقيت بغداد
const wAdd = (s, d) => { let [y, m, dd] = s.split("-").map(Number); const n = +d.slice(1);
  if (d[0] === "d") return new Date(Date.UTC(y, m - 1, dd + n)).toISOString().slice(0, 10);
  const last = new Date(Date.UTC(y, m - 1 + n + 1, 0)).getUTCDate(); return new Date(Date.UTC(y, m - 1 + n, Math.min(dd, last))).toISOString().slice(0, 10); };
const wDay = s => s ? new Date(s + "T12:00:00Z").toLocaleDateString(LOC, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }) : "";
const wLeft = w => Math.round((Date.parse(w.end) - Date.parse(wToday())) / 864e5);
$("wa-tabs").onclick = e => { const b = e.target.closest("[data-w]"); if (!b) return; $("wa-tabs").querySelectorAll("button").forEach(x => x.classList.toggle("on", x === b)); ["wa-h1", "wa-list"].forEach(i => { $(i).hidden = b.dataset.w !== "list"; }); ["wa-h2", "wa-text"].forEach(i => { $(i).hidden = b.dataset.w !== "text"; }); };
async function loadWarr() {
  try { const s = await getDocs(collection(db, "warranties")); wars = s.docs.map(d => ({ no: d.id, ...d.data() })).sort((a, b) => (b.updated?.seconds || 0) - (a.updated?.seconds || 0)); renderWarr(); renderRepairs(); if (usersOk) renderCust(); }
  catch (e) { $("walist").innerHTML = oops(e); }
}
function renderWarr() {
  if (!wars) return; const q = rnorm($("wa-q").value) || $("wa-q").value.trim().toLowerCase();
  const list = wars.filter(w => !q || w.no.includes(q) || String(w.item || "").toLowerCase().includes(q.toLowerCase()));
  $("walist").innerHTML = list.length ? `<div class="pl">${list.map(w => { const l = wLeft(w);
    return `<div class="pr-row"><div class="t"><b>${esc(w.item)}</b> <span class="st ${l >= 0 ? "st-done" : "st-cancel"}">${l >= 0 ? "بالضمان" : "خلص"}</span>
      <small>وصل <span dir="ltr">${esc(w.no)}</span>، ${w.kind === "device" ? "جهاز" : "تصليح"}. من ${wDay(w.start)} إلى ${wDay(w.end)}${l > 0 ? `، باقي ${cnt(l, "يوم واحد", "يومين", "أيام", "يوم")}` : l === 0 ? "، اليوم آخر يوم" : ""}.</small></div>
      <div class="r"><button class="ib" data-we="${esc(w.no)}" aria-label="تعديل الضمان" title="تعديل">${ic("edit")}</button><button class="ib del" data-wd="${esc(w.no)}" aria-label="حذف الضمان" title="حذف">${ic("trash")}</button></div></div>`; }).join("")}</div>`
    : wars.length ? empty("search", "ماكو نتائج") : empty("shield", "ماكو وصولات ضمان بعد", "سجّل الضمان من هنا، أو من وصل الصيانة بعد ما يستلمه الزبون.", "wa-add", "ضمان جديد");
}
$("wa-q").oninput = renderWarr;
// w: ضمان موجود للتعديل، r: وصل صيانة ينعبي منه
function openWarr(w, r) {
  waEdit = w ? w.no : null; $("wa-title").textContent = w ? "تعديل ضمان" : "ضمان جديد";
  $("wa-no").value = w?.no || r?.no || ""; $("wa-no").disabled = !!(w || r); $("wa-kind").value = w?.kind || "repair"; $("wa-item").value = w?.item || ""; $("wa-start").value = w?.start || wToday(); $("wa-dur").value = ""; $("wa-end").value = w?.end || "";
  if (r) fillFromRepair(r);
  $("wamodal").classList.add("on");
}
function fillFromRepair(r) {
  $("wa-kind").value = "repair"; $("wa-item").value = [r.device, r.issue].filter(Boolean).join(" — ").slice(0, 120);
  const h = (r.history || []).filter(x => x?.s === "delivered").pop(); if (h?.t) $("wa-start").value = new Date(h.t + 108e5).toISOString().slice(0, 10);
}
const waCalc = () => { const s = $("wa-start").value, d = $("wa-dur").value; if (s && d) $("wa-end").value = wAdd(s, d); };
$("wa-start").onchange = waCalc; $("wa-dur").onchange = waCalc; $("wa-end").onchange = () => { $("wa-dur").value = ""; };
$("wa-no").onchange = () => { const r = reps.find(x => x.no === rnorm($("wa-no").value)); if (r && !$("wa-item").value.trim()) { fillFromRepair(r); waCalc(); toast("لگينا الوصل بالصيانة وعبّينا المعلومات"); } };
$("wa-add").onclick = () => openWarr(null);
$("wa-cancel").onclick = () => $("wamodal").classList.remove("on");
$("wa-save").onclick = async () => {
  const no = waEdit || rnorm($("wa-no").value), item = $("wa-item").value.trim(), start = $("wa-start").value, end = $("wa-end").value;
  if (!no) { toast("اكتب رقم الوصل (أرقام أو حروف إنگليزية)"); return; }
  if (!item) { toast("اكتب الجهاز أو التصليح"); return; }
  if (!start) { toast("حدد تاريخ البداية"); return; }
  if (!end) { toast("اختار المدة أو تاريخ الانتهاء"); return; }
  if (end < start) { toast("تاريخ الانتهاء قبل البداية"); return; }
  if (!waEdit && (wars || []).some(w => w.no === no)) { toast("هذا الوصل مسجل إله ضمان، عدّله من القائمة"); return; }
  $("wa-save").disabled = true;
  try { await setDoc(doc(db, "warranties", no), { kind: $("wa-kind").value, item: item.slice(0, 120), start, end, updated: serverTimestamp() }); $("wamodal").classList.remove("on"); toast(`انحفظ ضمان وصل ${no} ✓`); loadWarr(); }
  catch (e) { toast("ما انحفظ: " + (e.code || e.message)); }
  $("wa-save").disabled = false;
};
$("walist").onclick = async e => {
  const ed = e.target.dataset.we; if (ed) { openWarr(wars.find(w => w.no === ed)); return; }
  const no = e.target.dataset.wd; if (!no || !(await ask(`تريد تحذف ضمان وصل ${no}؟`))) return;
  try { await deleteDoc(doc(db, "warranties", no)); toast("انحذف الضمان"); loadWarr(); } catch (err) { toast("ما انحذف: " + (err.code || err.message)); }
};
$("rlist").addEventListener("click", e => { const no = e.target.dataset.rw; if (!no) return; const w = (wars || []).find(x => x.no === no); openWarr(w || null, w ? null : reps.find(r => r.no === no)); });

/* ---------- صفحة الضمان والإرجاع ---------- */
// نص مقترح رمادي. ما ينحفظ ولا يطلع للزبون إلا إذا المالك استخدمه وضغط حفظ. [اللي بين قوسين] لازم يتعبى أول
const WR_TIP = ["الأجهزة المستعملة: [اكتب المدة].\nالإكسسوارات: [اكتب المدة].\nالضمان يبدي من يوم الاستلام، وما يمشي إلا برقم الوصل.", "الأعطال اللي تطلع من الجهاز أو القطعة نفسها بالاستخدام العادي.\nإذا طلع العطل من عدنا، نصلحه أو نبدل القطعة بدون أي أجور.", "الكسر والطيح ودخول الماي.\nالجهاز اللي انفتح أو تصلح بمحل ثاني بعد ما استلمته.\nالخدوش وتلف الشكل الخارجي.", "كل تصليح عليه ضمان [اكتب المدة] على نفس القطعة ونفس العطل.\nإذا رجع نفس العطل خلال المدة، نفحصه ونصلحه مجاناً.", "تگدر تبدل المنتج خلال [اكتب المدة] إذا بعده بعلبته وما مستعمل.\nاللزگات والكفرات ما تترجع بعد ما تتركب.", "جيب الجهاز ورقم الوصل للمحل، أو دزلنا على الواتساب صورة العطل ورقم الوصل.\nنفحصه ونرد عليك بالنتيجة."];
const gap = t => /\[[^\]]*\]/.test(t); const useTip = (el, t) => { el.value = t; el.dispatchEvent(new Event("input", { bubbles: true })); el.focus(); const m = t.match(/\[[^\]]*\]/); if (m) el.setSelectionRange(m.index, m.index + m[0].length); };
const WR_DEF = ["مدة الضمان", "شنو يشمل الضمان", "شنو ما يشمل الضمان", "ضمان التصليح", "التبديل والإرجاع", "شلون تقدم طلب ضمان أو إرجاع"];
async function loadWar() {
  try {
    const s = await getDoc(doc(db, "settings", "warranty")), v = s.exists() ? s.data().sections || [] : null;
    $("wrlist").innerHTML = WR_DEF.map((t, i) => { const x = v ? v[i] || { title: "", text: "" } : { title: t, text: "" };
      return `<div class="wrsec"><input class="wt" maxlength="80" value="${esc(x.title)}" placeholder="عنوان القسم" aria-label="عنوان القسم ${i + 1}"><textarea class="wx" maxlength="2000" placeholder="${esc(WR_TIP[i])}" aria-label="نص القسم ${i + 1}">${esc(x.text)}</textarea><button type="button" class="lnk sugg" data-tip="${i}"${x.text ? " hidden" : ""}>استخدم النص المقترح وعدّل عليه</button></div>`; }).join("");
    $("wr-save").disabled = false; setup("war", !!(v || []).some(x => x.text));
  } catch (e) { $("wrlist").innerHTML = oops(e); }
}
$("wrlist").addEventListener("click", e => { const b = e.target.closest("[data-tip]"); if (b) useTip(b.parentNode.querySelector(".wx"), WR_TIP[+b.dataset.tip]); });
$("wrlist").addEventListener("input", e => { const b = e.target.classList.contains("wx") && e.target.parentNode.querySelector(".sugg"); if (b) b.hidden = !!e.target.value.trim(); });
$("wr-save").onclick = async () => {
  const sections = [...document.querySelectorAll("#wrlist .wrsec")].map(r => ({ title: r.querySelector(".wt").value.trim(), text: r.querySelector(".wx").value.trim() }));
  const lost = sections.find(x => !x.title && x.text); if (lost) { toast("أكو قسم بيه نص وبدون عنوان، اكتب عنوانه"); return; } const g0 = sections.find(x => gap(x.text)); if (g0) { toast(`كمّل اللي بين القوسين [ ] بقسم «${g0.title}»`); return; }
  const b = $("wr-save"); b.disabled = true;
  try { await setDoc(doc(db, "settings", "warranty"), { sections, updated: serverTimestamp() }); setup("war", sections.some(x => x.text)); toast("انحفظ ✓ ويبين بالصفحة هسه"); } catch (e) { toast("ما انحفظ: " + (e.code || e.message)); }
  b.disabled = false;
};

/* ---------- العروض ---------- */
let offers = [], oEdit = null, opics = [];
async function loadOffers() {
  try { const s = await getDocs(collection(db, "offers")); offers = s.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => (b.ends || 0) - (a.ends || 0)); renderOffers(); }
  catch (e) { $("oflist").innerHTML = oops(e); }
}
const omoney = (n, c) => n == null ? "" : c === "USD" ? "$" + Number(n).toLocaleString("en-US") : Number(n).toLocaleString("en-US") + " د.ع";
const oState = o => o.active === false ? ["موقوف", "st-delivered"] : (o.ends || 0) <= Date.now() ? ["منتهي", "st-cancel"] : ["فعّال", "st-done"];
let ofSoon = false; $("of-soon").onclick = () => { ofSoon = false; renderOffers(); };
function renderOffers() {
  ping("data");
  const q = $("o-q").value.trim().toLowerCase();
  const list = offers.filter(o => (!ofSoon || (o.active !== false && o.ends > Date.now() && o.ends - Date.now() <= 3 * 864e5)) && (!q || String(o.title).toLowerCase().includes(q)));
  $("of-soon").hidden = !ofSoon;
  $("oflist").innerHTML = list.length ? list.map(o => { const [s, c] = oState(o); return `<article class="item"><div class="th">${o.cover ? `<img src="${esc(A.src(o.cover))}" alt="">` : ic("tag")}<span class="st ${c}">${s}</span></div>
    <div class="info"><b>${esc(o.title)}</b><span class="pr">${omoney(o.newPrice, o.currency) || "بدون سعر"}${o.oldPrice ? `<s>${omoney(o.oldPrice, o.currency)}</s>` : ""}</span><small>ينتهي ${o.ends ? when(o.ends / 1000) : "بدون تاريخ"}</small></div>
    <div class="acts"><button class="btn btn-g btn-s" data-oe="${esc(o.id)}">${ic("edit")}تعديل</button><button class="ib del" data-od="${esc(o.id)}" aria-label="حذف العرض" title="حذف">${ic("trash")}</button></div></article>`; }).join("")
    : offers.length ? empty("search", "ماكو نتائج") : empty("tag", "ماكو عروض بعد", "ضيف أول عرض بصورة وسعر ومدة.", "b-oadd", "عرض جديد");
}
$("o-q").oninput = renderOffers;
function drawOGal() {
  $("ogal").innerHTML = (opics[0] ? `<div class="g"><img src="${esc(A.src(opics[0]))}" alt=""><button class="rm" data-orm="1" aria-label="حذف الصورة">×</button><span class="cv">الغلاف</span></div>` : "")
    + (OA.busy ? `<div class="add">جاري تجهيز الصورة...</div>` : !opics.length ? `<div class="add" id="o-gadd"><div><b>＋</b>أضف صورة</div></div>` : "");
  const a = $("o-gadd"); if (a) a.onclick = () => $("ofile").click(); OA.box();
}
$("ogal").onclick = e => { if (e.target.closest("[data-orm]")) { const [x] = opics.splice(0); drawOGal(); OA.moved(x); } };
$("ofile").onchange = () => { const f = $("ofile").files[0]; $("ofile").value = ""; if (f) OA.add([f]); };
const OA = artist({ d: { $, A, ic, toast, loadImg: x => loadImg(x) }, box: "o-art", sw: "o-art-on", W: 1333, get: () => opics, redraw: () => drawOGal(), fields: ["o-title", "o-desc"], plain: async f => makeCover(await shrink(f, 1000, 150000)), out: c => encode(fitC(c, 800, 600), 65000),
  spec: () => ({ name: $("o-title").value.trim(), desc: $("o-desc").value, brand: "" }), noName: "اكتب اسم العرض جوه وينكتب على الصورة وحده.", hint: "الاسم والوصف ينأخذون من خانات العرض. السعر والخصم يبينون بالكارت، فما ينكتبون على الصورة." });
const toLocalInput = ms => { const d = new Date(ms - new Date(ms).getTimezoneOffset() * 60000); return d.toISOString().slice(0, 16); };
function openOffer(o) {
  oEdit = o ? o.id : null; opics = o?.cover ? [o.cover] : [];
  $("om-title").textContent = o ? "تعديل عرض" : "عرض جديد";
  $("o-title").value = o?.title || ""; $("o-desc").value = o?.desc || "";
  $("o-old").value = o?.oldPrice ?? ""; $("o-new").value = o?.newPrice ?? "";
  $("o-cur").value = o?.currency || "IQD"; $("o-active").value = o?.active === false ? "0" : "1";
  $("o-ends").value = toLocalInput(o?.ends || Date.now() + 7 * 86400000);
  OA.open(o); drawOGal(); $("omodal").classList.add("on");
}
$("b-oadd").onclick = () => openOffer(null);
$("o-cancel").onclick = () => $("omodal").classList.remove("on");
$("o-save").onclick = async () => {
  const title = $("o-title").value.trim(); if (!title) { toast("اكتب اسم العرض"); return; }
  const ends = new Date($("o-ends").value).getTime(); if (!ends) { toast("حدد وكت انتهاء العرض"); return; }
  if (OA.busy) { toast("انتظر لحد ما تخلص الصورة"); return; }
  const op = num($("o-old").value), np = num($("o-new").value);
  if (op != null && np != null && np >= op) { toast("سعر العرض لازم يكون أقل من السعر قبل"); return; }
  $("o-save").disabled = true; await OA.flush(); const art = await OA.pack();
  const data = { title: title.slice(0, 80), desc: $("o-desc").value.trim().slice(0, 160), oldPrice: op, newPrice: np, currency: $("o-cur").value,
    ends, active: $("o-active").value === "1", cover: opics[0] || null, art, updated: serverTimestamp() };
  try {
    if (oEdit) await updateDoc(doc(db, "offers", oEdit), data);
    else await addDoc(collection(db, "offers"), { ...data, created: serverTimestamp() });
    $("omodal").classList.remove("on"); toast("انحفظ العرض ✓"); loadOffers();
  } catch (e) { toast("ما انحفظ: " + (e.code || e.message)); }
  $("o-save").disabled = false;
};
$("oflist").onclick = async e => {
  const ed = e.target.closest("[data-oe]"); if (ed) { openOffer(offers.find(o => o.id === ed.dataset.oe)); return; }
  const dl = e.target.closest("[data-od]"); if (!dl) return; const o = offers.find(x => x.id === dl.dataset.od);
  if (!(await ask(`تريد تحذف عرض «${o.title}»؟`))) return;
  try { await deleteDoc(doc(db, "offers", o.id)); toast("انحذف"); loadOffers(); } catch (err) { toast("ما انحذف: " + (err.code || err.message)); }
};

/* ---------- الأجهزة المستعملة ---------- */
const UST = { available: "متوفر", reserved: "محجوز", sold: "انباع" };
let used = [], uEdit = null, upics = [], ufil = "active";
async function loadUsed() {
  try { const s = await getDocs(collection(db, "usedDevices")); const all = s.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => (b.created?.seconds || 0) - (a.created?.seconds || 0)); used = all.filter(u => !u.del); trash.usedDevices = all.filter(u => u.del); renderUsed(); ping("trash"); }
  catch (e) { $("ulist").innerHTML = oops(e); }
}
const uprice = u => u.price ? (u.currency === "IQD" ? Number(u.price).toLocaleString("en-US") + " د.ع" : "$" + Number(u.price).toLocaleString("en-US")) : "بدون سعر";
function renderUsed() {
  ping("data");
  const F = { active: ["المعروضة", u => u.status !== "sold"], reserved: ["المحجوزة", u => u.status === "reserved"], sold: ["المباعة", u => u.status === "sold"], all: ["الكل", () => true] };
  $("ufilter").innerHTML = chips(F, ufil, used);
  const q = $("u-q").value.trim().toLowerCase();
  const list = used.filter(F[ufil][1]).filter(u => !q || String(u.model).toLowerCase().includes(q));
  $("ulist").innerHTML = list.length ? list.map(u => `<article class="item"><div class="th">${u.cover ? `<img src="${esc(A.src(u.cover))}" alt="">` : ic("mobile")}</div>
    <div class="info"><b dir="ltr" style="text-align:right">${esc(u.model)}</b><span class="pr">${uprice(u)}</span><small>${[u.storage, u.condition, u.battery ? `بطارية ${u.battery}%` : ""].filter(Boolean).map(esc).join("، ")}</small></div>
    <div class="acts"><select data-us="${esc(u.id)}" aria-label="حالة الجهاز">${Object.entries(UST).map(([k, t]) => `<option value="${k}" ${k === (u.status || "available") ? "selected" : ""}>${t}</option>`).join("")}</select><button class="ib" data-ue="${esc(u.id)}" aria-label="تعديل الجهاز" title="تعديل">${ic("edit")}</button><button class="ib del" data-ud="${esc(u.id)}" aria-label="حذف الجهاز" title="حذف">${ic("trash")}</button></div></article>`).join("")
    : used.length ? empty("mobile", "ماكو أجهزة هنا") : empty("mobile", "ماكو أجهزة مستعملة بعد", "ضيف الجهاز بصوره وحالته وسعره.", "b-uadd", "جهاز جديد");
}
$("u-q").oninput = renderUsed;
$("ufilter").onclick = e => { const b = e.target.closest("[data-f]"); if (b) { ufil = b.dataset.f; renderUsed(); } };
function drawUGal() {
  $("ugal").innerHTML = upics.map((s, i) => `<div class="g" data-cv="${i}"><img src="${esc(A.src(s))}" alt=""><button class="rm" data-rm="${i}" aria-label="حذف الصورة">×</button>${i ? `<span class="mk">خليها غلاف</span>` : `<span class="cv">الغلاف</span>`}</div>`).join("")
    + (UA.busy ? `<div class="add">جاري تجهيز ${UA.busy} صورة...</div>` : "")
    + (upics.length + UA.busy < 4 ? `<div class="add" id="u-gadd"><div><b>＋</b>أضف صور</div></div>` : "");
  const a = $("u-gadd"); if (a) a.onclick = () => $("ufile").click(); UA.box();
}
$("ugal").onclick = e => {
  const rm = e.target.closest("[data-rm]"); if (rm) { const [x] = upics.splice(Number(rm.dataset.rm), 1); drawUGal(); UA.moved(x); return; }
  const cv = e.target.closest("[data-cv]"); if (cv && Number(cv.dataset.cv) > 0) { const [x] = upics.splice(Number(cv.dataset.cv), 1); upics.unshift(x); drawUGal(); UA.moved(); }
};
$("ufile").onchange = () => {
  const files = [...$("ufile").files].slice(0, 4 - upics.length); $("ufile").value = "";
  if (!files.length) { toast("الحد الأعلى 4 صور"); return; } UA.add(files);
};
// التصميم للغلاف بس. باقي صور المستعمل تبقى حقيقية حتى الزبون يشوف حالة الجهاز مثل ما هي
const fitC = (c, w, h) => { const r = document.createElement("canvas"); r.width = w; r.height = h; const x = r.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(c, 0, 0, w, h); return r; };
const uMaker = m => /iphone|ipad|airpods|macbook|آيفون|ايفون/i.test(m) ? "Apple" : /galaxy|samsung|سامسونگ|سامسونج/i.test(m) ? "Samsung" : /redmi|xiaomi|poco|شاومي|ريدمي/i.test(m) ? "Xiaomi" : (m.match(/^[a-z]{3,14}(?![a-z])/i) || [""])[0];
const UA = artist({ d: { $, A, ic, toast, loadImg: x => loadImg(x) }, box: "u-art", sw: "u-art-on", W: 1333, coverOnly: true, get: () => upics, redraw: () => drawUGal(), fields: ["u-model", "u-storage", "u-cond", "u-bat", "u-war"], plain: f => shrink(f, 1000, 150000), out: c => encode(fitC(c, 1200, 900), 150000),
  spec: () => { const m = $("u-model").value.trim(), v = k => $(k).value.trim(), b = num(v("u-bat")), w = v("u-war"); return { name: m, brand: uMaker(m), chips: [v("u-storage"), b ? `بطارية ${Math.min(100, b)}%` : "", w ? (/ضمان|بدون|بلا/.test(w) ? w : "ضمان " + w) : "", "مستعمل " + v("u-cond")].filter(Boolean) }; },
  noName: "اكتب الموديل جوه وينكتب على الصورة وحده.", hint: "الموديل والسعة والبطارية والضمان والحالة تنأخذ من خانات الجهاز. باقي الصور ما نغيرها، حتى الزبون يشوف حالة الجهاز الحقيقية." });
// غلاف 4:3 خفيف للكارت
async function makeCover(dataUrl, W = 640, H = 480, max = 50000) {
  const im = await loadImg(dataUrl), c = document.createElement("canvas"); c.width = W; c.height = H;
  const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, W, H);
  const k = Math.max(W / im.naturalWidth, H / im.naturalHeight), w = im.naturalWidth * k, h = im.naturalHeight * k;
  x.drawImage(im, (W - w) / 2, (H - h) / 2, w, h);
  return encode(c, max);
}
function openUsed(u) {
  uEdit = u ? u.id : null; upics = u?.pics ? [...u.pics] : [];
  $("um-title").textContent = u ? "تعديل جهاز" : "جهاز مستعمل جديد";
  $("u-model").value = u?.model || ""; $("u-storage").value = u?.storage || ""; $("u-cond").value = u?.condition || "ممتاز";
  $("u-bat").value = u?.battery ?? ""; $("u-war").value = u?.warranty || ""; $("u-price").value = u?.price ?? "";
  $("u-cur").value = u?.currency || "USD"; $("u-status").value = u?.status || "available"; UA.open(u);
  A.SPECS.forEach(([k]) => { $("u-s-" + k).value = u?.specs?.[k] || ""; }); drawUGal(); $("umodal").classList.add("on");
}
$("b-uadd").onclick = () => openUsed(null);
$("u-cancel").onclick = () => $("umodal").classList.remove("on");
$("u-save").onclick = async () => {
  const model = $("u-model").value.trim(); if (!model) { toast("اكتب الموديل"); return; }
  if (UA.busy) { toast("انتظر لحد ما تخلص الصور"); return; }
  $("u-save").disabled = true;
  await UA.flush(); const art = await UA.pack(); let cover = null; try { const c = art && await UA.card().catch(() => null); cover = c ? encode(fitC(c, 800, 600), 65000) : upics.length ? await makeCover(upics[0], ...(art ? [800, 600, 65000] : [])) : null; } catch {}
  const bat = num($("u-bat").value), pr = num($("u-price").value);
  const data = { model: model.slice(0, 80), storage: $("u-storage").value.trim().slice(0, 30), condition: $("u-cond").value, battery: bat == null ? null : Math.min(100, bat),
    warranty: $("u-war").value.trim().slice(0, 40), price: pr, currency: $("u-cur").value, status: $("u-status").value, pics: upics, cover, art, picCount: upics.length, specs: specRead("u"), updated: serverTimestamp() };
  try {
    if (uEdit) await updateDoc(doc(db, "usedDevices", uEdit), data);
    else await addDoc(collection(db, "usedDevices"), { ...data, created: serverTimestamp() });
    $("umodal").classList.remove("on"); toast("انحفظ الجهاز ✓"); loadUsed();
  } catch (e) { toast("ما انحفظ: " + (e.code || e.message)); }
  $("u-save").disabled = false;
};
$("ulist").onchange = async e => { const id = e.target.dataset.us; if (!id) return;
  try { await updateDoc(doc(db, "usedDevices", id), { status: e.target.value, updated: serverTimestamp() }); toast("انحدثت ✓"); loadUsed(); } catch (err) { toast("ما انحدثت: " + (err.code || err.message)); } };
$("ulist").onclick = async e => {
  const ed = e.target.closest("[data-ue]"); if (ed) { openUsed(used.find(u => u.id === ed.dataset.ue)); return; }
  const dl = e.target.closest("[data-ud]"); if (!dl) return; const u = used.find(x => x.id === dl.dataset.ud);
  if (!(await ask(`تريد تحذف ${u.model}؟`, "حذف", `ينتقل لـ«المحذوفات» بصفحة المنتجات، وتگدر ترجعه خلال ${C.trashDays} يوم.`))) return;
  try { await updateDoc(doc(db, "usedDevices", u.id), { del: serverTimestamp() }); toast("انتقل الجهاز للمحذوفات ✓"); loadUsed(); } catch (err) { toast("ما انحذف: " + (err.code || err.message)); }
};

/* ---------- أسعار التصليح ---------- */
let prices = [], pricesOk = false;
const num = v => { const n = parseInt(String(v ?? "").replace(/[\u0660-\u0669]/g, d => d.charCodeAt(0) - 0x660).replace(/[^\d]/g, ""), 10); return isNaN(n) ? null : n; };
const pid = (b, m) => (b + "-" + m).toLowerCase().replace(/[^a-z0-9\u0600-\u06ff]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 120) || String(Date.now());
async function loadPrices() {
  try { const s = await getDocs(collection(db, "repairPrices")); prices = s.docs.map(d => ({ id: d.id, ...d.data() })); pricesOk = true; renderPrices(); }
  catch (e) { $("plist").innerHTML = oops(e); }
}
const renderPrices = () => { ping("prices"); ping("data"); }; // العرض والتعديل والاستيراد بـ admin-prices.js

/* ---------- آراء الزبائن ---------- */
// الزبون يكتب، والمحل ينشر أو يخفي أو يحذف بس. كلام الزبون ما ينعدل من هنا.
const RST = { pending: ["جديد", "st-new"], ok: ["منشور", "st-done"], hidden: ["مخفي", "st-delivered"] };
let rvs = null, unsubR = null;
function watchReviews() {
  if (unsubR) unsubR();
  unsubR = onSnapshot(collection(db, "reviews"), snap => {
    const before = rvs && new Set(rvs.filter(r => r.status === "pending").map(r => r.id));
    rvs = snap.docs.map(d => A.safeText({ id: d.id, ...d.data() }, ["name", "text"])).sort((a, b) => (b.status === "pending") - (a.status === "pending") || (b.created?.seconds || Date.now() / 1000) - (a.created?.seconds || Date.now() / 1000));
    if (before && rvs.some(r => r.status === "pending" && !before.has(r.id))) toast("وصل رأي جديد");
    renderReviews(); if (usersOk) renderCust();
  }, e => { $("rvlist").innerHTML = oops(e); });
}
const starsOf = r => { const n = Math.min(5, +r.stars || 0); return `<div class="stars" role="img" aria-label="${n} من 5 نجوم">${"★".repeat(n)}${"☆".repeat(5 - n)}</div>`; };
function renderReviews() {
  if (!rvs) return;
  const n = rvs.filter(r => r.status === "pending").length; ["n-rv", "n-rv2"].forEach(i => { $(i).hidden = !n; $(i).textContent = n; }); renderTodo();
  $("rvlist").innerHTML = rvs.length ? rvs.map(r => { const s = RST[r.status] || RST.pending, os = orders.filter(o => o.uid === r.id && o.status !== "cancel");
    return `<article class="ord ${r.status === "pending" ? "new" : ""}"><div class="oh"><h3><button class="lnk" data-cu="${esc(r.id)}">${esc(r.name)}</button></h3><span class="st ${s[1]}">${s[0]}</span><time>${when(r.created?.seconds)}</time></div>
      ${starsOf(r)}<p class="rtx">${esc(r.text)}</p>
      ${firstSnap ? "" : `<p class="meta" style="margin-top:8px">${os.length ? `زبون عنده ${cnt(os.length, "طلب واحد", "طلبين", "طلبات", "طلب")}، آخرها <span dir="ltr">${esc(os[0].no || "")}</span>.` : "ما عنده طلب من الموقع بهذا الحساب."}</p>`}
      <div class="oa">${r.status === "ok" ? `<button class="btn btn-g btn-s" data-rs="hidden" data-id="${esc(r.id)}">إخفاء</button>` : `<button class="btn btn-p btn-s" data-rs="ok" data-id="${esc(r.id)}">انشر</button>`}${r.status === "pending" ? `<button class="btn btn-g btn-s" data-rs="hidden" data-id="${esc(r.id)}">لا تنشره</button>` : ""}<span class="sp"></span><button class="ib del" data-rs="del" data-id="${esc(r.id)}" aria-label="حذف الرأي" title="حذف">${ic("trash")}</button></div></article>`; }).join("")
    : empty("star", "ماكو آراء بعد", "دز رابط الكتابة لزبائنك اللي تعاملوا وياك.");
}
$("rvlist").onclick = async e => {
  const b = e.target.closest("[data-rs]"); if (!b) return; const id = b.dataset.id, to = b.dataset.rs;
  if (to === "del" && !(await ask("تريد تحذف هذا الرأي؟"))) return;
  b.disabled = true;
  try { if (to === "del") await deleteDoc(doc(db, "reviews", id)); else await updateDoc(doc(db, "reviews", id), { status: to }); toast(to === "ok" ? "انتشر الرأي بالموقع ✓" : to === "del" ? "انحذف الرأي" : "الرأي مخفي هسه"); }
  catch (err) { b.disabled = false; toast("ما صار: " + (err.code || err.message)); }
};
$("rv-link").onclick = () => copyT(location.origin + "/review.html", "انتسخ الرابط");

/* ---------- المشرفين ---------- */
let admins = [], admEdit = null;
const permTxt = p => { if (!p) return "كل الأقسام، بدون الحذف وبدون إدارة المشرفين"; if (p.all) return "كل الأقسام، والحذف، وإدارة المشرفين"; const l = Object.keys(PN).filter(k => p[k]).map(k => PN[k]); return l.length > 4 ? l.slice(0, 3).join("، ") + `، و${l.length - 3} غيرها` : l.join("، ") || "بدون أي صلاحية"; };
async function loadAdmins() {
  $("adm-note").textContent = "تختار لكل مشرف شنو يشوف ويعدّل باللوحة.";
  const me = auth.currentUser, my = (me?.email || "").toLowerCase();
  const row = (em, o) => { const mine = !!em && em === my, nm = o.name || (mine && me.displayName) || em.split("@")[0], ed = !o.own && !mine;
    return `<div class="pr-row tm"><span class="av ${o.own || o.perms?.all ? "own" : ""}" aria-hidden="true">${mine && me.photoURL ? `<img src="${esc(A.src(me.photoURL))}" alt="" referrerpolicy="no-referrer">` : esc(nm[0])}</span>
      <div class="t"><b>${esc(nm)}${mine ? '<span class="me">أنت</span>' : ""}</b>${em ? `<small class="em">${esc(em)}</small>` : ""}<small class="pm">${o.own ? "كل الصلاحيات، وما أحد يگدر يشيله" : ic("shield") + permTxt(o.perms)}</small></div>
      <div class="r">${ed ? `<button class="btn btn-g btn-s" data-an="${esc(em)}">الصلاحيات</button>` : ""}${em ? `<button class="ib" data-copy="${esc(em)}" aria-label="نسخ الإيميل" title="نسخ الإيميل">${ic("copy")}</button>` : ""}${ed ? `<button class="ib del" data-ad="${esc(em)}" aria-label="حذف المشرف" title="حذف المشرف">${ic("trash")}</button>` : ""}</div></div>`; };
  const gh = (t, n) => `<h2 class="gh">${t}<span>${n}</span></h2>`;
  const own = gh("المالكين", OWNERS.length) + OWNERS.map((id, i) => me?.uid === id ? row(my, { own: true }) : row("", { own: true, name: `المالك ${i + 1}` })).join("");
  try {
    const s = await getDocs(collection(db, "admins")); admins = s.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => (b.added?.seconds || 0) - (a.added?.seconds || 0));
    $("alist").innerHTML = own + gh("المشرفين", admins.length) + (admins.length ? admins.map(d => row(d.id, d)).join("") : `<p class="no">ماكو مشرفين بعد. ضيف واحد من زر «إضافة مشرف».</p>`);
  } catch (e) { $("alist").innerHTML = own + `<p class="no">ما گدرنا نحمّل المشرفين (${esc(e.code || e.message)}).</p>`; }
}
$("pm-g").innerHTML = PG.map(([g, o]) => `<fieldset class="pmg"><legend>${g}</legend>${Object.entries(o).map(([k, t]) => `<label><input type="checkbox" data-p="${k}"><span>${t}</span></label>`).join("")}</fieldset>`).join("");
$("pm-pre").innerHTML = PRE.map(([t], i) => `<button type="button" class="btn btn-g btn-s" data-pre="${i}">${t}</button>`).join("") + `<button type="button" class="btn btn-g btn-s" data-pre="x">امسح الكل</button>`;
const pmBox = () => [...$("pm-g").querySelectorAll("input")], pmGet = () => pmBox().filter(x => x.checked).map(x => x.dataset.p);
const pmSet = ks => { pmBox().forEach(x => { x.checked = ks.includes(x.dataset.p); }); pmPaint(); };
function pmPaint() {
  const on = pmGet(), all = on.length === Object.keys(PN).length; $("pm-pre").querySelectorAll("button").forEach(b => { const p = PRE[b.dataset.pre]; b.classList.toggle("sel", !!p && p[1].length === on.length && p[1].every(k => on.includes(k))); });
  $("pm-warn").hidden = !on.includes("admins"); $("pm-warn").textContent = all ? "راح يشوف كل الأقسام، ويحذف، ويضيف ويشيل مشرفين. الإعدادات وسجل التعديلات والمبيعات والديون تبقى إلك وحدك." : "«إضافة وحذف المشرفين» تخليه يگدر يفتح لغيره أي صلاحية. انطيها للي تثق بيه بس.";
}
$("pm-g").onchange = pmPaint; $("pm-pre").onclick = e => { const i = e.target.dataset.pre; if (i) pmSet(i === "x" ? [] : PRE[i][1]); };
function openAdmin(a) {
  admEdit = a || null; $("am-title").textContent = a ? "صلاحيات " + (a.name || a.id.split("@")[0]) : "إضافة مشرف"; $("b-adm").textContent = a ? "حفظ" : "إضافة";
  $("adm-email").value = a?.id || ""; $("adm-email").disabled = !!a; $("adm-name").value = a?.name || ""; pmSet(a ? Object.keys(PN).filter(k => hasP(a.perms, k)) : []); $("amodal").classList.add("on");
}
$("adm-open").onclick = () => openAdmin(null);
$("adm-cancel").onclick = () => $("amodal").classList.remove("on");
$("adm-link").onclick = () => copyT(location.origin + "/admin.html", "انتسخ رابط اللوحة");
$("b-adm").onclick = async () => {
  const em = $("adm-email").value.trim().toLowerCase(), name = $("adm-name").value.trim().slice(0, 40), on = pmGet(), was = admEdit ? hasP(admEdit.perms, "admins") : false;
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) { toast("اكتب إيميل صحيح"); return; }
  if (em === (auth.currentUser.email || "").toLowerCase()) { toast("ما تگدر تغير صلاحياتك بنفسك"); return; }
  if (!admEdit && admins.some(a => a.id === em)) { toast("هذا المشرف موجود"); return; }
  if (!on.some(k => k !== "del")) { toast("افتحله قسم واحد على الأقل"); return; }
  const all = on.length === Object.keys(PN).length, p = all ? { all: true } : Object.fromEntries(on.map(k => [k, true]));
  if (on.includes("admins") && !was && !(await ask(`تنطي ${name || em} صلاحية المشرفين؟`, "إي، انطيه", all ? "راح يشوف كل الأقسام ويحذف ويغير المشرفين. الإعدادات والمبيعات والديون تبقى إلك وحدك." : "راح يگدر يضيف ويشيل مشرفين ويغير صلاحياتهم."))) return;
  $("b-adm").disabled = true;
  try { if (admEdit) await updateDoc(doc(db, "admins", em), { name, perms: p }); else await setDoc(doc(db, "admins", em), { added: serverTimestamp(), by: auth.currentUser.email, name, perms: p }); $("amodal").classList.remove("on"); toast(admEdit ? "انحفظت الصلاحيات ✓" : "انضاف المشرف ✓ دزله رابط اللوحة"); loadAdmins(); }
  catch (e) { toast("ما انحفظ: " + (e.code || e.message)); }
  $("b-adm").disabled = false;
};
$("alist").onclick = async e => {
  const n = e.target.dataset.an; if (n) { openAdmin(admins.find(a => a.id === n)); return; }
  const em = e.target.dataset.ad; if (!em || !(await ask(`تريد تشيل ${em} من المشرفين؟`, "شيله", "ما راح يگدر يدخل اللوحة بعد. تگدر ترجع تضيفه بأي وقت."))) return;
  try { await deleteDoc(doc(db, "admins", em)); toast("انشال المشرف"); loadAdmins(); } catch (err) { toast("ما انشال: " + (err.code || err.message)); } };

/* ---------- حسابات الزبائن ---------- */
// حساب الزبون = بياناته + كل طلباته وخصوماته + تصليحاته وضمانه (تنربط برقم الهاتف) + رأيه
let users = [], usersOk = false, cuOpen = null, cufil = "all";
async function loadUsers() {
  try { const s = await getDocs(collection(db, "users")); users = s.docs.map(d => A.safeText({ id: d.id, ...d.data() }, ["name", "phone", "gov", "addr", "email"])); usersOk = true; renderCust(); renderRepairs(); }
  catch (e) { $("culist").innerHTML = oops(e); }
}
function customers() {
  const m = new Map(), byPh = new Map(), add = (id, x) => { const c = { id, acc: true, orders: [], reps: [], ...x }; m.set(id, c); return c; };
  const link = (p, c) => { const k = phDigits(p); if (k.length >= 10 && !byPh.has(k)) byPh.set(k, c); };
  users.forEach(u => link(u.phone, add(u.id, { name: u.name, phone: u.phone, email: u.email, gov: u.gov, addr: u.addr, since: u.created?.seconds || 0, upd: u.updated?.seconds || 0 })));
  orders.forEach(o => { if (!o.uid) return; const c = m.get(o.uid) || add(o.uid, { since: 0 }); c.orders.push(o); ["name", "phone", "email", "gov", "addr"].forEach(k => { if (!c[k]) c[k] = o[k]; }); link(o.phone, c); });
  reps.forEach(r => { const k = phDigits(r.phone); if (k.length < 10) return; let c = byPh.get(k); if (!c) { c = add("tel-" + k, { acc: false, name: r.name, phone: r.phone, since: 0 }); byPh.set(k, c); } if (!c.name) c.name = r.name; c.reps.push(r); });
  (invs || []).forEach(v => { if (v.src !== "sale" || v.void) return; const k = phDigits(v.phone); if (k.length < 10) return; let c = byPh.get(k); if (!c) { c = add("tel-" + k, { acc: false, name: v.to, phone: v.phone, since: 0 }); byPh.set(k, c); } if (!c.name) c.name = v.to; (c.sales ||= []).push(v); });
  return [...m.values()].map(c => { const ok = c.orders.filter(o => o.status !== "cancel"), t = [...c.orders.map(o => o.created?.seconds || 0), ...c.reps.map(r => r.updated?.seconds || 0), ...(c.sales || []).map(v => v.created?.seconds || 0)];
    return { ...c, name: c.name || (c.email || "").split("@")[0] || "زبون بدون اسم", spent: c.orders.filter(o => o.status === "done").reduce((a, o) => a + (o.total || 0), 0) + (c.sales || []).reduce((a, v) => a + invCalc(v).total, 0), saved: ok.reduce((a, o) => a + (o.discount || 0) + (good(o.points) && o.pointsDisc || 0), 0), live: ok.filter(o => o.status !== "done").length, off: c.orders.length - ok.length, last: Math.max(0, c.since, c.upd || 0, ...t), first: Math.min(...[c.since, ...t].filter(Boolean)) }; });
}
const cuByPhone = p => { const k = phDigits(p), u = users.find(x => phDigits(x.phone) === k) || null; if (u) return u.id; const o = orders.find(x => x.uid && phDigits(x.phone) === k); return o ? o.uid : "tel-" + k; };
function renderCust() {
  const all = customers(), F = { all: ["الكل", () => true], buy: ["عندهم طلبات", c => c.orders.length], rep: ["عندهم تصليح", c => c.reps.length], sale: ["أخذوا خصم", c => c.saved] };
  $("cu-all").hidden = !!cuOpen; $("cu-one").hidden = !cuOpen;
  if (cuOpen) { renderOne(all.find(c => c.id === cuOpen)); return; }
  $("cufilter").innerHTML = chips(F, cufil, all);
  const q = $("cu-q").value.trim().toLowerCase(), qd = phDigits(q), S = { last: (a, b) => b.last - a.last, spent: (a, b) => b.spent - a.spent, n: (a, b) => b.orders.length - a.orders.length, name: (a, b) => a.name.localeCompare(b.name, "ar") };
  const list = all.filter(F[cufil][1]).filter(c => !q || [c.name, c.email, c.gov].some(x => String(x || "").toLowerCase().includes(q)) || (qd.length > 3 && phDigits(c.phone).includes(qd))).sort(S[$("cu-sort").value]);
  const cn = c => c.orders.length ? cnt(c.orders.length, "طلب واحد", "طلبين", "طلبات", "طلب") : c.reps.length ? cnt(c.reps.length, "تصليح واحد", "تصليحين", "تصليحات", "تصليح") : c.sales ? "شراء من المحل" : "بدون طلبات";
  $("culist").innerHTML = list.length ? `<div class="pl"><div class="cuh0" aria-hidden="true"><span>الزبون</span><span>المحافظة</span><span>الطلبات</span><span>اشترى بـ</span><span>آخر حركة</span><span></span></div>${list.map(c => `<button class="cu" data-cu="${esc(c.id)}">
      <span class="p"><span class="av ${c.acc ? "" : "w"}" aria-hidden="true">${esc([...c.name][0])}</span><span><b>${esc(c.name)}</b><small dir="ltr">${esc(phShow(c.phone) || c.email || "")}</small></span></span>
      <span class="g">${esc(c.gov || "—")}</span><span class="c">${c.orders.length || "—"}</span><span class="s"><b class="${c.spent ? "" : "nil"}">${c.spent ? fmt(c.spent) : "—"}</b><small class="m"><br>${cn(c)}</small></span><span class="l"><small>${c.last ? when(c.last) : "—"}</small></span>${ic("next")}</button>`).join("")}</div>`
    : all.length ? empty("search", "ماكو زبون بهذا البحث") : empty("users", "ماكو زبائن بعد", "أول ما يسجل زبون أو يطلب من الموقع، يطلع حسابه هنا.");
}
function renderOne(c) {
  const back = `<button class="back" id="cu-back">${ic("back")}كل الزبائن</button>`;
  if (!c) { $("cu-one").innerHTML = back + empty("user", "هذا الحساب ما موجود"); $("cu-back").onclick = () => go("cust"); return; }
  const openIds = new Set([...$("cu-one").querySelectorAll("details[open]")].map(d => d.dataset.o)), intl = intlOf(c.phone), rv = (rvs || []).find(r => r.id === c.id), disc = c.orders.filter(o => (o.discount || o.pointsDisc) && o.status !== "cancel"), lk = [...new Set([c.phone, ...c.orders.map(o => o.phone)].map(phDigits).filter(isPh))], lm = loyAdj ? loyMap() : new Map(), qs = (quotes || []).filter(q => lk.includes(phDigits(q.phone))), is = (invs || []).filter(d => lk.includes(phDigits(d.phone)) || (c.acc && d.uid === c.id));
  const gh = (t, n, x = "") => `<h2 class="gh">${t}<span>${n}</span>${x}</h2>`, inf = (i, l, v, ltr, cp) => v ? `<div>${ic(i)}<span><small>${l}</small><span ${ltr ? 'dir="ltr"' : ""}>${esc(v)}</span></span>${cp ? `<button class="ib" data-copy="${esc(v)}" aria-label="نسخ ${l}" title="نسخ">${ic("copy")}</button>` : ""}</div>` : "";
  $("cu-one").innerHTML = `${back}
    <div class="cuh"><div class="cut"><span class="av" aria-hidden="true">${esc([...c.name][0])}</span><div class="nm"><h1>${esc(c.name)}</h1><p>${c.acc ? "عنده حساب بالموقع" : "زبون صيانة، بدون حساب بالموقع"}${Number.isFinite(c.first) ? `، ويانا من ${dayOf(c.first)}` : ""}</p></div>
        ${intl ? `<a class="btn btn-w" href="https://wa.me/${intl}" target="_blank" rel="noopener">${ic("chat")}واتساب</a><a class="btn btn-g" href="tel:+${intl}">${ic("call")}اتصال</a>` : ""}<button class="btn btn-g" data-ni>${ic("bill")}فاتورة</button><button class="btn btn-g" data-nq>${ic("doc")}عرض سعر</button></div>
      <dl class="cus"><div><dt>الطلبات</dt><dd>${c.orders.length}<small>${[c.live ? `${c.live} شغالة` : "", c.off ? `${c.off} ملغية` : ""].filter(Boolean).join("، ") || (c.orders.length ? "كلها وصلت" : "بعده ما طلب")}</small></dd></div>
        <div><dt>اشترى بـ</dt><dd>${fmt(c.spent)}<small>الطلبات اللي وصلت</small></dd></div><div><dt>وفّر بالخصومات</dt><dd>${fmt(c.saved)}<small>${disc.length ? inOrd(disc.length) : "ما أخذ خصم"}</small></dd></div>
        <div><dt>التصليحات</dt><dd>${c.reps.length}<small>${c.reps.length ? (n => n ? `${n} بعدها عدنا` : "كلها استلمها")(c.reps.filter(r => r.status !== "delivered").length) : "ما عنده أجهزة"}</small></dd></div></dl></div>
    <div class="cug"><div>
      <section class="pl">${gh("الطلبات", c.orders.length)}${c.orders.length ? c.orders.map(o => { const s = ST[o.status] || ST.new, at = PIPE.indexOf(o.status);
        return `<details class="cd" data-o="${esc(o.id)}" ${openIds.has(o.id) ? "open" : ""}><summary>${ic("next")}<b dir="ltr">${esc(o.no || o.id.slice(0, 6))}</b><span class="st ${s[1]}">${s[0]}</span><time>${when(o.created?.seconds)}</time><span class="z">${orderTotal(o)}</span></summary>
          <div class="bd">${at < 0 ? "" : pipe(at, 5, s[0], o.status === "done")}<div class="ob">${orderItems(o)}<div class="oc">${orderPlace(o)}${orderShip(o) ? `<div>${ic("truck")}<span>${orderShip(o)}</span></div>` : ""}</div></div><button class="btn btn-g btn-s" data-oo="${esc(o.no || "")}" style="margin-top:12px">افتحه بصفحة الطلبات</button></div></details>`; }).join("") : `<p class="no">ما طلب من السلة بعد.</p>`}</section>
      <section class="pl">${gh("الخصومات", disc.length, disc.length ? `<span class="tt">وفّر ${fmt(c.saved)}</span>` : "")}${disc.length ? disc.flatMap(o => [o.discount && [`<span class="code" dir="auto">${esc(o.coupon || "خصم")}</span>`, o.discount], o.pointsDisc && [`${pts(o.points)} ولاء`, o.pointsDisc]].filter(Boolean).map(([t, n]) => `<div class="pr-row"><div class="t"><b>${t}</b><small>طلب <span dir="ltr">${esc(o.no || "")}</span>، ${when(o.created?.seconds)}</small></div><b style="color:var(--ok)">− ${fmt(n)}</b></div>`)).join("") : `<p class="no">ما أخذ خصم بعد.</p>`}</section>
      <section class="pl">${gh("التصليح والضمان", c.reps.length)}${c.reps.length ? c.reps.map(r => { const w = (wars || []).find(x => x.no === r.no), l = w ? wLeft(w) : 0;
        return `<div class="pr-row"><div class="t"><b>${esc(r.device)}</b> <span class="st st-${esc(r.status)}">${RS[r.status] || ""}</span><small>وصل <span dir="ltr">${esc(r.no)}</span>${r.issue ? "، " + esc(r.issue) : ""}، ${when(r.updated?.seconds)}</small><small>${w ? (l >= 0 ? `بالضمان لحد ${wDay(w.end)}` : `خلص ضمانه يوم ${wDay(w.end)}`) : "ما مسجل إله ضمان"}</small></div><b>${r.price ? fmt(r.price) : "يتحدد"}</b></div>`; }).join("") : `<p class="no">${phDigits(c.phone).length >= 10 ? "ماكو وصل صيانة برقم هاتفه." : "ما عنده رقم هاتف حتى نربط وصولاته."}</p>`}</section>
      ${is.length ? `<section class="pl">${gh("الفواتير", is.length)}${is.map(d => `<button class="pr-row qr" data-iv="${esc(d.id)}"><span class="t"><b>رقم ${esc(d.n)}</b><small>${esc(d.kind)}، ${invWhen(d)}${d.void ? "، ملغية" : ""}</small></span><b>${fmt(invCalc(d).total)}</b></button>`).join("")}</section>` : ""}
      ${qs.length ? `<section class="pl">${gh("عروض الأسعار", qs.length)}${qs.map(q => `<button class="pr-row qr" data-oq="${esc(q.id)}"><span class="t"><b dir="ltr">${esc(q.no)}</b><small>${QK[q.kind] || ""}، ${wDay(q.date)}</small></span><b>${fmt(qtSum(q).total)}</b></button>`).join("")}</section>` : ""}
    </div><div>
      ${loySet?.on || lk.some(k => lm.has(k)) ? `<section class="pl"><h2 class="gh">نقاط الولاء</h2>${lk.length ? lk.map(k => { const l = lm.get(k) || { bal: 0, log: [] }; return `<div class="lyo"><b>${nfmt(l.bal)}</b><span>${loySet?.val ? "تساوي " + fmt(Math.max(0, l.bal) * loySet.val) : "نقطة"}${lk.length > 1 ? `<small dir="ltr">${phShow(k)}</small>` : ""}</span><button class="btn btn-g btn-s" data-ly="${k}">زيد أو نقص</button></div>${l.log.length ? `<ul class="lyl">${l.log.slice(0, 6).map(x => `<li><span>${esc(x.t)}<small>${when(x.s)}</small></span><b class="${x.n < 0 ? "mi" : ""}">${x.n > 0 ? "+" : "−"}${nfmt(Math.abs(x.n))}</b></li>`).join("")}</ul>` : ""}`; }).join("") : `<p class="no">ما عنده رقم هاتف حتى تنحسب نقاطه.</p>`}</section>` : ""}
      <section class="pl"><h2 class="gh">معلوماته</h2><div class="inf">${inf("user", "الاسم", c.name)}${inf("call", "الهاتف", phDigits(c.phone) || c.phone, true, true)}${inf("mail", "الإيميل", c.email, true, true)}${inf("pin", "المحافظة", c.gov)}${inf("truck", "العنوان", c.addr, false, true)}</div></section>
      <section class="pl"><h2 class="gh">رأيه بالموقع${rv ? `<span class="st ${(RST[rv.status] || RST.pending)[1]}" style="margin-inline-start:auto">${(RST[rv.status] || RST.pending)[0]}</span>` : ""}</h2>${rv ? `<div class="no" style="color:inherit">${starsOf(rv)}<p class="rtx">${esc(rv.text)}</p></div>` : `<p class="no">ما كتب رأي بعد.</p>`}</section>
    </div></div>`;
  $("cu-back").onclick = () => go("cust");
}
$("cu-q").oninput = renderCust; $("cu-sort").onchange = renderCust;
$("cufilter").onclick = e => { const b = e.target.closest("[data-f]"); if (b) { cufil = b.dataset.f; renderCust(); } };
$("cu-one").addEventListener("click", e => { const oq = e.target.closest("[data-oq]")?.dataset.oq, q = oq && quotes.find(x => x.id === oq); if (q) { go("quote"); openQt(qtNew({ ...q, items: q.items.map(i => ({ ...i })) })); return; }
  if (e.target.closest("[data-ni]")) { const c = customers().find(x => x.id === cuOpen); openIe(ieNew({ to: c?.name || "", phone: phDigits(c?.phone) })); return; }
  if (e.target.closest("[data-nq]")) { const c = customers().find(x => x.id === cuOpen); go("quote"); openQt(qtNew({ to: c?.name || "", phone: phDigits(c?.phone) })); return; }
  const no = e.target.dataset.oo; if (no) { ofil = "all"; $("od-q").value = no; renderOrders(); go("orders"); } });

/* ---------- نقاط الولاء ---------- */
// النقاط تنحفظ على الطلب/الوصل نفسه وقت ما يكمل، فتغيير الأسعار بعدين ما يغير نقاط قديمة.
// loyalty/{الهاتف}: الرصيد اللي يشوفه الزبون. loyaltyAdj/{الهاتف}: الزيادة والنقصان اليدوي (للوحة بس).
let loySet = null, loyDocs = null, loyAdj = null, loyFail = false, lyKey = "", repsOk = false;
const LOY_DEF = { on: false, per: 1000, val: 25, min: 40, max: 50, mix: false, repair: true };
const LYF = { per: "ly-per", val: "ly-val", min: "ly-min", max: "ly-max" };
const good = n => Number.isInteger(n) && n > 0 ? n : 0; // الأرقام الجاية من طلب الزبون ما نثق بيها
const iso = s => "\u2066" + (s || "") + "\u2069"; // رقم الطلب ما ينقلب بوسط الجملة العربية
const isPh = k => /^07\d{9}$/.test(k), nfmt = n => Number(n || 0).toLocaleString("en-US"), pts = n => cnt(Math.abs(n), "نقطة وحدة", "نقطتين", "نقاط", "نقطة").replace(/^\d+/, x => nfmt(x));
const ptsFor = amount => loySet?.on && loySet.per > 0 ? Math.floor(Math.max(0, amount) / loySet.per) : 0;
let loyP = null;
const loyPaint = () => { renderLoy(); if (!firstSnap) renderOrders(); if (usersOk) renderCust(); };
const ordPts = async o => { await loyP; return isPh(phDigits(o.phone)) ? ptsFor((o.subtotal ?? (o.total || 0) - (o.delivery || 0)) - (o.discount || 0) - (o.pointsDisc || 0)) : 0; };
const repPts = async (price, phone) => { await loyP; return loySet?.repair !== false && isPh(phDigits(phone)) ? ptsFor(price || 0) : 0; };
async function loadLoyalty() {
  try {
    const s = await getDoc(doc(db, "settings", "loyalty")); loySet = s.exists() ? { ...LOY_DEF, ...s.data() } : null; loyOk = true; newOrders(); const v = loySet || LOY_DEF;
    for (const k in LYF) $(LYF[k]).value = v[k]; $("ly-note").hidden = !!loySet; $("ly-on").checked = v.on; $("ly-mix").checked = v.mix; $("ly-rep").checked = v.repair !== false; lyExample();
    if (!seeLoy()) { loyPaint(); return; } const [a, b] = await Promise.all([getDocs(collection(db, "loyalty")), getDocs(collection(db, "loyaltyAdj"))]);
    loyDocs = new Map(a.docs.map(d => [d.id, d.data()])); loyAdj = new Map(b.docs.map(d => [d.id, d.data()])); syncLoy(); loyPaint();
  } catch (e) { $("lylist").innerHTML = oops(e); }
}
// رصيد كل هاتف: كسب من الطلبات والتصليح + اليدوي - المستخدم
function loyMap() {
  const m = new Map(), at = k => m.get(k) || m.set(k, { k, name: "", earned: 0, used: 0, adj: 0, log: [] }).get(k);
  orders.forEach(o => { const k = phDigits(o.phone); if (!isPh(k)) return;
    if (o.status === "done" && good(o.pts)) { const c = at(k); c.earned += o.pts; c.name ||= o.name; c.log.push({ n: o.pts, t: "طلب " + iso(o.no), s: o.doneAt?.seconds || o.updated?.seconds || o.created?.seconds || 0 }); }
    if (good(o.points) && o.status !== "cancel") { const c = at(k); c.used += o.points; c.name ||= o.name; c.log.push({ n: -o.points, t: "خصم بالطلب " + iso(o.no), s: o.created?.seconds || Date.now() / 1000 }); } });
  reps.forEach(r => { const k = phDigits(r.phone); if (!isPh(k) || r.status !== "delivered" || !r.pts) return; const c = at(k); c.earned += r.pts; c.name ||= r.name; c.log.push({ n: r.pts, t: "وصل " + iso(r.no), s: r.updated?.seconds || 0 }); });
  (loyAdj || new Map()).forEach((d, k) => (d.log || []).forEach(x => { const c = at(k); c.adj += x.n; c.name ||= d.name || ""; c.log.push({ n: x.n, t: x.why || (x.n > 0 ? "زيادة يدوية" : "نقص يدوي"), s: x.t / 1000 }); }));
  m.forEach(c => { c.bal = c.earned + c.adj - c.used; c.log.sort((a, b) => b.s - a.s); });
  return m;
}
function syncLoy() {
  if (!seeLoy() || !loyDocs || !loyAdj || firstSnap || !repsOk || loyFail) return;
  const m = loyMap(), put = (k, n) => { loyDocs.set(k, { ...loyDocs.get(k), points: n }); setDoc(doc(db, "loyalty", k), { points: n, updated: serverTimestamp() }).catch(e => { if (!loyFail) toast("ما تحدثت نقاط الزبائن: " + (e.code || e.message)); loyFail = true; }); };
  m.forEach(c => { const n = Math.max(0, c.bal); if ((loyDocs.get(c.k)?.points ?? 0) !== n) put(c.k, n); });
  loyDocs.forEach((d, k) => { if (!m.has(k) && d.points) put(k, 0); });
}
// مشرف ما يشوف كل الطلبات والتصليح: يزيد فرق النقاط بس. وقت التحديث ما نلمسه لأن السلة تعتمد عليه.
const loyBump = (phone, now, before) => { const k = phDigits(phone), n = good(now) - good(before); if (!seeLoy() && n && isPh(k)) setDoc(doc(db, "loyalty", k), { points: increment(n) }, { merge: true }).catch(() => {}); };
// قبل حذف طلب أو وصل: نقاطه تنتقل للسجل اليدوي حتى ما يخسرها الزبون
async function keepPoints(phone, name, n, why) { const k = phDigits(phone); if (!n || !isPh(k)) return; const x = { n, why, t: Date.now() };
  await setDoc(doc(db, "loyaltyAdj", k), { name: name || "", log: arrayUnion(x) }, { merge: true }); if (loyAdj) loyAdj.set(k, { ...(loyAdj.get(k) || {}), name: name || "", log: [...(loyAdj.get(k)?.log || []), x] }); }
function lyExample() {
  const v = {}; for (const k in LYF) v[k] = num($(LYF[k]).value) || 0; const p = v.per ? Math.floor(50000 / v.per) : 0;
  $("ly-ex").textContent = p && v.val ? `مثال: زبون يشتري بـ 50,000 د.ع يكسب ${pts(p)}، تساوي ${fmt(p * v.val)} خصم. يعني ترجعله ${(p * v.val / 500).toFixed(1).replace(".0", "")}% من مشترياته.` : "";
  $("ly-state").textContent = $("ly-on").checked ? "النظام شغال" : "النظام مطفي"; $("ly-state").className = "st " + ($("ly-on").checked ? "st-done" : "st-delivered");
}
["ly-per", "ly-val", "ly-min", "ly-max", "ly-on"].forEach(i => { $(i).oninput = lyExample; });
$("ly-save").onclick = async () => {
  const v = { on: $("ly-on").checked, mix: $("ly-mix").checked, repair: $("ly-rep").checked }; for (const k in LYF) v[k] = num($(LYF[k]).value) || 0;
  if (!v.per || !v.val) { toast("اكتب كم دينار للنقطة، وكم تساوي النقطة"); return; }
  if (v.max < 1 || v.max > 100) { toast("أعلى خصم لازم يكون من 1 إلى 100%"); return; }
  if (v.val / v.per > .2 && !(await ask(`هاي الأسعار ترجع للزبون ${Math.round(v.val / v.per * 100)}% من مشترياته، متأكد؟`, "إي، احفظها", "شوف المثال جوه الخانات."))) return;
  $("ly-save").disabled = true;
  try { await setDoc(doc(db, "settings", "loyalty"), { ...v, updated: serverTimestamp() }); loySet = v; $("ly-note").hidden = true; toast(v.on ? "انحفظ ✓ والنقاط شغالة هسه" : "انحفظ ✓ والنقاط مطفية"); loyPaint(); } catch (e) { toast("ما انحفظ: " + (e.code || e.message)); }
  $("ly-save").disabled = false;
};
function renderLoy() {
  if (!loyAdj) return; const q = $("ly-q").value.trim().toLowerCase(), qd = phDigits(q);
  const all = [...loyMap().values()].sort((a, b) => b.bal - a.bal), list = all.filter(c => !q || c.name.toLowerCase().includes(q) || (qd.length > 3 && c.k.includes(qd)));
  $("lylist").innerHTML = list.length ? `<div class="pl">${list.map(c => `<div class="pr-row"><span class="av" aria-hidden="true">${esc([...(c.name || "ز")][0])}</span><div class="t"><b><button class="lnk" data-cu="${esc(cuByPhone(c.k))}">${esc(c.name || "زبون")}</button></b><small><span dir="ltr">${phShow(c.k)}</span>، كسب ${nfmt(c.earned)}${c.used ? `، استخدم ${nfmt(c.used)}` : ""}${c.adj ? `، يدوي ${c.adj > 0 ? "+" : "−"}${nfmt(Math.abs(c.adj))}` : ""}</small></div>
      <div class="lyb ${c.bal < 0 ? "neg" : ""}"><b dir="ltr">${nfmt(c.bal)}</b><small>${loySet?.val ? fmt(Math.max(0, c.bal) * loySet.val) : "نقطة"}</small></div><button class="ib" data-ly="${esc(c.k)}" aria-label="تعديل نقاط ${esc(c.name || c.k)}" title="زيد أو نقص نقاط">${ic("edit")}</button></div>`).join("")}</div>`
    : all.length ? empty("search", "ماكو زبون بهذا البحث") : empty("gift", "ماكو نقاط بعد", loySet?.on ? "أول ما توصل طلب أو تسلّم جهاز، تنضاف نقاطه هنا وحدها." : "شغّل النظام من فوگ واحفظ، وبعدها النقاط تنحسب وحدها.");
}
$("ly-q").oninput = renderLoy;
function openLy(k) {
  lyKey = k || ""; const c = k ? loyMap().get(k) : null; $("lm-title").textContent = k ? "نقاط " + (c?.name || phShow(k)) : "نقاط لزبون"; $("lm-ph").value = k || ""; $("lm-ph").disabled = !!k; $("lm-bal").textContent = k ? `رصيده هسه ${nfmt(c?.bal || 0)}.` : "";
  $("lm-op").value = "1"; $("lm-n").value = ""; $("lm-why").value = ""; $("lymodal").classList.add("on");
}
$("ly-add").onclick = () => openLy(""); $("lm-cancel").onclick = () => $("lymodal").classList.remove("on");
document.addEventListener("click", e => { const b = e.target.closest("[data-ly]"); if (b) openLy(b.dataset.ly); });
$("lm-save").onclick = async () => {
  const k = lyKey || phDigits($("lm-ph").value), n = num($("lm-n").value), why = $("lm-why").value.trim().slice(0, 80), sign = +$("lm-op").value;
  if (!isPh(k)) { toast("اكتب رقم هاتف صحيح (07XXXXXXXXX)"); return; }
  if (!n) { toast("اكتب عدد النقاط"); return; }
  if (sign < 0 && n > (loyMap().get(k)?.bal || 0)) { toast("ما عنده هالكد نقاط"); return; }
  $("lm-save").disabled = true;
  try { const nm = customers().find(c => phDigits(c.phone) === k)?.name || loyAdj?.get(k)?.name || ""; await keepPoints(k, nm, sign * n, why || (sign > 0 ? "زيادة من المحل" : "نقص من المحل")); $("lymodal").classList.remove("on"); toast(`${sign > 0 ? "انضافت" : "انقصت"} ${pts(n)} ✓`); syncLoy(); loyPaint(); }
  catch (e) { toast("ما انحفظت: " + (e.code || e.message)); }
  $("lm-save").disabled = false;
};
// تنبيه بالطلب الجديد إذا النقاط المستخدمة أكثر من رصيد الزبون
const lyWarn = o => { if ((!o.points && !o.pointsDisc) || o.status !== "new") return ""; if (!seeLoy()) return "الطلب بيه خصم نقاط. خلي واحد عنده صلاحية نقاط الولاء يتأكد من الرصيد"; if (!loyAdj || !repsOk) return ""; const k = phDigits(o.phone), c = loyMap().get(k), sub = (o.subtotal || 0) - (o.discount || 0);
  return !good(o.points) || !good(o.pointsDisc) ? "خصم النقاط بهذا الطلب مو مضبوط، تأكد قبل ما توافق" : !loySet?.on ? "الطلب بيه خصم نقاط والنظام مطفي، تأكد قبل ما توافق" : !c || c.bal < 0 ? "النقاط المستخدمة أكثر من رصيد هذا الرقم، تأكد قبل ما توافق" : o.pointsDisc > o.points * loySet.val || o.pointsDisc > sub * loySet.max / 100 ? "خصم النقاط ما يطابق أسعارك، تأكد قبل ما توافق" : orders.some(x => x.id !== o.id && x.uid !== o.uid && phDigits(x.phone) === k) ? "هذا الرقم طلب قبل من حساب ثاني. اتصل بيه وتأكد هو صاحب النقاط" : ""; };

/* ---------- قناة العروض ---------- */
let chSaved = {};
const chBad = (u, k) => !u ? "" : k === "wa" ? (/^https:\/\/(www\.)?(whatsapp\.com\/channel|chat\.whatsapp\.com|wa\.me)\/\S+$/i.test(u) ? "" : "رابط واتساب مو صحيح. لازم يبدي بـ https://whatsapp.com/channel/") : /^https:\/\/(t|telegram)\.me\/\S+$/i.test(u) ? "" : "رابط تليجرام مو صحيح. لازم يبدي بـ https://t.me/";
const chHint = () => { $("ch-msg").innerHTML = /chat\.whatsapp\.com/i.test($("ch-wa").value) ? `<p class="warnb">هذا رابط مجموعة مو قناة. بالمجموعة الزبائن يشوفون أرقام بعضهم، والقناة أحسن للعروض.</p>` : ""; };
$("ch-wa").oninput = chHint;
async function loadChannel() {
  try { const s = await getDoc(doc(db, "settings", "channel")); chSaved = s.exists() ? s.data() : {}; $("ch-wa").value = chSaved.wa || ""; $("ch-tg").value = chSaved.tg || ""; $("ch-text").value = chSaved.text || ""; chHint(); setup("chan", !!(chSaved.wa || chSaved.tg)); }
  catch (e) { $("ch-msg").innerHTML = `<p class="warnb">ما گدرنا نقرا الرابط المحفوظ (${esc(e.code || e.message)}).</p>`; }
}
$("ch-save").onclick = async () => {
  const fix = u => { u = u.trim(); return u && !/^https?:\/\//i.test(u) ? "https://" + u : u.replace(/^http:/i, "https:"); }, wa = fix($("ch-wa").value), tg = fix($("ch-tg").value), bad = chBad(wa, "wa") || chBad(tg, "tg");
  if (bad) { toast(bad); return; } $("ch-save").disabled = true;
  try { await setDoc(doc(db, "settings", "channel"), { wa, tg, text: $("ch-text").value.trim().slice(0, 160), updated: serverTimestamp() }); $("ch-wa").value = wa; $("ch-tg").value = tg; setup("chan", !!(wa || tg)); toast(wa || tg ? "انحفظ ✓ وزر القناة يبين بالموقع هسه" : "انحفظ ✓ والزر انخفى من الموقع"); }
  catch (e) { toast("ما انحفظ: " + (e.code || e.message)); }
  $("ch-save").disabled = false;
};

/* ---------- من نحن ---------- */
const AB_TIP = "إحنا شركة الماس لتجارة إكسسوارات الهاتف، بقضاء قلعة صالح بمحافظة ميسان، مقابل محلات أبو عصام.\nعدنا شواحن وكيبلات وسماعات وكفرات ولزگات، وأجهزة مستعملة، ونصلح الهواتف بالمحل.\nنوصل لكل محافظات العراق، ونستقبلكم كل يوم من 9 الصبح لحد 12 بالليل.";
$("ab-story").placeholder = AB_TIP; const abTip = () => { $("ab-tip").hidden = !!$("ab-story").value.trim(); }; $("ab-story").oninput = abTip; $("ab-tip").onclick = () => useTip($("ab-story"), AB_TIP);
let ab = { story: "", since: 0, img: null, team: [], on: false }, abBusy = false, abWho = -1;
async function loadAbout() {
  try { const s = await getDoc(doc(db, "settings", "about")); if (s.exists()) ab = { ...ab, ...s.data(), team: (s.data().team || []).map(m => ({ ...m })) };
    $("ab-story").value = ab.story || ""; $("ab-since").value = ab.since || ""; $("ab-on").checked = !!ab.on; abTip(); drawAb(); setup("about", !!ab.on); }
  catch (e) { $("ab-team").innerHTML = oops(e); }
}
function drawAb() {
  $("ab-img").innerHTML = ab.img ? `<div class="abp"><img src="${esc(A.src(ab.img))}" alt="صورة المحل"><button type="button" class="btn btn-g btn-s" data-abp="pick">غيرها</button><button type="button" class="btn btn-r btn-s" data-abp="rm">شيلها</button></div>` : `<button type="button" class="abn" data-abp="pick">${ic("image")}<b>${abBusy ? "جاري تجهيز الصورة..." : "أضف صورة المحل"}</b></button>`;
  $("ab-team").innerHTML = ab.team.length ? ab.team.map((m, i) => `<div class="abm" data-i="${i}"><button type="button" class="av" data-abm="pic" aria-label="صورة ${esc(m.name || "العضو")}">${m.img ? `<img src="${esc(A.src(m.img))}" alt="">` : ic("image")}</button><input class="mn" maxlength="40" value="${esc(m.name || "")}" placeholder="الاسم" aria-label="اسم العضو"><input class="mr" maxlength="40" value="${esc(m.role || "")}" placeholder="شغله، مثلاً: فني صيانة" aria-label="شغل العضو"><button type="button" class="ib del" data-abm="rm" aria-label="حذف العضو">${ic("x")}</button></div>`).join("") : `<p class="note" style="margin:0">ماكو أعضاء بعد. إذا تركتها فارغة، قسم الفريق ما يبين بالصفحة.</p>`;
}
const abRead = () => { ab.story = $("ab-story").value.trim().slice(0, 3000); ab.since = num($("ab-since").value) || 0; document.querySelectorAll("#ab-team .abm").forEach(r => { const m = ab.team[+r.dataset.i]; if (m) { m.name = r.querySelector(".mn").value.trim(); m.role = r.querySelector(".mr").value.trim(); } }); };
$("ab-img").onclick = e => { const a = e.target.closest("[data-abp]")?.dataset.abp; if (a === "pick") $("ab-file").click(); if (a === "rm") { abRead(); ab.img = null; drawAb(); } };
$("ab-file").onchange = async () => { const f = $("ab-file").files[0]; $("ab-file").value = ""; if (!f) return; abRead(); abBusy = true; drawAb(); try { ab.img = await shrink(f, 1400, 260000); } catch { toast("ما انقرت الصورة، جرب غيرها"); } abBusy = false; drawAb(); };
$("ab-add").onclick = () => { abRead(); if (ab.team.length >= 12) { toast("الحد الأعلى 12 عضو"); return; } ab.team.push({ name: "", role: "", img: null }); drawAb(); [...document.querySelectorAll("#ab-team .mn")].pop().focus(); };
$("ab-team").onclick = e => { const b = e.target.closest("[data-abm]"); if (!b) return; abRead(); const i = +b.closest(".abm").dataset.i; if (b.dataset.abm === "rm") { ab.team.splice(i, 1); drawAb(); } else { abWho = i; $("ab-mfile").click(); } };
$("ab-mfile").onchange = async () => { const f = $("ab-mfile").files[0]; $("ab-mfile").value = ""; if (!f || !ab.team[abWho]) return; abRead();
  try { const im = await loadImg(f), S = 260, c = document.createElement("canvas"); c.width = c.height = S; const k = Math.max(S / im.naturalWidth, S / im.naturalHeight), w = im.naturalWidth * k, h = im.naturalHeight * k; const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, S, S); x.drawImage(im, (S - w) / 2, (S - h) / 2, w, h); ab.team[abWho].img = encode(c, 34000); } catch { toast("ما انقرت الصورة، جرب غيرها"); } drawAb(); };
$("ab-save").onclick = async () => {
  abRead(); const y = new Date().getFullYear(), team = ab.team.filter(m => m.name).map(m => ({ name: m.name.slice(0, 40), role: (m.role || "").slice(0, 40), img: m.img || null })), on = $("ab-on").checked;
  if (abBusy) { toast("انتظر لحد ما تخلص الصورة"); return; }
  if (ab.since && (ab.since < 1950 || ab.since > y)) { toast(`سنة الافتتاح لازم تكون بين 1950 و${y}`); return; }
  if (ab.team.some(m => !m.name && (m.role || m.img))) { toast("أكو عضو بدون اسم، اكتب اسمه أو احذفه"); return; }
  if (on && !ab.story && !ab.img && !team.length && !ab.since) { toast("الصفحة فارغة. اكتب شي أو أضف صورة قبل ما تنشرها"); return; }
  $("ab-save").disabled = true;
  try { await setDoc(doc(db, "settings", "about"), { story: ab.story, since: ab.since, img: ab.img || null, team, on, updated: serverTimestamp() }); ab.team = team; ab.on = on; drawAb(); setup("about", on); toast(on ? "انحفظت ✓ والصفحة تبين بالموقع هسه" : "انحفظت ✓ والصفحة بعدها مخفية"); }
  catch (e) { toast("ما انحفظت: " + (e.code || e.message)); }
  $("ab-save").disabled = false;
};

/* ---------- عروض الأسعار ---------- */
let quotes = null, qt = null, qtDirty = false;
const QK = { repair: "تصليح", bulk: "جملة" };
const qtSum = q => { const s = q.items.reduce((a, i) => a + (i.q || 0) * (i.p || 0), 0); return { sub: s, total: Math.max(0, s - (q.disc || 0)) + (q.ship || 0) }; };
async function loadQuotes() { try { const s = await getDocs(collection(db, "quotes")); quotes = s.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => (b.no || "").localeCompare(a.no || "")); renderQuotes(); if (usersOk) renderCust(); } catch (e) { $("qtlist").innerHTML = oops(e); } }
function renderQuotes() {
  if (!quotes) return; const q = $("qt-q").value.trim().toLowerCase(), list = quotes.filter(x => !q || [x.no, x.to, x.phone, ...(x.items || []).map(i => i.n)].some(v => String(v || "").toLowerCase().includes(q)));
  $("qtlist").innerHTML = list.length ? `<div class="pl">${list.map(x => { const old = x.until < wToday(); return `<div class="pr-row qtr"><div class="t"><b>${esc(x.to || "زبون")}</b> <span class="st ${x.kind === "bulk" ? "st-given" : "st-prep"}">${QK[x.kind] || ""}</span>${old ? ' <span class="st st-delivered">خلصت مدته</span>' : ""}<small><span dir="ltr">${esc(x.no)}</span>، ${cnt((x.items || []).length, "مادة وحدة", "مادتين", "مواد", "مادة")}، ${wDay(x.date)}</small></div><b>${fmt(qtSum(x).total)}</b><div class="r"><button class="btn btn-g btn-s" data-qo="${esc(x.id)}">افتح</button><button class="ib" data-qc="${esc(x.id)}" aria-label="نسخة جديدة منه" title="نسخة جديدة منه">${ic("copy")}</button><button class="ib del" data-qd="${esc(x.id)}" aria-label="حذف عرض السعر" title="حذف">${ic("trash")}</button></div></div>`; }).join("")}</div>`
    : quotes.length ? empty("search", "ماكو نتائج") : empty("doc", "ماكو عروض أسعار بعد", "اكتب عرض للتصليح أو للجملة، ونزّله صورة أو PDF بشعار المحل.", "qt-new", "عرض سعر جديد");
}
$("qt-q").oninput = renderQuotes;
const qtNo = () => { const d = wToday().replace(/-/g, "").slice(2), n = Math.max(0, ...(quotes || []).filter(x => (x.no || "").startsWith("Q" + d)).map(x => +x.no.split("-")[1] || 0)); return `Q${d}-${String(n + 1).padStart(2, "0")}`; };
const qtNew = o => ({ id: null, no: "", kind: "repair", to: "", phone: "", date: wToday(), days: 7, items: [{ n: "", q: 1, p: null }], disc: 0, ship: 0, notes: "", ...o });
const priceOpts = () => [...items.filter(p => p.price).map(p => [p.name, p.price]), ...prices.flatMap(p => [["screenC", "شاشة تجاري"], ["screenO", "شاشة أصلي"], ["batteryC", "بطارية تجاري"], ["batteryO", "بطارية أصلي"], ["portC", "منفذ شحن تجاري"], ["portO", "منفذ شحن أصلي"]].filter(f => p[f[0]]).map(f => [`${p.model}، ${f[1]}`, p[f[0]]]))].map(([n, p]) => `<option value="${esc(n)}" label="${fmt(p)}"></option>`).join("");
function openQt(q) { qt = q; qtDirty = !q.id; $("qt-all").hidden = true; $("qt-one").hidden = false; $("qt-t").textContent = q.id ? "عرض سعر " + iso(q.no) : "عرض سعر جديد";
  $("qe-kind").value = q.kind; $("qe-to").value = q.to; $("qe-ph").value = q.phone; $("qe-days").value = String(q.days); $("qe-disc").value = q.disc || ""; $("qe-ship").value = q.ship || ""; $("qe-notes").value = q.notes;
  $("qe-dl").innerHTML = priceOpts();
  drawQi(); window.scrollTo(0, 0); }
const closeQt = async () => { if (qtDirty && qt.items.some(i => i.n) && !(await ask("تطلع بدون حفظ؟", "اطلع", "العرض اللي كتبته ما محفوظ."))) return; qt = null; $("qt-all").hidden = false; $("qt-one").hidden = true; };
$("qt-back").onclick = closeQt;
function drawQi() { $("qe-items").innerHTML = qt.items.map((i, k) => `<div class="qi" data-i="${k}"><input class="nm" list="qe-dl" maxlength="90" value="${esc(i.n)}" placeholder="${qt.kind === "bulk" ? "المادة" : "التصليح أو القطعة"}" aria-label="المادة"><input class="q" inputmode="numeric" value="${esc(i.q || "")}" aria-label="العدد" placeholder="العدد"><input class="p" inputmode="numeric" value="${i.p == null ? "" : crFmt(i.p)}" placeholder="السعر" aria-label="سعر الوحدة"><button type="button" class="ib del" data-qx aria-label="حذف السطر">${ic("x")}</button></div>`).join(""); preview(); }
const qtRead = () => { qt.kind = $("qe-kind").value; qt.to = $("qe-to").value.trim(); qt.phone = $("qe-ph").value.trim(); qt.days = +$("qe-days").value; qt.disc = num($("qe-disc").value) || 0; qt.ship = num($("qe-ship").value) || 0; qt.notes = $("qe-notes").value.trim(); document.querySelectorAll("#qe-items .qi").forEach(r => { const i = qt.items[+r.dataset.i]; i.n = r.querySelector(".nm").value.trim(); i.q = num(r.querySelector(".q").value) || 0; i.p = num(r.querySelector(".p").value); }); qt.until = wAdd(qt.date, "d" + qt.days); };
const qtPrice = n => items.find(p => p.name === n && p.price)?.price ?? (() => { for (const p of prices) for (const [f, t] of [["screenC", "شاشة تجاري"], ["screenO", "شاشة أصلي"], ["batteryC", "بطارية تجاري"], ["batteryO", "بطارية أصلي"], ["portC", "منفذ شحن تجاري"], ["portO", "منفذ شحن أصلي"]]) if (p[f] && `${p.model}، ${t}` === n) return p[f]; return null; })();
let qtT; $("qt-form").addEventListener("input", e => { qtDirty = true; const r = e.target.closest(".qi"); if (r && e.target.classList.contains("nm")) { const p = qtPrice(e.target.value.trim()), i = r.querySelector(".p"); if (p != null && !i.value) i.value = crFmt(p); } clearTimeout(qtT); qtT = setTimeout(preview, 180); });
$("qe-kind").onchange = () => { qtRead(); drawQi(); };
$("qe-add").onclick = () => { qtRead(); if (qt.items.length >= 60) { toast("الحد الأعلى 60 سطر"); return; } qt.items.push({ n: "", q: 1, p: null }); drawQi(); [...document.querySelectorAll("#qe-items .nm")].pop().focus(); };
$("qe-items").onclick = e => { const b = e.target.closest("[data-qx]"); if (!b) return; qtRead(); qt.items.splice(+b.closest(".qi").dataset.i, 1); if (!qt.items.length) qt.items.push({ n: "", q: 1, p: null }); qtDirty = true; drawQi(); };
$("qt-new").onclick = () => openQt(qtNew());
$("qtlist").onclick = async e => { const o = e.target.dataset.qo, c = e.target.dataset.qc, d = e.target.dataset.qd, x = (quotes || []).find(y => y.id === (o || c || d)); if (!x) return;
  if (o) openQt(qtNew({ ...x, items: x.items.map(i => ({ ...i })) })); if (c) openQt(qtNew({ kind: x.kind, to: x.to, phone: x.phone, days: x.days, items: x.items.map(i => ({ ...i })), disc: x.disc, ship: x.ship, notes: x.notes }));
  if (d && (await ask(`تريد تحذف عرض السعر ${x.no}؟`))) try { await deleteDoc(doc(db, "quotes", x.id)); toast("انحذف العرض"); loadQuotes(); } catch (err) { toast("ما انحذف: " + (err.code || err.message)); } };
async function saveQt(quiet) {
  qtRead(); const it = qt.items.filter(i => i.n); if (!it.length) { toast("اكتب مادة وحدة على الأقل"); return false; } const miss = it.find(i => i.p == null || !i.q); if (miss) { toast(`اكتب العدد والسعر لـ«${esc(miss.n)}»`); return false; }
  if (qt.disc > qtSum({ ...qt, items: it }).sub) { toast("الخصم أكبر من المجموع"); return false; }
  if (qt.id && !qtDirty) return true; let no = qt.no || qtNo(); try { while (!qt.id && (await getDoc(doc(db, "quotes", no))).exists()) no = no.replace(/\d+$/, n => String(+n + 1).padStart(2, "0")); } catch (e) { toast("ما انحفظ: " + (e.code || e.message)); return false; }
  const data = { no, kind: qt.kind, to: qt.to.slice(0, 80), phone: qt.phone.slice(0, 20), date: qt.date, days: qt.days, until: qt.until, items: it.map(i => ({ n: i.n.slice(0, 90), q: i.q, p: i.p })), disc: qt.disc, ship: qt.ship, notes: qt.notes.slice(0, 600), updated: serverTimestamp() };
  try { const id = qt.id || no; await setDoc(doc(db, "quotes", id), data); qt.id = id; qt.no = no; qt.items = data.items.map(i => ({ ...i })); qtDirty = false; $("qt-t").textContent = "عرض سعر " + iso(no); drawQi(); if (!quiet) toast("انحفظ العرض ✓"); loadQuotes(); return true; } catch (e) { toast("ما انحفظ: " + (e.code || e.message)); return false; }
}
const qtSpec = q => { const s = qtSum(q), rows = [["المجموع", s.sub]]; if (q.disc) rows.push(["الخصم", -q.disc]); if (q.ship) rows.push(["التوصيل", q.ship]);
  return { title: "عرض سعر", sub: q.kind === "bulk" ? "بيع بالجملة" : "تصليح أجهزة", no: q.no, to: q.to, phone: q.phone, items: q.items, rows, total: s.total, notes: q.notes, kv: [["رقم العرض", q.no || "—", true], ["التاريخ", wDay(q.date)], ["صالح لحد", wDay(q.until || wAdd(q.date, "d" + q.days))]] }; };
let pvN = 0; async function preview() { if (!qt) return; qtRead(); const s = qtSum(qt); $("qe-tot").textContent = fmt(s.total); const wa = intlOf(qt.phone); $("qt-wa").hidden = !/^9647\d{9}$/.test(wa); $("qt-wa").href = "https://wa.me/" + wa; const n = ++pvN, pg = await drawBill(qtSpec(qt), 1); if (n !== pvN || !qt) return; $("qt-pv").replaceChildren(...pg); }
const qtFiles = kind => billFiles(qtSpec(qt), kind, `عرض سعر ${qt.no}`);
const qtOut = async (btn, kind, share) => { btn.disabled = true; try { if (!(await saveQt(true))) return; const f = await qtFiles(kind); if (share && navigator.canShare?.({ files: f })) { try { await navigator.share({ files: f, title: "عرض سعر من شركة الماس" }); } catch (e) { if (e.name !== "AbortError") throw e; } return; } f.forEach(x => down(x, x.name)); toast(kind === "pdf" ? "نزل ملف PDF ✓" : "نزلت الصورة ✓"); } catch (e) { toast("ما گدرنا نجهز الملف: " + (e.message || e)); } finally { btn.disabled = false; } };
$("qt-save").onclick = () => saveQt(); $("qt-img").onclick = e => qtOut(e.currentTarget, "img"); $("qt-pdf").onclick = e => qtOut(e.currentTarget, "pdf");
$("qt-share").onclick = e => qtOut(e.currentTarget, "pdf", true); $("qt-sharei").onclick = e => qtOut(e.currentTarget, "img", true);
try { const ok = navigator.canShare?.({ files: [new File(["x"], "x.pdf", { type: "application/pdf" })] }) && matchMedia("(pointer:coarse)").matches; $("qt-share").hidden = $("qt-sharei").hidden = !ok; $("qt-tip").hidden = !!ok; } catch { $("qt-share").hidden = $("qt-sharei").hidden = true; }

/* ---------- أعمالنا: صور قبل وبعد ---------- */
// works/{id}: صور صغيرة تنعرض بالقائمة. worksFull/{id}: الصور الكبيرة. settings/works: الأنواع والعدد المنشور.
// رقم الشغل ينزل وية الوقت، حتى الأحدث يطلع أول بدون فهرس بقاعدة البيانات.
let wks = null, wkEdit = null, wkP = null, wkBusy = 0, wkFil = "", wkSlot = "a", wkP0 = null;
const WK_KINDS = ["تصليح", "تغليف", "تحوير", "إكسسوارات"];
const openWorks = () => { if (!wkP0) wkP0 = loadWorks(); };
async function loadWorks() {
  try { const s = await getDocs(collection(db, "works")); wks = s.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => a.id < b.id ? -1 : 1); renderWorks(); }
  catch (e) { wkP0 = null; $("wklist").innerHTML = oops(e); }
}
function renderWorks() {
  if (!wks) return; const ks = [...new Set(wks.map(w => w.kind))]; if (wkFil && !ks.includes(wkFil)) wkFil = "";
  $("wkfilter").hidden = ks.length < 2; $("wkfilter").innerHTML = [["", "الكل"], ...ks.map(k => [k, k])].map(([k, t]) => `<button data-f="${esc(k)}" class="${k === wkFil ? "on" : ""}" aria-pressed="${k === wkFil}">${esc(t)}<i>${wks.filter(w => !k || w.kind === k).length}</i></button>`).join("");
  const list = wks.filter(w => !wkFil || w.kind === wkFil);
  $("wklist").innerHTML = list.length ? list.map(w => `<article class="item"><div class="th ${w.sb ? "ba" : ""}">${w.sb ? `<img src="${esc(A.src(w.sb))}" alt="قبل" loading="lazy">` : ""}<img src="${esc(A.src(w.sa))}" alt="بعد" loading="lazy">${w.on ? "" : '<span class="st st-delivered">مخفي</span>'}</div>
      <div class="info"><b>${esc(w.title)}</b><small>${esc(w.kind)}${w.sb ? "، قبل وبعد" : "، صورة وحدة"}</small></div>
      <div class="acts"><button class="btn btn-g btn-s" data-we="${esc(w.id)}">${ic("edit")}تعديل</button><button class="btn btn-g btn-s" data-wt="${esc(w.id)}">${w.on ? "إخفاء" : "انشر"}</button><button class="ib del" data-wd="${esc(w.id)}" aria-label="حذف الشغل" title="حذف">${ic("trash")}</button></div></article>`).join("")
    : empty("compare", "ماكو أعمال بعد", "انشر صور شغلك قبل وبعد. القسم يبين بالموقع من أول شغل تنشره.", "b-wadd", "شغل جديد");
}
$("wkfilter").onclick = e => { const b = e.target.closest("[data-f]"); if (b) { wkFil = b.dataset.f; renderWorks(); } };
// الموقع يقرا هذا الملف الصغير أول، ويعرف بيه إذا أكو أعمال وشنو أنواعها
const syncWorks = async () => { const on = wks.filter(w => w.on), kinds = [...new Set([...WK_KINDS, ...on.map(w => w.kind)])].filter(k => on.some(w => w.kind === k)); await setDoc(doc(db, "settings", "works"), { n: on.length, kinds, updated: serverTimestamp() }); };
const wkKind = () => { const o = $("wk-kind").value === "*"; $("wk-kwrap").hidden = !o; return o ? $("wk-kown").value.trim().slice(0, 30) : $("wk-kind").value; };
$("wk-kind").innerHTML = WK_KINDS.map(k => `<option>${k}</option>`).join("") + `<option value="*">نوع ثاني...</option>`; $("wk-kind").onchange = wkKind;
function drawWk() {
  $("wk-pics").innerHTML = [["b", "قبل", "اختيارية"], ["a", "بعد", "لازم"]].map(([k, t, s]) => `<div class="wkp"><button type="button" class="abn" data-wp="${k}" aria-label="${wkP["s" + k] ? "غير صورة" : "أضف صورة"} ${t}">${wkP["s" + k] ? `<img src="${esc(wkP["s" + k])}" alt="">` : `${ic("image")}<b>${wkBusy && wkSlot === k ? "جاري التجهيز..." : t}</b><small>${s}</small>`}</button>${wkP["s" + k] ? `<span class="st">${t}</span><button type="button" class="ib del" data-wx="${k}" aria-label="شيل صورة ${t}" title="شيلها">${ic("x")}</button>` : ""}</div>`).join("");
  $("wk-swap").hidden = !(wkP.sa && wkP.sb);
}
function openWork(w) {
  wkEdit = w || null; wkP = { sb: w?.sb || null, sa: w?.sa || null }; $("wkm-title").textContent = w ? "تعديل شغل" : "شغل جديد"; $("wk-title").value = w?.title || ""; $("wk-note").value = w?.note || ""; $("wk-on").checked = w ? !!w.on : true;
  const own = w && !WK_KINDS.includes(w.kind); $("wk-kind").value = own ? "*" : w?.kind || WK_KINDS[0]; $("wk-kown").value = own ? w.kind : ""; wkKind(); drawWk(); $("wkmodal").classList.add("on");
}
$("b-wadd").onclick = () => openWork(null); $("wk-cancel").onclick = () => $("wkmodal").classList.remove("on");
$("wk-pics").onclick = e => { const x = e.target.closest("[data-wx]"), p = e.target.closest("[data-wp]"); if (x) { const k = x.dataset.wx; wkP["s" + k] = null; wkP[k] = null; drawWk(); } else if (p && !wkBusy) { wkSlot = p.dataset.wp; $("wk-file").click(); } };
$("wk-file").onchange = async () => { const f = $("wk-file").files[0], k = wkSlot, P = wkP; $("wk-file").value = ""; if (!f) return; wkBusy++; drawWk();
  try { const big = await shrink(f, 1200, 230000); P["s" + k] = await shrink(big, 640, 60000); P[k] = big; } catch { toast("ما انقرت الصورة، جرب غيرها"); } wkBusy--; if (wkP === P) drawWk(); };
// الصور الكبيرة القديمة تنجلب بس إذا احتجناها للتبديل
const wkFull = async () => { if (!wkEdit || (wkP.a !== undefined && wkP.b !== undefined)) return; const s = await getDoc(doc(db, "worksFull", wkEdit.id)), d = s.exists() ? s.data() : {}; if (wkP.a === undefined) wkP.a = d.a || wkP.sa; if (wkP.b === undefined) wkP.b = d.b || wkP.sb; };
$("wk-swap").onclick = async () => { $("wk-swap").disabled = true; try { await wkFull(); const { sa, sb, a, b } = wkP; Object.assign(wkP, { sa: sb, sb: sa, a: b, b: a }); drawWk(); } catch (e) { toast("ما تبدلت: " + (e.code || e.message)); } $("wk-swap").disabled = false; };
$("wk-save").onclick = async () => {
  const kind = wkKind(), title = $("wk-title").value.trim().slice(0, 90), on = $("wk-on").checked;
  if (wkBusy) { toast("انتظر لحد ما تخلص الصورة"); return; }
  if (!wkP.sa) { toast("حط صورة «بعد» على الأقل"); return; }
  if (!title) { toast("اكتب شنو الشغل"); return; }
  if (!kind) { toast("اكتب نوع الشغل"); return; }
  $("wk-save").disabled = true; $("wk-save").textContent = "جاري الحفظ...";
  try {
    const id = wkEdit?.id || String(9999999999999 - Date.now()) + Math.random().toString(36).slice(2, 5), data = { title, kind, note: $("wk-note").value.trim().slice(0, 500), on, sb: wkP.sb || null, sa: wkP.sa, created: wkEdit?.created || serverTimestamp(), updated: serverTimestamp() };
    const big = {}; ["a", "b"].forEach(k => { if (wkP[k] !== undefined) big[k] = wkP[k] || null; }); const bt = writeBatch(db); bt.set(doc(db, "works", id), data); if (Object.keys(big).length) bt.set(doc(db, "worksFull", id), big, { merge: true }); await bt.commit();
    $("wkmodal").classList.remove("on"); await loadWorks(); await syncWorks(); toast(on ? "انحفظ ✓ والشغل يبين بالموقع هسه" : "انحفظ ✓ والشغل مخفي عن الزبائن");
  } catch (e) { toast("ما انحفظ: " + (e.code || e.message)); }
  $("wk-save").disabled = false; $("wk-save").textContent = "حفظ";
};
$("wklist").onclick = async e => { const d = e.target.dataset, w = (wks || []).find(x => x.id === (d.we || d.wt || d.wd)); if (!w) return; if (d.we) { openWork(w); return; }
  if (d.wd && !(await ask(`تريد تحذف «${w.title}»؟`))) return; e.target.disabled = true;
  try { if (d.wd) { const bt = writeBatch(db); bt.delete(doc(db, "works", w.id)); bt.delete(doc(db, "worksFull", w.id)); await bt.commit(); } else await updateDoc(doc(db, "works", w.id), { on: !w.on, updated: serverTimestamp() }); await loadWorks(); await syncWorks(); toast(d.wd ? "انحذف الشغل" : w.on ? "انخفى من الموقع" : "انتشر بالموقع ✓"); }
  catch (err) { toast("ما صار: " + (err.code || err.message)); renderWorks(); } };

/* ---------- الفواتير ---------- */
// invoices/{رمز طويل}: الرمز ما يتخمّن، فالرابط ما يفتحه إلا اللي وصله. counters/invoices: آخر رقم فاتورة.
// الطلب ووصل الصيانة ينحفظ بيهم inv (رمز فاتورتهم)، فما تنعمل فاتورتين لنفس الشي. n فارغ يعني الطلب بعده ينتظر الموافقة.
let invs = null, ivFil = "all", ivCur = null, ie = null, ieT;
const SALE = ["شراء من المحل", "تصليح", "تغليف وتحوير", "تعبئة رصيد", "جهاز مستعمل", "خدمة ثانية"];
const invUrl = id => `${SITE}/invoice.html?i=${id}`;
const invMsg = d => `مرحبا ${d.to || ""} 👋\nشكراً لتعاملك ويا شركة الماس.\nهاي فاتورتك رقم ${esc(d.n)} بمبلغ ${fmt(invCalc(d).total)}:\n${invUrl(d.id)}`;
const invCap = d => `مرحبا ${d.to || ""} 👋\nهاي فاتورتك رقم ${esc(d.n)} من شركة الماس، بمبلغ ${fmt(invCalc(d).total)}.\nشكراً لتعاملك ويانا.`;
const invWa = (d, msg = invMsg(d)) => { const p = intlOf(d.phone); return /^9647\d{9}$/.test(p) ? `https://wa.me/${p}?text=${encodeURIComponent(msg)}` : ""; };
// حساب الزبون بالموقع: بس إذا وصله طلب بهذا الرقم قبل، حتى ما تطلع فاتورة عند واحد كاتب رقم غيره
const uidOf = p => { const k = phDigits(p), u = new Set(isPh(k) ? orders.filter(o => o.status === "done" && o.uid && phDigits(o.phone) === k).map(o => o.uid) : []); return u.size === 1 ? [...u][0] : ""; };
const fromOrder = o => ({ ...orderBill(o), phone: phDigits(o.phone) });
const fromRepair = r => ({ src: "repair", ref: r.no, kind: "تصليح جهاز", to: r.name || "", phone: phDigits(r.phone), uid: uidOf(r.phone), items: [{ n: `تصليح ${r.device || ""}${r.issue ? `: ${r.issue}` : ""}`.slice(0, 200), q: 1, p: good(r.price) || null }], disc: 0, pts: 0, ship: 0, paid: r.status === "delivered", note: "" });
const srcRef = d => d.src === "order" ? doc(db, "orders", d.oid) : d.src === "repair" ? doc(db, "repairsPrivate", d.ref) : null;
const ivFull = d => d.items.length && d.items.every(i => i.n && i.q && i.p != null);
const ivPut = d => { if (!invs) return; const i = invs.findIndex(x => x.id === d.id); i < 0 ? invs.unshift(d) : (invs[i] = d); renderInvs(); renderTodo(); if (usersOk) renderCust(); };
const ivClean = d => ({ src: d.src, ref: d.ref || "", kind: d.kind, to: (d.to || "").slice(0, 80), phone: (d.phone || "").slice(0, 20), uid: d.uid || "", items: d.items.map(i => ({ n: i.n.slice(0, 200), q: i.q, p: i.p })), disc: d.disc || 0, pts: d.pts || 0, ship: d.ship || 0, total: invCalc(d).total, paid: !!d.paid, note: (d.note || "").slice(0, 400) });
async function loadInvs() {
  try { const s = await getDocs(query(collection(db, "invoices"), orderBy("n", "desc"), limit(500))); invs = s.docs.map(d => A.safeInv({ id: d.id, ...d.data() })).filter(d => d.n).sort((a, b) => b.n - a.n); renderInvs(); renderTodo(); if (usersOk) renderCust(); }
  catch (e) { $("ivlist").innerHTML = oops(e); }
}
// الرقم المتسلسل والفاتورة وربطها بالطلب، كلهن بعملية وحدة: يا كلهن ينحفظن يا ولا وحدة
// فاتورة طلب الموقع تنعمل ويا الطلب بدون رقم، فهنا تاخذ رقمها على نفس الرابط
async function makeInv(d) {
  const fresh = invTok(), ref = srcRef(d), cn = doc(db, "counters", "invoices"), x = { ...ivClean(d), date: wToday(), void: false };
  const got = await runTransaction(db, async t => {
    const c = await t.get(cn), s = ref ? await t.get(ref) : null, was = s?.exists() ? s.data().inv : "", w = was ? await t.get(doc(db, "invoices", was)) : null, o = w?.exists() ? w.data() : null;
    if (o?.n) return { id: was, old: true };
    const same = o && o.src === d.src && o.ref === x.ref, id = same ? was : fresh, n = (c.exists() ? c.data().n : 1000) + 1, keep = { date: same ? o.date : x.date, sent: (same && o.sent) || null }, born = (same && o.created) || null;
    t.set(cn, { n }); t.set(doc(db, "invoices", id), { ...x, ...keep, n, created: born || serverTimestamp(), updated: serverTimestamp() }); if (ref && !same) t.set(ref, { inv: id }, { merge: true }); return { id, n, keep, created: born };
  });
  if (got.old) return getInv(got.id);
  const r = { ...x, ...got.keep, id: got.id, n: got.n, created: got.created || { seconds: Date.now() / 1000 } }, src = d.src === "order" ? orders.find(o => o.id === d.oid) : reps.find(y => y.no === d.ref && d.src === "repair"); if (src) src.inv = got.id; ivPut(r); return r;
}
// بعد ما تنعمل: ينفتح زر الإرسال على واتساب الزبون
const afterInv = d => d.sent ? toast(`انعملت الفاتورة رقم ${esc(d.n)} ✓`) : showInv(d, true);
const getInv = async id => { const l = invs?.find(x => x.id === id); if (l) return l; const s = await getDoc(doc(db, "invoices", id)); if (!s.exists()) throw new Error("الفاتورة انحذفت"); return A.safeInv({ id, ...s.data() }); };
async function setInv(id, x) { await setDoc(doc(db, "invoices", id), { ...x, updated: serverTimestamp() }, { merge: true }); const l = invs?.find(y => y.id === id); if (l) ivPut({ ...l, ...x, ...(x.sent ? { sent: { seconds: Date.now() / 1000 } } : {}) }); }
// تنعمل وحدها من توافق على الطلب أو يستلم الزبون جهازه، وينفتح زر الإرسال. إذا أكو سعر ناقص، ينفتح التعديل حتى تكتبه
async function autoInv(d, inv) {
  try {
    const cur = inv ? await getInv(inv).catch(() => null) : null;
    if (cur?.n) { const l = { ...cur }; if ((d.paid && !l.paid) || l.void) { l.paid = l.paid || d.paid; l.void = false; await setInv(inv, { paid: l.paid, void: false }); } if (d.paid && !l.sent) afterInv(l); return; }
    if (!ivFull(d)) { if (d.src === "order") { openIe(d); toast("اكتب السعر الناقص حتى تنعمل الفاتورة"); } return; }
    afterInv(await makeInv(d));
  } catch (e) { toast("ما انعملت الفاتورة: " + (e.code || e.message)); }
}
const orderInv = (o, status) => autoInv({ ...fromOrder({ ...o, status }), oid: o.id }, o.inv);
const repairInv = r => autoInv(fromRepair({ ...r, status: "delivered" }), r.inv);
// زر «الفاتورة» بالطلب أو الوصل
document.addEventListener("click", async e => {
  const b = e.target.closest("[data-ib]"); if (!b) return; const [k, id] = [b.dataset.ib[0], b.dataset.ib.slice(2)], s = k === "o" ? (x => x && eff(x))(orders.find(x => x.id === id)) : reps.find(x => x.no === id); if (!s) return; b.disabled = true;
  try { const cur = s.inv ? await getInv(s.inv).catch(() => null) : null; if (cur?.n) { showInv(cur); return; } const d = k === "o" ? { ...fromOrder(s), oid: s.id } : fromRepair(s); if (!ivFull(d)) { if (k === "r") toast("اكتب سعر التصليح بالوصل أول"); else openIe(d); return; } showInv(await makeInv(d), true); }
  catch (x) { toast("ما انعملت الفاتورة: " + (x.code || x.message)); } finally { b.disabled = false; }
});
const IVF = { all: ["الكل", () => true], unsent: ["ما اندزت", d => !d.sent && !d.void], order: ["طلبات", d => d.src === "order"], repair: ["تصليح", d => d.src === "repair"], sale: ["من المحل", d => d.src === "sale"] };
function renderInvs() {
  if (!invs) return; $("ivfilter").innerHTML = chips(IVF, ivFil, invs); const q = $("iv-q").value.trim().toLowerCase(), qd = phDigits(q);
  const list = invs.filter(IVF[ivFil][1]).filter(d => !q || [String(d.n), d.to, d.ref, ...(d.items || []).map(i => i.n)].some(v => String(v || "").toLowerCase().includes(q)) || (qd.length > 3 && (d.phone || "").includes(qd)));
  $("ivlist").innerHTML = list.length ? `<div class="pl">${list.map(d => `<div class="pr-row qtr"><div class="t"><b>${esc(d.to || "زبون")}</b> ${d.void ? '<span class="st st-cancel">ملغية</span>' : `<span class="st ${d.sent ? "st-done" : "st-prep"}">${d.sent ? "اندزت" : "ما اندزت"}</span>`}<small>رقم ${esc(d.n)}، ${esc(d.kind)}، ${invWhen(d)}</small></div><b>${fmt(invCalc(d).total)}</b>
      <div class="r"><button class="btn ${d.sent || d.void ? "btn-g" : "btn-w"} btn-s" data-iv="${esc(d.id)}">${d.sent || d.void ? "افتح" : ic("chat") + "دزها"}</button></div></div>`).join("")}</div>`
    : invs.length ? empty("search", "ماكو فواتير هنا") : empty("bill", "ماكو فواتير بعد", "أول ما توافق على طلب أو يستلم زبون جهازه، تنعمل فاتورته وحدها. وإذا بعت شي بالمحل، سوّي فاتورته من هنا.", "iv-new", "فاتورة جديدة");
}
$("iv-q").oninput = renderInvs; $("ivfilter").onclick = e => { const b = e.target.closest("[data-f]"); if (b) { ivFil = b.dataset.f; renderInvs(); } };
const ivSent = d => setInv(d.id, { sent: serverTimestamp() }).catch(x => toast("ما انحفظت حالة الإرسال: " + (x.code || x.message)));
document.addEventListener("click", e => { const a = e.target.closest("[data-iw]"); if (a) { ivSent(ivCur); $("ivmodal").classList.remove("on"); return; }
  const o = e.target.closest("[data-iv]")?.dataset.iv; if (o) getInv(o).then(d => showInv(d)).catch(x => toast("ما انفتحت: " + (x.code || x.message))); });
// صورة الفاتورة تنرسم أول ما تنفتح النافذة، فمن يضغط الزر تكون جاهزة.
// من التلفون: قائمة المشاركة والصورة بيها. من الحاسبة: الصورة تنسخ وتنفتح محادثة الزبون حتى يلصقها.
let ivPic = null; const TOUCH = matchMedia("(pointer:coarse)").matches, IOS = /iP(hone|ad|od)/.test(navigator.userAgent), canShareF = f => { try { return TOUCH && !!navigator.canShare?.({ files: f }); } catch { return false; } };
const PASTE = TOUCH ? "دوس مطوّل بمكان الكتابة واختار «لصق»" : "اضغط Ctrl+V";
const ivTip = (d, me) => { const w = invWa(d); return me.share ? `اختار واتساب، وبعدها ${esc(d.to || "الزبون")}.${w ? " إذا ما طلع بالقائمة، دزله الرابط أول وبعدها الصورة." : ""}` : me.files.length > 1 ? "الفاتورة طويلة، فينزل ملفها PDF. ضيفه بمحادثة الزبون من زر المرفقات." : w ? `الصورة تنسخ وتنفتح محادثة الزبون. هناك ${PASTE}، وبعدها إرسال.` : `الصورة تنسخ. افتح محادثة الزبون بالواتساب، و${PASTE}.`; };
function prepPic(d) {
  if (ivPic?.url) URL.revokeObjectURL(ivPic.url); const me = ivPic = { d };
  me.p = (async () => { const cs = await drawCard(invSpec(d)); me.files = await Promise.all(cs.map(async (c, i) => new File([await blobOf(c, "image/jpeg", .93)], `فاتورة ${esc(d.n)}${cs.length > 1 ? " صفحة " + (i + 1) : ""}.jpg`, { type: "image/jpeg" }))); me.share = canShareF(me.files); if (!me.share && cs.length === 1) me.png = await blobOf(cs[0], "image/png"); })();
  me.p.then(() => { if (ivPic !== me) return; me.url = URL.createObjectURL(me.files[0]); $("iv-pic").innerHTML = `<img src="${esc(me.url)}" alt="صورة الفاتورة رقم ${esc(d.n)}">`; if (!d.void) $("iv-tip").innerHTML = ivTip(d, me); })
    .catch(x => { if (ivPic === me) $("iv-pic").innerHTML = `<p class="warnb">ما گدرنا نرسم الصورة (${esc(x.message || x)}). دز الرابط بدلها.</p>`; });
}
$("iv-send").onclick = async () => {
  const me = ivPic, d = me?.d, b = $("iv-send"), tip = $("iv-tip"); if (!d) return; b.disabled = true;
  try {
    await me.p;
    if (me.share) { try { await navigator.share(IOS ? { files: me.files } : { files: me.files, text: invCap(d) }); } catch (e) { if (e.name === "AbortError") return; throw e; } ivSent(d); $("ivmodal").classList.remove("on"); toast(`اندزت الفاتورة ${esc(d.n)} ✓`); return; }
    const w = invWa(d, invCap(d)); let how;
    if (me.png) try { await navigator.clipboard.write([new ClipboardItem({ "image/png": me.png })]); how = `الصورة انسخت ✓ بمحادثة الزبون ${PASTE}، وبعدها إرسال.`; } catch {}
    if (!how) { (me.files.length > 1 ? await billFiles(invSpec(d), "pdf", `فاتورة ${esc(d.n)}`) : me.files).forEach(f => down(f, f.name)); how = "نزل ملف الفاتورة ✓ ضيفه بمحادثة الزبون من زر المرفقات، وبعدها إرسال."; }
    tip.textContent = how; tip.classList.add("ok"); if (!w) return;
    const t = window.open(w, "_blank"); if (t) { try { t.opener = null; } catch {} } else tip.innerHTML = `${how} <a href="${esc(w)}" target="_blank" rel="noopener">افتح المحادثة</a>`; ivSent(d);
  } catch (x) { toast("ما گدرنا ندزها: " + (x.message || x)); } finally { b.disabled = false; }
};
function showInv(d, fresh) {
  ivCur = d; const w = invWa(d), own = can("inv"), tip = $("iv-tip"); $("iv-t").textContent = fresh ? "الفاتورة جاهزة" : "فاتورة رقم " + d.n;
  $("iv-b").innerHTML = `<div class="ivp" id="iv-pic"><span>جاري رسم الفاتورة...</span></div>
    ${w || d.void ? "" : `<p class="warnb">${d.phone ? "رقم الهاتف مو صحيح" : "ماكو رقم هاتف"}، فما تنفتح محادثة الزبون وحدها.${own ? " ضيف الرقم من «تعديل»." : ""}</p>`}
    ${d.sent ? `<p class="ghint">اندزت ${when(d.sent.seconds)}.</p>` : ""}
    <div class="lcb"><button class="btn btn-g btn-s" id="iv-img">${ic("image")}نزّل صورة</button><button class="btn btn-g btn-s" id="iv-pdf">${ic("down")}نزّل PDF</button><a class="btn btn-g btn-s" href="/invoice.html?i=${esc(d.id)}" target="_blank" rel="noopener">${ic("ext")}صفحة الفاتورة</a><button class="btn btn-g btn-s" data-copy="${esc(invUrl(d.id))}">${ic("copy")}انسخ الرابط</button>${own ? `<button class="btn btn-g btn-s" id="iv-ed">${ic("edit")}تعديل</button><button class="btn btn-g btn-s" id="iv-vo">${d.void ? "رجّعها" : "إلغاء الفاتورة"}</button>` : ""}${can("del") ? `<button class="ib del" id="iv-del" aria-label="حذف الفاتورة" title="حذف">${ic("trash")}</button>` : ""}</div>`;
  tip.textContent = ""; tip.classList.remove("ok"); $("iv-send").hidden = !!d.void; $("iv-wa").hidden = !w || d.void; if (w) { $("iv-wa").href = w; $("iv-wa").dataset.iw = d.id; } $("ivmodal").classList.add("on"); prepPic(d);
}
$("iv-x").onclick = () => $("ivmodal").classList.remove("on");
$("iv-b").onclick = async e => {
  const b = e.target.closest("button[id]"), d = ivCur; if (!b || !d) return; const k = b.id;
  if (k === "iv-pdf" || k === "iv-img") { b.disabled = true; try { (await billFiles(invSpec(d), k === "iv-pdf" ? "pdf" : "img", `فاتورة ${esc(d.n)}`)).forEach(f => down(f, f.name)); } catch (x) { toast("ما گدرنا نجهز الملف: " + (x.message || x)); } b.disabled = false; }
  if (k === "iv-ed") { $("ivmodal").classList.remove("on"); openIe({ ...d, items: d.items.map(i => ({ ...i })) }); }
  if (k === "iv-vo") { if (!d.void && !(await ask(`تلغي الفاتورة رقم ${esc(d.n)}؟`, "إلغاء الفاتورة", "الزبون إذا فتح رابطها يشوف إنها ملغية. وتگدر ترجعها."))) return; try { await setInv(d.id, { void: !d.void }); toast(d.void ? "رجعت الفاتورة ✓" : "انلغت الفاتورة"); showInv({ ...d, void: !d.void }); } catch (x) { toast("ما انحفظ: " + (x.code || x.message)); } }
  if (k === "iv-del") { if (!(await ask(`تحذف الفاتورة رقم ${esc(d.n)}؟`, "حذف", "رابطها يبطل عند الزبون، وبعد الحذف ما ترجع."))) return;
    try { const bt = writeBatch(db), o = d.src === "order" && orders.find(x => x.inv === d.id), r = d.src === "repair" && reps.find(x => x.inv === d.id); bt.delete(doc(db, "invoices", d.id)); if (o && can("orders")) bt.update(doc(db, "orders", o.id), { inv: null }); if (r && can("repairs")) bt.set(doc(db, "repairsPrivate", r.no), { inv: null }, { merge: true }); await bt.commit(); if (r) r.inv = null; if (invs) invs = invs.filter(x => x.id !== d.id); $("ivmodal").classList.remove("on"); renderInvs(); renderTodo(); if (usersOk) renderCust(); toast("انحذفت الفاتورة"); } catch (x) { toast("ما انحذفت: " + (x.code || x.message)); } }
};
/* كتابة فاتورة أو تعديلها */
$("ie-kind").innerHTML = SALE.map(k => `<option>${k}</option>`).join("");
const ieNew = o => ({ src: "sale", ref: "", kind: SALE[0], to: "", phone: "", uid: "", items: [{ n: "", q: 1, p: null }], disc: 0, pts: 0, ship: 0, paid: true, note: "", ...o });
function openIe(d) {
  ie = d; $("ie-t").textContent = d.id ? "تعديل الفاتورة " + d.n : "فاتورة جديدة"; const fix = d.src !== "sale"; $("ie-kind").disabled = fix; if (![...$("ie-kind").options].some(o => o.value === d.kind)) $("ie-kind").add(new Option(d.kind, d.kind)); $("ie-kind").value = d.kind;
  $("ie-to").value = d.to; $("ie-ph").value = d.phone; $("ie-disc").value = d.disc || ""; $("ie-ship").value = d.ship || ""; $("ie-note").value = d.note || ""; $("ie-paid").checked = !!d.paid; $("ie-dl").innerHTML = priceOpts(); drawIe(); $("iemodal").classList.add("on");
}
function drawIe() { $("ie-items").innerHTML = ie.items.map((i, k) => `<div class="qi" data-i="${k}"><input class="nm" list="ie-dl" maxlength="200" value="${esc(i.n)}" placeholder="شنو اشترى أو سوّى" aria-label="المادة"><input class="q" inputmode="numeric" value="${esc(i.q || "")}" aria-label="العدد" placeholder="العدد"><input class="p" inputmode="numeric" value="${i.p == null ? "" : crFmt(i.p)}" placeholder="السعر" aria-label="سعر الوحدة"><button type="button" class="ib del" data-ix aria-label="حذف السطر">${ic("x")}</button></div>`).join(""); ieSum(); }
const ieRead = () => { Object.assign(ie, { kind: $("ie-kind").value, to: $("ie-to").value.trim(), phone: phDigits($("ie-ph").value), disc: num($("ie-disc").value) || 0, ship: num($("ie-ship").value) || 0, note: $("ie-note").value.trim(), paid: $("ie-paid").checked }); document.querySelectorAll("#ie-items .qi").forEach(r => { const i = ie.items[+r.dataset.i]; i.n = r.querySelector(".nm").value.trim(); i.q = num(r.querySelector(".q").value) || 0; i.p = num(r.querySelector(".p").value); }); };
const ieSum = () => { ieRead(); $("ie-tot").textContent = fmt(invCalc(ie).total); };
$("iemodal").addEventListener("input", e => { const r = e.target.closest(".qi"); if (r && e.target.classList.contains("nm")) { const p = qtPrice(e.target.value.trim()), i = r.querySelector(".p"); if (p != null && !i.value) i.value = crFmt(p); } ieSum(); });
// إذا الرقم لزبون معروف، اسمه ينكتب وحده
$("ie-ph").onchange = () => { const k = phDigits($("ie-ph").value); if (isPh(k) && !$("ie-to").value.trim()) { const c = customers().find(x => phDigits(x.phone) === k); if (c) $("ie-to").value = c.name; } };
$("ie-add").onclick = () => { ieRead(); if (ie.items.length >= 40) { toast("الحد الأعلى 40 سطر"); return; } ie.items.push({ n: "", q: 1, p: null }); drawIe(); [...document.querySelectorAll("#ie-items .nm")].pop().focus(); };
$("ie-items").onclick = e => { const b = e.target.closest("[data-ix]"); if (!b) return; ieRead(); ie.items.splice(+b.closest(".qi").dataset.i, 1); if (!ie.items.length) ie.items.push({ n: "", q: 1, p: null }); drawIe(); };
$("ie-cancel").onclick = () => $("iemodal").classList.remove("on");
$("ie-save").onclick = async () => {
  ieRead(); const it = ie.items.filter(i => i.n || i.p), bad = it.find(i => !i.n || i.p == null || !i.q);
  if (!it.length) { toast("اكتب شنو اشترى الزبون أو شنو سويتله"); return; }
  if (bad) { toast(bad.n ? `اكتب العدد والسعر لـ«${esc(bad.n)}»` : "أكو سطر بيه سعر بدون اسم"); return; }
  if ($("ie-ph").value.trim() && !isPh(ie.phone)) { toast("اكتب رقم هاتف صحيح (07XXXXXXXXX) أو اتركه فارغ"); return; }
  if (ie.disc + ie.pts > invCalc({ items: it }).sub) { toast("الخصم أكبر من المجموع"); return; }
  const d = { ...ie, items: it, uid: ie.src === "order" ? ie.uid : uidOf(ie.phone) }; $("ie-save").disabled = true;
  try { let r; if (d.id) { const x = ivClean(d); await setInv(d.id, x); r = { ...d, ...x }; } else r = await makeInv(d); $("iemodal").classList.remove("on"); if (d.id) showInv(r); else afterInv(r); }
  catch (e) { toast("ما انحفظت: " + (e.code || e.message)); }
  $("ie-save").disabled = false;
};
$("iv-new").onclick = () => openIe(ieNew());

/* ---------- المنتجات ---------- */
async function load() {
  try {
    const s = await getDocs(collection(db, "products"));
    const all = s.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => (b.created?.seconds || 0) - (a.created?.seconds || 0));
    items = all.filter(p => !p.del); trash.products = all.filter(p => p.del); itemsOk = true; render(); ping("trash"); if (orders.some(o => o.status === "new")) renderOrders();
  } catch (e) { $("list").innerHTML = oops(e); }
}

const PRF = { all: ["الكل", () => true], out: ["نافذة", p => A.isOut(p)], low: ["قربت تخلص", p => !A.isOut(p) && p.stock != null && p.stock <= C.low], hidden: ["مخفية", p => p.hidden], usd: ["بالدولار", p => p.cur === "USD"], nomod: ["كفرات ولزگات بدون موديل", p => ["cases", "screen"].includes(p.cat) && !(p.models || []).length] };
let pfil = "all"; const setPF = k => { pfil = k; render(); };
function render() {
  ping("data"); if (!items.some(PRF[pfil][1])) pfil = "all"; $("pfilter").innerHTML = chips(Object.fromEntries(Object.entries(PRF).filter(([k, f]) => k === "all" || items.some(f[1]))), pfil, items);
  const h = items.filter(p => p.hidden).length, q = A.norm($("pd-q").value);
  $("stats").textContent = items.length ? cnt(items.length, "منتج واحد", "منتجين", "منتجات", "منتج") + " بالموقع" + (h ? `، منها ${h} مخفي عن الزبائن` : "") + "." : "المنتجات اللي تبين بالموقع والسلة.";
  const list = items.filter(PRF[pfil][1]).filter(p => !q || [p.name, p.brand, CATN[p.cat]].some(x => A.norm(x).includes(q)));
  $("list").innerHTML = list.length ? list.map(p => { const n = (p.imgs || []).length || (p.img ? 1 : 0); return `<article class="item"><div class="th">${p.thumb || p.img ? `<img src="${esc(A.src(p.thumb || p.img))}" alt="" loading="lazy">` : ic("image")}${p.hidden ? '<span class="st st-delivered">مخفي</span>' : A.isOut(p) ? '<span class="st st-cancel">نافذ</span>' : PRF.low[1](p) ? '<span class="st st-new">قرب يخلص</span>' : ""}</div>
      <div class="info"><b>${esc(p.name)}</b><span class="pr">${p.price ? fmt(p.price) : "اسأل عن السعر"}${p.cur === "USD" && p.usd ? ` <small style="display:inline" dir="ltr">$${Number(p.usd || 0).toLocaleString("en-US")}</small>` : ""}</span><small>${[CATN[p.cat], p.brand, p.stock != null ? "الكمية " + p.stock : "", n ? cnt(n, "صورة وحدة", "صورتين", "صور", "صورة") : "بدون صورة"].filter(Boolean).map(esc).join("، ")}</small>${productExtra(p)}</div>
      <div class="acts"><button class="btn btn-g btn-s" data-e="${esc(p.id)}">${ic("edit")}تعديل</button><button class="ib" data-dup="${esc(p.id)}" aria-label="نسخ منتج" title="نسخ منتج">${ic("copy")}</button><button class="ib" data-poster="${esc(p.id)}" aria-label="صمّم صورة للنشر" title="صمّم صورة للنشر">${ic("image")}</button><button class="ib del" data-d="${esc(p.id)}" aria-label="حذف المنتج" title="حذف">${ic("trash")}</button></div></article>`; }).join("")
    : items.length ? empty("search", "ماكو منتج بهذا البحث") : empty("plug", "ماكو منتجات بعد", "ضيف أول منتج بصورته وسعره.", "b-add", "إضافة منتج");
}
$("pfilter").onclick = e => { const b = e.target.closest("[data-f]"); if (b) setPF(b.dataset.f); };
$("pd-q").oninput = render;

$("list").onclick = async e => {
  const ed = e.target.closest("[data-e]"), dl = e.target.closest("[data-d]");
  if (ed) openForm(items.find(p => p.id === ed.dataset.e));
  const du = e.target.closest("[data-dup]"); if (du) copyForm(items.find(p => p.id === du.dataset.dup));
  if (dl) {
    const p = items.find(x => x.id === dl.dataset.d);
    if (!(await ask(`تريد تحذف «${p.name}»؟`, "حذف", `ينتقل لـ«المحذوفات» ويختفي من الموقع، وتگدر ترجعه خلال ${C.trashDays} يوم.`))) return;
    try { await updateDoc(doc(db, "products", p.id), { del: serverTimestamp() }); toast("انتقل المنتج للمحذوفات ✓"); load(); }
    catch (err) { toast("ما انحذف: " + (err.code || err.message)); }
  }
};

function openForm(p) {
  editId = p ? p.id : null; imgs = p ? (p.imgs && p.imgs.length ? [...p.imgs] : (p.img ? [p.img] : [])) : [];
  $("m-title").textContent = p ? "تعديل منتج" : "إضافة منتج";
  $("f-name").value = p?.name || ""; $("f-desc").value = p?.desc || ""; ["en", "ku"].forEach(l => { $(`f-${l}-n`).value = p?.tr?.[l]?.name || ""; $(`f-${l}-d`).value = p?.tr?.[l]?.desc || ""; }); $("f-trx").open = !!p?.tr;
  $("f-price").value = p?.price || ""; $("f-cat").value = p?.cat || "chargers";
  $("f-tag").value = p?.tag || ""; $("f-brand").value = p?.brand || ""; $("f-hidden").checked = !!p?.hidden;
  $("f-cur").value = p?.cur === "USD" ? "USD" : "IQD"; $("f-usd").value = p?.usd ?? ""; $("f-stock").value = p?.stock ?? ""; $("f-out").checked = !!p?.out; $("f-video").value = p?.video || "";
  PA.open(p); $("f-mb").value = ""; $("f-modx").open = !!p && PRF.nomod[1](p); fModels = [...(p?.models || [])]; drawModels(); bus.dispatchEvent(new CustomEvent("product-open", { detail: p || null })); A.SPECS.forEach(([k]) => { $("f-s-" + k).value = p?.specs?.[k] || ""; }); formKind(); usdShow();
  drawGal();
  $("modal").classList.add("on");
}
// نسخ منتج: نفس الصور والسعر والوصف، وينحفظ كمنتج جديد. الكمية ما تنتسخ لأنها تخص المنتج القديم
function copyForm(p) {
  openForm(p); editId = null; $("m-title").textContent = "نسخة من منتج"; $("f-stock").value = ""; $("f-out").checked = false; $("f-modx").open = true;
  toast("غيّر الموديل واللون واحفظ ✓"); $("f-name").focus();
}
/* حقول اختيارية: السعر بالدولار، الموديلات المتوافقة، ومواصفات الهاتف */
A.SPECS = [["mem", "الذاكرة", "128 GB"], ["ram", "الرام", "8 GB"], ["screen", "الشاشة", "6.4 إنج AMOLED"], ["cpu", "المعالج", "Exynos 1380"], ["cam", "الكاميرا", "50 ميگا"], ["bat", "البطارية", "5000 mAh"]];
const specInputs = id => A.SPECS.map(([k, t, ph]) => `<div><label for="${id}-s-${k}">${t}</label><input id="${id}-s-${k}" maxlength="60" placeholder="${ph}" dir="auto"></div>`).join(""), specRead = id => Object.fromEntries(A.SPECS.map(([k]) => [k, $(`${id}-s-${k}`).value.trim().slice(0, 60)]).filter(x => x[1]));
$("f-specs").innerHTML = specInputs("f"); $("u-specs").innerHTML = specInputs("u");
let fx = null, fxOk = false, fModels = [];
async function loadFx() { try { const s = await getDoc(doc(db, "settings", "fx")); fx = s.exists() && s.data().rate > 0 ? s.data() : null; fxOk = true; } catch {} ping("fx"); ping("data"); }
const setFx = v => { fx = v; ping("fx"); ping("data"); };
const dec = v => { const n = parseFloat(A.latin(v).replace(/[^\d.]/g, "")); return isNaN(n) ? null : Math.round(n * 100) / 100; };
const formKind = () => { const c = $("f-cat").value, ph = c === "phones"; $("f-specbox").hidden = !ph; $("f-modbox").hidden = ph; $("f-modnote").hidden = !["cases", "screen"].includes(c) || !!fModels.length; };
const usdShow = () => { const u = $("f-cur").value === "USD", v = dec($("f-usd").value); $("f-usdbox").hidden = !u; $("f-iqdbox").hidden = u; $("f-usdnote").textContent = !fx ? "حط سعر الدولار أول من صفحة المنتجات." : v ? `بالموقع: ${fmt(A.fxPrice(v, { rate: fx.rate, step: fx.step || C.fxStep }))}` : `سعر الدولار اليوم ${fx.rate.toLocaleString("en-US")} دينار.`; };
$("f-cat").onchange = formKind; $("f-cur").onchange = usdShow; $("f-usd").oninput = usdShow;
function drawModels() { $("f-mods").innerHTML = fModels.map((m, i) => `<button type="button" class="tagx" data-mx="${i}" title="شيله"><bdi>${esc(m)}</bdi>${ic("x")}</button>`).join(""); drawPick(); formKind(); }
// اختيار الموديلات بالضغط: الماركة أول، وبعدها أي عدد من الموديلات
const MODS = window.ALMAS_MODELS || {}, hasMod = m => fModels.findIndex(x => A.modelKey(x) === A.modelKey(m)); $("f-mb").innerHTML = `<option value="">اختار الماركة</option>` + Object.keys(MODS).map(b => `<option>${esc(b)}</option>`).join("");
function drawPick() { const l = MODS[$("f-mb").value] || []; $("f-mg").innerHTML = l.map(m => `<button type="button" data-mm="${esc(m)}" aria-pressed="${hasMod(m) >= 0}"><bdi>${esc(m)}</bdi></button>`).join(""); }
$("f-mb").onchange = drawPick; $("f-mg").onclick = e => { const b = e.target.closest("[data-mm]"); if (!b) return; const i = hasMod(b.dataset.mm); if (i >= 0) fModels.splice(i, 1); else if (fModels.length < 60) fModels.push(b.dataset.mm); drawModels(); };
$("f-mods").onclick = e => { const b = e.target.closest("[data-mx]"); if (b) { fModels.splice(+b.dataset.mx, 1); drawModels(); } };
const addModels = () => { const i = $("f-mod"); i.value.split(/[,،;\n]+/).map(s => s.trim().slice(0, 40)).filter(Boolean).forEach(m => { if (fModels.length < 60 && !fModels.some(x => A.modelKey(x) === A.modelKey(m))) fModels.push(m); }); i.value = ""; drawModels(); };
$("f-modadd").onclick = addModels; $("f-mod").onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); addModels(); } };
$("models-dl").innerHTML = Object.values(window.ALMAS_MODELS || {}).flat().map(m => `<option>${m}</option>`).join("");
$("b-add").onclick = () => openForm(null);
$("b-cancel").onclick = () => $("modal").classList.remove("on");
function drawGal() {
  $("gal").innerHTML = imgs.map((s, i) => `<div class="g" data-cv="${i}"><img src="${esc(A.src(s))}" alt=""><button class="rm" data-rm="${i}" aria-label="حذف الصورة">×</button>${i ? `<span class="mk">خليها غلاف</span>` : `<span class="cv">الغلاف</span>`}</div>`).join("")
    + (PA.busy ? `<div class="add">جاري تجهيز ${PA.busy} صورة...</div>` : "")
    + (imgs.length + PA.busy < MAXI ? `<div class="add" id="g-add"><div><b>＋</b>أضف صور</div></div>` : "");
  const a = $("g-add"); if (a) a.onclick = () => $("file").click(); PA.box();
}
$("gal").onclick = e => {
  const rm = e.target.closest("[data-rm]");
  if (rm) { const [x] = imgs.splice(Number(rm.dataset.rm), 1); drawGal(); PA.moved(x); return; }
  const cv = e.target.closest("[data-cv]");
  if (cv && Number(cv.dataset.cv) > 0) { const [x] = imgs.splice(Number(cv.dataset.cv), 1); imgs.unshift(x); drawGal(); PA.moved(); }
};

/* ---------- تصميم الصورة تلقائياً (admin-art.js) ---------- */
const artDeps = { $, A, ic, toast, loadImg: x => loadImg(x) };
const PA = artist({ d: artDeps, box: "art", sw: "art-on", get: () => imgs, redraw: () => drawGal(), fields: ["f-name", "f-desc", "f-brand"], plain: f => shrink(f, 1000, 150000), out: c => encode(c, 150000),
  spec: () => ({ name: $("f-name").value.trim(), desc: $("f-desc").value, brand: $("f-brand").value.trim() }), noName: "اكتب اسم المنتج جوه وينكتب على الصورة وحده.", hint: "الاسم والمواصفات تنأخذ من خانات المنتج، وتتغير على الصورة من تغيرها." });
const imagesOf = () => imgs;
$("file").onchange = () => {
  const files = [...$("file").files].slice(0, MAXI - imgs.length); $("file").value = "";
  if (!files.length) { toast("الحد الأعلى 5 صور"); return; } PA.add(files);
};

const loadImg = srcOrFile => new Promise((res, rej) => {
  const im = new Image(); im.onload = () => res(im); im.onerror = rej;
  if (typeof srcOrFile === "string") { im.src = srcOrFile; return; }
  const r = new FileReader(); r.onload = () => { im.src = r.result; }; r.onerror = rej; r.readAsDataURL(srcOrFile);
});
const encode = (c, maxLen) => {
  let q = .82, out = c.toDataURL("image/webp", q);
  const type = out.startsWith("data:image/webp") ? "image/webp" : "image/jpeg";
  if (type !== "image/webp") out = c.toDataURL(type, q);
  while (out.length > maxLen && q > .35) { q -= .08; out = c.toDataURL(type, q); }
  return out;
};
// يصغّر الصورة (أطول ضلع MAX) ويضغطها لحد ما يصير حجمها خفيف
async function shrink(file, MAX, maxLen) {
  const im = await loadImg(file);
  let w = im.naturalWidth, h = im.naturalHeight; const k = Math.min(1, MAX / Math.max(w, h)); w = Math.round(w * k); h = Math.round(h * k);
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, w, h); x.drawImage(im, 0, 0, w, h);
  let out = encode(c, maxLen);
  if (out.length > maxLen) { c.width = Math.round(w * .75); c.height = Math.round(h * .75); const y = c.getContext("2d"); y.fillStyle = "#fff"; y.fillRect(0, 0, c.width, c.height); y.drawImage(im, 0, 0, c.width, c.height); out = encode(c, maxLen); }
  return out;
}
// صورة مصغرة مربعة للغلاف (تنعرض بقائمة المنتجات وتخلي الموقع سريع)
async function makeThumb(dataUrl) {
  const im = await loadImg(dataUrl), S = 420, c = document.createElement("canvas"); c.width = c.height = S;
  const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, S, S);
  const k = Math.max(S / im.naturalWidth, S / im.naturalHeight), w = im.naturalWidth * k, h = im.naturalHeight * k;
  x.drawImage(im, (S - w) / 2, (S - h) / 2, w, h);
  return encode(c, 45000);
}

// ترجمة اختيارية: { en: {name, desc}, ku: {name, desc} }، وإذا كلها فارغة تنحفظ null
const trRead = () => { const o = {}; ["en", "ku"].forEach(l => { const n = $(`f-${l}-n`).value.trim(), d = $(`f-${l}-d`).value.trim(); if (n || d) o[l] = { ...(n ? { name: n } : {}), ...(d ? { desc: d } : {}) }; }); return Object.keys(o).length ? o : null; };
$("b-save").onclick = async () => {
  const name = $("f-name").value.trim();
  if (!name) { toast("اكتب اسم المنتج"); return; }
  const pr = num($("f-price").value);
  if (PA.busy) { toast("انتظر لحد ما تخلص الصور"); return; }
  const isUsd = $("f-cur").value === "USD", usd = dec($("f-usd").value), vid = $("f-video").value.trim(); if ($("f-mod").value.trim()) addModels();
  if (isUsd && !usd) { toast("اكتب السعر بالدولار"); return; } if (isUsd && !fx) { toast("حط سعر الدولار أول من صفحة المنتجات"); return; }
  if (vid && !A.video(vid)) { toast("رابط الفيديو لازم يكون من يوتيوب أو إنستغرام"); return; }
  $("b-save").disabled = true; $("b-save").textContent = "جاري الحفظ...";
  await PA.flush(); const art = await PA.pack(); let thumb = null;
  try { thumb = imgs.length ? await makeThumb(imgs[0]) : null; } catch {}
  const data = { name, desc: $("f-desc").value.trim(), price: isUsd ? A.fxPrice(usd, { rate: fx.rate, step: fx.step || C.fxStep }) : pr, cur: isUsd ? "USD" : "IQD", usd: isUsd ? usd : null, cat: $("f-cat").value,
    tag: $("f-tag").value.trim(), brand: $("f-brand").value.trim().slice(0, 30), hidden: $("f-hidden").checked, imgs, thumb, art, imgCount: imgs.length, img: null, updated: serverTimestamp(),
    stock: num($("f-stock").value), out: $("f-out").checked, video: vid.slice(0, 200), models: $("f-cat").value === "phones" ? [] : fModels, specs: $("f-cat").value === "phones" ? specRead("f") : {}, tr: trRead() };
  try {
    let pid = editId; if (pid) await updateDoc(doc(db, "products", pid), data);
    else pid = (await addDoc(collection(db, "products"), { ...data, created: serverTimestamp() })).id;
    try { await productSaved(pid); } catch (e) { $("modal").classList.remove("on"); toast("ما انحفظ سعر الشراء، بس المنتج انحفظ: " + (e.code || e.message)); load(); $("b-save").disabled = false; $("b-save").textContent = "حفظ"; return; }
    $("modal").classList.remove("on"); toast("انحفظ ✓ ويبين بالموقع هسه"); load();
  } catch (e) { toast("ما انحفظ: " + (e.code || e.message)); }
  $("b-save").disabled = false; $("b-save").textContent = "حفظ";
};

// admin-money.js يحفظ سعر الشراء ويا المنتج، ويكتب الربح بكارته
let productSaved = async () => {}, productExtra = () => ""; const onProductSaved = f => { productSaved = f; }, setProductExtra = f => { productExtra = f; };

/* اللي تحتاجه ملفات اللوحة الثانية (admin-shop.js و admin-more.js) */
export { $, A, C, bus, db, auth, ic, esc, fmt, cnt, chips, empty, oops, toast, ask, go, can, any, copyT, when, wDay, wToday, phShow, phDigits, dec, num, shrink, loadImg, makeThumb, openForm, CATN, RS, RF, SITE, SETUP, PRF, setPF, trash, load, loadUsed, loadRepairs, setFx, onRepairSaved, onProductSaved, setProductExtra, PA, imagesOf, drawGal, render as drawProducts, renderRepairs, intlOf, toldAt, isOwner,
  items, used, offers, prices, pricesOk, fxOk, IDLE, idleGet, idleSet, pid, loadPrices, reps, rvs, orders, invs, fx };
export const setFilter = { repairs: k => { rfil = k; renderRepairs(); }, orders: k => { ofil = k; renderOrders(); }, used: k => { ufil = k; renderUsed(); }, invs: k => { ivFil = k; renderInvs(); }, offers: k => { ofSoon = k; renderOffers(); $("cp-tabs").querySelector('[data-w="offers"]').click(); } };
