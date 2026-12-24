// كود صفحة review.html
import { firebase, G_ICON } from "/store.js";
const $ = id => document.getElementById(id);
const show = v => document.querySelectorAll(".view").forEach(x => x.classList.toggle("on", x.id === v));
const ST = {
  pending: ["بانتظار الموافقة", "وصلنا رأيك، ويطلع بالموقع بعد ما يوافق عليه المحل."],
  ok: ["منشور", "رأيك منشور بالموقع. شكراً إلك!"],
  hidden: ["غير منشور", "رأيك واصلنا، بس ما منشور بالموقع حالياً."] };
$("b-login").innerHTML = G_ICON + "الدخول بحساب Google";
$("inapp").hidden = !/Instagram|FBAN|FBAV|TikTok|musical_ly/i.test(navigator.userAgent);
let fb; try { fb = await firebase(); } catch (e) { show("v-err"); throw e; }
const { A, F, auth, db } = fb;
let user = null, mine = null;
const ref = () => F.doc(db, "reviews", user.uid);

$("b-login").onclick = async () => { $("login-err").textContent = ""; try { await A.signInWithPopup(auth, new A.GoogleAuthProvider()); } catch (e) { if (!/popup-closed|cancelled-popup/.test(e.code || "")) $("login-err").textContent = "ما تم تسجيل الدخول: " + (e.code || e.message); } };
document.querySelectorAll(".out").forEach(b => b.onclick = () => A.signOut(auth));

const WORDS = ["", "سيئة", "مو بذاك", "مقبولة", "زينة", "ممتازة"];
const star = on => `<svg class="star${on ? " on" : ""}" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5-5.8-3.1-5.8 3.1 1.1-6.5L2.6 9.4l6.5-.9z"/></svg>`;
let stars = 0;
$("r-stars").innerHTML = [1, 2, 3, 4, 5].map(n => `<label data-n="${n}"><input type="radio" name="stars" value="${n}" aria-label="${n} من 5، ${WORDS[n]}">${star(false)}</label>`).join("") + `<output id="r-word"></output>`;
const paint = n => { $("r-stars").querySelectorAll("label").forEach(l => l.querySelector("svg").classList.toggle("on", +l.dataset.n <= n)); $("r-word").textContent = WORDS[n]; };
$("r-stars").onchange = e => { stars = +e.target.value; paint(stars); $("r-err").textContent = ""; };
$("r-stars").onpointerover = e => { const l = e.pointerType === "mouse" && e.target.closest("label"); if (l) paint(+l.dataset.n); };
$("r-stars").onpointerleave = () => paint(stars);
const count = () => { $("r-cnt").textContent = `${$("r-text").value.length} / 500`; };
$("r-text").oninput = count;
function form() {
  $("f-title").textContent = mine ? "عدّل رأيك" : "اكتب رأيك بينا"; $("r-back").hidden = !mine; $("r-err").textContent = "";
  $("r-name").value = mine ? mine.name : (user.displayName || "").trim().split(/\s+/)[0].slice(0, 30); $("r-text").value = mine ? mine.text : ""; stars = mine?.stars || 0; $("r-stars").querySelectorAll("input").forEach(i => { i.checked = +i.value === stars; }); paint(stars); count(); show("v-form");
}
function view(sent) {
  if (!mine) return form();
  const k = ST[mine.status] ? mine.status : "pending", s = ST[k];
  $("m-title").textContent = sent ? "شكراً، وصل رأيك ✓" : "رأيك"; $("m-lead").textContent = s[1];
  $("m-name").textContent = mine.name; $("m-stars").innerHTML = [1, 2, 3, 4, 5].map(n => star(n <= mine.stars)).join(""); $("m-stars").setAttribute("aria-label", `${mine.stars} من 5 نجوم`); $("m-text").textContent = mine.text; $("m-st").textContent = s[0]; $("m-st").className = "st st-" + k; $("m-err").textContent = ""; show("v-mine");
}
A.onAuthStateChanged(auth, async u => {
  user = u; mine = null;
  if (!u) { show("v-login"); return; }
  document.querySelectorAll(".mail").forEach(m => m.textContent = u.email || "");
  show("v-load");
  try { const s = await F.getDoc(ref()); if (user !== u) return; mine = s.exists() ? s.data() : null; view(); } catch (e) { show("v-err"); }
});
$("r-back").onclick = () => view();
$("m-edit").onclick = form;
$("f").onsubmit = async e => {
  e.preventDefault(); const name = $("r-name").value.trim(), text = $("r-text").value.trim(), err = t => { $("r-err").textContent = t; };
  if (!stars) { err("اختار عدد النجوم"); $("r-stars").querySelector("input").focus(); return; }
  if (!name) { err("اكتب اسمك الأول"); $("r-name").focus(); return; }
  if (text.length < 3) { err("اكتب رأيك"); $("r-text").focus(); return; }
  const b = $("r-send"); b.disabled = true; b.textContent = "جاري الإرسال..."; err("");
  const data = { name: name.slice(0, 30), text: text.slice(0, 500), stars, status: "pending" };
  try { const { guard } = await import("/guard.js"), G = await guard(F, db, user.uid, b); await G.add(F.writeBatch(db).set(ref(), { ...data, created: F.serverTimestamp() })).commit(); G.sent(); mine = data; view(true); }
  catch (x) { err(x.nice ? x.message : x.code === "permission-denied" ? "ما انرسل الرأي. انتظر دقيقة وجرب مرة ثانية." : "ما انرسل الرأي: " + (x.code || x.message)); }
  b.disabled = false; b.textContent = "إرسال الرأي";
};
$("m-del").onclick = async () => {
  if (!confirm("تريد تحذف رأيك نهائياً؟")) return;
  try { await F.deleteDoc(ref()); mine = null; form(); } catch (x) { $("m-err").textContent = "ما انحذف: " + (x.code || x.message); }
};
