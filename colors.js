/* =====================================================
   ألوان خفيفة تتحرك بالخلفية — شركة الماس
   نفس الملف بكل صفحات الموقع وباللوحة. حتى تغير لون أو سرعته، عدّل القيم جوه بـ B.
   الحركة بالـ transform بس، فخفيفة على التلفون. واللي مطفي الحركة بجهازه يشوف الألوان ثابتة.
   ===================================================== */
(function () {
  // كل بقعة: حجمها، مكانها، مدتها بالثواني، ولونها بالفاتح وبالداكن (لون / قوة)
  const B = [
    { s: 74, x: 46, y: -22, d: 26, l: "84 206 233 / .31", n: "31 181 212 / .25" },
    { s: 80, x: -26, y: 22, d: 33, l: "128 176 248 / .23", n: "37 112 220 / .40" },
    { s: 62, x: 40, y: 58, d: 29, l: "150 222 246 / .33", n: "24 140 190 / .28" },
  ];
  const panel = !!document.getElementById("v-app"), soft = panel ? .75 : 1;
  const css = `
  .cl{position:absolute;inset:0;overflow:hidden;pointer-events:none;contain:strict}
  .cl.page{position:fixed;height:100lvh;z-index:-1}
  .cl i{position:absolute;left:var(--x);top:var(--y);width:max(var(--s),460px);aspect-ratio:1;border-radius:50%;opacity:${soft};will-change:transform;
    background:radial-gradient(closest-side,rgb(var(--l)),transparent);animation:var(--k) var(--d) ease-in-out var(--w) infinite}
  html[data-theme="dark"] .cl i,.cl.deep i{background:radial-gradient(closest-side,rgb(var(--n)),transparent)}
  @keyframes cl1{0%,100%{transform:translate(0,0) scale(1)}30%{transform:translate(-34vw,16vh) scale(1.15)}65%{transform:translate(-12vw,46vh) scale(.9)}}
  @keyframes cl2{0%,100%{transform:translate(0,0) scale(1)}35%{transform:translate(38vw,-24vh) scale(.88)}70%{transform:translate(22vw,30vh) scale(1.12)}}
  @keyframes cl3{0%,100%{transform:translate(0,0) scale(1)}30%{transform:translate(-44vw,-18vh) scale(1.12)}70%{transform:translate(6vw,-50vh) scale(.92)}}
  @media (prefers-reduced-motion:reduce){.cl i{animation:none}}
  @media print{.cl{display:none}}
  .hero,.contact,.gate{position:relative;overflow:hidden}
  .contact>.wrap,.gate>.box{position:relative}
  #products,#used{background:none}
  .repair{background:rgb(255 255 255 / .38)}
  html[data-theme="dark"] .repair{background:rgb(16 29 47 / .38)}
  html[data-theme="dark"] .repair p>a{color:#8fe3f5!important}
  ${panel ? `html:not([data-theme="dark"]){--mute:#4b5e75}` : `html:not([data-theme="dark"]){--muted:#4c5b70}html[data-theme="dark"]{--muted:#aabdd2}`}`;
  const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
  // نبدي من مكان الوقت الحالي، حتى الألوان تكمل حركتها من تنتقل من صفحة لصفحة
  const now = Date.now() / 1000;
  const layer = c => { const e = document.createElement("div"); e.className = "cl " + c; e.setAttribute("aria-hidden", "true");
    e.innerHTML = B.map((b, i) => `<i style="--s:${b.s}vw;--x:${b.x}%;--y:${b.y}%;--l:${b.l};--n:${b.n};--k:cl${i + 1};--d:${b.d}s;--w:-${(now % b.d).toFixed(2)}s"></i>`).join(""); return e; };
  document.body.prepend(layer("page"));
  // الأقسام الكحلية خلفيتها ممتلية، فتاخذ ألوانها جواها
  document.querySelectorAll(".hero,.contact,.gate").forEach(s => s.prepend(layer("deep")));
})();
