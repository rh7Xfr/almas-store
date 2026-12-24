/* =====================================================
   موقع المحل على الخريطة — شركة الماس
   الإحداثيات تنحط من لوحة التحكم (تبويب «الموقع») وتنحفظ بـ settings/location.
   إذا ما محفوظة إحداثيات، الخريطة ما تنعرض، حتى ما يروح الزبون لمكان غلط.
   ===================================================== */
(function () {
  const box = document.querySelector("#contact .cgrid"); if (!box) return;
  const A = window.ALMAS, URL_L = `${A.API}settings/location?${A.KEY}`;
  const NAME = "شركة الماس";
  const num = f => f ? Number(f.doubleValue ?? f.integerValue) : NaN;

  fetch(URL_L).then(r => r.ok ? r.json() : null).then(j => {
    const lat = num(j && j.fields && j.fields.lat), lng = num(j && j.fields && j.fields.lng);
    if (Number.isFinite(lat) && Number.isFinite(lng)) build(lat, lng);
    const u = A.gmaps(j && j.fields && j.fields.url && j.fields.url.stringValue); if (u) button(u);
  }).catch(() => {});

  // زر «موقعنا على الخريطة» بالتواصل والفوتر، إذا المالك حط رابط المحل باللوحة
  function button(u) {
    const mk = cls => { const e = document.createElement("a"); e.href = u; e.target = "_blank"; e.rel = "noopener"; e.className = cls; e.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/></svg><span>موقعنا على الخريطة</span>'; return e; };
    const st = document.createElement("style"); st.textContent = ".gm-c{display:flex;align-items:center;justify-content:center;gap:9px;width:fit-content;min-height:50px;margin:18px auto 0;padding:0 26px;border-radius:999px;background:#fff;color:#0a2f5c;font-weight:800;text-decoration:none}.gm-c:hover{background:#e8f6fb}.gm-f{display:inline-flex;align-items:center;gap:6px;padding:10px;color:#fff;font-weight:700;text-decoration:underline;text-underline-offset:4px;vertical-align:middle}.gm-c:focus-visible,.gm-f:focus-visible{outline:3px solid var(--cyan);outline-offset:2px}"; document.head.appendChild(st);
    box.after(mk("gm-c")); const f = document.querySelector("footer > div"); if (f) f.append(" ", mk("gm-f"));
  }

  function build(lat, lng) {
    const at = lat + "," + lng, android = /Android/i.test(navigator.userAgent);
    window.ALMAS_LOC = { lat, lng }; window.dispatchEvent(new Event("almas:loc"));
    const css = `
    .mp{position:relative;scroll-margin-top:84px;max-width:860px;margin:20px auto 0;display:grid;grid-template-columns:1.5fr 1fr;border-radius:20px;overflow:hidden;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.18)}
    .mp iframe{display:block;width:100%;height:250px;border:0;background:rgba(255,255,255,.08);pointer-events:none}
    .mp-i{display:flex;flex-direction:column;justify-content:center;gap:6px;padding:20px;color:#fff}
    .mp-i b{font-size:1.1rem}
    .mp-i p{color:rgba(255,255,255,.85);line-height:1.7;font-size:.95rem}
    .mp-hit{position:absolute;inset:0;z-index:1;width:100%;height:100%;border:0;border-radius:20px;background:transparent;cursor:pointer}
    .mp:hover{border-color:rgba(255,255,255,.55)}
    .mp-i small{color:#8fe3f5;font-weight:700;font-size:.9rem;line-height:1.7}
    #c-addr.mp-a{cursor:pointer}#c-addr.mp-a:hover{background:rgba(255,255,255,.14)}
    .mp-o svg{flex:none;width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}
    .mp-hit:focus-visible,#c-addr.mp-a:focus-visible,.mp-o:focus-visible,.mp-x:focus-visible{outline:3px solid var(--cyan);outline-offset:2px}
    .mp-d{margin:auto;width:min(400px,calc(100vw - 24px));padding:0;border:1px solid var(--line);border-radius:20px;background:var(--card);color:var(--text)}
    .mp-b{padding:18px}
    .mp-d::backdrop{background:rgba(5,15,30,.6)}
    .mp-h{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px}
    .mp-h h3{font-size:1.1rem;color:var(--navy)}
    .mp-x{flex:none;width:44px;height:44px;border:0;border-radius:12px;background:var(--bg);color:inherit;font-size:1.4rem;line-height:1;cursor:pointer}
    .mp-o{display:flex;align-items:center;gap:12px;width:100%;min-height:54px;margin-top:8px;padding:8px 14px;border:1.5px solid var(--line);border-radius:14px;background:transparent;color:inherit;font:inherit;font-weight:700;text-align:start;text-decoration:none;cursor:pointer}
    .mp-o svg{color:var(--blue)}
    .mp-o small{display:block;font-weight:500;color:var(--muted);font-size:.8rem}
    .mp-o:hover{border-color:var(--blue)}
    html[data-theme="dark"] .mp-h h3{color:#e4ecf6}
    html[data-theme="dark"] .mp-o svg{color:#8fe3f5}
    @media(max-width:700px){.mp{grid-template-columns:1fr}.mp iframe{height:210px}.mp-i{padding:16px}
      .mp-d{margin:auto auto 12px}}`;
    const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

    const PIN = '<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/>';
    const svg = p => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
    const m = document.createElement("div"); m.className = "mp"; m.id = "shop-map";
    m.innerHTML = `<iframe title="موقع ${NAME} على الخريطة" src="https://maps.google.com/maps?q=${at}&z=16&hl=ar&output=embed" loading="lazy" referrerpolicy="no-referrer-when-downgrade" tabindex="-1"></iframe>
      <div class="mp-i"><b>موقع المحل</b><p></p><small>اضغط على الخريطة، واختار البرنامج اللي تفتحها بيه</small></div>
      <button type="button" class="mp-hit" aria-label="افتح موقع المحل بالخرائط"></button>`;
    m.querySelector("p").textContent = (document.getElementById("c-addr-t") || {}).textContent || "";
    box.after(m);

    // نافذة اختيار البرنامج
    const opts = [
      ["خرائط Google", "", `https://www.google.com/maps/search/?api=1&query=${at}`, PIN],
      ["Waze", "", `https://www.waze.com/ul?ll=${at}&navigate=yes`, '<path d="M3 11l18-8-8 18-2-8z"/>'],
      android ? ["برنامج ثاني بتلفونك", "يطلعلك كل برامج الخرائط اللي عندك", `geo:${at}?q=${at}(${encodeURIComponent(NAME)})`, '<rect x="4" y="4" width="6" height="6" rx="1.5"/><rect x="14" y="4" width="6" height="6" rx="1.5"/><rect x="4" y="14" width="6" height="6" rx="1.5"/><rect x="14" y="14" width="6" height="6" rx="1.5"/>']
        : ["خرائط Apple", "", `https://maps.apple.com/?ll=${at}&q=${encodeURIComponent(NAME)}`, '<path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/>']];
    const d = document.createElement("dialog"); d.className = "mp-d"; d.setAttribute("aria-labelledby", "mp-t");
    d.innerHTML = `<div class="mp-b"><div class="mp-h"><h3 id="mp-t">بيا برنامج تفتح الموقع؟</h3><button type="button" class="mp-x" aria-label="إغلاق">×</button></div>`
      + opts.map(([t, s, u, i]) => `<a class="mp-o" href="${u}"${u.startsWith("geo:") ? "" : ' target="_blank" rel="noopener"'}>${svg(i)}<span>${t}${s ? `<small>${s}</small>` : ""}</span></a>`).join("")
      + `<button type="button" class="mp-o mp-c">${svg('<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/>')}<span><span class="mp-ct">نسخ الإحداثيات</span><small dir="ltr" style="text-align:end">${lat}, ${lng}</small></span></button></div>`;
    document.body.appendChild(d);
    // الضغط على الخريطة أو على مربع العنوان يطلّع الاختيار
    m.querySelector(".mp-hit").onclick = () => d.showModal();
    const a = document.getElementById("c-addr");
    if (a) { a.classList.add("mp-a"); a.tabIndex = 0; a.setAttribute("role", "button"); a.onclick = () => d.showModal();
      a.onkeydown = e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); d.showModal(); } }; }
    d.onclick = async e => {
      const c = e.target.closest(".mp-c");
      if (c) { const t = c.querySelector(".mp-ct"); try { await navigator.clipboard.writeText(`${lat}, ${lng}`); t.textContent = "انتسخت ✓"; } catch { t.textContent = "انسخها من هنا:"; } setTimeout(() => t.textContent = "نسخ الإحداثيات", 2500); return; }
      if (e.target === d || e.target.closest(".mp-x") || e.target.closest("a.mp-o")) d.close();
    };
  }
})();
