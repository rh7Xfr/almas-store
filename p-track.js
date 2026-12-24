// كود صفحة track.html
const A = window.ALMAS, { esc, val } = A;
const STEPS = [["new","استلمنا طلبك"],["prep","قيد التجهيز"],["given","انسلم لشركة التوصيل (أوفى)"],["ship","بالطريق إلك"],["done","وصل"]];
const $ = id => document.getElementById(id);
// يقبل الرقم بأي شكل: أحرف صغيرة، أرقام عربية، مسافات، وبدون الشخطة
const norm = s => { const x = String(s || "").replace(/[\u0660-\u0669]/g, d => d.charCodeAt(0) - 0x660).toUpperCase().replace(/[^A-Z0-9]/g, ""); if (/^\d{6}./.test(x)) return x.slice(0, 6) + "-" + x.slice(6); const r = x.match(/^([A-Z0-9]{4})(\d{6})$/); return r ? r[2] + "-" + r[1] : x; };
const when = t => new Date(t).toLocaleString("ar-IQ", { day: "numeric", month: "long", hour: "numeric", minute: "2-digit" });
const waLink = no => A.wa("مرحبا شركة الماس، أريد أسأل عن طلبي" + (no ? " رقم " + no : ""));
$("wa").href = waLink(""); $("wa").target = "_blank"; $("wa").rel = "noopener";
const fail = (t, s) => { $("res").innerHTML = `<p class="msg err">${t}${s ? `<br><span style="font-weight:400;color:var(--muted)">${s}</span>` : ""}</p>`; };

async function look(raw) {
  const no = norm(raw);
  if (!no) { fail("اكتب رقم الطلب"); return; }
  $("no").value = no; $("go").disabled = true; $("wa").href = waLink(no);
  $("res").innerHTML = `<p class="msg">جاري البحث...</p>`;
  try { history.replaceState(null, "", "?no=" + encodeURIComponent(no)); } catch {}
  try {
    const r = await fetch(`${A.API}orderTrack/${encodeURIComponent(no)}?${A.KEY}`);
    if (r.status === 404) { fail("ما لگينا طلب بهذا الرقم.", "تأكد من الرقم، أو راسلنا على واتساب."); return; }
    if (!r.ok) throw 0;
    const f = (await r.json()).fields || {}, m = (f.at && f.at.mapValue && f.at.mapValue.fields) || {}, at = {};
    for (const k in m) if (m[k].timestampValue) at[k] = Date.parse(m[k].timestampValue);
    show(no, (f.status && f.status.stringValue) || "new", at);
  } catch { fail("صار خطأ بالاتصال، جرب مرة ثانية."); }
  finally { $("go").disabled = false; }
}

function show(no, status, at) {
  const top = s => `<div class="no"><div><small>رقم الطلب</small><b dir="ltr">${esc(no)}</b></div><div class="now-s"><small>الحالة</small><b>${s}</b></div></div>`;
  if (status === "cancel") { $("res").innerHTML = top("ملغي") + `<div class="off">هذا الطلب ملغي${at.cancel ? " من " + when(at.cancel) : ""}.</div>`; return; }
  const cur = Math.max(0, STEPS.findIndex(s => s[0] === status));
  // المرحلة اللي تعدّاها الطلب وما إلها وقت (مثلاً ما راح لشركة التوصيل) ما تنعرض
  const list = STEPS.map(([k, t], i) => ({ k, t, i })).filter(s => s.i >= cur || at[s.k]);
  $("res").innerHTML = top(STEPS[cur][1]) + (status === "done" ? `<div class="ready">وصل طلبك، بالعافية عليك! <a href="/review.html">اكتب رأيك</a></div>` : "")
    + `<div class="tl">${list.map((s, n) => { const ok = s.i < cur || (s.i === cur && status === "done"), now = s.i === cur && !ok;
      return `<div class="st ${ok ? "done" : now ? "now" : ""}"${now ? ' aria-current="step"' : ""}><div class="dot">${ok ? "✓" : n + 1}</div><div><b>${s.t}</b><small>${s.i <= cur && at[s.k] ? when(at[s.k]) : now ? "الحالة الحالية" : ""}</small></div></div>`; }).join("")}</div>`;
}

$("f").onsubmit = e => { e.preventDefault(); look($("no").value); };
const q = new URLSearchParams(location.search).get("no");
if (q) look(q); else $("no").focus();
