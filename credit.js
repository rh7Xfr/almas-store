/* =====================================================
   رصيد وبطاقات — شركة الماس
   الفئات والأسعار تنعدل من لوحة التحكم (تبويب «الرصيد») وتنحفظ بـ settings/credit.
   إذا ماكو فئات محفوظة، القسم يعرض الشركات ويا زر سؤال على واتساب.
   ===================================================== */
(function () {
  const PHONE = "9647722390495";
  const URL = "https://firestore.googleapis.com/v1/projects/almas-store-60fb6/databases/(default)/documents/settings/credit?key=AIzaSyCDIVfLST2dBZhFbFih2i2G_95eYQhgadE";
  const COS = [{ id: "asiacell", name: "آسياسيل" }, { id: "zain", name: "زين" }, { id: "korek", name: "كورك" }];
  const n = x => Number(x).toLocaleString("en-US");
  const int = f => f ? ("integerValue" in f ? Number(f.integerValue) : "doubleValue" in f ? f.doubleValue : null) : null;
  const wa = m => `https://wa.me/${PHONE}?text=${encodeURIComponent(m)}`;
  const msg = (co, c) => `مرحبا شركة الماس 👋\nأريد بطاقة رصيد:\nالشركة: ${co.name}\nالفئة: ${n(c.amount)}${c.price != null ? `\nالسعر: ${n(c.price)} د.ع` : "\nشكد سعرها؟"}`;
  const ask = co => `مرحبا شركة الماس 👋\nأريد رصيد ${co.name}، شنو الفئات المتوفرة وشكد أسعارها؟`;

  // متاح للمساعد الآلي هم
  const S = window.ALMAS_CREDIT = { COS, saved: false, cards: {}, wa, msg, ask };
  S.ready = fetch(URL).then(r => r.ok ? r.json() : null).then(j => {
    const m = j?.fields?.cards?.mapValue?.fields;
    if (!m) return;
    S.saved = true;
    COS.forEach(co => {
      S.cards[co.id] = (m[co.id]?.arrayValue?.values || []).map(v => v.mapValue?.fields || {})
        .map(f => ({ amount: int(f.amount), price: int(f.price), on: f.on ? f.on.booleanValue : true }))
        .filter(c => c.amount && c.on).sort((a, b) => a.amount - b.amount);
    });
  }).catch(() => {});

  if (!document.getElementById("services")) return;

  const css = `
  #credit{scroll-margin-top:70px}
  .cr-tabs{display:none}
  .cr-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:18px;align-items:start}
  .cr-co{--c:#c8102e;background:var(--card);border:1px solid var(--line);border-radius:20px;overflow:hidden;box-shadow:var(--shadow)}
  .cr-co.zain{--c:#5b2a86}.cr-co.korek{--c:#0b5fae}
  .cr-h{display:flex;align-items:center;gap:12px;padding:14px 18px;background:var(--c);color:#fff}
  .cr-h svg{width:30px;height:30px;flex:none}
  .cr-h b{font-size:1.25rem;font-weight:800}
  .cr-h small{margin-inline-start:auto;font-size:.8rem;opacity:.9}
  .cr-l{list-style:none;padding:4px 16px}
  .cr-l li{display:flex;align-items:center;gap:10px;padding:11px 0;border-bottom:1px solid var(--line)}
  .cr-l li:last-child{border-bottom:0}
  .cr-a{flex:1;min-width:0;line-height:1.35}
  .cr-a b{display:block;font-size:1.15rem;font-weight:800;color:var(--navy);font-variant-numeric:tabular-nums}
  .cr-a span{font-size:.85rem;color:var(--muted)}
  .cr-a span i{font-style:normal;font-weight:800;color:var(--blue)}
  .cr-b{flex:none;display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:0 14px;border-radius:12px;background:var(--wa);color:#fff;font-weight:800;font-size:.92rem}
  .cr-b svg{width:18px;height:18px}
  .cr-b:focus-visible,.cr-tabs button:focus-visible{outline:3px solid var(--cyan);outline-offset:2px}
  .cr-e{padding:18px;text-align:center}
  .cr-e p{color:var(--muted);font-size:.92rem;margin-bottom:12px}
  .cr-n{text-align:center;color:var(--muted);font-size:.9rem;margin-top:18px}
  .cr-n a{color:var(--blue);font-weight:800}
  html[data-theme="dark"] .cr-a b{color:#e4ecf6}
  html[data-theme="dark"] .cr-a span i,html[data-theme="dark"] .cr-n a{color:#6cc4ff}
  @media (max-width:860px){
    .cr-tabs{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;max-width:460px;margin:0 auto 14px}
    .cr-tabs button{min-height:46px;border:1.5px solid var(--line);background:var(--card);color:var(--text);border-radius:12px;font:inherit;font-weight:800;cursor:pointer}
    .cr-tabs button[aria-selected="true"]{background:var(--c);border-color:var(--c);color:#fff}
    .cr-tabs .asiacell{--c:#c8102e}.cr-tabs .zain{--c:#5b2a86}.cr-tabs .korek{--c:#0b5fae}
    .cr-grid{grid-template-columns:1fr;max-width:460px;margin:0 auto}
    .cr-co:not(.sel){display:none}
  }`;
  const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  const WA = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><use href="#i-wa"/></svg>';
  const SIM = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 2h7l5 5v13a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z"/><rect x="8.5" y="11" width="7" height="7" rx="1.5"/><path d="M12 11v7M8.5 14.5h7"/></svg>';
  const sec = document.createElement("section");
  sec.id = "credit";
  sec.innerHTML = `<div class="wrap"><div class="head"><h2>رصيد وبطاقات</h2><p>اختار الشركة والفئة، والطلب يوصلنا جاهز على واتساب</p><div class="line"></div></div>
    <div class="cr-tabs" role="tablist" aria-label="شركة الاتصال">${COS.map((c, i) => `<button type="button" role="tab" class="${c.id}" data-co="${c.id}" aria-selected="${!i}">${c.name}</button>`).join("")}</div>
    <div class="cr-grid"></div>
    <p class="cr-n">تريد تعبئة مباشرة على رقمك؟ <a href="#order" class="cr-dir">اكتب رقمك والفئة هنا ←</a></p></div>`;
  const grid = sec.querySelector(".cr-grid"), tabs = sec.querySelector(".cr-tabs");
  let sel = COS[0].id;

  const card = co => {
    const list = S.cards[co.id] || [];
    const body = list.length
      ? `<ul class="cr-l">${list.map(c => `<li><div class="cr-a"><b>${n(c.amount)}</b><span>${c.price != null ? `السعر <i>${n(c.price)} د.ع</i>` : "اسأل عن السعر"}</span></div>
          <a class="cr-b" href="${wa(msg(co, c))}" target="_blank" rel="noopener" aria-label="اطلب بطاقة ${co.name} فئة ${n(c.amount)} على واتساب">${WA}اطلبها</a></li>`).join("")}</ul>`
      : `<div class="cr-e"><p>${S.saved ? "حالياً ماكو فئات متوفرة، راسلنا ونخبرك أول ما تتوفر." : "راسلنا ونگلك الفئات المتوفرة وأسعارها."}</p><a class="cr-b" href="${wa(ask(co))}" target="_blank" rel="noopener">${WA}اسأل عن رصيد ${co.name}</a></div>`;
    return `<article class="cr-co ${co.id} ${co.id === sel ? "sel" : ""}"><div class="cr-h">${SIM}<b>${co.name}</b>${list.length ? `<small>${list.length === 1 ? "فئة وحدة" : list.length === 2 ? "فئتين" : list.length < 11 ? list.length + " فئات" : list.length + " فئة"}</small>` : ""}</div>${body}</article>`;
  };
  const draw = () => {
    grid.innerHTML = COS.map(card).join("");
    tabs.querySelectorAll("button").forEach(b => b.setAttribute("aria-selected", b.dataset.co === sel));
  };
  tabs.onclick = e => { const b = e.target.closest("[data-co]"); if (b) { sel = b.dataset.co; draw(); } };
  sec.querySelector(".cr-dir").addEventListener("click", () => { const b = document.querySelector('#order [data-tab="credit"]'); if (b) b.click(); });

  const after = document.getElementById("used") || document.getElementById("products") || document.getElementById("services");
  after.parentNode.insertBefore(sec, after.nextSibling);
  draw(); S.ready.then(draw);

  const nav = document.querySelector(".links");
  if (nav) { const a = document.createElement("a"); a.href = "#credit"; a.textContent = "رصيد"; const p = nav.querySelector('a[href="#used"]') || nav.querySelector('a[href="#products"]'); nav.insertBefore(a, p ? p.nextSibling : nav.children[1]); }
})();
