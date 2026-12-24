// كود صفحة account.html
import { firebase, esc, fmt, GOVS, G_ICON, phoneKey } from "/store.js";
import { invWhen } from "/bill.js";
const $ = id => document.getElementById(id);
const show = v => document.querySelectorAll(".view").forEach(x => x.classList.toggle("on", x.id === v));
const ST = { new: ["جديد", "st-new"], prep: ["قيد التجهيز", "st-prep"], given: ["انسلم لأوفى", "st-given"], ship: ["بالطريق", "st-ship"], done: ["وصل", "st-done"], cancel: ["ملغي", "st-cancel"] };
$("b-login").innerHTML = G_ICON + "الدخول بحساب Google";
$("p-gov").innerHTML = GOVS.map(g => `<option>${g}</option>`).join("");
const { A, F, auth, db } = await firebase();
$("b-login").onclick = async () => { $("login-err").textContent = ""; try { await A.signInWithPopup(auth, new A.GoogleAuthProvider()); } catch (e) { $("login-err").textContent = "ما تم تسجيل الدخول: " + (e.code || e.message); } };
$("b-out").onclick = () => A.signOut(auth);
let unsub = null;
// نقاط الولاء: تبين إذا النظام شغال، والرصيد حسب رقم الهاتف المحفوظ
async function points(phone) {
  const box = $("pts"); box.innerHTML = "";
  try {
    const s = await F.getDoc(F.doc(db, "settings", "loyalty")), l = s.exists() ? s.data() : null; if (!l || !l.on) return;
    const k = phoneKey(phone); let n = 0; if (k) { const d = await F.getDoc(F.doc(db, "loyalty", k)); n = d.exists() ? d.data().points || 0 : 0; }
    box.innerHTML = `<div class="card pts"><b>${n.toLocaleString("en-US")}</b><p><strong>نقطة برصيدك${n ? `، تساوي ${fmt(n * l.val)} خصم` : ""}</strong><br><small class="muted">${!k ? "احفظ رقم هاتفك جوه حتى تنحسب نقاطك." : `كل ${fmt(l.per)} تشتريها تنطيك نقطة. ${l.min && n < l.min ? `تگدر تستخدمها من توصل ${l.min} نقطة.` : "تگدر تستخدمها بالسلة من تكمل الطلب."}`}</small></p></div>`;
  } catch {}
}
A.onAuthStateChanged(auth, async u => {
  if (unsub) { unsub(); unsub = null; }
  if (!u) { show("v-login"); return; }
  $("me-name").textContent = u.displayName || "حسابي"; $("me-mail").textContent = u.email || "";
  if (window.ALMAS.https(u.photoURL)) { $("me-pic").src = u.photoURL; $("me-pic").hidden = false; }
  show("v-me");
  try { const s = await F.getDoc(F.doc(db, "users", u.uid)); const p = s.exists() ? s.data() : {};
    $("p-name").value = p.name || u.displayName || ""; $("p-phone").value = p.phone || ""; $("p-gov").value = p.gov || "ميسان"; $("p-addr").value = p.addr || ""; points(p.phone); } catch {}
  // فواتير التصليح والشراء من المحل (فواتير الطلبات تطلع يم كل طلب)
  F.getDocs(F.query(F.collection(db, "invoices"), F.where("uid", "==", u.uid))).then(s => { const l = s.docs.map(d => ({ id: d.id, ...d.data() })).filter(d => d.src !== "order" && !d.void).sort((a, b) => b.n - a.n);
    $("bills").innerHTML = l.length ? `<h2>فواتيري من المحل</h2><div class="card bls">${l.map(d => `<a href="/invoice.html?i=${encodeURIComponent(d.id)}"><span><b>${esc(d.kind)}</b><small class="muted">رقم ${esc(d.n)}، ${esc(invWhen(d))}</small></span><b>${fmt(d.total)}</b></a>`).join("")}</div>` : ""; }).catch(() => {});
  $("orders").innerHTML = `<p class="empty">جاري التحميل...</p>`;
  unsub = F.onSnapshot(F.query(F.collection(db, "orders"), F.where("uid", "==", u.uid)), snap => {
    const list = snap.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => (b.created?.seconds || 0) - (a.created?.seconds || 0));
    $("orders").innerHTML = list.length ? list.map(o => { const s = ST[o.status] || ST.new;
      return `<div class="o"><div class="o-top"><b>طلب <span dir="ltr">${esc(o.no || "")}</span></b><span class="st ${s[1]}">${s[0]}</span></div>
        <div class="muted" style="font-size:.8rem">${o.created ? new Date(o.created.seconds * 1000).toLocaleString("ar-IQ") : ""}</div>
        <ul>${(o.items || []).map(i => `<li>${esc(i.name)} × ${esc(i.qty)}${i.price ? " — " + fmt(i.price * i.qty) : ""}</li>`).join("")}</ul>
        <div class="o-top"><span class="tot">${o.total ? fmt(o.total) + (o.priceUnknown ? " +" : "") : "السعر يتحدد"}${o.discount || o.pointsDisc ? ` <small style="font-weight:600;color:#1fa855">(خصم ${fmt((o.discount || 0) + (o.pointsDisc || 0))})</small>` : ""}${o.pts ? ` <small class="muted" style="font-weight:600">+${o.pts} نقطة</small>` : ""}</span>${o.status === "new" ? `<button class="cancel" data-c="${esc(o.id)}" data-no="${esc(o.no || "")}">إلغاء الطلب</button>` : o.no && o.status !== "cancel" ? `<a href="/track.html?no=${encodeURIComponent(o.no)}" style="color:var(--blue);font-weight:700;font-size:.9rem">تتبع الطلب ←</a>` : ""}</div>${o.inv && o.status !== "cancel" ? `<a class="bl" href="/invoice.html?i=${encodeURIComponent(o.inv)}">فاتورة الطلب ←</a>` : ""}</div>`; }).join("")
      : `<p class="empty">ماكو طلبات بعد. <a href="/#products" style="color:var(--blue);font-weight:700">تسوّق هسه</a></p>`;
  }, e => { $("orders").innerHTML = `<p class="empty">ما گدرنا نحمّل الطلبات (${esc(e.code)})</p>`; });
});
$("orders").onclick = async e => {
  const id = e.target.dataset.c; if (!id || !confirm("تريد تلغي هذا الطلب؟")) return;
  try { await F.updateDoc(F.doc(db, "orders", id), { status: "cancel", updated: F.serverTimestamp() });
    const no = e.target.dataset.no; if (no) F.updateDoc(F.doc(db, "orderTrack", no), { status: "cancel", "at.cancel": F.serverTimestamp() }).catch(() => {}); } catch (err) { alert("ما انلغى: " + (err.code || err.message)); }
};
$("b-save").onclick = async () => {
  const u = auth.currentUser; if (!u) return;
  try { await F.setDoc(F.doc(db, "users", u.uid), { name: $("p-name").value.trim().slice(0, 80), phone: $("p-phone").value.replace(/[\u0660-\u0669]/g, d => d.charCodeAt(0) - 0x660).replace(/[^\d+]/g, "").slice(0, 20), gov: $("p-gov").value, addr: $("p-addr").value.trim().slice(0, 300), email: u.email || "", updated: F.serverTimestamp() }, { merge: true });
    points($("p-phone").value); $("saved").textContent = "انحفظ ✓"; setTimeout(() => $("saved").textContent = "", 2000); } catch (e) { $("saved").textContent = "ما انحفظ"; }
};
