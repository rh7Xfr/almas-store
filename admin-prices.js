/* =====================================================
   اللوحة: أسعار التصليح. القائمة، تعديل أي سطر، واستيراد جدول كامل من Excel أو CSV.
   كل موديل مستند واحد بـ repairPrices:
   {brand, model, screenC, screenO, batteryC, batteryO, portC, portO,   // C تجاري، O أصلي
    fix: [{t: "كاميرا", p: 35000, d: "ساعة"}],                           // أي تصليح ثاني، أو بدون تحديد الجودة
    dur: {screenC: "ساعة"}}                                             // مدة الخانات الستة
   ===================================================== */
import { $, A, C, bus, db, ic, esc, fmt, cnt, empty, toast, ask, can, num, pid, prices, pricesOk, loadPrices } from "/admin.js";
import { doc, setDoc, deleteDoc, serverTimestamp, logIt } from "/admin-log.js";
import { parseCSV, readText, runBatches, toCSV } from "/admin-shop.js"; import { down } from "/bill.js";

const QN = { C: "تجاري", O: "أصلي" }, PF = A.PARTS.flatMap(([k, t]) => ["C", "O"].map(q => [k + q, `${t} ${QN[q]}`])), nf = n => Number(n).toLocaleString("en-US");
const txt = (v, n) => String(v ?? "").trim().slice(0, n), bare = s => A.norm(s).replace(/^ال/, "");
const byName = (a, b) => a.brand.localeCompare(b.brand) || a.model.localeCompare(b.model, "en", { numeric: true });

/* ---------- القائمة ---------- */
function draw() {
  $("brands").innerHTML = [...new Set([...prices.map(p => p.brand), ...Object.keys(window.ALMAS_MODELS || {})])].map(b => `<option value="${esc(b)}">`).join("");
  const q = A.norm($("pr-q").value), k = A.modelKey($("pr-q").value), list = prices.filter(p => !q || A.norm(p.brand + " " + p.model).includes(q) || (k && A.modelKey(p.brand + p.model).includes(k))).sort(byName);
  if (!list.length) { $("plist").innerHTML = prices.length ? empty("search", "ماكو نتائج") : empty("list", "ماكو أسعار بعد", "ضيف موديل واحد، أو الصق جدول كامل من «استيراد جدول».", "b-padd", "موديل"); return; }
  const g = {}; list.forEach(p => (g[p.brand] = g[p.brand] || []).push(p));
  $("plist").innerHTML = Object.entries(g).map(([b, l]) => `<h2 class="bt">${esc(b)} <small>${cnt(l.length, "موديل واحد", "موديلين", "موديلات", "موديل")}</small></h2><div class="pl pml">${l.map(p => { const f = A.fixes(p); return `<div class="pmr"><b dir="auto">${esc(p.model)}</b><ul>${f.map(x => `<li><span>${esc(x.t)}${x.q ? ` ${x.q}` : ""}</span><strong>${nf(x.p)}</strong>${x.d ? `<small>${esc(x.d)}</small>` : ""}</li>`).join("") || `<li class="no">بدون أسعار</li>`}</ul><div class="pma"><button class="ib" data-pe="${esc(p.id)}" aria-label="تعديل أسعار ${esc(p.model)}" title="تعديل">${ic("edit")}</button><button class="ib del" data-pd="${esc(p.id)}" aria-label="حذف ${esc(p.model)}" title="حذف">${ic("trash")}</button></div></div>`; }).join("")}</div>`).join("");
}
bus.addEventListener("prices", draw); $("pr-q").oninput = draw; if (pricesOk) draw();
$("plist").onclick = async e => {
  const ed = e.target.closest("[data-pe]"); if (ed) { openPrice(prices.find(p => p.id === ed.dataset.pe)); return; }
  const dl = e.target.closest("[data-pd]"); if (!dl) return; const p = prices.find(x => x.id === dl.dataset.pd); if (!(await ask(`تريد تحذف ${p.brand} ${p.model}؟`))) return;
  try { await deleteDoc(doc(db, "repairPrices", p.id)); toast("انحذف"); loadPrices(); } catch (er) { toast("ما انحذف: " + (er.code || er.message)); }
};

/* ---------- تعديل موديل ---------- */
let edit = null, cur0 = null;
$("p-six").innerHTML = A.PARTS.map(([k, t]) => `<div class="h">${t}</div>${["C", "O"].map(q => `<div class="pq"><label for="p-${k + q}">${QN[q]}</label><input id="p-${k + q}" inputmode="numeric" placeholder="السعر" aria-label="${t} ${QN[q]}، السعر"><input id="p-d-${k + q}" maxlength="30" placeholder="المدة" aria-label="${t} ${QN[q]}، المدة"></div>`).join("")}`).join("");
const fixRow = (x = {}) => { const d = document.createElement("div"); d.className = "pfx"; d.innerHTML = `<input class="ft" list="fix-types" maxlength="40" placeholder="التصليح، مثلاً كاميرا" aria-label="نوع التصليح"><input class="fp" inputmode="numeric" placeholder="السعر" aria-label="السعر"><input class="fd" maxlength="30" placeholder="المدة" aria-label="المدة"><button type="button" class="ib del" aria-label="شيل السطر" title="شيل السطر">${ic("x")}</button>`; d.querySelector(".ft").value = x.t || ""; d.querySelector(".fp").value = x.p ? nf(x.p) : ""; d.querySelector(".fd").value = x.d || ""; $("p-fx").append(d); return d; };
$("p-fxadd").onclick = () => fixRow().querySelector(".ft").focus(); $("p-fx").onclick = e => { const b = e.target.closest(".del"); if (b) b.parentNode.remove(); };
function openPrice(p) {
  edit = p ? p.id : null; cur0 = p || null; $("pm-title").textContent = p ? "تعديل الأسعار" : "موديل جديد"; $("p-brand").value = p?.brand || ""; $("p-model").value = p?.model || "";
  PF.forEach(([f]) => { $("p-" + f).value = p?.[f] ? nf(p[f]) : ""; $("p-d-" + f).value = p?.dur?.[f] || ""; }); $("p-fx").innerHTML = ""; (Array.isArray(p?.fix) ? p.fix : []).forEach(fixRow); $("pmodal").classList.add("on");
}
bus.addEventListener("price-new", () => openPrice(null)); $("b-padd").onclick = () => openPrice(null); $("p-cancel").onclick = () => $("pmodal").classList.remove("on");
$("p-save").onclick = async () => {
  const brand = txt($("p-brand").value, 40), model = txt($("p-model").value, 80); if (!brand || !model) { toast("اكتب الماركة والموديل"); return; }
  const id = edit || pid(brand, model); if (!edit && prices.some(p => p.id === id)) { toast("هذا الموديل موجود، عدّله من القائمة"); return; }
  const fix = [...document.querySelectorAll("#p-fx .pfx")].map(r => ({ t: txt(r.querySelector(".ft").value, 40), p: num(r.querySelector(".fp").value), d: txt(r.querySelector(".fd").value, 30) })).filter(x => x.t || x.p); if (fix.some(x => !x.t || !x.p)) { toast("أكو سطر ناقص، اكتب التصليح وسعره"); return; }
  const dur = {}, data = { ...keep(cur0), brand, model, fix, dur, updated: serverTimestamp() }; PF.forEach(([f]) => { data[f] = num($("p-" + f).value) || null; const d = txt($("p-d-" + f).value, 30); if (d && data[f]) dur[f] = d; });
  $("p-save").disabled = true; try { await setDoc(doc(db, "repairPrices", id), data); $("pmodal").classList.remove("on"); toast("انحفظت الأسعار ✓"); loadPrices(); } catch (e) { toast("ما انحفظ: " + (e.code || e.message)); } $("p-save").disabled = false;
};
// خانات قديمة مثل ترتيب الماركة تبقى مثل ما هي
const keep = p => { if (!p) return {}; const { id, ...o } = p; return o; };

/* ---------- استيراد جدول ---------- */
const HEAD = ["الماركة", "الموديل", "نوع التصليح", "السعر", "المدة"], ALT = [["الماركه", "الشركة", "brand"], ["الجهاز", "model"], ["التصليح", "النوع", "العطل", "type"], ["سعر التصليح", "price"], ["الوقت", "مدة التصليح", "time"]];
const BR = { سامسونج: "Samsung", سامسونك: "Samsung", ايفون: "Apple", ابل: "Apple", iphone: "Apple", شاومي: "Xiaomi", ريدمي: "Xiaomi", هواوي: "Huawei", اوبو: "Oppo", ريلمي: "Realme", انفنكس: "Infinix", انفينكس: "Infinix", تكنو: "Tecno", هونر: "Honor", فيفو: "Vivo", نوكيا: "Nokia", موتورولا: "Motorola", "وان بلس": "OnePlus", كوكل: "Google", بوكو: "Poco" };
const known = t => { const k = A.norm(t), en = A.norm(BR[k] || t); return [...prices.map(p => p.brand), ...Object.keys(window.ALMAS_MODELS || {})].find(b => A.norm(b) === k || A.norm(b) === en) || BR[k] || t; };
// «شاشة أصلي» تروح لخانتها، و«شاشة» بدون تجاري أو أصلي تنكتب مثل ما هي وما نخمّن الجودة
const PW = { screen: ["شاشه", "شاشات", "سكرين", "screen", "lcd"], battery: ["بطاريه", "بطاري", "باتري", "battery"], port: ["شحن", "منفذ", "سوكت", "فلات", "شارج", "port", "charging"] }, QW = { O: ["اصلي", "اصليه", "original"], C: ["تجاري", "تجاريه", "كوبي", "copy"] };
function kind(t) { const w = A.norm(t).split(" ").map(x => x.replace(/^ال/, "")).filter(Boolean), q = Object.keys(QW).find(k => w.some(x => QW[k].includes(x))), l = w.filter(x => !QW[q]?.includes(x)), p = Object.keys(PW).find(k => l.length && l.every(x => PW[k].includes(x))); return p && q ? p + q : ""; }
const price = s => { s = String(s || "").replace(/\.0+$/, "").replace(/د\.?ع|دينار|IQD/gi, "").trim(); return s && !/[^\d.,\s\u0660-\u0669]/.test(s) ? num(s) : null; };
let rows = [], pick = new Set();
export function readPrices(cells) {
  const h = (cells[0] || []).map(A.norm), at = HEAD.map((t, i) => h.findIndex(x => [t, ...ALT[i]].map(A.norm).includes(x))), headed = at[0] >= 0 && at[1] >= 0, g = (r, i) => headed ? at[i] < 0 ? "" : r[at[i]] || "" : r[i] || "";
  const out = [], add = (i, b, m, t, p, d) => { const er = [], bad = new Set(), E = (k, x) => { er.push(x); bad.add(k); }, v = price(p), B = known(b), k = kind(t); if (!b) E(0, "الماركة ناقصة"); if (!m) E(1, "الموديل ناقص"); if (!t) E(2, "نوع التصليح ناقص"); if (!String(p || "").trim()) E(3, "السعر ناقص"); else if (!v) E(3, "السعر مو رقم");
    out.push({ i, brand: txt(B, 40), model: txt(m, 80), t: k ? PF.find(x => x[0] === k)[1] : txt(t, 40), k, p: v, raw: p, d: txt(d, 30), er, bad }); };
  cells.slice(headed ? 1 : 0).forEach((r, n) => { const i = n + (headed ? 2 : 1);
    // الشكل القديم: كل موديل بسطر والأسعار الستة وراه
    if (!headed && r.length >= 6 && r.slice(2).every(x => !x || price(x) != null)) { let any = false; PF.forEach(([f, t], j) => { if (r[j + 2]) { any = true; add(i, r[0], r[1], t, r[j + 2], ""); } }); if (!any) add(i, r[0], r[1], "", "", ""); return; }
    add(i, g(r, 0), g(r, 1), g(r, 2), g(r, 3), g(r, 4)); });
  const seen = new Map(); out.forEach(x => { if (x.er.length) return; const c = prices.find(p => A.norm(p.brand) === A.norm(x.brand) && (A.modelKey(p.model) === A.modelKey(x.model))); x.cur = c || null; x.id = c ? c.id : pid(x.brand, x.model); const k = x.id + "|" + (x.k || bare(x.t)); if (seen.has(k)) { x.er.push(`مكرر، نفس السطر ${seen.get(k)}`); x.bad.add(2); return; } seen.set(k, x.i);
    const o = c && (x.k ? c[x.k] ? { p: c[x.k], d: c.dur?.[x.k] || "" } : null : (c.fix || []).find(f => bare(f.t) === bare(x.t))); x.old = o || null; x.same = !!o && o.p === x.p && (!x.d || o.d === x.d); });
  return out;
}
function preview() {
  const t = $("b-text").value; rows = []; if (t.trim()) { const sep = t.includes("\t") || !t.includes("|") ? null : "|"; rows = readPrices(sep ? t.split(/\r?\n/).filter(l => l.trim()).map(l => l.split("|").map(x => x.trim())) : parseCSV(t)).slice(0, 5000); }
  pick = new Set(rows.filter(x => !x.er.length && !x.same)); paint();
}
function paint() {
  const bad = rows.filter(x => x.er.length).length, on = [...pick], nw = on.filter(x => !x.old).length, m = new Set(on.map(x => x.id)).size, td = (x, k, v) => `<td${x.bad.has(k) ? ' class="bc"' : ""}>${v}</td>`;
  $("bk-o").innerHTML = rows.length ? `<div class="sums"><span class="g">${nw} سعر جديد</span><span>${on.length - nw} تحديث</span>${bad ? `<span class="b">${bad} ناقص أو غلط وما ينحفظ</span>` : ""}</div><div class="scroll"><table class="tb"><thead><tr><th></th><th>السطر</th>${HEAD.map(h => `<th>${h}</th>`).join("")}<th>شنو يصير</th></tr></thead><tbody>${rows.map((x, n) => `<tr class="${x.er.length ? "er" : ""}"><td>${x.er.length ? "" : `<input type="checkbox" data-c="${n}" ${pick.has(x) ? "checked" : ""} aria-label="احفظ السطر ${x.i}">`}</td><td>${x.i}</td>${td(x, 0, esc(x.brand) || "ناقص")}${td(x, 1, esc(x.model) || "ناقص")}${td(x, 2, esc(x.t) || "ناقص")}${td(x, 3, x.p ? nf(x.p) : esc(x.raw) || "ناقص")}<td>${esc(x.d)}</td><td class="${x.er.length ? "er" : ""}">${x.er.length ? x.er.map(esc).join("، ") : x.same ? "نفس الموجود" : x.old ? `كان ${nf(x.old.p)}` : "ينضاف جديد"}</td></tr>`).join("")}</tbody></table></div><p class="ghint">ماكو شي انحفظ بعد. راجع الجدول، وبعدها اضغط «حفظ».</p>` : "";
  $("bk-save").disabled = !on.length; $("bk-save").textContent = on.length ? `حفظ ${cnt(on.length, "سعر واحد", "سعرين", "أسعار", "سعر")} لـ${cnt(m, "موديل واحد", "موديلين", "موديلات", "موديل")}` : "حفظ";
}
let T; $("b-text").oninput = () => { clearTimeout(T); T = setTimeout(preview, 250); };
$("b-pbulk").onclick = () => { $("b-text").value = ""; preview(); $("bmodal").classList.add("on"); }; $("bk-cancel").onclick = () => $("bmodal").classList.remove("on");
$("bk-pick").onclick = () => $("bk-f").click(); $("bk-tpl").onclick = () => down(toCSV([HEAD]), "نموذج أسعار التصليح.csv");
$("bk-f").onchange = async () => { const f = $("bk-f").files[0]; $("bk-f").value = ""; if (!f) return; try { $("b-text").value = (await readText(f)).replace(/^\ufeff/, ""); preview(); } catch (e) { $("bk-o").innerHTML = `<p class="warnb">${esc(e.message)}</p>`; } };
$("bk-o").onchange = e => { const k = e.target.dataset.c; if (k === undefined) return; e.target.checked ? pick.add(rows[k]) : pick.delete(rows[k]); const s = $("bk-o").querySelector(".scroll"), y = s.scrollTop, x = s.scrollLeft; paint(); Object.assign($("bk-o").querySelector(".scroll"), { scrollTop: y, scrollLeft: x }); };
$("bk-save").onclick = async () => {
  clearTimeout(T); const on = [...pick], docs = new Map(); if (!on.length) return;
  on.forEach(x => { if (!docs.has(x.id)) { const c = keep(x.cur); docs.set(x.id, { ...Object.fromEntries(PF.map(([f]) => [f, null])), ...c, brand: c.brand || x.brand, model: c.model || x.model, fix: (Array.isArray(c.fix) ? c.fix : []).map(f => ({ ...f })), dur: { ...(c.dur || {}) } }); }
    const d = docs.get(x.id); if (x.k) { d[x.k] = x.p; if (x.d) d.dur[x.k] = x.d; } else { const o = d.fix.find(f => bare(f.t) === bare(x.t)); if (o) { o.p = x.p; if (x.d) o.d = x.d; } else if (d.fix.length < 30) d.fix.push({ t: x.t, p: x.p, d: x.d }); } });
  $("bk-save").disabled = true; $("bk-save").textContent = "جاري الحفظ...";
  try { await runBatches([...docs].map(([id, d]) => b => b.set(doc(db, "repairPrices", id), { ...d, updated: serverTimestamp() })));
    for (let i = 0; i < on.length; i += 40) await logIt("سعر تصليح", `استيراد ${on.length} سعر`, "إضافة", on.slice(i, i + 40).map(x => ({ f: `${x.brand} ${x.model}، ${x.t}`, a: x.old ? nf(x.old.p) : "", b: nf(x.p) })));
    $("bmodal").classList.remove("on"); toast(`انحفظت أسعار ${cnt(docs.size, "موديل واحد", "موديلين", "موديلات", "موديل")} ✓ وتبين بالموقع هسه`); loadPrices(); } catch (e) { toast("ما انحفظ: " + (e.code || e.message)); paint(); }
};
export const priceRows = l => [HEAD, ...[...l].sort(byName).flatMap(p => A.fixes(p).map(x => [p.brand, p.model, x.t + (x.q ? " " + x.q : ""), x.p, x.d]))];
