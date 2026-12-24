/* =====================================================
   «جيب المنتج من الشركة» بنموذج المنتجات:
   1. ترفع صورة (حتى لو إعلان قديم)، والذكاء يقرا الشركة والموديل، ويقص المنتج من نص الإعلان.
   2. يدور الموديل بموقع الشركة نفسها، ويعرضلك النتائج بصورها.
   3. تختار، ويعبي الاسم والوصف والماركة والقسم، ويصمم الصورة الرسمية من جديد. ما يحفظ شي لحد ما تضغط حفظ.
   المواصفات تنأخذ من نص صفحة الشركة وبس. اللي ما مكتوب بيها ما ينكتب.
   السيرفر: _worker.js (/api/see و /api/get)
   ===================================================== */
import { $, A, auth, ic, esc, toast, imagesOf, drawGal, PA, bus } from "/admin.js";

/* ---------- مواقع الشركات ----------
   shop: متجر Shopify (الأقسام بـ col)   map: خرائط الموقع، فيها رابط كل منتج   ok: أي روابط ناخذ من الخريطة
   uk: متجر بريطانيا، نشوفه أول لأن فيشته ثلاثية مثل العراق */
export const BRANDS = {
  anker: { n: "Anker", re: /anker|أنكر|انكر|soundcore|ساوندكور/i, shop: "https://oneanker-us.myshopify.com", page: "https://www.anker.com/products/", map: ["https://www.anker.com/server-sitemap-index-products.xml"], ok: /^https:\/\/www\.anker\.com\/products\//, col: {}, uk: { shop: "https://oneanker-uk.myshopify.com", page: "https://www.anker.com/uk/products/", col: { charger: "chargers", "power bank": "power-banks", cable: "cables", "car charger": "car-chargers", headphones: "headphones", speaker: "speakers", hub: "hubs" } } },
  baseus: { n: "Baseus", re: /baseus|بيسوس|بيسس/i, shop: "https://www.baseus.com", page: "https://www.baseus.com/products/", col: { charger: "chargers", "power bank": "power-banks", cable: "cables" } },
  ugreen: { n: "UGREEN", re: /ugreen|يوگرين|يوجرين|يوغرين/i, shop: "https://www.ugreen.com", page: "https://www.ugreen.com/products/", col: {} },
  hoco: { n: "Hoco", re: /\bhoco|هوكو/i, map: ["https://hocotech.com/product-sitemap.xml", "https://hocotech.com/product-sitemap2.xml", "https://hocotech.com/product-sitemap3.xml", "https://hocotech.com/product-sitemap4.xml"], ok: /^https:\/\/hocotech\.com\/product\// },
  borofone: { n: "Borofone", re: /borofone|بوروفون|بروفون/i, map: ["https://borofone.com/product-sitemap.xml", "https://borofone.com/product-sitemap2.xml"], ok: /^https:\/\/borofone\.com\/product\// },
  joyroom: { n: "Joyroom", re: /joyroom|جوي\s?روم/i, shop: "https://www.joyroom.com", page: "https://www.joyroom.com/products/", col: {} },
  wiwu: { n: "WiWU", re: /\bwiwu|ويوو|وي\s?وو/i, shop: "https://www.wiwu.com", page: "https://www.wiwu.com/products/", col: {} },
  aukey: { n: "Aukey", re: /aukey/i, shop: "https://www.aukey.com", page: "https://www.aukey.com/products/", col: {} },
  choetech: { n: "Choetech", re: /choetech|جوتك|چوتك/i, shop: "https://www.choetech.com", page: "https://www.choetech.com/products/", col: {} },
  spigen: { n: "Spigen", re: /spigen|سبيجن|سبايجن|سبيگن/i, shop: "https://www.spigen.com", page: "https://www.spigen.com/products/", col: {} }
};
const TYPES = [["wireless charger", /wireless.{0,24}charg|magsafe.{0,12}charg|charging (pad|stand)|شاحن لاسلكي/i, "شاحن لاسلكي", "chargers"], ["car charger", /car.{0,14}charger|charger.{0,10}car\b|شاحن سيارة/i, "شاحن سيارة", "chargers"], ["power bank", /power\s?(bank|core)|portable charger|battery pack|باور\s?بانك|شاحن متنقل/i, "باور بانك", "other"], ["earbuds", /earbuds|earphone|\btws\b|ear-?hook|open-ear|إيربودز|ايربود|سماعة أذن/i, "سماعة لاسلكية", "audio"], ["headphones", /headphone|headset|سماعة راس/i, "سماعة راس", "audio"], ["speaker", /speaker|سبيكر/i, "سبيكر", "audio"], ["hub", /\bhub\b|docking/i, "محوّل USB", "other"], ["cable", /\bcable\b|كيبل|كابل|واير/i, "كيبل", "chargers"], ["charger", /charger|adapter|شاحن|راس شحن/i, "شاحن", "chargers"], ["screen protector", /screen protector|tempered|لاصق|لزكة/i, "لاصق شاشة", "screen"], ["case", /\bcase\b|cover|كفر/i, "كفر", "cases"], ["holder", /holder|mount|stand|ستاند|حامل/i, "ستاند", "other"], ["watch", /watch|ساعة/i, "ساعة ذكية", "other"], ["phone", /smartphone|\bphone\b/i, "هاتف", "phones"]];
export const typeOf = t => TYPES.find(x => x[1].test(t)) || null;

/* ---------- الاتصال ---------- */
const token = () => auth.currentUser.getIdToken(), ERR = { limit: "خلص حد اليوم المجاني لقراءة الصور. يرجع بكرة، وهسه اكتب الشركة والموديل.", site: "موقع الشركة ما جاوب هسه.", auth: "حسابك ما عنده صلاحية لهاي الميزة." };
async function api(path, opt = {}) { const r = await fetch(path, { ...opt, headers: { ...(opt.headers || {}), authorization: "Bearer " + await token() } }); if (r.ok) return r; let e = {}; try { e = await r.json(); } catch {} throw Object.assign(Error(e.err || "HTTP " + r.status), { code: e.err }); }
const get = (u, w) => api("/api/get?u=" + encodeURIComponent(w && /cdn\.shopify\.com/.test(u) ? u + (u.includes("?") ? "&" : "?") + "width=" + w : u));
const text = h => { const d = new DOMParser().parseFromString(String(h || ""), "text/html"); d.querySelectorAll("style,script,noscript,svg,template").forEach(x => x.remove()); d.querySelectorAll("li,p,h1,h2,h3,h4,tr,br,div").forEach(x => x.append("\n")); return d.body.textContent.replace(/[ \t\u00a0]+/g, " ").replace(/\s*\n\s*/g, "\n").trim(); };

/* ---------- فهرس منتجات الشركة: ينحفظ بالجهاز أسبوع ---------- */
const mem = {}; async function cached(k, make) {
  if (mem[k]) return mem[k]; const u = "/brand-index/" + encodeURIComponent(k); let c = null; try { c = await caches.open("almas-brand-1"); const h = await c.match(u); if (h) { const d = await h.json(); if (Date.now() - d.at < 7 * 864e5 && d.l.length) return mem[k] = d.l; } } catch {}
  const l = await make(); if (l.length) try { await c?.put(u, new Response(JSON.stringify({ at: Date.now(), l }))); } catch {} return mem[k] = l;
}
const FOREIGN = /[\u0e00-\u0e7f\uac00-\ud7af\u3040-\u30ff\u4e00-\u9fff\u0400-\u04ff\u1ea0-\u1ef9ăđơư]/i, slimP = (b, p) => ({ t: String(p.title || "").trim(), u: b.page + p.handle, h: p.handle, im: (p.images || []).map(i => i.src).filter(Boolean).slice(0, 8), x: text(p.body_html).slice(0, 2500) });
const shopPage = (b, path) => cached(b.shop + path, async () => ((await (await get(b.shop + path)).json()).products || []).filter(p => p.title && p.images?.length && !FOREIGN.test(p.title)).map(p => slimP(b, p)));
const unx = s => s.replace(/&amp;/g, "&").replace(/&#0?39;|&apos;/g, "'").replace(/&quot;/g, '"').trim(), tag = (s, t) => [...s.matchAll(new RegExp(`<${t}>\\s*(?:<!\\[CDATA\\[)?([^<\\]]+)`, "g"))].map(m => unx(m[1]));
const mapPage = (b, u) => cached(u, async () => { const s = await (await get(u)).text(), ok = b.ok || { test: x => x.startsWith(b.shop + "/products/") }, out = []; for (const m of s.matchAll(/<url>([\s\S]*?)<\/url>/g)) { const loc = tag(m[1], "loc")[0]; if (!loc || !ok.test(loc)) continue; const h = loc.replace(/\/+$/, "").split("/").pop(), t = tag(m[1], "image:title")[0] || decodeURIComponent(h).replace(/-/g, " "); if (!FOREIGN.test(t)) out.push({ t, u: loc, h, im: tag(m[1], "image:loc").slice(0, 8), x: "", page: 1 }); } return out; });
// خرائط المنتجات بمتاجر Shopify: أصغر بهواي من ملفات المنتجات الكاملة
const shopMaps = b => cached(b.shop + "/sitemap.xml", async () => tag(await (await get(b.shop + "/sitemap.xml")).text(), "loc").filter(x => x.startsWith(b.shop + "/sitemap_products")).slice(0, 4).map(x => ({ u: x }))).then(l => l.map(x => x.u));
// تفاصيل منتج وحد: ملفه بالمتجر، أو صفحته
const det = {}; const detail = (b, p) => det[p.u] = det[p.u] || (async () => { if (b?.shop) try { const d = (await (await get(`${b.shop}/products/${p.h}.json`)).json()).product; if (d?.title && d.images?.length) return { ...slimP(b, d), u: p.u }; } catch (e) { if (e.code === "auth") throw e; } const r = await readPage(p.u); return { ...r, h: p.h, im: r.im.length ? r.im : p.im }; })().catch(e => { delete det[p.u]; throw e; });

/* ---------- البحث: رقم الموديل أهم شي، بعده القوة والسعة، بعدهن الكلمات ---------- */
const norm = s => A.latin(String(s || "")).toLowerCase().replace(/واط|وات|watts?/g, "w").replace(/ملي\s?أ?ا?مبير/g, "mah").replace(/(\d)\s+(w|mah|m|gb)\b/g, "$1$2").replace(/[^a-z0-9.\u0600-\u06ff]+/g, " ").trim();
const JUNK = /\b(bundle|2-pack|3-pack|f0|members?|gift|service|warranty|refurb|renewed|replacement|sticker|pack|protection plan|limited edition|valorant|eufy|nebula)\b/i;
export function rank(l, q, b) {
  const ty = typeOf(q), words = [...new Set(norm(q).split(" "))].filter(w => w && !b?.re.test(w) && w.length > 1 && !/^(charger|adapter|cable|the|for|and|with|شاحن|كيبل|usb|type|fast|new)$/.test(w));
  return l.map(p => { const t = " " + norm(p.t + " " + p.h.replace(/-/g, " ")) + " ", x = " " + norm(p.x) + " "; let s = 0, hit = 0; for (const w of words) { const code = /\d/.test(w) && /[a-z]/.test(w), rate = /^\d+(\.\d+)?(w|mah)$/.test(w), v = rate ? 6 : code ? 9 : /^\d+$/.test(w) ? 3 : 2; if (t.includes(` ${w} `)) { s += v; hit++; } else if (code && !rate && t.includes(w)) { s += v * .7; hit++; } else if (rate && x.includes(` ${w} `)) { s += 1.5; } else if (rate) s -= 3; else if (/^\d{4,}$/.test(w) && t.includes(w)) { s += 6; hit++; } } if (!/\s/.test(p.t.trim())) s -= .5; if (/\.com\/uk\//.test(p.u)) s += 1;
    if (ty) { const o = typeOf(p.t); s += o && o[0] === ty[0] ? 3 : o ? -4 : 0; } if (JUNK.test(p.t) && !JUNK.test(q)) s -= 3; return { p, s, hit }; }).filter(r => r.s > (words.length ? 1.5 : 0) && (r.hit || !words.length)).sort((a, c) => c.s - a.s || a.p.t.length - c.p.t.length).map(r => r.p).filter((p, i, l) => l.findIndex(x => norm(x.t) === norm(p.t)) === i).slice(0, 6);
}
// نفس الموديل بالضبط: كل رقم أو رمز كتبته موجود باسم المنتج
const sure = (l, q, b) => { const k = norm(q).split(" ").filter(w => /\d/.test(w) && !b.re.test(w)), r = rank(l, q, b)[0]; return !!(r && k.length && k.every(w => ` ${norm(r.t + " " + r.h.replace(/-/g, " "))} `.includes(` ${w} `))); };
export async function search(q) {
  const b = Object.values(BRANDS).find(x => x.re.test(q)); if (!b) return { b: null, l: [] }; const ty = typeOf(q), seen = new Map(), add = l => l.forEach(p => seen.has(p.u) || seen.set(p.u, p)); let err = null;
  // الأخف أول: خرائط الموقع، بعدها قسم المنتج، وآخر شي ملفات المتجر الكاملة. نوقف من نلگي الموديل نفسه
  const step = async f => { try { add(await f()); } catch (e) { err = e; if (e.code === "auth") throw e; } return sure([...seen.values()], q, b); };
  let done = false; if (b.uk) for (const c of ty && b.uk.col[ty[0]] ? [b.uk.col[ty[0]]] : ["chargers", "power-banks"]) await step(() => shopPage(b.uk, `/collections/${c}/products.json?limit=250`));
  for (const u of b.map || []) if (done = await step(() => mapPage(b, u))) break;
  if (!done && b.shop) { if (ty && b.col[ty[0]]) done = await step(() => shopPage(b, `/collections/${b.col[ty[0]]}/products.json?limit=250`)); if (!done && !b.map) { let m = []; try { m = await shopMaps(b); } catch (e) { err = e; } for (const u of m) if (done = await step(() => mapPage(b, u))) break; if (!m.length) for (let n = 1; n < 5 && !done; n++) { const k = seen.size; done = await step(() => shopPage(b, `/products.json?limit=250&page=${n}`)); if (seen.size === k) break; } } }
  if (!seen.size && err) throw err; return { b, l: rank([...seen.values()], q, b) };
}
// صفحة أي شركة برابطها. النص من وصف المنتج نفسه وبس، حتى ما تختلط مواصفات المنتجات الثانية اللي بالصفحة
export async function readPage(u) {
  const r = await get(u), d = new DOMParser().parseFromString(await r.text(), "text/html"), abs = s => { try { return new URL(s, u).href; } catch { return ""; } }, meta = n => d.querySelector(`meta[property="${n}"],meta[name="${n}"]`)?.content?.trim() || ""; let ld = null;
  d.querySelectorAll('script[type="application/ld+json"]').forEach(s => { try { const w = x => { if (!x || ld) return; if (Array.isArray(x)) return x.forEach(w); if ([].concat(x["@type"]).includes("Product") || [].concat(x["@type"]).includes("ProductGroup")) ld = x; else if (x["@graph"]) w(x["@graph"]); }; w(JSON.parse(s.textContent)); } catch {} });
  const im = [...[].concat(ld?.image || []).map(x => typeof x === "string" ? x : x?.url), meta("og:image:secure_url") || meta("og:image"), ...[...d.querySelectorAll('[class*="gallery"] a[href], [class*="gallery"] img, [class*="product"] img')].map(x => x.getAttribute("href")?.match(/\.(jpe?g|png|webp)/i) ? x.getAttribute("href") : x.getAttribute("data-large_image") || x.getAttribute("data-src") || x.getAttribute("src"))].filter(Boolean).map(abs).filter(s => /^https:/.test(s) && !/\.svg|logo|icon|flag|payment/i.test(s));
  const t = (typeof ld?.name === "string" && ld.name) || meta("og:title") || d.querySelector("h1")?.textContent || d.title, root = d.querySelector('[class*="woocommerce-tabs"],[class*="product-short-description"],[class*="product__description"],[itemprop="description"]'), brand = typeof ld?.brand === "string" ? ld.brand : ld?.brand?.name || "";
  return { t: t.replace(/\s+/g, " ").split(/\s[|–]\s|\s-\s(?=[A-Z][^-]*$)/)[0].trim().slice(0, 140), u, h: u.replace(/[?#].*/, "").replace(/\/+$/, "").split("/").pop(), im: [...new Set(im)].slice(0, 8), x: (text(String(ld?.description || meta("og:description") || "")) + "\n" + text(root?.innerHTML)).slice(0, 6000), brand };
}

/* ---------- الكتابة بالعربي من نص الشركة ---------- */
export function arabic(p, bn) {
  const t = p.t, all = t + "\n" + p.x, low = all.toLowerCase(), ty = typeOf(t) || typeOf(p.h.replace(/-/g, " ")) || typeOf(all.slice(0, 300)), one = r => (t.match(r) || p.x.match(r) || [])[1], w = (t.match(/(\d{1,3}(?:\.5)?)\s?w\b/i) || [])[1] || one(/(?:max(?:imum)?|up to|total)[^.\n]{0,24}?(\d{1,3}(?:\.5)?)\s?w\b/i) || (ws => ws.length === 1 && ws[0])([...new Set([...p.x.matchAll(/(\d{1,3}(?:\.5)?)\s?w\b/ig)].map(m => m[1]))]), mah = (one(/([\d,]{4,7})\s?mah/i) || "").replace(",", ""), out = [], add = s => { if (s && !out.includes(s)) out.push(s); };
  let name = t.replace(/&amp;/g, "&").split(/,\s/)[0].replace(/\s(for|with|compatible)\s.*$/i, "").replace(/[()"“”]/g, " ").replace(/\b\d{1,3}(\.5)?\s?w\b|\b[\d,]{4,7}\s?mah\b|\b\d[- ]?ports?\b|\d+°|\b\dc(\+u)?\b/ig, " ").replace(new RegExp(`\\b(${bn}|wall|fast|quick|usb[- ]?c?|type[- ]?c|gan\\d?|pd\\d*w?|with|and|for|portable|charger|charging|adapter|power ?bank|cable|earbuds|tws|true wireless|headphones?|speaker|bluetooth|wireless|magnetic|\\d-?ports?|digital display|smart display|foldable|built-in|retractable|cables|plug|to|eu|us|uk|single|dual|double|output|edition|data|sync|core)\\b`, "ig"), " ").replace(/[,،/+|]+/g, " ").replace(/\s+/g, " ").replace(/(^|\s)[-–.°]+(?=\s|$)/g, " ").trim().split(" ").slice(0, 5).join(" ");
  name = [ty ? ty[2] : "", bn, name, w && !mah ? `${w} واط` : "", mah ? `${Number(mah).toLocaleString("en-US").replace(/,/g, "")}mAh` : ""].filter(Boolean).join(" ").replace(/\s+/g, " ").slice(0, 90);
  const ch = ty && /charg|bank/.test(ty[0]), au = ty && /ear|head|speak/.test(ty[0]);
  if (w && (mah || !ch)) add(`قوة ${w} واط`); else if (w) add(`قوة ${w} واط`);
  if (ch) { const m = low.match(/\b([2-8])[- ]?ports?\b/) || low.match(/\b(dual|two|triple|three)[- ](?:usb[- ]?c |usb )?ports?\b/), n = m && ({ dual: 2, two: 2, triple: 3, three: 3 }[m[1]] || +m[1]); if (n) add(n === 2 ? "منفذين" : `${n} منافذ`); else if (/usb[- ]?c\b|type[- ]?c\b/i.test(all)) add("منفذ USB-C"); }
  if (/\bgan\d?\b|ganprime|gallium/i.test(all)) add("تقنية GaN"); if (/smart display|digital display|led display|\blcd\b/i.test(all)) add("شاشة رقمية"); if (ch && /foldable|folding plug/i.test(all)) add("مقبس ينطوي");
  if (/qi2|magsafe/i.test(all) && /wireless|magnetic/i.test(all)) add("شحن لاسلكي مغناطيسي"); if (/activeshield|over-?heat|temperature (sensor|control|monitor)|over-?current|short[- ]?circuit/i.test(all) && ch) add("حماية من الحرارة"); if (/power ?delivery|\bpd ?3|\bpd\d*w?\b/i.test(all) && ch) add("يدعم PD");
  const bt = one(/bluetooth\s?v?(\d\.\d)/i); if (bt && au) add(`بلوتوث ${bt}`); if (au && /noise[- ]?cancel|\banc\b/i.test(all)) add("عزل ضوضاء"); const hr = au && one(/(\d{1,3})[- ]?(?:h|hrs?|hours?)\b[^.\n]{0,24}(?:play|music|battery|listen)/i); if (hr) add(`تشغيل ${hr} ساعة`); const ip = one(/\b(ip[x\d]\d)\b/i); if (ip) add(`مقاوم للماي ${ip.toUpperCase()}`);
  if (ty?.[0] === "cable") { const m = one(/(\d(?:\.\d)?)\s?m\b(?!ah)/i); if (m) add(`طول ${m} متر`); const e = all.match(/(usb-?c|type-?c|usb-?a)\s?(?:to|-)\s?(usb-?c|type-?c|lightning|micro)/i); if (e) add(`${e[1].toUpperCase().replace("TYPE", "USB")} إلى ${/light/i.test(e[2]) ? "Lightning" : e[2].toUpperCase().replace("TYPE", "USB")}`); if (/braided|nylon/i.test(all)) add("قماش مضفور"); }
  return { name, desc: out.slice(0, 5).join("، "), cat: ty ? ty[3] : "other", brand: bn };
}

/* ---------- الواجهة ---------- */
let res = [], cur = null, turn = 0, off = null, mine = null, pics = []; const out = $("bd-out"), say = h => { out.innerHTML = h; out.hidden = !h; }, spin = t => say(`<p class="bdw"><i></i>${t}</p>`);
const blobUrl = async (u, w) => URL.createObjectURL(await (await get(u, w)).blob()), load = u => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = u; });
// الصورة الرسمية الأنسب: خلفيتها بيضة أو شفافة، حتى التصميم يطلع نظيف
async function clean(im) { const c = document.createElement("canvas"); c.width = c.height = 40; const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(im, 0, 0, 40, 40); const d = x.getImageData(0, 0, 40, 40).data; let n = 0, k = 0; for (let y = 0; y < 40; y++) for (let q = 0; q < 40; q++) if (y < 2 || q < 2 || y > 37 || q > 37) { const i = (y * 40 + q) * 4; k++; if (d[i + 3] < 30 || Math.min(d[i], d[i + 1], d[i + 2]) > 228) n++; } return n / k; }
const cards = () => { say(`<p><b>${res.length === 1 ? "لگيت هذا" : "أي واحد منتجك؟"}</b> <small>من موقع ${esc(cur.n)}</small></p><div class="bdl">${res.map((p, i) => `<button type="button" data-bp="${i}"><span class="bdi"></span><span dir="ltr">${esc(p.t)}</span></button>`).join("")}</div><button type="button" class="btn btn-g btn-s" data-bn>مو من ذني</button>`); const t = turn; res.forEach(async (p, i) => { try { if (!p.im[0]) { const d = await detail(cur, p); if (t !== turn) return; p = res[i] = d; const s = out.querySelector(`[data-bp="${i}"] span:last-child`); if (s) s.textContent = p.t; } const u = await blobUrl(p.im[0], 240), s = t === turn && out.querySelector(`[data-bp="${i}"] .bdi`); if (s) s.innerHTML = `<img src="${u}" alt="">`; } catch {} }); };
const none = (q, b) => say(`<p>${b ? `ما لگيت هذا الموديل بموقع ${esc(b.n)}.` : "ما أعرف موقع هاي الشركة."} افتح المنتج بموقع الشركة، انسخ رابطه، والصقه فوگ.</p><a class="btn btn-g btn-s" target="_blank" rel="noopener" href="https://www.google.com/search?q=${encodeURIComponent(q + " official site")}">${ic("search")}دور بگوگل</a>`);
export async function find(q) {
  q = q.trim(); if (!q) { toast("اكتب الشركة والموديل، أو الصق رابط المنتج"); $("bd-q").focus(); return; } const t = ++turn; res = [];
  try {
    if (/^https?:\/\/\S+$/i.test(q)) { spin("أقرا صفحة المنتج..."); const p = await readPage(q.replace(/^http:/i, "https:")); if (t !== turn) return; const h = new URL(p.u).hostname.replace(/^www\./, ""); cur = Object.values(BRANDS).find(b => b.re.test(h + " " + p.t)) || { n: p.brand || h.split(".")[0].replace(/^./, c => c.toUpperCase()) }; res = [p]; if (!p.im.length && !p.x) return none(q, null); return choose(0); }
    spin("أدور بموقع الشركة..."); const { b, l } = await search(q); if (t !== turn) return; cur = b; res = l; l.length ? cards() : none(q, b);
  } catch (e) { console.warn(e); if (t === turn) say(`<p>${ERR[e.code] || "ما گدرت أوصل لموقع الشركة. تأكد من الإنترنت وجرب مرة ثانية."}</p>`); }
}
const official = b => new File([b], "official", { type: b.type });
async function choose(i) {
  let p = res[i]; const t = ++turn; spin("أجيب المعلومات والصورة الرسمية...");
  try {
    if (p.page) { p = await detail(cur, p); if (t !== turn) return; } const a = arabic(p, cur.n), set = (id, v) => { $(id).value = v; $(id).dispatchEvent(new Event("input", { bubbles: true })); };
    set("f-name", a.name); set("f-desc", a.desc); set("f-brand", a.brand); $("f-cat").value = a.cat; $("f-cat").dispatchEvent(new Event("change")); let best = null;
    for (const u of p.im.slice(0, 5)) try { const b = await (await get(u, 1200)).blob(), im = await load(URL.createObjectURL(b)), s = await clean(im); if (t !== turn) return; if (!best || s > best.s + .12) best = { b, s, u }; if (s > .93) break; } catch {}
    const link = `<a href="${esc(p.u)}" target="_blank" rel="noopener">صفحة الشركة</a>`; if (!best) { say(`<p>عبيت المعلومات من ${link}، بس صورتها ما انفتحت. ارفع صورة من عندك.</p>`); return; }
    const had = PA.clear(); if (!off) off = had; pics = p.im.slice(0, 6); say(`<p class="ok">${ic("check")}<span>عبيت الاسم والمواصفات من ${link}. راجعها، وحط السعر، وبعدها احفظ.</span></p>${pics.length > 1 ? `<p>تريد صورة ثانية من صور الشركة؟</p><div class="bds">${pics.map((u, i) => `<button type="button" data-bi="${i}" aria-pressed="${u === best.u}" aria-label="صورة ${i + 1}"></button>`).join("")}</div>` : ""}${off.length || mine ? `<button type="button" class="btn btn-g btn-s" data-bmine>رجّع صورتي</button>` : ""}`);
    PA.add([official(best.b)]); if (pics.length > 1) pics.forEach(async (u, i) => { try { const s = await blobUrl(u, 200), el = t === turn && out.querySelector(`[data-bi="${i}"]`); if (el) el.innerHTML = `<img src="${s}" alt="">`; } catch { if (t === turn) out.querySelector(`[data-bi="${i}"]`)?.remove(); } });
  } catch (e) { console.warn(e); if (t === turn) say(`<p>${ERR[e.code] || "ما گدرت أجيب المعلومات. جرب مرة ثانية."}</p>`); }
}
out.onclick = e => { const b = e.target.closest("[data-bp]"); if (b) return choose(+b.dataset.bp); if (e.target.closest("[data-bn]")) return none($("bd-q").value, cur); const pi = e.target.closest("[data-bi]"); if (pi) return swap(+pi.dataset.bi, pi); if (e.target.closest("[data-bmine]")) { const old = off || [], f = mine; off = null; PA.clear(); say(""); if (old.length) { imagesOf().push(...old); drawGal(); PA.soon(0); } else if (f) { skip = f; PA.add([f]); } } };
// صورة ثانية من صور الشركة تصير هي الغلاف
let skip = null; async function swap(i, el) { const t = turn; out.querySelectorAll("[data-bi]").forEach(x => x.setAttribute("aria-pressed", x === el)); try { const b = await (await get(pics[i], 1200)).blob(); if (t !== turn || el.getAttribute("aria-pressed") !== "true") return; PA.clear(); PA.add([official(b)]); } catch { toast("هاي الصورة ما انفتحت، جرب غيرها"); } }
$("bd-go").onclick = () => find($("bd-q").value); $("bd-q").onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); find($("bd-q").value); } };
bus.addEventListener("product-open", () => { turn++; res = []; off = mine = skip = null; $("bd-q").value = ""; say(""); });
// أول صورة تنرفع: نقراها قبل القص، نرجع مكان المنتج إذا هي إعلان، وندور المنتج بموقع الشركة
PA.onFirst = async file => {
  if (file.name === "official" || file === skip) { skip = null; return null; } mine = file; const t = ++turn; spin("أقرا الصورة حتى أعرف المنتج...");
  let at = null; try {
    const u = URL.createObjectURL(file), im = await load(u), k = Math.min(1, 900 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement("canvas"); c.width = im.naturalWidth * k; c.height = im.naturalHeight * k; const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u);
    const r = await (await api("/api/see", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ image: c.toDataURL("image/jpeg", .85) }) })).json(); if (t !== turn) return null;
    const B = (r.boxes || []).slice(0, 4), area = B.reduce((s, b) => s + (b[2] - b[0]) * (b[3] - b[1]), 0); at = B.length && area > .02 && area < .8 ? Object.assign(B.map(b => [b[0] - .012, b[1] - .012, b[2] + .012, b[3] + .012]), { maybe: true, pack: !!r.found?.[0]?.length }) : null;
    const q = [r.brand, r.model, r.watts && !String(r.model).includes(r.watts) ? String(r.watts).replace(/\s?w?$/i, "W") : "", r.type && r.type !== "other" && !typeOf(r.model) ? r.type : ""].filter(Boolean).join(" ").trim(); if (!r.brand || !q) { say(`<p>ما گدرت أقرا الشركة من الصورة. اكتبها فوگ ويا الموديل.</p>`); return at; }
    $("bd-q").value = q; if ($("f-name").value.trim()) say(""); else find(q); return at;
  } catch (e) { console.warn(e); if (t === turn) say(e.code === "limit" || e.code === "auth" ? `<p>${ERR[e.code]}</p>` : `<p>ما گدرت أقرا الصورة هسه. اكتب الشركة والموديل فوگ.</p>`); return null; }
};
