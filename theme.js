// يحط ثيم الموقع (فاتح أو داكن) قبل ما ترسم الصفحة
(function(){var t;try{t=localStorage.getItem("almas-theme")}catch(e){}document.documentElement.setAttribute("data-theme",t||(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"))})()
