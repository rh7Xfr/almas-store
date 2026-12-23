/* =====================================================
   الأجهزة المستعملة — شركة الماس
   لإضافة جهاز: انسخ القوس { ... } وعدّل عليه.
   - img: مسار صورة الجهاز (مثل "used/iphone13pro.webp") أو null حتى تطلع صورة بديلة
   - sold: true إذا انباع (يختفي من الموقع) — reserved: true إذا محجوز
   الأجهزة الحقيقية تنضاف من لوحة التحكم (تبويب «المستعمل»)، وهاي القائمة تبين بس إذا اللوحة فارغة.
   ===================================================== */
const USED_DEVICES = [
  { model: "iPhone 13 Pro", storage: "256 جيجا", condition: "ممتاز", battery: 90, price: "750$", warranty: "سنة واحدة", img: null, reserved: false, sold: false }
];

(function () {
  const PHONE = "9647722390495";
  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const COND = { "ممتاز": "ex", "جيد جداً": "vg", "جيد جدا": "vg", "جيد": "ok" };
  let list = USED_DEVICES.filter(d => !d.sold);

  const css = `
  #used{background:var(--bg)}
  .ugrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:18px}
  .device-card{position:relative;background:var(--card,#fff);border:1px solid var(--line);border-radius:20px;overflow:hidden;box-shadow:var(--shadow);display:flex;flex-direction:column;transition:transform .2s,box-shadow .2s}
  .device-card:hover{transform:translateY(-4px);box-shadow:0 18px 40px -18px rgba(10,47,92,.45)}
  .dc-img{position:relative;aspect-ratio:4/3;background:linear-gradient(150deg,#eaf5fc,#cfe8f6);display:grid;place-items:center;overflow:hidden}
  .dc-img img{width:100%;height:100%;object-fit:cover}
  .dc-ph{display:flex;flex-direction:column;align-items:center;gap:6px;color:var(--blue)}
  .dc-ph svg{width:70px;height:70px;opacity:.6}
  .dc-ph::before{content:"";position:absolute;width:62%;aspect-ratio:1;background:url(/logo-256.webp) center/contain no-repeat;opacity:.1}
  .dc-tag{position:absolute;top:12px;right:12px;background:var(--navy);color:#fff;font-size:.75rem;font-weight:800;padding:4px 12px;border-radius:999px}
  .dc-res{position:absolute;inset:0;background:rgba(7,31,61,.55);display:grid;place-items:center}
  .dc-res span{background:#f0b400;color:#3a2a00;font-weight:800;padding:6px 18px;border-radius:999px;transform:rotate(-8deg)}
  .dc-body{padding:16px 18px 18px;display:flex;flex-direction:column;gap:10px;flex:1}
  .device-card h3{font-size:1.25rem;color:var(--navy);direction:ltr;text-align:right;font-weight:800}
  .dc-specs{list-style:none;display:grid;grid-template-columns:1fr 1fr;gap:8px}
  .dc-specs li{background:var(--bg);border:1px solid var(--line);border-radius:12px;padding:8px 10px;display:flex;flex-direction:column;gap:2px}
  .dc-specs small{color:var(--muted);font-size:.75rem;display:flex;align-items:center;gap:4px}
  .dc-specs small svg{width:14px;height:14px}
  .dc-specs b{font-size:.95rem}
  .cond{display:inline-block;width:max-content;padding:0 10px;border-radius:999px;font-size:.85rem}
  .cond.ex{background:#dcfce7;color:#15803d}.cond.vg{background:#dbeafe;color:#1d4ed8}.cond.ok{background:#fff3cd;color:#8a6100}
  .bat{height:6px;border-radius:99px;background:var(--line);overflow:hidden;margin-top:4px}
  .bat i{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,#1fa855,#7ad99a)}
  .bat.mid i{background:linear-gradient(90deg,#f0b400,#ffd666)}.bat.low i{background:linear-gradient(90deg,#d93838,#ff8a8a)}
  .dc-foot{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:auto;padding-top:6px;border-top:1px dashed var(--line)}
  .dc-price small{display:block;color:var(--muted);font-size:.75rem}
  .dc-price b{font-size:1.5rem;font-weight:800;color:var(--blue);direction:ltr;display:inline-block}
  .dc-wa{display:inline-flex;align-items:center;gap:8px;background:#1fa855;color:#fff;font-weight:800;padding:11px 16px;border-radius:14px;box-shadow:0 8px 20px -8px rgba(31,168,85,.6);white-space:nowrap}
  .dc-wa svg{width:20px;height:20px}
  .dc-img.has{cursor:zoom-in}
  .dc-cnt{position:absolute;bottom:10px;left:10px;background:rgba(7,31,61,.7);color:#fff;font-size:.72rem;font-weight:700;padding:2px 9px;border-radius:999px}
  .uv{position:fixed;inset:0;z-index:96;background:rgba(5,15,30,.92);display:none;flex-direction:column;justify-content:center}
  .uv.on{display:flex}
  .uv-t{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;max-height:86vh}
  .uv-t::-webkit-scrollbar{display:none}
  .uv-t img{flex:0 0 100%;width:100%;max-height:86vh;object-fit:contain;scroll-snap-align:center}
  .uv-x{position:absolute;top:14px;left:14px;width:42px;height:42px;border-radius:50%;border:0;background:rgba(255,255,255,.9);font-size:1.5rem;cursor:pointer;color:#0a2f5c}
  .uv-n{text-align:center;color:#fff;margin-top:10px;font-size:.85rem;opacity:.8}
  .dc-wa.off{background:var(--muted);box-shadow:none;pointer-events:none}
  html[data-theme="dark"] .device-card{background:#111c2c;border-color:#22354d}
  html[data-theme="dark"] .device-card h3{color:#e4ecf6}
  html[data-theme="dark"] .dc-img{background:linear-gradient(150deg,#12304e,#1b4670)}
  html[data-theme="dark"] .dc-ph{color:#8fe3f5}
  html[data-theme="dark"] .dc-price b{color:#6cc4ff}
  html[data-theme="dark"] .cond.ex{background:#10291b;color:#7fe0a6}html[data-theme="dark"] .cond.vg{background:#12274a;color:#8fb8ff}html[data-theme="dark"] .cond.ok{background:#2e2510;color:#f2c14e}
  @media (max-width:640px){.ugrid{grid-template-columns:1fr 1fr;gap:9px}.device-card{border-radius:15px}.dc-body{padding:11px 10px 12px;gap:8px}.device-card h3{font-size:.98rem}.dc-tag{top:8px;right:8px;font-size:.68rem;padding:3px 9px}
    .dc-specs{gap:5px}.dc-specs li{padding:6px 7px;border-radius:9px}.dc-specs small{font-size:.68rem}.dc-specs b{font-size:.8rem}.dc-foot{flex-direction:column;align-items:stretch;gap:7px}.dc-price b{font-size:1.15rem}.dc-wa{justify-content:center;padding:10px 6px;font-size:.8rem;border-radius:11px;gap:6px}.dc-wa svg{width:17px;height:17px}}
  `;
  const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  const I = {
    disk: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><ellipse cx="12" cy="6" rx="8" ry="3"/><path d="M4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/></svg>',
    star: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 2l3 6 6 1-4.5 4.5L18 20l-6-3-6 3 1.5-6.5L3 9l6-1z"/></svg>',
    bat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="2" y="7" width="17" height="10" rx="2"/><path d="M22 11v2"/></svg>',
    shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 2l8 3v6c0 5-3.4 9.3-8 11-4.6-1.7-8-6-8-11V5z"/><path d="m9 12 2 2 4-4"/></svg>',
    phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M11 18h2"/></svg>',
    wa: '<svg viewBox="0 0 24 24" fill="currentColor"><use href="#i-wa"/></svg>'
  };

  const fmtPrice = d => d.price == null || d.price === "" ? "اسأل عن السعر" : typeof d.price === "number" ? (d.currency === "IQD" ? d.price.toLocaleString("en-US") + " د.ع" : "$" + d.price.toLocaleString("en-US")) : d.price;
  const card = (d, i) => {
    if (d.status) { d.reserved = d.status === "reserved"; }
    const img = d.cover || (d.img ? "/" + d.img : null);
    const msg = `مرحبا شركة الماس 👋\nأريد أحجز الجهاز المستعمل:\n${d.model}${d.storage ? " — " + d.storage : ""}\nالحالة: ${d.condition || "-"}${d.battery ? " — البطارية: " + d.battery + "%" : ""}\nالسعر: ${fmtPrice(d)}`;
    const link = `https://wa.me/${PHONE}?text=${encodeURIComponent(msg)}`;
    const b = Math.max(0, Math.min(100, Number(d.battery) || 0)), bc = b >= 85 ? "" : b >= 75 ? "mid" : "low";
    return `<article class="device-card">
      <div class="dc-img ${d.id && d.picCount ? "has" : ""}" data-u="${i}">${img ? `<img src="${esc(img)}" alt="${esc(d.model)}" loading="lazy" decoding="async">` : `<div class="dc-ph">${I.phone}</div>`}${d.picCount > 1 ? `<span class="dc-cnt">${d.picCount} صور</span>` : ""}
        <span class="dc-tag">مستعمل</span>${d.reserved ? `<div class="dc-res"><span>محجوز</span></div>` : ""}</div>
      <div class="dc-body">
        <h3>${esc(d.model)}</h3>
        <ul class="dc-specs">
          <li><small>${I.disk}السعة</small><b>${esc(d.storage)}</b></li>
          <li><small>${I.star}الحالة</small><b class="cond ${COND[d.condition] || "ok"}">${esc(d.condition)}</b></li>
          <li><small>${I.bat}البطارية</small><b>${b ? b + "%" : "—"}</b><div class="bat ${bc}"><i style="width:${b}%"></i></div></li>
          <li><small>${I.shield}الضمان</small><b>${esc(d.warranty || "بدون")}</b></li>
        </ul>
        <div class="dc-foot"><div class="dc-price"><small>السعر</small><b>${esc(fmtPrice(d))}</b></div>
          <a class="dc-wa ${d.reserved ? "off" : ""}" href="${d.reserved ? "#" : link}" target="_blank" rel="noopener">${I.wa}${d.reserved ? "محجوز" : "احجزه على واتساب"}</a></div>
      </div></article>`;
  };

  const sec = document.createElement("section");
  sec.id = "used";
  sec.innerHTML = `<div class="wrap"><div class="head"><h2>أجهزة مستعملة</h2><p>مفحوصة وبضمان، والحجز مباشرة على واتساب</p><div class="line"></div></div>
    <div class="ugrid"></div></div>`;
  const grid = sec.querySelector(".ugrid");
  const draw = () => { sec.style.display = list.length ? "" : "none"; grid.innerHTML = list.map(card).join(""); };
  draw();

  // عرض صور الجهاز كاملة
  const P = "almas-store-60fb6", K = "AIzaSyCDIVfLST2dBZhFbFih2i2G_95eYQhgadE";
  const BASE = `https://firestore.googleapis.com/v1/projects/${P}/databases/(default)/documents/usedDevices`;
  const val = v => v == null ? null : ("stringValue" in v ? v.stringValue : "integerValue" in v ? Number(v.integerValue) : "doubleValue" in v ? v.doubleValue : "booleanValue" in v ? v.booleanValue : "timestampValue" in v ? Date.parse(v.timestampValue) : "arrayValue" in v ? (v.arrayValue.values || []).map(val) : null);
  const uv = document.createElement("div"); uv.className = "uv";
  uv.innerHTML = `<button class="uv-x" aria-label="إغلاق">×</button><div class="uv-t"></div><div class="uv-n"></div>`;
  document.body.appendChild(uv);
  uv.onclick = e => { if (e.target === uv || e.target.closest(".uv-x")) { uv.classList.remove("on"); document.body.style.overflow = ""; } };
  grid.addEventListener("click", async e => {
    const box = e.target.closest(".dc-img.has"); if (!box) return;
    const d = list[Number(box.dataset.u)]; if (!d || !d.id) return;
    uv.querySelector(".uv-t").innerHTML = `<img src="${esc(d.cover)}" alt="">`; uv.querySelector(".uv-n").textContent = d.model;
    uv.classList.add("on"); document.body.style.overflow = "hidden";
    try { const j = await (await fetch(`${BASE}/${encodeURIComponent(d.id)}?mask.fieldPaths=pics&key=${K}`)).json();
      const pics = val((j.fields || {}).pics) || [];
      if (pics.length) { uv.querySelector(".uv-t").innerHTML = pics.map(p => `<img src="${esc(p)}" alt="">`).join(""); uv.querySelector(".uv-n").textContent = `${d.model} — اسحب حتى تشوف ${pics.length} صور`; } } catch {}
  });

  const MASK = ["model", "storage", "condition", "battery", "price", "currency", "warranty", "status", "cover", "picCount", "created"].map(f => "mask.fieldPaths=" + f).join("&");
  fetch(`${BASE}?pageSize=200&${MASK}&key=${K}`).then(r => r.ok ? r.json() : Promise.reject()).then(j => {
    const rows = (j.documents || []).map(x => { const f = x.fields || {}, o = { id: x.name.split("/").pop() }; for (const k in f) o[k] = val(f[k]); return o; })
      .filter(d => d.model && d.status !== "sold").sort((a, b) => (b.created || 0) - (a.created || 0));
    if (rows.length) { list = rows; draw(); }
  }).catch(() => {});
  const after = document.getElementById("products") || document.getElementById("services");
  after.parentNode.insertBefore(sec, after.nextSibling);

  const nav = document.querySelector(".links");
  if (nav) { const a = document.createElement("a"); a.href = "#used"; a.textContent = "مستعمل"; const p = nav.querySelector('a[href="#products"]'); nav.insertBefore(a, p ? p.nextSibling : nav.children[1]); }
})();
