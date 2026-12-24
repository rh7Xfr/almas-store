/* =====================================================
   سجل التعديلات: كل حفظ أو حذف من اللوحة يمر من هنا، وينكتب بـ log
   شنو تغيّر، القيمة القديمة والجديدة، منو، وشوكت.
   admin.js وباقي ملفات اللوحة تاخذ دوال Firestore من هذا الملف بدل المكتبة مباشرة.
   ===================================================== */
import * as F from "/firebase-firestore.js";
export const { getFirestore, collection, doc, getDocs, getDoc, onSnapshot, serverTimestamp, arrayUnion, increment, runTransaction, query, orderBy, limit, where, deleteField } = F;

const KIND = { products: "منتج", usedDevices: "جهاز مستعمل", offers: "عرض", coupons: "كود خصم", repairs: "وصل تصليح", repairPrices: "سعر تصليح", orders: "طلب", reviews: "رأي", warranties: "ضمان", admins: "مشرف", works: "شغل", invoices: "فاتورة", settings: "إعدادات" };
export const SETN = { fx: "سعر الدولار", shipping: "أجور التوصيل", credit: "أسعار الرصيد", location: "مكان المحل", warranty: "نص الضمان", loyalty: "نقاط الولاء", channel: "قناة العروض", about: "من نحن", works: "إعدادات أعمالنا", holidays: "العطل", notice: "الإعلان" };
const FN = { url: "رابط خرائط Google", fix: "تصليحات ثانية", dur: "مدة التصليح", message: "النص", until: "لحد يوم", name: "الاسم", title: "العنوان", desc: "الوصف", price: "السعر", usd: "السعر بالدولار", cur: "العملة", currency: "العملة", cat: "القسم", tag: "الشارة", brand: "الماركة", hidden: "مخفي", out: "نافذ", stock: "الكمية", models: "الموديلات المتوافقة", specs: "المواصفات", tr: "الترجمة", video: "الفيديو", imgs: "الصور", pics: "الصور", status: "الحالة", device: "الجهاز", issue: "العطل", model: "الموديل", storage: "السعة", condition: "حالة الجهاز", battery: "البطارية", warranty: "الضمان", oldPrice: "السعر القديم", newPrice: "السعر الجديد", ends: "ينتهي", active: "فعّال", type: "النوع", value: "القيمة", min: "أقل طلب", end: "آخر يوم", start: "يبدي", on: "مفتوح", item: "المادة", perms: "الصلاحيات", total: "المبلغ", paid: "مدفوعة", void: "ملغية", rate: "سعر الدولار", step: "التقريب", rates: "الأسعار", list: "القائمة", text: "النص", screenC: "الشاشة تجاري", screenO: "الشاشة أصلي", batteryC: "البطارية تجاري", batteryO: "البطارية أصلي", portC: "منفذ الشحن تجاري", portO: "منفذ الشحن أصلي" };
const SKIP = new Set(["updated", "created", "thumb", "cover", "img", "imgCount", "picCount", "history", "pts", "inv", "sent", "del", "at", "items", "uid", "date", "src", "ref", "kind", "to", "phone", "note", "disc", "ship", "n"]);
const VAL = { USD: "دولار", IQD: "دينار", chargers: "شواحن", cables: "كيبلات", cases: "كفرات", audio: "سماعات", screen: "لزگات", phones: "هواتف", other: "إكسسوارات", received: "استلمناه", checking: "قيد الفحص", repairing: "قيد التصليح", ready: "جاهز للاستلام", delivered: "تم التسليم", new: "جديد", prep: "قيد التجهيز", given: "انسلم للتوصيل", ship: "بالطريق", done: "وصل", cancel: "ملغي", ok: "منشور", pending: "ينتظر", available: "متوفر", reserved: "محجوز", sold: "انباع", percent: "نسبة", amount: "مبلغ" };

const ctx = { who: () => null, old: () => undefined }; export const setLog = c => Object.assign(ctx, c);
const magic = v => v && typeof v === "object" && (v._methodName || v.__st || v.__au || v.__inc !== undefined || v.__dl || (v.constructor && /FieldValue|Transform/.test(v.constructor.name)));
const show = (k, v) => { if (v == null || v === "") return "فارغ"; if (k === "imgs" || k === "pics") return `${v.length} صور`; if (typeof v === "boolean") return v ? "نعم" : "لا"; if (k === "ends") return new Date(v).toISOString().slice(0, 10); if (typeof v === "number") return v.toLocaleString("en-US");
  if (Array.isArray(v)) return v.length ? v.map(x => typeof x === "object" ? Object.values(x).filter(y => y != null && y !== "").join(" ") : x).join("، ").slice(0, 120) : "فارغ"; if (typeof v === "object") return Object.entries(v).filter(([, x]) => x != null && x !== "" && x !== false).map(([a, x]) => `${a}: ${typeof x === "object" ? Object.values(x).filter(y => typeof y !== "object").join(" ") : x}`).join("، ").slice(0, 160) || "فارغ"; return String(VAL[v] || v).slice(0, 120); };
const norm = v => JSON.stringify(v == null || v === "" || (Array.isArray(v) && !v.length) || (typeof v === "object" && !Object.keys(v).length) ? null : v, v && typeof v === "object" && !Array.isArray(v) ? Object.keys(v).sort() : undefined);
export function diff(a, b, partial = true) {
  const ch = []; for (const k in b) { if (SKIP.has(k) || magic(b[k])) continue; if (norm(a?.[k]) === norm(b[k])) continue; if (k === "cur" && !a?.cur && b[k] === "IQD") continue; if (!a && (b[k] === false || b[k] == null || b[k] === "")) continue; ch.push({ f: FN[k] || k, a: a ? show(k, a[k]) : "", b: show(k, b[k]) }); }
  if (!partial && a) for (const k in a) if (!(k in b) && !SKIP.has(k) && a[k] != null && a[k] !== "") ch.push({ f: FN[k] || k, a: show(k, a[k]), b: "فارغ" }); return ch;
}
const parts = r => { const p = String(r.path || "").split("/"); return p.length === 2 ? p : [null, null]; };
const nameOf = (c, id, o) => c === "settings" ? SETN[id] || id : c === "repairs" ? `وصل ${id}${o?.device ? "، " + o.device : ""}` : c === "orders" ? `طلب ${o?.no || id}` : c === "invoices" ? `فاتورة ${o?.n || ""}` : c === "reviews" ? `رأي ${o?.name || ""}` : c === "warranties" ? `ضمان ${id}` : c === "repairPrices" ? `${o?.brand || ""} ${o?.model || id}` : o?.name || o?.title || o?.model || o?.code || id;
// رسالة وحدة بالسجل. تنادى يدوياً هم للعمليات الجماعية
export function logIt(kind, name, act, ch = []) {
  const w = ctx.who(); if (!w) return Promise.resolve(); return F.addDoc(F.collection(ctx.db, "log"), { at: F.serverTimestamp(), by: w.email, who: w.name, kind, name: String(name).slice(0, 160), act, ch: ch.slice(0, 40) }).catch(() => {});
}
const before = async (op, r) => { const [c, id] = parts(r); if (!KIND[c]) return null; let o = ctx.old(c, id); if (o === undefined && op !== "add") { try { const s = await F.getDoc(r); o = s.exists() ? s.data() : null; } catch { o = null; } } return { c, id, o: o ? { ...o } : null }; };
function after(op, b, data, merge) {
  if (!b) return; const { c, id, o } = b; if (op === "del") return logIt(KIND[c], nameOf(c, id, o), "حذف نهائي");
  if (data.del !== undefined) return logIt(KIND[c], nameOf(c, id, o), magic(data.del) && (data.del.__dl || /delete/i.test(data.del._methodName || "")) ? "رجع من المحذوفات" : "انتقل للمحذوفات");
  const ch = diff(o, data, merge); if (!o || op === "add") return logIt(KIND[c], nameOf(c, id, data), "إضافة", ch); if (ch.length) return logIt(KIND[c], nameOf(c, id, { ...o, ...data }), "تعديل", ch);
}
export async function setDoc(r, d, o) { const b = await before("set", r); await F.setDoc(r, d, ...(o ? [o] : [])); after("set", b, d, !!o?.merge); }
export async function updateDoc(r, d) { const b = await before("upd", r); await F.updateDoc(r, d); after("upd", b, d, true); }
export async function deleteDoc(r) { const b = await before("del", r); await F.deleteDoc(r); after("del", b); }
export async function addDoc(c, d) { const r = await F.addDoc(c, d); if (KIND[c.path]) logIt(KIND[c.path], nameOf(c.path, r.id, d), "إضافة", diff(null, d)); return r; }
// quiet: للعمليات الجماعية، حتى تنكتب رسالة وحدة بدل مية
export const writeBatch = (db, quiet) => { const b = F.writeBatch(db), q = []; return {
  set(r, d, o) { q.push(["set", r, d, !!o?.merge]); b.set(r, d, ...(o ? [o] : [])); return this; }, update(r, d) { q.push(["upd", r, d, true]); b.update(r, d); return this; }, delete(r) { q.push(["del", r]); b.delete(r); return this; },
  async commit() { const bs = quiet ? [] : await Promise.all(q.map(([op, r]) => before(op, r))); await b.commit(); bs.forEach((x, i) => after(q[i][0], x, q[i][2], q[i][3])); } }; };
