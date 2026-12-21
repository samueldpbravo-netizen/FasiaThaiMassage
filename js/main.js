(function () {
  "use strict";
  var F = window.FASAI;
  var U = window.FASAI_U = {};
  U.$ = function (s, r) { return (r || document).querySelector(s); };
  U.$$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  U.esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  U.DAYS = ["zondag", "maandag", "dinsdag", "woensdag", "donderdag", "vrijdag", "zaterdag"];
  U.MONTHS = ["januari", "februari", "maart", "april", "mei", "juni", "juli", "augustus", "september", "oktober", "november", "december"];
  U.pad = function (n) { return (n < 10 ? "0" : "") + n; };
  U.iso = function (d) { return d.getFullYear() + "-" + U.pad(d.getMonth() + 1) + "-" + U.pad(d.getDate()); };
  U.parse = function (s) { var p = s.split("-"); return new Date(+p[0], +p[1] - 1, +p[2]); };
  U.cap = function (s) { return s.charAt(0).toUpperCase() + s.slice(1); };
  U.nice = function (d) { return U.DAYS[d.getDay()] + " " + d.getDate() + " " + U.MONTHS[d.getMonth()]; };
  U.min = function (t) { var p = t.split(":"); return +p[0] * 60 + +p[1]; };
  U.hm = function (m) { return U.pad(Math.floor(m / 60)) + ":" + U.pad(m % 60); };
  U.dur = function (d) { return d === 60 ? "1 uur" : d === 90 ? "1u30" : d + " min"; };
  U.durLong = function (d) { return d === 60 ? "1 uur" : d === 90 ? "anderhalf uur" : d + " minuten"; };
  /* testen: ?now=2026-12-21T09:30 */
  U.now = function () {
    var q = /[?&]now=([0-9T:-]+)/.exec(location.search);
    if (q) { var p = q[1].split("T"), d = U.parse(p[0]); if (p[1]) { var t = p[1].split(":"); d.setHours(+t[0], +(t[1] || 0)); } return d; }
    return new Date();
  };
  U.hoursOn = function (d) {
    var k = U.iso(d);
    return Object.prototype.hasOwnProperty.call(F.special, k) ? F.special[k] : F.hours[d.getDay()];
  };
  U.nextOpen = function (from) {
    var d = new Date(from.getFullYear(), from.getMonth(), from.getDate() + 1);
    for (var i = 0; i < 14; i++) {
      if (U.hoursOn(d)) return d;
      d.setDate(d.getDate() + 1);
    }
    return null;
  };

  function fill() {
    U.$$("[data-tel]").forEach(function (a) { a.href = F.phoneHref; });
    U.$$("[data-mail]").forEach(function (a) { a.href = "mailto:" + F.email; });
    var m = U.$("[data-maps]"); if (m) m.href = F.maps;
    var a = U.$("[data-amaps]"); if (a) a.href = F.appleMaps;
    var o = U.$("[data-osm]"); if (o) o.href = F.osm;
  }

  function status() {
    var now = U.now(), h = U.hoursOn(now), cur = now.getHours() * 60 + now.getMinutes();
    var el = U.$("[data-status]"), txt, closed = false;
    if (h && cur >= U.min(h[0]) && cur < U.min(h[1])) txt = "Nu open, tot " + h[1] + ".";
    else if (h && cur < U.min(h[0])) txt = "Vandaag open van " + h[0] + " tot " + h[1] + ".";
    else {
      closed = true;
      var n = U.nextOpen(now), tom = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      txt = n ? "Nu gesloten. " + (U.iso(n) === U.iso(tom) ? "Morgen" : U.cap(U.DAYS[n.getDay()])) + " weer open vanaf " + U.hoursOn(n)[0] + "." : "Nu gesloten.";
    }
    if (el) { el.textContent = txt; el.classList.toggle("closed", closed); }
    var t = U.$("[data-today]");
    if (t) t.textContent = "Vandaag, " + U.nice(now) + ": " + (h ? "open van " + h[0] + " tot " + h[1] + "." : "gesloten.");
    var tb = U.$("[data-hours]");
    if (tb) {
      var rows = "";
      [1, 2, 3, 4, 5, 6, 0].forEach(function (d) {
        var x = F.hours[d], cls = (x ? "" : "closed") + (d === now.getDay() ? " now" : "");
        rows += '<tr class="' + cls.trim() + '"><td>' + U.cap(U.DAYS[d]) + "</td><td>" + (x ? x[0] + " tot " + x[1] : "gesloten") + "</td></tr>";
      });
      tb.innerHTML = rows;
    }
  }

  function nav() {
    var n = U.$("[data-nav]");
    function on() { n.classList.toggle("scrolled", window.scrollY > 30); }
    on(); window.addEventListener("scroll", on, { passive: true });
  }

  function gallery() {
    var g = U.$("[data-gallery]");
    if (!g) return;
    g.innerHTML = F.gallery.map(function (p) {
      return '<figure><img src="' + p.src + '" alt="' + U.esc(p.alt) + '" loading="lazy"></figure>';
    }).join("");
  }

  /* venster */
  var modal, lastFocus;
  function modalInit() {
    modal = U.$("[data-modal]");
    if (!modal) return;
    modal.addEventListener("click", function (e) { if (e.target === modal || e.target.closest("[data-modal-close]")) U.closeModal(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !modal.hidden) U.closeModal(); });
  }
  U.openModal = function (kicker, title, body, note) {
    lastFocus = document.activeElement;
    U.$("[data-modal-kicker]").textContent = kicker;
    U.$("[data-modal-title]").textContent = title;
    U.$("[data-modal-body]").textContent = body;
    U.$("[data-modal-note]").textContent = note || "";
    modal.hidden = false;
    U.$("[data-modal-close]").focus();
  };
  U.closeModal = function () { modal.hidden = true; if (lastFocus) lastFocus.focus(); };

  /* versturen: in de demo enkel tonen */
  U.send = function (via, subject, body) {
    if (F.demo) {
      U.openModal("Demo, er is niets verstuurd", via === "whatsapp" ? "Dit bericht krijgt Fasai op WhatsApp" : "Deze mail krijgt Fasai",
        (via === "mail" ? "Onderwerp: " + subject + "\n\n" : "") + body,
        via === "whatsapp" ? "Op de echte site opent WhatsApp met dit bericht klaar, naar " + F.phone + ". De klant drukt zelf op verzenden." : "Op de echte site opent het mailprogramma van de klant met deze mail klaar, naar " + F.email + ".");
      return;
    }
    if (via === "whatsapp") window.open("https://wa.me/" + F.whatsapp + "?text=" + encodeURIComponent(body), "_blank", "noopener");
    else location.href = "mailto:" + F.email + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
  };

  function demoBar() {
    var b = U.$("[data-demo-bar]");
    if (!b) return;
    if (!F.demo) { b.remove(); return; }
    try { if (sessionStorage.getItem("fasai-demo-x")) b.remove(); } catch (e) {}
    var x = U.$("[data-demo-close]");
    if (x) x.addEventListener("click", function () { b.remove(); try { sessionStorage.setItem("fasai-demo-x", "1"); } catch (e) {} });
  }

  /* niet inzoomen met twee vingers (iOS negeert de viewport-regel) */
  ["gesturestart", "gesturechange"].forEach(function (n) { document.addEventListener(n, function (e) { e.preventDefault(); }, { passive: false }); });

  fill(); status(); setInterval(status, 60000); nav(); gallery(); modalInit(); demoBar();
})();
