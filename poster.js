/* =====================================================
   صورة جاهزة للنشر لكل منتج: ستوري 1080×1920 ومربع 1080×1080
   تستخدمها اللوحة وصفحة المنتج (للمالك بس).
   ===================================================== */
const A = window.ALMAS, C = window.ALMAS_CFG, FN = '"IBM Plex Sans Arabic", Cairo, Tahoma, sans-serif';
const img = u => new Promise(r => { if (!u) return r(null); const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = u; });
// p: {name, price, old, image}. الاسم الطويل ينزل على سطرين أو ثلاثة ويصغر، فما ينقص منه شي
export async function drawPoster(p, square) {
  await Promise.all(["400", "600", "700"].flatMap(w => ["IBM Plex Sans Arabic", "Cairo"].map(f => document.fonts.load(`${w} 40px "${f}"`, "شاحن 123")))).catch(() => {});
  const [pic, logo] = await Promise.all([img(p.image), img("/logo-mark.png")]), W = 1080, H = square ? 1080 : 1920, c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d"), M = 70, cx = W / 2;
  const cut = (l, t, w, h, k) => { x.beginPath(); [[k, 0], [w - k, 0], [w, k], [w, h - k], [w - k, h], [k, h], [0, h - k], [0, k]].forEach(([a, b], i) => x[i ? "lineTo" : "moveTo"](l + a, t + b)); x.closePath(); };
  const font = (s, w = 700) => { x.font = `${w} ${s}px ${FN}`; }, T = (t, px, py, s, o = {}) => { font(s, o.w); x.fillStyle = o.c || "#fff"; x.textAlign = o.a || "center"; x.direction = o.d || "rtl"; x.textBaseline = "alphabetic"; x.fillText(t, px, py); return x.measureText(t).width; };
  const wrap = (t, w) => { const out = []; let l = ""; t.split(/\s+/).forEach(k => { const n = l ? l + " " + k : k; if (x.measureText(n).width > w && l) { out.push(l); l = k; } else l = n; }); out.push(l); return out; };
  // الخلفية: وجوه ماسة بألوان الهوية
  const g = x.createLinearGradient(0, 0, W * .4, H); g.addColorStop(0, "#071f3d"); g.addColorStop(.55, "#0e4a8a"); g.addColorStop(1, "#1784b8"); x.fillStyle = g; x.fillRect(0, 0, W, H);
  [[0, 0, W * .62, 0, 0, H * .34, .07], [W, H * .2, W, H * .72, W * .44, H * .52, .05], [0, H, W * .5, H, 0, H * .58, .08], [W, 0, W * .62, 0, W, H * .2, .1]].forEach(([a, b, d, e, f, h, o]) => { x.fillStyle = `rgba(143,227,245,${o})`; x.beginPath(); x.moveTo(a, b); x.lineTo(d, e); x.lineTo(f, h); x.closePath(); x.fill(); });
  // الشعار واسم المحل
  const top = square ? 44 : 190, L = square ? 104 : 150; font(square ? 46 : 60); const nw = x.measureText(C.name).width, bx = cx + (nw + L + 24) / 2; if (logo) x.drawImage(logo, bx - L, top, L, L); T(C.name, bx - L - 24, top + L * .52, square ? 46 : 60, { a: "right" }); T("لتجارة إكسسوارات الهاتف", bx - L - 24, top + L * .86, square ? 24 : 31, { a: "right", w: 400, c: "#c6e6f5" });
  // الأسفل أول حتى نعرف شكد يبقى للصورة
  const pad = square ? 0 : 200, foot = H - (square ? 92 : 120) - pad; x.fillStyle = "rgba(5,22,45,.62)"; x.fillRect(0, foot, W, H - foot); const fy = foot + (square ? 58 : 74), fs = square ? 34 : 42;
  T("واتساب \u2066" + A.phoneShow.replace(/ /g, "\u00a0") + "\u2069", W - M, fy, fs, { a: "right" }); T(C.site.replace(/^https?:\/\//, ""), M, fy, square ? 28 : 32, { a: "left", d: "ltr", w: 600, c: "#8fe3f5" });
  const price = p.price ? A.fmt(p.price) : "اسأل عن السعر", ph = square ? 116 : 170, off = p.old && p.price && p.old > p.price ? Math.round((1 - p.price / p.old) * 100) : 0;
  let ns = square ? 50 : 72, lines; do { font(ns); lines = wrap(p.name, W - M * 2); ns -= 2; } while ((lines.length > (square ? 2 : 3) || lines.some(l => x.measureText(l).width > W - M * 2)) && ns > 26); ns += 2; const lh = ns * 1.42, nameH = lh * lines.length, oldH = off ? (square ? 52 : 74) : 0;
  const block = nameH + oldH + ph + (square ? 48 : 90), bt = foot - block, y0 = top + L + (square ? 24 : 56), bh = bt - y0 - (square ? 14 : 34), S = Math.min(W - M * 2, bh);
  // صورة المنتج كاملة بدون قص
  const bw = square ? Math.min(W - M * 2, S * 1.45) : W - M * 2, bhh = square ? bh : Math.min(bh, bw), by = y0 + (bh - bhh) / 2; x.save(); x.shadowColor = "rgba(0,0,0,.4)"; x.shadowBlur = 50; x.shadowOffsetY = 22; x.fillStyle = "#fff"; cut(cx - bw / 2, by, bw, bhh, 58); x.fill(); x.restore();
  x.save(); cut(cx - bw / 2, by, bw, bhh, 58); x.clip(); if (pic) { const k = Math.min(bw / pic.naturalWidth, bhh / pic.naturalHeight) * .97, w = pic.naturalWidth * k, h = pic.naturalHeight * k; x.drawImage(pic, cx - w / 2, by + (bhh - h) / 2, w, h); } else if (logo) { x.globalAlpha = .9; const k = Math.min(bw, bhh) * .72; x.drawImage(logo, cx - k / 2, by + (bhh - k) / 2, k, k); } x.restore();
  if (off) { const t = `خصم ${off}%`; font(square ? 34 : 46); const w = x.measureText(t).width + 56, h = square ? 62 : 84; x.fillStyle = "#e0284a"; cut(cx - bw / 2 + 26, by + 26, w, h, 18); x.fill(); T(t, cx - bw / 2 + 26 + w / 2, by + 26 + h * .68, square ? 34 : 46); }
  let y = bt + (square ? 6 : 16); lines.forEach(l => { y += lh; T(l, cx, y - ns * .32, ns); });
  if (off) { y += oldH; const w = T(A.fmt(p.old), cx, y - (square ? 12 : 18), square ? 34 : 48, { w: 400, c: "#c6d8ec" }); x.strokeStyle = "#ff8fa3"; x.lineWidth = square ? 4 : 5; x.beginPath(); x.moveTo(cx - w / 2 - 8, y - (square ? 23 : 34)); x.lineTo(cx + w / 2 + 8, y - (square ? 23 : 34)); x.stroke(); }
  y += square ? 18 : 30; let ps = square ? 64 : 96; do { font(ps); ps -= 2; } while (x.measureText(price).width > W - M * 2 - 110); const pw = x.measureText(price).width + 110; x.fillStyle = "#fff"; cut(cx - pw / 2, y, pw, ph, 30); x.fill(); T(price, cx, y + ph * .5 + ps * .35, ps, { c: "#0a2f5c" });
  return c;
}
export const posterFile = (c, name) => new Promise(r => c.toBlob(b => r(new File([b], name.replace(/[^\p{L}\p{N} ._-]/gu, "").trim().slice(0, 60) + ".jpg", { type: "image/jpeg" })), "image/jpeg", .93));
// نافذة بسيطة لصفحة المنتج بالموقع (اللوحة عدها نافذتها)
export async function sharePoster(p) {
  const o = document.createElement("div"); o.style.cssText = "position:fixed;inset:0;z-index:120;background:rgba(5,18,36,.86);overflow:auto;padding:16px;display:grid;place-items:center"; o.innerHTML = `<div style="width:min(620px,100%);display:grid;grid-template-columns:1fr 1fr;gap:12px;align-items:start;color:#fff"><p style="grid-column:1/-1">جاري الرسم...</p></div>`; document.body.appendChild(o); const box = o.firstChild;
  const btn = "display:block;width:100%;margin-top:8px;min-height:44px;border:0;border-radius:11px;background:#fff;color:#0a2f5c;font:inherit;font-weight:800;cursor:pointer"; const cs = await Promise.all([drawPoster(p, false), drawPoster(p, true)]); box.innerHTML = "";
  for (const [i, c] of cs.entries()) { const f = await posterFile(c, `${p.name} ${i ? "مربع" : "ستوري"}`), d = document.createElement("div"); c.style.cssText = "width:100%;height:auto;border-radius:12px;display:block"; d.appendChild(c); const add = (t, fn) => { const b = document.createElement("button"); b.style.cssText = btn; b.textContent = t; b.onclick = fn; d.appendChild(b); }; add("نزّلها", () => { const a = document.createElement("a"); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); }); if (navigator.canShare && navigator.canShare({ files: [f] })) add("شاركها", () => navigator.share({ files: [f] }).catch(() => {})); box.appendChild(d); }
  const x = document.createElement("button"); x.style.cssText = btn + ";grid-column:1/-1;background:transparent;color:#fff;border:1.5px solid rgba(255,255,255,.4)"; x.textContent = "إغلاق"; x.onclick = () => o.remove(); box.appendChild(x);
}
