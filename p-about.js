// كود صفحة about.html
// المحتوى ينكتب من لوحة التحكم (قسم «من نحن») وينحفظ بـ settings/about. الخانة الفارغة ما تنعرض.
(async () => {
  const $ = id => document.getElementById(id), str = f => (f && f.stringValue) || "", num = f => f ? Number(f.integerValue ?? f.doubleValue) || 0 : 0;
  const A = window.ALMAS, { esc } = A;
  const pic = s => /^data:image\/(webp|jpeg|png);base64,/.test(s) ? s : "";
  let f = null;
  try { const r = await fetch(A.API + "settings/about?" + A.KEY); f = r.ok ? (await r.json()).fields : null; } catch {}
  if (!f || !(f.on && f.on.booleanValue)) { $("st").textContent = "شركة الماس لتجارة إكسسوارات الهاتف: إكسسوارات، هواتف جديدة ومستعملة، رصيد، وصيانة."; return; }
  const story = str(f.story), img = pic(str(f.img)), y = num(f.since), n = y ? new Date().getFullYear() - y : 0;
  const yt = n === 1 ? ["سنة", "من الخبرة"] : n === 2 ? ["سنتين", "من الخبرة"] : [n, n <= 10 ? "سنين خبرة" : "سنة خبرة"];
  $("top").className = "hero" + (img ? "" : " solo");
  $("top").innerHTML = `<div><h1>من نحن</h1>${story ? `<p class="story">${esc(story)}</p>` : ""}${n > 0 ? `<p class="yrs"><b>${yt[0]}</b>${yt[1]}، من سنة ${y}</p>` : ""}</div>${img ? `<img src="${A.esc(A.src(img))}" alt="محل شركة الماس">` : ""}`;
  const t = ((f.team && f.team.arrayValue && f.team.arrayValue.values) || []).map(v => (v.mapValue && v.mapValue.fields) || {}).map(m => ({ name: str(m.name), role: str(m.role), img: pic(str(m.img)) })).filter(m => m.name);
  if (t.length) $("team").innerHTML = `<h2>فريقنا</h2><div class="team">${t.map(m => `<div class="mem"><div class="ph">${m.img ? `<img src="${esc(A.src(m.img))}" alt="${esc(m.name)}">` : esc([...m.name][0])}</div><b>${esc(m.name)}</b>${m.role ? `<span>${esc(m.role)}</span>` : ""}</div>`).join("")}</div>`;
})();
