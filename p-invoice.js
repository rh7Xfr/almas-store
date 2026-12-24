// كود صفحة invoice.html
// ?i=رمز الفاتورة. الفاتورة تنعمل ويا الطلب بدون رقم، ومن يوافق المحل تاخذ رقمها على نفس الرابط.
import { invCalc, invRows, invState, invRef, invSpec, invStamp, phShow, billFiles, down } from "/bill.js";
const m = document.getElementById("m"), q = new URLSearchParams(location.search), A = window.ALMAS, { esc, fmt } = A;
const none = (t, p, a = `<a href="/">ارجع للموقع</a>`) => { m.innerHTML = `<div class="none"><h1>${t}</h1><p>${p}</p>${a}</div>`; };

function draw(d) {
  const wait = d.src === "order" && !d.n && !d.void, c = invCalc(d), ref = invRef(d), st = invState(d), at = invStamp(d), un = d.items.some(i => i.p == null); if (d.n) document.title = `فاتورة رقم ${esc(d.n)} — شركة الماس`;
  m.innerHTML = `<div class="bill"><div class="top"><img src="/logo-256.webp" alt=""><div><b>شركة الماس</b><small>لتجارة إكسسوارات الهاتف</small></div><div class="n"><b>فاتورة</b>${d.n ? `<small>رقم ${esc(d.n)}</small>` : ""}</div></div>
    <div class="in"><div class="meta"><div><small>الزبون</small><b>${esc(d.to || "زبوننا الكريم")}</b>${d.phone ? `<small dir="ltr" style="text-align:right">${esc(phShow(d.phone))}</small>` : ""}</div><div><small>التاريخ والوقت</small><b dir="ltr" style="display:block;text-align:right">${at.day}</b>${at.time ? `<b>${at.time}</b>` : ""}</div>
      <div><small>${ref ? ref[0] : "النوع"}</small><b ${ref ? 'dir="ltr" style="display:block;text-align:right"' : ""}>${esc(ref ? ref[1] : d.kind)}</b></div><div><small>الدفع</small><span class="st ${d.void ? "x" : d.paid ? "" : "w"}">${st}</span></div></div>
      <table><thead><tr><th>المادة</th><th>العدد</th><th>المجموع</th></tr></thead><tbody>${d.items.map(i => `<tr><td>${esc(i.n)}${i.q > 1 && i.p != null ? `<small>${fmt(i.p)} للوحدة</small>` : ""}</td><td>${esc(i.q)}</td><td>${i.p == null ? "يتحدد" : fmt(i.p * i.q)}</td></tr>`).join("")}</tbody></table>
      <div class="sum">${invRows(d).length > 1 ? invRows(d).map(([l, v]) => `<div class="${v < 0 ? "d" : ""}"><span>${l}</span><b>${v < 0 ? "− " : ""}${fmt(Math.abs(v))}</b></div>`).join("") : ""}<div class="t"><span>المبلغ الكلي</span><b>${fmt(c.total)}${un ? " +" : ""}</b></div></div>
      ${d.note ? `<p class="note">${esc(d.note)}</p>` : ""}${wait ? `<p class="note">طلبك وصلنا وينتظر تأكيد المحل. من نأكده تطلع الفاتورة برقمها هنا.</p>` : ""}</div></div>
    <div class="acts"><button class="p" id="pdf">نزّلها PDF</button><button id="img">احفظها صورة</button><a href="${esc(A.wa(`مرحبا شركة الماس، عندي سؤال عن ${d.n ? "الفاتورة رقم " + d.n : "طلبي " + d.ref}`))}" target="_blank" rel="noopener">اسأل على واتساب</a>${d.src === "repair" && d.ref ? `<a href="/warranty.html?no=${encodeURIComponent(d.ref)}">افحص ضمانك</a>` : d.src === "order" && d.ref && !d.paid && !d.void ? `<a href="/track.html?no=${encodeURIComponent(d.ref)}">تتبع طلبك</a>` : `<a href="/review.html">اكتب رأيك بينا</a>`}</div>
    <p class="shop">ميسان، قضاء قلعة صالح، مقابل محلات أبو عصام<br>شكراً لتعاملك ويانا</p>`;
  const get = async (b, k) => { const t = b.textContent; b.disabled = true; b.textContent = "جاري التجهيز..."; try { (await billFiles(invSpec(d), k, `فاتورة ${d.n || d.ref}`)).forEach(f => down(f, f.name)); b.textContent = t; } catch { b.textContent = "ما نزلت، جرب مرة ثانية"; } b.disabled = false; };
  document.getElementById("pdf").onclick = e => get(e.currentTarget, "pdf"); document.getElementById("img").onclick = e => get(e.currentTarget, "img");
}
async function byToken(i) {
  try { const f = await A.doc("invoices/" + i).catch(e => e === 400 ? null : Promise.reject(e)); if (!f) return none("ماكو هيچ فاتورة", "تأكد إن الرابط منسوخ كامل، أو راسلنا على واتساب.", `<a href="${A.wa()}">راسلنا على واتساب</a>`);
    draw({ ...A.safeInv(f), created: f.created ? { seconds: f.created / 1000 } : null }); }
  catch { none("ما انفتحت الفاتورة", "تأكد من الإنترنت وحدّث الصفحة."); }
}
q.get("i") ? byToken(q.get("i")) : none("ماكو فاتورة بهذا الرابط", "افتح الرابط اللي وصلك على الواتساب.");
