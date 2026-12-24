// كود صفحة prices.html: الزبون يختار الماركة والموديل، أو يكتب اسم جهازه، ويشوف أسعار تصليحه ومدتها
const A = window.ALMAS, { esc } = A, $ = id => document.getElementById(id), STEP = 24;
const key = s => A.modelKey(s).replace(/سامسونگ/g, "").replace(/آيفون|أيفون/g, "iphone").replace(/شاوميي/g, "").replace(/ایفون/g, "iphone");
const wa = m => A.wa("مرحبا شركة الماس، أريد أصلح جهازي:\n" + (m ? `الموديل: ${m}\nالعطل: ` : "الموديل: \nالعطل: "));
let rows = [], shown = STEP; $("wa").href = wa();

const card = r => `<article class="mc"><h3 dir="auto">${esc(r.model)}</h3><ul>${r.fixes.map(x => `<li><span class="t"><b>${esc(x.t)}</b>${x.q ? `<i class="${x.q === "أصلي" ? "o" : "c"}">${x.q}</i>` : ""}</span>${x.d ? `<small class="d">${esc(x.d)}</small>` : ""}<strong>${A.fmt(x.p)}</strong></li>`).join("")}</ul><a class="bk" href="${esc(wa(r.brand + " " + r.model))}" target="_blank" rel="noopener">احجز تصليح</a></article>`;
function models() { const b = $("br").value, l = rows.filter(r => r.brand === b); $("md").innerHTML = `<option value="">كل الموديلات</option>` + l.map(r => `<option value="${esc(r.model)}">${esc(r.model)}</option>`).join(""); $("md").disabled = !b; }
function render() {
  if (!rows.length) { $("list").innerHTML = `<p class="empty">الأسعار تنضاف قريباً. لحد ذاك، اسألنا على واتساب عن سعر موديلك.</p>`; return; }
  const b = $("br").value, m = $("md").value, raw = $("q").value.trim(), q = key(raw), n = A.norm(raw);
  const list = rows.filter(r => (!b || r.brand === b) && (!m || r.model === m) && (!raw || (q && (r.k.includes(q) || r.kb.includes(q))) || A.norm(r.brand + " " + r.model).includes(n)));
  if (!list.length) { $("list").innerHTML = `<p class="empty">ما لگينا موديل بهذا الاسم.<br>جرب تكتب جزء من الاسم، أو اسألنا على واتساب.</p>`; return; }
  const g = {}; list.slice(0, shown).forEach(r => (g[r.brand] = g[r.brand] || []).push(r));
  $("list").innerHTML = Object.entries(g).map(([t, l]) => `<section class="bsec"><h2>${esc(t)}</h2><div class="cards${m ? " one" : ""}">${l.map(card).join("")}</div></section>`).join("") + (list.length > shown ? `<button type="button" class="more" id="more">شوف موديلات أكثر</button>` : "");
}
const redo = () => { shown = STEP; render(); };
$("br").onchange = () => { models(); $("q").value = ""; redo(); }; $("md").onchange = () => { $("q").value = ""; redo(); };
$("q").oninput = () => { if ($("q").value.trim() && $("br").value) { $("br").value = ""; models(); } redo(); };
$("list").onclick = e => { if (e.target.id === "more") { shown += STEP; render(); } };

A.list("repairPrices").then(l => {
  rows = l.filter(r => r.brand && r.model).map(r => ({ ...r, brand: String(r.brand), model: String(r.model), fixes: A.fixes(r) })).filter(r => r.fixes.length).map(r => ({ ...r, k: key(r.model), kb: key(r.brand + r.model) }))
    .sort((a, b) => (a.brandOrder ?? 99) - (b.brandOrder ?? 99) || a.brand.localeCompare(b.brand) || (a.order ?? 0) - (b.order ?? 0) || a.model.localeCompare(b.model, "en", { numeric: true }));
  $("br").innerHTML = `<option value="">كل الماركات</option>` + [...new Set(rows.map(r => r.brand))].map(b => `<option value="${esc(b)}">${esc(b)}</option>`).join(""); $("pick").hidden = !rows.length; models(); render();
}).catch(() => { $("list").innerHTML = `<p class="empty">ما گدرنا نحمّل الأسعار. تأكد من الإنترنت وحدّث الصفحة.</p>`; });
