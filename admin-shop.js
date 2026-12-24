/* =====================================================
   اللوحة، أدوات المنتجات: سعر الدولار، استيراد CSV، التعديل بالجملة،
   المحذوفات، ملصقات الأسعار، وصورة النشر.
   ===================================================== */
import { $, A, C, bus, db, ic, esc, fmt, cnt, empty, toast, ask, can, when, dec, num, CATN, trash, load, loadUsed, setFx, go, isOwner, items, offers, fx } from "/admin.js";
import { doc, collection, updateDoc, deleteDoc, writeBatch, serverTimestamp, deleteField, logIt, diff } from "/admin-log.js";
import { down } from "/bill.js"; import { qrSVG } from "/qr.js"; import { openPrint } from "/print.js"; import { drawPoster, posterFile } from "/poster.js";

const nf = n => Number(n).toLocaleString("en-US"), step = () => fx?.step || C.fxStep, near = n => Math.max(step(), Math.round(n / step()) * step()), usdPrice = u => A.fxPrice(u, { rate: fx.rate, step: step() });
// نافذة بنفس شكل نوافذ اللوحة
export function modal(id, title, body, foot, wide) {
  document.querySelector(".modal").insertAdjacentHTML("beforebegin", `<div class="modal" id="${id}" role="dialog" aria-modal="true" aria-labelledby="${id}-t"><div class="sheet${wide ? " wide" : ""}"><div class="sh-h"><h3 id="${id}-t">${title}</h3><button type="button" class="ib sh-x" aria-label="إغلاق">${ic("x")}</button></div><div class="sh-b">${body}</div><div class="foot">${foot}<button class="btn btn-g" data-off="${esc(id)}">إغلاق</button></div></div></div>`);
  return { on() { $(id).classList.add("on"); $(id).querySelector(".sh-b").scrollTop = 0; }, off() { $(id).classList.remove("on"); } };
}
document.addEventListener("click", e => { const b = e.target.closest("[data-off]"); if (b) $(b.dataset.off).classList.remove("on"); });
// العمليات الكبيرة تنقسم دفعات، لأن الدفعة الوحدة حدها 500
export async function runBatches(ops, n = 400) { for (let i = 0; i < ops.length; i += n) { const b = writeBatch(db, true); ops.slice(i, i + n).forEach(f => f(b)); await b.commit(); } }
export const logMany = async (title, act, rows) => { for (let i = 0; i < rows.length; i += 40) await logIt("منتج", title, act, rows.slice(i, i + 40)); };

/* ---------- سعر الدولار اليوم ---------- */
export const fxDays = () => fx?.at ? (Date.now() - fx.at) / 864e5 : 0;
function drawFx() {
  const box = $("pd-fx"); if (!can("fx")) { box.innerHTML = ""; return; } const n = items.filter(p => p.cur === "USD").length, old = fx && fxDays() > C.fxOld;
  box.innerHTML = `<div class="pl"><div class="f"><label for="fx-r">سعر الدولار اليوم</label><input id="fx-r" inputmode="numeric" dir="ltr" value="${fx ? nf(fx.rate) : ""}" placeholder="1,450"></div><div class="f s"><label for="fx-s">التقريب</label><input id="fx-s" inputmode="numeric" dir="ltr" value="${nf(step())}"></div><button class="btn btn-p" id="fx-save">حفظ السعر</button>
    <p>${fx ? `آخر تحديث ${when(Math.floor(fx.at / 1000))}. ${n ? cnt(n, "منتج واحد مسعّر", "منتجين مسعّرين", "منتجات مسعّرة", "منتج مسعّر") + " بالدولار." : "بعد ماكو منتج مسعّر بالدولار."}` : "حطه حتى تگدر تسعّر المنتجات بالدولار. الزبون يشوف السعر بالدينار بس."}</p>${old ? `<span class="warnb">صارله ${Math.floor(fxDays())} أيام ما تحدث. إذا بعده نفس السعر، اضغط حفظ حتى يتأكد.</span>` : ""}</div>`;
  $("fx-save").onclick = saveFx;
}
async function saveFx() {
  let r = num($("fx-r").value), s = num($("fx-s").value) || C.fxStep; if (r > 20000) r = Math.round(r / 100); // مكتوب لكل 100 دولار مثل 145,000
  if (!r || r < 100) { toast("اكتب سعر الدولار بالدينار، مثلاً 1450"); return; } if (!can("products")) { toast("تحتاج صلاحية المنتجات حتى تتحدث الأسعار"); return; }
  const f = { rate: r, step: s }, ch = items.concat(trash.products).filter(p => p.cur === "USD" && p.usd).map(p => [p, A.fxPrice(p.usd, f)]).filter(([p, n]) => n !== p.price);
  if (!(await ask(`سعر الدولار يصير ${nf(r)} دينار؟`, "حفظ", ch.length ? `يتغير سعر ${cnt(ch.length, "منتج واحد", "منتجين", "منتجات", "منتج")} مسعّر بالدولار. مثلاً «${ch[0][0].name}» من ${fmt(ch[0][0].price)} إلى ${fmt(ch[0][1])}.` : "ماكو سعر منتج يتغير."))) return;
  const v = { ...f, at: Date.now() }, was = fx; $("fx-save").disabled = true;
  try { await runBatches([b => b.set(doc(db, "settings", "fx"), { ...v, updated: serverTimestamp() }), ...ch.map(([p, n]) => b => b.update(doc(db, "products", p.id), { price: n }))]);
    logIt("إعدادات", "سعر الدولار", "تعديل", diff(was, f).concat(ch.slice(0, 38).map(([p, n]) => ({ f: p.name, a: nf(p.price || 0), b: nf(n) })))); setFx(v); toast("انحفظ سعر الدولار ✓"); load(); }
  catch (e) { toast("ما انحفظ: " + (e.code || e.message)); $("fx-save").disabled = false; }
}
function drawTools() {
  if (!can("products")) return; const n = trash.products.length + trash.usedDevices.length;
  $("pd-more").innerHTML = `<button class="btn btn-g btn-s" id="t-csv">${ic("up")}${isOwner ? "استيراد منتجات" : "استيراد من ملف"}</button><button class="btn btn-g btn-s" id="t-bulk">${ic("edit")}تعديل بالجملة</button><button class="btn btn-g btn-s" id="t-lab">${ic("print")}ملصقات أسعار</button><button class="btn btn-g btn-s" id="t-tr">${ic("trash")}المحذوفات${n ? ` (${n})` : ""}</button>`;
  $("t-csv").onclick = () => isOwner ? go("import") : openCsv(); $("t-bulk").onclick = openBulk; $("t-lab").onclick = openLab; $("t-tr").onclick = openTrash;
}
bus.addEventListener("fx", drawFx); ["trash", "signed"].forEach(k => bus.addEventListener(k, () => { drawFx(); drawTools(); if ($("trmodal").classList.contains("on")) drawTrash(); purge(); }));

/* ---------- CSV: تصدير واستيراد بنفس الأعمدة ---------- */
const SP = A.SPECS.map(([k, t]) => [k, t]);
const COLS = [["id", "المعرف"], ["name", "الاسم"], ["cat", "القسم"], ["price", "السعر بالدينار"], ["usd", "السعر بالدولار"], ["brand", "الماركة"], ["tag", "الشارة"], ["desc", "الوصف"], ["stock", "الكمية"], ["avail", "التوفر"], ["hidden", "مخفي"], ["models", "الموديلات المتوافقة"], ...SP, ["video", "رابط الفيديو"]];
const cell = v => { let s = String(v ?? ""); if (/^[=+@\t-]/.test(s) && !/^-?\d/.test(s)) s = "'" + s; return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
export const toCSV = rows => new Blob(["\ufeff" + rows.map(r => r.map(cell).join(",")).join("\r\n")], { type: "text/csv;charset=utf-8" });
export const productRows = list => [COLS.map(c => c[1]), ...list.map(p => COLS.map(([k]) => k === "cat" ? CATN[p.cat] || p.cat : k === "price" ? (p.cur === "USD" ? "" : p.price ?? "") : k === "avail" ? (p.out ? "نافذ" : "متوفر") : k === "hidden" ? (p.hidden ? "نعم" : "لا") : k === "models" ? (p.models || []).join(" | ") : SP.some(s => s[0] === k) ? p.specs?.[k] : p[k]))];
export function parseCSV(t) {
  t = t.replace(/^\ufeff/, "").replace(/^sep=(.)\r?\n/i, ""); const l1 = t.split(/\r?\n/, 1)[0], sep = [",", ";", "\t"].sort((a, b) => l1.split(b).length - l1.split(a).length)[0], out = []; let row = [], c = "", q = false;
  for (let i = 0; i < t.length; i++) { const ch = t[i]; if (q) { if (ch === '"') { if (t[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += ch; } else if (ch === '"' && !c) q = true; else if (ch === sep) { row.push(c); c = ""; } else if (ch === "\n" || ch === "\r") { if (ch === "\r" && t[i + 1] === "\n") i++; row.push(c); out.push(row); row = []; c = ""; } else c += ch; }
  row.push(c); out.push(row); return out.map(r => r.map(x => x.trim())).filter(r => r.some(Boolean));
}
export const readText = async f => { const b = new Uint8Array(await f.arrayBuffer()); if (b[0] === 0xff && b[1] === 0xfe) return new TextDecoder("utf-16le").decode(b); if (b[0] === 0x50 && b[1] === 0x4b) throw new Error("هذا ملف Excel. احفظه من Excel بنوع «CSV UTF-8» وارفعه مرة ثانية"); try { return new TextDecoder("utf-8", { fatal: true }).decode(b); } catch { return new TextDecoder("windows-1256").decode(b); } };
const CATK = Object.fromEntries(Object.entries({ ...CATN }).flatMap(([k, t]) => [[A.norm(k), k], [A.norm(t), k]]).concat([["سماعات وايربودز", "audio"], ["لواسق شاشه", "screen"], ["اكسسوارات اخري", "other"], ["لواسق", "screen"], ["لزگات شاشه", "screen"], ["لزكات", "screen"], ["كيبل", "cables"], ["كابل", "cables"], ["كفر", "cases"], ["شاحن", "chargers"], ["سماعه", "audio"], ["هاتف", "phones"], ["لاصق", "screen"]].map(([a, b]) => [A.norm(a), b])));
const yes = v => /^(نعم|اي|1|true|yes|y)$/i.test(A.norm(v));
const csvM = modal("csmodal", "استيراد منتجات من ملف", `<p class="note">الملف لازم يكون CSV. إذا عندك Excel، احفظه بنوع «CSV UTF-8». الصور تضيفها بعدين من «تعديل».</p><div class="tags"><button class="btn btn-p" id="cs-pick">${ic("up")}اختار الملف</button><button class="btn btn-g" id="cs-tpl">${ic("down")}نموذج فارغ</button></div><input type="file" id="cs-f" accept=".csv,.txt,text/csv" hidden><div id="cs-o"></div>`, `<button class="btn btn-p" id="cs-go" disabled>استورد</button>`, true);
let csv = [];
function openCsv() { csv = []; $("cs-o").innerHTML = ""; $("cs-go").disabled = true; $("cs-go").textContent = "استورد"; csvM.on(); }
$("cs-pick").onclick = () => $("cs-f").click();
$("cs-tpl").onclick = () => down(toCSV([COLS.slice(1).map(c => c[1])]), "نموذج المنتجات.csv");
$("cs-f").onchange = async () => { const f = $("cs-f").files[0]; $("cs-f").value = ""; if (!f) return; try { readRows(parseCSV(await readText(f))); } catch (e) { $("cs-o").innerHTML = `<p class="warnb">${esc(e.message)}</p>`; } };
// أسماء ثانية للأعمدة، وترتيبها إذا الجدول انلصق بدون سطر العناوين
const ALT = { name: ["اسم المنتج", "المنتج"], cat: ["الصنف"], price: ["السعر", "سعر البيع"], models: ["الموديلات", "الموديل"], stock: ["العدد"], cost: ["الشراء", "سعر الشراء بالدينار"], img: ["الصورة", "صورة", "رابط الصوره"] }, PASTE = ["name", "cat", "price", "cost", "models", "stock", "img"];
const mset = l => (l || []).map(A.modelKey).sort().join("|");
// own: صفحة الاستيراد مال المالك (سعر الشراء، رابط الصورة، وتعليم الخانات الناقصة)
export function readTable(rows, own) {
  const head = (rows[0] || []).map(A.norm), at = {}; [...COLS, ["cost", "سعر الشراء"], ["img", "رابط الصورة"]].forEach(([k, t]) => { const n = [t, ...(ALT[k] || [])].map(A.norm), i = head.findIndex(h => n.includes(h) || h === k); if (i >= 0) at[k] = i; }); let first = 2, body = rows.slice(1);
  if (at.name === undefined) { const r = rows[0] || []; if (!own || r.length < 2 || !(CATK[A.norm(r[1])] || num(r[2]))) throw new Error("ما لگينا عمود «الاسم» بأول سطر. نزّل النموذج الفارغ واكتب بيه."); Object.keys(at).forEach(k => delete at[k]); PASTE.forEach((k, i) => at[k] = i); body = rows; first = 1; }
  const byId = new Map(items.map(p => [p.id, p])), seen = new Set();
  return body.slice(0, 2000).map((r, i) => {
    const g = k => at[k] === undefined ? "" : (r[at[k]] || "").replace(/^'(?=[=+@-])/, ""), er = [], bad = new Set(), miss = [], d = {}, name = g("name"), E = (k, t) => { er.push(t); bad.add(k); }, md = g("models").split(/[|،,؛;\n]+/).map(s => s.trim().slice(0, 40)).filter(Boolean).slice(0, 60);
    const same = items.filter(p => A.norm(p.name) === A.norm(name)), fit = same.filter(p => !md.length || !(p.models || []).length || mset(p.models) === mset(md)), cur = byId.get(g("id")) || (name && fit[fit.length - 1]) || null; if (own && name && !md.length && !byId.get(g("id")) && same.length > 1) E("name", "أكو أكثر من منتج بهذا الاسم، اكتب موديله");
    if (!name) E("name", "الاسم فارغ"); else if (name.length > 200) E("name", "الاسم طويل"); d.name = name; const key = A.norm(name) + "|" + mset(md); if (name && seen.has(key)) E("name", "مكرر بالملف"); seen.add(key);
    const c = g("cat"); if (c) { if (CATK[A.norm(c)]) d.cat = CATK[A.norm(c)]; else E("cat", `القسم «${c}» ما معروف`); } else if (!cur) { d.cat = "other"; if (own) { miss.push("القسم"); bad.add("cat"); } }
    const pi = g("price"), pu = g("usd"); if (pu) { const v = dec(pu); if (!v || /[^\d.,$\s\u0660-\u0669]/.test(pu)) E("price", "السعر بالدولار مو رقم"); else if (!fx) E("price", "حط سعر الدولار أول"); else Object.assign(d, { cur: "USD", usd: v, price: usdPrice(v) }); }
    else if (pi) { const v = money(pi); if (v == null) E("price", "السعر مو رقم"); else Object.assign(d, { cur: "IQD", usd: null, price: v || null }); } else if (!cur) { Object.assign(d, { cur: "IQD", usd: null, price: null }); if (own) { miss.push("السعر"); bad.add("price"); } }
    if (g("stock")) { const v = num(g("stock")); if (v == null || /[a-z\u0621-\u064a]/i.test(g("stock"))) E("stock", "الكمية مو رقم"); else d.stock = v; } const av = A.norm(g("avail")); if (av) { if (/نافذ|غير|خلص|out/.test(av)) d.out = true; else if (/متوفر|موجود|in/.test(av)) d.out = false; else E("name", "التوفر لازم «متوفر» أو «نافذ»"); }
    if (g("hidden")) d.hidden = yes(g("hidden")); ["brand", "tag", "desc"].forEach(k => { if (g(k)) d[k] = g(k).slice(0, { brand: 30, tag: 20, desc: 2000 }[k]); }); if (md.length) d.models = md; else if (own && !cur && ["cases", "screen"].includes(d.cat)) { miss.push("الموديل"); bad.add("models"); }
    const sp = Object.fromEntries(SP.map(([k]) => [k, g(k).slice(0, 60)]).filter(x => x[1])); if (Object.keys(sp).length) d.specs = { ...(cur?.specs || {}), ...sp }; if (g("video")) { if (A.video(g("video"))) d.video = g("video").slice(0, 200); else E("name", "رابط الفيديو مو يوتيوب ولا إنستغرام"); }
    let cost = null, img = ""; if (own) { if (g("cost")) { cost = money(g("cost")); if (!cost) { cost = null; E("cost", "سعر الشراء مو رقم"); } } if (g("img")) { img = A.https(g("img").replace(/^http:/i, "https:")); if (!img) E("img", "رابط الصورة مو صحيح"); else if (cur && A.cover(cur)) img = ""; } }
    const ch = cur ? diff(cur, d) : null; return { i: i + first, d, er, bad, miss, cost, img, cur, ch, on: !er.length && !miss.length && !(cur && !ch.length && !cost && !img) };
  });
}
const money = t => { const s = String(t).replace(/\.0+$/, "").replace(/د\.?ع|دينار|IQD/gi, ""), v = num(s); return v == null || /[^\d.,\s\u0660-\u0669]/.test(s) ? null : v; };
function readRows(rows) { csv = readTable(rows); drawCsv(); }
function drawCsv() {
  const bad = csv.filter(x => x.er.length).length, on = csv.filter(x => x.on), nw = on.filter(x => !x.cur).length, up = on.length - nw;
  $("cs-o").innerHTML = csv.length ? `<div class="sums"><span class="g">${nw} جديد</span><span>${up} تحديث</span>${bad ? `<span class="b">${bad} بيه خطأ وما يندخل</span>` : ""}</div><div class="scroll"><table class="tb"><thead><tr><th></th><th>السطر</th><th>المنتج</th><th>السعر</th><th>شنو يصير</th></tr></thead><tbody>${csv.map((x, k) => `<tr class="${x.er.length ? "er" : ""}"><td>${x.er.length ? "" : `<input type="checkbox" data-c="${k}" ${x.on ? "checked" : ""} aria-label="استورد السطر ${x.i}">`}</td><td>${x.i}</td><td>${esc(x.d.name || "بدون اسم")}</td><td>${x.d.price ? fmt(x.d.price) : x.cur?.price ? fmt(x.cur.price) : "اسأل عن السعر"}</td><td class="${x.er.length ? "er" : ""}">${x.er.length ? x.er.map(esc).join("، ") : !x.cur ? "ينضاف جديد" : x.ch.length ? x.ch.map(c => `${esc(c.f)}: <s>${esc(c.a)}</s> ← ${esc(c.b)}`).join("<br>") : "نفس الموجود"}</td></tr>`).join("")}</tbody></table></div><p class="ghint">ماكو شي انحفظ بعد. راجع الجدول وبعدها اضغط الزر.</p>` : `<p class="warnb">الملف ما بيه منتجات.</p>`;
  $("cs-go").disabled = !on.length; $("cs-go").textContent = on.length ? `استورد ${cnt(on.length, "منتج واحد", "منتجين", "منتجات", "منتج")}` : "استورد";
}
$("cs-o").onchange = e => { const k = e.target.dataset.c; if (k !== undefined) { csv[k].on = e.target.checked; const s = $("cs-o").querySelector(".scroll").scrollTop; drawCsv(); $("cs-o").querySelector(".scroll").scrollTop = s; } };
$("cs-go").onclick = async () => {
  const on = csv.filter(x => x.on), t = Date.now(); $("cs-go").disabled = true; $("cs-go").textContent = "جاري الحفظ...";
  try {
    await runBatches(on.map((x, i) => b => x.cur ? b.update(doc(db, "products", x.cur.id), { ...x.d, updated: serverTimestamp() }) : b.set(doc(collection(db, "products")), { desc: "", tag: "", brand: "", hidden: false, imgs: [], thumb: null, imgCount: 0, img: null, stock: null, out: false, models: [], specs: {}, video: "", ...x.d, created: new Date(t - i * 1000), updated: serverTimestamp() })));
    const nw = on.filter(x => !x.cur), up = on.filter(x => x.cur); if (nw.length) logMany(`استيراد ${nw.length} منتج`, "إضافة", nw.map(x => ({ f: x.d.name, a: "", b: x.d.price ? nf(x.d.price) : "بدون سعر" }))); if (up.length) logMany(`استيراد، تحديث ${up.length} منتج`, "تعديل", up.map(x => ({ f: x.d.name, a: x.ch.map(c => `${c.f}: ${c.a}`).join("، ").slice(0, 160), b: x.ch.map(c => c.b).join("، ").slice(0, 160) })));
    csvM.off(); toast(`انحفظ ${on.length} منتج ✓`); load();
  } catch (e) { toast("ما انحفظ: " + (e.code || e.message)); drawCsv(); }
};

/* ---------- تعديل بالجملة ---------- */
const opts = (o, all) => `<option value="">${all}</option>` + o.map(([v, t]) => `<option value="${esc(v)}">${esc(t)}</option>`).join("");
const bulkM = modal("bkmodal", "تعديل بالجملة", `<div class="row"><div><label for="bk-cat">القسم</label><select id="bk-cat"></select></div><div><label for="bk-br">الماركة</label><select id="bk-br"></select></div></div>
  <div class="row"><div><label for="bk-op">شنو تريد تغير؟</label><select id="bk-op"><option value="up">زيادة السعر</option><option value="dn">تقليل السعر</option><option value="out">خليها نافذة</option><option value="in">خليها متوفرة</option></select></div><div id="bk-vb"><label for="bk-v">المقدار</label><div class="inadd"><input id="bk-v" inputmode="decimal" dir="ltr" placeholder="10"><select id="bk-u" aria-label="الوحدة" style="width:auto"><option value="pc">%</option><option value="iq">دينار</option></select></div></div></div><div id="bk-o"></div>`, `<button class="btn btn-p" id="bk-go" disabled>طبّق</button>`, true);
let bk = [], bkOff = new Set();
function openBulk() { bkOff.clear(); $("bk-cat").innerHTML = opts(Object.entries(CATN).filter(([k]) => items.some(p => p.cat === k)), "كل الأقسام"); $("bk-br").innerHTML = opts([...new Set(items.map(p => p.brand).filter(Boolean))].sort().map(b => [b, b]), "كل الماركات"); $("bk-v").value = ""; drawBulk(); bulkM.on(); }
function drawBulk() {
  const op = $("bk-op").value, price = op === "up" || op === "dn", v = dec($("bk-v").value) || 0, pc = $("bk-u").value === "pc", sg = op === "up" ? 1 : -1; $("bk-vb").style.visibility = price ? "" : "hidden";
  bk = items.filter(p => (!$("bk-cat").value || p.cat === $("bk-cat").value) && (!$("bk-br").value || p.brand === $("bk-br").value)).map(p => {
    if (!price) { const out = op === "out"; return { p, a: A.isOut(p) ? "نافذ" : "متوفر", b: out ? "نافذ" : "متوفر", d: A.isOut(p) === out ? null : { out, ...(!out && p.stock === 0 ? { stock: null } : {}) } }; }
    if (!p.price) return { p, a: "بدون سعر", b: "بدون سعر", d: null }; let d;
    if (p.cur === "USD" && p.usd && fx) { const u = Math.max(.01, Math.round((pc ? p.usd * (1 + sg * v / 100) : p.usd + sg * v / fx.rate) * 100) / 100); d = { usd: u, price: usdPrice(u) }; } else d = { price: near(pc ? p.price * (1 + sg * v / 100) : p.price + sg * v) };
    return { p, a: fmt(p.price), b: fmt(d.price), d: v && d.price !== p.price ? d : null };
  }); const act = bk.filter(x => x.d && !bkOff.has(x.p.id));
  $("bk-o").innerHTML = bk.length ? `<div class="sums"><span class="g">${cnt(act.length, "منتج واحد يتغير", "منتجين يتغيرون", "منتجات تتغير", "منتج يتغير")}</span>${price ? `<span>الأسعار تتقرب لأقرب ${nf(step())}</span>` : ""}</div><div class="scroll"><table class="tb"><thead><tr><th><input type="checkbox" id="bk-all" ${bk.every(x => !bkOff.has(x.p.id)) ? "checked" : ""} aria-label="اختار الكل"></th><th>المنتج</th><th>قبل</th><th>بعد</th></tr></thead><tbody>${bk.map(x => `<tr><td><input type="checkbox" data-b="${esc(x.p.id)}" ${bkOff.has(x.p.id) ? "" : "checked"} aria-label="${esc(x.p.name)}"></td><td>${esc(x.p.name)}</td><td>${x.a}</td><td><b>${bkOff.has(x.p.id) || !x.d ? "ما يتغير" : x.b}</b></td></tr>`).join("")}</tbody></table></div>` : `<p class="warnb">ماكو منتجات بهذا الاختيار.</p>`;
  $("bk-go").disabled = !act.length; $("bk-go").textContent = act.length ? `طبّق على ${cnt(act.length, "منتج واحد", "منتجين", "منتجات", "منتج")}` : "طبّق";
}
["bk-cat", "bk-br", "bk-op", "bk-u"].forEach(i => $(i).onchange = drawBulk); $("bk-v").oninput = drawBulk;
$("bk-o").onchange = e => { const s = $("bk-o").querySelector(".scroll").scrollTop; if (e.target.id === "bk-all") bk.forEach(x => e.target.checked ? bkOff.delete(x.p.id) : bkOff.add(x.p.id)); else if (e.target.dataset.b) e.target.checked ? bkOff.delete(e.target.dataset.b) : bkOff.add(e.target.dataset.b); drawBulk(); $("bk-o").querySelector(".scroll").scrollTop = s; };
$("bk-go").onclick = async () => {
  const act = bk.filter(x => x.d && !bkOff.has(x.p.id)), op = $("bk-op"), t = op.selectedOptions[0].text; if (!(await ask(`${t} على ${cnt(act.length, "منتج واحد", "منتجين", "منتجات", "منتج")}؟`, "طبّق", `مثلاً «${act[0].p.name}» من ${act[0].a} إلى ${act[0].b}.`))) return; $("bk-go").disabled = true;
  try { await runBatches(act.map(x => b => b.update(doc(db, "products", x.p.id), { ...x.d, updated: serverTimestamp() }))); logMany(`${t}، ${act.length} منتج`, "تعديل بالجملة", act.map(x => ({ f: x.p.name, a: x.a, b: x.b }))); bulkM.off(); toast("انطبق التعديل ✓"); load(); } catch (e) { toast("ما انحفظ: " + (e.code || e.message)); drawBulk(); }
};

/* ---------- المحذوفات ---------- */
const trM = modal("trmodal", "المحذوفات", `<p class="note">المنتج يبقى هنا ${C.trashDays} يوم بكل صوره وبياناته، وبعدها ينمسح وحده.</p><div class="pl" id="tr-l"></div>`, "");
const delAt = p => p.del?.seconds ? p.del.seconds * 1000 : Date.now(), left = p => Math.max(0, Math.ceil(C.trashDays - (Date.now() - delAt(p)) / 864e5));
const allTrash = () => [...trash.products.map(p => ({ p, c: "products", n: p.name, i: p.thumb || p.img })), ...trash.usedDevices.map(p => ({ p, c: "usedDevices", n: p.model + " (مستعمل)", i: p.cover }))].sort((a, b) => delAt(b.p) - delAt(a.p));
function openTrash() { drawTrash(); trM.on(); }
function drawTrash() { const l = allTrash(); $("tr-l").innerHTML = l.length ? l.map(x => `<div class="pr-row"><div class="t"><b>${esc(x.n)}</b><small>انحذف ${when(Math.floor(delAt(x.p) / 1000))}، ينمسح بعد ${cnt(left(x.p), "يوم واحد", "يومين", "أيام", "يوم")}</small></div><div class="r"><button class="btn btn-g btn-s" data-tb="${x.c}/${x.p.id}">${ic("back")}رجّعه</button><button class="ib del" data-td="${x.c}/${x.p.id}" aria-label="امسحه نهائياً" title="امسحه نهائياً">${ic("trash")}</button></div></div>`).join("") : empty("trash", "ماكو محذوفات"); }
$("tr-l").onclick = async e => {
  const b = e.target.closest("[data-tb]"), d = e.target.closest("[data-td]"), k = b?.dataset.tb || d?.dataset.td; if (!k) return; const x = allTrash().find(y => y.c + "/" + y.p.id === k), re = () => x.c === "products" ? load() : loadUsed();
  try { if (b) { await updateDoc(doc(db, x.c, x.p.id), { del: deleteField(), ...(x.p.cur === "USD" && x.p.usd && fx ? { price: usdPrice(x.p.usd) } : {}) }); toast(`رجع «${esc(x.n)}» للموقع ✓`); await re(); drawTrash(); return; }
    if (!(await ask(`تمسح «${esc(x.n)}» نهائياً؟`, "امسح", "تنمسح صوره وبياناته وما يرجع."))) return; await deleteDoc(doc(db, x.c, x.p.id)); toast("انمسح نهائياً"); await re(); drawTrash(); } catch (er) { toast("ما صار: " + (er.code || er.message)); }
};
// اللي عبرت مدته ينمسح أول ما تنفتح اللوحة
let purging = false; async function purge() { if (purging) return; const l = allTrash().filter(x => x.p.del?.seconds && left(x.p) <= 0 && can(x.c === "products" ? "products" : "used")); if (!l.length) return; purging = true; for (const x of l) try { await deleteDoc(doc(db, x.c, x.p.id)); trash[x.c] = trash[x.c].filter(p => p.id !== x.p.id); } catch {} purging = false; drawTools(); }

/* ---------- ملصقات أسعار للرفوف ---------- */
const labM = modal("lbmodal", "ملصقات أسعار للرفوف", `<div class="row"><div><label for="lb-c">بعرض الورقة</label><input id="lb-c" type="number" min="1" max="6" value="3"></div><div><label for="lb-r">بطول الورقة</label><input id="lb-r" type="number" min="2" max="14" value="8"></div></div><div class="srch" style="margin-top:14px">${ic("search")}<input id="lb-q" type="search" placeholder="ابحث باسم المنتج" aria-label="ابحث باسم المنتج"></div><div id="lb-o"></div>`, `<button class="btn btn-p" id="lb-go" disabled>اطبع الملصقات</button>`, true);
let lab = new Map();
function openLab() { lab = new Map(); $("lb-q").value = ""; drawLab(); labM.on(); }
function drawLab() {
  const q = A.norm($("lb-q").value), l = items.filter(p => !p.hidden && (!q || A.norm([p.name, p.brand, CATN[p.cat]].join(" ")).includes(q))), n = [...lab.values()].reduce((a, b) => a + b, 0), per = Math.max(1, ($("lb-c").value || 3) * ($("lb-r").value || 8));
  $("lb-o").innerHTML = l.length ? `<div class="sums"><span class="g">${n ? `${n} ملصق، ${cnt(Math.ceil(n / per), "ورقة وحدة", "ورقتين", "ورقات", "ورقة")}` : "اختار المنتجات"}</span></div><div class="scroll"><table class="tb"><thead><tr><th><input type="checkbox" id="lb-all" ${l.every(p => lab.has(p.id)) ? "checked" : ""} aria-label="اختار الكل"></th><th>المنتج</th><th>السعر</th><th>كم نسخة</th></tr></thead><tbody>${l.map(p => `<tr><td><input type="checkbox" data-l="${esc(p.id)}" ${lab.has(p.id) ? "checked" : ""} aria-label="${esc(p.name)}"></td><td>${esc(p.name)}</td><td>${p.price ? fmt(p.price) : "بدون سعر"}</td><td><input type="number" min="1" max="99" data-n="${esc(p.id)}" value="${lab.get(p.id) || 1}" style="width:74px;min-height:36px;padding:4px 8px" aria-label="عدد النسخ"></td></tr>`).join("")}</tbody></table></div>` : `<p class="warnb">ماكو منتجات هنا.</p>`; $("lb-go").disabled = !n;
}
$("lb-q").oninput = $("lb-c").oninput = $("lb-r").oninput = drawLab;
$("lb-o").onchange = e => { const s = $("lb-o").querySelector(".scroll").scrollTop, d = e.target.dataset, cnt1 = id => Math.min(99, Math.max(1, +$("lb-o").querySelector(`[data-n="${esc(id)}"]`).value || 1)); if (e.target.id === "lb-all") $("lb-o").querySelectorAll("[data-l]").forEach(x => e.target.checked ? lab.set(x.dataset.l, cnt1(x.dataset.l)) : lab.delete(x.dataset.l)); else if (d.l) e.target.checked ? lab.set(d.l, cnt1(d.l)) : lab.delete(d.l); else if (d.n) lab.set(d.n, cnt1(d.n)); drawLab(); $("lb-o").querySelector(".scroll").scrollTop = s; };
$("lb-go").onclick = async () => {
  const w = openPrint("ملصقات الأسعار"); if (!w) { toast("المتصفح منع نافذة الطباعة، اسمح بالنوافذ لهذا الموقع"); return; }
  const c = Math.min(6, Math.max(1, +$("lb-c").value || 3)), r = Math.min(14, Math.max(2, +$("lb-r").value || 8)), M = 7, G = 2, cw = (210 - M * 2 - G * (c - 1)) / c, ch = (297 - M * 2 - G * (r - 1)) / r, qs = Math.min(ch - 4, cw * .42), tw = cw - qs - 6, all = [...lab].flatMap(([id, n]) => { const p = items.find(x => x.id === id); return p ? Array(n).fill(p) : []; });
  try {
    const qr = {}; for (const p of new Set(all)) qr[p.id] = await qrSVG(`${C.site}/?p=${encodeURIComponent(p.id)}`); const pf = p => { const t = p.price ? nf(p.price) : "اسأل عن السعر"; return Math.min(ch * .3, tw / (p.price ? t.length * .56 + 1.15 : t.length * .5)); };
    const css = `@page{size:A4;margin:0}.sheet{width:210mm;height:297mm;padding:${M}mm;display:grid;grid-template-columns:repeat(${c},${cw}mm);grid-template-rows:repeat(${r},${ch}mm);gap:${G}mm;overflow:hidden;break-after:page}.sheet:last-child{break-after:auto}.lb{display:flex;align-items:center;gap:1.500mm;border:.2mm dashed #9aa7b5;border-radius:1.500mm;padding:1.500mm 2mm;overflow:hidden}.lb .t{flex:1;min-width:0;display:flex;flex-direction:column;justify-content:space-between;height:100%}.lb b{font-size:${Math.min(3.7, ch * .115)}mm;line-height:1.4;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.lb strong{display:block;line-height:1.2;white-space:nowrap}.lb strong small{font-size:.42em;font-weight:600}.lb i{display:flex;align-items:center;gap:1mm;font-style:normal;font-size:${Math.min(2.5, ch * .08)}mm;color:#33475f}.lb i img{width:${Math.min(5, ch * .16)}mm;height:${Math.min(5, ch * .16)}mm}.lb svg{flex:none;width:${qs}mm;height:${qs}mm}`;
    let html = ""; for (let i = 0; i < all.length; i += c * r) html += `<section class="sheet">${all.slice(i, i + c * r).map(p => `<div class="lb"><div class="t"><b>${esc(p.name)}</b><strong style="font-size:${pf(p)}mm">${p.price ? `${nf(p.price)} <small>د.ع</small>` : "اسأل عن السعر"}</strong><i><img src="${location.origin}/logo-256.webp" alt="">${esc(C.name)}</i></div>${qr[p.id]}</div>`).join("")}</section>`;
    w.set(css, html, "بإعدادات الطباعة: الورق A4، الهوامش «بدون»، والقياس 100%."); labM.off(); w.print();
  } catch (e) { w.fail(esc(e.message)); }
};

/* ---------- صورة جاهزة للنشر ---------- */
const poM = modal("pomodal", "صورة جاهزة للنشر", `<div class="row"><div><label for="po-n">الاسم بالصورة</label><input id="po-n" maxlength="120"></div><div><label for="po-o">السعر القديم <small>(إذا عليه عرض)</small></label><input id="po-o" inputmode="numeric" dir="ltr"></div></div><div class="pst" id="po-b" style="margin-top:16px"></div>`, "", true);
let po = null, poT;
document.addEventListener("click", e => { const b = e.target.closest("[data-poster]"); if (!b) return; const p = items.find(x => x.id === b.dataset.poster); if (!p) return; po = p; const n = A.norm(p.name), o = offers.find(x => x.active !== false && x.ends > Date.now() && x.oldPrice && x.currency === "IQD" && (A.norm(x.title).includes(n) || n.includes(A.norm(x.title)))); $("po-n").value = p.name; $("po-o").value = o ? nf(o.oldPrice) : ""; drawPo(); poM.on(); });
$("po-n").oninput = $("po-o").oninput = () => { clearTimeout(poT); poT = setTimeout(drawPo, 500); };
async function drawPo() {
  const me = po, d = { name: $("po-n").value.trim() || po.name, price: po.price, old: num($("po-o").value), image: po.art?.cut || po.imgs?.[0] || A.src(po.img) || po.thumb }; $("po-b").innerHTML = `<p class="note">جاري الرسم...</p>`; const cs = await Promise.all([drawPoster(d, false), drawPoster(d, true)]); if (me !== po) return; const fs = await Promise.all(cs.map((c, i) => posterFile(c, `${d.name} ${i ? "مربع" : "ستوري"}`)));
  $("po-b").innerHTML = ["ستوري (1080×1920)", "مربع (1080×1080)"].map((t, i) => `<div><b>${t}</b><div data-h="${i}"></div><button class="btn btn-p btn-s" data-pd="${i}">${ic("down")}نزّلها</button><button class="btn btn-g btn-s" data-ps="${i}" hidden>${ic("share")}شاركها</button></div>`).join(""); cs.forEach((c, i) => $("po-b").querySelector(`[data-h="${i}"]`).appendChild(c));
  fs.forEach((f, i) => { $("po-b").querySelector(`[data-pd="${i}"]`).onclick = () => down(f, f.name); const s = $("po-b").querySelector(`[data-ps="${i}"]`); try { if (navigator.canShare?.({ files: [f] })) { s.hidden = false; s.onclick = () => navigator.share({ files: [f] }).catch(() => {}); } } catch {} });
}
