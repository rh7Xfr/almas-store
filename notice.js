/* =====================================================
   إعلان المحل: نص قصير يطلع لكل الزبائن فوگ الصفحة الرئيسية.
   ينكتب من اللوحة (صفحة «الإعلانات»)، ويختفي وحده من يخلص تاريخه.
   الزبون يگدر يسده، وما يرجع يطلعله بنفس الزيارة إلا إذا نشرت إعلان جديد.
   اللوحة تستخدم نفس الشكل للمعاينة: ALMAS.noticeCard(النص)
   ===================================================== */
(function () {
  const A = window.ALMAS, esc = A.esc; let cur = null, box = null, last = 0;
  const css = `
  .ntc{position:relative;display:flex;align-items:center;gap:14px;padding:15px 16px;border-radius:18px;border:1px solid #b9dcf6;color:#0a2f5c;background:linear-gradient(120deg,#fff 0%,#dff1ff 28%,#e8fbff 52%,#fff4dc 78%,#fff 100%);background-size:300% 300%;animation:ntcf 16s ease-in-out infinite;box-shadow:0 14px 34px -20px rgba(10,47,92,.5);text-align:right}
  @keyframes ntcf{0%,100%{background-position:0 50%}50%{background-position:100% 50%}}
  .ntc i{flex:none;display:grid;place-items:center;width:46px;height:46px;border-radius:50%;background:linear-gradient(135deg,#1a86e0,#0a2f5c);color:#fff}
  .ntc i svg{width:23px;height:23px}
  .ntc div{flex:1;min-width:0}.ntc small{display:block;font-size:.8rem;font-weight:700;color:#0f66b4}
  .ntc p{margin:2px 0 0;font-size:1.02rem;font-weight:700;line-height:1.75;white-space:pre-wrap;overflow-wrap:anywhere;color:inherit}
  .ntc button{flex:none;align-self:flex-start;display:grid;place-items:center;width:44px;height:44px;margin:-6px -4px -6px -8px;border:0;border-radius:50%;background:none;color:inherit;cursor:pointer;opacity:.7}
  .ntc button:hover{opacity:1;background:rgba(10,47,92,.08)}.ntc button:focus-visible{outline:3px solid #1fb5d4;opacity:1}.ntc button svg{width:19px;height:19px}
  .ntc-w{padding-top:16px;padding-bottom:16px}
  html[data-theme="dark"] .ntc{color:#eaf4ff;border-color:#25507c;background-image:linear-gradient(120deg,#12243d 0%,#17406b 28%,#124a5c 52%,#3c3320 78%,#12243d 100%)}
  html[data-theme="dark"] .ntc small{color:#8fd4ff}html[data-theme="dark"] .ntc button:hover{background:rgba(255,255,255,.12)}
  @media (max-width:480px){.ntc{gap:11px;padding:13px 12px;border-radius:16px}.ntc i{width:40px;height:40px}.ntc i svg{width:20px;height:20px}.ntc p{font-size:.96rem}}
  @media (prefers-reduced-motion:reduce){.ntc{animation:none}}`;
  const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
  const HORN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 10v4a1.500 1.500 0 0 0 1.500 1.500H8L18 20V4L8 8.500H5.500A1.500 1.500 0 0 0 4 10zM8 15.500l1.500 4.500h2.500l-1.400-3.300M21 10v4"/></svg>', X = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
  A.noticeCard = (msg, close) => `<div class="ntc" role="status"><i>${HORN}</i><div><small>إعلان من شركة الماس</small><p>${esc(msg)}</p></div>${close ? `<button type="button" aria-label="إغلاق الإعلان">${X}</button>` : ""}</div>`;
  const day = () => new Date(Date.now() + 108e5).toISOString().slice(0, 10);   // تاريخ اليوم ببغداد
  A.noticeLive = n => !!(n && n.active && n.message && (!n.until || n.until >= day()));

  const top = document.getElementById("top"); if (!top) return;   // باللوحة نحتاج الشكل بس
  const shut = () => { try { return sessionStorage.getItem("almas-notice") === String(cur.at); } catch { return false; } };
  function draw() {
    if (!A.noticeLive(cur) || shut()) { box?.remove(); box = null; return; }
    if (box && box.dataset.at === String(cur.at)) return; box?.remove();
    box = document.createElement("div"); box.className = "wrap ntc-w"; box.dataset.at = cur.at; box.innerHTML = A.noticeCard(cur.message, true);
    box.querySelector("button").onclick = () => { try { sessionStorage.setItem("almas-notice", String(cur.at)); } catch {} box.remove(); box = null; }; top.prepend(box);
  }
  const get = () => { last = Date.now(); return A.doc("settings/notice").then(n => { cur = n; draw(); }).catch(() => {}); };
  get(); document.addEventListener("visibilitychange", () => { if (!document.hidden && Date.now() - last > 12e4) get(); }); setInterval(draw, 6e4);
})();
