/* =====================================================
   أجور التوصيل — شركة الماس
   الأسعار تنعدل من لوحة التحكم (تبويب «التوصيل») وتنحفظ بـ settings/shipping.
   هذا الملف يعرض جدول الأسعار بالصفحة الرئيسية، ويوفّرها للسلة والمساعد.
   ===================================================== */
(function () {
  const GOVS = ["ميسان", "بغداد", "البصرة", "ذي قار", "واسط", "بابل", "كربلاء", "النجف", "القادسية", "المثنى", "ديالى", "صلاح الدين", "كركوك", "نينوى", "الأنبار", "أربيل", "السليمانية", "دهوك", "حلبجة"];
  const URL = "https://firestore.googleapis.com/v1/projects/almas-store-60fb6/databases/(default)/documents/settings/shipping?key=AIzaSyCDIVfLST2dBZhFbFih2i2G_95eYQhgadE";
  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const money = n => n === 0 ? "مجاني" : Number(n).toLocaleString("en-US") + " د.ع";

  // الواجهة العامة للسلة والمساعد
  const S = window.ALMAS_SHIP = { GOVS, rates: null, money, get: g => S.rates && S.rates[g] && S.rates[g].price != null ? S.rates[g] : null };
  S.ready = fetch(URL).then(r => r.ok ? r.json() : null).then(j => {
    const m = j && j.fields && j.fields.rates && j.fields.rates.mapValue && j.fields.rates.mapValue.fields;
    if (m) {
      S.rates = {};
      for (const g in m) {
        const f = (m[g].mapValue && m[g].mapValue.fields) || {};
        const p = f.price ? ("integerValue" in f.price ? Number(f.price.integerValue) : "doubleValue" in f.price ? f.price.doubleValue : null) : null;
        const off = f.off && f.off.booleanValue;
        if (p != null && !off) S.rates[g] = { price: p, days: (f.days && f.days.stringValue) || "" };
      }
      if (!Object.keys(S.rates).length) S.rates = null;
    }
    window.dispatchEvent(new Event("almas:ship"));
    return S.rates;
  }).catch(() => null);

  if (!document.getElementById("contact")) return;

  const css = `
  #delivery .dgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:10px;max-width:1000px;margin:0 auto}
  .drow{display:flex;align-items:center;gap:12px;background:var(--card,#fff);border:1px solid var(--line);border-radius:16px;padding:12px 14px}
  .drow .pin{flex:none;width:40px;height:40px;border-radius:12px;display:grid;place-items:center;background:var(--ice,#e8f4fb);color:var(--blue)}
  .drow .pin svg{width:20px;height:20px}
  .drow .g{flex:1;min-width:0}
  .drow b{display:block;color:var(--navy);font-size:1rem}
  .drow small{color:var(--muted);font-size:.8rem;display:flex;align-items:center;gap:4px}
  .drow small svg{width:13px;height:13px}
  .drow .pr{font-weight:900;color:var(--blue);font-size:1.05rem;white-space:nowrap}
  .drow .pr.free{color:#1fa855}
  .drow.home{border-color:var(--blue);box-shadow:0 0 0 2px rgba(21,96,189,.12)}
  .drow.home .pin{background:var(--blue);color:#fff}
  .dtag{display:inline-block;margin-inline-start:6px;font-size:.68rem;font-weight:800;padding:1px 8px;border-radius:999px;background:var(--blue);color:#fff;vertical-align:middle}
  .dsearch{max-width:420px;margin:0 auto 16px;position:relative}
  .dsearch input{width:100%;border:1.5px solid var(--line);background:var(--card,#fff);color:inherit;border-radius:14px;padding:11px 40px 11px 14px;font:inherit;font-size:16px;outline:0}
  .dsearch input:focus{border-color:var(--blue)}
  .dsearch svg{position:absolute;top:50%;right:13px;transform:translateY(-50%);width:19px;height:19px;color:var(--muted)}
  .dnote{max-width:1000px;margin:16px auto 0;text-align:center;color:var(--muted);font-size:.85rem;line-height:1.8}
  .topbar.go{cursor:pointer}
  html[data-theme="dark"] .drow{background:#111c2c;border-color:#22354d}
  html[data-theme="dark"] .drow b{color:#e4ecf6}
  html[data-theme="dark"] .drow .pin{background:#16304d;color:#8fe3f5}
  html[data-theme="dark"] .drow.home .pin{background:var(--blue);color:#fff}
  html[data-theme="dark"] .drow .pr{color:#6cc4ff}
  html[data-theme="dark"] .dsearch input{background:#0d1726;border-color:#22354d}
  @media (max-width:480px){#delivery .dgrid{grid-template-columns:1fr 1fr;gap:8px}.drow{flex-direction:column;align-items:flex-start;gap:6px;padding:10px 12px}.drow .pin{display:none}.drow .pr{font-size:.95rem}}
  `;
  const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  const PIN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s7-6.1 7-12a7 7 0 0 0-14 0c0 5.9 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/></svg>';
  const CLK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';
  const sec = document.createElement("section");
  sec.id = "delivery"; sec.style.display = "none";
  sec.innerHTML = `<div class="wrap"><div class="head"><h2>أجور التوصيل</h2><p>نوصل لكل محافظات العراق، والدفع عند الاستلام</p><div class="line"></div></div>
    <div class="dsearch"><input type="search" placeholder="دوّر على محافظتك…" aria-label="ابحث عن محافظة">${'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>'}</div>
    <div class="dgrid"></div>
    <p class="dnote">الأجرة للطلب الواحد مهما كان عدد المنتجات، وتنضاف تلقائياً بالسلة حسب محافظتك.<br>المدة تقريبية وتبدأ من تأكيد الطلب.</p></div>`;
  const contact = document.getElementById("contact");
  contact.parentNode.insertBefore(sec, contact);
  const grid = sec.querySelector(".dgrid"), q = sec.querySelector("input");
  const norm = s => String(s).replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/\s+/g, "").replace(/^ال/, "");

  function draw() {
    if (!S.rates) { sec.style.display = "none"; return; }
    sec.style.display = "";
    const k = norm(q.value.trim());
    const list = GOVS.filter(g => S.rates[g] && (!k || norm(g).includes(k)));
    grid.innerHTML = list.length ? list.map(g => { const r = S.rates[g];
      return `<div class="drow ${g === "ميسان" ? "home" : ""}"><span class="pin">${PIN}</span><div class="g"><b>${esc(g)}${g === "ميسان" ? `<span class="dtag">محلي</span>` : ""}</b>${r.days ? `<small>${CLK}${esc(r.days)}</small>` : ""}</div><span class="pr ${r.price === 0 ? "free" : ""}">${money(r.price)}</span></div>`; }).join("")
      : `<div class="dnote" style="grid-column:1/-1">ما لگينا هالمحافظة.</div>`;
  }
  q.addEventListener("input", draw);
  S.ready.then(draw);

  // شريط «توصيل لجميع المحافظات» يودّي للجدول
  const top = document.querySelector(".topbar");
  if (top) S.ready.then(r => { if (!r) return; top.classList.add("go"); top.title = "شوف أجور التوصيل"; top.onclick = () => sec.scrollIntoView({ behavior: "smooth" }); });
})();
