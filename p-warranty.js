// كود صفحة warranty.html
const A = window.ALMAS, { esc } = A, DB = A.API, KEY = "?" + A.KEY;
const $ = id => document.getElementById(id);
const norm = s => String(s || "").trim().toUpperCase().replace(/[\u0660-\u0669]/g, d => d.charCodeAt(0) - 0x660).replace(/[^A-Z0-9-]/g, "");
const day = s => new Date(s + "T12:00:00Z").toLocaleDateString("ar-IQ", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const days = n => n === 0 ? "اليوم آخر يوم" : n === 1 ? "يوم واحد" : n === 2 ? "يومين" : n <= 10 ? n + " أيام" : n + " يوم";
const wa = no => A.wa("مرحبا شركة الماس، أريد أسأل عن ضمان وصل رقم " + no);
const msg = (b, s) => { $("res").innerHTML = `<p class="msg"><b>${b}</b>${s || ""}</p>`; };
async function check(raw) {
  const no = norm(raw); if (!no) { msg("اكتب رقم الوصل"); return; }
  $("no").value = no; $("go").disabled = true; $("res").innerHTML = `<p class="msg">جاري الفحص...</p>`;
  const ask = `<a href="${wa(no)}" target="_blank" rel="noopener">راسلنا على واتساب</a>`;
  try {
    const r = await fetch(DB + "warranties/" + encodeURIComponent(no) + KEY);
    if (r.status === 404) {
      const p = await fetch(DB + "repairs/" + encodeURIComponent(no) + KEY);
      if (p.ok) { const f = (await p.json()).fields || {}; msg("هذا الوصل ما مسجل إله ضمان", `الوصل موجود بالصيانة${f.device && f.device.stringValue ? " (" + esc(f.device.stringValue) + ")" : ""}. إذا عندك سؤال ${ask}.`); }
      else msg("ما لگينا وصل بهذا الرقم", `تأكد من الرقم، أو ${ask}.`);
      return;
    }
    if (!r.ok) throw 0;
    const f = (await r.json()).fields || {}, g = k => (f[k] && f[k].stringValue) || "", end = g("end"), start = g("start"); if (!end) throw 0;
    // التاريخ بتوقيت بغداد، ويوم الانتهاء محسوب ضمن الضمان
    const today = new Date(Date.now() + 108e5).toISOString().slice(0, 10), left = Math.round((Date.parse(end) - Date.parse(today)) / 864e5), ok = left >= 0;
    $("res").innerHTML = `<div class="w ${ok ? "yes" : "no"}"><strong>${ok ? "✓ بعده بالضمان" : "خلص الضمان"}</strong><dl>
      <dt>${g("kind") === "device" ? "الجهاز" : "التصليح"}</dt><dd>${esc(g("item"))}</dd><dt>رقم الوصل</dt><dd><span dir="ltr">${esc(no)}</span></dd>
      ${start ? `<dt>بدا من</dt><dd>${day(start)}</dd>` : ""}<dt>${ok ? "إلى" : "خلص يوم"}</dt><dd>${day(end)}</dd>${ok ? `<dt>باقي</dt><dd>${days(left)}</dd>` : ""}</dl></div>`;
  } catch { msg("صار خطأ بالاتصال، جرب مرة ثانية."); }
  finally { $("go").disabled = false; }
}
$("f").onsubmit = e => { e.preventDefault(); check($("no").value); };
const q0 = new URLSearchParams(location.search).get("no"); if (q0) check(q0);

// النص ينكتب من لوحة التحكم (تبويب «الضمان») وينحفظ بـ settings/warranty
fetch(DB + "settings/warranty" + KEY)
  .then(r => r.ok ? r.json() : null).then(j => {
    const v = j && j.fields && j.fields.sections && j.fields.sections.arrayValue && j.fields.sections.arrayValue.values; if (!v) return;
    const box = document.getElementById("secs"); box.textContent = "";
    v.forEach(x => {
      const f = (x.mapValue && x.mapValue.fields) || {}, t = (f.title && f.title.stringValue) || ""; if (!t) return;
      const s = document.createElement("section"), h = document.createElement("h2"), p = document.createElement("p");
      s.className = "sec"; h.textContent = t; p.textContent = (f.text && f.text.stringValue) || ""; s.append(h, p); box.appendChild(s);
    });
  }).catch(() => {});
