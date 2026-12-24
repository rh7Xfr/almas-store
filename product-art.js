/* =====================================================
   مصمم صور المنتجات: من ترفع صورة، يقص المنتج ويحسّن الإضاءة ويركبه على خلفية مرتبة ويكتب الاسم والمواصفات.
   القص بملف ai-cut.js داخل الجهاز. الكتابة تنأخذ من خانات المنتج بس، وما يخترع مواصفات من عنده.
   ===================================================== */
const A = window.ALMAS, C = window.ALMAS_CFG, S = 1000, FN = 'Cairo, "IBM Plex Sans Arabic", Tahoma, sans-serif';
export const STYLES = ["blue", "white", "gold", "auto"], STYLE_N = { blue: "أزرق المحل", white: "أبيض", gold: "أسود وذهبي", auto: "لون المنتج" };

/* ---------- التواصل ويا عامل القص ---------- */
let wk = null, seq = 0; const wait = new Map(), prog = new Set();
export const onProgress = f => { prog.add(f); return () => prog.delete(f); };
function call(msg, tr = []) {
  if (!wk) { wk = new Worker("/ai-cut.js", { type: "module" }); wk.onmessage = e => { const d = e.data; if (d.p != null) return prog.forEach(f => f(d.p)); const w = wait.get(d.id); if (!w) return; wait.delete(d.id); d.ok ? w[0](d) : w[1](Error(d.err)); }; wk.onerror = e => { wait.forEach(w => w[1](Error(e.message || "worker"))); wait.clear(); wk = null; }; }
  return new Promise((ok, no) => { const id = ++seq; wait.set(id, [ok, no]); wk.postMessage({ ...msg, id }, tr); });
}
// إذا الملفات منزّلة من قبل نجهزها من وقت، حتى أول صورة ما تتأخر
export const warm = async () => { try { if (await (await caches.open("almas-ai-1")).match("/ai-model-1.bin")) await call({ warm: 1 }); } catch {} };

const cv = (w, h) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const pix = im => { const W = im.naturalWidth || im.width, H = im.naturalHeight || im.height, k = Math.min(1, 1100 / Math.max(W, H)), c = cv(W * k, H * k), x = c.getContext("2d", { willReadFrequently: true }); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = "high"; x.drawImage(im, 0, 0, c.width, c.height); return { d: x.getImageData(0, 0, c.width, c.height), c }; };

// يحسّن إضاءة المنتج: يفتح الصورة المعتمة ويضبط التباين واللون، باعتدال حتى لون المنتج يبقى صحيح
function enhance(px, mode) {
  const H = new Uint32Array(256); let n = 0, R = 0, G = 0, B = 0; for (let k = 0; k < px.length; k += 4) if (px[k + 3] > 200) { H[(px[k] * .3 + px[k + 1] * .59 + px[k + 2] * .11) | 0]++; n++; }
  if (!n) return; const q = f => { let s = 0; for (let i = 0; i < 256; i++) { s += H[i]; if (s >= n * f) return i; } return 255; }, lo = Math.min(34, q(.01)), hi = Math.max(178, q(.985)), md = clamp((q(.5) - lo) / (hi - lo), .02, .98), gm = clamp(Math.log(.47) / Math.log(md), .72, 1.06), lut = new Float32Array(256);
  if (mode === "white") return; for (let i = 0; i < 256; i++) { let v = clamp((i - lo) / (hi - lo), 0, 1); v = Math.pow(v, 1 - (1 - gm) * .7); v = v * .82 + v * v * (3 - 2 * v) * .18; lut[i] = v * 250; }
  for (let k = 0; k < px.length; k += 4) if (px[k + 3]) { R = lut[px[k]]; G = lut[px[k + 1]]; B = lut[px[k + 2]]; const l = R * .3 + G * .59 + B * .11, s = 1.07; px[k] = l + (R - l) * s; px[k + 1] = l + (G - l) * s; px[k + 2] = l + (B - l) * s; }
}
// اللون الغالب على المنتج (بدون الأبيض والأسود والرمادي)
function hueOf(px) { const h = new Float32Array(36); let t = 0, n = 0; for (let k = 0; k < px.length; k += 16) if (px[k + 3] > 200) { n++; const r = px[k], g = px[k + 1], b = px[k + 2], mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; if (d < 46 || mx < 60) continue; let a = mx === r ? (g - b) / d : mx === g ? 2 + (b - r) / d : 4 + (r - g) / d; a = ((a * 60) + 360) % 360; h[a / 10 | 0] += d / 255; t++; } if (t < n * .12) return null; let b = 0; h.forEach((v, i) => { if (v > h[b]) b = i; }); return b * 10 + 5; }

// صورة ← قطعة جاهزة للتصميم: {mode, cut (canvas), hue}
// boxes: مربعات تحدد المنتج داخل الصورة [x0,y0,x1,y1] من 0 إلى 1. تجي من إصبع المالك أو من قراءة الصورة
export async function makeArt(im, boxes = null) {
  if (boxes?.length && !boxes.maybe) return boxed(im, boxes);
  const { d, c } = pix(im); let r; try { r = await call({ px: d.data, w: c.width, h: c.height }, [d.data.buffer]); } catch (e) { console.warn("ai", e); if (boxes?.length) return boxed(im, boxes); return { mode: "photo", cut: c, hue: null, fail: String(e.message || e) }; }
  // مربعات الذكاء تنستخدم بس إذا القص طلّع وياه أشياء برّا المنتج: يعني الصورة إعلان وبيها كتابة
  if (boxes?.length) { let all = 0, off = 0; if (r.mode !== "photo") for (let y = 0; y < c.height; y += 3) for (let x = 0; x < c.width; x += 3) if (r.px[(y * c.width + x) * 4 + 3] > 128) { all++; const u = x / c.width, v = y / c.height; if (!boxes.some(q => u > q[0] - .025 && u < q[2] + .025 && v > q[1] - .025 && v < q[3] + .025)) off++; } if (r.mode === "photo" || off > all * .1) return boxed(im, boxes); }
  if (r.mode === "photo") return { mode: "photo", cut: c, hue: null };
  enhance(r.px, r.mode); const t = cv(c.width, c.height); t.getContext("2d").putImageData(new ImageData(r.px, c.width, c.height), 0, 0); const [x, y, w, h] = r.box, g = r.mode === "white" ? Math.round(Math.max(w, h) * .03) : 0, X = Math.max(0, x - g), Y = Math.max(0, y - g), o = cv(Math.min(c.width - X, w + 2 * g), Math.min(c.height - Y, h + 2 * g)); o.getContext("2d").drawImage(t, -X, -Y);
  const art = { mode: r.mode, cut: o, hue: hueOf(r.px) };
  if (r.mode === "white") { const p = new Uint8ClampedArray(r.px); for (let k = 3; k < p.length; k += 4) p[k] = 255; t.getContext("2d").putImageData(new ImageData(p, c.width, c.height), 0, 0); const m = cv(o.width, o.height); m.getContext("2d").drawImage(t, -X, -Y); art.flat = m; }
  return art;
}
// قص محدد: المنتج داخل المربعات بس. المربع يتوسع شوية وبعدها تنشال الخلفية من حافاته، وإذا المنتج علبة ماليه المربع تنأخذ كاملة
async function boxed(im, B) {
  const W = im.naturalWidth || im.width, H = im.naturalHeight || im.height; B = B.map(b => b.map(v => clamp(v, 0, 1))); const lo = i => Math.min(...B.map(b => b[i])), hi = i => Math.max(...B.map(b => b[i])), mx = (hi(2) - lo(0)) * .06, my = (hi(3) - lo(1)) * .06, X0 = Math.max(0, lo(0) - mx), Y0 = Math.max(0, lo(1) - my), X1 = Math.min(1, hi(2) + mx), Y1 = Math.min(1, hi(3) + my);
  const pw = Math.max(8, (X1 - X0) * W), ph = Math.max(8, (Y1 - Y0) * H), k = Math.min(2.5, 1100 / Math.max(pw, ph)), c = cv(pw * k, ph * k), w = c.width, h = c.height, x = c.getContext("2d", { willReadFrequently: true }); x.imageSmoothingQuality = "high"; x.fillStyle = "#fff"; x.fillRect(0, 0, w, h); x.drawImage(im, X0 * W, Y0 * H, pw, ph, 0, 0, w, h);
  const S = x.getImageData(0, 0, w, h).data, out = new Uint8ClampedArray(S); for (let i = 3; i < out.length; i += 4) out[i] = 0; let r = null; try { r = await call({ px: new Uint8ClampedArray(S), w, h }); } catch (e) { console.warn("ai", e); } const soft = r && r.mode !== "photo" ? r.px : null;
  for (const q of B) {
    let [a, b, e, f] = [(q[0] - X0) / (X1 - X0) * w, (q[1] - Y0) / (Y1 - Y0) * h, (q[2] - X0) / (X1 - X0) * w, (q[3] - Y0) / (Y1 - Y0) * h].map(Math.round); const O = [a, b, e, f], gx = (e - a) * .05 | 0, gy = (f - b) * .05 | 0; a = Math.max(0, a - gx); b = Math.max(0, b - gy); e = Math.min(w, e + gx); f = Math.min(h, f + gy); const ring = [], at = (u, v) => (clamp(v, 0, h - 1) * w + clamp(u, 0, w - 1)) * 4;
    for (let u = a; u < e; u += 3) ring.push(at(u, b), at(u, f - 1)); for (let v = b; v < f; v += 3) ring.push(at(a, v), at(e - 1, v)); const med = o => { const l = ring.map(i => S[i + o]).sort((m, n) => m - n); return l[l.length >> 1]; }, bg = [med(0), med(1), med(2)], isBg = i => Math.hypot(S[i] - bg[0], S[i + 1] - bg[1], S[i + 2] - bg[2]) < 46, plain = ring.filter(isBg).length > ring.length * .6;
    const line = (n, g) => { let t = 0, m = 0; for (let j = 0; j < n; j += 2) { t++; if (isBg(g(j))) m++; } return m > t * .62; };
    if (plain) { const mw = (e - a) * .35, mh = (f - b) * .35, z = [a, b, e, f]; while (a < z[0] + mw && line(f - b, j => at(a, b + j))) a++; while (e > z[2] - mw && line(f - b, j => at(e - 1, b + j))) e--; while (b < z[1] + mh && line(e - a, j => at(a + j, b))) b++; while (f > z[3] - mh && line(e - a, j => at(a + j, f - 1))) f--; if (a > z[0]) a += 2; if (b > z[1]) b += 2; if (e < z[2]) e -= 2; if (f < z[3]) f -= 2; }
    const cw = Math.max(2, (e - a) * .06 | 0), ch = Math.max(2, (f - b) * .06 | 0), full = (u, v) => { let t = 0, m = 0; for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) { t++; if (!isBg(at(u + i, v + j))) m++; } return m > t * .6; }, corners = [full(a, b), full(e - cw, b), full(a, f - ch), full(e - cw, f - ch)].filter(Boolean).length;
    let hit = 0, n = 0; if (soft) for (let v = b; v < f; v += 3) for (let u = a; u < e; u += 3) { n++; if (soft[at(u, v) + 3] > 128) hit++; } const use = soft && (plain ? (corners < 3 && hit > n * .15) || (corners < 4 && hit > n * .9) : hit > n * .3), rad = Math.min(e - a, f - b) * .018; if (use || !plain) [a, b, e, f] = O;
    for (let v = b; v < f; v++) for (let u = a; u < e; u++) { const i = at(u, v), dx = Math.max(a + rad - u, u - (e - 1 - rad), 0), dy = Math.max(b + rad - v, v - (f - 1 - rad), 0), al = use ? soft[i + 3] : clamp(rad + .5 - Math.hypot(dx, dy), 0, 1) * 255; if (al > out[i + 3]) { const s = use ? soft : S; out[i] = s[i]; out[i + 1] = s[i + 1]; out[i + 2] = s[i + 2]; out[i + 3] = al; } }
  }
  let L = w, T = h, R = 0, D = 0; for (let v = 0; v < h; v++) for (let u = 0; u < w; u++) if (out[(v * w + u) * 4 + 3] > 20) { if (u < L) L = u; if (u > R) R = u; if (v < T) T = v; if (v > D) D = v; } if (R <= L || D <= T) return { mode: "photo", cut: c, hue: null };
  enhance(out, "cut"); x.putImageData(new ImageData(out, w, h), 0, 0); const o = cv(R - L + 1, D - T + 1); o.getContext("2d").drawImage(c, -L, -T); return { mode: "cut", cut: o, hue: hueOf(out) };
}
// نسخة صغيرة تنحفظ ويا المنتج، حتى إذا غيرت الاسم بعدين ينكتب من جديد بدون ما ترفع الصورة مرة ثانية
export function packArt(a) { if (!a) return null; for (const m of [720, 600, 480, 380]) { const k = Math.min(1, m / Math.max(a.cut.width, a.cut.height)), c = cv(a.cut.width * k, a.cut.height * k), x = c.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(a.cut, 0, 0, c.width, c.height); const u = c.toDataURL("image/webp", .84); if (u.startsWith("data:image/webp") && u.length < 105000) return { cut: u, mode: a.mode, hue: a.hue ?? null }; } return null; }
export const unpackArt = async o => { const im = new Image(); im.src = o.cut; await im.decode(); const c = cv(im.naturalWidth, im.naturalHeight); c.getContext("2d").drawImage(im, 0, 0); return { mode: o.mode === "white" ? "cut" : o.mode, cut: c, hue: o.hue ?? null }; };

/* ---------- الكتابة: يطلّع المواصفات من الاسم والوصف ---------- */
const NUM = "[0-9٠-٩]+(?:[.,٫][0-9٠-٩]+)?", SPEC = [
  new RegExp(`${NUM}\\s*(?:واط|وات|watts?|w)(?![\\p{L}\\p{N}])`, "iu"), new RegExp(`${NUM}\\s*(?:mah|ملي\\s?أمبير|ملي\\s?امبير)(?![\\p{L}\\p{N}])`, "iu"), new RegExp(`${NUM}\\s*(?:gb|tb|گيگا|كيكا|جيجا)(?![\\p{L}\\p{N}])`, "iu"),
  new RegExp(`${NUM}\\s*(?:متر|سم|m|cm)(?![\\p{L}\\p{N}])`, "iu"), /(?:usb[\s-]?c|type[\s-]?c|تايب\s?سي)(?:\s*(?:to|إلى|الى)\s*(?:usb[\s-]?c|type[\s-]?c|lightning|تايب\s?سي|لايتننگ))?(?![\p{L}\p{N}])/iu, /magsafe|ماگ\s?سيف/iu, /(?:bluetooth|بلوتوث)\s*[0-9٠-٩]+(?:[.,][0-9٠-٩]+)?/iu];
const tidy = t => t.replace(/\s+/g, " ").replace(/^[\s،,.\-–:؛|+/]+|[\s،,.\-–:؛|+/]+$/g, "").trim();
export function words(p) {
  if (p.chips) return { title: tidy(p.name || ""), chips: p.chips.map(tidy).filter(Boolean).slice(0, 4), brand: tidy(p.brand || "").toUpperCase() };   // المستعمل: المواصفات جاهزة من خاناته
  let title = tidy(p.name || ""); const chips = [], add = t => { t = tidy(t); const i = t.length <= 24 ? chips.findIndex(c => ` ${A.norm(t)} `.includes(` ${A.norm(c)} `)) : -1; if (i >= 0) chips[i] = t; else if (t && t.length <= 24 && chips.length < 3 && !chips.some(c => A.norm(c) === A.norm(t) || A.norm(c).includes(A.norm(t)))) chips.push(t); }, brand = tidy(p.brand || "");
  for (const r of SPEC) { let m = title.match(r); if (m) { m = title.match(new RegExp(`(?:(?:ب|بال|ال)?(?:ذاكرة|طول|قوة|قدرة|بطارية|سعة|سرعة|منفذ)\\s+)?${r.source}`, r.flags)) || m; const rest = tidy(title.replace(m[0], " ")); if (rest.split(" ").length >= 2) { add(m[0]); title = rest; } } }
  const desc = String(p.desc || ""); desc.split(/[\n،,;؛|•]+|\.(?![0-9٠-٩])|\s[-–]\s/).map(tidy).filter(t => t.length > 2 && t.length <= 24 && !A.norm(title).includes(A.norm(t))).forEach(add); for (const r of SPEC) { const m = desc.match(r); if (m) add(m[0]); }
  return { title, chips, brand: brand && /^[\x20-\x7e]+$/.test(brand) ? brand.toUpperCase() : brand };
}

/* ---------- الرسم ---------- */
const hsl = (h, s, l, a = 1) => `hsla(${h},${s}%,${l}%,${a})`;
const pal = (k, hue) => k === "white" ? { g: ["#ffffff", "#f4faff", "#d3e8f8", "#a9cfec"], deep: "255,255,255", glow: "rgba(255,255,255,.95)", ink: ["#0a2a66", "#1264c8"], chip: "#0b3a86", chb: "rgba(18,100,200,.10)", chl: "rgba(18,100,200,.38)", mark: "rgba(18,100,200,.10)", ray: .5, disc: ["#ffffff", "#c4dff3"], light: 1 }
  : k === "gold" ? { g: ["#fffaf0", "#d9b978", "#3a2a12", "#0b0906"], deep: "9,7,4", glow: "rgba(255,240,205,.95)", ink: ["#fff6dc", "#e7bf6a"], chip: "#ffe9b8", chb: "rgba(231,191,106,.13)", chl: "rgba(231,191,106,.55)", mark: "rgba(255,255,255,.20)", ray: .10, disc: ["#fff3d2", "#8f6a2a"] }
  : k === "auto" && hue != null ? { g: ["#ffffff", hsl(hue, 85, 84), hsl(hue, 72, 46), hsl(hue, 70, 14)], deep: null, h: hue, glow: "rgba(255,255,255,.95)", ink: ["#ffffff", hsl(hue, 90, 90)], chip: "#fff", chb: "rgba(255,255,255,.14)", chl: "rgba(255,255,255,.5)", mark: "rgba(255,255,255,.22)", ray: .13, disc: ["#ffffff", hsl(hue, 70, 62)] }
  : { g: ["#ffffff", "#b9e6ff", "#1673d4", "#061a4a"], deep: "5,20,62", glow: "rgba(255,255,255,.96)", ink: ["#ffffff", "#bfe9ff"], chip: "#e6f7ff", chb: "rgba(120,210,255,.15)", chl: "rgba(130,215,255,.55)", mark: "rgba(255,255,255,.24)", ray: .13, disc: ["#ffffff", "#5cbcf2"] };
let logo; const getLogo = () => logo = logo || new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = "/logo-256.webp"; });
const deepOf = (P, a) => P.deep ? `rgba(${P.deep},${a})` : hsl(P.h, 70, 11, a);

// p: {name, desc, brand} أو {name, brand, chips}، text=false للصور الثانية (بدون كتابة)، W: العرض (1000 مربعة، 1333 يعني 4:3)
export async function drawArt(art, p, style = "blue", text = true, W = S) {
  await Promise.all(["600", "700"].flatMap(w => ["Cairo", "IBM Plex Sans Arabic"].map(f => document.fonts.load(`${w} 40px "${f}"`, "شاحن 25W")))).catch(() => {}); const lg = await getLogo(), P = pal(style, art.hue), c = cv(W, S), x = c.getContext("2d"), cx = W / 2; x.imageSmoothingQuality = "high";
  const t = text ? words(p) : { title: "", chips: [], brand: tidy(p.brand || "") }, hasT = !!t.title, font = (s, w = 700) => { x.font = `${w} ${s}px ${FN}`; };
  // قياس الكتابة أول، حتى المنتج ياخذ كل المكان الباقي
  let ns = p.big ? 150 : 100, lines = []; const wrap = w => { const o = []; let l = ""; t.title.split(" ").forEach(k => { const n = l ? l + " " + k : k; if (x.measureText(n).width > w && l) { o.push(l); l = k; } else l = n; }); o.push(l); return o; };
  if (hasT) { for (;; ns -= 2) { font(ns); lines = wrap(W - 100); const mw = Math.max(...lines.map(l => x.measureText(l).width)); const solo = lines.length === 2 && ns > 62 && x.measureText(lines[1]).width < mw * .4;   // كلمة وحدة بالسطر الثاني؟ نصغّر الخط شوية حتى يصير سطر واحد
    if ((lines.length === 1 || (lines.length === 2 && ns <= 78 && !solo)) && mw <= W - 100 || ns <= 40) break; } if (lines.length > 2) lines = [lines[0], lines.slice(1).join(" ")]; }
  const chH = t.chips.length ? 78 : 0, lh = ns * 1.32, tH = hasT ? lh * lines.length + chH + 34 : 0, floor = hasT ? S - tH - 34 : 850, cyy = hasT ? floor * .53 : 480;
  // الخلفية: ضوء بالنص وأشعة بلورية
  const g = x.createRadialGradient(cx, cyy, 30, cx, cyy, W * .5 + 300); (art.flat ? [.2, .5, .78, 1] : [0, .3, .66, 1]).forEach((o, i) => g.addColorStop(o, P.g[i])); x.fillStyle = g; x.fillRect(0, 0, W, S);
  x.save(); x.globalCompositeOperation = P.light ? "source-over" : "screen"; const an = [4, 17, 33, 47, 66, 78, 97, 112, 131, 146, 163, 181, 197, 214, 228, 247, 262, 281, 296, 315, 329, 346]; an.forEach((a, i) => { if (i % 2) return; const b = an[(i + 1) % an.length], R = W * 1.1, q = d => [cx + Math.cos(d * Math.PI / 180) * R, cyy + Math.sin(d * Math.PI / 180) * R], rg = x.createRadialGradient(cx, cyy, 190, cx, cyy, 760); rg.addColorStop(0, "rgba(255,255,255,0)"); rg.addColorStop(1, `rgba(255,255,255,${P.ray * (i % 4 ? 1 : .6)})`); x.fillStyle = rg; x.beginPath(); x.moveTo(cx, cyy); x.lineTo(...q(a)); x.lineTo(...q(b)); x.closePath(); x.fill(); }); x.restore();
  if (hasT) { const b = x.createLinearGradient(0, floor - 130, 0, S); b.addColorStop(0, deepOf(P, 0)); b.addColorStop(.42, deepOf(P, P.light ? .78 : .84)); b.addColorStop(1, deepOf(P, .96)); x.fillStyle = b; x.fillRect(0, floor - 130, W, S - floor + 130); }
  // اسم الماركة كبير وخفيف ورا المنتج
  if (t.brand) { let s = 300; do { font(s, 700); s -= 6; } while (x.measureText(t.brand).width > W - 70 && s > 60); x.fillStyle = P.mark; x.textAlign = "center"; x.textBaseline = "middle"; x.direction = "ltr"; x.fillText(t.brand, cx, hasT ? Math.max(200, cyy - 110) : 260); }
  if (art.mode === "photo") { // ما انقص: الصورة نفسها داخل إطار أبيض مرتب
    const mw = W - 140, mh = floor - 150, k = Math.min(mw / art.cut.width, mh / art.cut.height), w = art.cut.width * k, h = art.cut.height * k, l = cx - w / 2, tp = 118 + (mh - h) / 2, rr = (a, b, ww, hh, r) => { x.beginPath(); x.roundRect(a, b, ww, hh, r); };
    x.save(); x.shadowColor = "rgba(0,10,40,.45)"; x.shadowBlur = 50; x.shadowOffsetY = 20; x.fillStyle = "#fff"; rr(l - 12, tp - 12, w + 24, h + 24, 38); x.fill(); x.restore(); x.save(); rr(l, tp, w, h, 28); x.clip(); x.drawImage(art.cut, l, tp, w, h); x.restore();
  } else {
    // منصة لماعة، والمنتج واقف عليها وظله وانعكاسه جواه
    const py = floor - 42, top = 122, ar = art.cut.width / art.cut.height, mh = py - top - 6, k = Math.min(mh / art.cut.height, W * (ar > 1.5 ? .85 : .7) / art.cut.width), w = art.cut.width * k, h = art.cut.height * k, l = cx - w / 2, low = Math.min(py, py - Math.min(70, (mh - h) * .3)), y = low - h, pw = clamp(w * .72 + 70, 250, 430);
    const el = (yy, rx, ry, f) => { x.fillStyle = f; x.beginPath(); x.ellipse(cx, yy, rx, ry, 0, 0, 7); x.fill(); }, dg = x.createLinearGradient(cx - pw, 0, cx + pw, 0); [[0, P.disc[1]], [.3, P.disc[0]], [.62, P.disc[1]], [1, P.disc[0]]].forEach(([o, z]) => dg.addColorStop(o, z)); const ey = py + 4, ry = pw * .108;
    x.save(); x.filter = "blur(22px)"; el(ey + 26, pw * 1.04, ry * 1.1, "rgba(0,8,40,.42)"); x.restore(); el(ey + 15, pw, ry, dg); const tg = x.createRadialGradient(cx, ey, 10, cx, ey, pw); tg.addColorStop(0, "#fff"); tg.addColorStop(1, P.disc[1]); el(ey, pw, ry, tg); x.strokeStyle = "rgba(255,255,255,.9)"; x.lineWidth = 2.5; x.beginPath(); x.ellipse(cx, ey, pw, ry, 0, 0, 7); x.stroke();
    if (low < py - 40) { x.save(); x.filter = "blur(16px)"; el(ey, w * .36, 15, "rgba(0,14,50,.30)"); x.restore(); } else { x.save(); x.beginPath(); x.ellipse(cx, ey, pw, ry, 0, 0, 7); x.clip(); x.globalAlpha = .16; x.translate(0, low * 2 - 6); x.scale(1, -1); x.drawImage(art.cut, l, y, w, h); x.restore(); x.save(); x.filter = "blur(9px)"; el(low - 2, w * .43, 11, "rgba(0,14,50,.48)"); x.restore(); }
    if (art.flat) { x.save(); x.globalCompositeOperation = "multiply"; const f = cv(w, h), fx = f.getContext("2d"); fx.drawImage(art.flat, 0, 0, f.width, f.height); x.drawImage(f, l, y, w, h); x.restore(); x.drawImage(art.cut, l, y, w, h); }
    else { x.save(); x.shadowColor = P.light ? "rgba(10,42,102,.28)" : "rgba(0,8,40,.42)"; x.shadowBlur = 34; x.shadowOffsetY = 16; x.drawImage(art.cut, l, y, w, h); x.restore(); }
    // لمعات صغيرة مثل لوجو المحل
    if (!P.light) [[l + w * .06, y + h * .1, 34], [l + w * .95, y + h * .2, 46], [l + w * .9, y + h * .84, 22]].forEach(([a, b, r]) => { a = clamp(a, 70, W - 70); b = clamp(b, 130, floor - 40); const q = x.createRadialGradient(a, b, 0, a, b, r * .9); q.addColorStop(0, "rgba(255,255,255,.95)"); q.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = q; x.beginPath(); x.arc(a, b, r * .9, 0, 7); x.fill(); x.fillStyle = "#fff"; x.beginPath(); x.moveTo(a, b - r); x.quadraticCurveTo(a, b, a + r, b); x.quadraticCurveTo(a, b, a, b + r); x.quadraticCurveTo(a, b, a - r, b); x.quadraticCurveTo(a, b, a, b - r); x.fill(); });
  }
  if (lg) { const r = 50; x.save(); x.shadowColor = "rgba(0,10,40,.35)"; x.shadowBlur = 14; x.fillStyle = "#fff"; x.beginPath(); x.arc(cx, 66, r + 3, 0, 7); x.fill(); x.restore(); x.drawImage(lg, cx - r, 66 - r, r * 2, r * 2); }
  if (hasT) {
    x.textAlign = "center"; x.textBaseline = "alphabetic"; x.direction = /[\u0600-\u06ff]/.test(t.title) ? "rtl" : "ltr"; let y = floor + 26; lines.forEach(l => { font(ns); y += lh; const b = y - lh * .27, q = x.createLinearGradient(0, b - ns * .75, 0, b + ns * .2); q.addColorStop(0, P.ink[0]); q.addColorStop(1, P.ink[1]); x.save(); if (!P.light) { x.shadowColor = "rgba(0,6,30,.55)"; x.shadowBlur = 16; x.shadowOffsetY = 4; } x.fillStyle = q; x.fillText(l, cx, b); x.restore(); });
    if (t.chips.length) { x.direction = "rtl"; let fs = 34, ws; const gap = 16; for (;; fs--) { font(fs, 600); ws = t.chips.map(q => x.measureText(q).width + 52); if (ws.reduce((a, b) => a + b, gap * (ws.length - 1)) <= W - 80 || fs <= 24) break; } const tw = ws.reduce((a, b) => a + b, gap * (ws.length - 1)); let r = cx + tw / 2; const hh = 62, ty = y + 8; t.chips.forEach((q, i) => { x.fillStyle = P.chb; x.strokeStyle = P.chl; x.lineWidth = 2; x.beginPath(); x.roundRect(r - ws[i], ty, ws[i], hh, 31); x.fill(); x.stroke(); x.fillStyle = P.chip; font(fs, 600); x.fillText(q, r - ws[i] / 2, ty + hh / 2 + fs * .34); r -= ws[i] + gap; }); }
  }
  return c;
}
