/* =====================================================
   أعمالنا: صور قبل وبعد — شركة الماس (22-12-2026)
   الأعمال تنضاف من لوحة التحكم (قسم «أعمالنا»). إذا ماكو شي منشور، القسم ما ينعرض أبداً.
   works/{id}: صور صغيرة للقائمة.   worksFull/{id}: الصور الكبيرة، تتحمل من يفتح الزبون الشغل بس.
   ===================================================== */
(function () {
  const PHONE = "9647722390495", ROOT = "projects/almas-store-60fb6/databases/(default)/documents";
  const API = "https://firestore.googleapis.com/v1/" + ROOT, KEY = "key=AIzaSyCDIVfLST2dBZhFbFih2i2G_95eYQhgadE";
  const after = document.getElementById("repair"); if (!after) return;
  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const str = f => (f && f.stringValue) || "", pic = f => /^data:image\/(webp|jpeg|png);base64,[\w+/=]+$/.test(str(f)) ? str(f) : "";
  const FIRST = 6;
  let sec, grid, more, kind = "", list = [], busy = 0;

  fetch(`${API}/settings/works?${KEY}`).then(r => r.ok ? r.json() : Promise.reject()).then(j => {
    const f = j.fields || {}, n = Number(f.n && f.n.integerValue) || 0, kinds = ((f.kinds && f.kinds.arrayValue && f.kinds.arrayValue.values) || []).map(str).filter(Boolean);
    if (n) build(n, kinds);
  }).catch(() => {});

  const css = `
  #works{scroll-margin-top:70px}
  .wk-f{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin:-14px 0 26px}
  .wk-f button{min-height:42px;padding:0 18px;border:1.5px solid var(--line);border-radius:999px;background:var(--card);color:var(--text);font:inherit;font-weight:700;cursor:pointer}
  .wk-f button[aria-pressed=true]{background:var(--blue);border-color:var(--blue);color:#fff}
  .wk-g{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,348px));justify-content:center;gap:22px 18px}
  .wk{min-width:0}
  .wk-s{aspect-ratio:1;border-radius:20px;background:var(--line);opacity:.6}
  .wk-c{position:relative;overflow:hidden;aspect-ratio:1;border-radius:20px;background:var(--ice);--x:50%;touch-action:pan-y;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
  .wk .wk-c{cursor:pointer}
  .wk-c.two{cursor:ew-resize!important}
  .wk-c img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;pointer-events:none}
  .wk-c .b{clip-path:inset(0 0 0 var(--x))}
  .wk-h{position:absolute;top:0;bottom:0;left:var(--x);width:44px;margin-left:-22px;cursor:ew-resize;outline:0}
  .wk-h::before{content:"";position:absolute;top:0;bottom:0;left:50%;width:3px;margin-left:-1.5px;background:#fff;box-shadow:0 0 6px rgba(0,0,0,.35)}
  .wk-h svg{position:absolute;top:50%;left:0;width:44px;height:44px;margin-top:-22px;padding:10px;border-radius:50%;background:#fff;color:#0a2f5c;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round;box-shadow:0 3px 12px rgba(0,0,0,.35)}
  .wk-h:focus-visible svg{outline:3px solid var(--cyan);outline-offset:3px}
  .wk-l{position:absolute;top:12px;padding:2px 14px;border-radius:999px;background:rgba(6,22,43,.78);color:#fff;font-weight:700;font-size:.88rem;pointer-events:none;transition:opacity .15s}
  .wk-l.r{right:12px}.wk-l.l{left:12px}.wk-l.off{opacity:0}
  .wk-t{display:flex;align-items:flex-start;gap:10px;padding:12px 4px 0}
  .wk-t div{flex:1;min-width:0}
  .wk-t b{display:block;color:var(--navy);font-size:1.08rem;font-weight:800;line-height:1.5;overflow-wrap:anywhere}
  .wk-t small{color:var(--muted);font-size:.92rem}
  .wk-o{flex:none;min-height:42px;padding:0 16px;border:1.5px solid var(--line);border-radius:12px;background:var(--card);color:var(--blue);font:inherit;font-weight:800;cursor:pointer}
  .wk-m{display:flex;justify-content:center;margin-top:26px}
  .wk-m[hidden]{display:none}
  .wk-m button{min-height:46px;padding:0 26px;border:1.5px solid var(--line);border-radius:12px;background:var(--card);color:var(--blue);font:inherit;font-weight:800;cursor:pointer}
  .wk-m button:disabled{opacity:.6}
  .wk-d{margin:auto;width:min(720px,calc(100vw - 24px));max-height:calc(100dvh - 24px);padding:0;border:1px solid var(--line);border-radius:22px;background:var(--card);color:var(--text);overflow:auto}
  .wk-d::backdrop{background:rgba(4,12,24,.78)}
  .wk-dh{display:flex;align-items:center;gap:12px;padding:14px 18px}
  .wk-dh h3{flex:1;min-width:0;font-size:1.2rem;line-height:1.5;color:var(--navy);overflow-wrap:anywhere}
  .wk-x{flex:none;width:42px;height:42px;border:0;border-radius:50%;background:var(--bg);color:var(--text);font-size:1.5rem;line-height:1;cursor:pointer}
  .wk-d .wk-c{border-radius:0;margin:0 auto;max-width:100%}
  .wk-dt{padding:14px 18px 18px}
  .wk-dt p{white-space:pre-line;overflow-wrap:anywhere;line-height:1.85}
  .wk-dt small{color:var(--muted);font-size:.95rem}
  .wk-w{display:flex;align-items:center;justify-content:center;gap:8px;min-height:50px;margin-top:14px;border-radius:14px;background:#157f43;color:#fff;font-weight:800}
  .wk-w svg{width:21px;height:21px}
  .wk-f button:focus-visible,.wk-o:focus-visible,.wk-m button:focus-visible,.wk-x:focus-visible,.wk-w:focus-visible{outline:3px solid var(--cyan);outline-offset:2px}
  html[data-theme="dark"] .wk-t b,html[data-theme="dark"] .wk-dh h3{color:#e4ecf6}
  html[data-theme="dark"] .wk-o,html[data-theme="dark"] .wk-m button{color:#8fe3f5}`;

  function build(n, kinds) {
    const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
    sec = document.createElement("section"); sec.id = "works";
    sec.innerHTML = `<div class="wrap"><div class="head"><h2>أعمالنا</h2><p>صور حقيقية من شغلنا بالمحل<span class="wk-hint"></span></p><div class="line"></div></div>
      ${kinds.length > 1 ? `<div class="wk-f"><button type="button" data-k="" aria-pressed="true">الكل</button>${kinds.map(k => `<button type="button" data-k="${esc(k)}" aria-pressed="false">${esc(k)}</button>`).join("")}</div>` : ""}
      <div class="wk-g">${'<div class="wk-s"></div>'.repeat(Math.min(n, FIRST))}</div><div class="wk-m" hidden><button type="button">شوف أكثر</button></div></div>`;
    after.after(sec); grid = sec.querySelector(".wk-g"); more = sec.querySelector(".wk-m");
    const nav = document.querySelector("nav.links"), at = nav && nav.querySelector('a[href="#repair"]');
    if (at) { const a = document.createElement("a"); a.href = "#works"; a.textContent = "أعمالنا"; at.after(a); }
    // الصور تتحمل من يقترب الزبون من القسم، حتى الصفحة تبقى سريعة
    const go = () => { ob.disconnect(); load(true); }, ob = new IntersectionObserver(e => { if (e.some(x => x.isIntersecting)) go(); }, { rootMargin: "900px 0px" });
    ob.observe(sec); if (location.hash === "#works") sec.scrollIntoView();
    more.firstChild.onclick = () => load(false);
    const fl = sec.querySelector(".wk-f"); if (fl) fl.onclick = e => { const b = e.target.closest("button"); if (!b || b.dataset.k === kind) return; kind = b.dataset.k; fl.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b)); ob.disconnect(); load(true); };
    grid.onclick = e => { const b = e.target.closest(".wk-o"); if (b) view(list[+b.closest(".wk").dataset.i]); };
  }

  async function load(fresh) {
    const me = ++busy, eq = (f, v) => ({ fieldFilter: { field: { fieldPath: f }, op: "EQUAL", value: v } }), w = [eq("on", { booleanValue: true })]; if (kind) w.push(eq("kind", { stringValue: kind }));
    const last = !fresh && list.length ? list[list.length - 1].id : ""; more.firstChild.disabled = true;
    try {
      const r = await fetch(`${API}:runQuery?${KEY}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ structuredQuery: {
        select: { fields: ["title", "kind", "note", "sb", "sa"].map(fieldPath => ({ fieldPath })) }, from: [{ collectionId: "works" }], where: w.length > 1 ? { compositeFilter: { op: "AND", filters: w } } : w[0],
        orderBy: [{ field: { fieldPath: "__name__" }, direction: "ASCENDING" }], ...(last ? { startAt: { values: [{ referenceValue: `${ROOT}/works/${last}` }], before: false } } : {}), limit: FIRST + 1 } }) });
      if (!r.ok) throw 0; const rows = (await r.json()).filter(x => x.document); if (me !== busy) return;
      const got = rows.slice(0, FIRST).map(x => { const f = x.document.fields || {}; return { id: x.document.name.split("/").pop(), title: str(f.title), kind: str(f.kind), note: str(f.note), b: pic(f.sb), a: pic(f.sa) }; });
      if (fresh) { list = []; grid.innerHTML = ""; }
      got.forEach(o => { if (!o.a) return; const i = list.push(o) - 1, el = document.createElement("article"); el.className = "wk"; el.dataset.i = i;
        el.innerHTML = `${cmp(o)}<div class="wk-t"><div><b>${esc(o.title)}</b><small>${esc(o.kind)}</small></div><button type="button" class="wk-o" aria-label="تفاصيل ${esc(o.title)}">كبّرها</button></div>`; grid.appendChild(el); wire(el.querySelector(".wk-c"), () => view(o)); });
      if (list.some(o => o.b)) sec.querySelector(".wk-hint").textContent = ". حرّك الخط حتى تشوف قبل وبعد.";
      more.hidden = rows.length <= FIRST;
      if (!list.length && !kind) { sec.remove(); document.querySelector('nav.links a[href="#works"]')?.remove(); }
      else if (!list.length) grid.innerHTML = `<p style="grid-column:1/-1;text-align:center;color:var(--muted)">ماكو صور بهذا النوع هسه.</p>`;
    } catch { if (me === busy && fresh) grid.innerHTML = `<p style="grid-column:1/-1;text-align:center;color:var(--muted)">ما تحمّلت الصور. تأكد من الإنترنت وحدّث الصفحة.</p>`; }
    if (me === busy) more.firstChild.disabled = false;
  }

  // «قبل» على اليمين و«بعد» على اليسار، مثل ما نقرا
  const cmp = o => `<div class="wk-c ${o.b ? "two" : ""}"><img class="a" src="${o.a}" alt="${esc(o.title)}${o.b ? "، بعد الشغل" : ""}" draggable="false">${o.b ? `<img class="b" src="${o.b}" alt="${esc(o.title)}، قبل الشغل" draggable="false"><span class="wk-l r">قبل</span><span class="wk-l l">بعد</span><div class="wk-h" role="slider" tabindex="0" aria-label="حرّك حتى تقارن قبل وبعد" aria-valuemin="0" aria-valuemax="100" aria-valuenow="50"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 7l-5 5 5 5M16 7l5 5-5 5"/></svg></div>` : ""}</div>`;
  function wire(c, tap) {
    const h = c.querySelector(".wk-h"); let x = 50, from = null, drag = false;
    const set = v => { x = Math.max(0, Math.min(100, v)); c.style.setProperty("--x", x + "%"); if (h) { h.setAttribute("aria-valuenow", Math.round(100 - x)); c.querySelector(".r").classList.toggle("off", x > 80); c.querySelector(".l").classList.toggle("off", x < 20); } };
    if (h) {
      c.onpointerdown = e => { if (e.button) return; from = e.clientX; drag = !!e.target.closest(".wk-h"); };
      c.onpointermove = e => { if (from == null) return; if (!drag && Math.abs(e.clientX - from) < 5) return; if (!c.hasPointerCapture(e.pointerId)) c.setPointerCapture(e.pointerId); drag = "moved"; const r = c.getBoundingClientRect(); set((e.clientX - r.left) / r.width * 100); };
      c.onpointerup = c.onpointercancel = () => { from = null; };
      h.onkeydown = e => { const d = { ArrowLeft: -5, ArrowRight: 5, Home: -100, End: 100 }[e.key]; if (d) { e.preventDefault(); set(x + d); } };
    }
    if (tap) c.onclick = () => { if (drag === "moved" || drag === true) { drag = false; return; } tap(); };
  }

  function view(o) {
    const d = document.createElement("dialog"); d.className = "wk-d"; d.setAttribute("aria-labelledby", "wk-dt");
    d.innerHTML = `<div class="wk-dh"><h3 id="wk-dt">${esc(o.title)}</h3><button type="button" class="wk-x" aria-label="إغلاق">×</button></div>${cmp(o)}
      <div class="wk-dt"><small>${esc(o.kind)}</small>${o.note ? `<p>${esc(o.note)}</p>` : ""}<a class="wk-w" target="_blank" rel="noopener" href="https://wa.me/${PHONE}?text=${encodeURIComponent(`مرحبا شركة الماس 👋\nشفت شغلكم «${o.title}» بالموقع وأريد مثله.`)}"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><use href="#i-wa"/></svg>أريد مثل هذا الشغل</a></div>`;
    document.body.appendChild(d); const c = d.querySelector(".wk-c"), ai = c.querySelector(".a"), bi = c.querySelector(".b");
    const fit = () => { if (!ai.naturalWidth) return; const r = ai.naturalWidth / ai.naturalHeight; c.style.aspectRatio = r; c.style.width = `min(100%, calc((100dvh - 250px) * ${r.toFixed(3)}))`; };
    ai.complete ? fit() : ai.onload = fit; wire(c);
    d.onclick = e => { if (e.target === d || e.target.closest(".wk-x")) d.close(); }; d.onclose = () => d.remove(); d.showModal(); d.querySelector(".wk-x").focus();
    fetch(`${API}/worksFull/${encodeURIComponent(o.id)}?${KEY}`).then(r => r.ok ? r.json() : Promise.reject()).then(j => { const f = j.fields || {}, a = pic(f.a), b = pic(f.b); if (a) ai.src = a; if (b && bi) bi.src = b; }).catch(() => {});
  }
})();
