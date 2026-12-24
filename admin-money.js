/* =====================================================
   اللوحة، حسابات المالك: مبيعات المحل (sales)، دفتر الديون (debts)، وسعر الشراء والربح (costs).
   هاي المجموعات الثلاثة للمالك بس، والمنع بقواعد Firestore مو بس بإخفاء الأزرار.
   سعر الشراء محفوظ بـ costs/{رقم المنتج} ومو بالمنتج نفسه، حتى ما يوصل لصفحات الزبائن أبداً.
   ===================================================== */
import { $, A, C, bus, db, ic, esc, fmt, cnt, chips, empty, oops, toast, ask, go, when, wDay, wToday, phShow, phDigits, dec, num, items, fx, isOwner, onProductSaved, setProductExtra, drawProducts } from "/admin.js";
import { collection, doc, getDocs, setDoc, deleteDoc, onSnapshot, query, where, runTransaction, serverTimestamp } from "/admin-log.js";
import { down } from "/bill.js"; import { modal, toCSV } from "/admin-shop.js";

const nf = n => Math.round(Number(n) || 0).toLocaleString("en-US"), clean = (v, n) => String(v || "").trim().slice(0, n);
const err = e => e?.msg || (/unavailable|offline|network/i.test(e?.code || e?.message || "") || navigator.onLine === false ? "ماكو إنترنت، تأكد من النت وعيدها" : e?.code || e?.message);
const dayAdd = (d, n) => new Date((Date.parse(d + "T12:00:00Z") || Date.now()) + n * 864e5).toISOString().slice(0, 10), dayGap = d => Math.round((Date.parse(wToday()) - Date.parse(d)) / 864e5);
const intl = p => { const d = phDigits(p); return /^07\d{9}$/.test(d) ? "964" + d.slice(1) : ""; };
const wa = (p, msg) => `https://wa.me/${intl(p)}?text=${encodeURIComponent(msg)}`;
const comma = i => { i.addEventListener("input", () => { const n = num(i.value), end = i.selectionStart === i.value.length; i.value = n == null ? "" : nf(n); if (!end) return; i.setSelectionRange(i.value.length, i.value.length); }); };
const small = v => v != null && v < 250; // مكتوب 10 بدل 10,000
let sales = null, debts = null, costs = new Map(), subs = [], from0 = "";

/* ---------- سعر الشراء والربح ---------- */
// v بعملة cur. الربح ينحسب بالدينار، وسعر الدولار مال اليوم
const costOf = id => { const c = costs.get(id); return !c?.v ? null : c.cur === "USD" ? (fx?.rate ? Math.round(c.v * fx.rate) : null) : c.v; };
const pct = (profit, cost) => `${(profit / cost * 100).toFixed(1).replace(/\.0$/, "")}%`;
const gain = (price, cost) => price && cost ? { n: price - cost, p: pct(price - cost, cost) } : null;
setProductExtra(p => { if (!isOwner) return ""; const c = costOf(p.id), g = gain(p.price, c); return `<small class="gn ${!g ? "" : g.n < 0 ? "mi" : "pl2"}">${g ? `${g.n < 0 ? "خسارة" : "ربح"} ${fmt(Math.abs(g.n))} (${g.p.replace("-", "")})` : c ? "بدون سعر بيع" : "بدون سعر شراء"}</small>`; });
let pOpen = null;
function costNote() {
  const usd = $("f-cur").value === "USD", v = dec($("f-usd").value), price = usd ? (v && fx ? A.fxPrice(v, { rate: fx.rate, step: fx.step || C.fxStep }) : null) : num($("f-price").value), cu = $("f-costc").value, cv = cu === "USD" ? dec($("f-cost").value) : num($("f-cost").value);
  if (cu === "USD" && !fx) { $("f-costn").textContent = "حط سعر الدولار أول من صفحة المنتجات حتى ينحسب الربح."; return; }
  const cost = cv ? cu === "USD" ? Math.round(cv * fx.rate) : cv : null, g = gain(price, cost);
  $("f-costn").textContent = g ? `${g.n < 0 ? "خسارتك" : "ربحك"} بالقطعة ${fmt(Math.abs(g.n))}، يعني ${g.p.replace("-", "")} من سعر الشراء.` : cost ? "اكتب سعر البيع حتى يطلع الربح." : "يبين إلك وحدك باللوحة، وما يوصل لصفحات الزبائن.";
}
bus.addEventListener("product-open", e => { pOpen = e.detail; $("f-costbox").hidden = !isOwner; const c = pOpen && costs.get(pOpen.id); $("f-costc").value = c?.cur || (pOpen?.cur === "USD" ? "USD" : "IQD"); $("f-cost").value = c?.v ? (c.cur === "USD" ? c.v : nf(c.v)) : ""; costNote(); });
["f-cost", "f-costc", "f-price", "f-usd", "f-cur"].forEach(i => $(i).addEventListener("input", costNote));
const putCost = async (id, v, cur) => { const r = doc(db, "costs", id); if (v) { await setDoc(r, { v, cur, updated: serverTimestamp() }); costs.set(id, { v, cur }); } else if (costs.has(id)) { await deleteDoc(r); costs.delete(id); } };
onProductSaved(async id => { if (!isOwner) return; const cur = $("f-costc").value, v = cur === "USD" ? dec($("f-cost").value) : num($("f-cost").value), c = costs.get(id); if ((c?.v || null) === (v || null) && (!v || c.cur === cur)) return; await putCost(id, v || null, cur); });

/* ---------- مبيعات المحل ---------- */
let pick = null, pay = "cash", pQty = 1, sFil = "day", range = null, rangeRows = null;
const sumOf = l => { const o = { t: 0, cash: 0, debt: 0, n: l.length, g: 0, no: 0 }; l.forEach(s => { o.t += s.total; o[s.pay === "debt" ? "debt" : "cash"] += s.total; if (s.cost != null) o.g += s.total - s.cost * s.qty; else o.no++; }); return o; };
const P = { day: ["اليوم", s => s.day === wToday()], week: ["آخر 7 أيام", s => s.day >= dayAdd(wToday(), -6)], month: ["هذا الشهر", s => s.day.slice(0, 7) === wToday().slice(0, 7)] };
const top = (l, n) => { const m = new Map(); l.forEach(s => { const k = s.pid || "x:" + A.norm(s.name), x = m.get(k) || { k, name: s.name, q: 0, t: 0 }; x.q += s.qty; x.t += s.total; m.set(k, x); }); return [...m.values()].sort((a, b) => b.q - a.q || b.t - a.t).slice(0, n); };
function drawPick() {
  const q = A.norm($("s-q").value), box = $("s-l"); $("s-on").hidden = !pick; $("s-find").hidden = !!pick; if (pick) return;
  const best = new Map(top(sales || [], 50).map((x, i) => [x.k, 50 - i])), l = items.filter(p => !q || [p.name, p.brand, p.desc].some(x => A.norm(x).includes(q))).sort((a, b) => (best.get(b.id) || 0) - (best.get(a.id) || 0)).slice(0, q ? 8 : 6);
  box.innerHTML = l.map(p => `<button type="button" data-sp="${esc(p.id)}">${A.cover(p) ? `<img src="${esc(A.src(A.cover(p)))}" alt="">` : `<span class="im">${ic("plug")}</span>`}<span class="t"><b>${esc(p.name)}</b><small>${[p.desc, p.stock != null ? `بالمخزن ${esc(p.stock)}` : ""].filter(Boolean).map(esc).join("، ")}</small></span><strong>${p.price ? nf(p.price) : "بدون سعر"}</strong></button>`).join("")
    + (q ? `<button type="button" class="mn" data-sm>${ic("edit")}<span class="t"><b>بيع «${esc($("s-q").value.trim())}» بسعر أكتبه بيدي</b></span></button>` : l.length ? "" : `<p class="no" style="padding:12px 2px">اكتب اسم اللي بعته، وبعدها سعره.</p>`);
}
function setPick(p) { pick = p; pQty = 1; $("s-n").textContent = p.name; $("s-st").textContent = p.stock != null ? `بالمخزن ${esc(p.stock)}` : ""; $("s-p").value = p.price ? nf(p.price) : ""; drawPick(); drawForm(); if (!p.price) $("s-p").focus(); }
function drawForm() {
  $("s-c").textContent = pQty; $("s-dn").disabled = pQty < 2; $("s-pay").querySelectorAll("button").forEach(b => { const on = b.dataset.pay === pay; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); }); $("s-db").hidden = pay !== "debt";
  const t = (num($("s-p").value) || 0) * pQty; $("s-go").innerHTML = ic("check") + (t ? `سجّل ${fmt(t)}` : "سجّل البيعة");
}
function resetForm() { pick = null; pQty = 1; pay = "cash"; ["s-q", "s-p", "s-dn2", "s-dp"].forEach(i => { $(i).value = ""; }); drawPick(); drawForm(); }
$("s-q").oninput = drawPick; comma($("s-p")); $("s-p").addEventListener("input", drawForm);
$("s-l").onclick = e => { const p = e.target.closest("[data-sp]"); if (p) { setPick(items.find(x => x.id === p.dataset.sp)); return; } if (e.target.closest("[data-sm]")) setPick({ name: clean($("s-q").value, 120), price: null }); };
$("s-q").onkeydown = e => { if (e.key !== "Enter") return; const b = $("s-l").querySelector("button"); if (b && $("s-q").value.trim()) b.click(); };
$("s-x").onclick = () => { pick = null; drawPick(); $("s-q").focus(); };
$("s-up").onclick = () => { pQty = Math.min(999, pQty + 1); drawForm(); }; $("s-dn").onclick = () => { pQty = Math.max(1, pQty - 1); drawForm(); };
$("s-pay").onclick = e => { const b = e.target.closest("[data-pay]"); if (!b) return; pay = b.dataset.pay; drawForm(); if (pay === "debt") $("s-dn2").focus(); };
// اسم زبون معروف: رقمه ينكتب وحده
const people = () => { const m = new Map(); (debts || []).forEach(d => { if (d.name && !m.has(A.norm(d.name))) m.set(A.norm(d.name), d); }); return m; };
const fillPhone = (n, p) => $(n).addEventListener("input", () => { const d = people().get(A.norm($(n).value)); if (d?.phone && !$(p).value.trim()) $(p).value = d.phone; });
const badPhone = p => { const d = phDigits(p); return d && !/^07\d{9}$/.test(d); };

$("s-go").onclick = async () => {
  if (!pick) { toast("اختار المنتج أو اكتب اسمه"); $("s-q").focus(); return; }
  const price = num($("s-p").value), name = clean($("s-dn2").value, 80), phone = phDigits($("s-dp").value).slice(0, 20);
  if (!price) { toast("اكتب السعر"); $("s-p").focus(); return; } if (small(price)) { toast("اكتب السعر كامل، مثلاً 10,000 مو 10"); $("s-p").focus(); return; }
  if (pay === "debt" && !name) { toast("اكتب اسم الزبون اللي أخذ بالآجل"); $("s-dn2").focus(); return; } if (pay === "debt" && badPhone(phone)) { toast("رقم الهاتف لازم يكون 11 رقم ويبدي بـ 07"); $("s-dp").focus(); return; }
  if (pick.id && pick.stock != null && pick.stock < pQty && !(await ask(pick.stock ? `بالمخزن ${esc(pick.stock)} بس، تسجل ${pQty}؟` : "المخزن مكتوب صفر، تسجل البيعة؟", "إي، سجّل", "المخزون يصير صفر، وما ينزل تحته."))) return;
  $("s-go").disabled = true; const day = wToday(), t = Date.now(), total = price * pQty, id = pick.id || null, qty = pQty, ref = doc(collection(db, "sales")), dref = pay === "debt" ? doc(collection(db, "debts")) : null; let left = null;
  try {
    await runTransaction(db, async tx => {
      let took = 0; left = null; const pr = id && doc(db, "products", id);
      if (pr) { const s = await tx.get(pr), st = s.exists() ? s.data().stock : null; if (st != null) { took = Math.min(st, qty); left = st - took; } }
      if (took) tx.update(pr, { stock: left });
      if (dref) tx.set(dref, { name, phone, amount: total, paid: 0, done: false, pays: [], day, note: pick.name + (qty > 1 ? ` ×${qty}` : ""), sale: ref.id, t, created: serverTimestamp(), updated: serverTimestamp() });
      tx.set(ref, { pid: id, name: pick.name, price, qty, total, pay, cost: id ? costOf(id) : null, day, t, took, debt: dref?.id || null, who: dref ? name : "", at: serverTimestamp() });
    });
    const p = id && items.find(x => x.id === id); if (p && left != null) { p.stock = left; drawProducts(); }
    toast(dref ? `انسجلت ${fmt(total)} آجل على ${name} ✓` : `انسجلت ${fmt(total)} ✓`); resetForm();
  } catch (e) { toast("ما انسجلت البيعة: " + err(e)); }
  $("s-go").disabled = false;
};

const curRows = () => sFil === "range" ? rangeRows || [] : (sales || []).filter(P[sFil][1]);
function drawSales() {
  if (!sales) return; const k = Object.entries(P).map(([id, [t, f]]) => [id, t, sumOf(sales.filter(f))]), no = k[2][2].no;
  $("s-sum").innerHTML = k.map(([id, t, o]) => `<div class="${id}"><span>${t}</span><b>${fmt(o.t)}</b><small>${o.n ? cnt(o.n, "بيعة وحدة", "بيعتين", "بيعات", "بيعة") + (o.debt ? `، منها آجل ${nf(o.debt)}` : "") : "بعد ماكو بيعات"}</small>${o.n && o.no < o.n ? `<em class="${o.g < 0 ? "mi" : ""}">${o.g < 0 ? "خسارة" : "ربح"} ${fmt(Math.abs(o.g))}</em>` : ""}</div>`).join("");
  $("s-warn").hidden = !no; $("s-warn").textContent = `${cnt(no, "بيعة وحدة", "بيعتين", "بيعات", "بيعة")} هذا الشهر بدون سعر شراء، وما محسوبة بالربح. اضغط على «بدون سعر شراء» جنب البيعة حتى تكتبه.`;
  const tp = top(sales.filter(P.month[1]), 6); $("s-top").innerHTML = `<h2 class="gh">الأكثر مبيعاً هذا الشهر</h2>${tp.length ? tp.map(x => `<div class="wtb" style="--w:${Math.round(x.q / tp[0].q * 100)}%"><span class="t">${esc(x.name)}<small>${fmt(x.t)}</small></span><b>${esc(x.q)}</b></div>`).join("") : `<p class="no">أول ما تسجل بيعات تطلع هنا.</p>`}`;
  $("s-fil").innerHTML = Object.entries(P).map(([id, [t]]) => `<button data-f="${esc(id)}" class="${sFil === id ? "on" : ""}" aria-pressed="${sFil === id}">${t}</button>`).join("") + `<button data-f="range" class="${sFil === "range" ? "on" : ""}" aria-pressed="${sFil === "range"}">فترة</button>`; $("s-rg").hidden = sFil !== "range";
  const l = curRows(), o = sumOf(l); $("s-csv").disabled = !l.length; let d = "";
  $("s-list").innerHTML = sFil === "range" && !rangeRows ? `<p class="no" style="padding:16px 18px">اختار من يوم وإلى يوم، واضغط «اعرض».</p>` : l.length ? l.slice(0, 300).map(s => `${s.day !== d && (d = s.day) && sFil !== "day" ? `<h3 class="sd">${s.day === wToday() ? "اليوم" : s.day === dayAdd(wToday(), -1) ? "أمس" : wDay(s.day)}<span>${fmt(sumOf(l.filter(x => x.day === s.day)).t)}</span></h3>` : ""}<div class="pr-row sr"><div class="t"><b>${esc(s.name)}${s.qty > 1 ? ` <bdi dir="ltr">×${esc(s.qty)}</bdi>` : ""}</b><small>${clockOf(s.t)}${s.qty > 1 ? `، المفرد ${nf(s.price)}` : ""}${s.pay === "debt" ? `، آجل على ${esc(s.who)}` : ""}</small>${s.cost != null ? `<small class="${s.total < s.cost * s.qty ? "mi" : "pl2"}">${s.total < s.cost * s.qty ? "خسارة" : "ربح"} ${fmt(Math.abs(s.total - s.cost * s.qty))}</small>` : `<button class="lnk nc" data-sc="${esc(s.id)}">بدون سعر شراء</button>`}</div><div class="z"><b>${fmt(s.total)}</b><span class="st ${s.pay === "debt" ? "st-new" : "st-done"}">${s.pay === "debt" ? "آجل" : "كاش"}</span></div><button class="ib del" data-sx="${esc(s.id)}" aria-label="حذف البيعة" title="حذف">${ic("trash")}</button></div>`).join("") + (sFil !== "day" ? `<div class="stt"><span>المجموع</span><b>${fmt(o.t)}</b></div>` : "") + (l.length > 300 ? `<p class="no" style="padding-top:12px">تبين آخر 300 بيعة. نزّل ملف CSV حتى تشوفهن كلهن.</p>` : "")
    : `<div class="empty"><span class="ei">${ic("cash")}</span><b>${sFil === "day" ? "بعد ما سجلت بيعة اليوم" : "ماكو بيعات بهاي الفترة"}</b></div>`;
}
const clockOf = t => { const s = new Date(t + 108e5).toISOString(), h = +s.slice(11, 13); return `${h % 12 || 12}:${s.slice(14, 16)} ${h < 12 ? "ص" : "م"}`; };
const sortS = s => s.docs.map(d => ({ id: d.id, ...d.data() })).filter(x => x.day).sort((a, b) => a.day === b.day ? b.t - a.t : a.day < b.day ? 1 : -1);
$("s-fil").onclick = e => { const b = e.target.closest("[data-f]"); if (!b) return; sFil = b.dataset.f; if (sFil === "range" && !$("s-a").value) { $("s-a").value = wToday().slice(0, 8) + "01"; $("s-b").value = wToday(); } drawSales(); };
async function loadRange() { const a = $("s-a").value, b = $("s-b").value; if (!a || !b || b < a) { toast("تاريخ النهاية لازم يكون بعد البداية"); return; } $("s-r").disabled = true; try { rangeRows = sortS(await getDocs(query(collection(db, "sales"), where("day", ">=", a), where("day", "<=", b)))).filter(s => s.day >= a && s.day <= b); range = [a, b]; drawSales(); } catch (e) { toast("ما تحملت البيعات: " + err(e)); } $("s-r").disabled = false; }
$("s-r").onclick = loadRange;
$("s-csv").onclick = () => {
  const l = [...curRows()].reverse(), t = wToday(), nm = sFil === "day" ? t : sFil === "range" ? `${range[0]} الى ${range[1]}` : sFil === "week" ? `${dayAdd(t, -6)} الى ${t}` : t.slice(0, 7);
  down(toCSV([["التاريخ", "الوقت", "المنتج", "الكمية", "سعر المفرد", "المجموع", "الدفع", "الزبون", "سعر الشراء", "الربح"], ...l.map(s => [s.day, clockOf(s.t), s.name, s.qty, s.price, s.total, s.pay === "debt" ? "آجل" : "كاش", s.who || "", s.cost ?? "", s.cost != null ? s.total - s.cost * s.qty : ""])]), `مبيعات الماس ${nm}.csv`); toast("نزل الملف ✓");
};
const scM = modal("scmodal", "سعر الشراء", `<p class="note" id="sc-p"></p><label for="sc-v">سعر شراء القطعة (دينار)</label><input id="sc-v" inputmode="numeric" placeholder="مثلاً 10,000"><label class="chk" id="sc-kb"><input type="checkbox" id="sc-k" checked> احفظه للمنتج هم، حتى ينحسب ربح البيعات الجاية</label>`, `<button class="btn btn-p" id="sc-go">حفظ</button>`);
let scS = null; comma($("sc-v"));
$("s-list").onclick = async e => {
  const c = e.target.closest("[data-sc]"), x = e.target.closest("[data-sx]"), find = id => curRows().find(s => s.id === id);
  if (c) { scS = find(c.dataset.sc); $("sc-p").textContent = scS.name; $("sc-v").value = scS.pid && costOf(scS.pid) ? nf(costOf(scS.pid)) : ""; $("sc-kb").hidden = !scS.pid || !items.some(p => p.id === scS.pid) || costs.has(scS.pid); scM.on(); $("sc-v").focus(); return; }
  if (!x) return; const s = find(x.dataset.sx); if (!(await ask(`تريد تحذف بيعة «${s.name}»؟`, "حذف", [s.took ? `ترجع ${s.took} للمخزن.` : "", s.debt ? `وينحذف دينها من دفتر الديون.` : "", "بعد الحذف ما ترجع."].filter(Boolean).join(" ")))) return;
  try {
    let back = null; await runTransaction(db, async tx => {
      const pr = s.pid && s.took ? doc(db, "products", s.pid) : null, dr = s.debt ? doc(db, "debts", s.debt) : null, p = pr && await tx.get(pr), d = dr && await tx.get(dr); back = null;
      if (d?.exists() && d.data().pays?.length) throw { msg: `${d.data().name} دفع من هذا الدين. امسح دفعاته من دفتر الديون أول` };
      if (p?.exists() && p.data().stock != null) { back = p.data().stock + s.took; tx.update(pr, { stock: back }); } if (d?.exists()) tx.delete(dr); tx.delete(doc(db, "sales", s.id));
    });
    const p = items.find(y => y.id === s.pid); if (p && back != null) { p.stock = back; drawProducts(); } if (rangeRows) rangeRows = rangeRows.filter(y => y.id !== s.id); toast("انحذفت البيعة"); drawSales();
  } catch (er) { toast("ما انحذفت: " + err(er)); }
};
$("sc-go").onclick = async () => { const v = num($("sc-v").value); if (!v) { toast("اكتب سعر الشراء"); return; } if (small(v)) { toast("اكتب السعر كامل، مثلاً 10,000 مو 10"); return; } $("sc-go").disabled = true;
  try { const { id, ...d } = scS; await setDoc(doc(db, "sales", id), { cost: v }, { merge: true }); [sales, rangeRows].forEach(l => { const s = l?.find(y => y.id === id); if (s) s.cost = v; }); if (!$("sc-kb").hidden && $("sc-k").checked) { await putCost(d.pid, v, "IQD"); drawProducts(); } scM.off(); toast("انحفظ سعر الشراء ✓"); drawSales(); } catch (e) { toast("ما انحفظ: " + err(e)); } $("sc-go").disabled = false; };

/* ---------- دفتر الديون ---------- */
const left = d => d.amount - (d.paid || 0), key = d => phDigits(d.phone) || "n:" + A.norm(d.name), sumPay = l => l.reduce((a, x) => a + x.a, 0);
let dFil = "open", dEdit = null, pFor = null;
const remind = (d, l) => { const more = l.filter(x => key(x) === key(d)), t = sumLeft(more); return `السلام عليكم ${d.name}،\nهذا تذكير من ${C.full}.\nالمبلغ الباقي عليك: ${nf(t)} دينار${more.length > 1 ? ` (مجموع ${cnt(more.length, "دين واحد", "دينين", "ديون", "دين")})` : ""}.\nتگدر تسدده بالمحل بالوقت اللي يناسبك. دوامنا ${C.hours}.\nإذا سددته قبل هاي الرسالة، اعتبرها ما وصلت.\nشكراً لثقتك بينا.`; };
const sumLeft = l => l.reduce((a, d) => a + left(d), 0), ago = n => n <= 0 ? "اليوم" : n === 1 ? "من أمس" : `صارله ${cnt(n, "يوم واحد", "يومين", "أيام", "يوم")}`;
function drawDebts() {
  if (!debts) return; const open = debts.filter(d => !d.done), done = debts.filter(d => d.done), who = new Set(open.map(key)).size, F = { open: ["عليهم ديون", d => !d.done], done: ["مسددة", d => d.done] };
  $("d-sum").innerHTML = `<div class="day"><span>مجموع الديون الباقية</span><b>${fmt(sumLeft(open))}</b><small>${open.length ? `على ${cnt(who, "زبون واحد", "زبونين", "زبائن", "زبون")}` : "ماكو أحد عليه دين"}</small></div>`;
  $("d-fil").innerHTML = chips(F, dFil, debts); $("d-names").innerHTML = [...people().values()].map(d => `<option value="${esc(d.name)}">`).join("");
  const q = A.norm($("d-q").value), qd = phDigits(q), s = $("d-sort").value, last = d => Math.max(d.t || 0, ...(d.pays || []).map(p => p.t));
  const l = (dFil === "open" ? open : done).filter(d => !q || [d.name, d.note].some(x => A.norm(x).includes(q)) || (qd.length > 3 && phDigits(d.phone).includes(qd))).sort(dFil === "done" ? (a, b) => last(b) - last(a) : s === "big" ? (a, b) => left(b) - left(a) : (a, b) => a.day === b.day ? a.t - b.t : a.day < b.day ? -1 : 1); $("d-sort").hidden = dFil === "done";
  $("d-list").innerHTML = l.length ? l.map(d => { const n = dayGap(d.day), ps = d.pays || [], same = d.done ? [] : open.filter(x => key(x) === key(d));
    return `<article class="ord dt"><div class="oh"><h3>${esc(d.name)}</h3>${d.done ? `<span class="st st-done">مسدد</span>` : ""}<time>${wDay(d.day)}${d.done ? "" : `، ${ago(n)}`}</time><div class="ot"><b>${fmt(d.done ? d.amount : left(d))}</b><small>${d.done ? "المبلغ كامل" : d.paid ? `باقي من ${fmt(d.amount)}` : "ما دفع شي بعد"}</small></div></div>
      ${d.paid && !d.done ? `<div class="dbar" role="img" aria-label="دفع ${nf(d.paid)} من ${nf(d.amount)}"><i style="width:${Math.round(d.paid / d.amount * 100)}%"></i></div>` : ""}
      <div class="oc">${d.phone ? `<div>${ic("call")}<span dir="ltr">${esc(phShow(d.phone))}</span></div>` : ""}${d.note ? `<div>${ic("note")}<span>${esc(d.note)}</span></div>` : ""}${same.length > 1 ? `<div>${ic("alert")}<span>عليه ${cnt(same.length, "دين واحد", "دينين", "ديون", "دين")}، مجموعها ${fmt(sumLeft(same))}</span></div>` : ""}</div>
      ${ps.length ? `<ul class="oi dp">${ps.map((p, i) => `<li><span>دفع ${wDay(p.day)}</span><b>${fmt(p.a)}</b><button class="ib del" data-dx="${esc(d.id)}" data-i="${i}" aria-label="امسح هاي الدفعة" title="امسح الدفعة">${ic("x")}</button></li>`).join("")}</ul>` : ""}
      <div class="oa">${d.done ? "" : `<button class="btn btn-p btn-s" data-dy="${esc(d.id)}">${ic("cash")}سجّل دفعة</button>${intl(d.phone) ? `<a class="btn btn-w btn-s" href="${esc(wa(d.phone, remind(d, open)))}" target="_blank" rel="noopener">${ic("chat")}ذكّره</a><a class="btn btn-g btn-s" href="tel:+${intl(d.phone)}">${ic("call")}اتصال</a>` : ""}`}<span class="sp"></span><button class="ib" data-de="${esc(d.id)}" aria-label="تعديل الدين" title="تعديل">${ic("edit")}</button><button class="ib del" data-dd="${esc(d.id)}" aria-label="حذف الدين" title="حذف">${ic("trash")}</button></div></article>`; }).join("")
    : q ? empty("search", "ماكو نتيجة بهذا البحث") : dFil === "done" ? empty("check", "ماكو ديون مسددة بعد", "الدين ينتقل لهنا وحده من يندفع كامل.") : empty("book", "ماكو ديون", "سجّل أول دين من هنا، أو بيعة «آجل» من صفحة المبيعات.", "d-new", "دين جديد");
}
$("d-fil").onclick = e => { const b = e.target.closest("[data-f]"); if (b) { dFil = b.dataset.f; drawDebts(); } }; $("d-q").oninput = drawDebts; $("d-sort").onchange = drawDebts;
const dM = modal("dmodal", "دين جديد", `<label for="d-name">اسم الزبون *</label><input id="d-name" maxlength="80" list="d-names" autocomplete="off"><datalist id="d-names"></datalist><label for="d-phone">رقم الهاتف <small>(حتى تگدر تذكّره بالواتساب)</small></label><input id="d-phone" type="tel" dir="ltr" placeholder="07XXXXXXXXX"><div class="row"><div><label for="d-amt">المبلغ (دينار) *</label><input id="d-amt" inputmode="numeric" placeholder="مثلاً 50,000"></div><div><label for="d-day">التاريخ</label><input id="d-day" type="date"></div></div><p class="ghint" id="d-hint" hidden></p><label for="d-note">ملاحظة</label><textarea id="d-note" maxlength="300" placeholder="مثلاً: سماعة وكفر"></textarea>`, `<button class="btn btn-p" id="d-save">حفظ</button>`);
$("s-dn2").setAttribute("list", "d-names"); comma($("d-amt")); fillPhone("d-name", "d-phone"); fillPhone("s-dn2", "s-dp");
function openDebt(d) {
  dEdit = d || null; $("dmodal-t").textContent = d ? "تعديل دين" : "دين جديد"; $("d-name").value = d?.name || ""; $("d-phone").value = d?.phone || ""; $("d-amt").value = d ? nf(d.amount) : ""; $("d-amt").disabled = !!d?.sale; $("d-day").value = d?.day || wToday(); $("d-day").max = wToday(); $("d-note").value = d?.note || "";
  $("d-hint").hidden = !d?.sale; $("d-hint").textContent = "المبلغ جاي من بيعة مسجلة، فما يتغير من هنا."; dM.on();
}
$("d-new").onclick = () => openDebt(null);
$("d-save").onclick = async () => {
  const name = clean($("d-name").value, 80), phone = phDigits($("d-phone").value).slice(0, 20), amount = num($("d-amt").value), day = $("d-day").value || wToday(), note = clean($("d-note").value, 300);
  if (!name) { toast("اكتب اسم الزبون"); return; } if (badPhone(phone)) { toast("رقم الهاتف لازم يكون 11 رقم ويبدي بـ 07"); return; } if (!amount) { toast("اكتب المبلغ"); return; } if (small(amount)) { toast("اكتب المبلغ كامل، مثلاً 10,000 مو 10"); return; }
  $("d-save").disabled = true;
  try {
    if (dEdit) await runTransaction(db, async tx => { const r = doc(db, "debts", dEdit.id), s = await tx.get(r); if (!s.exists()) throw { msg: "هذا الدين انحذف" }; const paid = sumPay(s.data().pays || []); if (amount < paid) throw { msg: `دافع ${nf(paid)}، فالمبلغ ما يصير أقل منها` }; tx.update(r, { name, phone, amount, day, note, paid, done: paid === amount, updated: serverTimestamp() }); });
    else await setDoc(doc(collection(db, "debts")), { name, phone, amount, paid: 0, done: false, pays: [], day, note, sale: null, t: Date.now(), created: serverTimestamp(), updated: serverTimestamp() });
    dM.off(); toast("انحفظ الدين ✓");
  } catch (e) { toast("ما انحفظ: " + err(e)); }
  $("d-save").disabled = false;
};
const pyM = modal("pymodal", "سجّل دفعة", `<p class="note" id="py-p" style="margin:12px 0 0"></p><label for="py-a">شكد دفع؟ (دينار)</label><input id="py-a" inputmode="numeric"><button type="button" class="btn btn-g btn-s" id="py-all" style="margin-top:10px"></button><label for="py-d">التاريخ</label><input id="py-d" type="date"><p class="ghint" id="py-n"></p>`, `<button class="btn btn-p" id="py-go">سجّل الدفعة</button>`);
const pyNote = () => { const a = num($("py-a").value) || 0, l = left(pFor); $("py-n").textContent = !a ? "" : a > l ? `المبلغ أكبر من الباقي (${fmt(l)}).` : a === l ? "يصير الدين مسدد كامل." : `يبقى عليه ${fmt(l - a)}.`; };
comma($("py-a")); $("py-a").addEventListener("input", pyNote); $("py-all").onclick = () => { $("py-a").value = nf(left(pFor)); pyNote(); };
// كل حساب للدفعات يصير على النسخة المحفوظة بقاعدة البيانات، حتى إذا انفتحت اللوحة من جهازين
const payTx = (id, f) => runTransaction(db, async tx => { const r = doc(db, "debts", id), s = await tx.get(r); if (!s.exists()) throw { msg: "هذا الدين انحذف" }; const d = s.data(), pays = f([...(d.pays || [])], d), paid = sumPay(pays); if (paid > d.amount) throw { msg: `الباقي ${nf(d.amount - (d.paid || 0))} بس` }; tx.update(r, { pays, paid, done: paid === d.amount, updated: serverTimestamp() }); return paid === d.amount; });
$("py-go").onclick = async () => {
  const a = num($("py-a").value), day = $("py-d").value || wToday(); if (!a) { toast("اكتب المبلغ اللي دفعه"); return; } if (a > left(pFor)) { toast(`المبلغ أكبر من الباقي، الباقي ${nf(left(pFor))}`); return; } if (small(a) && a !== left(pFor)) { toast("اكتب المبلغ كامل، مثلاً 10,000 مو 10"); return; } $("py-go").disabled = true;
  try { const done = await payTx(pFor.id, p => [...p, { a, day, t: Date.now() }]); pyM.off(); toast(done ? `${pFor.name} سدد دينه كامل ✓` : `انسجلت دفعة ${fmt(a)} ✓`); } catch (e) { toast("ما انسجلت: " + err(e)); }
  $("py-go").disabled = false;
};
$("d-list").onclick = async e => {
  const g = k => e.target.closest(`[data-${k}]`), f = id => debts.find(d => d.id === id), y = g("dy"), ed = g("de"), dl = g("dd"), px = g("dx");
  if (y) { pFor = f(y.dataset.dy); $("py-p").textContent = `${pFor.name}، الباقي عليه ${fmt(left(pFor))}`; $("py-a").value = ""; $("py-all").textContent = `دفع الباقي كله: ${fmt(left(pFor))}`; $("py-d").value = $("py-d").max = wToday(); pyNote(); pyM.on(); $("py-a").focus(); }
  if (ed) openDebt(f(ed.dataset.de));
  if (px) { const d = f(px.dataset.dx), i = +px.dataset.i, p = d.pays[i]; if (!(await ask(`تمسح دفعة ${fmt(p.a)}؟`, "امسحها", "المبلغ يرجع على باقي الدين."))) return; try { await payTx(d.id, l => l.filter(x => !(x.t === p.t && x.a === p.a))); toast("انمسحت الدفعة"); } catch (er) { toast("ما انمسحت: " + err(er)); } }
  if (dl) { const d = f(dl.dataset.dd); if (!(await ask(`تريد تحذف دين ${d.name}؟`, "حذف", (d.done ? "" : `باقي عليه ${fmt(left(d))}. `) + (d.sale ? "البيعة تبقى بالمبيعات. " : "") + "بعد الحذف ما يرجع."))) return; try { await deleteDoc(doc(db, "debts", d.id)); toast("انحذف الدين"); } catch (er) { toast("ما انحذف: " + err(er)); } }
};

/* ---------- التحميل، للمالك بس ---------- */
bus.addEventListener("signed", () => {
  subs.forEach(f => f()); subs = []; sales = debts = null; costs = new Map(); if (!isOwner) return; from0 = [wToday().slice(0, 8) + "01", dayAdd(wToday(), -6)].sort()[0];
  const bad = id => e => { $(id).innerHTML = oops(e); };
  subs = [onSnapshot(query(collection(db, "sales"), where("day", ">=", from0)), s => { sales = sortS(s); drawSales(); if (!pick) drawPick(); }, bad("s-list")), onSnapshot(collection(db, "debts"), s => { debts = s.docs.map(d => ({ id: d.id, ...d.data() })); drawDebts(); }, bad("d-list")), onSnapshot(collection(db, "costs"), s => { costs = new Map(s.docs.map(d => [d.id, d.data()])); drawProducts(); }, () => {})];
  resetForm(); $("hm-sale").hidden = false;
});
["data", "trash"].forEach(k => bus.addEventListener(k, () => { if (isOwner && !pick && $("p-sales").classList.contains("on")) drawPick(); }));
bus.addEventListener("go", e => { if (e.detail.t === "sales") { drawPick(); drawForm(); drawSales(); } });
$("hm-sale").onclick = () => go("sales");
// للنسخة الاحتياطية
export async function moneyBackup() { if (!isOwner) return {}; const all = async n => (await getDocs(collection(db, n))).docs.map(d => ({ id: d.id, ...d.data() })); const [s, d, c] = await Promise.all(["sales", "debts", "costs"].map(all)); return { sales: s, debts: d, costs: c }; }
