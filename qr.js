/* =====================================================
   رمز QR: ملف مشترك بين وصل التصليح وملصقات الأسعار.
   المكتبة: qrcode-generator (MIT) من CDN، وتتحمل بس من تحتاجها.
   ===================================================== */
let lib;
const load = () => lib = lib || new Promise((res, rej) => {
  if (window.qrcode) return res(window.qrcode); const s = document.createElement("script"); s.src = "https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.min.js";
  s.onload = () => window.qrcode ? res(window.qrcode) : rej(new Error("QR")); s.onerror = () => { lib = null; rej(new Error("ما تحملت مكتبة QR، تأكد من الإنترنت")); }; document.head.appendChild(s);
});
// يرجع SVG نظيف: يطلع حاد بأي طابعة. الهامش 4 مربعات حتى تقراه الكاميرات
export async function qrSVG(text, level = "M") {
  const q = (await load())(0, level); q.addData(unescape(encodeURIComponent(text)), "Byte"); q.make();
  const n = q.getModuleCount(); let d = ""; for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) { let w = 1; while (c + w < n && q.isDark(r, c + w)) w++; d += `M${c + 4} ${r + 4}h${w}v1h-${w}z`; c += w - 1; }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n + 8} ${n + 8}" shape-rendering="crispEdges" role="img" aria-label="QR"><path fill="#fff" d="M0 0h${n + 8}v${n + 8}H0z"/><path d="${d}"/></svg>`;
}
