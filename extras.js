/* =====================================================
   قناة العروض + رابط «من نحن» — شركة الماس
   الاثنين يتعبون من لوحة التحكم، وما يبينون للزبائن لحد ما ينحفظون هناك.
   ===================================================== */
(function () {
  const BASE = "https://firestore.googleapis.com/v1/projects/almas-store-60fb6/databases/(default)/documents/settings/", KEY = "key=AIzaSyCDIVfLST2dBZhFbFih2i2G_95eYQhgadE";
  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const get = (doc, mask) => fetch(BASE + doc + "?" + (mask ? "mask.fieldPaths=" + mask + "&" : "") + KEY).then(r => r.ok ? r.json() : null).then(j => (j && j.fields) || {}).catch(() => ({}));
  const str = f => (f && f.stringValue) || "";

  // قناة العروض: زر واتساب أو تليجرام حسب الرابط المحفوظ
  get("channel").then(f => {
    const wa = str(f.wa), tg = str(f.tg), ok = u => /^https:\/\//.test(u); if (!ok(wa) && !ok(tg)) return;
    const css = `
    .chn{padding:26px 0}
    .chn-b{display:flex;flex-wrap:wrap;align-items:center;gap:16px 24px;padding:22px 26px;border-radius:20px;background:linear-gradient(120deg,#0a2f5c,#0e4a8a);color:#fff}
    .chn-i{flex:none;display:grid;place-items:center;width:54px;height:54px;border-radius:16px;background:rgba(255,255,255,.12);color:#8fe3f5}
    .chn-i svg{width:28px;height:28px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
    .chn-t{flex:1;min-width:220px}
    .chn-t h2{font-size:1.25rem;font-weight:800;line-height:1.5;color:#fff}
    .chn-t p{color:rgba(255,255,255,.85)}
    .chn-a{display:flex;flex-wrap:wrap;gap:10px}
    .chn-a a{display:inline-flex;align-items:center;justify-content:center;min-height:48px;padding:0 22px;border-radius:12px;background:#fff;color:#0a2f5c;font-weight:800}
    .chn-a a.w{background:#1a8f48;color:#fff}
    .chn-a a:focus-visible{outline:3px solid #8fe3f5;outline-offset:2px}
    @media(max-width:560px){.chn-b{padding:20px}.chn-a,.chn-a a{width:100%}}`;
    const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
    const s = document.createElement("section"); s.id = "channel"; s.className = "chn";
    s.innerHTML = `<div class="wrap"><div class="chn-b"><span class="chn-i"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11v3l11 5V6L3 11zM14 8.5a4 4 0 0 1 0 8M6 15.5V20h3v-3.2"/></svg></span>
      <div class="chn-t"><h2>اشترك بقناة العروض</h2><p>${esc(str(f.text) || "توصلك عروضنا والمنتجات الجديدة أول بأول.")}</p></div>
      <div class="chn-a">${ok(wa) ? `<a class="w" href="${esc(wa)}" target="_blank" rel="noopener">${ok(tg) ? "واتساب" : "اشترك على واتساب"}</a>` : ""}${ok(tg) ? `<a href="${esc(tg)}" target="_blank" rel="noopener">${ok(wa) ? "تليجرام" : "اشترك على تليجرام"}</a>` : ""}</div></div></div>`;
    const at = document.getElementById("offers") || document.getElementById("services"); if (at) at.parentNode.insertBefore(s, at.id === "offers" ? at.nextSibling : at);
    window.ALMAS_CHANNEL = wa || tg;
  });

  // «من نحن»: الرابط يبين بعد ما تنشر الصفحة من اللوحة
  get("about", "on").then(f => {
    if (!(f.on && f.on.booleanValue)) return;
    const foot = document.querySelector('footer a[href="/warranty.html"]'); if (foot) { const a = foot.cloneNode(); a.href = "/about.html"; a.textContent = "من نحن"; foot.after(" ", a); }
    const head = document.querySelector("#contact .head p"); if (head) head.insertAdjacentHTML("beforeend", ' <a href="/about.html" style="color:#8fe3f5;font-weight:800;text-decoration:underline;text-underline-offset:4px">تعرّف علينا</a>');
  });
})();
