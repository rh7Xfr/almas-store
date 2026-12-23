/* =====================================================
   رسم عروض الأسعار والفواتير صورة أو PDF بشعار المحل — شركة الماس
   تستخدمه اللوحة (admin.html) وصفحة الفاتورة (invoice.html).
   ===================================================== */
const CFG = window.ALMAS_CFG; // معلومات المحل من config.js
const SHOP = { phone: window.ALMAS.phoneShow, ig: "@" + CFG.instagram, addr: CFG.address.replace(/ - /g, "، "), hours: "يومياً من 9 الصبح لـ12 بالليل" };
export const phShow = p => { let d = String(p || "").replace(/\D/g, "").replace(/^00/, ""); if (d.startsWith("964")) d = "0" + d.slice(3); return /^07\d{9}$/.test(d) ? `${d.slice(0, 4)} ${d.slice(4, 7)} ${d.slice(7)}` : String(p || ""); };
export const billDay = s => s ? new Date(s + "T12:00:00Z").toLocaleDateString("ar-IQ-u-nu-latn", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }) : "";

// تاريخ الفاتورة بالأرقام، ووقتها بالساعة والدقايق بتوقيت بغداد. الفاتورة بدون وقت محفوظ تطلع بالتاريخ بس
export const invStamp = d => { const s = d.created?.seconds; if (!s) return { day: String(d.date || "").replace(/-/g, "/"), time: "" }; const [a, b] = new Date(s * 1000 + 108e5).toISOString().split("T"), h = +b.slice(0, 2); return { day: a.replace(/-/g, "/"), time: `${h % 12 || 12}:${b.slice(3, 5)} ${h < 12 ? "ص" : "م"}` }; };
export const invWhen = d => { const s = invStamp(d); return s.day + (s.time ? "، " + s.time : ""); };

// حساب الفاتورة: المجموع، ناقص الخصم والنقاط، زايد التوصيل
export const invCalc = d => { const sub = (d.items || []).reduce((a, i) => a + (i.q || 0) * (i.p || 0), 0); return { sub, total: Math.max(0, sub - (d.disc || 0) - (d.pts || 0)) + (d.ship || 0) }; };
export const invRows = d => { const r = [["المجموع", invCalc(d).sub]]; if (d.disc) r.push(["الخصم", -d.disc]); if (d.pts) r.push(["خصم النقاط", -d.pts]); if (d.ship) r.push(["التوصيل", d.ship]); return r; };
export const invState = d => d.void ? "ملغية" : d.paid ? "مدفوعة" : d.src === "order" ? "الدفع عند الاستلام" : "ما مدفوعة";
export const invRef = d => d.src === "order" && d.ref ? ["رقم الطلب", d.ref] : d.src === "repair" && d.ref ? ["رقم الوصل", d.ref] : null;
export const invSpec = d => { const ref = invRef(d), at = invStamp(d); return { title: "فاتورة", card: { state: invState(d), tone: d.void ? "x" : d.paid ? "ok" : "w", at, ref: ref || ["النوع", d.kind || ""] }, sub: d.kind || "", no: String(d.n || ""), to: d.to, phone: d.phone, items: d.items || [], rows: invRows(d), total: invCalc(d).total, notes: d.note || "",
  kv: [...(d.n ? [["رقم الفاتورة", String(d.n), true]] : []), ["التاريخ", at.day, true], ...(at.time ? [["الوقت", at.time]] : []), ...(ref ? [[...ref, true]] : []), ["الدفع", invState(d)]] }; };

// الرسم: صفحة A4، والعرض الطويل ينقسم على صفحات
const LOGO = new Image(); LOGO.src = "/logo-mark.png"; const FN = s => `${s}px "IBM Plex Sans Arabic", Cairo, sans-serif`;
// q: { title, sub, name, no, to, phone, kv: [[العنوان, القيمة, ltr]], items: [{ n, q, p }], rows: [[العنوان, المبلغ]], total, notes }
export async function drawBill(q, K = 1.5) {
  await Promise.all(["400", "600", "700"].flatMap(w => ["IBM Plex Sans Arabic", "Cairo"].map(f => document.fonts.load(`${w} 30px "${f}"`, "عرض 123")))).catch(() => {}); try { await LOGO.decode(); } catch {}
  const W = 1240, H = 1754, M = 84, R = W - M, pages = []; let c, x, y; const its = q.items.filter(i => i.n);
  const T = (t, px, py, size, o = {}) => { x.font = `${o.w || 400} ${FN(size)}`; x.fillStyle = o.c || "#10233b"; x.textAlign = o.a || "right"; x.direction = o.d || "rtl"; x.textBaseline = "alphabetic"; x.fillText(t, px, py); };
  const wrap = (t, size, w, wt = 400) => { x.font = `${wt} ${FN(size)}`; const out = []; String(t).split("\n").forEach(par => { let line = ""; par.split(/\s+/).forEach(wd => { const n = line ? line + " " + wd : wd; if (x.measureText(n).width > w && line) { out.push(line); line = wd; } else line = n; }); out.push(line); }); return out; };
  const gem = (cx, cy, s) => { const a = .29 * s, p = [[a, 0], [s - a, 0], [s, a], [s, s - a], [s - a, s], [a, s], [0, s - a], [0, a]]; x.beginPath(); p.forEach(([u, v], i) => x[i ? "lineTo" : "moveTo"](cx - s / 2 + u, cy - s / 2 + v)); x.closePath(); };
  const page = () => { c = document.createElement("canvas"); c.width = W * K; c.height = H * K; x = c.getContext("2d"); x.scale(K, K); x.fillStyle = "#fff"; x.fillRect(0, 0, W, H); pages.push(c);
    if (pages.length === 1) { x.fillStyle = "#0a2648"; x.fillRect(0, 0, W, 236); x.fillStyle = "#1fb5d4"; x.fillRect(0, 236, W, 7);
      if (LOGO.naturalWidth) x.drawImage(LOGO, R - 164, 36, 164, 164); T("شركة الماس", R - 192, 102, 46, { w: 700, c: "#fff" }); T("لتجارة إكسسوارات الهاتف", R - 192, 146, 26, { c: "#c6d8ec" }); T("إكسسوارات، هواتف، صيانة، رصيد", R - 192, 184, 21, { c: "#8fabc9" });
      T(q.title, M, 108, 52, { w: 700, c: "#fff", a: "left" }); T(q.sub, M, 154, 26, { c: "#c6d8ec", a: "left" });
      y = 318; T("مقدّم إلى", R, y, 21, { c: "#54687f" }); T(q.to || "الزبون الكريم", R, y + 44, 34, { w: 700 }); if (q.phone) T(phShow(q.phone), R, y + 82, 23, { c: "#54687f", d: "ltr" });
      const kv = (l, v, i, ltr) => { T(l, M + 330, y + i * 40, 22, { c: "#54687f" }); T(v, M, y + i * 40, 23, { w: 600, a: "left", d: ltr ? "ltr" : "rtl" }); }; q.kv.forEach((k, i) => kv(k[0], k[1], i, k[2])); y += 130 + Math.max(0, q.kv.length - 3) * 40; }
    else { x.fillStyle = "#0a2648"; x.fillRect(0, 0, W, 74); T("شركة الماس، " + q.title, R, 48, 26, { w: 600, c: "#fff" }); T(q.no || "", M, 48, 24, { c: "#c6d8ec", a: "left", d: "ltr" }); y = 118; } };
  const cols = { n: R - 74, q: M + 470, p: M + 330, t: M + 14 };
  const headRow = () => { x.fillStyle = "#e9f0f8"; x.beginPath(); x.roundRect(M, y, R - M, 58, 12); x.fill(); const b = y + 38, s = { w: 600, c: "#0a2648" }; T("#", R - 22, b, 22, s); T("المادة", cols.n, b, 22, s); T("العدد", cols.q, b, 22, { ...s, a: "center" }); T("السعر", cols.p, b, 22, { ...s, a: "center" }); T("المجموع", cols.t, b, 22, { ...s, a: "left" }); y += 58; };
  const money = n => Number(n || 0).toLocaleString("en-US"), FOOT = H - 150; page(); headRow();
  its.forEach((it, i) => { const ls = wrap(it.n, 24, cols.n - cols.q - 80), h = 34 * ls.length + 26; if (y + h > FOOT - 20) { page(); headRow(); }
    ls.forEach((l, k) => T(l, cols.n, y + 40 + k * 34, 24)); const b = y + 40; T(String(i + 1), R - 22, b, 21, { c: "#54687f" }); T(money(it.q), cols.q, b, 24, { a: "center", d: "ltr" }); T(it.p == null ? "يتحدد" : money(it.p), cols.p, b, 24, { a: "center", d: "ltr" }); T(it.p == null ? "" : money(it.q * it.p), cols.t, b, 24, { w: 600, a: "left", d: "ltr" });
    y += h; x.strokeStyle = "#dfe7f0"; x.lineWidth = 1.5; x.beginPath(); x.moveTo(M, y); x.lineTo(R, y); x.stroke(); });
  const rows = q.rows, extra = rows.length > 1, need = (extra ? rows.length * 42 : 0) + 130; if (y + need > FOOT - 10) page();
  y += 26; const bx = 520; if (extra) rows.forEach(([l, v]) => { T(l, M + bx, y + 30, 24, { c: "#54687f" }); T((v < 0 ? "− " : "") + money(Math.abs(v)) + " د.ع", M + 16, y + 30, 24, { w: 600, a: "left", c: v < 0 ? "#146c3c" : "#10233b" }); y += 42; });
  y += 8; x.fillStyle = "#0a2648"; x.beginPath(); x.roundRect(M, y, bx, 82, 14); x.fill(); T("المبلغ الكلي", M + bx - 24, y + 52, 27, { w: 600, c: "#fff" }); T(money(q.total) + " د.ع", M + 24, y + 53, 34, { w: 700, c: "#fff", a: "left" }); y += 82;
  if (q.notes) { const ls = wrap(q.notes, 23, R - M - 20); let first = true; y += 46; ls.forEach(l => { if (y + 40 > FOOT) { page(); y += 10; first = true; } if (first) { T("ملاحظات", R, y, 23, { w: 700 }); y += 38; first = false; } T(l, R, y, 23, { c: "#33475f" }); y += 36; }); }
  pages.forEach((cv, i) => { x = cv.getContext("2d"); x.strokeStyle = "#c9d6e4"; x.lineWidth = 1.5; x.beginPath(); x.moveTo(M, H - 126); x.lineTo(R, H - 126); x.stroke(); x.fillStyle = "#1fb5d4"; gem(R - 9, H - 84, 18); x.fill(); T(SHOP.addr, R - 32, H - 77, 22, { w: 600 }); T(SHOP.hours, R - 32, H - 43, 20, { c: "#54687f" }); T("واتساب " + SHOP.phone.replace(/ /g, "\u00a0"), M, H - 77, 22, { w: 600, a: "left" }); T(pages.length > 1 ? `صفحة ${i + 1} من ${pages.length}` : "انستغرام \u2066" + SHOP.ig + "\u2069", M, H - 43, 20, { c: "#54687f", a: "left" }); });
  return pages;
}
// صورة الفاتورة للواتساب: على كد المحتوى وخطها كبير، حتى تنقري من التلفون بدون تكبير
export async function drawCard(q, K = 1.5) {
  await Promise.all(["400", "600", "700"].flatMap(w => ["IBM Plex Sans Arabic", "Cairo"].map(f => document.fonts.load(`${w} 30px "${f}"`, "فاتورة 123")))).catch(() => {}); try { await LOGO.decode(); } catch {}
  const W = 1080, M = 56, R = W - M, INK = "#10233b", MUTE = "#54687f", NAVY = "#0a2648", LINE = "#dfe7f0", its = q.items.filter(i => i.n), PER = 14, N = Math.max(1, Math.ceil(its.length / PER)), k = q.card, money = n => Number(n || 0).toLocaleString("en-US") + " د.ع";
  const paint = (x, pg) => {
    const last = pg === N - 1; let y;
    const T = (t, px, py, size, o = {}) => { x.font = `${o.w || 400} ${FN(size)}`; x.fillStyle = o.c || INK; x.textAlign = o.a || "right"; x.direction = o.d || "rtl"; x.textBaseline = "alphabetic"; x.fillText(t, px, py); return x.measureText(t).width; };
    const fit = (t, px, py, size, w, o = {}) => { let s = size; do { x.font = `${o.w || 400} ${FN(s)}`; } while (x.measureText(t).width > w && --s > 18); return T(t, px, py, s, o); };
    const wrap = (t, size, w, wt = 400) => { x.font = `${wt} ${FN(size)}`; const out = []; String(t).split("\n").forEach(par => { let line = ""; par.split(/\s+/).forEach(wd => { const n = line ? line + " " + wd : wd; if (x.measureText(n).width > w && line) { out.push(line); line = wd; } else line = n; }); out.push(line); }); return out; };
    // مستطيل زواياه مقصوصة مثل الماسة
    const cut = (l, t, w, h, c) => { x.beginPath(); [[c, 0], [w - c, 0], [w, c], [w, h - c], [w - c, h], [c, h], [0, h - c], [0, c]].forEach(([u, v], i) => x[i ? "lineTo" : "moveTo"](l + u, t + v)); x.closePath(); x.fill(); };
    const rule = c => { x.strokeStyle = c || LINE; x.lineWidth = 2; x.beginPath(); x.moveTo(M, y); x.lineTo(R, y); x.stroke(); };
    x.fillStyle = "#fff"; x.fillRect(0, 0, W, 9999); x.fillStyle = NAVY; x.fillRect(0, 0, W, 216); x.fillStyle = "#1fb5d4"; x.fillRect(0, 216, W, 8);
    if (LOGO.naturalWidth) x.drawImage(LOGO, R - 156, 30, 156, 156); T("شركة الماس", R - 182, 102, 54, { w: 700, c: "#fff" }); T("لتجارة إكسسوارات الهاتف", R - 182, 152, 29, { c: "#c6d8ec" });
    T("فاتورة", M, 102, 54, { w: 700, c: "#fff", a: "left" }); if (q.no) T("رقم " + q.no, M, 154, 34, { w: 600, c: "#7fdcee", a: "left" }); y = 224;
    if (!pg) {
      y += 62; T("الزبون", R, y, 28, { c: MUTE }); fit(q.to || "زبوننا الكريم", R, y + 60, 46, 590, { w: 700 }); if (q.phone) T(phShow(q.phone), R, y + 108, 34, { c: MUTE, d: "ltr" });
      const [bg, fg] = { ok: ["#dcf4e5", "#0f5c33"], w: ["#fdeecb", "#6b4700"], x: ["#fde1e1", "#9b2020"] }[k.tone]; x.font = `600 ${FN(32)}`; const pw = x.measureText(k.state).width + 56; x.fillStyle = bg; cut(M, y + 6, pw, 66, 16); T(k.state, M + pw / 2, y + 50, 32, { w: 600, c: fg, a: "center" });
      y += q.phone ? 146 : 98; x.fillStyle = "#eef4fa"; cut(M, y, R - M, 128, 22);
      const cs = [["التاريخ", k.at.day, "ltr"], ...(k.at.time ? [["الوقت", k.at.time]] : []), [k.ref[0], k.ref[1], /^[\x20-\x7e]+$/.test(k.ref[1]) ? "ltr" : "rtl"]], cw = (R - M) / cs.length; cs.forEach(([l, v, d], i) => { const cx = R - cw * (i + .5); T(l, cx, y + 48, 26, { c: MUTE, a: "center" }); fit(v, cx, y + 96, 36, cw - 28, { w: 700, a: "center", d }); if (i) { x.fillStyle = "#cfdeec"; x.fillRect(R - cw * i - 1, y + 28, 2, 72); } }); y += 128 + 18;
    } else y += 20;
    its.slice(pg * PER, (pg + 1) * PER).forEach((it, i, a) => { const ls = wrap(it.n, 37, 640, 600); y += 56; ls.forEach((l, j) => T(l, R, y + j * 50, 37, { w: 600 })); if (it.p == null) T("يتحدد", M, y, 34, { c: MUTE, a: "left" }); else T(money(it.p * it.q), M, y, 37, { w: 700, a: "left" }); y += (ls.length - 1) * 50;
      if (it.q > 1) { y += 44; T(`العدد ${it.q}${it.p == null ? "" : `، الواحد ${money(it.p)}`}`, R, y, 29, { c: MUTE }); } y += 28; if (i < a.length - 1 || !last || q.rows.length > 1) rule(); });
    if (last) {
      if (q.rows.length > 1) { y += 8; q.rows.forEach(([l, v]) => { y += 52; T(l, R, y, 33, { c: MUTE }); T((v < 0 ? "− " : "") + money(Math.abs(v)), M, y, 33, { w: 600, a: "left", c: v < 0 ? "#0f6b39" : INK }); }); }
      y += 34; x.fillStyle = k.tone === "x" ? "#7b8794" : NAVY; cut(M, y, R - M, 150, 30); T("المبلغ الكلي", R - 40, y + 90, 40, { w: 600, c: "#fff" }); fit(money(q.total), M + 40, y + 97, 64, 580, { w: 700, c: "#fff", a: "left" }); y += 150;
      if (q.notes) { y += 24; wrap(q.notes, 30, R - M).forEach(l => { y += 42; T(l, R, y, 30, { c: "#33475f" }); }); }
      y += 78; T("شكراً لتعاملك ويانا", W / 2, y, 38, { w: 700, a: "center" }); y += 34;
    } else { y += 50; T("الباقي بالصورة الثانية", W / 2, y, 30, { c: MUTE, a: "center" }); y += 28; }
    rule("#c9d6e4"); y += 50; T(SHOP.addr, W / 2, y, 28, { w: 600, a: "center" }); y += 44; T(SHOP.hours, W / 2, y, 26, { c: MUTE, a: "center" }); y += 46; T("واتساب " + SHOP.phone.replace(/ /g, "\u00a0"), R, y, 28, { w: 600 }); T("انستغرام \u2066" + SHOP.ig + "\u2069", M, y, 28, { w: 600, a: "left" }); return y + 44;
  };
  // أول مرة نحسب الطول بس، وثاني مرة نرسم على كده
  const tmp = document.createElement("canvas"); tmp.width = tmp.height = 1; return Array.from({ length: N }, (_, i) => { const h = paint(tmp.getContext("2d"), i), c = document.createElement("canvas"); c.width = W * K; c.height = Math.ceil(h * K); const x = c.getContext("2d"); x.scale(K, K); paint(x, i); return c; });
}
export const blobOf = (c, t = "image/jpeg", q = .92) => new Promise(r => c.toBlob(r, t, q));
// ملف PDF: كل صفحة صورة بحجم A4
export async function pdfOf(pages) {
  const enc = new TextEncoder(), out = [], off = []; let len = 0; const w = b => { const u = typeof b === "string" ? enc.encode(b) : b; out.push(u); len += u.length; }, obj = (n, f) => { off[n] = len; w(`${n} 0 obj\n`); f(); w("\nendobj\n"); };
  w("%PDF-1.4\n"); w(new Uint8Array([37, 226, 227, 207, 211, 10])); const N = pages.length; obj(1, () => w("<</Type/Catalog/Pages 2 0 R>>")); obj(2, () => w(`<</Type/Pages/Count ${N}/Kids[${pages.map((_, i) => `${3 + i * 3} 0 R`).join(" ")}]>>`));
  for (let i = 0; i < N; i++) { const a = 3 + i * 3, j = new Uint8Array(await (await blobOf(pages[i])).arrayBuffer()), s = "q 595.28 0 0 841.89 0 0 cm /I Do Q"; obj(a, () => w(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 595.28 841.89]/Resources<</XObject<</I ${a + 2} 0 R>>>>/Contents ${a + 1} 0 R>>`)); obj(a + 1, () => w(`<</Length ${s.length}>>stream\n${s}\nendstream`)); obj(a + 2, () => { w(`<</Type/XObject/Subtype/Image/Width ${pages[i].width}/Height ${pages[i].height}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${j.length}>>stream\n`); w(j); w("\nendstream"); }); }
  const xr = len, n = 3 + N * 3; w(`xref\n0 ${n}\n0000000000 65535 f \n`); for (let i = 1; i < n; i++) w(String(off[i]).padStart(10, "0") + " 00000 n \n"); w(`trailer<</Size ${n}/Root 1 0 R>>\nstartxref\n${xr}\n%%EOF`); return new Blob(out, { type: "application/pdf" });
}
export const down = (b, name) => { const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 20000); };
// رمز الفاتورة: 24 حرف عشوائي، فالرابط ما يتخمّن
export const invTok = () => { const c = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789"; return [...crypto.getRandomValues(new Uint8Array(24))].map(x => c[x % c.length]).join(""); };
export const invDay = () => new Date(Date.now() + 108e5).toISOString().slice(0, 10); // بتوقيت بغداد
// فاتورة من طلب الموقع (نفسها باللوحة وبصفحة الزبون)
const good = n => Number.isInteger(n) && n > 0 ? n : 0;
export const orderInv = o => ({ src: "order", ref: o.no || "", kind: "طلب من الموقع", to: o.name || "", phone: String(o.phone || ""), uid: o.uid || "", items: (o.items || []).map(i => ({ n: String(i.name || "").slice(0, 200), q: good(i.qty) || 1, p: good(i.price) || null })), disc: good(o.discount), pts: good(o.points) ? good(o.pointsDisc) : 0, ship: good(o.delivery), paid: o.status === "done", note: o.delivery == null ? "المبلغ بدون أجرة التوصيل." : "" });

// ملفات الفاتورة: PDF واحد بحجم A4، أو صورة على كد المحتوى. عرض السعر صورته صفحة A4
export async function billFiles(spec, kind, name) {
  const pg = await (spec.card && kind !== "pdf" ? drawCard : drawBill)(spec); if (kind === "pdf") return [new File([await pdfOf(pg)], name + ".pdf", { type: "application/pdf" })];
  return Promise.all(pg.map(async (c, i) => new File([await blobOf(c, "image/jpeg", .94)], `${name}${pg.length > 1 ? " صفحة " + (i + 1) : ""}.jpg`, { type: "image/jpeg" })));
}
