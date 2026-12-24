// كود صفحة compare.html
(function () {
  const A = window.ALMAS, esc = A.esc, box = document.getElementById("c"), MAX = 3; let all = {};
  // الهواتف مكتوبة بالرابط، فالرابط يشتغل عند أي واحد ينبعثله
  let ids = (new URLSearchParams(location.search).get("ids") || "").split(",").filter(Boolean); if (!ids.length) ids = A.cmp(); ids = [...new Set(ids)].slice(0, MAX);
  const money = d => d.price == null || d.price === "" ? "اسأل عن السعر" : typeof d.price !== "number" ? String(d.price) : d.currency && d.currency !== "IQD" ? "$" + d.price.toLocaleString("en-US") : A.fmt(d.price);
  function draw() {
    const l = ids.map(i => all[i]).filter(Boolean); ids = l.map(x => x.id); try { history.replaceState(null, "", l.length ? A.cmpUrl(ids) : "/compare.html"); } catch {}
    if (l.length < 2) { box.innerHTML = `<div class="none"><h2>${l.length ? "اختار هاتف ثاني" : "ماكو هواتف للمقارنة"}</h2><p>${l.length ? `«${esc(l[0].name)}» جاهز. اضغط «قارن» على هاتف ثاني.` : "اضغط زر «قارن» على هاتفين أو ثلاثة من المتجر."}</p><a href="/#products">شوف الهواتف ←</a></div>`; return; }
    const rows = [["السعر", p => p.priceText, "pr"], ["الحالة", p => p.used ? "مستعمل" + (p.cond ? "، " + p.cond : "") : "جديد", "st"], ...A.SPECS.map(([k, t]) => [t, p => (p.specs || {})[k] || ""]), ["صحة البطارية", p => p.health ? p.health + "%" : ""], ["الضمان", p => p.warranty || ""]].filter(([, f]) => l.some(p => f(p)));
    const diff = f => new Set(l.map(p => A.norm(f(p)))).size > 1;
    box.innerHTML = `<div class="box" tabindex="0" role="region" aria-label="جدول المقارنة"><table style="--n:${l.length}"><colgroup><col class="l">${l.map(() => "<col>").join("")}</colgroup><tbody>
      <tr><th scope="row">الهاتف</th>${l.map(p => `<td><a href="${p.url}"><span class="ph">${A.cover(p) ? `<img src="${esc(A.src(A.cover(p)))}" alt="">` : A.icons.phone}</span><span class="nm">${esc(p.name)}</span></a><button class="rm" data-rm="${esc(p.id)}">شيله من المقارنة</button></td>`).join("")}</tr>
      ${rows.map(([t, f, c]) => `<tr class="${diff(f) ? "df" : ""}"><th scope="row">${t}</th>${l.map(p => { const v = f(p); return `<td>${!v ? '<span class="muted">ما مكتوب</span>' : c === "st" ? `<span class="st ${p.used ? "u" : ""}">${esc(v)}</span>` : c ? `<span class="${c}">${esc(v)}</span>` : `<bdi>${esc(v)}</bdi>`}</td>`; }).join("")}</tr>`).join("")}
      <tr><th scope="row">الطلب</th>${l.map(p => `<td><a class="or" data-wa="${esc(p.id)}" href="${esc(A.wa(`مرحبا شركة الماس 👋\nأريد أطلب: ${p.name}${p.used ? " (مستعمل)" : ""}\nالسعر: ${p.priceText}\nعنوان التوصيل: `))}" target="_blank" rel="noopener">اطلب</a></td>`).join("")}</tr></tbody></table></div>
      <div class="acts"><button id="sh">دز المقارنة لغيرك</button>${l.length < MAX ? `<a href="/#products">ضيف هاتف ثالث</a>` : ""}</div>`;
    document.getElementById("sh").onclick = async e => { const u = A.cmpUrl(ids), b = e.currentTarget, full = location.origin + u; try { if (navigator.share) { await navigator.share({ title: "مقارنة الهواتف", url: full }); return; } await navigator.clipboard.writeText(full); b.textContent = "انتسخ الرابط ✓"; } catch (x) { if (x.name !== "AbortError") prompt("انسخ الرابط:", full); } };
  }
  box.addEventListener("click", e => { const b = e.target.closest("[data-rm]"); if (b) { ids = ids.filter(x => x !== b.dataset.rm); A.store.set("almas-cmp", ids); draw(); return; } const w = e.target.closest("[data-wa]"); if (w) A.count("wa", w.dataset.wa.replace(/^u:/, "")); });
  Promise.all([A.products(), A.usedList().catch(() => [])]).then(([p, u]) => {
    p.forEach(x => { all[x.id] = { ...x, priceText: money(x), url: "/?p=" + encodeURIComponent(x.id) }; });
    u.forEach(d => { all["u:" + d.id] = { ...d, id: "u:" + d.id, used: true, name: d.model, priceText: money(d), cond: d.condition, health: d.battery, specs: { ...(d.specs || {}), mem: (d.specs || {}).mem || d.storage || "" }, url: "/#u-" + d.id }; }); draw();
  }).catch(() => { box.innerHTML = `<div class="none"><h2>ما تحملت المقارنة</h2><p>تأكد من الإنترنت وحدّث الصفحة.</p></div>`; });
})();
