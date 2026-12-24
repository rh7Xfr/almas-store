// كود صفحة prices.html
const A = window.ALMAS, { esc, val } = A;
const PARTS = [["screen", "الشاشة"], ["battery", "البطارية"], ["port", "منفذ الشحن"]];
const $ = id => document.getElementById(id);
const money = n => n ? Number(n).toLocaleString("en-US") : `<span class="na">—</span>`;
const key = s => String(s || "").toLowerCase().replace(/[\u0660-\u0669]/g, d => d.charCodeAt(0) - 0x660).replace(/[\s\-_.()]+/g, "")
  .replace(/سامسونج|سامسونگ|سامسونك/g, "samsung").replace(/ايفون|آيفون|أيفون/g, "iphone").replace(/شاومي|شاوميي/g, "xiaomi").replace(/ريدمي/g, "redmi").replace(/هواوي/g, "huawei").replace(/اوبو|أوبو/g, "oppo").replace(/ريلمي/g, "realme").replace(/برو/g, "pro").replace(/ماكس/g, "max").replace(/بلس/g, "plus");
let rows = [], brand = "all";
$("wa").href = A.wa("مرحبا شركة الماس، أريد أسأل عن سعر تصليح جهازي:\nالموديل: \nالعطل: ");

function render() {
  const brands = [...new Set(rows.map(r => r.brand))];
  $("chips").innerHTML = brands.length > 1 ? [["all", "الكل"], ...brands.map(b => [b, b])].map(([k, t]) => `<button data-b="${esc(k)}" class="${k === brand ? "on" : ""}">${esc(t)}</button>`).join("") : "";
  const q = key($("q").value);
  const list = rows.filter(r => (brand === "all" || r.brand === brand) && (!q || key(r.brand + r.model).includes(q) || key(r.model).includes(q)));
  if (!rows.length) { $("list").innerHTML = `<p class="empty">الأسعار تنضاف قريباً. لحد ذاك، اسألنا على واتساب عن سعر موديلك.</p>`; return; }
  if (!list.length) { $("list").innerHTML = `<p class="empty">ما لگينا موديل بهذا الاسم.<br>جرب تكتب جزء من الاسم، أو اسألنا على واتساب.</p>`; return; }
  const groups = {}; list.forEach(r => (groups[r.brand] = groups[r.brand] || []).push(r));
  $("list").innerHTML = Object.entries(groups).map(([b, items]) => `<section class="bsec"><div class="bh"><h2>${esc(b)}</h2><small>${items.length} موديل</small></div>
    <div class="tbl"><table><thead><tr><th rowspan="2" style="text-align:right;padding-right:14px">الموديل</th>${PARTS.map(([, t]) => `<th colspan="2" class="grp">${t}</th>`).join("")}</tr>
      <tr>${PARTS.map(() => `<th class="c grp">تجاري</th><th class="o">أصلي</th>`).join("")}</tr></thead>
      <tbody>${items.map(r => `<tr><td class="m">${esc(r.model)}</td>${PARTS.map(([p]) => `<td class="c gs">${money(r[p + "C"])}</td><td class="o">${money(r[p + "O"])}</td>`).join("")}</tr>`).join("")}</tbody></table></div>
    <div class="cards">${items.map(r => `<div class="mc"><b>${esc(r.model)}</b><div class="r h"><span></span><span>تجاري</span><span>أصلي</span></div>
      ${PARTS.map(([p, t]) => `<div class="r"><span>${t}</span><span class="c">${money(r[p + "C"])}</span><span class="o">${money(r[p + "O"])}</span></div>`).join("")}</div>`).join("")}</div></section>`).join("");
}
$("q").oninput = render;
$("chips").onclick = e => { const b = e.target.closest("[data-b]"); if (b) { brand = b.dataset.b; render(); } };

fetch(`${A.API}repairPrices?pageSize=1000&${A.KEY}`)
  .then(r => r.ok ? r.json() : Promise.reject())
  .then(j => {
    rows = (j.documents || []).map(d => { const f = d.fields || {}, o = {}; for (const k in f) o[k] = val(f[k]); return o; })
      .filter(r => r.brand && r.model)
      .sort((a, b) => (a.brandOrder ?? 99) - (b.brandOrder ?? 99) || a.brand.localeCompare(b.brand) || (a.order ?? 0) - (b.order ?? 0) || a.model.localeCompare(b.model, "en", { numeric: true }));
    render();
  })
  .catch(() => { $("list").innerHTML = `<p class="empty">ما گدرنا نحمّل الأسعار. تأكد من الإنترنت وحدّث الصفحة.</p>`; });
