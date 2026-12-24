/* =====================================================
   الجزء اللي يشتغل على سيرفر Cloudflare (مجاني). للوحة التحكم بس، والزبون ما يوصله:
   POST /api/see  يقرا صورة المنتج: الشركة والموديل، ووين المنتج بالصورة (Workers AI، حد مجاني يومي)
   GET  /api/get  يجيب صفحة أو صورة المنتج من موقع الشركة، لأن المتصفح ما يگدر يقراها مباشرة
   الدخول بحساب Google المسموح له باللوحة. ماكو مفاتيح ولا اشتراك.
   باقي الموقع ملفات عادية ما تمر من هنا (_routes.json).
   ===================================================== */
const MODEL = "@cf/moondream/moondream3.1-9B-A2B", MAX = 9e6;
const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
const b64 = s => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));

// المشروع والمالكين من firebase-config.js نفسه، حتى يبقون بمكان واحد
let cfg = null; async function config(env, url) { if (cfg) return cfg; const s = await (await env.ASSETS.fetch(new Request(new URL("/firebase-config.js", url)))).text(), pid = (s.match(/projectId:\s*"([\w-]+)"/) || [])[1], own = [...((s.match(/OWNERS\s*=\s*\[([^\]]*)\]/) || [])[1] || "").matchAll(/"([^"]+@[^"]+)"/g)].map(m => m[1].toLowerCase()); if (!pid || !own.length) throw Error("config"); return cfg = { pid, own }; }
let keys = null, keysAt = 0;
async function key(kid) {
  if (!keys || Date.now() - keysAt > 36e5) { const r = await fetch("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com"); if (!r.ok) throw Error("keys"); keys = (await r.json()).keys; keysAt = Date.now(); }
  const k = keys.find(x => x.kid === kid); return k && crypto.subtle.importKey("jwk", k, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
}
// يتأكد من توقيع Google، وبعدها: مالك، أو مشرف عنده صلاحية المنتجات أو المستعمل أو العروض
async function allowed(req, { pid: PID, own: OWNERS }) {
  const t = (req.headers.get("authorization") || "").replace(/^Bearer /, ""), p = t.split("."); if (p.length !== 3) return false;
  let h, c; try { h = JSON.parse(new TextDecoder().decode(b64(p[0]))); c = JSON.parse(new TextDecoder().decode(b64(p[1]))); } catch { return false; }
  const now = Date.now() / 1000; if (h.alg !== "RS256" || c.aud !== PID || c.iss !== "https://securetoken.google.com/" + PID || !(c.exp > now) || !(c.iat < now + 300) || !c.sub || !c.email || c.email_verified !== true) return false;
  const k = await key(h.kid); if (!k || !(await crypto.subtle.verify("RSASSA-PKCS1-v1_5", k, b64(p[2]), new TextEncoder().encode(p[0] + "." + p[1])))) return false;
  const email = c.email.toLowerCase(); if (OWNERS.includes(email)) return true;
  const r = await fetch(`https://firestore.googleapis.com/v1/projects/${PID}/databases/(default)/documents/admins/${encodeURIComponent(email)}`, { headers: { authorization: "Bearer " + t } }); if (!r.ok) return false;
  const pm = (await r.json()).fields?.perms?.mapValue?.fields; return !pm || ["all", "products", "used", "offers"].some(x => pm[x]?.booleanValue === true);
}

const ASK = `Look at the product being sold. Read the text printed on it or on its box. Reply with only this JSON: {"brand":"","model":"","type":"","watts":"","colors":""}. brand = manufacturer name as printed. model = model name or number as printed. type = one of: charger, car charger, wireless charger, power bank, cable, earbuds, headphones, speaker, case, screen protector, holder, phone, watch, hub, other. Leave a field empty if it is not printed. Do not guess.`;
async function see(req, env) {
  if (!env.AI) return J({ err: "no-ai" }, 503); const { image, targets } = await req.json(); if (typeof image !== "string" || !/^data:image\/(jpeg|png|webp);base64,/.test(image) || image.length > 1.5e6) return J({ err: "image" }, 400);
  const run = o => env.AI.run(MODEL, { image, stream: false, ...o }).catch(e => ({ fail: String(e?.message || e) }));
  const a = await run({ task: "query", question: ASK, reasoning: false, temperature: 0, max_tokens: 160 }); if (a.fail) return J({ err: /neuron|limit|quota|allocation|4006|3036/i.test(a.fail) ? "limit" : "ai", msg: a.fail.slice(0, 200) }, 503);
  let info = {}; try { info = JSON.parse(String(a.answer || a.result?.answer || "").match(/\{[\s\S]*?\}/)[0]); } catch {} const S = k => typeof info[k] === "string" || typeof info[k] === "number" ? String(info[k]).slice(0, 80) : "";
  // وين المنتج بالصورة: العلبة أول، وإذا ماكو علبة فالمنتج نفسه
  const type = S("type") && S("type") !== "other" ? S("type") : "product", T = Array.isArray(targets) ? targets.slice(0, 3).map(t => String(t).slice(0, 40)) : ["product packaging", type];
  const found = await Promise.all(T.map(async target => { const d = await run({ task: "detect", target, max_objects: 6 }); return (d.objects || d.result?.objects || []).map(b => [b.x_min, b.y_min, b.x_max, b.y_max].map(Number)).filter(b => b.every(n => n >= -.001 && n <= 1.001) && b[2] > b[0] && b[3] > b[1]); }));
  return J({ brand: S("brand"), model: S("model"), type: S("type"), watts: S("watts"), colors: S("colors"), boxes: found.find(l => l.length) || [], found });
}
async function get(url) {
  let u; try { u = new URL(url.searchParams.get("u")); } catch { return J({ err: "url" }, 400); }
  if (u.protocol !== "https:" || u.port || u.username || !/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(u.hostname) || u.hostname === url.hostname) return J({ err: "url" }, 400);
  const r = await fetch(u, { headers: { accept: "text/html,application/json,application/xml,image/webp,image/*;q=.9", "accept-language": "en", "user-agent": "Mozilla/5.0 (compatible; AlmasStore/1.0; +https://almas-store-iq.pages.dev)" }, cf: { cacheEverything: true, cacheTtlByStatus: { "200-299": 86400, "400-599": 60 } } });
  const ct = r.headers.get("content-type") || "", len = +r.headers.get("content-length") || 0; if (!r.ok) return J({ err: "site", status: r.status }, 502); if (!/^(text\/(html|xml|plain)|application\/(json|xml|[a-z]+\+(xml|json))|image\/(jpeg|png|webp|avif))/i.test(ct) || len > MAX) return J({ err: "type" }, 415);
  // نرجعها كنص عادي مو صفحة، حتى ما يشتغل منها شي على عنوان موقعنا
  return new Response(r.body, { headers: { "content-type": /^image\//i.test(ct) ? ct : "text/plain; charset=utf-8", "x-final": u.href === r.url ? "" : encodeURI(r.url || ""), "x-content-type-options": "nosniff", "content-security-policy": "sandbox", "cache-control": "private, max-age=3600" } });
}
export default {
  async fetch(req, env) {
    const url = new URL(req.url); if (!url.pathname.startsWith("/api/")) return env.ASSETS.fetch(req);
    try {
      if (!(await allowed(req, await config(env, url)))) return J({ err: "auth" }, 401);
      if (url.pathname === "/api/see" && req.method === "POST") return await see(req, env); if (url.pathname === "/api/get" && req.method === "GET") return await get(url); return J({ err: "none" }, 404);
    } catch (e) { return J({ err: "fail", msg: String(e?.message || e).slice(0, 160) }, 500); }
  }
};
