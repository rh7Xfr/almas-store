/* =====================================================
   رصيد وبطاقات — شركة الماس
   الفئات والأسعار تنعدل من لوحة التحكم (تبويب «الرصيد») وتنحفظ بـ settings/credit.
   إذا ماكو فئات محفوظة، القسم يعرض الشركات ويا زر سؤال على واتساب.
   ===================================================== */
(function () {
  const A = window.ALMAS;
  const URL = `${A.API}settings/credit?${A.KEY}`;
  const COS = [{ id: "asiacell", name: "آسياسيل" }, { id: "zain", name: "زين" }];
  const n = x => Number(x).toLocaleString("en-US");
  const int = f => f ? ("integerValue" in f ? Number(f.integerValue) : "doubleValue" in f ? f.doubleValue : null) : null;
  const wa = A.wa, am = c => c.cur === "USD" ? n(c.amount) + "$" : n(c.amount); // فئة مثل «5$» ما إلها علاقة بالسعر بالدينار
  const msg = (co, c) => `مرحبا شركة الماس 👋\nأريد بطاقة رصيد:\nالشركة: ${co.name}\nالفئة: ${am(c)}${c.price != null ? `\nالسعر: ${n(c.price)} د.ع` : "\nشكد سعرها؟"}`;
  const ask = co => `مرحبا شركة الماس 👋\nأريد رصيد ${co.name}، شنو الفئات المتوفرة وشكد أسعارها؟`;

  // متاح للمساعد الآلي هم
  const S = window.ALMAS_CREDIT = { COS, saved: false, cards: {}, wa, msg, ask, am };
  S.ready = fetch(URL).then(r => r.ok ? r.json() : null).then(j => {
    const m = j?.fields?.cards?.mapValue?.fields;
    if (!m) return;
    S.saved = true;
    COS.forEach(co => {
      S.cards[co.id] = (m[co.id]?.arrayValue?.values || []).map(v => v.mapValue?.fields || {})
        .map(f => ({ amount: int(f.amount), price: int(f.price), cur: f.cur ? f.cur.stringValue : "IQD", on: f.on ? f.on.booleanValue : true }))
        .filter(c => c.amount && c.on).sort((a, b) => a.cur === b.cur ? a.amount - b.amount : a.cur === "USD" ? -1 : 1);
    });
  }).catch(() => {});

  if (!document.getElementById("services")) return;

  const css = `
  #credit{scroll-margin-top:70px}
  .cr-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px;align-items:start;max-width:860px;margin:0 auto}
  /* لون كل شركة ممزوج ويا كحلي الموقع، حتى اللوحات تمشي ويا باقي الصفحة */
  .cr-co{--a:#8c1f3f;--b:#c4314b;--d:#c4314b;background:var(--card);border:1px solid var(--line);border-radius:20px;overflow:hidden;box-shadow:var(--shadow)}
  .cr-co.zain{--a:#43307f;--b:#6d49b0;--d:#6d49b0}
  .cr-h{position:relative;display:flex;align-items:center;gap:13px;padding:17px 18px;background:var(--a);color:#fff;overflow:hidden;isolation:isolate}
  /* شريط ألوان أعرض من اللوحة بثلاث مرات، يمشي رواح ومجي على كيفه. الحركة بالـ transform حتى تبقى خفيفة على التلفون */
  .cr-h::before{content:"";position:absolute;z-index:-1;top:0;left:0;width:300%;height:100%;background:linear-gradient(105deg,var(--b),var(--a) 15%,#0a2f5c 32%,var(--a) 50%,var(--b) 66%,var(--a) 82%,#0a2f5c);will-change:transform;animation:crm 11s ease-in-out infinite alternate}
  .cr-co.zain .cr-h::before{animation-duration:13s}
  @keyframes crm{to{transform:translateX(-66.66%)}}
  @media (prefers-reduced-motion:reduce){.cr-h::before{animation:none}}
  .cr-h::after{content:"";position:absolute;left:-34px;top:-40px;width:130px;height:130px;background:rgba(255,255,255,.07);clip-path:polygon(29% 0,71% 0,100% 29%,100% 71%,71% 100%,29% 100%,0 71%,0 29%)}
  .cr-h i{display:grid;place-items:center;flex:none;width:44px;height:44px;border-radius:13px;background:rgba(255,255,255,.16)}
  .cr-h svg{width:25px;height:25px}
  .cr-h b{font-size:1.25rem;font-weight:800;line-height:1.4}
  .cr-h small{margin-inline-start:auto;position:relative;z-index:1;font-size:.82rem;padding:2px 11px;border-radius:999px;background:rgba(255,255,255,.16)}
  .cr-l{list-style:none;padding:4px 16px}
  .cr-l li{display:flex;align-items:center;gap:10px;padding:11px 0;border-bottom:1px solid var(--line)}
  .cr-l li:last-child{border-bottom:0}
  .cr-a{flex:1;min-width:0;line-height:1.35}
  .cr-a b{display:block;text-align:end;font-size:1.15rem;font-weight:800;color:var(--navy);font-variant-numeric:tabular-nums}
  .cr-a span{font-size:.85rem;color:var(--muted)}
  .cr-a span i{font-style:normal;font-weight:800;color:var(--blue)}
  .cr-b{flex:none;display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:0 14px;border-radius:12px;background:var(--wa);color:#fff;font-weight:800;font-size:.92rem}
  .cr-b svg{width:18px;height:18px}
  .cr-b:focus-visible{outline:3px solid var(--cyan);outline-offset:2px}
  .cr-e{padding:18px;text-align:center}
  .cr-e p{color:var(--muted);font-size:.92rem;margin-bottom:12px}
  .cr-n{text-align:center;color:var(--muted);font-size:.9rem;margin-top:18px}
  .cr-n a{color:var(--blue);font-weight:800}
  html[data-theme="dark"] .cr-a b{color:#e4ecf6}
  html[data-theme="dark"] .cr-a span i,html[data-theme="dark"] .cr-n a{color:#6cc4ff}
  @media (max-width:640px){
    .cr-grid{gap:9px}.cr-co{border-radius:16px}.cr-h{padding:12px 11px;gap:9px}.cr-h i{width:34px;height:34px;border-radius:10px}.cr-h svg{width:20px;height:20px}.cr-h b{font-size:1.02rem}.cr-h small{display:none}
    .cr-l{padding:2px 11px}.cr-l li{gap:6px;padding:9px 0}.cr-a b{font-size:1.02rem}.cr-a span{font-size:.76rem}.cr-l .cr-b{width:42px;padding:0;justify-content:center;font-size:0;gap:0}.cr-l .cr-b svg{width:20px;height:20px}
    .cr-e{padding:14px 11px}.cr-e p{font-size:.82rem}.cr-e .cr-b{font-size:.82rem;padding:0 11px}
    }`;
  const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  const WA = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><use href="#i-wa"/></svg>';
  const SIM = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 2h7l5 5v13a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z"/><rect x="8.5" y="11" width="7" height="7" rx="1.5"/><path d="M12 11v7M8.5 14.5h7"/></svg>';
  const sec = document.createElement("section");
  sec.id = "credit";
  sec.innerHTML = `<div class="wrap"><div class="head"><h2>رصيد وبطاقات</h2><p>اختار الشركة والفئة، والطلب يوصلنا جاهز على واتساب</p><div class="line"></div></div>
    <div class="cr-grid"></div>
    <p class="cr-n">تريد تعبئة مباشرة على رقمك؟ <a href="#order" class="cr-dir">اكتب رقمك والفئة هنا ←</a></p></div>`;
  const grid = sec.querySelector(".cr-grid");

  const card = co => {
    const list = S.cards[co.id] || [];
    const body = list.length
      ? `<ul class="cr-l">${list.map(c => `<li><div class="cr-a"><b dir="ltr">${am(c)}</b><span>${c.price != null ? `السعر <i>${n(c.price)} د.ع</i>` : "اسأل عن السعر"}</span></div>
          <a class="cr-b" href="${wa(msg(co, c))}" target="_blank" rel="noopener" aria-label="اطلب بطاقة ${co.name} فئة ${am(c)} على واتساب">${WA}اطلبها</a></li>`).join("")}</ul>`
      : `<div class="cr-e"><p>${S.saved ? "حالياً ماكو فئات متوفرة، راسلنا ونخبرك أول ما تتوفر." : "راسلنا ونگلك الفئات المتوفرة وأسعارها."}</p><a class="cr-b" href="${wa(ask(co))}" target="_blank" rel="noopener">${WA}اسأل عن السعر</a></div>`;
    return `<article class="cr-co ${co.id}"><div class="cr-h"><i>${SIM}</i><b>${co.name}</b>${list.length ? `<small>${list.length === 1 ? "فئة وحدة" : list.length === 2 ? "فئتين" : list.length < 11 ? list.length + " فئات" : list.length + " فئة"}</small>` : ""}</div>${body}</article>`;
  };
  const draw = () => { grid.innerHTML = COS.map(card).join(""); };
  sec.querySelector(".cr-dir").addEventListener("click", () => { const b = document.querySelector('#order [data-tab="credit"]'); if (b) b.click(); });

  const after = document.getElementById("used") || document.getElementById("products") || document.getElementById("services");
  after.parentNode.insertBefore(sec, after.nextSibling);
  draw(); S.ready.then(draw);

  const nav = document.querySelector(".links");
  if (nav) { const a = document.createElement("a"); a.href = "#credit"; a.textContent = "رصيد"; const p = nav.querySelector('a[href="#used"]') || nav.querySelector('a[href="#products"]'); nav.insertBefore(a, p ? p.nextSibling : nav.children[1]); }
})();
