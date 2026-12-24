// كود صفحة repair.html
const A = window.ALMAS, { esc, val } = A;
const STEPS = [["received","استلمناه"],["checking","قيد الفحص"],["repairing","قيد التصليح"],["ready","جاهز للاستلام"],["delivered","تم التسليم"]];
const COLORS = { received:["#e0e7ff","#4338ca"], checking:["#fff3cd","#8a6100"], repairing:["#dbeafe","#1d4ed8"], ready:["#dcfce7","#15803d"], delivered:["#e5e7eb","#374151"] };
const $ = id => document.getElementById(id);
const norm = s => String(s || "").trim().toUpperCase().replace(/\s+/g, "").replace(/[^A-Z0-9\u0660-\u0669-]/g, "").replace(/[\u0660-\u0669]/g, d => d.charCodeAt(0) - 0x660);
const when = t => t ? new Date(t).toLocaleString("ar-IQ", { day: "numeric", month: "long", hour: "numeric", minute: "2-digit" }) : "";
$("wa").href = A.wa("مرحبا شركة الماس، أريد أسأل عن تصليح جهازي");
$("wa").target = "_blank";

async function look(raw) {
  const no = norm(raw);
  if (!no) { $("res").innerHTML = `<p class="msg err">اكتب رقم الوصل</p>`; return; }
  $("no").value = no; $("go").disabled = true;
  $("res").innerHTML = `<p class="msg">جاري البحث...</p>`;
  try { history.replaceState(null, "", "?no=" + encodeURIComponent(no)); } catch {}
  try {
    const r = await fetch(`${A.API}repairs/${encodeURIComponent(no)}?${A.KEY}`);
    if (r.status === 404) { $("res").innerHTML = `<p class="msg err">ما لگينا وصل بهذا الرقم.<br><span style="font-weight:400;color:var(--muted)">تأكد من الرقم، أو راسلنا على واتساب.</span></p>`; return; }
    if (!r.ok) throw 0;
    const f = (await r.json()).fields || {}, d = {}; for (const k in f) d[k] = val(f[k]);
    show(no, d);
  } catch { $("res").innerHTML = `<p class="msg err">صار خطأ بالاتصال، جرب مرة ثانية.</p>`; }
  finally { $("go").disabled = false; }
}

function show(no, d) {
  const idx = Math.max(0, STEPS.findIndex(s => s[0] === d.status));
  const hist = {}; (d.history || []).forEach(h => { if (h && h.s) hist[h.s] = h.t; });
  const [bg, fg] = COLORS[d.status] || COLORS.received;
  const price = d.price ? Number(d.price).toLocaleString("en-US") + " د.ع" : "يتحدد بعد الفحص";
  $("res").innerHTML = `
    ${d.status === "ready" ? `<div class="ready">🎉 جهازك جاهز! تگدر تجي تستلمه بأوقات الدوام (9 الصبح – 12 بالليل).</div>` : ""}
    <div class="dev"><div class="di"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M11 18h2"/></svg></div>
      <div><b>${esc(d.device || "جهاز")}</b><small>وصل رقم <span dir="ltr">${esc(no)}</span></small></div></div>
    <div class="grid">
      <div class="kv"><small>الحالة</small><span class="badge" style="background:${bg};color:${fg}">${STEPS[idx][1]}</span></div>
      <div class="kv"><small>السعر</small><b class="price">${price}</b></div>
      ${d.issue ? `<div class="kv" style="grid-column:1/-1"><small>العطل</small><b>${esc(d.issue)}</b></div>` : ""}
    </div>
    <div class="tl">${STEPS.map(([k, t], i) => `<div class="st ${i < idx || (i === idx && k === "delivered") ? "done" : i === idx ? "now" : ""}">
      <div class="dot">${i < idx || (i === idx && k === "delivered") ? "✓" : i + 1}</div><div><b>${t}</b><small>${hist[k] ? when(hist[k]) : i === idx ? "الحالة الحالية" : ""}</small></div></div>`).join("")}</div>
    ${d.status === "delivered" ? `<p class="hint" style="margin-top:12px"><a href="/warranty.html?no=${encodeURIComponent(no)}" style="color:var(--blue);font-weight:800;font-size:.95rem">افحص ضمان هذا التصليح ←</a></p>` : ""}
    ${d.intake ? `<form class="ipx" id="ipx"><b>صور جهازك عند الاستلام</b><p>حتى تشوفها، اكتب آخر 4 أرقام من هاتفك اللي انطيته للمحل.</p><div><input id="ip4" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="••••" aria-label="آخر 4 أرقام من هاتفك"><button class="go">شوف</button></div><div id="ipo" role="status"></div></form>` : ""}
    ${d.updated ? `<p class="hint" style="margin-top:10px">آخر تحديث: ${when(d.updated)}</p>` : ""}`;
  if (d.intake) $("ipx").onsubmit = e => { e.preventDefault(); photos(no, A.latin($("ip4").value).replace(/\D/g, "")); };
}
// الصور محفوظة باسم «رقم الوصل-آخر 4 أرقام»، فبدون الرقمين سوا ما تنفتح
let tries = 0;
async function photos(no, l4) {
  const o = $("ipo"), bad = t => { o.innerHTML = `<p class="msg err">${t}</p>`; }; if (l4.length !== 4) return bad("اكتب 4 أرقام"); if (tries >= 6) return bad("جربت هواي. راسلنا على واتساب ونساعدك.");
  o.innerHTML = `<p class="msg">جاري التحميل...</p>`;
  try {
    const m = await A.doc(`intake/${no}-${l4}`); if (!m) { tries++; return bad("الأرقام مو مضبوطة. تأكد من آخر 4 أرقام."); }
    const l = await Promise.all(Array.from({ length: Math.min(6, m.n || 0) }, (_, i) => A.doc(`intake/${no}-${l4}/pics/${i}`))); o.innerHTML = `${m.note ? `<p class="ipn"><b>ملاحظة الاستلام:</b> ${esc(m.note)}</p>` : ""}<div class="ipg">${l.filter(Boolean).map((p, i) => `<img src="${esc(A.src(p.img))}" alt="صورة ${i + 1} عند الاستلام">`).join("")}</div>`;
  } catch { bad("صار خطأ بالاتصال، جرب مرة ثانية."); }
}

$("f").onsubmit = e => { e.preventDefault(); look($("no").value); };
const q = new URLSearchParams(location.search).get("no");
if (q) look(q); else $("no").focus();
