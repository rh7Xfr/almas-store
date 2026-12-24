/* =====================================================
   منتجات شركة الماس: كلها من لوحة التحكم (/admin). ماكو أي منتج مكتوب بالكود.
   وقت التحميل تطلع آخر قائمة محفوظة بالمتصفح، وإذا ماكو تطلع مربعات رمادية لحد ما توصل المنتجات.
   ===================================================== */
let PRODUCTS = [];

// ترتيب الأقسام هو ترتيب الأزرار. القسم اللي ما بيه منتجات ما يطلع زره
const CATS = { all: "الكل", cases: "كفرات", screen: "لزگات", chargers: "شواحن", audio: "سماعات", cables: "كيبلات", phones: "هواتف", other: "إكسسوارات" };

(function () {
  const A = window.ALMAS, { esc, fmt, norm, num, src, cover } = A;
  const css = `
  #products{background:var(--bg)}
  .ptools{max-width:880px;margin:0 auto 18px;display:flex;flex-direction:column;gap:12px}
  .psearch{display:flex;gap:8px}
  .psbox{flex:1;position:relative}
  .psbox svg{position:absolute;top:50%;inset-inline-start:14px;width:20px;height:20px;transform:translateY(-50%);color:var(--muted);pointer-events:none}
  .psbox input{width:100%;border:1.5px solid var(--line);background:#fff;color:inherit;border-radius:14px;padding:12px 44px 12px 40px;font:inherit;font-size:16px;outline:0}
  .psbox input:focus{border-color:var(--blue);box-shadow:0 0 0 3px rgba(21,96,189,.12)}
  .psbox .pclr{position:absolute;top:50%;inset-inline-end:8px;transform:translateY(-50%);width:28px;height:28px;border-radius:50%;border:0;background:var(--line);color:var(--navy);font-size:1rem;cursor:pointer;display:none}
  .psbox.has .pclr{display:block}
  .pfx{display:grid;grid-template-columns:1.3fr 1fr 1fr auto;gap:8px;align-items:end}
  .pfx label{display:flex;flex-direction:column;gap:4px;font-size:.78rem;font-weight:700;color:var(--muted)}
  .pfx select,.pfx input{width:100%;height:46px;border:1.5px solid var(--line);background:#fff;color:inherit;border-radius:12px;padding:10px 12px;font:inherit;font-size:16px;outline:0}
  .pfx select:focus,.pfx input:focus{border-color:var(--blue)}
  .preset{border:0;background:transparent;color:var(--blue);font:inherit;font-weight:800;font-size:.85rem;padding:10px 6px;cursor:pointer;white-space:nowrap}
  .pinfo{text-align:center;color:var(--muted);font-size:.85rem;margin:-4px 0 14px;min-height:1.2em}
  .pfilter{display:flex;gap:8px;overflow-x:auto;scrollbar-width:none;-webkit-overflow-scrolling:touch;scroll-snap-type:x proximity;padding:4px 2px;max-width:100%}
  .pfilter::-webkit-scrollbar{display:none}.pfilter:empty{display:none}.pfilter::before,.pfilter::after{content:"";margin:auto}
  .pfilter button{flex:none;min-height:44px;white-space:nowrap;scroll-snap-align:center;border:1.5px solid var(--line);background:#fff;color:var(--navy);font:inherit;font-weight:700;font-size:.9rem;padding:7px 16px;border-radius:999px;cursor:pointer}
  .pfilter button.on{background:var(--blue);border-color:var(--blue);color:#fff}
  .pgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:16px}
  .pcard{background:#fff;border:1px solid var(--line);border-radius:var(--radius);overflow:hidden;box-shadow:var(--shadow);display:flex;flex-direction:column}
  .pimg{position:relative;aspect-ratio:1/1;background:linear-gradient(145deg,var(--ice),#d6edf8);display:grid;place-items:center}
  .pimg img{width:100%;height:100%;object-fit:cover}
  .pimg svg{width:64px;height:64px;color:var(--blue);opacity:.55}
  .ptag{align-self:flex-start;max-width:100%;background:var(--ice);color:var(--navy);font-size:.75rem;font-weight:700;padding:2px 11px;border-radius:999px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  html[data-theme="dark"] .ptag{background:#17304d;color:#bfe3ff}
  .psk{pointer-events:none}.psk .pimg,.psk i{background:linear-gradient(100deg,var(--line) 30%,rgba(255,255,255,.55) 50%,var(--line) 70%) 0/220% 100%;animation:psk 1.3s linear infinite}.psk i{display:block;height:14px;border-radius:7px;margin:3px 0}.psk .b{height:42px;border-radius:12px;margin-top:10px}
  html[data-theme="dark"] .psk .pimg,html[data-theme="dark"] .psk i{background-image:linear-gradient(100deg,#1a2b42 30%,#263b57 50%,#1a2b42 70%)}@keyframes psk{to{background-position:-220% 0}}@media(prefers-reduced-motion:reduce){.psk .pimg,.psk i{animation:none}}
  .pretry{margin-top:12px;min-height:44px;border:0;border-radius:12px;padding:0 22px;background:var(--blue);color:#fff;font:inherit;font-weight:700;cursor:pointer}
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
  .pcard{cursor:pointer}
  .pimg img{transition:transform .3s}
  .pcard:hover .pimg img{transform:scale(1.04)}
  .pph{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;overflow:hidden;
    background:radial-gradient(circle at 30% 20%,rgba(255,255,255,.9),transparent 55%),linear-gradient(150deg,#e3f2fb 0%,#c9e6f6 55%,#b4dcf1 100%)}
  .pph::before{content:"";position:absolute;width:78%;aspect-ratio:1;border-radius:50%;background:url(/logo-256.webp) center/contain no-repeat;opacity:.13;filter:saturate(.6)}
  .pph::after{content:"";position:absolute;inset:0;background:repeating-linear-gradient(135deg,rgba(255,255,255,.18) 0 2px,transparent 2px 14px)}
  .pph i{position:relative;z-index:1;width:64px;height:64px;border-radius:50%;display:grid;place-items:center;background:rgba(255,255,255,.75);color:var(--blue);box-shadow:0 6px 18px -8px rgba(10,47,92,.45)}
  .pph i svg{width:32px;height:32px}
  .pph b{position:relative;z-index:1;font-size:.78rem;font-weight:800;color:var(--navy);background:rgba(255,255,255,.7);padding:2px 12px;border-radius:999px}
  .pcount{position:absolute;bottom:8px;left:8px;background:rgba(7,31,61,.7);color:#fff;font-size:.72rem;font-weight:700;padding:2px 8px;border-radius:999px;display:flex;align-items:center;gap:4px}
  .pcount svg{width:12px;height:12px}.pcount.dz{bottom:auto;top:52px;left:9px}
  .pv-ov{position:fixed;inset:0;background:rgba(7,31,61,.65);z-index:95;display:none;align-items:flex-end;justify-content:center}
  .pv-ov.on{display:flex}
  .pv{background:var(--bg);width:100%;max-width:560px;max-height:94vh;overflow:auto;border-radius:22px 22px 0 0;position:relative}
  @media (min-width:700px){.pv-ov{align-items:center}.pv{border-radius:22px}}
  .pv-x{position:absolute;top:12px;left:12px;z-index:3;width:38px;height:38px;border-radius:50%;border:0;background:rgba(255,255,255,.9);color:#0a2f5c;font-size:1.4rem;cursor:pointer;line-height:1;box-shadow:0 2px 10px rgba(0,0,0,.2)}
  .pv-gal{position:relative;aspect-ratio:1/1;max-height:62vh;width:100%;background:#fff}
  .pv-track{display:flex;width:100%;height:100%;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none}
  .pv-track::-webkit-scrollbar{display:none}
  .pv-track>div{flex:0 0 100%;height:100%;scroll-snap-align:center;position:relative;display:flex;flex-direction:column;overflow-x:hidden;overflow-y:auto;scrollbar-width:none;background:#fff}
  .pv-track>div::-webkit-scrollbar{display:none}
  .pv-track.drag{scroll-snap-type:none;cursor:grabbing!important}
  .pv-hint{position:absolute;bottom:14px;left:50%;transform:translateX(-50%);z-index:2;background:rgba(7,31,61,.82);color:#fff;font-size:.82rem;font-weight:700;padding:6px 14px;border-radius:999px;white-space:nowrap;pointer-events:none;opacity:0;transition:opacity .3s}
  .pv-hint.on{opacity:1}
  .pv-track img{width:100%;height:auto;margin:auto 0;flex:none;display:block;user-select:none;-webkit-user-drag:none}
  .pv-track>div.dz{align-items:center;justify-content:center;overflow:hidden}.pv-track>div.dz::before{content:"";position:absolute;inset:0;background:var(--u) center/cover;filter:blur(24px)}.pv-track>div.dz img{position:relative;width:auto;height:100%;max-width:100%;margin:0}
  @media (hover:hover) and (pointer:fine){.pv-track{cursor:grab}}
  .pv-dots{position:absolute;bottom:10px;left:0;right:0;display:flex;justify-content:center;gap:6px}
  .pv-dots span{width:8px;height:8px;border-radius:50%;background:rgba(10,47,92,.25)}
  .pv-dots span.on{background:var(--blue);width:20px;border-radius:999px}
  .pv-thumbs{display:flex;gap:8px;padding:10px 16px 0;overflow-x:auto}
  .pv-thumbs button{flex:none;width:56px;height:56px;border-radius:10px;overflow:hidden;border:2px solid transparent;padding:0;background:#fff;cursor:pointer}
  .pv-thumbs button.on{border-color:var(--blue)}
  .pv-thumbs img{width:100%;height:100%;object-fit:cover}
  .pv-b{padding:14px 16px 20px}
  .pv-b h3{font-size:1.2rem;color:var(--navy);line-height:1.5}
  .pv-b p{color:var(--muted);margin:6px 0 10px;white-space:pre-line}
  .pv-b .pprice{font-size:1.25rem;margin:4px 0 12px}
  html[data-theme="dark"] .pfilter button,html[data-theme="dark"] .psbox input,html[data-theme="dark"] .pfx select,html[data-theme="dark"] .pfx input{background:#0d1726;color:#e4ecf6;border-color:#22354d}
  html[data-theme="dark"] .psbox .pclr{background:#22354d;color:#e4ecf6}
  html[data-theme="dark"] .preset{color:#6cc4ff}
  @media (max-width:680px){
    .ptools{gap:9px}
    .psbox input{padding:10px 40px 10px 34px}
    .pfx{grid-template-columns:1.25fr 1fr 1fr auto;gap:6px}
    .pfx label{font-size:.72rem}
    .pfx select,.pfx input{height:42px;padding:6px 8px;border-radius:10px;min-width:0}
    .preset{font-size:.74rem;padding:12px 2px}
    .pfilter{gap:7px;margin:0 -4px}
    .pfilter button{font-size:.86rem;padding:6px 15px}
  }
  html[data-theme="dark"] .pfx{background:transparent}
  html[data-theme="dark"] .pfilter button.on{background:var(--blue);color:#fff}
  html[data-theme="dark"] .pcard{background:#111c2c;border-color:#22354d}
  html[data-theme="dark"] .pbody h3{color:#e4ecf6}
  html[data-theme="dark"] .pimg{background:linear-gradient(145deg,#14304d,#183a5c)}
  html[data-theme="dark"] .pimg svg{color:#8fe3f5}
  html[data-theme="dark"] .pprice{color:#6cc4ff}
  html[data-theme="dark"] .pph{background:radial-gradient(circle at 30% 20%,rgba(143,227,245,.12),transparent 55%),linear-gradient(150deg,#12304e 0%,#173b60 55%,#1b4670 100%)}
  html[data-theme="dark"] .pph::before{opacity:.16}
  html[data-theme="dark"] .pph i{background:rgba(10,19,32,.6);color:#8fe3f5}
  html[data-theme="dark"] .pph b{background:rgba(10,19,32,.6);color:#e4ecf6}
  html[data-theme="dark"] .pv-b h3{color:#e4ecf6}
  html[data-theme="dark"] .pv-gal,html[data-theme="dark"] .pv-track>div{background:#0d1726}
  @media (max-width:480px){.padd{font-size:.8rem;padding:9px 4px;white-space:nowrap}.padd svg{display:none}.pwa{width:38px}.pgrid{grid-template-columns:repeat(2,1fr);gap:10px}.pbody{padding:10px 12px 12px}.pbody h3{font-size:.9rem}.pbody p{font-size:.76rem;line-height:1.6;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}}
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
  const ph = p => `<div class="pph"><i>${icon(p.cat)}</i><b>${CATS[p.cat] || "إكسسوارات"}</b></div>`;
  const CAM = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="6" width="18" height="14" rx="2"/><circle cx="12" cy="13" r="3.5"/><path d="M8 6l1.5-2h5L16 6"/></svg>';

  const sec = document.createElement("section");
  sec.id = "products";
  sec.innerHTML = `<div class="wrap">
    <div class="head"><h2>منتجاتنا</h2><p>اختار المنتج واطلبه مباشرة على واتساب، والتوصيل لكل المحافظات</p><div class="line"></div></div>
    <div class="ptools">
      <div class="dv"></div>
      <div class="pfilter" role="group" aria-label="أقسام المنتجات"></div>
      <div class="psearch"><div class="psbox"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
        <input type="search" placeholder="دوّر بالاسم… مثلاً شاحن، charger، USAMS" aria-label="ابحث عن منتج" enterkeyhint="search"><button class="pclr" type="button" aria-label="مسح البحث">×</button></div></div>
      <div class="pfx">
        <label class="pb">الماركة<select class="fbrand"><option value="">كل الماركات</option></select></label>
        <label>السعر من<input class="fmin" inputmode="numeric" placeholder="0"></label>
        <label>إلى<input class="fmax" inputmode="numeric" placeholder="بلا حد"></label>
        <button class="preset" type="button">مسح الفلاتر</button>
      </div>
    </div>
    <div class="pinfo"></div><div class="pgrid"></div><div class="precent" style="margin-top:34px"></div></div>`;
  const after = document.getElementById("services");
  after.parentNode.insertBefore(sec, after.nextSibling);

  const nav = document.querySelector(".links");
  if (nav) { const a = document.createElement("a"); a.href = "#products"; a.textContent = "المنتجات"; nav.insertBefore(a, nav.children[1]); }

  const fbox = sec.querySelector(".pfilter"), grid = sec.querySelector(".pgrid"), info = sec.querySelector(".pinfo");
  const qIn = sec.querySelector(".psbox input"), qBox = sec.querySelector(".psbox");
  const bSel = sec.querySelector(".fbrand"), minIn = sec.querySelector(".fmin"), maxIn = sec.querySelector(".fmax");
  const dvBox = sec.querySelector(".dv"), rcBox = sec.querySelector(".precent");
  let cur = "all";

  /* ---- بحث عربي/إنكليزي ---- */
  // كل مجموعة كلمات بنفس المعنى (عربي + إنكليزي + كتابات شائعة)
  const SYN = [
    ["شاحن", "شواحن", "charger", "charging", "adapter", "راس شاحن", "ادابتر"], ["كيبل", "كابل", "واير", "واير", "cable", "wire"],
    ["سماعه", "سماعات", "headphone", "headphones", "earphone", "earphones", "headset", "هيدفون"], ["ايربود", "ايربودز", "ايربودس", "airpods", "earbuds", "buds", "tws"],
    ["كفر", "كفرات", "جراب", "case", "cover"], ["لاصقه", "لواصق", "شاشه حمايه", "حمايه", "glass", "protector", "screen protector", "زجاج"],
    ["باوربنك", "باور بنك", "شاحن متنقل", "powerbank", "power bank"], ["ساعه", "ساعات", "watch", "smartwatch"], ["سبيكر", "مكبر صوت", "speaker"],
    ["ستاند", "حامل", "stand", "holder", "mount"], ["هاتف", "هواتف", "تلفون", "موبايل", "جهاز", "phone", "mobile"], ["سريع", "fast", "quick"],
    ["واط", "w", "watt"], ["مغناطيسي", "magnetic", "magsafe", "ماك سيف"], ["لاسلكي", "wireless", "بلوتوث", "bluetooth"], ["اصلي", "original", "genuine"],
    ["تايب سي", "تايبسي", "type c", "usb c", "typec", "usbc"], ["ايفون", "ايفن", "iphone", "lightning", "لايتننك"]
  ];
  const BRANDS = [
    ["USAMS", "يوسامز", "يوسام"], ["Anker", "انكر"], ["Baseus", "باسيوس", "بيسوس"], ["Joyroom", "جوي روم", "جويروم"], ["Hoco", "هوكو"], ["Borofone", "بوروفون"],
    ["Ugreen", "يوجرين", "يو كرين"], ["VOLTME", "فولتمي", "فولت مي"], ["Remax", "ريماكس"], ["Green Lion", "جرين لاين", "كرين لاين", "greenlion"], ["Ldnio", "ال دي نيو"],
    ["Apple", "ابل", "أبل"], ["Samsung", "سامسونج", "سامسونك", "galaxy", "كلاكسي"], ["Xiaomi", "شاومي", "redmi", "ريدمي", "mi"],
    ["Huawei", "هواوي"], ["Honor", "هونر", "هونور"], ["Oppo", "اوبو"], ["Realme", "ريلمي"], ["Infinix", "انفنكس", "انفينكس"], ["Tecno", "تكنو"],
    ["JBL", "جي بي ال"], ["Lenovo", "لينوفو"], ["Oraimo", "اورايمو"], ["Belkin", "بلكن"], ["Spigen", "سبايجن"], ["Nillkin", "نيلكن"]
  ].map(a => a.map(norm));
  const SYNMAP = {}; SYN.forEach(g => { const n = g.map(norm); n.forEach(w => SYNMAP[w] = n); });
  BRANDS.forEach(g => g.forEach(w => SYNMAP[w] = [...new Set([...(SYNMAP[w] || []), ...g])]));
  const BRAND_NAME = n => { const g = BRANDS.find(g => g.includes(n)); return g ? g[0].replace(/\b\w/g, c => c.toUpperCase()).replace(/^usams$/i, "USAMS").replace(/^voltme$/i, "VOLTME").replace(/^jbl$/i, "JBL") : n; };
  const brandOf = p => {
    if (p.brand) { const n = norm(p.brand), g = BRANDS.find(g => g.includes(n)); return g ? BRAND_NAME(g[0]) : String(p.brand).trim(); }
    const h = " " + norm(p.name + " " + (p.desc || "")) + " ";
    const g = BRANDS.find(g => g.some(w => w.length > 1 && h.includes(" " + w + " ")));
    return g ? BRAND_NAME(g[0]) : "";
  };
  const hay = p => { if (!p._h) p._h = " " + norm([p.name, p.alt, p.desc, p.tag, brandOf(p), CATS[p.cat], p.cat].join(" ")) + " "; return p._h; };
  const hit = (h, tok) => (SYNMAP[tok] || [tok]).some(w => h.includes(w));
  const cleanNum = el => { const n = num(el.value); el.value = n == null ? "" : n.toLocaleString("en-US"); };

  function fillBrands() {
    const set = [...new Set(PRODUCTS.map(brandOf).filter(Boolean))].sort((a, b) => a.localeCompare(b));
    const v = bSel.value;
    bSel.innerHTML = `<option value="">كل الماركات</option>` + set.map(b => `<option ${b === v ? "selected" : ""}>${esc(b)}</option>`).join("");
    bSel.closest("label").style.display = set.length ? "" : "none";
  }

  let missT, loaded = false, failed = false; const SKEL = `<div class="pcard psk" aria-hidden="true"><div class="pimg"></div><div class="pbody"><i></i><i style="width:60%"></i><i style="width:40%"></i><i class="b"></i></div></div>`.repeat(4);
  const outMsg = p => `مرحبا شركة الماس 👋\nشوكت يتوفر: ${p.name}؟`;
  const CART = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.7 12.4a2 2 0 0 0 2 1.6h7.6a2 2 0 0 0 2-1.6L21 7H6"/></svg>';
  // أزرار الطلب: نفسها بالكارت وبنافذة المنتج. المنتج النافذ ما ينضاف للسلة
  const acts = (p, key, ico) => `<div class="pacts">${A.isOut(p) ? `<button class="padd" disabled style="background:var(--muted);cursor:default">نافذ حالياً</button>` : `<button class="padd" data-${key}="${esc(p.id)}">${ico}أضف للسلة</button>`}
          <a class="pwa" data-wa="${esc(p.id)}" href="${A.wa(A.isOut(p) ? outMsg(p) : A.orderMsg(p))}" target="_blank" rel="noopener" aria-label="${A.isOut(p) ? "اسأل شوكت يتوفر" : "اطلب عبر واتساب"}"><svg viewBox="0 0 24 24" fill="currentColor"><use href="#i-wa"/></svg></a></div>${p.cat === "phones" ? A.cmpBtn(p.id) : ""}`;
  function render() {
    const cats = Object.keys(CATS).filter(k => k !== "all" && PRODUCTS.some(p => p.cat === k)); if (cur !== "all" && !cats.includes(cur)) cur = "all";
    const left = fbox.scrollLeft; fbox.innerHTML = cats.length ? ["all", ...cats].map(k => `<button type="button" data-c="${k}" class="${k === cur ? "on" : ""}" aria-pressed="${k === cur}">${CATS[k]}</button>`).join("") + (A.usedN ? `<button type="button" data-used>أجهزة مستعملة</button>` : "") : ""; fbox.scrollLeft = left;
    const q = norm(qIn.value), toks = q ? q.split(" ") : [], br = bSel.value, mn = num(minIn.value), mx = num(maxIn.value);
    qBox.classList.toggle("has", !!qIn.value);
    const nAct = (br ? 1 : 0) + (mn != null ? 1 : 0) + (mx != null ? 1 : 0);
    const dev = A.device(); dvBox.style.display = PRODUCTS.length || dev ? "" : "none";
    if (!PRODUCTS.length && !loaded) { grid.innerHTML = failed ? `<div class="pempty">ما تحملت المنتجات. تأكد من الإنترنت.<br><button type="button" class="pretry">جرب مرة ثانية</button></div>` : SKEL; info.textContent = ""; return; }
    const list = PRODUCTS.filter(p => (cur === "all" || p.cat === cur)
      && (!dev || (p.cat !== "phones" && A.fits(p, dev.model)))
      && (!br || brandOf(p) === br)
      && (mn == null || (p.price != null && p.price >= mn)) && (mx == null || (p.price != null && p.price <= mx))
      && toks.every(t => hit(hay(p), t) || hit(hay(p), q)));
    const filtering = toks.length || nAct || dev;
    clearTimeout(missT); if (toks.length && !nAct && !dev && cur === "all" && !list.length && loaded) missT = setTimeout(() => A.missed(qIn.value), 1500);
    info.textContent = filtering ? (list.length ? `لگينا ${list.length} منتج` : "") : "";
    grid.innerHTML = list.length ? list.map(p => {
      return `<div class="pcard" data-open="${esc(p.id)}">
        <div class="pimg">${cover(p) ? `<img src="${esc(src(cover(p)))}" alt="${esc(p.name)}" loading="lazy" decoding="async">` : ph(p)}${p.imgCount > 1 && !A.isOut(p) ? `<span class="pcount${p.art ? " dz" : ""}">${CAM}${p.imgCount}</span>` : ""}${A.heart(p.id)}${A.isOut(p) ? `<span class="pout">نافذ حالياً</span>` : ""}</div>
        <div class="pbody">${p.tag ? `<span class="ptag">${esc(p.tag)}</span>` : ""}<h3>${esc(p.name)}</h3>${p.desc ? `<p>${esc(p.desc)}</p>` : ""}
          <div class="pprice ${p.price ? "" : "ask"}">${p.price ? fmt(p.price) : "اسأل عن السعر"}</div>
          ${acts(p, "add", CART)}</div></div>`;
    }).join("") : `<div class="pempty">${filtering ? `ما لگينا منتج يطابق بحثك 🤔<br>جرب كلمة ثانية أو <a href="#" class="preset2" style="color:var(--blue);font-weight:800">امسح الفلاتر</a>` : "قريباً"}</div>`;
  }
  const resetAll = () => { if (A.device()) A.setDevice(null); qIn.value = ""; bSel.value = ""; minIn.value = ""; maxIn.value = ""; cur = "all"; render(); };
  fbox.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; if ("used" in b.dataset) { document.getElementById("used")?.scrollIntoView({ behavior: "smooth" }); return; } cur = b.dataset.c; render(); });
  window.addEventListener("almas:used", render);
  let qt; qIn.addEventListener("input", () => { clearTimeout(qt); qt = setTimeout(render, 120); });
  qIn.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); qIn.blur(); } });
  sec.querySelector(".pclr").onclick = () => { qIn.value = ""; render(); qIn.focus(); };
  bSel.onchange = render;
  [minIn, maxIn].forEach(el => { el.addEventListener("input", () => { clearTimeout(qt); qt = setTimeout(render, 250); }); el.addEventListener("blur", () => cleanNum(el)); });
  sec.querySelector(".preset").onclick = resetAll;
  grid.addEventListener("click", e => { if (e.target.closest(".pretry")) { failed = false; render(); pull(); } });
  grid.addEventListener("click", e => { if (e.target.closest(".preset2")) { e.preventDefault(); resetAll(); } }, true);
  grid.addEventListener("click", e => {
    const b = e.target.closest("[data-add]"); if (e.target.closest(".pacts") && !b) return;
    if (!b) { const c = e.target.closest("[data-open]"); if (c) openView(c.dataset.open); return; }
    const p = PRODUCTS.find(x => x.id === b.dataset.add); if (!p) return;
    window.dispatchEvent(new CustomEvent("almas:add", { detail: p }));
    b.classList.add("ok"); b.lastChild.textContent = "انضاف ✓";
    setTimeout(() => { b.classList.remove("ok"); b.lastChild.textContent = "أضف للسلة"; }, 1400);
  });
  window.ALMAS_PRODUCTS = () => PRODUCTS;
  document.addEventListener("click", e => { const w = e.target.closest("[data-wa]"); if (w) A.count("wa", w.dataset.wa); });
  window.addEventListener("almas:add", e => A.count("cart", e.detail && e.detail.id));
  const drawRecent = () => { rcBox.innerHTML = A.strip("شفتها مؤخراً", A.recent().map(id => PRODUCTS.find(p => p.id === id)).filter(Boolean).slice(0, 8)); };
  rcBox.addEventListener("click", e => { const a = e.target.closest("[data-open]"); if (a) { e.preventDefault(); openView(a.dataset.open); } });
  window.addEventListener("almas:device", () => { A.devicePicker(dvBox, PRODUCTS); if (A.device() && cur === "phones") cur = "all"; render(); });
  A.devicePicker(dvBox, PRODUCTS);
  fillBrands(); render();

  // نافذة المنتج: معرض صور كامل
  const ov = document.createElement("div"); ov.className = "pv-ov";
  ov.innerHTML = `<div class="pv" role="dialog" aria-modal="true"><button class="pv-x" aria-label="إغلاق">×</button><div class="pv-gal"><div class="pv-track"></div><div class="pv-dots"></div><div class="pv-hint">↕ حرّك الصورة فوق وتحت</div></div><div class="pv-thumbs"></div><div class="pv-b"></div></div>`;
  document.body.appendChild(ov);
  const track = ov.querySelector(".pv-track"), dots = ov.querySelector(".pv-dots"), thumbs = ov.querySelector(".pv-thumbs"), vb = ov.querySelector(".pv-b"), hint = ov.querySelector(".pv-hint");
  const cache = {};
  let cur3 = null, dragged = false;
  const link = id => { try { const u = new URL(location.href); id ? u.searchParams.set("p", id) : u.searchParams.delete("p"); history.replaceState(null, "", u); } catch {} };
  const closeView = () => { ov.classList.remove("on"); document.body.style.overflow = ""; cur3 = null; link(""); track.innerHTML = ""; drawRecent(); };
  ov.addEventListener("click", e => { if (dragged) { dragged = false; return; } if (e.target === ov || e.target.closest(".pv-x")) closeView(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && ov.classList.contains("on")) closeView(); });
  function gallery(p, imgs) {
    const list = imgs.length ? imgs : (cover(p) ? [cover(p)] : []), vid = A.video(p.video), n = list.length + (vid ? 1 : 0);
    track.innerHTML = list.length ? list.map((s, i) => `<div><img src="${esc(src(s))}" alt="${esc(p.name)} ${i + 1}" ${i ? 'loading="lazy"' : ""} draggable="false"></div>`).join("") : vid ? "" : `<div style="position:relative">${ph(p)}</div>`;
    if (vid) track.insertAdjacentHTML("beforeend", `<div>${A.videoSlide(vid, p)}</div>`);
    dots.innerHTML = n > 1 ? Array.from({ length: n }, (_, i) => `<span class="${i ? "" : "on"}"></span>`).join("") : "";
    thumbs.innerHTML = n > 1 ? list.map((s, i) => `<button data-i="${i}" class="${i ? "" : "on"}"><img src="${esc(src(s))}" alt=""></button>`).join("") + (vid ? `<button data-i="${list.length}" class="vt" aria-label="الفيديو">${A.icons.play}</button>` : "") : "";
    thumbs.style.display = n > 1 ? "flex" : "none";
    track.scrollLeft = 0; checkHint();
    track.querySelectorAll("img").forEach(im => im.addEventListener("load", () => { if (p.art && im.naturalWidth === 1000 && im.naturalHeight === 1000) { const d = im.parentNode; d.style.setProperty("--u", `url("${im.src}")`); d.classList.add("dz"); } checkHint(); }, { once: true }));   // الصورة المصممة تطلع كاملة، حتى ما تنقص الكتابة
  }
  // الصورة الطويلة تتحرك فوق وتحت: بالإصبع، بعجلة الماوس، أو بالسحب بالماوس
  const slide = () => track.children[Math.round(Math.abs(track.scrollLeft) / (track.clientWidth || 1))];
  const checkHint = () => { const s = slide(); hint.classList.toggle("on", !!s && s.scrollHeight - s.clientHeight > 12 && s.scrollTop < 4); };
  track.addEventListener("scroll", checkHint, { passive: true, capture: true });
  let dg = null;
  track.addEventListener("pointerdown", e => { dragged = false; if (e.pointerType !== "mouse" || e.button) return; const s = slide(); if (!s || e.offsetX < 0) return;
    dg = { s, x: e.clientX, y: e.clientY, sl: track.scrollLeft, st: s.scrollTop, ax: null }; });
  window.addEventListener("pointermove", e => { if (!dg) return; const dx = e.clientX - dg.x, dy = e.clientY - dg.y;
    if (!dg.ax) { if (Math.hypot(dx, dy) < 5) return; dg.ax = Math.abs(dy) >= Math.abs(dx) ? "y" : "x"; track.classList.add("drag"); }
    e.preventDefault(); if (dg.ax === "y") dg.s.scrollTop = dg.st - dy; else track.scrollLeft = dg.sl - dx; });
  const endDrag = e => { if (!dg) return; const { ax } = dg, dx = e.clientX - dg.x, w = track.clientWidth, from = Math.round(dg.sl / w); dg = null; if (!ax) return;
    dragged = true; setTimeout(() => { dragged = false; }, 60);
    if (ax === "x") track.scrollTo({ left: (Math.abs(dx) > w * .15 ? from - Math.sign(dx) : from) * w, behavior: "smooth" });
    setTimeout(() => track.classList.remove("drag"), ax === "x" ? 400 : 0); };
  window.addEventListener("pointerup", endDrag); window.addEventListener("pointercancel", endDrag);
  track.addEventListener("scroll", () => {
    const i = Math.round(Math.abs(track.scrollLeft) / track.clientWidth);
    dots.querySelectorAll("span").forEach((d, k) => d.classList.toggle("on", k === i));
    thumbs.querySelectorAll("button").forEach((d, k) => d.classList.toggle("on", k === i));
  }, { passive: true });
  thumbs.addEventListener("click", e => { const b = e.target.closest("[data-i]"); if (!b) return;
    const w = track.clientWidth, dir = getComputedStyle(track).direction === "rtl" ? -1 : 1;
    track.scrollTo({ left: dir * w * Number(b.dataset.i), behavior: "smooth" }); });
  function openView(id) {
    const p = PRODUCTS.find(x => x.id === id); if (!p) return;
    cur3 = id;
    vb.innerHTML = `<h3>${esc(p.name)}</h3>${p.desc ? `<p>${esc(p.desc)}</p>` : ""}
      <div class="pprice ${p.price ? "" : "ask"}">${p.price ? fmt(p.price) : "اسأل عن السعر"}</div>
      ${A.specHTML(p)}${(p.models || []).length ? `<div class="pfit">يناسب: <b>${p.models.map(esc).join("، ")}</b></div>` : ""}
      ${acts(p, "vadd", "")}
      ${p.cat === "phones" ? A.strip("إكسسوارات لهذا الجهاز", A.accFor(p.name, PRODUCTS)) : ""}
      ${A.strip("شفتها مؤخراً", A.recent().filter(x => x !== id).map(x => PRODUCTS.find(y => y.id === x)).filter(Boolean).slice(0, 8))}`;
    let hb = ov.querySelector(".hbtn"); if (hb) hb.remove(); ov.querySelector(".pv-gal").insertAdjacentHTML("beforeend", A.heart(id)); A.paintFav();
    if (loaded) A.see(id); link(id); ov.querySelector(".pv").scrollTop = 0;
    gallery(p, cache[id] || []);
    ov.classList.add("on"); document.body.style.overflow = "hidden"; checkHint();
    if (!cache[id] && p.imgCount > 0) {
      A.doc("products/" + id, ["imgs"])
        .then(d => { const imgs = (d && d.imgs) || []; cache[id] = imgs; if (cur3 === id && imgs.length) gallery(p, imgs); }).catch(() => {});
    }
  }
  vb.addEventListener("click", e => { const o = e.target.closest("[data-open]"); if (o) { e.preventDefault(); openView(o.dataset.open); return; }
    const b = e.target.closest("[data-vadd]"); if (!b) return;
    const p = PRODUCTS.find(x => x.id === b.dataset.vadd); if (!p) return;
    window.dispatchEvent(new CustomEvent("almas:add", { detail: p }));
    b.classList.add("ok"); b.textContent = "انضاف للسلة ✓"; setTimeout(() => { b.classList.remove("ok"); b.textContent = "أضف للسلة"; }, 1400); });

  // المنتجات من لوحة المالك، بدون الصور الكبيرة حتى تبقى الصفحة خفيفة. الصور تتحمل من ينفتح المنتج
  const start = () => { const u = new URLSearchParams(location.search), id = u.get("p"), s = u.get("q"); if (id && PRODUCTS.some(p => p.id === id)) openView(id);
    if (s && !qIn.value) { qIn.value = s.slice(0, 60); render(); sec.scrollIntoView(); } };
  window.ALMAS_OPEN = openView;
  const put = list => { PRODUCTS = list; fillBrands(); A.devicePicker(dvBox, PRODUCTS); render(); drawRecent(); };
  // المحفوظ أول (فوراً)، وبعده الجديد من اللوحة. إذا ما وصل نعيد المحاولة مرتين، وبعدها نكتب للزبون
  let at = 0, first = true; const pull = async (force, n = 0) => {
    try { const list = await A.products(force); at = Date.now(); loaded = true; failed = false; A.prune(list); put(list); window.dispatchEvent(new Event("almas:products")); if (first) { first = false; start(); } }
    catch { if (n < 2) { setTimeout(() => pull(force, n + 1), n ? 4000 : 1500); return; } if (!loaded) { failed = true; render(); } }
  };
  A.productsSaved().then(l => { if (!loaded && l.length) put(l); }); pull();
  // رجع الزبون للصفحة بعد فترة: نجيب القائمة من جديد، حتى أي منتج نشرته هسه يطلعله
  document.addEventListener("visibilitychange", () => { if (!document.hidden && at && Date.now() - at > 60000 && !ov.classList.contains("on")) { at = Date.now(); pull(true); } });
})();
