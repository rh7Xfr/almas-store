/* =====================================================
   اللوحة: صفحة «الإعلانات». إعلان واحد بنص قصير، ينحفظ بـ settings/notice ويطلع لكل الزبائن.
   {active, message, until: "2026-12-31" أو فارغ, at}. المالك بس ينشر ويلغي.
   ===================================================== */
import { $, A, C, bus, db, esc, toast, ask, isOwner } from "/admin.js";
import { doc, getDoc, setDoc, serverTimestamp } from "/admin-log.js";

// نصوص جاهزة: تختار النوع وبعده النص، وتگدر تعدل عليه قبل النشر
const T = {
  "متوفرين اليوم": [`المحل مفتوح اليوم، ودوامنا ${C.hours}. أهلاً وسهلاً بيكم 🌟`, "إحنا موجودين هسه. دزلنا على الواتساب أي شي تحتاجه لهاتفك ونرد عليك.", "مر علينا اليوم، مقابل محلات أبو عصام بقلعة صالح، ونساعدك تختار اللي يناسب جهازك."],
  "غير متوفرين اليوم": ["المحل مسدود اليوم. نعتذر منكم، ونرجع نستقبلكم بأقرب وقت 🙏", "اليوم مسدودين لظرف طارئ. دزوا رسالتكم على الواتساب ونرد عليكم من نفتح.", "راح نتأخر اليوم بفتح المحل، ونعتذر من كل زبايننا."],
  "عروض": ["نزلت عروض جديدة بقسم «العروض». الحگ عليها قبل لا تخلص 🔥", "عرض لفترة محدودة على منتجات مختارة. شوف التفاصيل بقسم «العروض».", "خصم هذا الأسبوع! تصفح العروض واطلب من الموقع مباشرة."],
  "منتجات جديدة": ["وصلتنا بضاعة جديدة! شوفها هسه بقسم المنتجات ✨", "وصلت كفرات ولواسق جديدة. اختار جهازك من الموقع وشوف اللي يناسبه.", "شواحن وكيبلات وسماعات وصلت حديثاً، والكمية محدودة."],
  "المستعمل": ["نزلنا أجهزة مستعملة جديدة بصورها وحالتها وسعرها. شوفها قبل لا تنباع 📱", "تريد تبيع جهازك أو تبدله؟ دزلنا موديله وحالته على الواتساب."],
  "الصيانة": ["شاشة مكسورة أو بطارية تعبانة؟ شوف أسعار التصليح بالموقع ودزلنا جهازك 🔧", "جهازك عدنا بالصيانة؟ تابع حالته من الموقع برقم الوصل.", "اليوم عدنا ضغط بالصيانة، والتصليح ممكن يتأخر شوية. نعتذر منكم."],
  "الرصيد والتوصيل": ["رصيد آسياسيل وزين متوفر. اختار الكارت من الموقع واطلبه على الواتساب 💳", "نوصل لكل محافظات العراق 🚚 اطلب من الموقع وتابع طلبك برقمه.", "التوصيل ممكن يتأخر هاليومين بسبب ضغط الطلبات. نعتذر منكم."],
  "كلام حلو": ["شكراً لثقتكم بشركة الماس. وجودكم سر نجاحنا 💎", "كل عام وأنتم بخير 🌙", "صباح الخير على أحلى زباين. يومكم سعيد ☀️"],
  "تنبيهات": ["تنبيه: تغير وقت الدوام اليوم. تأكد من الواتساب قبل لا تجي.", "انتبه: ما نطلب منك أي رقم سري أو رمز تحقق. إذا أحد راسلك باسمنا وطلبها، لا تعطيها."]
};
let cur = null, cat = Object.keys(T)[0]; const today = () => new Date(Date.now() + 108e5).toISOString().slice(0, 10), msg = () => $("nt-msg").value.trim();

const prev = () => { $("nt-n").textContent = `${$("nt-msg").value.length} من 300`; $("nt-prev").innerHTML = A.noticeCard(msg() || "هنا يبين نص الإعلان مثل ما يشوفه الزبون.", false); $("nt-prev").classList.toggle("dim", !msg()); };
function draw() {
  const on = A.noticeLive(cur), old = cur?.active && cur.message && !on; $("nt-now").innerHTML = on ? `<span class="st st-done">شغال هسه</span><p>«${esc(cur.message)}»</p><small>${cur.until ? `يختفي وحده بعد يوم ${A.dayShow(cur.until)}` : "يبقى لحد ما تلغيه"}</small>` : `<span class="st st-delivered">${old ? "خلص تاريخه" : "ماكو إعلان شغال"}</span>${old ? `<p>«${esc(cur.message)}»</p>` : ""}`;
  $("nt-off").hidden = !on; $("nt-save").textContent = on ? "انشر بدل الحالي" : "نشر الإعلان"; prev();
}
function tpl() {
  $("nt-cats").innerHTML = Object.keys(T).map(k => `<button type="button" data-nc="${esc(k)}" class="${k === cat ? "on" : ""}" aria-pressed="${k === cat}">${esc(k)}</button>`).join("");
  $("nt-list").innerHTML = T[cat].map((t, i) => `<button type="button" data-nt="${i}">${esc(t)}</button>`).join("") + (cat === "غير متوفرين اليوم" ? `<p class="note">الإعلان نص بس. إذا المحل مسدود ضيف عطلة هم من صفحة «العطل»، حتى الموقع يخبر اللي يدز طلب.</p>` : "");
}
$("nt-cats").onclick = e => { const b = e.target.closest("[data-nc]"); if (b) { cat = b.dataset.nc; tpl(); $("nt-cats").querySelector(".on").focus(); } };
$("nt-list").onclick = e => { const b = e.target.closest("[data-nt]"); if (!b) return; $("nt-msg").value = T[cat][+b.dataset.nt]; prev(); $("nt-msg").focus(); toast("انحط النص، وتگدر تعدله قبل النشر"); };
$("nt-msg").oninput = prev;
$("nt-save").onclick = async () => {
  const m = msg(), until = $("nt-until").value; if (!m) { toast("اكتب نص الإعلان أول"); $("nt-msg").focus(); return; } if (until && until < today()) { toast("التاريخ قديم، اختار اليوم أو بعده"); return; }
  const b = $("nt-save"), d = { active: true, message: m.slice(0, 300), until: until || "", at: Date.now() }; b.disabled = true;
  try { await setDoc(doc(db, "settings", "notice"), { ...d, updated: serverTimestamp() }); cur = d; $("nt-msg").value = ""; draw(); toast("انتشر الإعلان ✓ ويبين لكل الزبائن هسه"); } catch (e) { toast("ما انتشر: " + (e.code || e.message)); } b.disabled = false;
};
$("nt-off").onclick = async () => {
  if (!(await ask("تلغي الإعلان؟", "إلغاء الإعلان", "يختفي من الموقع مباشرة."))) return; const b = $("nt-off"); b.disabled = true;
  try { const d = { active: false, message: "", until: "", at: Date.now() }; await setDoc(doc(db, "settings", "notice"), { ...d, updated: serverTimestamp() }); cur = d; draw(); toast("انلغى الإعلان ✓"); } catch (e) { toast("ما انلغى: " + (e.code || e.message)); } b.disabled = false;
};
const load = async () => { if (!isOwner) return; try { const s = await getDoc(doc(db, "settings", "notice")); cur = s.exists() ? s.data() : null; draw(); } catch (e) { $("nt-now").innerHTML = `<p>ما انحمل الإعلان: ${esc(e.code || e.message)}</p>`; } };
$("nt-until").value = today(); tpl(); bus.addEventListener("signed", load); bus.addEventListener("go", e => { if (e.detail.t === "notice") load(); });
