/* =====================================================
   منتجات شركة الماس
   لإضافة منتج: انسخ سطر وعدّل عليه.
   - cat: chargers | cases | audio | screen | other
   - price: السعر بالدينار (رقم) أو null = "اسأل عن السعر"
   (المنتجات الحقيقية تنضاف من لوحة المالك: /admin — هاي القائمة احتياطية بس)
   - img: مسار الصورة داخل مجلد products (مثل "products/usams-30w.webp") أو null
   - tag: شارة صغيرة اختيارية مثل "جديد" أو "أصلي"
   ===================================================== */
let PRODUCTS = [
  { id: "demo-usams-30w", name: "شاحن USAMS سريع 30 واط GaN", desc: "منفذين USB-C و USB-A، شاشة رقمية، حماية من الحرارة", cat: "chargers", price: null, img: null, tag: "أصلي" },
  { id: "demo-voltme-45", name: "شاحن VOLTME Revo 45 Duo", desc: "45 واط بتقنية GaN، منفذين، شحن سريع وآمن", cat: "chargers", price: null, img: null, tag: "أصلي" }
];

const CATS = { all: "الكل", chargers: "شواحن", cases: "كفرات", audio: "سماعات وإيربودز", screen: "لواسق شاشة", phones: "هواتف", other: "إكسسوارات" };

(function () {
  const css = `
  #products{background:var(--bg)}
  .pfilter{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin-bottom:24px}
  .pfilter button{border:1.5px solid var(--line);background:#fff;color:var(--navy);font:inherit;font-weight:700;font-size:.9rem;padding:7px 16px;border-radius:999px;cursor:pointer}
  .pfilter button.on{background:var(--blue);border-color:var(--blue);color:#fff}
  .pgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:16px}
  .pcard{background:#fff;border:1px solid var(--line);border-radius:var(--radius);overflow:hidden;box-shadow:var(--shadow);display:flex;flex-direction:column}
  .pimg{position:relative;aspect-ratio:1/1;background:linear-gradient(145deg,var(--ice),#d6edf8);display:grid;place-items:center}
  .pimg img{width:100%;height:100%;object-fit:cover}
  .pimg svg{width:64px;height:64px;color:var(--blue);opacity:.55}
  .ptag{position:absolute;top:10px;right:10px;background:var(--navy);color:#fff;font-size:.75rem;font-weight:700;padding:3px 10px;border-radius:999px}
  .pbody{padding:14px 16px 16px;display:flex;flex-direction:column;gap:6px;flex:1}
  .pbody h3{font-size:1rem;color:var(--navy);line-height:1.5}
  .pbody p{font-size:.85rem;color:var(--muted)}
  .pprice{font-weight:800;color:var(--blue);font-size:1.05rem;margin-top:auto}
  .pprice.ask{color:var(--muted);font-size:.9rem;font-weight:700}
  .pacts{display:flex;gap:6px;margin-top:8px}
  .padd{flex:1;display:flex;align-items:center;justify-content:center;gap:6px;background:var(--blue);color:#fff;border:0;border-radius:12px;padding:10px;font:inherit;font-weight:700;font-size:.9rem;cursor:pointer}
  .padd svg{width:18px;height:18px}
  .padd.ok{background:var(--wa)}
  .pwa{flex:none;width:42px;display:grid;place-items:center;background:var(--wa);color:#fff;border-radius:12px}
  .pwa svg{width:20px;height:20px}
  .pempty{text-align:center;color:var(--muted);padding:30px 0;grid-column:1/-1}
  html[data-theme="dark"] .pfilter button{background:#0d1726;color:#e4ecf6;border-color:#22354d}
  html[data-theme="dark"] .pfilter button.on{background:var(--blue);color:#fff}
  html[data-theme="dark"] .pcard{background:#111c2c;border-color:#22354d}
  html[data-theme="dark"] .pbody h3{color:#e4ecf6}
  html[data-theme="dark"] .pimg{background:linear-gradient(145deg,#14304d,#183a5c)}
  html[data-theme="dark"] .pimg svg{color:#8fe3f5}
  html[data-theme="dark"] .pprice{color:#6cc4ff}
  @media (max-width:480px){.padd{font-size:.8rem;padding:9px 4px;white-space:nowrap}.padd svg{display:none}.pwa{width:38px}.pgrid{grid-template-columns:repeat(2,1fr);gap:10px}.pbody{padding:10px 12px 12px}.pbody h3{font-size:.9rem}.pbody p{display:none}}
  `;
  const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  const ICONS = {
    chargers: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
    cases: '<rect x="6" y="2" width="12" height="20" rx="3"/><circle cx="12" cy="6.5" r="1.5"/>',
    audio: '<path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1v-6h3zM3 19a2 2 0 0 0 2 2h1v-6H3z"/>',
    screen: '<rect x="5" y="2" width="14" height="20" rx="2"/><path d="M8 6l8 8M8 11l5 5"/>',
    phones: '<rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M11 18h2"/>',
    other: '<path d="M12 2l3 6 6 1-4.5 4.5L18 20l-6-3-6 3 1.5-6.5L3 9l6-1z"/>'
  };
  const icon = c => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${ICONS[c] || ICONS.other}</svg>`;
  const fmt = n => n.toLocaleString("en-US") + " د.ع";
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  const sec = document.createElement("section");
  sec.id = "products";
  sec.innerHTML = `<div class="wrap">
    <div class="head"><h2>منتجاتنا</h2><p>اختار المنتج واطلبه مباشرة على واتساب، والتوصيل لكل المحافظات</p><div class="line"></div></div>
    <div class="pfilter"></div><div class="pgrid"></div></div>`;
  const after = document.getElementById("services");
  after.parentNode.insertBefore(sec, after.nextSibling);

  const nav = document.querySelector(".links");
  if (nav) { const a = document.createElement("a"); a.href = "#products"; a.textContent = "المنتجات"; nav.insertBefore(a, nav.children[1]); }

  const fbox = sec.querySelector(".pfilter"), grid = sec.querySelector(".pgrid");
  let cur = "all";

  function render() {
    const used = ["all", ...Object.keys(CATS).filter(k => k !== "all" && PRODUCTS.some(p => p.cat === k))];
    fbox.innerHTML = used.length > 2 ? used.map(k => `<button data-c="${k}" class="${k === cur ? "on" : ""}">${CATS[k]}</button>`).join("") : "";
    const list = PRODUCTS.filter(p => cur === "all" || p.cat === cur);
    grid.innerHTML = list.length ? list.map(p => {
      const msg = `مرحبا شركة الماس 👋\nأريد أطلب: ${p.name}${p.price ? "\nالسعر: " + fmt(p.price) : ""}\nعنوان التوصيل: `;
      const link = typeof waLink === "function" ? waLink(msg) : "#";
      return `<div class="pcard">
        <div class="pimg">${p.img ? `<img src="${p.img.startsWith("data:") ? p.img : "/" + esc(p.img)}" alt="${esc(p.name)}" loading="lazy">` : icon(p.cat)}${p.tag ? `<span class="ptag">${esc(p.tag)}</span>` : ""}</div>
        <div class="pbody"><h3>${esc(p.name)}</h3>${p.desc ? `<p>${esc(p.desc)}</p>` : ""}
          <div class="pprice ${p.price ? "" : "ask"}">${p.price ? fmt(p.price) : "اسأل عن السعر"}</div>
          <div class="pacts"><button class="padd" data-add="${esc(p.id)}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.7 12.4a2 2 0 0 0 2 1.6h7.6a2 2 0 0 0 2-1.6L21 7H6"/></svg>أضف للسلة</button>
          <a class="pwa" href="${link}" target="_blank" rel="noopener" aria-label="اطلب عبر واتساب"><svg viewBox="0 0 24 24" fill="currentColor"><use href="#i-wa"/></svg></a></div></div></div>`;
    }).join("") : `<div class="pempty">قريباً</div>`;
  }
  fbox.addEventListener("click", e => { const b = e.target.closest("button"); if (b) { cur = b.dataset.c; render(); } });
  grid.addEventListener("click", e => {
    const b = e.target.closest("[data-add]"); if (!b) return;
    const p = PRODUCTS.find(x => x.id === b.dataset.add); if (!p) return;
    window.dispatchEvent(new CustomEvent("almas:add", { detail: p }));
    b.classList.add("ok"); b.lastChild.textContent = "انضاف ✓";
    setTimeout(() => { b.classList.remove("ok"); b.lastChild.textContent = "أضف للسلة"; }, 1400);
  });
  window.ALMAS_PRODUCTS = () => PRODUCTS;
  render();

  // تحميل المنتجات من لوحة المالك (Firestore)
  const P = "almas-store-60fb6", K = "AIzaSyCDIVfLST2dBZhFbFih2i2G_95eYQhgadE";
  const val = v => v == null ? null : ("stringValue" in v ? v.stringValue : "integerValue" in v ? Number(v.integerValue) : "doubleValue" in v ? v.doubleValue : "booleanValue" in v ? v.booleanValue : "timestampValue" in v ? Date.parse(v.timestampValue) : null);
  fetch(`https://firestore.googleapis.com/v1/projects/${P}/databases/(default)/documents/products?pageSize=300&key=${K}`)
    .then(r => r.ok ? r.json() : Promise.reject(r.status))
    .then(j => {
      const list = (j.documents || []).map(d => { const f = d.fields || {}, o = { id: d.name.split("/").pop() }; for (const k in f) o[k] = val(f[k]); return o; })
        .filter(p => p.name && !p.hidden).sort((a, b) => (b.created || 0) - (a.created || 0));
      if (list.length) { PRODUCTS = list; cur = "all"; render(); window.dispatchEvent(new Event("almas:products")); }
    }).catch(() => {});
})();
