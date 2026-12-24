// أشياء مو ضرورية لأول نظرة (المساعد والخلفية المتحركة): تتحمل بعد ما تخلص الصفحة، حتى الموقع يفتح أسرع
(function () {
  const go = () => ["/assistant.js", "/colors.js"].forEach(u => { const s = document.createElement("script"); s.src = u; s.async = false; document.body.appendChild(s); });
  const wait = () => window.requestIdleCallback ? requestIdleCallback(go, { timeout: 2000 }) : setTimeout(go, 600);
  document.readyState === "complete" ? wait() : window.addEventListener("load", wait);
})();
