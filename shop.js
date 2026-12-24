/* =====================================================
   مزايا المتجر فوق قائمة المنتجات:
   المفضلة، آخر ما شفت، مقارنة الهواتف، «اختار جهازك»، مواصفات الهاتف، والفيديو.
   يحتاج config.js و common.js قبله، ويشتغل بالرئيسية وبصفحة المفضلة والمقارنة.
   ===================================================== */
(function () {
  const A = window.ALMAS, esc = A.esc, S = A.store;
  const I = {
    heart: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.500S3.500 15.600 3.500 9.400A4.700 4.700 0 0 1 12 6.700a4.700 4.700 0 0 1 8.500 2.700c0 6.200-8.500 11.100-8.500 11.100z"/></svg>',
    cmp: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.500" y="4" width="7" height="16" rx="1.800"/><rect x="13.500" y="4" width="7" height="16" rx="1.800"/></svg>',
    phone: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="2" width="12" height="20" rx="2.500"/><path d="M11 18h2"/></svg>',
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.500v13l11-6.500z" fill="currentColor"/></svg>'
  };
  A.icons = I;

  const css = `
  .hbtn{position:absolute;top:8px;left:8px;z-index:2;display:grid;place-items:center;width:38px;height:38px;border:0;border-radius:50%;background:rgba(255,255,255,.92);color:#0a2f5c;cursor:pointer;box-shadow:0 2px 8px rgba(7,31,61,.22)}
  .hbtn::after{content:"";position:absolute;inset:-4px}
  .hbtn svg,.pimg .hbtn svg,.dc-img .hbtn svg,.cbtn svg,.dv svg,.x-hbtn .hh{width:21px;height:21px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}
  .pimg .hbtn svg,.dc-img .hbtn svg{color:inherit;opacity:1}
  .pv-gal .hbtn{top:12px;left:auto;right:12px}
  .hbtn[aria-pressed="true"]{color:#d6244f}.hbtn[aria-pressed="true"] svg{fill:currentColor}
  .cbtn{display:flex;align-items:center;justify-content:center;gap:7px;width:100%;min-height:38px;margin-top:7px;border:1.5px solid var(--line);border-radius:12px;background:none;color:var(--navy);font:inherit;font-weight:700;font-size:.86rem;cursor:pointer}
  .cbtn svg{width:18px;height:18px}
  .cbtn[aria-pressed="true"]{border-color:var(--blue);background:var(--ice);color:var(--blue)}
  html[data-theme="dark"] .cbtn{color:#e4ecf6}html[data-theme="dark"] .cbtn[aria-pressed="true"]{color:#8fe3f5;border-color:#3d86c9}
  .hbtn:focus-visible,.cbtn:focus-visible,.dv select:focus-visible,.dv button:focus-visible,.rv a:focus-visible,.ctray a:focus-visible,.ctray button:focus-visible{outline:3px solid var(--cyan);outline-offset:2px}
  .pout{position:absolute;inset:auto 0 0;padding:6px;background:rgba(7,31,61,.82);color:#fff;font-weight:700;font-size:.82rem;text-align:center}
  .dv{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:12px 14px;border:1.5px solid var(--line);border-radius:16px;background:var(--card,#fff)}
  .dv>span{display:flex;align-items:center;gap:8px;font-weight:800;color:var(--navy);white-space:nowrap}.dv>span svg{color:var(--blue)}
  html[data-theme="dark"] .dv>span{color:#e4ecf6}html[data-theme="dark"] .dv>span svg{color:#8fe3f5}
  .dv select{flex:1 1 130px;min-width:0;height:44px;border:1.5px solid var(--line);border-radius:12px;background:var(--bg);color:inherit;font:inherit;font-size:16px;padding:6px 10px}
  .dv button{height:44px;padding:0 14px;border:0;border-radius:12px;background:var(--ice);color:var(--blue);font:inherit;font-weight:800;cursor:pointer}
  html[data-theme="dark"] .dv button{color:#8fe3f5}
  .dv p{flex:1 1 100%;font-size:.85rem;color:var(--muted)}
  .rv{margin:0 0 26px}.rv h3{font-size:1.05rem;color:var(--navy);margin-bottom:10px}html[data-theme="dark"] .rv h3{color:#e4ecf6}
  .rv div{display:flex;gap:10px;overflow-x:auto;padding:2px 2px 8px;scrollbar-width:thin}
  .rv a{flex:0 0 112px;display:flex;flex-direction:column;gap:5px;font-size:.8rem;line-height:1.5;color:var(--text);cursor:pointer}
  .rv a i{position:relative;display:grid;place-items:center;aspect-ratio:1;border-radius:13px;overflow:hidden;background:var(--ice);border:1px solid var(--line);color:var(--blue)}
  .rv a i img{width:100%;height:100%;object-fit:cover}.rv a i svg{width:34px;height:34px;fill:none;stroke:currentColor;stroke-width:1.6}
  .rv a span{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.rv a b{color:var(--blue);font-size:.82rem}html[data-theme="dark"] .rv a b{color:#6cc4ff}
  .pv-b .rv{margin:18px 0 0}.pv-b .rv a{flex-basis:98px}
  .psp{display:grid;grid-template-columns:auto 1fr;margin:4px 0 14px;border:1px solid var(--line);border-radius:14px;overflow:hidden;font-size:.92rem}
  .psp dt,.psp dd{padding:8px 13px}.psp dt{color:var(--muted)}.psp dd{font-weight:700;overflow-wrap:anywhere}.psp>:nth-child(n+3){border-top:1px solid var(--line)}
  .pfit{font-size:.9rem;color:var(--muted);margin:0 0 12px}.pfit b{color:var(--text)}
  .ctray{position:fixed;inset:auto 0 0;z-index:55;display:none;align-items:center;justify-content:center;gap:12px;flex-wrap:wrap;padding:11px 16px calc(11px + env(safe-area-inset-bottom));background:#071f3d;color:#fff;box-shadow:0 -10px 30px -12px rgba(0,0,0,.5)}
  .ctray.on{display:flex}.ctray b{font-weight:700}
  .ctray a{display:inline-flex;align-items:center;min-height:42px;padding:0 20px;border-radius:12px;background:#fff;color:#0a2f5c;font-weight:800}
  .ctray button{min-height:42px;padding:0 12px;border:0;background:none;color:#c6d8ec;font:inherit;font-weight:700;cursor:pointer}
  body:has(.ctray.on) .ai-btn{bottom:84px}
  @media(max-width:560px){.ctray{gap:8px;flex-wrap:nowrap;justify-content:space-between;font-size:.88rem}.ctray a{padding:0 13px;white-space:nowrap}.ctray button{padding:0 6px}}
  .vplay{position:relative;width:100%;height:100%;border:0;padding:0;background:#071f3d;cursor:pointer;display:grid;place-items:center;overflow:hidden}
  .vplay img{position:absolute;inset:0;width:100%;height:100%!important;object-fit:cover;opacity:.72;margin:0!important}
  .vplay i{position:relative;display:grid;place-items:center;width:74px;height:74px;border-radius:50%;background:rgba(255,255,255,.95);color:#0a2f5c;box-shadow:0 10px 30px -8px rgba(0,0,0,.6)}.vplay i svg{width:38px;height:38px;margin-inline-start:3px}
  .vplay b{position:absolute;bottom:18px;color:#fff;font:700 .95rem Cairo,sans-serif;text-shadow:0 1px 6px #000}
  .vframe{width:100%;height:100%;border:0;background:#000;flex:1}
  .pv-thumbs .vt{display:grid;place-items:center;background:#071f3d;color:#fff}.pv-thumbs .vt svg{width:24px;height:24px}
  @media(max-width:640px){.hbtn{width:34px;height:34px;top:6px;left:6px}.pv-gal .hbtn{width:38px;height:38px}.dv{padding:10px;gap:8px}.dv>span{flex:1 1 100%;font-size:.92rem}.cbtn{font-size:.78rem}}`;
  const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  /* ---------- المفضلة ---------- */
  const favs = A.favs = () => S.get("almas-fav", []);
  A.isFav = id => favs().includes(id);
  A.heart = id => `<button type="button" class="hbtn" data-fav="${esc(id)}" aria-pressed="${A.isFav(id)}" aria-label="المفضلة">${I.heart}</button>`;
  A.setFavs = l => { S.set("almas-fav", l.slice(0, 200)); paintFav(); window.dispatchEvent(new Event("almas:fav")); };
  const paintFav = () => { const l = favs(); document.querySelectorAll("[data-fav]").forEach(b => { const on = l.includes(b.dataset.fav); b.setAttribute("aria-pressed", on); b.title = on ? "شيله من المفضلة" : "ضيفه للمفضلة"; }); const n = document.getElementById("x-favn"); if (n) { n.textContent = l.length; n.hidden = !l.length; } };
  A.paintFav = paintFav;

  /* ---------- آخر ما شفت ---------- */
  A.recent = () => S.get("almas-seen", []);
  A.see = id => S.set("almas-seen", [id, ...A.recent().filter(x => x !== id)].slice(0, 9));
  const mini = p => `<a data-open="${esc(p.id)}" href="/?p=${encodeURIComponent(p.id)}"><i>${A.cover(p) ? `<img src="${esc(A.src(A.cover(p)))}" alt="" loading="lazy">` : I.phone}</i><span>${esc(p.name)}</span>${p.price ? `<b>${A.fmt(p.price)}</b>` : ""}</a>`;
  A.strip = (title, list, id = "") => list.length ? `<div class="rv" ${id ? `id="${id}"` : ""}><h3>${title}</h3><div>${list.map(mini).join("")}</div></div>` : "";
  // المنتج اللي انحذف من المتجر ينشال من المفضلة ومن «شفتها مؤخراً» وحده
  A.prune = list => { if (!list.length) return; const ok = new Set(list.map(p => p.id)), f = favs(), r = A.recent(); if (f.some(x => !ok.has(x))) A.setFavs(f.filter(x => ok.has(x))); if (r.some(x => !ok.has(x))) S.set("almas-seen", r.filter(x => ok.has(x))); };

  /* ---------- المقارنة: لحد 3 هواتف، والمستعمل رمزه يبدي بـ u: ---------- */
  const cmp = A.cmp = () => S.get("almas-cmp", []), say = t => { const b = tray.querySelector("b"); b.textContent = t; clearTimeout(say.t); say.t = setTimeout(paintCmp, 2600); };
  A.cmpBtn = (id, name) => `<button type="button" class="cbtn" data-cmp="${esc(id)}" aria-pressed="${cmp().includes(id)}">${I.cmp}<span>${cmp().includes(id) ? "بالمقارنة ✓" : "قارن"}</span></button>`;
  A.cmpUrl = ids => "/compare.html?ids=" + ids.map(encodeURIComponent).join(",");
  const tray = document.createElement("div"); tray.className = "ctray"; tray.setAttribute("role", "status"); tray.innerHTML = `<b></b><a href="/compare.html">شوف المقارنة</a><button type="button">إلغاء</button>`;
  const ONCMP = location.pathname.startsWith("/compare"); if (!ONCMP) document.body.appendChild(tray);
  tray.querySelector("button").onclick = () => { S.set("almas-cmp", []); paintCmp(); };
  function paintCmp() {
    const l = cmp(); document.querySelectorAll("[data-cmp]").forEach(b => { const on = l.includes(b.dataset.cmp); b.setAttribute("aria-pressed", on); b.querySelector("span").textContent = on ? "بالمقارنة ✓" : "قارن"; });
    tray.classList.toggle("on", !!l.length); tray.querySelector("a").href = A.cmpUrl(l); tray.querySelector("a").style.display = l.length > 1 ? "" : "none";
    tray.querySelector("b").textContent = l.length === 1 ? "اختار هاتف ثاني حتى تقارن" : `${l.length === 2 ? "هاتفين" : "3 هواتف"} بالمقارنة`;
  }
  A.paintCmp = paintCmp;
  document.addEventListener("click", e => {
    const f = e.target.closest("[data-fav]"); if (f) { e.preventDefault(); e.stopPropagation(); const l = favs(), id = f.dataset.fav; A.setFavs(l.includes(id) ? l.filter(x => x !== id) : [id, ...l]); return; }
    const c = e.target.closest("[data-cmp]"); if (!c) return; e.preventDefault(); e.stopPropagation(); const l = cmp(), id = c.dataset.cmp;
    if (!l.includes(id) && l.length >= 3) { say("الحد 3 هواتف، شيل واحد حتى تضيف غيره"); return; } S.set("almas-cmp", l.includes(id) ? l.filter(x => x !== id) : [...l, id]); paintCmp();
  }, true);

  /* ---------- مواصفات الهاتف ---------- */
  A.SPECS = [["mem", "الذاكرة"], ["ram", "الرام"], ["screen", "الشاشة"], ["cpu", "المعالج"], ["cam", "الكاميرا"], ["bat", "البطارية"]];
  A.specHTML = p => { const l = A.SPECS.filter(([k]) => p.specs && p.specs[k]); return l.length ? `<dl class="psp">${l.map(([k, t]) => `<dt>${t}</dt><dd><bdi>${esc(p.specs[k])}</bdi></dd>`).join("")}</dl>` : ""; };

  /* ---------- «اختار جهازك» ---------- */
  A.device = () => { const d = S.get("almas-device", null); return d && d.model ? d : null; };
  A.setDevice = d => { S.set("almas-device", d); window.dispatchEvent(new Event("almas:device")); };
  // الموديلات الجاهزة، وفوقها أي موديل مكتوب بالمنتجات
  A.modelMap = list => { const m = {}, has = new Set(); for (const b in window.ALMAS_MODELS || {}) { m[b] = [...window.ALMAS_MODELS[b]]; m[b].forEach(x => has.add(A.modelKey(x))); }
    const guess = s => { const n = A.norm(s); return Object.keys(m).find(b => n.includes(A.norm(b))) || (/iphone|ايفون/.test(n) ? "Apple" : /galaxy/.test(n) ? "Samsung" : /redmi|poco/.test(n) ? "Xiaomi" : "أجهزة ثانية"); };
    list.flatMap(p => p.models || []).forEach(x => { const k = A.modelKey(x); if (!k || has.has(k)) return; has.add(k); const b = guess(x); (m[b] = m[b] || []).unshift(String(x).trim()); }); return m; };
  A.devicePicker = (box, list) => {
    const m = A.modelMap(list), d = A.device(), b0 = d && (m[d.brand] ? d.brand : ""), opt = (v, on) => `<option ${on ? "selected" : ""}>${esc(v)}</option>`;
    box.innerHTML = `<span>${I.phone}اختار جهازك</span><select aria-label="ماركة جهازك"><option value="">الماركة</option>${Object.keys(m).map(b => opt(b, b === b0)).join("")}</select><select aria-label="موديل جهازك" ${b0 ? "" : "disabled"}><option value="">الموديل</option>${b0 ? m[b0].map(x => opt(x, A.modelKey(x) === A.modelKey(d.model))).join("") : ""}</select>${d ? `<button type="button">كل الأجهزة</button><p>${list.some(p => (p.models || []).some(x => A.modelKey(x) === A.modelKey(d.model))) ? "تشوف هسه الإكسسوارات اللي تناسب" : "ماكو بعد منتج خاص بهذا الجهاز، وهاي الإكسسوارات العامة اللي تناسب"} <b dir="ltr">${esc(d.model)}</b></p>` : ""}`;
    const [sb, sm] = box.querySelectorAll("select"); sb.onchange = () => { sm.innerHTML = `<option value="">الموديل</option>${(m[sb.value] || []).map(x => opt(x)).join("")}`; sm.disabled = !sb.value; if (d) A.setDevice(null); };
    sm.onchange = () => A.setDevice(sm.value ? { brand: sb.value, model: sm.value } : null); const x = box.querySelector("button"); if (x) x.onclick = () => A.setDevice(null);
  };
  // إكسسوارات مكتوب موديل هذا الهاتف عليها أول، وبعدها العامة
  A.accFor = (model, list) => { const l = list.filter(p => p.cat !== "phones" && !A.isOut(p) && A.fits(p, model)); return [...l.filter(p => (p.models || []).length), ...l.filter(p => !(p.models || []).length)].slice(0, 10); };

  /* ---------- الفيديو: ما يتحمل شي إلا من يضغط الزبون ---------- */
  A.video = u => { u = String(u || "").trim(); let m = u.match(/(?:youtube\.com\/(?:shorts\/|watch\?(?:[^#]*&)?v=|embed\/|live\/)|youtu\.be\/)([\w-]{11})/); if (m) return { src: `https://www.youtube-nocookie.com/embed/${m[1]}?autoplay=1&playsinline=1&rel=0`, thumb: `https://i.ytimg.com/vi/${m[1]}/hqdefault.jpg` };
    m = u.match(/instagram\.com\/(?:[\w.]+\/)?(reel|p|tv|reels)\/([\w-]+)/); return m ? { src: `https://www.instagram.com/${m[1] === "reels" ? "reel" : m[1]}/${m[2]}/embed/`, thumb: "" } : null; };
  A.videoSlide = (v, p) => `<button type="button" class="vplay" data-vid="${esc(v.src)}" aria-label="شغّل فيديو ${esc(p.name)}">${v.thumb || A.cover(p) ? `<img src="${esc(v.thumb || A.src(A.cover(p)))}" alt="" loading="lazy">` : ""}<i>${I.play}</i><b>شوف الفيديو</b></button>`;
  document.addEventListener("click", e => { const b = e.target.closest("[data-vid]"); if (!b) return; const f = document.createElement("iframe"); f.className = "vframe"; f.src = b.dataset.vid; f.title = "فيديو المنتج"; f.allow = "autoplay; encrypted-media; fullscreen; picture-in-picture"; f.allowFullscreen = true; b.replaceWith(f); });

  paintCmp();
})();
