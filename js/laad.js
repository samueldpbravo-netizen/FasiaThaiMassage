/*
  Laadscherm: een lotus gaat blad per blad open op het water. Daarna wordt het groen het gordijn van de hero.
  Alleen bij het openen van de startpagina, nooit bij "minder beweging". Het scriptje in de <head> zet de klasse "laadt"
  en haalt ze na 6,5 seconden hoe dan ook weg.
*/
(function () {
  "use strict";
  var DUUR = 1450, WEG = 850;
  var d = document.documentElement, box = document.querySelector("[data-laad]");
  if (!d.classList.contains("laadt") || !box) return;
  function $(s) { return box.querySelector(s); }
  function deel(v, a, b) { return Math.max(0, Math.min(1, (v - a) / (b - a))); }

  /* wat er echt geladen moet zijn: letters, de beelden bovenaan en de rest van de pagina */
  var taken = [], t0 = 0, vorig = 0, vol = 0;
  function taak(p) { var n = taken.push(0) - 1, ok = function () { taken[n] = 1; }; p.then(ok, ok); }
  if (document.fonts && document.fonts.ready) taak(document.fonts.ready);
  taak(new Promise(function (ok) { if (document.readyState === "complete") ok(); else window.addEventListener("load", ok); }));

  var bladen = [].slice.call(box.querySelectorAll("[data-blad]")), kringen = [].slice.call(box.querySelectorAll("[data-kring]")), lotus = $("[data-lotus]");
  /* per blad: wanneer het opengaat en van welke hoek het komt */
  var WAAR = { 1: [0, .4, 0], 2: [.2, .66, 52], 3: [.2, .66, -52], 4: [.42, .92, 74], 5: [.42, .92, -74] };
  function zacht(v) { return v < .5 ? 2 * v * v : 1 - Math.pow(2 - 2 * v, 2) / 2; }
  function teken(v, s) {
    bladen.forEach(function (b) {
      var w = WAAR[b.getAttribute("data-blad")], k = zacht(deel(v, w[0], w[1]));
      b.setAttribute("transform", "rotate(" + w[2] * (1 - k) + " 200 236) translate(200 236) scale(" + (.3 + .7 * k) + ") translate(-200 -236)");
      b.style.opacity = Math.min(1, k * 2.4);
    });
    lotus.setAttribute("transform", "translate(0 " + Math.sin(s * 2.6) * 2.4 + ")");
    /* kringen op het water */
    kringen.forEach(function (c, i) { var q = (s * .42 + i / 3) % 1; c.setAttribute("rx", 60 + q * 176); c.setAttribute("ry", 7 + q * 24); c.style.opacity = Math.sin(q * Math.PI) * .55 * deel(s, .1, .6); });
  }
  function open() {}

  function beeld(nu) {
    if (!d.classList.contains("laadt")) return;
    if (!t0) t0 = vorig = nu;
    var echt = taken.reduce(function (a, b) { return a + b; }, 0) / taken.length, tijd = Math.min(1, (nu - t0) / DUUR);
    var doel = echt >= 1 ? tijd : Math.min(tijd, .2 + .6 * echt);
    vol = Math.max(vol, Math.min(doel, vol + (nu - vorig) / DUUR * 1.8)); vorig = nu;
    teken(vol, (nu - t0) / 1000);
    if (vol < 1) return requestAnimationFrame(beeld);
    d.classList.add("opent"); d.classList.remove("laadt");
    document.dispatchEvent(new Event("site-open"));
    open();
    setTimeout(function () { d.classList.remove("opent"); box.remove(); }, WEG);
  }
  requestAnimationFrame(beeld);
})();
