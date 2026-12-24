// كود صفحة favorites.html
(function () {
  const A = window.ALMAS, esc = A.esc, box = document.getElementById("l"); let all = null;
  const find = id => all.find(x => x.id === id);
  function draw() {
    if (!all) return; const l = A.favs().map(find).filter(Boolean);
    if (!l.length) { box.innerHTML = `<div class="none"><h2>بعدك ما ضايف شي</h2><p>اضغط علامة القلب على أي منتج حتى تلگاه هنا.</p><a href="/#products">شوف المنتجات ←</a></div>`; return; }
    const msg = `مرحبا شركة الماس 👋\nهاي قائمة المنتجات اللي أريدها:\n${l.map((p, i) => `${i + 1}. ${p.name}${p.price ? `: ${A.fmt(p.price)}` : ""}`).join("\n")}\nممكن تأكدولي التوفر؟`;
    box.innerHTML = `<ul class="fv">${l.map(p => `<li><a class="pic" href="${p.url}">${A.cover(p) ? `<img src="${esc(A.src(A.cover(p)))}" alt="">` : A.icons.phone}</a><div class="t"><a href="${p.url}">${esc(p.name)}</a><b>${A.isOut(p) ? "نافذ حالياً" : p.price ? A.fmt(p.price) : "اسأل عن السعر"}</b></div>${A.heart(p.id)}</li>`).join("")}</ul><a class="go" href="${esc(A.wa(msg))}" target="_blank" rel="noopener">دز القائمة بالواتساب</a>`; A.paintFav();
  }
  Promise.all([A.products(), A.usedList().catch(() => [])]).then(([p, u]) => {
    const used = u.map(d => ({ id: "u:" + d.id, name: `${d.model}${d.storage ? " " + d.storage : ""} (مستعمل)`, price: d.currency === "IQD" ? d.price : null, cover: d.cover, url: "/#u-" + d.id }));
    all = [...p.map(x => ({ ...x, url: "/?p=" + encodeURIComponent(x.id) })), ...used]; A.prune(all); draw();
  }).catch(() => { box.innerHTML = `<div class="none"><h2>ما تحملت المنتجات</h2><p>تأكد من الإنترنت وحدّث الصفحة.</p></div>`; });
  window.addEventListener("almas:fav", draw);
})();
