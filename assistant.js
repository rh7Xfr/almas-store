/* =====================================================
   مساعد الماس — ردود آلية للزبائن
   يجاوب على: الدوام، العنوان، التوصيل، أسعار التصليح، حالة الجهاز بالصيانة،
   العروض، الأجهزة المستعملة، المنتجات، الرصيد، وطريقة الطلب.
   إذا ما عرف الجواب يحوّل الزبون على واتساب.
   ===================================================== */
(function () {
  const A = window.ALMAS, { esc } = A, PRETTY = A.phoneShow, INSTA = window.ALMAS_CFG.instagram;
  const ADDRESS = "ميسان، قضاء قلعة صالح، مقابل محلات أبو عصام";
  const DB = A.API.slice(0, -1), K = A.KEY.slice(4), val = A.val, wa = m => A.wa(m || "مرحبا شركة الماس، عندي استفسار");
  const num = n => Number(n).toLocaleString("en-US");

  // تطبيع النص العربي حتى يفهم الكتابات المختلفة
  const norm = s => String(s || "").toLowerCase()
    .replace(/[\u064B-\u0652\u0640]/g, "").replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/[گ]/g, "ك").replace(/ؤ/g, "و").replace(/ئ/g, "ي")
    .replace(/[\u0660-\u0669]/g, d => d.charCodeAt(0) - 0x660).replace(/[\u06F0-\u06F9]/g, d => d.charCodeAt(0) - 0x6F0);
  const mkey = s => norm(s).replace(/[\s\-_.()]+/g, "")
    .replace(/سامسونج|سامسونك/g, "samsung").replace(/ايفون|افون/g, "iphone").replace(/شاومي/g, "xiaomi").replace(/ريدمي/g, "redmi").replace(/هواوي/g, "huawei").replace(/اوبو/g, "oppo").replace(/ريلمي/g, "realme").replace(/انفنكس|انفينكس/g, "infinix").replace(/تكنو/g, "tecno").replace(/هونر|هونور/g, "honor")
    .replace(/برو/g, "pro").replace(/ماكس/g, "max").replace(/بلس/g, "plus").replace(/الترا|ألترا/g, "ultra").replace(/ميني/g, "mini").replace(/نوت/g, "note");
  const has = (t, words) => words.some(w => t.includes(w));

  /* ---------------- الواجهة ---------------- */
  const css = `
  .ai-btn{position:fixed;bottom:18px;left:18px;z-index:70;height:58px;padding:0 18px 0 8px;border-radius:999px;border:0;cursor:pointer;display:flex;align-items:center;gap:8px;
    background:linear-gradient(135deg,#1fb6ff,#2f6bff);color:#fff;font:800 .95rem inherit;font-family:inherit;box-shadow:0 12px 28px -8px rgba(47,107,255,.7)}
  .ai-btn .av{width:44px;height:44px;border-radius:50%;background:#fff;display:grid;place-items:center;overflow:hidden;position:relative}
  .ai-btn .av img{width:100%;height:100%;object-fit:cover}
  .ai-btn .av::after{content:"";position:absolute;bottom:2px;right:2px;width:11px;height:11px;border-radius:50%;background:#22c55e;border:2px solid #fff}
  .ai-btn::before{content:"";position:absolute;inset:0;border-radius:inherit;box-shadow:0 0 0 0 rgba(47,107,255,.55);animation:aiP 2.4s infinite}
  @keyframes aiP{70%{box-shadow:0 0 0 16px rgba(47,107,255,0)}100%{box-shadow:0 0 0 0 rgba(47,107,255,0)}}
  .ai-btn.on{display:none}
  .ai{position:fixed;bottom:18px;left:18px;z-index:90;width:380px;max-width:calc(100vw - 24px);height:min(600px,calc(100vh - 36px));background:var(--card,#fff);border:1px solid var(--line);border-radius:24px;
    box-shadow:0 30px 70px -20px rgba(6,24,51,.55);display:none;flex-direction:column;overflow:hidden}
  .ai.on{display:flex;animation:aiIn .22s ease-out}
  @keyframes aiIn{from{opacity:0;transform:translateY(16px) scale(.98)}}
  .ai-h{display:flex;align-items:center;gap:10px;padding:14px 14px;background:linear-gradient(135deg,#0a2f5c,#1560bd);color:#fff}
  .ai-h img{width:42px;height:42px;border-radius:50%;background:#fff}
  .ai-h b{display:block;font-size:1rem}.ai-h small{font-size:.75rem;opacity:.85;display:flex;align-items:center;gap:5px}
  .ai-h small::before{content:"";width:8px;height:8px;border-radius:50%;background:#22c55e}
  .ai-h .x{margin-inline-start:auto;width:36px;height:36px;border-radius:50%;border:0;background:rgba(255,255,255,.15);color:#fff;font-size:1.3rem;cursor:pointer}
  .ai-m{flex:1;overflow-y:auto;padding:14px;display:flex;flex-direction:column;gap:10px;background:var(--bg)}
  .ai-m .b{max-width:86%;padding:10px 13px;border-radius:16px;font-size:.92rem;line-height:1.7;white-space:pre-line;word-wrap:break-word}
  .ai-m .bot{align-self:flex-start;background:var(--card,#fff);border:1px solid var(--line);border-start-start-radius:4px;color:var(--ink,#0f172a)}
  .ai-m .me{align-self:flex-end;background:linear-gradient(135deg,#1fb6ff,#2f6bff);color:#fff;border-start-end-radius:4px}
  .ai-m .bot a{color:var(--blue);font-weight:800}
  .ai-m .bot .row{display:flex;justify-content:space-between;gap:10px;border-top:1px dashed var(--line);padding-top:4px;margin-top:4px}
  .ai-m .bot .row:first-of-type{border-top:0}
  .ai-m .wa{display:inline-flex;align-items:center;gap:6px;margin-top:6px;background:#1fa855;color:#fff!important;padding:7px 14px;border-radius:12px;font-weight:800;text-decoration:none}
  .ai-m .cts{display:flex;flex-direction:column;gap:8px;margin:8px 0}.ai-m .cts:last-child{margin-bottom:2px}
  .ai-m .cts .wa{margin:0;min-height:44px;justify-content:center}
  .ai-m .cts .ig{background:#c2306b}
  .ai-m .typing{display:flex;gap:4px;padding:14px}
  .ai-m .typing i{width:7px;height:7px;border-radius:50%;background:var(--muted);animation:aiT 1s infinite}
  .ai-m .typing i:nth-child(2){animation-delay:.15s}.ai-m .typing i:nth-child(3){animation-delay:.3s}
  @keyframes aiT{50%{opacity:.25;transform:translateY(-3px)}}
  .ai-q{display:flex;gap:6px;overflow-x:auto;padding:8px 12px;border-top:1px solid var(--line);scrollbar-width:none;background:var(--card,#fff)}
  .ai-q::-webkit-scrollbar{display:none}
  .ai-q button{flex:none;border:1px solid var(--line);background:var(--bg);color:var(--ink,#0f172a);padding:6px 12px;border-radius:999px;font:700 .8rem inherit;font-family:inherit;cursor:pointer;white-space:nowrap}
  .ai-f{display:flex;gap:8px;padding:10px 12px;border-top:1px solid var(--line);background:var(--card,#fff)}
  .ai-f input{flex:1;min-width:0;border:1px solid var(--line);background:var(--bg);color:inherit;border-radius:14px;padding:10px 12px;font:inherit;font-size:16px;outline:0}
  .ai-f input:focus{border-color:var(--blue)}
  .ai-f button{width:44px;border:0;border-radius:14px;background:var(--blue);color:#fff;cursor:pointer;display:grid;place-items:center}
  .ai-f button svg{width:20px;height:20px;transform:scaleX(-1)}
  html[data-theme="dark"] .ai{background:#0f1a2a;border-color:#22354d}
  html[data-theme="dark"] .ai-m .bot{background:#152338;border-color:#22354d;color:#e4ecf6}
  html[data-theme="dark"] .ai-q,html[data-theme="dark"] .ai-f{background:#0f1a2a;border-color:#22354d}
  html[data-theme="dark"] .ai-q button,html[data-theme="dark"] .ai-f input{background:#152338;border-color:#22354d;color:#e4ecf6}
  html[data-theme="dark"] .ai-m .bot a:not(.wa){color:#6cc4ff}
  @media (max-width:600px){.ai-btn{padding:0 7px;height:60px}.ai-btn .lb{display:none}}
  @media (max-width:480px){.ai{left:0;right:0;bottom:0;width:100%;max-width:100%;height:100%;height:100dvh;border-radius:0;border:0}}
  `;
  const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  // نشيل زر الواتساب العائم القديم ونخلي المساعد بمكانه
  document.querySelectorAll(".fab").forEach(e => e.remove());

  const btn = document.createElement("button");
  btn.className = "ai-btn"; btn.setAttribute("aria-label", "افتح المساعد");
  btn.innerHTML = `<span class="av"><img src="/logo-256.webp" alt=""></span><span class="lb">تحتاج مساعدة؟</span>`;
  const box = document.createElement("div");
  box.className = "ai"; box.setAttribute("role", "dialog"); box.setAttribute("aria-label", "مساعد الماس");
  box.innerHTML = `<div class="ai-h"><img src="/logo-256.webp" alt=""><div><b>مساعد الماس</b><small>يرد عليك فوراً</small></div><button class="x" aria-label="إغلاق">×</button></div>
    <div class="ai-m" aria-live="polite"></div>
    <div class="ai-q"></div>
    <form class="ai-f"><input placeholder="اكتب سؤالك هنا..." aria-label="سؤالك" autocomplete="off" enterkeyhint="send"><button aria-label="إرسال"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M22 2 11 13M22 2l-7 20-4-9-9-4z"/></svg></button></form>`;
  document.body.append(btn, box);
  const M = box.querySelector(".ai-m"), Q = box.querySelector(".ai-q"), F = box.querySelector(".ai-f"), I = F.querySelector("input");

  const QUICK = ["العروض", "أسعار التصليح", "تتبع طلبي", "تابع جهازي", "أجهزة مستعملة", "رصيد وبطاقات", "أوقات الدوام", "العنوان", "التوصيل", "كيف أطلب؟", "أكلم موظف"];
  Q.innerHTML = QUICK.map(q => `<button type="button" data-q="${q}">${q}</button>`).join("");

  const add = (html, who = "bot") => { const d = document.createElement("div"); d.className = "b " + who; d.innerHTML = html; M.appendChild(d); M.scrollTop = M.scrollHeight; return d; };
  const waBtn = (m, t = "كلمنا على واتساب") => `<a class="wa" href="${wa(m)}" target="_blank" rel="noopener">💬 ${t}</a>`;
  // حساباتنا: تندز كل ما المساعد ما يعرف الجواب، أو الشي ما موجود بالموقع
  const contacts = m => `<div class="cts"><a class="wa" href="${wa(m)}" target="_blank" rel="noopener">💬 واتساب <bdi dir="ltr">${PRETTY}</bdi></a><a class="wa ig" href="https://instagram.com/${INSTA}" target="_blank" rel="noopener">📷 انستغرام <bdi dir="ltr">@${INSTA}</bdi></a></div>`;
  const askUs = (txt, raw) => `${txt}\nراسلنا على واتساب أو الإنستا ونجاوبك:${contacts("مرحبا شركة الماس، عندي سؤال: " + raw)}`;
  let started = false, mode = null;
  const open = () => {
    box.classList.add("on"); btn.classList.add("on");
    if (!started) { started = true; add(`هلا بيك بشركة الماس 👋\nآني المساعد الآلي، أگدر أجاوبك على الأسعار والعروض وحالة جهازك بالصيانة وأوقات الدوام.\nاكتب سؤالك أو اختار من الأزرار جوه.`); }
    if (matchMedia("(min-width:481px)").matches) I.focus();
  };
  const close = () => { box.classList.remove("on"); btn.classList.remove("on"); };
  btn.onclick = open; box.querySelector(".x").onclick = close;
  // الرابط اللي يودي لقسم بنفس الصفحة يسد المحادثة، لأنها تغطي الشاشة بالتلفون
  box.addEventListener("click", e => { if (e.target.closest('a[href^="/#"],a[href^="#"]')) close(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && box.classList.contains("on")) close(); });
  Q.onclick = e => { const b = e.target.closest("button"); if (b) ask(b.dataset.q); };
  F.onsubmit = e => { e.preventDefault(); const t = I.value.trim(); if (!t) return; I.value = ""; ask(t); };

  // سؤال بالإنكليزي أو الكوردي: نضيف كلمته بالعربي حتى الردود الجوه تفهمه
  const WORDS = [["عروض", /\b(offers?|discounts?|sales?|deals?)\b|ئۆفەر|داشکاندن/i], ["تصليح", /\b(repairs?|fix(ed)?|broken?|crack(ed)?)\b|چاککردنەوە|شکا/i], ["شاشه", /\b(screen|display|lcd)\b|شاشە/i], ["بطاري", /\bbatter(y|ies)\b|پاتری|باتری/i], ["منفذ", /\bcharging port\b|شوێنی شەحن/i], ["سعر", /\b(prices?|cost|how much)\b|نرخ|بەچەند/i],
    ["ضمان", /\b(warranty|guarantee)\b|گەرەنتی/i], ["تتبع", /\b(my order|track(ing)? order|order status|where is my order)\b|داواکارییەکەم/i], ["تابع", /\b(my (device|phone|repair)|track|receipt)\b|ئامێرەکەم|پسوڵە/i], ["دوام", /\b(open(ing)?|hours?|close[ds]?|time)\b|کاتژمێر|کراوە|داخراو|کاتی کار/i], ["عنوان", /\b(address|location|where|map)\b|ناونیشان|لە کوێ|نەخشە/i],
    ["توصيل", /\b(deliver(y)?|shipping|ship)\b|گەیاندن/i], ["مستعمل", /\b(used|second ?hand)\b|بەکارهاتوو/i], ["رصيد", /\b(credit|top.?up|recharge|cards?)\b|باڵانس|کارت/i], ["رصيد اسيا", /\basia ?cell\b|ئاسیاسێڵ/i], ["رصيد زين", /\bzain\b|زەین/i], ["فاتور", /\binvoices?\b/i], ["نقاط", /\b(points|loyalty)\b|خاڵ/i], ["شاحن", /\bchargers?\b|شەحنکەر/i], ["كفر", /\b(cases?|covers?)\b|کەڤەر/i], ["سماع", /\b(headphones?|earphones?|earbuds?|airpods?)\b|هێدفۆن/i], ["كيبل", /\bcables?\b|کێبڵ/i], ["باوربانك", /\bpower ?banks?\b|پاوەربانک/i], ["لاصق", /\bprotectors?\b/i],
    ["اطلب", /\b(order|buy)\b|داوا بکەم|بکڕم/i], ["اتصل", /\b(contact|call|human|person|agent|phone number)\b|پەیوەندی|کارمەند/i], ["شكرا", /\b(thanks?|thank you)\b|سوپاس/i], ["هلا", /^\s*(hi|hello|hey)\b|سڵاو|سلاو/i], ["بغداد", /\bbaghdad\b|بەغدا/i], ["البصرة", /\bbasra\b|بەسرە/i], ["أربيل", /\berbil\b|هەولێر/i], ["السليمانية", /\bsula[iy]m/i], ["دهوك", /\bduhok\b|دهۆک/i], ["ميسان", /\bmaysan\b|مەیسان/i]];
  const foreign = s => { const l = window.ALMAS_I18N && window.ALMAS_I18N.lang; if (!l || l === "ar") return s; const h = WORDS.filter(([, r]) => r.test(s)).map(w => w[0]); return h.length ? s + " " + h.join(" ") : s; };
  async function ask(text) {
    add(esc(text), "me");
    const ty = add(`<i></i><i></i><i></i>`); ty.classList.add("typing");
    let html;
    try { html = await reply(foreign(text)); } catch { html = `صار خلل بسيط بالاتصال 😅\nجرب مرة ثانية، أو كلمنا مباشرة:${contacts()}`; }
    await new Promise(r => setTimeout(r, 450));
    ty.remove(); add(html);
  }

  /* ---------------- الردود ---------------- */
  let cache = {};
  const load = async (name, path, fields) => cache[name] || (cache[name] = await A.list(path, fields));

  const STEPS = { received: "استلمناه 📥", checking: "قيد الفحص 🔍", repairing: "قيد التصليح 🛠️", ready: "جاهز للاستلام ✅", delivered: "تم التسليم 🤝" };
  async function track(no) {
    const r = await fetch(`${DB}/repairs/${encodeURIComponent(no)}?key=${K}`);
    if (r.status === 404) return `ما لگيت وصل بهالرقم (${esc(no)}) 🤔\nتأكد من الرقم المكتوب بالوصل وجرب مرة ثانية، أو راسلنا:${contacts("مرحبا، أريد أسأل عن جهازي بالصيانة. رقم الوصل: " + no)}`;
    if (!r.ok) throw r.status;
    const f = (await r.json()).fields || {}, d = {}; for (const k in f) d[k] = val(f[k]);
    mode = null;
    return `📱 <b>${esc(d.device || "جهازك")}</b>\nالحالة: <b>${STEPS[d.status] || esc(d.status)}</b>${d.issue ? "\nالعطل: " + esc(d.issue) : ""}${d.price ? "\nالسعر: " + num(d.price) + " د.ع" : ""}${d.status === "ready" ? "\n\nجهازك جاهز، تگدر تجي تستلمه من 9 الصبح لحد 12 بالليل 🎉" : ""}\n<a href="/repair.html?no=${encodeURIComponent(no)}">شوف التفاصيل كاملة ←</a>`;
  }

  // تتبع طلب من السلة برقمه (مثل 261221-AB12)
  const OSTEPS = { new: "استلمنا طلبك 📥", prep: "قيد التجهيز 📦", given: "انسلم لشركة التوصيل أوفى 🤝", ship: "بالطريق إلك 🚚", done: "وصل ✅", cancel: "ملغي" };
  async function trackOrder(no) {
    const r = await fetch(`${DB}/orderTrack/${encodeURIComponent(no)}?key=${K}`);
    if (r.status === 404) return `ما لگيت طلب بهالرقم (<span dir="ltr">${esc(no)}</span>) 🤔\nتأكد من الرقم وجرب مرة ثانية، أو راسلنا:${contacts("مرحبا، أريد أسأل عن طلبي رقم " + no)}`;
    if (!r.ok) throw r.status;
    const f = (await r.json()).fields || {}, s = f.status ? val(f.status) : "new"; mode = null;
    return `طلبك <b dir="ltr">${esc(no)}</b>\nالحالة: <b>${OSTEPS[s] || esc(s)}</b>\n<a href="/track.html?no=${encodeURIComponent(no)}">شوف التفاصيل ←</a>`;
  }

  async function repairPrice(t) {
    const rows = await load("prices", "repairPrices", ["brand", "model", "screenC", "screenO", "batteryC", "batteryO", "portC", "portO"]);
    const k = mkey(t);
    let best = null, bl = 0;
    for (const r of rows) for (const c of [mkey(r.model), mkey(r.brand + r.model)]) if (c.length >= 3 && k.includes(c) && c.length > bl) { best = r; bl = c.length; }
    if (!best) return null;
    const part = has(norm(t), ["شاشه", "شاشة", "سكرين"]) ? "screen" : has(norm(t), ["بطاري", "باتري"]) ? "battery" : has(norm(t), ["شحن", "سوكت", "منفذ", "شاحن"]) ? "port" : null;
    const P = [["screen", "الشاشة"], ["battery", "البطارية"], ["port", "منفذ الشحن"]].filter(p => !part || p[0] === part);
    const m = x => x ? num(x) + " د.ع" : "—";
    const lines = P.map(([p, n]) => `<div class="row"><span>${n}</span><span>تجاري ${m(best[p + "C"])} · أصلي ${m(best[p + "O"])}</span></div>`).join("");
    return `🔧 أسعار تصليح <b dir="ltr">${esc(best.model)}</b>:${lines}\n<small>الأسعار تقريبية، والسعر النهائي بعد الفحص.</small>\n${waBtn(`مرحبا، أريد أصلح ${best.model}`, "احجز تصليح")}`;
  }

  async function reply(raw) {
    const t = norm(raw);
    const digits = (t.match(/\d[\d\-]{2,}/) || [])[0];

    // تتبع طلب
    const on = t.match(/(?:^|[^a-z0-9])(\d{6})(-?)([a-z0-9]{2,6})(?![a-z0-9])/);
    if (on && (on[2] || /[a-z]/.test(on[3]) || mode === "order")) return trackOrder(on[1] + "-" + on[3].toUpperCase());
    if (has(t, ["طلبي", "طلبيتي", "رقم الطلب", "تتبع", "وصل الطلب"])) {
      mode = "order";
      return `تدلل 🌹 دزلي <b>رقم الطلب</b> اللي طلعلك من كملت الطلب من السلة، وأگلك وين وصل.\nما عندك الرقم؟ تلگاه بصفحة <a href="/account.html">حسابي ←</a>`;
    }

    // الفاتورة
    if (has(t, ["فاتور", "وصل الشراء"])) return `🧾 فاتورة طلبك تلگاها بصفحة <a href="/account.html">حسابي ←</a> يم الطلب، وتگدر تنزّلها PDF أو صورة.\nوإذا شريت من المحل أو صلّحت جهازك، ندزلك الفاتورة على الواتساب. ما وصلتك؟ راسلنا:${contacts("مرحبا شركة الماس، أريد فاتورتي")}`;

    // أعمالنا: صور قبل وبعد
    if (has(t, ["اعمالكم", "شغلكم", "قبل وبعد", "تغليف", "تحوير"])) return document.getElementById("works") ? `📸 شوف صور شغلنا قبل وبعد:\n<a href="/#works">أعمالنا ←</a>\nوإذا تريد مثله راسلنا:${contacts("مرحبا شركة الماس، أريد أسأل عن شغلكم")}` : `راسلنا وندزلك صور من شغلنا وسعره:${contacts("مرحبا شركة الماس، أريد أشوف صور من شغلكم")}`;

    // نقاط الولاء وقناة العروض
    if (has(t, ["نقاط", "نقاطي", "ولاء"])) {
      const r = await fetch(`${DB}/settings/loyalty?key=${K}`), f = r.ok ? (await r.json()).fields || {} : {};
      return f.on && f.on.booleanValue ? `🎁 كل ${num(val(f.per))} د.ع تشتريها${f.repair && f.repair.booleanValue === false ? "" : " أو تصلّح بيها"} عدنا تنطيك <b>نقطة</b>، والنقطة تساوي ${num(val(f.val))} د.ع خصم بطلبك الجاي.\nرصيدك تشوفه بصفحة <a href="/account.html">حسابي ←</a>` : `هسه ما عدنا نظام نقاط 🙏 بس تگدر تشوف <a href="/#offers">عروضنا ←</a>`;
    }
    if (has(t, ["قناه", "قناتكم", "تليجرام", "تلگرام", "تلكرام"])) return window.ALMAS_CHANNEL ? `📣 اشترك بقناة العروض حتى يوصلك الجديد أول بأول:\n<a href="${esc(window.ALMAS_CHANNEL)}" target="_blank" rel="noopener">افتح القناة ←</a>` : `ما عدنا قناة هسه 🙏 تابعنا على الإنستا <a href="https://instagram.com/${INSTA}" target="_blank" rel="noopener">@${INSTA}</a>`;

    // الضمان
    if (has(t, ["ضمان", "كفاله", "مضمون"])) return `🛡️ تگدر تفحص ضمان جهازك أو تصليحك برقم الوصل، وتشوف إلى متى:\n<a href="/warranty.html">افحص الضمان ←</a>`;

    // متابعة حالة جهاز
    if (mode === "track" && digits) return track(digits.replace(/-/g, ""));
    if (has(t, ["تابع", "الوصل", "وصلي", "رقم وصل", "حاله جهاز", "خلص جهاز", "صلحتوا", "صلحتو", "متي يخلص", "شنو صار بجهاز"]) || (/^\d{3,}$/.test(t.trim()))) {
      if (digits) return track(digits.replace(/-/g, ""));
      mode = "track";
      return `تدلل 🌹 دزلي <b>رقم الوصل</b> اللي انطاك ياه المحل وأگلك حالة جهازك هسه.`;
    }
    mode = null;

    // سعر تصليح موديل معين
    if (has(t, ["تصليح", "تبديل", "شاشه", "بطاري", "باتري", "سوكت", "منفذ", "صيانه", "تصلح", "مكسور", "انكسر", "عطل", "خربان", "ما يشحن", "ما يشتغل", "ما يفتح", "طافي", "يعلك", "وكع"])) {
      const other = has(t, ["لابتوب", "حاسب", "كمبيوتر", "ايباد", "تابلت", "بلايستيشن", "بلي ستيشن", "ساعه", "ساعتي", "سماع", "شاشه تلفزيون", "تلفزيون", "كاميرا"]);
      const r = other ? null : await repairPrice(raw);
      if (r) return r;
      if (other) return askUs("هذا ما موجود بأسعار التصليح بالموقع 🙏", raw);
      if (/iphone|samsung|xiaomi|redmi|huawei|oppo|realme|infinix|tecno|honor|vivo|nokia|pixel|poco|\d/.test(mkey(raw))) return `${askUs("سعر تصليح هذا الموديل ما موجود بالموقع 🙏", raw)}<a href="/prices.html">شوف الأسعار الموجودة ←</a>`;
      return `نصلح كل أنواع الأعطال 🔧 (شاشات، بطاريات، منافذ شحن، سوفتوير، وغيرها).\nاكتبلي <b>موديل جهازك</b> ويه العطل، مثلاً: «سعر شاشة ايفون 13»\nأو شوف كل الأسعار: <a href="/prices.html">صفحة أسعار التصليح ←</a>`;
    }
    if (has(t, ["سعر", "بكم", "شكد", "اسعار", "كم سعر"])) { const r = await repairPrice(raw); if (r) return r; }

    // الرصيد والبطاقات («زين» وحدها تنحسب شركة بس إذا وياها كلمة تخص الرصيد)
    if (has(t, ["كورك"])) return `📶 رصيد كورك ما متوفر عدنا، بس عدنا آسياسيل وزين.\n<a href="/#credit" onclick="document.querySelector('.ai .x').click()">شوف الفئات والأسعار ←</a>`;
    const crCo = has(t, ["اسيا"]) ? "asiacell" : /(^|\s)زين(\s|\d|[؟?]|$)/.test(t) && (has(t, ["رصيد", "كارت", "كرت", "بطاق", "تعبي", "فيات"]) || /زين\s*\d/.test(t) || /^(شكد|سعر|اسعار|بكم|عندكم|اكو|اريد|\s|؟|\?)+زين[\s؟?]*$/.test(t)) ? "zain" : null;
    if (crCo || (has(t, ["رصيد", "كارت", "كرت", "بطاقه", "بطاقات", "تعبيه", "تعبئه"]) && !has(t, ["ميموري", "ذاكره", "رام", "ماستر", "فيزا"]))) {
      const C = window.ALMAS_CREDIT; if (C) await C.ready;
      const link = `<a href="/#credit" onclick="document.querySelector('.ai .x').click()">شوف كل الفئات والأسعار ←</a>`;
      if (C && crCo) {
        const co = C.COS.find(c => c.id === crCo), list = C.cards[crCo] || [];
        const am = (t.replace(/,/g, "").match(/\d+/) || [])[0], amt = am ? (Number(am) < 1000 ? Number(am) * 1000 : Number(am)) : null, one = list.find(c => c.cur === "USD" && c.amount === Number(am)) || list.find(c => c.cur !== "USD" && c.amount === amt);
        const go = (m, l) => `<a class="wa" href="${C.wa(m)}" target="_blank" rel="noopener">💬 ${l}</a>`;
        if (one) return `📶 بطاقة <b>${co.name}</b> فئة <b dir="ltr">${C.am(one)}</b>${one.price != null ? `\nالسعر: <b>${num(one.price)} د.ع</b>` : ""}\n${go(C.msg(co, one), "اطلبها على واتساب")}`;
        if (list.length) return `📶 فئات <b>${co.name}</b> المتوفرة:${list.map(c => `<div class="row"><span dir="ltr">${C.am(c)}</span><span><b>${c.price != null ? num(c.price) + " د.ع" : "اسأل"}</b></span></div>`).join("")}\n${link}`;
        return `📶 عدنا رصيد <b>${co.name}</b>. راسلنا ونگلك الفئات المتوفرة وأسعارها:${contacts(`مرحبا شركة الماس، أريد أسأل عن رصيد ${co.name}`)}`;
      }
      return `📶 عدنا رصيد وبطاقات آسياسيل وزين.\nاكتبلي الشركة والفئة، مثلاً: «كارت زين 10»\n${link}`;
    }

    // العروض
    if (has(t, ["عرض", "عروض", "خصم", "تخفيض", "تنزيل", "اوفر"])) {
      const now = Date.now();
      const list = (await A.offers()).filter(o => o.ends > now);
      if (!list.length) return `هسه ماكو عرض فعّال بالموقع 🙏 تابعنا على الإنستا حتى توصلك العروض أول بأول، أو اسألنا:${contacts("مرحبا شركة الماس، أكو عروض هسه؟")}`;
      const mn = (n, c) => n == null ? "" : c === "USD" ? "$" + num(n) : num(n) + " د.ع";
      return `🔥 العروض الحالية:${list.map(o => `<div class="row"><span>${esc(o.title)}</span><span><b>${mn(o.newPrice, o.currency)}</b></span></div>`).join("")}\n<a href="/#offers" onclick="document.querySelector('.ai .x').click()">شوف العروض بالصور ←</a>`;
    }

    // المستعمل
    if (has(t, ["مستعمل", "مستخدم", "مستعمله", "نضيف", "ايفون", "سامسونج", "تلفون", "موبايل", "جهاز"]) && !has(t, ["شاحن", "كفر", "سماع", "كيبل", "لاصق", "لزك", "باوربانك", "حامل"])) {
      const list = await A.usedList();
      if (!list.length) return askUs("حالياً ماكو أجهزة مستعملة معروضة بالموقع 🙏", raw);
      // موديل معين وما موجود بالقائمة، أو جهاز جديد (الموقع يعرض المستعمل بس)
      const nums = (mkey(raw).match(/\d+/g) || []), all = `<a href="/#used">شوف الأجهزة المستعملة الموجودة ←</a>`;
      if (nums.length && !list.some(d => { const m = mkey(d.model).match(/\d+/g) || []; return nums.some(n => m.includes(n)); })) return `${askUs("ما لگيت هذا الجهاز بالموقع 🙏", raw)}${all}`;
      if (has(t, ["جديد"])) return `${askUs("أسعار الأجهزة الجديدة ما موجودة بالموقع 🙏", raw)}${all}`;
      const mn = d => d.price == null ? "اسأل" : d.currency === "IQD" ? num(d.price) + " د.ع" : "$" + num(d.price);
      return `📱 الأجهزة المستعملة المتوفرة:${list.slice(0, 8).map(d => `<div class="row"><span dir="ltr">${esc(d.model)}${d.storage ? " · " + esc(d.storage) : ""}</span><span><b>${mn(d)}</b>${d.status === "reserved" ? " (محجوز)" : ""}</span></div>`).join("")}\n<a href="/#used" onclick="document.querySelector('.ai .x').click()">شوفها بالتفصيل ←</a>`;
    }

    // الدوام
    if (!has(t, ["ساعه ذكي", "ساعات", "ووتش", "ساعه ابل", "سوار"]) && has(t, ["دوام", "متواجد", "مسدود", "مفتوح", "تفتح", "تسدون", "تسد", "تغلق", "ساعه", "الساعة", "وكت", "وقت", "باچر", "باكر", "الجمعه"]))
      return `🕘 دوامنا <b>يومياً</b> من الساعة 9 الصبح لحد 12 بالليل.\n${A.isOpen() ? "هسه إحنا <b>متواجدين</b> ✅" : A.closedText() !== "المحل مسدود هسه" ? `<b>${esc(A.closedText())}</b>` : "هسه إحنا <b>غير متواجدين</b>، ونكون متواجدين من الساعة 9 الصبح 🌙"}`;

    // العنوان
    if (has(t, ["وين", "عنوان", "موقع", "مكان", "محلكم", "المحل", "لوكيشن", "خريطه", "الخرائط", "اوصل"]))
      return `📍 عنوانا: <b>${ADDRESS}</b>.\n${window.ALMAS_LOC ? `<a href="#shop-map">شوف المحل بالخريطة ←</a>\n` : ""}إذا ما تعرف تجي، دزلنا وندلّك 🙏\n${waBtn("مرحبا، أريد أعرف الطريق للمحل")}`;

    // التوصيل (مع السعر حسب المحافظة إذا محدد)
    const SH = window.ALMAS_SHIP, gn = s => norm(s).replace(/\s+/g, "").replace(/^ال/, "");
    const tg = t.replace(/\s+/g, "");
    const govHit = SH ? SH.GOVS.find(g => tg.includes(gn(g)) || (g === "ميسان" && has(t, ["العماره", "قلعه صالح", "قلعة صالح"]))) : null;
    if (govHit || has(t, ["توصيل", "يوصل", "توصلون", "ديلفري", "محافظ", "شحن للمحافظات", "اجره", "اجور"])) {
      if (SH) await SH.ready;
      const r = govHit && SH && SH.get(govHit);
      if (r) return `🚚 التوصيل إلى <b>${govHit}</b>: <b>${SH.money(r.price)}</b>${r.days ? `\nالمدة التقريبية: ${esc(r.days)}` : ""}\nوتنضاف الأجرة تلقائياً بالسلة لما تختار محافظتك.`;
      return `🚚 نوصل لـ<b>كل محافظات العراق</b>.\n${SH && SH.rates ? `اكتبلي اسم محافظتك وأگلك الأجرة والمدة، أو <a href="/#delivery" onclick="document.querySelector('.ai .x').click()">شوف جدول الأجور ←</a>` : "ضيف اللي تريده للسلة وكمل الطلب، أو دزلنا على واتساب ونرتبها إلك."}\n${waBtn("مرحبا، أريد أطلب ويه توصيل")}`;
    }

    // كيف أطلب
    if (has(t, ["اطلب", "اشتري", "طلب", "سله"]))
      return `🛒 الطلب سهل:\n1. اختار المنتج واضغط «أضف للسلة»\n2. افتح السلة فوگ وكمل الطلب\n3. سجّل بحساب Google واكتب عنوانك\nوطلبك يوصلنا جاهز، ونتصل بيك للتأكيد 👍\nتگدر تتابع طلباتك من <a href="/account.html">حسابي ←</a>`;

    // المنتجات
    const prods = (window.ALMAS_PRODUCTS ? window.ALMAS_PRODUCTS() : []).filter(p => !p.hidden);
    const STOP = ["عندكم", "عدكم", "موجود", "موجوده", "يوجد", "اريد", "شنو", "اكو", "متوفر", "متوفره", "سعر", "بكم", "شكد", "هذا", "هاي", "عندك", "ممكن", "اخذ", "احتاج", "عيني", "اخوي", "لو", "يعني", "هسه", "بيش", "منتجات", "منتجاتكم", "اكسسوار", "اكسسوارات", "الموقع", "بالموقع", "بالمحل", "المحل", "تبيعون", "مال"];
    const words = t.replace(/[؟?!.،,]/g, " ").split(/\s+/).filter(w => w.length > 2 && !STOP.includes(w)), hay = p => norm([p.name, p.brand, p.desc].filter(Boolean).join(" "));
    const found = prods.map(p => [words.filter(w => hay(p).includes(w)).length, p]).filter(x => x[0]).sort((a, b) => b[0] - a[0]).map(x => x[1]);
    const shop = has(t, ["شاحن", "كفر", "سماع", "ايربود", "لاصق", "لزك", "كيبل", "واير", "باوربانك", "حامل", "ساعات", "ووتش", "ساعه ذكي", "اكسسوار", "منتجات", "عندكم", "عدكم", "تبيعون", "متوفر"]);
    const plink = `<a href="/#products">شوف المنتجات ←</a>`;
    if (found.length) {
      const miss = words.some(w => !found.some(p => hay(p).includes(w)));
      return `🛍️ لگيتلك:${found.slice(0, 6).map(p => `<div class="row"><span>${esc(p.name)}</span><span><b>${p.price ? num(p.price) + " د.ع" : "اسأل"}</b></span></div>`).join("")}\n<a href="/#products">شوفها وضيفها للسلة ←</a>${miss ? `\nإذا تريد غيره راسلنا:${contacts("مرحبا شركة الماس، عندي سؤال: " + raw)}` : ""}`;
    }
    if (shop && !words.length && prods.length) return `🛍️ كل اللي معروض بالموقع تلگاه هنا:\n${plink}\nوإذا تدور على شي ما لگيته، راسلنا:${contacts("مرحبا، أدور على: ")}`;
    if (shop) return `${askUs("هذا ما لگيته بالموقع، بس يمكن موجود بالمحل 🙏", raw)}${plink}`;

    // التواصل
    if (has(t, ["رقم", "اتصل", "تلفونكم", "انستا", "انستغرام", "تواصل", "موظف", "صاحب", "انسان", "واتساب", "واتس", "شخص"]))
      return `📞 تگدر تكلمنا مباشرة على هاي الحسابات، ونفس الرقم للاتصال:${contacts()}`;

    // تحية وشكر
    if (has(t, ["شكرا", "تسلم", "مشكور", "عاشت ايدك", "ممنون"])) return `العفو، بالخدمة دائماً 🌹`;
    if (has(t, ["هلا", "مرحبا", "السلام", "سلام", "هاي", "صباح", "مساء", "شلونك"])) return `هلا بيك وغلا 🌹 شلون أگدر أساعدك؟\nتگدر تسأل عن الأسعار، العروض، حالة جهازك بالصيانة، أو أي شي يخص المحل.`;

    return askUs("هذا ما عندي جوابه 🙏", raw);
  }
})();
