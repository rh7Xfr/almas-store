/* =====================================================
   آراء زبائننا — شركة الماس
   الزبون يكتب رأيه بنفسه من /review.html، ويطلع هنا بعد موافقة المحل من لوحة التحكم.
   ماكو أي رأي مكتوب بالكود. إذا ماكو آراء (أو صار خلل بالتحميل) القسم ما ينعرض أبداً.
   ===================================================== */
(function () {
  const A = window.ALMAS, { esc } = A;
  const URL_Q = `${A.API.slice(0, -1)}:runQuery?${A.KEY}`;
  const before = document.getElementById("order"); if (!before) return;
  const str = f => f && f.stringValue || "";
  const FIRST = 6;

  fetch(URL_Q, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ structuredQuery: {
    select: { fields: ["name", "text", "stars", "created"].map(fieldPath => ({ fieldPath })) }, from: [{ collectionId: "reviews" }],
    where: { fieldFilter: { field: { fieldPath: "status" }, op: "EQUAL", value: { stringValue: "ok" } } }, limit: 200 } }) })
    .then(r => r.ok ? r.json() : Promise.reject()).then(rows => {
      const list = rows.filter(r => r.document).map(r => { const f = r.document.fields || {}; return { name: str(f.name).trim(), text: str(f.text).trim(), stars: +(f.stars && f.stars.integerValue) || 0, at: f.created ? Date.parse(f.created.timestampValue) : 0 }; })
        .filter(r => r.name && r.text && r.stars >= 1 && r.stars <= 5).sort((a, b) => b.at - a.at);
      if (list.length) build(list);
    }).catch(() => {});

  function build(list) {
    const css = `
    #reviews{scroll-margin-top:70px}
    .rv-grid{display:flex;flex-wrap:wrap;justify-content:center;align-items:flex-start;gap:16px}
    .rv{flex:0 1 348px;display:flex;flex-direction:column;gap:14px;margin:0;background:var(--card);border:1px solid var(--line);border-radius:20px;padding:20px;box-shadow:var(--shadow)}
    .rv blockquote{margin:0;font-size:1rem;line-height:1.85;white-space:pre-line;overflow-wrap:anywhere;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:5;overflow:hidden}
    .rv.open blockquote{-webkit-line-clamp:unset}
    .rv-st{display:flex;gap:3px;margin-bottom:10px}
    .rv-st svg{width:20px;height:20px;fill:none;stroke:#9aa9ba;stroke-width:1.5;stroke-linejoin:round}
    .rv-st svg.on{fill:#e08900;stroke:#e08900}
    .rv-avg{display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:6px 12px;margin:-14px 0 26px}
    .rv-avg .rv-st{margin:0}.rv-avg .rv-st svg{width:26px;height:26px}
    .rv-part{position:relative}.rv-part>div:last-child{position:absolute;top:0;inset-inline-start:0;overflow:hidden}.rv-part svg{flex:none}
    .rv-avg b{font-size:1.5rem;color:var(--navy);line-height:1}
    .rv-avg span{color:var(--muted)}
    html[data-theme="dark"] .rv-st svg.on{fill:#ffc043;stroke:#ffc043}
    .rv-full{margin-top:4px;padding:8px 0;border:0;background:none;color:var(--blue);font:inherit;font-weight:800;font-size:.9rem;cursor:pointer}
    .rv figcaption{display:flex;align-items:center;gap:10px;border-top:1px solid var(--line);padding-top:14px}
    .rv-av{flex:none;width:42px;height:42px;border-radius:50%;display:grid;place-items:center;background:var(--ice);color:var(--blue);font-weight:800;font-size:1.1rem}
    .rv figcaption b{flex:1;min-width:0;color:var(--navy);font-size:1rem;overflow-wrap:anywhere}
    .rv figcaption time{flex:none;color:var(--muted);font-size:.85rem}
    .rv-acts{display:flex;flex-wrap:wrap;justify-content:center;gap:10px;margin-top:22px}
    .rv-acts>*{display:inline-flex;align-items:center;justify-content:center;min-height:46px;padding:0 24px;border:1.5px solid var(--blue);border-radius:12px;font:inherit;font-weight:800;cursor:pointer}
    .rv-write{background:var(--blue);color:#fff}
    .rv-more{background:var(--card);color:var(--blue);border-color:var(--line)!important}
    .rv-write:focus-visible,.rv-more:focus-visible,.rv-full:focus-visible{outline:3px solid var(--cyan);outline-offset:2px}
    html[data-theme="dark"] .rv-avg b,html[data-theme="dark"] .rv figcaption b{color:#e4ecf6}
    html[data-theme="dark"] .rv-av,html[data-theme="dark"] .rv-more,html[data-theme="dark"] .rv-full{color:#8fe3f5}`;
    const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

    const stars = n => `<div class="rv-st" role="img" aria-label="${n} من 5 نجوم">${[1, 2, 3, 4, 5].map(i => `<svg class="${i <= n ? "on" : ""}" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5-5.8-3.1-5.8 3.1 1.1-6.5L2.6 9.4l6.5-.9z"/></svg>`).join("")}</div>`;
    // المعدل محسوب من الآراء المنشورة فعلاً
    const avg = (list.reduce((a, r) => a + r.stars, 0) / list.length).toFixed(1).replace(".0", "");
    const cnt = list.length === 1 ? "رأي واحد" : list.length === 2 ? "رأيين" : list.length < 11 ? list.length + " آراء" : list.length + " رأي";
    const top = `<div class="rv-avg"><b>${avg}</b><div class="rv-part" role="img" aria-label="المعدل ${avg} من 5 نجوم">${stars(0)}<div style="width:${avg / 5 * 100}%">${stars(5)}</div></div><span>من ${cnt}</span></div>`;

    const sec = document.createElement("section"); sec.id = "reviews";
    sec.innerHTML = `<div class="wrap"><div class="head"><h2>آراء زبائننا</h2><p>كتبها زبائننا بنفسهم من الموقع</p><div class="line"></div></div>${top}<div class="rv-grid"></div>
      <div class="rv-acts"><a class="rv-write" href="/review.html">اكتب رأيك</a></div></div>`;
    before.parentNode.insertBefore(sec, before);
    const grid = sec.querySelector(".rv-grid");
    // الاسم الأول بس، والأسماء المركبة (عبد الله، أبو علي) تبقى كاملة
    const firstName = n => { const w = n.split(/\s+/); return w.length > 1 && (/^(عبد|أبو|ابو|أم|ام|ابن|بنت)$/.test(w[0]) || /^(الدين|الله)$/.test(w[1])) ? w.slice(0, 2).join(" ") : w[0]; };
    const dayOf = t => new Date(t).toLocaleDateString("ar-IQ-u-nu-latn", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Baghdad" });
    const card = r => `<figure class="rv"><div>${stars(r.stars)}<blockquote>${esc(r.text)}</blockquote></div><figcaption><span class="rv-av" aria-hidden="true">${esc([...r.name][0])}</span><b>${esc(firstName(r.name))}</b>${r.at ? `<time datetime="${new Date(r.at).toISOString().slice(0, 10)}">${dayOf(r.at)}</time>` : ""}</figcaption></figure>`;
    // الرأي الطويل ينقص ويطلع وياه زر «كمّل القراءة»
    const show = l => { grid.innerHTML = l.map(card).join(""); grid.querySelectorAll("blockquote").forEach(q => { if (q.scrollHeight <= q.clientHeight + 4) return;
      const f = document.createElement("button"); f.type = "button"; f.className = "rv-full"; f.textContent = "كمّل القراءة"; f.onclick = () => { q.closest(".rv").classList.add("open"); f.remove(); }; q.after(f); }); };
    show(list.slice(0, FIRST));
    if (list.length > FIRST) {
      const m = document.createElement("button"); m.type = "button"; m.className = "rv-more"; m.textContent = `شوف كل الآراء (${list.length})`;
      m.onclick = () => { show(list); m.remove(); };
      sec.querySelector(".rv-acts").appendChild(m);
    }
  }
})();
