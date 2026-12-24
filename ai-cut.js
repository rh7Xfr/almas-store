/* =====================================================
   الذكاء الاصطناعي اللي يقص المنتج من الصورة. يشتغل داخل جهازك (Web Worker)
   بدون أي خدمة خارجية: الصورة ما تطلع من الجهاز، وماكو اشتراك ولا مفتاح.
   المحرك: ONNX Runtime Web (رخصة MIT). الموديل: U²-Net / silueta (رخصة Apache 2.0) مضغوط 4 بت.
   أول استخدام ينزّل حوالي 23 ميگا وتنحفظ بالجهاز، وبعدها يشتغل مباشرة.
   ===================================================== */
const V = "almas-ai-1", FILES = { model: 6, run: 2 }, TOTAL = 23045403, N = 320, MEAN = [.485, .456, .406], STD = [.229, .224, .225];
let ready = null;

async function part(name, got) {
  const u = `/ai-${name}.bin`; let c = null; try { c = await caches.open(V); const h = await c.match(u); if (h) { const b = await h.arrayBuffer(); got(b.byteLength); return b; } } catch {}
  for (let i = 0; ; i++) try {
    const r = await fetch(u); if (!r.ok) throw Error("HTTP " + r.status);
    const rd = r.body.getReader(), out = []; let n = 0; for (;;) { const { done, value } = await rd.read(); if (done) break; out.push(value); n += value.length; got(value.length); }
    const len = +r.headers.get("content-length"); if (len && !r.headers.get("content-encoding") && len !== n) throw Error("ناقص");
    const b = await new Blob(out).arrayBuffer(); try { await c?.put(u, new Response(b.slice(0))); } catch {} return b;
  } catch (e) { if (i > 1) throw e; await new Promise(r => setTimeout(r, 900 * (i + 1))); }
}
const unzip = ps => new Response(new Blob(ps).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
async function setup() {
  let n = 0; const got = k => { n += k; postMessage({ p: Math.min(99, Math.round(n / TOTAL * 100)) }); };
  const names = Object.entries(FILES).flatMap(([k, c]) => Array.from({ length: c }, (_, i) => `${k}-${i + 1}`)), parts = {}; for (const k of names) parts[k] = await part(k, got);
  const pick = k => names.filter(x => x.startsWith(k)).map(x => parts[x]), [raw, wasm, ort] = await Promise.all([unzip(pick("model")), unzip(pick("run")), import("/ai-ort.mjs")]);
  // نرجع أوزان الموديل من 4 بت لمكانها
  const dv = new DataView(raw), hl = dv.getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 4, hl))), model = new Uint8Array(raw, 4 + hl, h.n), sc = 4 + hl + h.n, nib = new Uint8Array(raw, sc + h.sc, h.nib); let si = 0, qi = 0;
  for (const [off, ch, per, zp] of h.rows) for (let c = 0, o = off; c < ch; c++) { const s = dv.getUint16(sc + si, true) / 4; si += 2; const lut = new Uint8Array(16); for (let k = 0; k < 16; k++) lut[k] = Math.max(0, Math.min(255, Math.sign(k - 8) * Math.round(Math.abs(k - 8) * s) + zp))   /* تقريب متناظر، وإلا الموديل يميل */; for (let k = 0; k < per; k++, qi++) model[o++] = lut[qi & 1 ? nib[qi >> 1] >> 4 : nib[qi >> 1] & 15]; }
  ort.env.wasm.numThreads = 1; ort.env.wasm.wasmBinary = wasm; ort.env.wasm.wasmPaths = { mjs: "/ai-ort-glue.mjs", wasm: "/ai-run.wasm" }; ort.env.logLevel = "error";
  const se = await ort.InferenceSession.create(model, { executionProviders: ["wasm"] }); return { ort, se };
}

/* ---------- أدوات على مصفوفات ---------- */
// متوسط صندوقي سريع (مجاميع تراكمية)
function box(a, w, h, r) {
  const t = new Float32Array(a.length), o = new Float32Array(a.length);
  for (let y = 0; y < h; y++) { let s = 0, n = 0; const b = y * w; for (let x = 0; x < Math.min(r, w); x++) { s += a[b + x]; n++; } for (let x = 0; x < w; x++) { if (x + r < w) { s += a[b + x + r]; n++; } if (x - r - 1 >= 0) { s -= a[b + x - r - 1]; n--; } t[b + x] = s / n; } }
  for (let x = 0; x < w; x++) { let s = 0, n = 0; for (let y = 0; y < Math.min(r, h); y++) { s += t[y * w + x]; n++; } for (let y = 0; y < h; y++) { if (y + r < h) { s += t[(y + r) * w + x]; n++; } if (y - r - 1 >= 0) { s -= t[(y - r - 1) * w + x]; n--; } o[y * w + x] = s / n; } }
  return o;
}
const mul = (a, b) => { const o = new Float32Array(a.length); for (let i = 0; i < o.length; i++) o[i] = a[i] * b[i]; return o; };
const sst = (a, b, x) => { x = (x - a) / (b - a); x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); };
// تمرير الموديل على جزء من الصورة، والناتج بنفس قياس ذاك الجزء
async function infer(M, px, w, h, R) {
  const [rx, ry, rw, rh] = R, a = new Float32Array(3 * N * N); let mx = 1; const sx = rw / N, sy = rh / N;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const x0 = rx + x * sx, y0 = ry + y * sy, x1 = Math.min(rx + rw, Math.max(x0 + 1, x0 + sx)), y1 = Math.min(ry + rh, Math.max(y0 + 1, y0 + sy)); let r = 0, g = 0, b = 0, n = 0;
    for (let j = y0 | 0; j < y1; j++) for (let i = x0 | 0; i < x1; i++) { const k = (Math.min(h - 1, j) * w + Math.min(w - 1, i)) * 4; r += px[k]; g += px[k + 1]; b += px[k + 2]; n++; }
    const k = y * N + x; a[k] = r / n; a[k + N * N] = g / n; a[k + 2 * N * N] = b / n; mx = Math.max(mx, r / n, g / n, b / n);
  }
  for (let c = 0; c < 3; c++) for (let k = 0; k < N * N; k++) a[c * N * N + k] = (a[c * N * N + k] / mx - MEAN[c]) / STD[c];
  const out = await M.se.run({ [M.se.inputNames[0]]: new M.ort.Tensor("float32", a, [1, 3, N, N]) }), p = out[M.se.outputNames[0]].data; let lo = 9, hi = -9; for (let k = 0; k < N * N; k++) { lo = Math.min(lo, p[k]); hi = Math.max(hi, p[k]); }
  const m = new Float32Array(rw * rh), d = hi - lo || 1;
  for (let y = 0; y < rh; y++) { const v = Math.max(0, Math.min(N - 1.001, (y + .5) / sy - .5)), v0 = v | 0, fv = v - v0; for (let x = 0; x < rw; x++) { const u = Math.max(0, Math.min(N - 1.001, (x + .5) / sx - .5)), u0 = u | 0, fu = u - u0, k = v0 * N + u0; m[y * rw + x] = ((p[k] * (1 - fu) + p[k + 1] * fu) * (1 - fv) + (p[k + N] * (1 - fu) + p[k + N + 1] * fu) * fv - lo) / d; } }
  return { m, hi };
}
// يخلي القطع الأساسية ويشيل النقاط المتفرقة، ويرجع حدود المنتج
function clean(m, w, h, keep = .015) {
  const id = new Int32Array(w * h), area = [0], st = new Int32Array(w * h); let n = 0;
  for (let s = 0; s < w * h; s++) if (m[s] > .5 && !id[s]) { let t = 0, c = 0; st[t++] = s; id[s] = ++n; while (t) { const k = st[--t], x = k % w; c++; if (x && m[k - 1] > .5 && !id[k - 1]) { id[k - 1] = n; st[t++] = k - 1; } if (x < w - 1 && m[k + 1] > .5 && !id[k + 1]) { id[k + 1] = n; st[t++] = k + 1; } if (k >= w && m[k - w] > .5 && !id[k - w]) { id[k - w] = n; st[t++] = k - w; } if (k < w * (h - 1) && m[k + w] > .5 && !id[k + w]) { id[k + w] = n; st[t++] = k + w; } } area.push(c); }
  const top = area.reduce((a, b) => Math.max(a, b), 0); if (!top) return null; let x0 = w, y0 = h, x1 = 0, y1 = 0, sum = 0; const ok = area.map(a => a >= top * keep), solid = new Float32Array(w * h);
  for (let k = 0; k < w * h; k++) if (id[k] && ok[id[k]]) { solid[k] = 1; sum++; const x = k % w, y = k / w | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  const near = box(solid, w, h, 6); for (let k = 0; k < w * h; k++) if (!near[k]) m[k] = 0; return { box: [x0, y0, x1 - x0 + 1, y1 - y0 + 1], area: sum / (w * h) };
}
// خلفية فاتحة ومتساوية (صورة على ورقة بيضة)؟ نقيسها من حافة الصورة
function paper(px, w, h) {
  const b = Math.max(3, Math.round(Math.min(w, h) * .03)); let n = 0, lt = 0; const v = [];
  for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) if (x < b || y < b || x >= w - b || y >= h - b) { const k = (y * w + x) * 4, r = px[k], g = px[k + 1], c = px[k + 2], mx = Math.max(r, g, c), mn = Math.min(r, g, c); n++; if (mx > 178 && mx - mn < 34) { lt++; v.push(mx); } }
  if (lt < n * .93) return false; v.sort((a, c) => a - c); return v[v.length * .97 | 0] - v[v.length * .05 | 0] < 62;
}
// يحسب لون الورقة بكل مكان (سطح من الدرجة الثانية) ويقسم عليه، فتصير الخلفية بيضة صافية والمنتج وظله يبقون
function whiten(px, w, h, m) {
  const F = (x, y) => [1, x, y, x * x, y * y, x * y], out = new Uint8ClampedArray(px), cf = [];
  for (let c = 0; c < 3; c++) {
    let use = null; for (let it = 0; it < 3; it++) { const A = Array.from({ length: 6 }, () => new Float64Array(7)); for (let y = 0; y < h; y += 6) for (let x = 0; x < w; x += 6) { const k = y * w + x; if (m[k] > .04) continue; const f = F(x / w - .5, y / h - .5), t = px[k * 4 + c]; if (use) { const e = f.reduce((s, q, i) => s + q * use[i], 0); if (t < e - 9) continue; } for (let i = 0; i < 6; i++) { for (let j = 0; j < 6; j++) A[i][j] += f[i] * f[j]; A[i][6] += f[i] * t; } }
      for (let i = 0; i < 6; i++) { A[i][i] += 1e-3; for (let r = 0; r < 6; r++) if (r !== i) { const q = A[r][i] / A[i][i]; for (let j = i; j < 7; j++) A[r][j] -= q * A[i][j]; } } use = A.map((r, i) => r[6] / r[i]); } cf.push(use);
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const f = F(x / w - .5, y / h - .5), k = (y * w + x) * 4; for (let c = 0; c < 3; c++) { let e = 0; for (let i = 0; i < 6; i++) e += f[i] * cf[c][i]; out[k + c] = Math.min(255, px[k + c] / Math.max(120, e) * 259); } }
  return out;
}

async function cut({ px, w, h }) {
  ready = ready || setup(); let M; try { M = await ready; } catch (e) { ready = null; throw e; } postMessage({ p: 100 });
  const full = [0, 0, w, h]; let { m, hi } = await infer(M, px, w, h, full); const wide = m.slice(), white = paper(px, w, h);
  let c = clean(m, w, h); if (!c || hi < .35) c = null;
  if (c) { // مرور ثاني على المنتج وحده: الحواف تطلع أدق
    const [bx, by, bw, bh] = c.box, g = Math.round(Math.max(bw, bh) * .09), R = [Math.max(0, bx - g), Math.max(0, by - g)]; R.push(Math.min(w, bx + bw + g) - R[0], Math.min(h, by + bh + g) - R[1]);
    if (R[2] * R[3] < w * h * .82) { const z = await infer(M, px, w, h, R), m2 = new Float32Array(w * h); for (let y = 0; y < R[3]; y++) for (let x = 0; x < R[2]; x++) m2[(y + R[1]) * w + x + R[0]] = z.m[y * R[2] + x]; const c2 = clean(m2, w, h); let a = 0, b = 0; for (let k = 0; k < w * h; k++) { const p = m[k] > .5, q = m2[k] > .5; if (p && q) a++; if (p || q) b++; } if (c2 && a / b > .6) { // إذا المرور الثاني ضيّع قطعة چان الأول متأكد منها، نرجعها
      const r = Math.max(2, Math.round(Math.max(bw, bh) / N * 2.5)), D = new Float32Array(w * h); for (let k = 0; k < w * h; k++) D[k] = wide[k] > .6 && m[k] > .6 && m2[k] < .4 ? 1 : 0; const e = box(D, w, h, r); for (let k = 0; k < w * h; k++) D[k] = e[k] > .92 ? 1 : 0; const f = box(D, w, h, r * 2 + 2); for (let k = 0; k < w * h; k++) if (f[k] > 0) m2[k] = Math.max(m2[k], m[k]); m = m2; c = clean(m, w, h); } }
  }
  if (white) { // صورة على خلفية بيضة: ما نقصها، نبيّض الخلفية بس. هيچ المنتج الأبيض ما يضيع منه شي
    const o = whiten(px, w, h, wide), d = new Float32Array(w * h); for (let k = 0; k < w * h; k++) d[k] = Math.max(m[k] > .5 ? 1 : 0, 255 - Math.min(o[k * 4], o[k * 4 + 1], o[k * 4 + 2]) > 22 ? 1 : 0); const q = clean(d, w, h, .01); if (q && q.area > .015) {
      // جسم المنتج: كل نقطة محصورة بين أطرافه يمين ويسار وفوگ وجوه، حتى المنتج الأبيض يبقى أبيض مو شفاف
      const L = new Uint8Array(w * h); for (let y = 0; y < h; y++) { let a = -1, b = -1; for (let x = 0; x < w; x++) if (d[y * w + x] > .5) { if (a < 0) a = x; b = x; } if (a >= 0) for (let x = a; x <= b; x++) L[y * w + x] = 1; }
      const B = new Float32Array(w * h); for (let x = 0; x < w; x++) { let a = -1, b = -1; for (let y = 0; y < h; y++) if (d[y * w + x] > .5) { if (a < 0) a = y; b = y; } if (a >= 0) for (let y = a; y <= b; y++) B[y * w + x] = L[y * w + x]; }
      const R = Math.max(3, Math.round(Math.max(q.box[2], q.box[3]) * .022)), sb = box(box(B, w, h, R), w, h, R), near = box(d, w, h, 1); for (let k = 0; k < w * h; k++) o[k * 4 + 3] = Math.max(sst(.5, .97, sb[k]), sst(.2, .9, m[k]), near[k] > .99 ? 1 : 0) * 255; return { mode: "white", px: o, box: q.box };
    }
  }
  let soft = 0, solid = 0; if (c) for (let k = 0; k < w * h; k++) { if (m[k] > .5) solid++; if (m[k] > .2 && m[k] < .8) soft++; }
  const edge = c && [c.box[0] < 3, c.box[1] < 3, c.box[0] + c.box[2] > w - 3, c.box[1] + c.box[3] > h - 3].filter(Boolean).length;
  if (!c || c.area < .025 || c.area > .9 || soft > solid * .45 || edge > 2) return { mode: "photo", px, box: full };
  // تنعيم الحافة حسب الصورة الأصلية (guided filter)
  const I = new Float32Array(w * h); for (let k = 0; k < w * h; k++) I[k] = (px[k * 4] * .3 + px[k * 4 + 1] * .59 + px[k * 4 + 2] * .11) / 255;
  const r = Math.max(3, Math.round(Math.max(c.box[2], c.box[3]) / N * 2.2)), mI = box(I, w, h, r), mp = box(m, w, h, r), cIp = box(mul(I, m), w, h, r), cII = box(mul(I, I), w, h, r), A = new Float32Array(w * h), B = new Float32Array(w * h);
  for (let k = 0; k < w * h; k++) { A[k] = (cIp[k] - mI[k] * mp[k]) / (cII[k] - mI[k] * mI[k] + 6e-4); B[k] = mp[k] - A[k] * mI[k]; } const mA = box(A, w, h, r), mB = box(B, w, h, r), al = new Float32Array(w * h);
  for (let k = 0; k < w * h; k++) { const g = Math.max(0, Math.min(1, mA[k] * I[k] + mB[k])), q = m[k] > .93 ? 1 : m[k] < .05 ? 0 : g * .65 + m[k] * .35; al[k] = sst(.3, .82, q); }
  const last = clean(al, w, h); if (!last) return { mode: "photo", px, box: full };
  // لون الحافة ينأخذ من داخل المنتج، حتى ما يبقى خيط من الخلفية القديمة
  const s = new Float32Array(w * h), out = new Uint8ClampedArray(px); for (let k = 0; k < w * h; k++) s[k] = al[k] > .97 ? 1 : 0; const er = box(s, w, h, 2); for (let k = 0; k < w * h; k++) s[k] = er[k] > .99 ? 1 : 0; const ns = box(s, w, h, 5);
  for (let c2 = 0; c2 < 3; c2++) { const t = new Float32Array(w * h); for (let k = 0; k < w * h; k++) t[k] = px[k * 4 + c2] * s[k]; const nt = box(t, w, h, 5); for (let k = 0; k < w * h; k++) if (!s[k] && al[k] > 0 && ns[k] > .02) { const f = al[k] > .97 ? .35 : .85; out[k * 4 + c2] = px[k * 4 + c2] * (1 - f) + nt[k] / ns[k] * f; } }
  for (let k = 0; k < w * h; k++) out[k * 4 + 3] = al[k] * 255;
  return { mode: "cut", px: out, box: last.box };
}
let q = Promise.resolve();
onmessage = e => { const d = e.data; q = q.then(async () => { try { if (d.warm) { ready = ready || setup(); await ready; postMessage({ id: d.id, ok: 1 }); return; } const r = await cut(d); postMessage({ id: d.id, ok: 1, ...r }, [r.px.buffer]); } catch (x) { if (d.warm) ready = null; postMessage({ id: d.id, err: String(x?.message || x) }); } }); };
