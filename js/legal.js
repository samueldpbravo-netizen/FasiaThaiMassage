(function () {
  var b = document.querySelector("[data-demo-bar]"); if (!b) return;
  try { if (sessionStorage.getItem("fasai-demo-x")) b.remove(); } catch (e) {}
  var x = b.querySelector("[data-demo-close]");
  if (x) x.addEventListener("click", function () { b.remove(); try { sessionStorage.setItem("fasai-demo-x", "1"); } catch (e) {} });
})();
["gesturestart", "gesturechange"].forEach(function (n) { document.addEventListener(n, function (e) { e.preventDefault(); }, { passive: false }); });
