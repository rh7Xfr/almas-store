/* =====================================================
   اللوحة: صفحة «استيراد منتجات»، للمالك بس.
   جدول من Excel (لصق) أو ملف CSV ← معاينة ← حفظ. سعر الشراء ينحفظ بـ costs مو بالمنتج.
   رابط الصورة ينزل عن طريق /api/get، ويتصغر وينحفظ ويا المنتج مثل أي صورة.
   ===================================================== */
import { $, A, db, auth, esc, fmt, cnt, toast, num, CATN, load, shrink, makeThumb, setPF, go, bus, isOwner } from "/admin.js";
import { doc, collection, serverTimestamp } from "/admin-log.js";
import { readTable, parseCSV, readText, runBatches, logMany, toCSV } from "/admin-shop.js"; import { down } from "/bill.js";

const HEAD = ["الاسم", "القسم", "السعر", "سعر الشراء", "الموديلات", "الكمية", "رابط الصورة"], nf = n => Number(n).toLocaleString("en-US");
let rows = [], pick = new Set(), busy = false, T;

function preview() {
  clearTimeout(T); rows = []; const t = $("im-t").value; let err = ""; if (t.trim()) try { rows = readTable(parseCSV(t), true); if (!rows.length) err = "الجدول ما بيه منتجات."; } catch (e) { err = e.message; }
  pick = new Set(rows.filter(x => x.on)); paint(err);
}
function paint(err) {
  const bad = rows.filter(x => x.er.length).length, mis = rows.filter(x => !x.er.length && x.miss.length).length, on = [...pick], nw = on.filter(x => !x.cur).length, td = (x, k, v, a = "") => `<td${x.bad.has(k) ? ' class="bc"' : ""}${a}>${v}</td>`;
  const say = x => x.er.length ? x.er.map(esc).join("، ") : x.miss.length ? `ناقص: ${x.miss.join("، ")}` : !x.cur ? "ينضاف جديد" : x.ch.length || x.cost || x.img ? "يتحدث: " + [...x.ch.map(c => `${esc(c.f)} <s>${esc(c.a)}</s> ← ${esc(c.b)}`), ...(x.cost ? ["سعر الشراء"] : []), ...(x.img ? ["الصورة"] : [])].join("، ") : "نفس الموجود";
  $("im-o").innerHTML = err ? `<p class="warnb">${esc(err)}</p>` : rows.length ? `<div class="sums"><span class="g">${nw} جديد</span><span>${on.length - nw} تحديث</span>${mis ? `<span class="b">${mis} ناقص</span>` : ""}${bad ? `<span class="b">${bad} غلط وما ينحفظ</span>` : ""}</div><div class="scroll"><table class="tb"><thead><tr><th></th><th>السطر</th><th>الاسم</th><th>القسم</th><th>السعر</th><th>الشراء</th><th>الموديلات</th><th>الكمية</th><th>الصورة</th><th>شنو يصير</th></tr></thead><tbody>${rows.map((x, k) => `<tr class="${x.er.length ? "er" : x.miss.length ? "mi" : ""}"><td>${x.er.length ? "" : `<input type="checkbox" data-c="${k}" ${pick.has(x) ? "checked" : ""} aria-label="احفظ السطر ${x.i}">`}</td><td>${x.i}</td>${td(x, "name", esc(x.d.name) || "ناقص")}${td(x, "cat", esc(CATN[x.d.cat || x.cur?.cat] || "غلط"))}${td(x, "price", x.bad.has("price") ? (x.er.length && !x.miss.includes("السعر") ? "غلط" : "ناقص") : x.d.price ? fmt(x.d.price) : x.cur?.price ? fmt(x.cur.price) : "")}${td(x, "cost", x.cost ? fmt(x.cost) : x.bad.has("cost") ? "غلط" : "")}${td(x, "models", esc((x.d.models || x.cur?.models || []).join("، ")) || (x.bad.has("models") ? "ناقص" : ""), ' dir="auto"')}${td(x, "stock", x.bad.has("stock") ? "غلط" : x.d.stock ?? x.cur?.stock ?? "")}${td(x, "img", x.img ? `<img class="imt" src="${esc(x.img)}" alt="" loading="lazy" referrerpolicy="no-referrer" data-im>` : x.bad.has("img") ? "غلط" : x.cur && A.cover(x.cur) ? "موجودة" : "")}<td class="${x.er.length || x.miss.length ? "er" : ""}">${say(x)}</td></tr>`).join("")}</tbody></table></div><p class="ghint">ماكو شي انحفظ بعد. السطر الناقص ما ينحفظ إلا إذا علّمته إنت بالمربع.</p>` : "";
  $("im-bar").hidden = !rows.length; $("im-go").disabled = !on.length || busy; $("im-go").textContent = on.length ? `حفظ ${cnt(on.length, "منتج واحد", "منتجين", "منتجات", "منتج")}` : "حفظ";
}
// صورة ما فتحت: تبين بالمعاينة، والمنتج ينحفظ بدونها
$("im-o").addEventListener("error", e => { if (e.target.dataset?.im === undefined) return; const c = e.target.parentNode; c.className = "bc"; c.textContent = "ما فتحت"; }, true);
$("im-o").onchange = e => { const k = e.target.dataset.c; if (k === undefined) return; e.target.checked ? pick.add(rows[k]) : pick.delete(rows[k]); const s = $("im-o").querySelector(".scroll"), y = s.scrollTop, x = s.scrollLeft; paint(); Object.assign($("im-o").querySelector(".scroll"), { scrollTop: y, scrollLeft: x }); };
$("im-t").oninput = () => { clearTimeout(T); T = setTimeout(preview, 300); };
$("im-pick").onclick = () => $("im-f").click(); $("im-tpl").onclick = () => down(toCSV([HEAD]), "نموذج المنتجات.csv");
$("im-f").onchange = async () => { const f = $("im-f").files[0]; $("im-f").value = ""; if (!f) return; try { $("im-t").value = (await readText(f)).replace(/^\ufeff/, ""); preview(); } catch (e) { rows = []; pick.clear(); paint(e.message); } };
bus.addEventListener("go", e => { if (e.detail.t === "import" && $("im-t").value) preview(); }); // الأسماء الموجودة ممكن تغيرت

async function picture(u) {
  const t = await auth.currentUser.getIdToken(), r = await fetch("/api/get?u=" + encodeURIComponent(u), { headers: { authorization: "Bearer " + t } }); if (!r.ok || !/^image\//i.test(r.headers.get("content-type") || "")) throw Error("image");
  const img = await shrink(await r.blob(), 1000, 150000); return { imgs: [img], thumb: await makeThumb(img), imgCount: 1, img: null };
}
$("im-go").onclick = async () => {
  if (busy || !isOwner) return; const on = [...pick], t = Date.now(), b = $("im-go"); if (!on.length) return; busy = true; b.disabled = true; let noPic = 0, done = 0; const pics = new Map(), q = on.filter(x => x.img);
  try {
    // ثلاث صور بنفس الوقت، حتى ما يثگل المتصفح
    await Promise.all([0, 1, 2].map(async () => { for (let x; (x = q.shift());) { b.textContent = `جاري تنزيل الصور ${++done}...`; try { pics.set(x, await picture(x.img)); } catch { noPic++; } } })); b.textContent = "جاري الحفظ...";
    const op = (x, i) => bt => { const r = x.cur ? doc(db, "products", x.cur.id) : doc(collection(db, "products")), im = pics.get(x) || {};
      if (x.cur) bt.update(r, { ...x.d, ...im, updated: serverTimestamp() }); else bt.set(r, { desc: "", tag: "", brand: "", hidden: false, imgs: [], thumb: null, imgCount: 0, img: null, stock: null, out: false, models: [], specs: {}, video: "", ...x.d, ...im, created: new Date(t - i * 1000), updated: serverTimestamp() });
      if (x.cost) bt.set(doc(db, "costs", r.id), { v: x.cost, cur: "IQD", updated: serverTimestamp() }); };
    const ix = new Map(on.map((x, i) => [x, i])), left = x => { pick.delete(x); }; // اللي انحفظ ينشال من التعليم، حتى إذا انقطع النت ما ينضاف مرتين
    for (const [l, n] of [[on.filter(x => pics.has(x)), 15], [on.filter(x => !pics.has(x)), 200]]) for (let i = 0; i < l.length; i += n) { const part = l.slice(i, i + n); await runBatches(part.map(x => op(x, ix.get(x))), n); part.forEach(left); }
    const nw = on.filter(x => !x.cur), up = on.filter(x => x.cur); if (nw.length) logMany(`استيراد ${nw.length} منتج`, "إضافة", nw.map(x => ({ f: x.d.name, a: "", b: x.d.price ? nf(x.d.price) : "بدون سعر" }))); if (up.length) logMany(`استيراد، تحديث ${up.length} منتج`, "تعديل", up.map(x => ({ f: x.d.name, a: x.ch.map(c => `${c.f}: ${c.a}`).join("، ").slice(0, 160), b: x.ch.map(c => c.b).join("، ").slice(0, 160) || "الصورة أو سعر الشراء" })));
    $("im-t").value = ""; rows = []; pick.clear(); busy = false; paint(); await load(); setPF("all"); go("products"); toast(`انحفظ ${cnt(on.length, "منتج واحد", "منتجين", "منتجات", "منتج")} ✓${noPic ? `، و${cnt(noPic, "صورة وحدة ما نزلت", "صورتين ما نزلن", "صور ما نزلن", "صورة ما نزلت")}. ضيفها من «تعديل»` : ""}`);
  } catch (e) { busy = false; toast("ما انحفظ: " + (e.code || e.message)); await load(); paint(); }
};
