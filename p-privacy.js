// كود صفحة privacy.html
(function () {
  const C = window.ALMAS_CFG, put = (id, v, gap) => { const e = document.getElementById(id); e.textContent = v || gap; e.className = v ? "" : "gap"; };
  // المدتين يكتبهن المالك بـ config.js (privacyKeep و privacyReply)، وما نخمنها
  put("keep", C.privacyKeep, "المدة تنكتب هنا من المحل قريباً. إذا تريد تعرفها هسه، اسألنا على واتساب."); if (C.privacyReply) put("rep", C.privacyReply); else document.getElementById("rep").remove();
  document.getElementById("w").href = window.ALMAS.wa("مرحبا شركة الماس، أريد أطلب حذف معلوماتي.\nالاسم: \nالرقم: ");
})();
