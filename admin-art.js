/* =====================================================
   مربع «صمّم الصورة» بلوحة التحكم. نفسه للمنتجات والأجهزة المستعملة والعروض.
   القص بـ ai-cut.js والرسم بـ product-art.js، وهذا الملف يربطهم بالنموذج.
   artist({...}) يرجع أدوات لنموذج واحد:
   - get: دالة ترجع مصفوفة الصور (أول وحدة الغلاف)      - redraw: إعادة رسم الصور بالنموذج
   - spec: شنو ينكتب على الصورة، من خانات النموذج       - fields: الخانات اللي إذا تغيرت ينكتب من جديد
   - onFirst(file): أول صورة قبل ما تنقص. ترجع مربعات المنتج بالصورة أو null (admin-brand.js)
   - plain: الصورة بدون تصميم     - out: الصورة المصممة (canvas ← نص)     - W: العرض (الارتفاع 1000 دايماً)
   - coverOnly: يصمم الغلاف وحده، وباقي الصور تبقى مثل ما هي
   كل صورة مصممة إلها سجل: {orig: الأصلية, art: القطعة المقصوصة, pack: نسختها المحفوظة, k: شنو مكتوب عليها, on}
   ===================================================== */
const SWA = { blue: "linear-gradient(135deg,#5cc4ff,#0b2f86)", white: "linear-gradient(135deg,#fff,#cfe6f7)", gold: "linear-gradient(135deg,#e7bf6a,#1a130a)", auto: "conic-gradient(#ff5a5a,#ffc83d,#3ddc84,#35a7ff,#b05cff,#ff5a5a)" };
const STN = { blue: "أزرق المحل", white: "أبيض", gold: "أسود وذهبي", auto: "لون المنتج" };
const VER = 2; // شكل التصميم. إذا تغير الشكل زيده واحد، والمنتجات القديمة تنرسم من جديد من تفتحها وتحفظها
let lib = null, pc = null;
const mod = () => lib = lib || import("/product-art.js").then(m => {
  m.onProgress(p => { pc = p; document.querySelectorAll(".art.wait").forEach(b => { const bar = b.querySelector(".pbar"), t = b.querySelector("[data-pt]"); if (p < 100) { bar.classList.remove("go"); bar.style.setProperty("--p", p + "%"); t.textContent = `أول مرة بس: ينزّل ملفات الذكاء (${p}%)`; } else { bar.classList.add("go"); t.textContent = WAIT; } }); }); return m;
}).catch(e => { lib = null; throw e; });
const WAIT = "يقص الخلفية، يحسّن الإضاءة، ويكتب على الصورة. أقل من نص دقيقة.";

export function artist(o) {
  const { $, A, ic, loadImg, toast } = o.d, W = o.W || 1000, box = $(o.box), sw = $(o.sw); let arts = new Map(), sty = "blue", gen = 0, tm, q = Promise.resolve(), msg = "", pick = null;
  const auto = () => A.store.get("almas-art", true) !== false, key = i => JSON.stringify(i ? [sty, o.spec().brand] : [sty, o.spec()]), T = { busy: 0 };

  // فتح النموذج: r.art محفوظة ويا المنتج أو الجهاز أو العرض
  T.open = r => {
    arts = new Map(); gen++; msg = ""; T.busy = 0; pick = null; const im = o.get(); sty = STN[r?.art?.style] ? r.art.style : A.store.get("almas-art-s", "blue"); if (!STN[sty]) sty = "blue"; sw.checked = auto();
    if (r?.art && im[0]) { arts.set(im[0], { orig: null, art: null, pack: r.art.cut ? r.art : null, k: r.art.v === VER ? "" : "قديم", on: true }); if (r.art.v !== VER) T.soon(300); } // تصميم بشكل قديم ينرسم من جديد
    setTimeout(() => { const e = arts.get(o.get()[0]); if (e && !e.k) e.k = key(0); }); if (auto()) mod().then(m => m.warm()).catch(() => {});
  };
  const paint = async (e, cover) => { const m = await mod(); e.art = e.art || await m.unpackArt(e.pack); return o.out(await m.drawArt(e.art, o.spec(), sty, cover, W)); };
  const make = async (file, orig, cover, boxes) => { const m = await mod(), art = await m.makeArt(await loadImg(file), boxes); if (!art.fail && art.mode === "photo") msg = "القص ما كان أكيد، فخلينا الصورة كاملة داخل إطار. إذا تريد قص، حدد المنتج بإصبعك."; if (art.fail) msg = "ما گدر الذكاء يشتغل هسه، فانحطت الصورة كاملة داخل التصميم. تأكد من الإنترنت وجرب مرة ثانية."; const e = { orig, file, art, pack: null, k: key(cover ? 0 : 1), on: true }; return [await paint(e, cover), e]; };
  // يعيد رسم اللي تغيرت كتابته أو لونه أو مكانه. كل الرسم بالدور حتى ما تتداخل صورة ويا صورة
  T.draw = () => q = q.then(async () => {
    const g = gen, im = o.get(); let ch = false; for (let i = 0; arts.size && i < im.length; i++) {
      const cur = im[i], e = arts.get(cur); if (!e) continue;
      if (o.coverOnly && i) { if (e.on && e.orig) { arts.delete(cur); e.on = false; im[i] = e.orig; arts.set(e.orig, e); ch = true; } continue; }   // نزل من الغلاف: ترجع صورته الحقيقية
      const k = key(i); if (!(e.art || e.pack) || (e.on && e.k === k) || (!e.on && !sw.checked)) continue;
      const u = await paint(e, i === 0); if (g !== gen) return; const at = im.indexOf(cur); if (at < 0) continue; arts.delete(cur); e.k = k; e.on = true; arts.set(u, e); im[at] = u; ch = true;
    } if (ch) o.redraw(); else if (g === gen) T.box();
  }).catch(e => console.warn(e));
  T.soon = (ms = 450) => { clearTimeout(tm); if (arts.size) tm = setTimeout(T.draw, ms); };
  T.flush = () => { clearTimeout(tm); return T.draw(); };
  // تغير ترتيب الصور أو انحذفت وحدة: الغلاف الجديد يتصمم إذا الخيار شغال
  T.moved = async gone => { if (gone) arts.delete(gone); const e = arts.get(o.get()[0]); await T.flush(); if (o.coverOnly && sw.checked && e && !e.on && !e.art) await design(e.file, e.orig); };
  T.add = async files => {
    const g = gen, im = o.get(), on = sw.checked; T.busy = files.length; msg = ""; o.redraw();
    for (const f of files) {
      try {
        let u = await o.plain(f), e = null; const cover = !im.length; let bx = null; if (on && cover && T.onFirst) { bx = await Promise.race([T.onFirst(f), new Promise(r => setTimeout(r, 9000, null))]).catch(() => null); if (g !== gen) return; } if (on && (cover || !o.coverOnly)) try { [u, e] = await make(f, u, cover, bx); } catch (x) { console.warn(x); msg = "ما گدرنا نصمم وحدة من الصور، فبقت مثل ما هي."; } else if (o.coverOnly) e = { orig: u, file: f, art: null, pack: null, k: "", on: false };
        if (g !== gen) return; im.push(u); if (e) arts.set(u, e);
      } catch { toast("وحدة من الصور ما انقرت، جرب غيرها"); }
      if (g !== gen) return; T.busy--; o.redraw();
    } T.soon(0);
  };
  // يفرغ الصور ويوقف أي تصميم شغال، ويرجع الصور القديمة حتى تگدر ترجعها
  T.clear = () => { gen++; clearTimeout(tm); T.busy = 0; msg = ""; pick = null; const im = o.get(); return im.splice(0, im.length); };
  // إعادة القص داخل مربعات محددة (إصبعك، أو مكان المنتج مثل ما قراه الذكاء)
  T.recut = async boxes => { const e = arts.get(o.get()[0]); if (e?.on && !e.orig) return; await design(e?.file || e?.orig, e?.orig, boxes); };
  T.source = () => { const e = arts.get(o.get()[0]); return e?.on ? e.orig : o.get()[0]; };
  const design = async (file, orig, boxes) => {
    const im = o.get(), cur = im[0], g = gen, was = sw.checked; if (!cur || T.busy) return; pick = null; msg = ""; T.busy = 1; sw.checked = true; o.redraw();
    try { const [u, e] = await make(file || cur, orig || cur, true, boxes); if (g === gen) { const at = im.indexOf(cur); if (at >= 0) { im[at] = u; arts.delete(cur); arts.set(u, e); } } } catch (x) { console.warn(x); msg = "ما گدرنا نصمم هاي الصورة."; }
    if (g === gen) { T.busy = 0; sw.checked = was; o.redraw(); T.soon(0); }
  };
  T.on = () => !!arts.get(o.get()[0])?.on;
  // اللي ينحفظ بقاعدة البيانات: القطعة المقصوصة، حتى الكتابة تتغير بعدين بدون ما ترفع الصورة من جديد
  T.pack = async () => { const e = arts.get(o.get()[0]); if (!e?.on) return null; try { const k = e.art ? (await mod()).packArt(e.art) : e.pack; return { ...(k ? { cut: k.cut, mode: k.mode, hue: k.hue ?? null } : { cut: null }), style: sty, v: VER }; } catch { return { cut: null, style: sty, v: VER }; } };
  // نسخة الكارت الصغير: الاسم وحده وبخط كبير، لأن المواصفات مكتوبة جوه الصورة بالكارت
  T.card = async () => { const e = arts.get(o.get()[0]); if (!e?.on || !(e.art || e.pack)) return null; const m = await mod(); e.art = e.art || await m.unpackArt(e.pack); return m.drawArt(e.art, { ...o.spec(), chips: [], big: true }, sty, true, W); };
  T.box = () => {
    const im = o.get(), r = arts.get(im[0]), e = r?.on ? r : null, wait = T.busy && sw.checked; box.hidden = !(wait || im.length); box.classList.toggle("wait", !!wait); if (box.hidden) return;
    if (wait) { box.innerHTML = `<div><b>جاري تصميم الصورة...</b><p data-pt>${pc != null && pc < 100 ? `أول مرة بس: ينزّل ملفات الذكاء (${pc}%)` : WAIT}</p><div class="pbar go"><i></i></div></div>`; return; }
    if (pick) { // تحديد المنتج بالإصبع: مربع على الصورة الأصلية
      box.classList.add("wait"); box.innerHTML = `<div><b>حدد المنتج</b><p>اسحب بإصبعك مربع حوالي المنتج بس، بدون الكتابة اللي حوله.</p><div class="crp" data-crp><img src="${A.esc(pick.src)}" alt="الصورة الأصلية" draggable="false"><i ${pick.r ? "" : "hidden"}></i></div><div class="crb"><button type="button" class="btn btn-p btn-s" data-cx ${pick.r ? "" : "disabled"}>قص هذا الجزء</button><button type="button" class="btn btn-g btn-s" data-cn>رجوع</button></div></div>`; if (pick.r) mark(); return; }
    const can = e && (e.art || e.pack), noName = can && !o.spec().name;
    box.innerHTML = `<img src="${A.esc(im[0])}" alt="صورة الغلاف"><div><b>${e ? "الغلاف مصمم" : "الغلاف بدون تصميم"}</b><p>${msg || (noName ? o.noName : can ? o.hint : e ? "حتى تغير الكتابة ارفع الصورة الأصلية من جديد." : "اضغط الزر حتى الذكاء يقصها ويرتبها ويكتب عليها.")}</p>
    ${can ? `<div class="sty" role="group" aria-label="لون التصميم">${Object.entries(STN).map(([k, t]) => `<button type="button" data-as="${k}" aria-pressed="${k === sty}" style="--sw:${SWA[k]}">${t}</button>`).join("")}</div>` : ""}
    <div class="crb">${e ? (e.orig ? `<button type="button" class="btn btn-g btn-s" data-ax>${ic("edit")}القص مو مضبوط؟ حدد المنتج</button><button type="button" class="btn btn-g btn-s" data-ao>رجّع الصورة الأصلية</button>` : "") : `<button type="button" class="btn btn-p btn-s" data-am>${ic("image")}صمّم الغلاف</button><button type="button" class="btn btn-g btn-s" data-ax>${ic("edit")}حدد المنتج</button>`}</div></div>`;
  };
  const mark = () => { const i = box.querySelector(".crp i"), [a, b, c, d] = pick.r; i.hidden = false; i.style.cssText = `left:${a * 100}%;top:${b * 100}%;width:${(c - a) * 100}%;height:${(d - b) * 100}%`; box.querySelector("[data-cx]").disabled = c - a < .06 || d - b < .06; };
  box.addEventListener("pointerdown", e => { const p = e.target.closest("[data-crp]"); if (!p || !pick) return; e.preventDefault(); const r = p.getBoundingClientRect(), at = v => [Math.max(0, Math.min(1, (v.clientX - r.left) / r.width)), Math.max(0, Math.min(1, (v.clientY - r.top) / r.height))], s = at(e); try { p.setPointerCapture(e.pointerId); } catch {}
    const mv = v => { const t = at(v); pick.r = [Math.min(s[0], t[0]), Math.min(s[1], t[1]), Math.max(s[0], t[0]), Math.max(s[1], t[1])]; mark(); }, up = () => { p.removeEventListener("pointermove", mv); p.removeEventListener("pointerup", up); p.removeEventListener("pointercancel", up); }; p.addEventListener("pointermove", mv); p.addEventListener("pointerup", up); p.addEventListener("pointercancel", up); });
  box.onclick = e => {
    if (e.target.closest("[data-ax]")) { const src = T.source(); if (src && !T.busy) { pick = { src, r: null }; T.box(); } return; }
    if (e.target.closest("[data-cn]")) { pick = null; T.box(); return; }
    if (e.target.closest("[data-cx]")) { const r = pick?.r; if (r) T.recut([r]); return; }
    const s = e.target.closest("[data-as]"), im = o.get(); if (s) { sty = s.dataset.as; A.store.set("almas-art-s", sty); T.box(); T.soon(0); return; }
    if (e.target.closest("[data-ao]")) { const x = arts.get(im[0]); if (x?.orig) { clearTimeout(tm); arts.delete(im[0]); im[0] = x.orig; msg = ""; o.redraw(); } return; }
    if (e.target.closest("[data-am]")) { const x = arts.get(im[0]); design(x?.file, x?.orig); }
  };
  sw.onchange = () => { A.store.set("almas-art", sw.checked); T.box(); };
  o.fields.forEach(id => ["input", "change"].forEach(ev => $(id).addEventListener(ev, () => T.soon())));
  return T;
}
