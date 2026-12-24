/* =====================================================
   اللوحة: صفحة «الحماية»، للمالك بس.
   سجل الدخول (logins)، النسخة الاحتياطية، الخروج التلقائي، وحالة حماية الطلبات من الروبوتات.
   ===================================================== */
import { $, C, bus, db, ic, esc, cnt, oops, toast, ask, when, isOwner, IDLE, idleGet, idleSet } from "/admin.js";
import { collection, doc, getDocs, deleteDoc, query, orderBy, limit } from "/admin-log.js"; import { bakDays } from "/admin-more.js";

const MT = { 15: "ربع ساعة", 30: "نص ساعة", 60: "ساعة", 120: "ساعتين", 240: "4 ساعات" };
$("gd-idle").innerHTML = IDLE.map(m => `<option value="${m}">${MT[m]}</option>`).join(""); $("gd-idle").onchange = () => { idleSet(Number($("gd-idle").value)); toast("انحفظ ✓"); };

function bak() {
  const d = bakDays(), late = d !== null && d > (C.backupDays || 7);
  $("gd-bk").innerHTML = `<h2>النسخة الاحتياطية</h2><p class="${late ? "warnb" : "ghint"}">${d === null ? "جاري التأكد..." : d === Infinity ? "بعد ما نزّلت أي نسخة كاملة." : d < 1 ? "آخر نسخة كاملة اليوم ✓" : `آخر نسخة كاملة قبل ${cnt(Math.floor(d), "يوم واحد", "يومين", "أيام", "يوم")}.`}</p><div class="tags"><button type="button" class="btn ${late ? "btn-p" : "btn-g"} btn-s" data-press="hm-bk">${ic("down")}نزّل نسخة</button></div>`;
}
bus.addEventListener("backup", bak);

async function logins() {
  try {
    const l = (await getDocs(query(collection(db, "logins"), orderBy("at", "desc"), limit(100)))).docs.map(d => ({ id: d.id, ...d.data() })), old = l.filter(x => x.at?.seconds * 1000 < Date.now() - 90 * 864e5); old.forEach(x => deleteDoc(doc(db, "logins", x.id)).catch(() => {}));
    const now = l.filter(x => !old.includes(x)).slice(0, 40);
    $("gd-in").innerHTML = now.length ? `<ul class="gdl">${now.map(x => `<li><div><b>${esc(x.who || x.by)}</b><small dir="auto">${esc(x.by)}</small><br><small>${esc(x.dev)}</small></div><time title="${x.at ? esc(new Date(x.at.seconds * 1000).toLocaleString("ar-IQ-u-nu-latn")) : ""}">${when(x.at?.seconds)}</time></li>`).join("")}</ul>` : `<p class="note" style="margin:12px 0 0">بعد ماكو دخول مسجل. يبدي من الدخول الجاي.</p>`;
  } catch (e) { $("gd-in").innerHTML = e.code === "permission-denied" ? `<p class="warnb">السجل يشتغل بعد ما ترفع قواعد القاعدة الجديدة.</p>` : oops(e); }
}

/* حماية الطلبات: مفتاح GUARD_KEY ينعمل هنا بالمتصفح، وما ينحفظ بأي مكان */
let key = "";
async function robots() {
  let on = null; try { const r = await fetch("/api/ticket"); on = r.ok ? !!(await r.json()).key : false; } catch {}
  $("gd-ts").innerHTML = `<h2>حماية الطلبات من الروبوتات</h2><p class="ghint">${on ? "Cloudflare Turnstile شغال ✓" : on === false ? "بعدها مطفية، لأن مفاتيح Turnstile ما محطوطة بـ Cloudflare. حد الطلبات بالدقيقة يشتغل بدونها." : "ما گدرنا نتأكد من حالتها."}</p><div class="tags"><button type="button" class="btn btn-g btn-s" id="gd-key">${on ? "بدّل مفتاح الحماية" : "اعمل مفتاح الحماية"}</button><button type="button" class="btn btn-g btn-s" id="gd-re">تأكد هسه</button></div><div id="gd-kb"></div>`;
  $("gd-re").onclick = () => robots(); $("gd-key").onclick = async () => { if (on && !(await ask("تبدّل مفتاح الحماية؟", "بدّله", "لازم تغيره بـ Cloudflare وبالقواعد سوا، وإلا الطلبات تنرفض."))) return; key = [...crypto.getRandomValues(new Uint8Array(24))].map(x => x.toString(16).padStart(2, "0")).join(""); show(on); }; if (key) show(on);
}
// المفتاح يبقى قدامه لحد ما يطلع من اللوحة، لأن السطر الثاني يحتاجه بعد ما يشتغل Cloudflare
function show(on) {
  const line = `function guardKey() { return '${key}'; }`;
  $("gd-kb").innerHTML = `<ol class="gds"><li>بـ Cloudflare سوّي مربع Turnstile للموقع، وضيف رقميه بأسرار المشروع: <b dir="ltr">TURNSTILE_SITE</b> و <b dir="ltr">TURNSTILE_SECRET</b>.</li><li>بنفس المكان ضيف سر ثالث اسمه <b dir="ltr">GUARD_KEY</b> بهذي القيمة:<code class="gdk" dir="ltr">${key}</code><button type="button" class="btn btn-g btn-s" data-copy="${key}">${ic("copy")}انسخ القيمة</button></li><li>أعد نشر الموقع من Cloudflare (Retry deployment)، وارجع هنا واضغط «تأكد هسه».${on ? " <b>صار شغال ✓</b>" : ""}</li><li>من يصير «شغال ✓»، بقواعد Firestore بدّل سطر <b dir="ltr">guardKey</b> بهذا:<code class="gdk" dir="ltr">${esc(line)}</code><button type="button" class="btn btn-g btn-s" data-copy="${esc(line)}">${ic("copy")}انسخ السطر</button></li></ol><p class="warnb">لا تسد اللوحة ولا تحدّثها لحد ما تخلص، لأن المفتاح ما ينحفظ بأي مكان. ولا تدزه لأي أحد.</p>`;
}
bus.addEventListener("go", e => { if (e.detail.t !== "guard" || !isOwner) return; $("gd-idle").value = idleGet(); bak(); logins(); robots(); });
