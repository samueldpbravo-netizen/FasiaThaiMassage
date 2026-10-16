/* Site behaviour: page transitions (the lotus stays alive between pages), language, menu, hours, copy buttons. */
(function () {
  "use strict";
  var D = window.FASAI, MENU = D.menu;
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var lang = "nl";
  try { lang = localStorage.getItem("fasai-lang") || "nl"; } catch (e) {}
  var sel = 0, dur = 60, busy = false;

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }
  function money(v) { return "€" + v; }
  function durs(m) { return Object.keys(m.p).map(Number).sort(function (a, b) { return a - b; }); }
  function pricesText(m) { return durs(m).map(function (d) { return d + "′ " + money(m.p[d]); }).join("  ·  "); }
  function find(k) { for (var i = 0; i < MENU.length; i++) if (MENU[i].k === k) return i; return 0; }
  function msgText(m, d) {
    return lang === "nl"
      ? "Dag, ik wil graag een afspraak maken voor " + m.n.nl + " (" + d + " min). Wanneer is er plaats?"
      : "Hello, I would like to book " + m.n.en + " (" + d + " min). When do you have a free slot?";
  }
  function T(nl, en) { return lang === "nl" ? nl : en; }
  function glowFor(m) { if (window.FasaiLotus) FasaiLotus.glow(m && m.k === "hot" ? 1.2 : 0.4); }

  /* ---------- planner (kaart) ---------- */
  function renderMenu() {
    var ul = $("#menu"); if (!ul) return; ul.innerHTML = "";
    MENU.forEach(function (m, i) {
      var li = document.createElement("li"), b = document.createElement("button");
      b.type = "button"; b.setAttribute("role", "option"); b.setAttribute("aria-selected", i === sel ? "true" : "false");
      b.innerHTML = '<span class="n"></span><span class="p"></span><span class="dd"></span>';
      $(".n", b).textContent = m.n[lang]; $(".p", b).textContent = pricesText(m); $(".dd", b).textContent = m.d[lang];
      b.addEventListener("click", function () {
        sel = i; var ds = durs(m); if (ds.indexOf(dur) < 0) dur = ds[0];
        glowFor(m); renderMenu(); renderTicket();
      });
      li.appendChild(b); ul.appendChild(li);
    });
  }
  function renderTicket() {
    var t = $("#ticket"); if (!t) return;
    var m = MENU[sel], ds = durs(m); if (ds.indexOf(dur) < 0) dur = ds[0];
    t.innerHTML = '<span class="tag"></span><h3></h3><p class="note" id="tdesc"></p><div class="dur" role="group"></div><div class="price"></div><div class="msg"></div>' +
      '<div class="contact-line"><button class="mini" type="button" id="copymsg"></button></div>' +
      '<div class="contact-line"><b></b><button class="mini" type="button" id="copyph"></button><a class="mini" id="callph"></a></div><p class="note" id="tnote"></p>';
    $(".tag", t).textContent = T("Jouw keuze", "Your choice");
    $("h3", t).textContent = m.n[lang]; $("#tdesc", t).textContent = m.d[lang];
    var dd = $(".dur", t);
    ds.forEach(function (d) {
      var b = document.createElement("button"); b.type = "button"; b.textContent = d + " min"; b.setAttribute("aria-pressed", d === dur ? "true" : "false");
      b.addEventListener("click", function () { dur = d; renderTicket(); }); dd.appendChild(b);
    });
    $(".price", t).textContent = money(m.p[dur]);
    $(".msg", t).textContent = msgText(m, dur);
    $("#copymsg", t).textContent = T("Kopieer bericht", "Copy message"); $("#copymsg", t).setAttribute("data-copy", msgText(m, dur));
    var line = t.querySelectorAll(".contact-line")[1];
    $("b", line).textContent = D.phone;
    $("#copyph", t).textContent = T("Kopieer", "Copy"); $("#copyph", t).setAttribute("data-copy", D.phone);
    $("#callph", t).textContent = T("Bel", "Call"); $("#callph", t).setAttribute("href", "tel:" + D.phone.replace(/\s/g, ""));
    $("#tnote", t).textContent = T("Bel of mail om een tijdstip af te spreken.", "Call or e-mail to agree on a time.");
  }
  function renderTable() {
    var tb = $("#ptable"); if (!tb) return;
    var h = "<thead><tr><th>" + T("Massage", "Massage") + "</th><th>45 min</th><th>60 min</th><th>90 min</th></tr></thead><tbody>";
    MENU.forEach(function (m) {
      h += "<tr><td>" + m.n[lang].replace(/&/g, "&amp;") + "</td>";
      [45, 60, 90].forEach(function (d) { h += m.p[d] ? "<td>" + money(m.p[d]) + "</td>" : '<td class="na">–</td>'; });
      h += "</tr>";
    });
    tb.innerHTML = h + "</tbody>";
  }

  /* ---------- link lists built from the same data ---------- */
  function renderFeatured() {
    var c = $("#featured"); if (!c) return; c.innerHTML = "";
    D.featured.forEach(function (k) {
      var m = MENU[find(k)], ds = durs(m), a = document.createElement("a");
      a.className = "feat panel tilt rv"; a.href = "kaart.html"; a.setAttribute("data-sel", k);
      a.innerHTML = "<h3></h3><p></p><div class='fp'></div>";
      $("h3", a).textContent = m.n[lang]; $("p", a).textContent = m.d[lang];
      $(".fp", a).innerHTML = money(m.p[ds[0]]) + "<small>" + ds[0] + " min</small>";
      c.appendChild(a);
    });
  }
  function renderChips() {
    var c = $("#chips"); if (!c) return; c.innerHTML = "";
    MENU.forEach(function (m) {
      var a = document.createElement("a"); a.className = "chip panel"; a.href = "kaart.html"; a.setAttribute("data-sel", m.k);
      a.innerHTML = "<b></b><span></span>"; $("b", a).textContent = m.n[lang]; $("span", a).textContent = pricesText(m).split("  ·  ")[0];
      c.appendChild(a);
    });
  }

  /* ---------- hours + live status (Europe/Brussels) ---------- */
  var DAYS = [["Mon", "Maandag", "Monday"], ["Tue", "Dinsdag", "Tuesday"], ["Wed", "Woensdag", "Wednesday"], ["Thu", "Donderdag", "Thursday"], ["Fri", "Vrijdag", "Friday"], ["Sat", "Zaterdag", "Saturday"], ["Sun", "Zondag", "Sunday"]];
  function now() {
    var f = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Brussels", weekday: "short", hour: "2-digit", minute: "2-digit", hour12: false });
    var o = {}; f.formatToParts(new Date()).forEach(function (p) { o[p.type] = p.value; });
    return { wd: o.weekday, h: (+o.hour) % 24 };
  }
  function renderHours() {
    var tb = $("#hours"); if (!tb) return; var n = now(); tb.innerHTML = "";
    DAYS.forEach(function (d) {
      var tr = document.createElement("tr"); tr.className = (d[0] === n.wd ? "today" : "") + (d[0] === "Sun" ? " closed" : "");
      var a = document.createElement("td"), b = document.createElement("td");
      a.textContent = lang === "nl" ? d[1] : d[2];
      b.textContent = d[0] === "Sun" ? T("Gesloten", "Closed") : "10:00 – 22:00";
      tr.appendChild(a); tr.appendChild(b); tb.appendChild(tr);
    });
  }
  function renderStatus() {
    var n = now(), open = n.wd !== "Sun" && n.h >= 10 && n.h < 22, txt;
    if (open) txt = T("Nu open · tot 22:00", "Open now · until 22:00");
    else if (n.wd === "Sun" || (n.wd === "Sat" && n.h >= 22)) txt = T("Nu gesloten · open op maandag vanaf 10:00", "Closed now · opens Monday at 10:00");
    else if (n.h < 10) txt = T("Nu gesloten · opent om 10:00", "Closed now · opens at 10:00");
    else txt = T("Nu gesloten · morgen vanaf 10:00", "Closed now · tomorrow from 10:00");
    $$("[data-status]").forEach(function (el) {
      el.className = "status" + (open ? " open" : "");
      el.innerHTML = "<i></i><span></span>"; $("span", el).textContent = txt;
    });
  }
  setInterval(renderStatus, 60000);

  /* ---------- language ---------- */
  function applyLang() {
    document.documentElement.lang = lang;
    $("#l-nl").setAttribute("aria-pressed", String(lang === "nl")); $("#l-en").setAttribute("aria-pressed", String(lang === "en"));
    $$("[data-en]").forEach(function (el) {
      if (el.getAttribute("data-nl") === null) el.setAttribute("data-nl", el.innerHTML);
      el.innerHTML = lang === "en" ? el.getAttribute("data-en") : el.getAttribute("data-nl");
    });
    renderAll();
  }
  function setLang(l) { lang = l; try { localStorage.setItem("fasai-lang", l); } catch (e) {} applyLang(); }
  function renderAll() {
    renderMenu(); renderTicket(); renderTable(); renderFeatured(); renderChips(); renderHours(); renderStatus();
  }

  /* ---------- nav state ---------- */
  function markNav() {
    var page = ($("#app") || {}).getAttribute ? $("#app").getAttribute("data-page") : "";
    $$(".nav-links a").forEach(function (a) {
      if (a.getAttribute("data-page") === page) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
    document.body.classList.remove("menu-open");
    var bg = $("#burger"); if (bg) bg.setAttribute("aria-expanded", "false");
  }

  /* ---------- page transitions: swap #app, keep the canvas ---------- */
  function sameSite(a) {
    if (!a || a.target === "_blank" || a.hasAttribute("download")) return false;
    var h = a.getAttribute("href"); if (!h || /^(https?:|mailto:|tel:|#)/.test(h)) return false;
    return /\.html?$/.test(h.split("#")[0].split("?")[0]) || h === "./" || h === "/";
  }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function go(url, push) {
    if (busy) return; busy = true;
    var app = $("#app"); app.classList.add("leaving");
    Promise.all([fetch(url, { credentials: "same-origin" }), wait(reduce ? 0 : 260)]).then(function (r) {
      var res = r[0]; if (!res.ok) throw new Error("load");
      return res.text();
    }).then(function (html) {
      var doc = new DOMParser().parseFromString(html, "text/html"), next = doc.getElementById("app");
      if (!next) throw new Error("shape");
      document.title = doc.title || document.title;
      app.innerHTML = next.innerHTML; app.setAttribute("data-page", next.getAttribute("data-page") || "");
      window.scrollTo(0, 0);
      if (push) { try { history.pushState({}, "", url); } catch (e) {} }
      markNav(); applyLang();
      if (window.FasaiLotus) { FasaiLotus.refresh(); FasaiLotus.pulse(); glowFor(null); }
      try { app.setAttribute("tabindex", "-1"); app.focus({ preventScroll: true }); } catch (e) {}
      requestAnimationFrame(function () { app.classList.remove("leaving"); busy = false; if (window.FasaiLotus) FasaiLotus.refresh(); });
    }).catch(function () {
      busy = false; window.location.href = url;
    });
  }
  document.addEventListener("click", function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest("a"); if (!a || !sameSite(a)) return;
    var ds = a.getAttribute("data-sel"); if (ds) { sel = find(ds); var ds2 = durs(MENU[sel]); if (ds2.indexOf(dur) < 0) dur = ds2[0]; }
    e.preventDefault();
    var href = a.getAttribute("href"); if (href === "./" || href === "/") href = "index.html";
    if (href === location.pathname.split("/").pop()) { window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" }); return; }
    go(href, true);
  });
  window.addEventListener("popstate", function () { go(location.pathname.split("/").pop() || "index.html", false); });

  /* ---------- copy buttons ---------- */
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-copy]"); if (!b) return;
    var txt = b.getAttribute("data-copy"), old = b.textContent;
    function done() { b.textContent = T("Gekopieerd", "Copied"); setTimeout(function () { b.textContent = old; }, 1400); }
    function fallback() {
      try { var ta = document.createElement("textarea"); ta.value = txt; ta.style.cssText = "position:fixed;opacity:0"; document.body.appendChild(ta); ta.select(); document.execCommand("copy"); document.body.removeChild(ta); done(); } catch (_) {}
    }
    try { navigator.clipboard.writeText(txt).then(done, fallback); } catch (_) { fallback(); }
  });

  /* ---------- card tilt (delegated, works after page swaps) ---------- */
  document.addEventListener("pointermove", function (e) {
    if (e.pointerType !== "mouse" || reduce) return;
    var c = e.target.closest && e.target.closest(".tilt"); if (!c) return;
    var r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    c.style.setProperty("--ry", ((x - 0.5) * 12) + "deg"); c.style.setProperty("--rx", ((0.5 - y) * 10) + "deg");
    c.style.setProperty("--gx", (x * 100) + "%"); c.style.setProperty("--gy", (y * 100) + "%"); c.style.setProperty("--go", "1");
  });
  document.addEventListener("pointerout", function (e) {
    var c = e.target.closest && e.target.closest(".tilt"); if (!c || c.contains(e.relatedTarget)) return;
    c.style.setProperty("--rx", "0deg"); c.style.setProperty("--ry", "0deg"); c.style.setProperty("--go", "0");
  });

  /* ---------- boot ---------- */
  function boot() {
    $("#l-nl").addEventListener("click", function () { setLang("nl"); });
    $("#l-en").addEventListener("click", function () { setLang("en"); });
    var bg = $("#burger");
    if (bg) bg.addEventListener("click", function () {
      var o = document.body.classList.toggle("menu-open"); bg.setAttribute("aria-expanded", String(o));
    });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") { document.body.classList.remove("menu-open"); if (bg) bg.setAttribute("aria-expanded", "false"); } });
    markNav(); applyLang();
    try { if (window.FasaiLotus) FasaiLotus.init(); } catch (e) {}
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
