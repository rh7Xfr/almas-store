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
  .ptools{max-width:880px;margin:0 auto 18px;display:flex;flex-direction:column;gap:12px}
  .psearch{display:flex;gap:8px}
  .psbox{flex:1;position:relative}
  .psbox svg{position:absolute;top:50%;right:14px;width:20px;height:20px;transform:translateY(-50%);color:var(--muted);pointer-events:none}
  .psbox input{width:100%;border:1.5px solid var(--line);background:#fff;color:inherit;border-radius:14px;padding:12px 44px 12px 40px;font:inherit;font-size:16px;outline:0}
  .psbox input:focus{border-color:var(--blue);box-shadow:0 0 0 3px rgba(21,96,189,.12)}
  .psbox .pclr{position:absolute;top:50%;left:8px;transform:translateY(-50%);width:28px;height:28px;border-radius:50%;border:0;background:var(--line);color:var(--navy);font-size:1rem;cursor:pointer;display:none}
  .psbox.has .pclr{display:block}
  .pftog{position:relative;display:none;align-items:center;gap:6px;border:1.5px solid var(--line);background:#fff;color:var(--navy);border-radius:14px;padding:0 14px;font:inherit;font-weight:700;cursor:pointer}
  .pftog svg{width:18px;height:18px}
  .pftog .n{position:absolute;top:-6px;left:-6px;min-width:20px;height:20px;border-radius:999px;background:var(--blue);color:#fff;font-size:.72rem;display:grid;place-items:center;padding:0 5px}
  .pftog .n[hidden]{display:none}
  .pfx{display:grid;grid-template-columns:1.3fr 1fr 1fr auto;gap:8px;align-items:end}
  .pfx label{display:flex;flex-direction:column;gap:4px;font-size:.78rem;font-weight:700;color:var(--muted)}
  .pfx select,.pfx input{width:100%;height:46px;border:1.5px solid var(--line);background:#fff;color:inherit;border-radius:12px;padding:10px 12px;font:inherit;font-size:16px;outline:0}
  .pfx select:focus,.pfx input:focus{border-color:var(--blue)}
  .preset{border:0;background:transparent;color:var(--blue);font:inherit;font-weight:800;font-size:.85rem;padding:10px 6px;cursor:pointer;white-space:nowrap}
  .pinfo{text-align:center;color:var(--muted);font-size:.85rem;margin:-4px 0 14px;min-height:1.2em}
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
  .pcount svg{width:12px;height:12px}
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
  .pv-load{position:absolute;inset:0;display:grid;place-items:center;color:var(--muted);font-size:.85rem}
  html[data-theme="dark"] .pfilter button,html[data-theme="dark"] .psbox input,html[data-theme="dark"] .pfx select,html[data-theme="dark"] .pfx input,html[data-theme="dark"] .pftog{background:#0d1726;color:#e4ecf6;border-color:#22354d}
  html[data-theme="dark"] .psbox .pclr{background:#22354d;color:#e4ecf6}
  html[data-theme="dark"] .preset{color:#6cc4ff}
  @media (max-width:680px){
    .pftog{display:flex}
    .pfx{display:none;grid-template-columns:1fr 1fr;background:var(--card,#fff);border:1px solid var(--line);border-radius:16px;padding:12px}
    .pfx.on{display:grid}
    .pfx .pb{grid-column:1/-1}
    .preset{grid-column:1/-1;padding:4px}
    .pfilter{flex-wrap:nowrap;overflow-x:auto;justify-content:flex-start;scrollbar-width:none;margin:0 -16px 16px;padding:2px 16px}
    .pfilter::-webkit-scrollbar{display:none}
    .pfilter button{flex:none}
  }
  html[data-theme="dark"] .pfx{background:transparent}
  @media (max-width:680px){html[data-theme="dark"] .pfx{background:#111c2c;border-color:#22354d}}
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
  const src = s => s ? (s.startsWith("data:") || s.startsWith("http") ? s : "/" + s) : "";
  const cover = p => p.thumb || p.img || "";
  const ph = p => `<div class="pph"><i>${icon(p.cat)}</i><b>${CATS[p.cat] || "إكسسوارات"}</b></div>`;
  const CAM = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="6" width="18" height="14" rx="2"/><circle cx="12" cy="13" r="3.5"/><path d="M8 6l1.5-2h5L16 6"/></svg>';
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  const sec = document.createElement("section");
  sec.id = "products";
  sec.innerHTML = `<div class="wrap">
    <div class="head"><h2>منتجاتنا</h2><p>اختار المنتج واطلبه مباشرة على واتساب، والتوصيل لكل المحافظات</p><div class="line"></div></div>
    <div class="ptools">
      <div class="psearch"><div class="psbox"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
        <input type="search" placeholder="دوّر بالاسم… مثلاً شاحن، charger، USAMS" aria-label="ابحث عن منتج" enterkeyhint="search"><button class="pclr" type="button" aria-label="مسح البحث">×</button></div>
        <button class="pftog" type="button" aria-expanded="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 6h16M7 12h10M10 18h4"/></svg>فلترة<span class="n" hidden></span></button></div>
      <div class="pfx">
        <label class="pb">الماركة<select class="fbrand"><option value="">كل الماركات</option></select></label>
        <label>السعر من<input class="fmin" inputmode="numeric" placeholder="0"></label>
        <label>إلى<input class="fmax" inputmode="numeric" placeholder="بلا حد"></label>
        <button class="preset" type="button">مسح الفلاتر</button>
      </div>
    </div>
    <div class="pfilter"></div><div class="pinfo"></div><div class="pgrid"></div></div>`;
  const after = document.getElementById("services");
  after.parentNode.insertBefore(sec, after.nextSibling);

  const nav = document.querySelector(".links");
  if (nav) { const a = document.createElement("a"); a.href = "#products"; a.textContent = "المنتجات"; nav.insertBefore(a, nav.children[1]); }

  const fbox = sec.querySelector(".pfilter"), grid = sec.querySelector(".pgrid"), info = sec.querySelector(".pinfo");
  const qIn = sec.querySelector(".psbox input"), qBox = sec.querySelector(".psbox"), fx = sec.querySelector(".pfx"), tog = sec.querySelector(".pftog");
  const bSel = sec.querySelector(".fbrand"), minIn = sec.querySelector(".fmin"), maxIn = sec.querySelector(".fmax");
  let cur = "all";

  /* ---- بحث عربي/إنكليزي ---- */
  const norm = s => String(s || "").toLowerCase()
    .replace(/[\u064B-\u0652\u0640]/g, "").replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/گ/g, "ك").replace(/ؤ/g, "و").replace(/ئ/g, "ي")
    .replace(/[\u0660-\u0669]/g, d => d.charCodeAt(0) - 0x660).replace(/[\u06F0-\u06F9]/g, d => d.charCodeAt(0) - 0x6F0)
    .replace(/[-_.,،/\\()+]+/g, " ").replace(/\s+/g, " ").trim();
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
  const hay = p => { if (!p._h) p._h = " " + norm([p.name, p.desc, p.tag, brandOf(p), CATS[p.cat], p.cat].join(" ")) + " "; return p._h; };
  const hit = (h, tok) => (SYNMAP[tok] || [tok]).some(w => h.includes(w));
  const num = v => { const n = parseInt(norm(v).replace(/[^\d]/g, ""), 10); return isNaN(n) ? null : n; };
  const cleanNum = el => { const n = num(el.value); el.value = n == null ? "" : n.toLocaleString("en-US"); };

  function fillBrands() {
    const set = [...new Set(PRODUCTS.map(brandOf).filter(Boolean))].sort((a, b) => a.localeCompare(b));
    const v = bSel.value;
    bSel.innerHTML = `<option value="">كل الماركات</option>` + set.map(b => `<option ${b === v ? "selected" : ""}>${esc(b)}</option>`).join("");
    bSel.closest("label").style.display = set.length ? "" : "none";
  }

  function render() {
    const used = ["all", ...Object.keys(CATS).filter(k => k !== "all" && PRODUCTS.some(p => p.cat === k))];
    fbox.innerHTML = used.length > 2 ? used.map(k => `<button data-c="${k}" class="${k === cur ? "on" : ""}">${CATS[k]}</button>`).join("") : "";
    const q = norm(qIn.value), toks = q ? q.split(" ") : [], br = bSel.value, mn = num(minIn.value), mx = num(maxIn.value);
    qBox.classList.toggle("has", !!qIn.value);
    const nAct = (br ? 1 : 0) + (mn != null ? 1 : 0) + (mx != null ? 1 : 0), badge = tog.querySelector(".n");
    badge.hidden = !nAct; badge.textContent = nAct;
    const list = PRODUCTS.filter(p => (cur === "all" || p.cat === cur)
      && (!br || brandOf(p) === br)
      && (mn == null || (p.price != null && p.price >= mn)) && (mx == null || (p.price != null && p.price <= mx))
      && toks.every(t => hit(hay(p), t) || hit(hay(p), q)));
    const filtering = toks.length || nAct;
    info.textContent = filtering ? (list.length ? `لگينا ${list.length} منتج` : "") : "";
    grid.innerHTML = list.length ? list.map(p => {
      const msg = `مرحبا شركة الماس 👋\nأريد أطلب: ${p.name}${p.price ? "\nالسعر: " + fmt(p.price) : ""}\nعنوان التوصيل: `;
      const link = typeof waLink === "function" ? waLink(msg) : "#";
      return `<div class="pcard" data-open="${esc(p.id)}">
        <div class="pimg">${cover(p) ? `<img src="${esc(src(cover(p)))}" alt="${esc(p.name)}" loading="lazy" decoding="async">` : ph(p)}${p.tag ? `<span class="ptag">${esc(p.tag)}</span>` : ""}${p.imgCount > 1 ? `<span class="pcount">${CAM}${p.imgCount}</span>` : ""}</div>
        <div class="pbody"><h3>${esc(p.name)}</h3>${p.desc ? `<p>${esc(p.desc)}</p>` : ""}
          <div class="pprice ${p.price ? "" : "ask"}">${p.price ? fmt(p.price) : "اسأل عن السعر"}</div>
          <div class="pacts"><button class="padd" data-add="${esc(p.id)}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.7 12.4a2 2 0 0 0 2 1.6h7.6a2 2 0 0 0 2-1.6L21 7H6"/></svg>أضف للسلة</button>
          <a class="pwa" href="${link}" target="_blank" rel="noopener" aria-label="اطلب عبر واتساب"><svg viewBox="0 0 24 24" fill="currentColor"><use href="#i-wa"/></svg></a></div></div></div>`;
    }).join("") : `<div class="pempty">${filtering ? `ما لگينا منتج يطابق بحثك 🤔<br>جرب كلمة ثانية أو <a href="#" class="preset2" style="color:var(--blue);font-weight:800">امسح الفلاتر</a>` : "قريباً"}</div>`;
  }
  const resetAll = () => { qIn.value = ""; bSel.value = ""; minIn.value = ""; maxIn.value = ""; cur = "all"; render(); };
  fbox.addEventListener("click", e => { const b = e.target.closest("button"); if (b) { cur = b.dataset.c; render(); } });
  let qt; qIn.addEventListener("input", () => { clearTimeout(qt); qt = setTimeout(render, 120); });
  qIn.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); qIn.blur(); } });
  sec.querySelector(".pclr").onclick = () => { qIn.value = ""; render(); qIn.focus(); };
  bSel.onchange = render;
  [minIn, maxIn].forEach(el => { el.addEventListener("input", () => { clearTimeout(qt); qt = setTimeout(render, 250); }); el.addEventListener("blur", () => cleanNum(el)); });
  sec.querySelector(".preset").onclick = resetAll;
  grid.addEventListener("click", e => { if (e.target.closest(".preset2")) { e.preventDefault(); resetAll(); } }, true);
  tog.onclick = () => { const on = fx.classList.toggle("on"); tog.setAttribute("aria-expanded", on); };
  grid.addEventListener("click", e => {
    if (e.target.closest(".pwa")) return;
    const b = e.target.closest("[data-add]");
    if (!b) { const c = e.target.closest("[data-open]"); if (c) openView(c.dataset.open); return; }
    const p = PRODUCTS.find(x => x.id === b.dataset.add); if (!p) return;
    window.dispatchEvent(new CustomEvent("almas:add", { detail: p }));
    b.classList.add("ok"); b.lastChild.textContent = "انضاف ✓";
    setTimeout(() => { b.classList.remove("ok"); b.lastChild.textContent = "أضف للسلة"; }, 1400);
  });
  window.ALMAS_PRODUCTS = () => PRODUCTS;
  fillBrands(); render();

  // تحميل المنتجات من لوحة المالك (Firestore) — بدون الصور الكبيرة حتى تبقى الصفحة خفيفة
  const P = "almas-store-60fb6", K = "AIzaSyCDIVfLST2dBZhFbFih2i2G_95eYQhgadE";
  const BASE = `https://firestore.googleapis.com/v1/projects/${P}/databases/(default)/documents/products`;
  const val = v => v == null ? null : ("stringValue" in v ? v.stringValue : "integerValue" in v ? Number(v.integerValue) : "doubleValue" in v ? v.doubleValue : "booleanValue" in v ? v.booleanValue : "timestampValue" in v ? Date.parse(v.timestampValue) : "arrayValue" in v ? (v.arrayValue.values || []).map(val) : null);
  const MASK = ["name", "desc", "price", "cat", "tag", "brand", "hidden", "thumb", "img", "imgCount", "created"].map(f => "mask.fieldPaths=" + f).join("&");

  // نافذة المنتج: معرض صور كامل
  const ov = document.createElement("div"); ov.className = "pv-ov";
  ov.innerHTML = `<div class="pv" role="dialog" aria-modal="true"><button class="pv-x" aria-label="إغلاق">×</button><div class="pv-gal"><div class="pv-track"></div><div class="pv-dots"></div><div class="pv-hint">↕ حرّك الصورة فوق وتحت</div></div><div class="pv-thumbs"></div><div class="pv-b"></div></div>`;
  document.body.appendChild(ov);
  const track = ov.querySelector(".pv-track"), dots = ov.querySelector(".pv-dots"), thumbs = ov.querySelector(".pv-thumbs"), vb = ov.querySelector(".pv-b"), hint = ov.querySelector(".pv-hint");
  const cache = {};
  let cur3 = null, dragged = false;
  const closeView = () => { ov.classList.remove("on"); document.body.style.overflow = ""; cur3 = null; };
  ov.addEventListener("click", e => { if (dragged) { dragged = false; return; } if (e.target === ov || e.target.closest(".pv-x")) closeView(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && ov.classList.contains("on")) closeView(); });
  function gallery(p, imgs) {
    const list = imgs.length ? imgs : (cover(p) ? [cover(p)] : []);
    track.innerHTML = list.length ? list.map((s, i) => `<div><img src="${esc(src(s))}" alt="${esc(p.name)} ${i + 1}" ${i ? 'loading="lazy"' : ""} draggable="false"></div>`).join("") : `<div style="position:relative">${ph(p)}</div>`;
    dots.innerHTML = list.length > 1 ? list.map((_, i) => `<span class="${i ? "" : "on"}"></span>`).join("") : "";
    thumbs.innerHTML = list.length > 1 ? list.map((s, i) => `<button data-i="${i}" class="${i ? "" : "on"}"><img src="${esc(src(s))}" alt=""></button>`).join("") : "";
    thumbs.style.display = list.length > 1 ? "flex" : "none";
    track.scrollLeft = 0; checkHint();
    track.querySelectorAll("img").forEach(im => im.addEventListener("load", checkHint, { once: true }));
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
    const msg = `مرحبا شركة الماس 👋\nأريد أطلب: ${p.name}${p.price ? "\nالسعر: " + fmt(p.price) : ""}\nعنوان التوصيل: `;
    vb.innerHTML = `<h3>${esc(p.name)}</h3>${p.desc ? `<p>${esc(p.desc)}</p>` : ""}
      <div class="pprice ${p.price ? "" : "ask"}">${p.price ? fmt(p.price) : "اسأل عن السعر"}</div>
      <div class="pacts"><button class="padd" data-vadd="${esc(p.id)}">أضف للسلة</button>
      <a class="pwa" href="${typeof waLink === "function" ? waLink(msg) : "#"}" target="_blank" rel="noopener" aria-label="اطلب عبر واتساب"><svg viewBox="0 0 24 24" fill="currentColor"><use href="#i-wa"/></svg></a></div>`;
    gallery(p, cache[id] || []);
    ov.classList.add("on"); document.body.style.overflow = "hidden"; checkHint();
    if (!cache[id] && p.imgCount > 0 && !id.startsWith("demo-")) {
      fetch(`${BASE}/${encodeURIComponent(id)}?mask.fieldPaths=imgs&key=${K}`).then(r => r.ok ? r.json() : Promise.reject())
        .then(j => { const imgs = val((j.fields || {}).imgs) || []; cache[id] = imgs; if (cur3 === id && imgs.length) gallery(p, imgs); }).catch(() => {});
    }
  }
  vb.addEventListener("click", e => { const b = e.target.closest("[data-vadd]"); if (!b) return;
    const p = PRODUCTS.find(x => x.id === b.dataset.vadd); if (!p) return;
    window.dispatchEvent(new CustomEvent("almas:add", { detail: p }));
    b.classList.add("ok"); b.textContent = "انضاف للسلة ✓"; setTimeout(() => { b.classList.remove("ok"); b.textContent = "أضف للسلة"; }, 1400); });

  fetch(`${BASE}?pageSize=300&${MASK}&key=${K}`)
    .then(r => r.ok ? r.json() : Promise.reject(r.status))
    .then(j => {
      const list = (j.documents || []).map(d => { const f = d.fields || {}, o = { id: d.name.split("/").pop() }; for (const k in f) o[k] = val(f[k]); return o; })
        .filter(p => p.name && !p.hidden).sort((a, b) => (b.created || 0) - (a.created || 0));
      if (list.length) { PRODUCTS = list; cur = "all"; fillBrands(); render(); window.dispatchEvent(new Event("almas:products")); }
    }).catch(() => {});
})();
