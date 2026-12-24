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
/* القص ما يغلط: أي نتيجة تمر بفحص قبل ما تنرسم، وإذا مو أكيدة ما نقص، ونحط الصورة كاملة داخل إطار مرتب.
   boxes: مربعات المنتج [x0,y0,x1,y1] من 0 إلى 1. من إصبع المالك، أو من قراءة الصورة (وقتها maybe، و pack إذا هي علب) */
export async function makeArt(im, boxes = null) {
  const { d, c } = pix(im), has = boxes?.length; if (has && (!boxes.maybe || boxes.pack)) { const r = await packs(im, boxes); if (r) return r; if (boxes.pack) return framed(im, boxes); }
  let r; try { r = await call({ px: d.data, w: c.width, h: c.height }, [d.data.buffer]); } catch (e) { console.warn("ai", e); return { ...framed(im, has ? boxes : null), fail: String(e.message || e) }; }
  if (has && !boxes.maybe) return await inside(im, boxes) || framed(im, boxes);
  if (r.mode === "photo") return framed(im, has ? boxes : null);
  const why = r.mode === "cut" ? flaw(r.px, c.width, c.height, has ? boxes : null) : ""; if (why) { console.info("cut refused:", why); return has && await inside(im, boxes) || framed(im, has ? boxes : null); }
  enhance(r.px, r.mode); const t = cv(c.width, c.height); t.getContext("2d").putImageData(new ImageData(r.px, c.width, c.height), 0, 0); const [x, y, w, h] = r.box, g = r.mode === "white" ? Math.round(Math.max(w, h) * .03) : 0, X = Math.max(0, x - g), Y = Math.max(0, y - g), o = cv(Math.min(c.width - X, w + 2 * g), Math.min(c.height - Y, h + 2 * g)); o.getContext("2d").drawImage(t, -X, -Y);
  const art = { mode: r.mode, cut: o, hue: hueOf(r.px) };
  if (r.mode === "white") { const p = new Uint8ClampedArray(r.px); for (let k = 3; k < p.length; k += 4) p[k] = 255; t.getContext("2d").putImageData(new ImageData(p, c.width, c.height), 0, 0); const m = cv(o.width, o.height); m.getContext("2d").drawImage(t, -X, -Y); art.flat = m; }
  return art;
}
// الصورة بدون قص: كاملة، أو الجزء اللي بيه المنتج بس
function framed(im, B) {
  const W = im.naturalWidth || im.width, H = im.naturalHeight || im.height; let [a, b, e, f] = [0, 0, 1, 1];
  if (B?.length) { const m = B.maybe ? .025 : 0; a = clamp(Math.min(...B.map(q => q[0])) - m, 0, 1); b = clamp(Math.min(...B.map(q => q[1])) - m, 0, 1); e = clamp(Math.max(...B.map(q => q[2])) + m, 0, 1); f = clamp(Math.max(...B.map(q => q[3])) + m, 0, 1); }
  const w = (e - a) * W, h = (f - b) * H, k = Math.min(2.5, 1100 / Math.max(w, h)), c = cv(w * k, h * k), x = c.getContext("2d"); x.imageSmoothingQuality = "high"; x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, a * W, b * H, w, h, 0, 0, c.width, c.height); return { mode: "photo", cut: c, hue: null };
}
// قناع صغير (أطول ضلع 240) حتى الفحص يكون سريع
const small = (px, w, h, on) => { const k = Math.min(1, 240 / Math.max(w, h)), W = Math.max(2, Math.round(w * k)), H = Math.max(2, Math.round(h * k)), m = new Uint8Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) m[y * W + x] = on(px, (Math.min(h - 1, (y + .5) / k | 0) * w + Math.min(w - 1, (x + .5) / k | 0)) * 4) ? 1 : 0; return { m, W, H }; };
const grow = ({ m, W, H }, r, v) => { let a = m; for (const [dx, dy] of [[1, 0], [0, 1]]) { const o = new Uint8Array(a.length); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let hit = 1 - v; for (let i = -r; i <= r; i++) { const X = x + dx * i, Y = y + dy * i, q = X < 0 || Y < 0 || X >= W || Y >= H ? 0 : a[Y * W + X]; if (q === v) { hit = v; break; } } o[y * W + x] = hit; } a = o; } return { m: a, W, H }; };
const parts = ({ m, W, H }) => { const L = new Int32Array(W * H), out = []; for (let i = 0; i < m.length; i++) if (m[i] && !L[i]) { const id = out.length + 1, st = [i], pts = []; L[i] = id; while (st.length) { const j = st.pop(), x = j % W, y = j / W | 0; pts.push(j); if (x && m[j - 1] && !L[j - 1]) { L[j - 1] = id; st.push(j - 1); } if (x < W - 1 && m[j + 1] && !L[j + 1]) { L[j + 1] = id; st.push(j + 1); } if (y && m[j - W] && !L[j - W]) { L[j - W] = id; st.push(j - W); } if (y < H - 1 && m[j + W] && !L[j + W]) { L[j + W] = id; st.push(j + W); } } out.push(pts); } return out.sort((a, b) => b.length - a.length); };
const hullOf = P => { P = P.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]); const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), half = l => { const h = []; for (const p of l) { while (h.length > 1 && cr(h[h.length - 2], h[h.length - 1], p) <= 0) h.pop(); h.push(p); } h.pop(); return h; }; return [...half(P), ...half(P.reverse())]; };
const areaOf = P => Math.abs(P.reduce((s, p, i) => { const q = P[(i + 1) % P.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
// شنو الغلط بالقص؟ فارغ يعني نظيف
function flaw(px, w, h, B) {
  const M = small(px, w, h, (p, i) => p[i + 3] > 128), n = M.m.reduce((a, b) => a + b, 0), all = M.m.length; if (n < all * .012) return "صغير"; let mid = 0, edge = 0; for (let i = 3; i < px.length; i += 28) { if (px[i] > 50 && px[i] < 205) mid++; if (px[i] >= 205) edge++; } if (mid > edge * .16) return "حافات مو واضحة";
  const ps = parts(M), big = ps.filter(p => p.length > ps[0].length * .04); if (ps.filter(p => p.length > 3).length > 14 || big.length > 5) return "قطع هواي"; if (!B && big.length > 1) return "أكثر من شي بالصورة";
  const cl = grow(grow(M, 5, 1), 5, 0); let gap = 0; for (let i = 0; i < all; i++) if (cl.m[i] && !M.m[i]) gap++; if (gap > n * .13) return "حافات مأكولة";
  // كتابة هواي حوالي المنتج يعني إعلان، وما نعرف وين المنتج بيه
  if (!B) { const o = grow(M, 3, 1).m, Lm = (x, y) => { const i = (Math.min(h - 1, (y + .5) * h / M.H | 0) * w + Math.min(w - 1, (x + .5) * w / M.W | 0)) * 4; return px[i] * .3 + px[i + 1] * .59 + px[i + 2] * .11; }; let t = 0, e = 0; for (let y = 0; y < M.H - 1; y++) for (let x = 0; x < M.W - 1; x++) if (!o[y * M.W + x]) { t++; const v = Lm(x, y); if (Math.abs(v - Lm(x + 1, y)) + Math.abs(v - Lm(x, y + 1)) > 46) e++; } if (globalThis.ALMAS_TEST) console.info("busy refused?", (e / Math.max(1, t)).toFixed(3)); if (e > t * .045) return "إعلان بيه كتابة"; }
  if (B) { let off = 0, cov = 0; for (let i = 0; i < all; i++) if (M.m[i]) { const x = (i % M.W + .5) / M.W, y = ((i / M.W | 0) + .5) / M.H; if (B.some(q => x > q[0] - .03 && x < q[2] + .03 && y > q[1] - .03 && y < q[3] + .03)) cov++; else off++; } if (off > n * .08) return "وياه أشياء برّا المنتج"; const box = B.reduce((s, q) => s + (q[2] - q[0]) * (q[3] - q[1]), 0) * all; if (cov < box * .3) return "ضايع جزء"; }
  return "";
}
// العلبة: مضلع كامل بدون أي جزء ناقص. نعرف الخلفية من حوالي العلبة، والباقي هو العلبة. يرجع null إذا مو أكيد
async function packs(im, B) {
  const W = im.naturalWidth || im.width, H = im.naturalHeight || im.height, got = [];
  for (const q of B) { let best = null; for (const [m, ai] of B.maybe ? [[.05], [.09], [.02], [.06, 1]] : [[0], [.05]]) { if (best && (ai || best.fit > .965)) break; const bw = q[2] - q[0], bh = q[3] - q[1], r = await pack(im, W, H, [clamp(q[0] - bw * m, 0, 1), clamp(q[1] - bh * m, 0, 1), clamp(q[2] + bw * m, 0, 1), clamp(q[3] + bh * m, 0, 1)], bw * W * bh * H, !!B.maybe, ai); if (r && (!best || r.fit > best.fit)) best = r; } if (!best) return null; got.push(...best.polys); }
  const X0 = Math.min(...got.flat().map(p => p[0])), Y0 = Math.min(...got.flat().map(p => p[1])), X1 = Math.max(...got.flat().map(p => p[0])), Y1 = Math.max(...got.flat().map(p => p[1])), k = Math.min(2.5, 1100 / Math.max(X1 - X0, Y1 - Y0)), c = cv((X1 - X0) * k, (Y1 - Y0) * k), x = c.getContext("2d", { willReadFrequently: true }); x.imageSmoothingQuality = "high";
  x.beginPath(); for (const P of got) { P.forEach((p, i) => x[i ? "lineTo" : "moveTo"]((p[0] - X0) * k, (p[1] - Y0) * k)); x.closePath(); } x.clip(); x.drawImage(im, X0 * 1, Y0 * 1, X1 - X0, Y1 - Y0, 0, 0, c.width, c.height); const d = x.getImageData(0, 0, c.width, c.height); enhance(d.data, "cut"); const o = cv(c.width, c.height); o.getContext("2d").putImageData(d, 0, 0); return { mode: "cut", cut: o, hue: hueOf(d.data) };
}
// التعليگة: الجزء اللي طالع فوگ خط حافة العلبة العليا. نلگى الخط من أكثر نقاط الحافة اللي على استقامة وحدة
function hangTab(P, w, h) {
  const top = new Int32Array(w).fill(h); let a = w, b = 0; for (const j of P) { const x = j % w, y = j / w | 0; if (y < top[x]) top[x] = y; if (x < a) a = x; if (x > b) b = x; } const n = b - a + 1; if (n < 40) return []; let best = null;
  for (let i = a + 2; i < b - 10; i += 3) for (let k = i + 10; k < b - 1; k += 5) { const m = (top[k] - top[i]) / (k - i); if (Math.abs(m) > .45) continue; let c = 0, up = 0; for (let x = a; x <= b; x += 2) { const d = top[x] - (top[i] + m * (x - i)); if (Math.abs(d) < 1.3) c++; else if (d < -5) up++; } if (up && (!best || c > best.c)) best = { c, m, i, y: top[i] }; }
  if (!best || best.c * 2 < n * .22) return []; const L = x => best.y + best.m * (x - best.i), cols = []; for (let x = a; x <= b; x++) if (top[x] < L(x) - 4) cols.push(x); if (cols.length < n * .1 || cols.length > n * .75 || cols[cols.length - 1] - cols[0] > cols.length * 1.15) return [];
  const C = new Set(cols); return P.filter(j => C.has(j % w) && (j / w | 0) < L(j % w) - .5);
}
async function pack(im, W, H, E, want, one, ai) {
  const ew = (E[2] - E[0]) * W, eh = (E[3] - E[1]) * H, k = 300 / Math.max(ew, eh), c = cv(ew * k, eh * k), w = c.width, h = c.height, x = c.getContext("2d", { willReadFrequently: true }); x.imageSmoothingQuality = "high"; x.drawImage(im, E[0] * W, E[1] * H, ew, eh, 0, 0, w, h); const d = x.getImageData(0, 0, w, h).data;
  const M = { m: new Uint8Array(w * h), W: w, H: h }; if (ai) { // الخلفية مو واضحة: نعتمد على قص الذكاء، ونسد كل جزء أكله
    let r; try { r = await call({ px: new Uint8ClampedArray(d), w, h }); } catch { return null; } if (r.mode === "photo") return null; for (let i = 0; i < w * h; i++) M.m[i] = r.px[i * 4 + 3] > 128 ? 1 : 0;
  } else { // ألوان الخلفية: أكثر الألوان على حافات المربع
  const t = Math.max(2, Math.round(Math.min(w, h) * .025)), bins = new Map(); let n = 0; for (let y = 0; y < h; y++) for (let u = 0; u < w; u++) if (u < t || y < t || u >= w - t || y >= h - t) { const i = (y * w + u) * 4, b = (d[i] >> 5) << 6 | (d[i + 1] >> 5) << 3 | d[i + 2] >> 5, v = bins.get(b) || [0, 0, 0, 0]; v[0]++; v[1] += d[i]; v[2] += d[i + 1]; v[3] += d[i + 2]; bins.set(b, v); n++; }
  const top = [...bins.values()].sort((a, b) => b[0] - a[0]), bg = []; let sum = 0; for (const v of top) { if (sum > n * .82 || bg.length > 7 || v[0] < n * .02) break; bg.push([v[1] / v[0], v[2] / v[0], v[3] / v[0]]); sum += v[0]; } if (!bg.length || sum < n * .5) return null;
  for (let i = 0; i < w * h; i++) { const r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2]; M.m[i] = bg.some(v => Math.hypot(r - v[0], g - v[1], b - v[2]) < 40) ? 0 : 1; } }
  const op = grow(grow(M, 2, 0), 2, 1), ps = parts(op); if (!ps.length) return null; const polys = [], put = h0 => { const cx = h0.reduce((s, p) => s + p[0], 0) / h0.length, cy = h0.reduce((s, p) => s + p[1], 0) / h0.length; polys.push(h0.map(([a, b]) => { const l = Math.hypot(a - cx, b - cy) || 1, g = 1.1 / l; return [E[0] * W + (a - (a - cx) * g) / k, E[1] * H + (b - (b - cy) * g) / k]; })); }; let fit = 1, sumA = 0;
  for (let P of (one ? ps.slice(0, 1) : ps.filter(p => p.length > ps[0].length * .3).slice(0, 4))) {
    // جسم العلبة وحده، والتعليگة اللي فوگه وحدها، حتى ما تدخل خلفية بيناتهم
    const tab = hangTab(P, w, h); if (tab.length) { const T = new Set(tab); P = P.filter(j => !T.has(j)); }
    const one1 = { m: new Uint8Array(w * h), W: w, H: h }; P.forEach(j => one1.m[j] = 1); const xs = P.map(j => j % w), sp = l => l.reduce((a, v) => v > a ? v : a, 0) - l.reduce((a, v) => v < a ? v : a, 1e9), rad = Math.round(Math.min(sp(xs), sp(P.map(j => j / w | 0))) * .27), fillRow = l => { const row = new Map(); for (const j of l) { const y = j / w | 0, u = j % w, r = row.get(y); if (!r) row.set(y, [u, u + 1]); else { if (u < r[0]) r[0] = u; if (u + 1 > r[1]) r[1] = u + 1; } } return row; };
    fillRow(P).forEach(([a, b], y) => { for (let u = a; u < b; u++) one1.m[y * w + u] = 1; }); const core = parts(grow(grow(one1, rad, 0), rad, 1))[0]; if (!core) return null; const shape = l => { const row = fillRow(l), pts = []; let n = 0; row.forEach(([a, b], y) => { n += b - a; pts.push([a, y], [b, y], [a, y + 1], [b, y + 1]); }); const h0 = hullOf(pts); return { h0, A: areaOf(h0), n }; };
    const inC = new Uint8Array(w * h); core.forEach(j => inC[j] = 1); const near = grow({ m: inC, W: w, H: h }, 2, 1).m, body = shape(P.filter(j => near[j])); if (body.A < w * h * .08) continue; const sol = body.n / body.A; if (sol < (ai ? .8 : .94)) return null; fit = Math.min(fit, sol); sumA += body.A; put(body.h0);
    const rest = { m: new Uint8Array(w * h), W: w, H: h }; tab.forEach(j => rest.m[j] = 1); if (!tab.length) P.forEach(j => { if (!near[j]) rest.m[j] = 1; }); for (const l of parts(rest).slice(0, 2)) if (l.length > body.A * .015 && !l.some(j => j < w * 2 || j % w < 2 || j % w > w - 3 || j >= w * (h - 2))) { const t = shape(l); if (t.n / t.A > .84) { const y1 = Math.max(...t.h0.map(p => p[1])), y0 = Math.min(...t.h0.map(p => p[1])), by = Math.min(...body.h0.map(p => p[1])); put(y0 < by ? t.h0.map(p => p[1] > y1 - 2 ? [p[0], p[1] + 8] : p) : t.h0); } }
  }
  if (!polys.length) return null; const A = sumA / k / k; if (one && (A < want * .62 || A > want * 1.22)) return null; return { polys, fit };
}
// شي مو علبة داخل مربع: نقص المربع وحده بالذكاء، وبعدها نفحصه
async function inside(im, B) {
  const f = framed(im, Object.assign(B.map(q => { const a = (q[2] - q[0]) * .05, b = (q[3] - q[1]) * .05; return [q[0] - a, q[1] - b, q[2] + a, q[3] + b]; }), { maybe: false })).cut, x = f.getContext("2d"), d = x.getImageData(0, 0, f.width, f.height); let r; try { r = await call({ px: d.data, w: f.width, h: f.height }, [d.data.buffer]); } catch { return null; } if (r.mode !== "cut") return null;
  const why = flaw(r.px, f.width, f.height, null); if (why) { console.info("inner cut refused:", why); return null; } enhance(r.px, "cut"); x.clearRect(0, 0, f.width, f.height); x.putImageData(new ImageData(r.px, f.width, f.height), 0, 0); const [a, b, w, h] = r.box, o = cv(w, h); o.getContext("2d").drawImage(f, -a, -b); return { mode: "cut", cut: o, hue: hueOf(r.px) };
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
  }
  if (lg) { const r = 50; x.save(); x.shadowColor = "rgba(0,10,40,.35)"; x.shadowBlur = 14; x.fillStyle = "#fff"; x.beginPath(); x.arc(cx, 66, r + 3, 0, 7); x.fill(); x.restore(); x.drawImage(lg, cx - r, 66 - r, r * 2, r * 2); }
  if (hasT) {
    x.textAlign = "center"; x.textBaseline = "alphabetic"; x.direction = /[\u0600-\u06ff]/.test(t.title) ? "rtl" : "ltr"; let y = floor + 26; lines.forEach(l => { font(ns); y += lh; const b = y - lh * .27, q = x.createLinearGradient(0, b - ns * .75, 0, b + ns * .2); q.addColorStop(0, P.ink[0]); q.addColorStop(1, P.ink[1]); x.save(); if (!P.light) { x.shadowColor = "rgba(0,6,30,.55)"; x.shadowBlur = 16; x.shadowOffsetY = 4; } x.fillStyle = q; x.fillText(l, cx, b); x.restore(); });
    if (t.chips.length) { x.direction = "rtl"; let fs = 34, ws; const gap = 16; for (;; fs--) { font(fs, 600); ws = t.chips.map(q => x.measureText(q).width + 52); if (ws.reduce((a, b) => a + b, gap * (ws.length - 1)) <= W - 80 || fs <= 24) break; } const tw = ws.reduce((a, b) => a + b, gap * (ws.length - 1)); let r = cx + tw / 2; const hh = 62, ty = y + 8; t.chips.forEach((q, i) => { x.fillStyle = P.chb; x.strokeStyle = P.chl; x.lineWidth = 2; x.beginPath(); x.roundRect(r - ws[i], ty, ws[i], hh, 31); x.fill(); x.stroke(); x.fillStyle = P.chip; font(fs, 600); x.fillText(q, r - ws[i] / 2, ty + hh / 2 + fs * .34); r -= ws[i] + gap; }); }
  }
  return c;
}
