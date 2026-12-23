/* =====================================================
   دوام المحل: شريط العطلة فوق الموقع، إشارة «مفتوح الآن»،
   ورسالة «راح نرد عليك من نفتح» قبل ما ينفتح الواتساب بوقت الإغلاق.
   العطل تنضاف من اللوحة، والدوام العادي بملف config.js
   ===================================================== */
(function () {
  const A = window.ALMAS, C = window.ALMAS_CFG, esc = A.esc; let list = [], bar = null;
  const css = `
  .hbar{position:relative;z-index:51;padding:10px 16px;background:#7a2e0b;color:#fff;font-weight:700;text-align:center;line-height:1.6}
  .opn{display:inline-flex;align-items:center;gap:6px;margin-top:5px;padding:1px 11px;border-radius:999px;font-size:.8rem;font-style:normal;font-weight:700;background:rgba(31,168,85,.25);color:#b9f5cf}
  .opn.no{background:rgba(255,255,255,.16);color:#ffd9c2}
  .cdlg{position:fixed;inset:0;z-index:130;display:grid;place-items:center;padding:20px;background:rgba(5,18,36,.7)}
  .cdlg>div{width:min(400px,100%);padding:24px;border-radius:20px;background:var(--card,#fff);color:var(--text,#13243a);text-align:center;box-shadow:0 30px 70px -20px rgba(0,0,0,.6)}
  .cdlg h2{font-size:1.2rem;line-height:1.5;color:inherit;margin-bottom:6px}.cdlg p{color:var(--muted,#5b6b80)}
  .cdlg a,.cdlg button{display:flex;align-items:center;justify-content:center;width:100%;min-height:50px;margin-top:14px;border:0;border-radius:14px;background:#1a8f48;color:#fff;font:inherit;font-weight:800;cursor:pointer}
  .cdlg button{margin-top:8px;background:none;color:inherit;border:1.5px solid var(--line,#d9e6f2)}
  .cdlg a:focus-visible,.cdlg button:focus-visible{outline:3px solid var(--cyan,#1fb5d4);outline-offset:2px}`;
  const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  A.isOpen = () => A.openAt(list); A.closedText = () => { const h = A.holidayAt(list); return h ? A.holidayText(h) : "المحل مسدود هسه"; };
  function draw() {
    const h = A.holidayAt(list); if (h) { if (!bar) { bar = document.createElement("div"); bar.className = "hbar"; bar.setAttribute("role", "status"); document.body.prepend(bar); } bar.textContent = A.holidayText(h); } else if (bar) { bar.remove(); bar = null; }
    const t = document.getElementById("c-hours-t"); if (t) { let o = document.getElementById("opn"); if (!o) { o = document.createElement("em"); o.id = "opn"; t.insertAdjacentElement("afterend", o); } const on = A.isOpen(); o.className = "opn" + (on ? "" : " no"); o.textContent = on ? "مفتوح الآن" : "مسدود الآن"; }
  }
  // قبل واتساب المحل بوقت الإغلاق. من يعرف الزبون مرة، ما نكررها عليه لنص ساعة
  const told = () => { try { return Date.now() - Number(sessionStorage.getItem("almas-told") || 0) < 18e5; } catch { return false; } };
  A.askClosed = url => {
    const d = document.createElement("div"); d.className = "cdlg"; d.setAttribute("role", "dialog"); d.setAttribute("aria-modal", "true");
    d.innerHTML = `<div><h2>${esc(A.closedText())}</h2><p>دز رسالتك هسه وراح نرد عليك من نفتح. دوامنا ${esc(C.hours)}.</p><a href="${esc(url)}" target="_blank" rel="noopener">كمّل للواتساب</a><button type="button">رجوع</button></div>`;
    const end = () => { d.remove(); document.removeEventListener("keydown", k); }, k = e => { if (e.key === "Escape") end(); }; d.onclick = e => { if (e.target === d || e.target.closest("button")) end(); if (e.target.closest("a")) { try { sessionStorage.setItem("almas-told", Date.now()); } catch {} setTimeout(end, 50); } }; document.addEventListener("keydown", k); document.body.appendChild(d); d.querySelector("a").focus();
  };
  A.openWa = url => { if (A.isOpen() || told()) window.open(url, "_blank"); else A.askClosed(url); };
  document.addEventListener("click", e => { const a = e.target.closest("a[href]"); if (!a || a.closest(".cdlg") || !a.href.startsWith("https://wa.me/" + A.intl) || A.isOpen() || told()) return; e.preventDefault(); A.askClosed(a.href); });
  draw(); A.holidays().then(l => { list = l; draw(); }).catch(() => {}); setInterval(draw, 30000);
})();
