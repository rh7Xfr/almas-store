/* =====================================================
   حماية الطلب والتقييم من الإرسال المتكرر والروبوتات. يتحمل من يضغط الزبون «إرسال» بس.
   1) Cloudflare Turnstile: السيرفر (/api/ticket) يتأكد إن الزبون مو روبوت وينطيه تذكرة مؤقتة لحسابه.
      إذا مفاتيح Turnstile ما محطوطة بـ Cloudflare، هاي الخطوة تنعبر وحدها.
   2) limits/{الحساب}: ينكتب ويا كل طلب أو تقييم، وقواعد Firestore ترفض الثاني إذا قبل 15 ثانية، وأكثر من 15 باليوم.
   ===================================================== */
const GAP = 15e3, DAY = 15, KEY = "almas-sent";
const E = (code, message) => Object.assign(new Error(message), { code, nice: true });
export const SLOW = "وصلنا إرسالك قبل شوية. انتظر ربع دقيقة وجرب مرة ثانية.";
let load; const script = () => load = load || new Promise((ok, no) => { if (window.turnstile) return ok(window.turnstile); const s = document.createElement("script"); s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"; s.onload = () => window.turnstile ? ok(window.turnstile) : no(E("guard", "ما گدرنا نتأكد. جرب مرة ثانية.")); s.onerror = () => { load = null; no(E("guard", "ما گدرنا نتأكد. تأكد من النت وجرب مرة ثانية.")); }; document.head.append(s); });

// box: مكان مربع التحقق إذا Cloudflare احتاج الزبون يضغط (بالغالب ما يطلع شي)
async function ticket(uid, box) {
  let g = null; try { const r = await fetch("/api/ticket"); g = r.ok ? await r.json() : null; } catch {} if (!g || !g.key) return null;
  const T = await script(), el = document.createElement("div"); el.style.cssText = "display:flex;justify-content:center;margin-top:8px"; box.after(el);
  try {
    const t = await new Promise((ok, no) => { const bad = () => no(E("guard", "ما گدرنا نتأكد إنك مو روبوت. حدّث الصفحة وجرب مرة ثانية.")); T.render(el, { sitekey: g.key, action: "send", appearance: "interaction-only", callback: ok, "error-callback": bad, "timeout-callback": bad }); });
    const r = await fetch("/api/ticket", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ t, u: uid }) }), j = await r.json().catch(() => ({}));
    if (r.status === 429) throw E("slow", SLOW); if (!r.ok || !j.s) throw E("guard", "ما گدرنا نتأكد إنك مو روبوت. حدّث الصفحة وجرب مرة ثانية."); return { e: j.e, s: j.s };
  } finally { el.remove(); }
}
// يرجع دالة تضيف سطر الحماية للدفعة. إذا قواعد القاعدة بعدها القديمة، الإرسال يمشي بدونها
export async function guard(F, db, uid, box) {
  let last = 0; try { last = Number(localStorage.getItem(KEY)) || 0; } catch {} if (Date.now() - last < GAP && Date.now() >= last) throw E("slow", SLOW);
  const ref = F.doc(db, "limits", uid); let d = null, on = true;
  try { const s = await F.getDoc(ref); d = s.exists() ? s.data() : null; } catch (e) { if (e.code !== "permission-denied") throw e; on = false; }
  const tk = await ticket(uid, box), now = F.serverTimestamp(), fresh = !d || (d.n >= DAY && Date.now() - (d.from?.seconds || 0) * 1000 > 864e5); if (d && d.n >= DAY && !fresh) throw E("slow", "وصلت للحد اليومي من الموقع. دزلنا على الواتساب ونكمل وياك.");
  return { on, add: b => { if (on) b.set(ref, { at: now, from: fresh ? now : d.from, n: fresh ? 1 : d.n + 1, ...(tk ? { tk } : {}) }); return b; }, sent: () => { try { localStorage.setItem(KEY, Date.now()); } catch {} } };
}
