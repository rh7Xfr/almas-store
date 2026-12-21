/* =====================================================
   عروض الأسبوع — شركة الماس
   العروض تنضاف من لوحة التحكم (تبويب «العروض»).
   العرض يختفي وحده لما يخلص وقته أو يتوقف من اللوحة.
   ===================================================== */
(function () {
  const PHONE = "9647722390495";
  const P = "almas-store-60fb6", K = "AIzaSyCDIVfLST2dBZhFbFih2i2G_95eYQhgadE";
  const BASE = `https://firestore.googleapis.com/v1/projects/${P}/databases/(default)/documents/offers`;
  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const val = v => v == null ? null : ("stringValue" in v ? v.stringValue : "integerValue" in v ? Number(v.integerValue) : "doubleValue" in v ? v.doubleValue : "booleanValue" in v ? v.booleanValue : "timestampValue" in v ? Date.parse(v.timestampValue) : null);

  const css = `
  .promo{display:none;align-items:center;justify-content:center;gap:10px;flex-wrap:wrap;padding:8px 16px;background:linear-gradient(90deg,#ff3b5c,#ff7a3d);color:#fff;font-weight:700;font-size:.9rem;text-align:center}
  .promo.on{display:flex}
  .promo .pb{background:rgba(0,0,0,.22);padding:1px 10px;border-radius:999px;font-size:.78rem}
  .promo .pt{font-variant-numeric:tabular-nums;background:rgba(0,0,0,.18);padding:1px 10px;border-radius:8px;font-weight:800}
  .promo a{background:#fff;color:#d92a4a;padding:3px 14px;border-radius:999px;font-size:.82rem;font-weight:800}
  #offers{background:linear-gradient(180deg,rgba(255,59,92,.06),transparent 60%)}
  #offers .head h2::before{content:"🔥 "}
  .ogrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:18px}
  .ocard{position:relative;background:var(--card,#fff);border:1px solid var(--line);border-radius:20px;overflow:hidden;box-shadow:var(--shadow);display:flex;flex-direction:column;transition:transform .2s,box-shadow .2s}
  .ocard:hover{transform:translateY(-4px);box-shadow:0 18px 40px -18px rgba(217,42,74,.4)}
  .o-img{position:relative;aspect-ratio:4/3;background:linear-gradient(150deg,#fff1f3,#ffd9df);display:grid;place-items:center;overflow:hidden}
  .o-img img{width:100%;height:100%;object-fit:cover}
  .o-ph{font-size:3.4rem;position:relative}
  .o-ph::before{content:"";position:absolute;inset:-40px;background:url(/logo-256.webp) center/contain no-repeat;opacity:.12}
  .o-off{position:absolute;top:12px;left:12px;background:#ff3b5c;color:#fff;font-weight:900;font-size:1rem;padding:4px 12px;border-radius:12px;box-shadow:0 6px 16px -6px rgba(255,59,92,.8)}
  .o-body{padding:16px 18px 18px;display:flex;flex-direction:column;gap:10px;flex:1}
  .ocard h3{font-size:1.15rem;color:var(--navy);font-weight:800;line-height:1.5}
  .o-desc{color:var(--muted);font-size:.9rem}
  .o-prices{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap}
  .o-new{font-size:1.55rem;font-weight:900;color:#e0284a}
  .o-old{color:var(--muted);text-decoration:line-through;font-weight:600}
  .o-time{display:flex;align-items:center;gap:8px;background:var(--bg);border:1px dashed var(--line);border-radius:12px;padding:8px 10px;font-size:.85rem;color:var(--muted)}
  .o-time b{color:var(--navy);font-variant-numeric:tabular-nums;font-size:.95rem}
  .o-time.soon b{color:#e0284a}
  .o-wa{margin-top:auto;display:flex;align-items:center;justify-content:center;gap:8px;background:#1fa855;color:#fff;font-weight:800;padding:12px 16px;border-radius:14px;box-shadow:0 8px 20px -8px rgba(31,168,85,.6)}
  .o-wa svg{width:20px;height:20px}
  html[data-theme="dark"] #offers{background:linear-gradient(180deg,rgba(255,59,92,.08),transparent 60%)}
  html[data-theme="dark"] .ocard{background:#111c2c;border-color:#22354d}
  html[data-theme="dark"] .ocard h3,html[data-theme="dark"] .o-time b{color:#e4ecf6}
  html[data-theme="dark"] .o-img{background:linear-gradient(150deg,#2a1420,#3d1a2a)}
  html[data-theme="dark"] .o-new,html[data-theme="dark"] .o-time.soon b{color:#ff6b84}
  `;
  const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  const money = (n, cur) => n == null ? "" : cur === "IQD" ? Number(n).toLocaleString("en-US") + " د.ع" : "$" + Number(n).toLocaleString("en-US");
  const pct = o => o.oldPrice && o.newPrice != null && o.oldPrice > o.newPrice ? Math.round((1 - o.newPrice / o.oldPrice) * 100) : 0;
  const left = ms => {
    if (ms <= 0) return "انتهى";
    const s = Math.floor(ms / 1000), d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60), x = s % 60;
    const p = n => String(n).padStart(2, "0");
    return (d ? (d === 1 ? "يوم و " : d === 2 ? "يومين و " : d + (d < 11 ? " أيام و " : " يوم و ")) : "") + `<bdi>${p(h)}:${p(m)}:${p(x)}</bdi>`;
  };
  const WA = '<svg viewBox="0 0 24 24" fill="currentColor"><use href="#i-wa"/></svg>';

  let offers = [];
  const sec = document.createElement("section");
  sec.id = "offers"; sec.style.display = "none";
  sec.innerHTML = `<div class="wrap"><div class="head"><h2>عروض الأسبوع</h2><p>عروض لفترة محدودة، الحق عليها قبل لا تخلص</p><div class="line"></div></div><div class="ogrid"></div></div>`;
  const grid = sec.querySelector(".ogrid");
  const anchor = document.getElementById("products") || document.getElementById("services");
  anchor.parentNode.insertBefore(sec, anchor);

  const bar = document.createElement("div"); bar.className = "promo";
  const top = document.querySelector(".topbar");
  (top || document.body.firstElementChild).insertAdjacentElement(top ? "afterend" : "beforebegin", bar);

  let navA = null;
  const card = o => {
    const off = pct(o);
    const msg = `مرحبا شركة الماس 👋\nأريد عرض: ${o.title}\nالسعر: ${money(o.newPrice, o.currency)}`;
    return `<article class="ocard">
      <div class="o-img">${o.cover ? `<img src="${esc(o.cover)}" alt="${esc(o.title)}" loading="lazy" decoding="async">` : `<div class="o-ph">🔥</div>`}${off ? `<span class="o-off">خصم ${off}%</span>` : ""}</div>
      <div class="o-body">
        <h3>${esc(o.title)}</h3>${o.desc ? `<p class="o-desc">${esc(o.desc)}</p>` : ""}
        <div class="o-prices">${o.newPrice != null ? `<span class="o-new">${money(o.newPrice, o.currency)}</span>` : ""}${o.oldPrice ? `<span class="o-old">${money(o.oldPrice, o.currency)}</span>` : ""}</div>
        <div class="o-time" data-end="${o.ends}">⏱ ينتهي بعد <b>${left(o.ends - Date.now())}</b></div>
        <a class="o-wa" href="https://wa.me/${PHONE}?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">${WA}اطلبه على واتساب</a>
      </div></article>`;
  };

  const draw = () => {
    const now = Date.now();
    offers = offers.filter(o => o.ends > now);
    sec.style.display = offers.length ? "" : "none";
    grid.innerHTML = offers.map(card).join("");
    if (offers.length) {
      const o = offers[0], off = pct(o);
      bar.innerHTML = `<span class="pb">عرض الأسبوع</span><span>${esc(o.title)}${o.newPrice != null ? " بـ " + money(o.newPrice, o.currency) : ""}${off ? ` (خصم ${off}%)` : ""}</span><span class="pt" data-end="${o.ends}">${left(o.ends - now)}</span><a href="#offers">شوف العروض</a>`;
      bar.classList.add("on");
      const nav = document.querySelector(".links");
      if (nav && !navA) { navA = document.createElement("a"); navA.href = "#offers"; navA.textContent = "العروض"; navA.style.color = "#e0284a"; nav.insertBefore(navA, nav.querySelector('a[href="#products"]') || nav.children[1]); }
    } else {
      bar.classList.remove("on");
      if (navA) { navA.remove(); navA = null; }
    }
  };

  setInterval(() => {
    const now = Date.now(); let expired = false;
    document.querySelectorAll("[data-end]").forEach(el => {
      const ms = Number(el.dataset.end) - now; if (ms <= 0) expired = true;
      const t = left(ms), b = el.querySelector("b");
      if (b) { b.innerHTML = t; el.classList.toggle("soon", ms < 86400000); } else el.innerHTML = t;
    });
    if (expired) draw();
  }, 1000);

  const MASK = ["title", "desc", "oldPrice", "newPrice", "currency", "ends", "active", "cover"].map(f => "mask.fieldPaths=" + f).join("&");
  fetch(`${BASE}?pageSize=100&${MASK}&key=${K}`).then(r => r.ok ? r.json() : Promise.reject()).then(j => {
    offers = (j.documents || []).map(x => { const f = x.fields || {}, o = { id: x.name.split("/").pop() }; for (const k in f) o[k] = val(f[k]); return o; })
      .filter(o => o.title && o.active !== false && o.ends > Date.now()).sort((a, b) => a.ends - b.ends);
    draw();
  }).catch(() => {});

  // للتجربة محلياً
  window.ALMAS_OFFERS = list => { offers = list.filter(o => o.active !== false).sort((a, b) => a.ends - b.ends); draw(); };
})();
