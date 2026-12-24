// كود صفحة index.html
/* معلومات المتجر (الرقم والعنوان والدوام) كلها بملف config.js */
const STORE = window.ALMAS_CFG, intl = ALMAS.intl, waLink = ALMAS.wa, pretty = ALMAS.phoneShow;

document.querySelectorAll(".js-wa").forEach(a => { a.href = waLink("مرحبا شركة الماس، عندي استفسار"); a.target="_blank"; a.rel="noopener"; });
document.querySelectorAll(".js-call").forEach(a => a.href = "tel:+" + intl);
document.querySelectorAll(".js-phone").forEach(s => s.textContent = pretty);
document.getElementById("yr").textContent = new Date().getFullYear();

function fill(id, val, href){
  const box = document.getElementById(id);
  if(!val){ box.setAttribute("data-hide",""); return; }
  document.getElementById(id+"-t").textContent = val;
  if(href) box.href = href;
}
document.querySelectorAll(".js-ig").forEach(a => { if (STORE.instagram) a.href = "https://instagram.com/" + STORE.instagram; else a.remove(); });
fill("c-insta", STORE.instagram && "@"+STORE.instagram, STORE.instagram && "https://instagram.com/"+STORE.instagram);
fill("c-addr", STORE.address);
fill("c-hours", STORE.hours);

/* tabs */
let tab = "acc";
const tabs = document.querySelectorAll(".tabs button");
function setTab(t){
  tab = t;
  tabs.forEach(b => b.classList.toggle("on", b.dataset.tab===t));
  document.querySelectorAll(".pane").forEach(p => p.classList.toggle("on", p.dataset.pane===t));
}
tabs.forEach(b => b.onclick = () => setTab(b.dataset.tab));
document.querySelectorAll(".js-order").forEach(a => a.addEventListener("click", () => {
  const t = a.dataset.type;
  setTab(t==="new"||t==="used" ? "phone" : t);
  if(t==="new") document.getElementById("f-ph-kind").selectedIndex = 0;
  if(t==="used") document.getElementById("f-ph-kind").selectedIndex = 1;
}));

/* amounts */
let amount = "5,000";
document.querySelectorAll("#amounts button").forEach(b => b.onclick = () => {
  document.querySelectorAll("#amounts button").forEach(x => x.classList.remove("on"));
  b.classList.add("on"); amount = b.textContent;
});

/* send */
const v = id => document.getElementById(id).value.trim();
document.getElementById("send").onclick = () => {
  const L = ["مرحبا شركة الماس 👋"];
  if(v("f-name")) L.push("الاسم: " + v("f-name"));
  if(tab==="acc"){ L.push("الطلب: إكسسوارات - " + v("f-acc")); if(v("f-acc-model")) L.push("الجهاز: " + v("f-acc-model")); }
  if(tab==="phone"){ L.push("الطلب: " + v("f-ph-kind")); if(v("f-ph-model")) L.push("الجهاز: " + v("f-ph-model")); if(v("f-ph-budget")) L.push("الميزانية: " + v("f-ph-budget")); }
  if(tab==="credit"){ L.push("الطلب: رصيد " + v("f-net") + " فئة " + amount + " دينار"); if(v("f-num")) L.push("الرقم: " + v("f-num")); }
  if(tab==="repair"){ L.push("الطلب: صيانة - " + v("f-rp-issue")); if(v("f-rp-model")) L.push("الجهاز: " + v("f-rp-model")); }
  if(v("f-addr")) L.push("التوصيل إلى: " + v("f-addr"));
  if(v("f-note")) L.push("ملاحظات: " + v("f-note"));
  ALMAS.openWa(waLink(L.join("\n")));
};
