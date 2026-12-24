/* =====================================================
   نافذة الطباعة المشتركة: وصل التصليح (A5 و 80mm) وملصقات الأسعار (A4).
   تنفتح بصفحة وحدها بيها شريط فوق (ما ينطبع) والورقة جوه.
   ===================================================== */
const BASE = `*{box-sizing:border-box;margin:0;padding:0}html{-webkit-print-color-adjust:exact;print-color-adjust:exact}body{font-family:"IBM Plex Sans Arabic",Cairo,Tahoma,sans-serif;color:#000;background:#dfe5ec;line-height:1.55}
.bar{position:sticky;top:0;z-index:9;display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:11px 16px;background:#0a2648;color:#fff}.bar b{margin-inline-end:auto}
.bar button{min-height:42px;padding:0 17px;border:1.5px solid rgba(255,255,255,.35);border-radius:10px;background:none;color:#fff;font:inherit;font-weight:600;cursor:pointer}.bar button[aria-pressed=true]{background:#fff;color:#0a2648}.bar .go{background:#1a8f48;border-color:#1a8f48}
.bar small{flex:1 1 100%;color:#c6d8ec}.sheet{margin:18px auto;background:#fff;box-shadow:0 10px 30px -14px rgba(0,0,0,.5)}@media print{body{background:#fff}.bar{display:none!important}.sheet{margin:0!important;box-shadow:none!important}}`;
// open لازم تنادى بنفس لحظة ضغطة الزر، حتى المتصفح ما يمنع النافذة
export function openPrint(title) {
  title = String(title).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
  const w = window.open("", "_blank"); if (!w) return null; const d = w.document;
  d.write(`<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title><link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;600;700&display=swap" rel="stylesheet"><style>${BASE}</style><style id="pg"></style></head><body><div class="bar"><b>${title}</b><span id="opt"></span><button class="go" id="go">اطبع</button><small id="tip"></small></div><main id="m"></main></body></html>`); d.close();
  d.getElementById("go").onclick = () => w.print();
  return { w, d, set(css, html, tip = "") { d.getElementById("pg").textContent = css; d.getElementById("m").innerHTML = html; d.getElementById("tip").textContent = tip; }, options(list, cur, on) { const o = d.getElementById("opt"); o.style.cssText = "display:flex;gap:8px;flex-wrap:wrap"; o.innerHTML = list.map(([k, t]) => `<button data-k="${k}" aria-pressed="${k === cur}">${t}</button>`).join(""); o.onclick = e => { const b = e.target.closest("[data-k]"); if (!b) return; o.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b)); on(b.dataset.k); }; },
    async print() { try { await Promise.race([d.fonts.ready, new Promise(r => setTimeout(r, 2500))]); await Promise.all([...d.images].map(i => i.decode().catch(() => {}))); } catch {} w.focus(); w.print(); }, fail(t) { d.getElementById("m").innerHTML = `<p style="padding:40px;text-align:center">${t}</p>`; } };
}
