(function () {
  "use strict";
  var F = window.FASAI, U = window.FASAI_U, $ = U.$, $$ = U.$$;
  var DURS = [45, 60, 90];
  function byId(id) { return F.massages.filter(function (m) { return m.id === id; })[0]; }
  function label(m, d) { return m.name + ", " + U.dur(d) + ", €" + m.p[d]; }

  /* ---------- prijslijst ---------- */
  function pbtn(m, d, withLabel) {
    return '<button type="button" class="pbtn" data-pick="' + m.id + "|" + d + '" aria-label="' + U.esc(m.name + ", " + U.durLong(d) + ", " + m.p[d] + " euro, kies voor je afspraak") + '">' +
      "<small>" + U.dur(d) + "</small>€" + m.p[d] + "</button>";
  }
  $("[data-prices]").innerHTML = F.massages.map(function (m) {
    return '<li class="price"><div><h3>' + U.esc(m.name) + "</h3><p>" + U.esc(m.desc) + "</p></div>" +
      DURS.map(function (d) { return m.p[d] ? pbtn(m, d) : '<span class="pnone" aria-hidden="true">·</span>'; }).join("") + "</li>";
  }).join("");

  /* ---------- afspraakformulier ---------- */
  var form = $("[data-aform]"), sel = $("[data-amassage]"), day = $("[data-aday]"), time = $("[data-atime]");
  var hint = $("[data-ahint]"), sum = $("[data-asum]"), err = $("[data-aerr]");
  sel.innerHTML = '<option value="">Kies een massage</option>' + F.massages.map(function (m) {
    return DURS.filter(function (d) { return m.p[d]; }).map(function (d) {
      return '<option value="' + m.id + "|" + d + '">' + U.esc(label(m, d)) + "</option>";
    }).join("");
  }).join("");

  var now = U.now();
  day.min = U.iso(now);
  day.max = U.iso(new Date(now.getFullYear(), now.getMonth() + 3, now.getDate()));

  function chosen() {
    if (!sel.value) return null;
    var p = sel.value.split("|"), m = byId(p[0]);
    return m ? { m: m, d: +p[1] } : null;
  }
  function fillTimes() {
    var keep = time.value, c = chosen(), d = day.value ? U.parse(day.value) : null;
    var opts = '<option value="">Kies een uur</option>';
    hint.textContent = "";
    if (d) {
      var h = U.hoursOn(d);
      if (!h) {
        var n = U.nextOpen(d);
        hint.textContent = "Op " + U.DAYS[d.getDay()] + " is Fasai gesloten." + (n ? " De eerstvolgende open dag is " + U.nice(n) + "." : "");
      } else {
        var len = c ? c.d : 60, start = U.min(h[0]), end = U.min(h[1]) - len, n2 = U.now();
        if (U.iso(d) === U.iso(n2)) start = Math.max(start, Math.ceil((n2.getHours() * 60 + n2.getMinutes() + 30) / 30) * 30);
        var count = 0;
        for (var t = start; t <= end; t += 30) { opts += '<option value="' + U.hm(t) + '">' + U.hm(t) + "</option>"; count++; }
        hint.textContent = count ? U.cap(U.nice(d)) + ", open van " + h[0] + " tot " + h[1] + "." : "Vandaag is er geen uur meer vrij voor deze massage. Kies een andere dag.";
      }
    }
    time.innerHTML = opts;
    if (keep && time.querySelector('option[value="' + keep + '"]')) time.value = keep;
  }
  function summary() {
    var c = chosen();
    sum.innerHTML = c ? U.esc(c.m.name) + ", " + U.durLong(c.d) + " <b>€" + c.m.p[c.d] + "</b>" : "";
    $$(".pbtn").forEach(function (b) { b.classList.toggle("sel", b.dataset.pick === sel.value); });
  }
  function pick(v, scroll) {
    sel.value = v; fillTimes(); summary(); clearMiss(sel);
    if (scroll) {
      var top = $("#afspraak").getBoundingClientRect().top + window.scrollY - 60;
      window.scrollTo({ top: top, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    }
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-pick]");
    if (b) pick(b.dataset.pick, true);
  });
  sel.addEventListener("change", function () { fillTimes(); summary(); clearMiss(sel); });
  day.addEventListener("change", function () { fillTimes(); clearMiss(day); });
  time.addEventListener("change", function () { clearMiss(time); });

  function miss(el) { el.closest(".f").classList.add("miss"); }
  function clearMiss(el) { el.closest(".f").classList.remove("miss"); }
  form.addEventListener("input", function (e) { if (e.target.closest(".f")) clearMiss(e.target); });

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var via = (e.submitter && e.submitter.dataset.via) || "whatsapp";
    var c = chosen(), name = $("[data-aname]").value.trim(), phone = $("[data-aphone]").value.trim(), note = $("[data-anote]").value.trim();
    var d = day.value ? U.parse(day.value) : null, need = [];
    $$(".f.miss", form).forEach(function (f) { f.classList.remove("miss"); });
    if (!c) { need.push("een massage"); miss(sel); }
    if (!d || !U.hoursOn(d)) { need.push("een dag waarop Fasai open is"); miss(day); }
    if (!time.value) { need.push("een uur"); miss(time); }
    if (!name) { need.push("je naam"); miss($("[data-aname]")); }
    var digits = phone.replace(/\D/g, "");
    if (via === "mail" && digits.length < 9) { need.push("een telefoonnummer"); miss($("[data-aphone]")); }
    else if (phone && digits.length < 9) { need.push("een volledig telefoonnummer"); miss($("[data-aphone]")); }
    if (need.length) {
      err.textContent = "Nog nodig: " + (need.length > 1 ? need.slice(0, -1).join(", ") + " en " + need[need.length - 1] : need[0]) + ".";
      return;
    }
    err.textContent = "";
    var body = "Hallo Fasai, ik wil graag een afspraak.\n\n" +
      "Massage: " + c.m.name + ", " + U.durLong(c.d) + " (€" + c.m.p[c.d] + ")\n" +
      "Wanneer: " + U.nice(d) + " om " + time.value + "\n" +
      "Naam: " + name + "\n" +
      (phone ? "Telefoon: " + phone + "\n" : "") +
      (note ? "Opmerking: " + note + "\n" : "") +
      "\nIs dat uur nog vrij?";
    U.send(via, "Afspraak " + U.nice(d) + " om " + time.value, body);
  });
  fillTimes();

  /* ---------- welke massage ---------- */
  var adv = $("[data-advice]");
  function advise() {
    var w = ($('input[name=why]:checked') || {}).value, l = +(($('input[name=len]:checked') || {}).value || 0);
    if (!w) { adv.innerHTML = ""; return; }
    var list = F.massages.filter(function (m) { return m.why.indexOf(w) > -1; }), note = "";
    if (l) {
      var fit = list.filter(function (m) { return m.p[l]; });
      if (!fit.length) {
        var other = F.massages.filter(function (m) { return m.p[l] && (m.why.indexOf(w) > -1 || m.id === "vrij"); });
        if (w !== "samen" && other.length) fit = other;
        else note = "Niet in " + U.durLong(l) + ". Dit komt het dichtst in de buurt.";
      }
      if (fit.length) list = fit;
      if ((l === 45 || l === 90) && w !== "samen" && list.indexOf(byId("vrij")) < 0) list.push(byId("vrij"));
    }
    list = list.slice(0, 3);
    adv.innerHTML = (note ? '<p class="adv-note">' + note + "</p>" : "") + list.map(function (m) {
      var ds = DURS.filter(function (d) { return m.p[d] && (!l || d === l || !m.p[l]); });
      return '<div class="adv"><h3>' + U.esc(m.name) + "</h3><p>" + U.esc(m.desc) + '</p><div class="chips">' + ds.map(function (d) { return pbtn(m, d); }).join("") + "</div></div>";
    }).join("") + '<p class="adv-note">Tik op een prijs om die massage in je afspraak te zetten.</p>';
    summary();
  }
  $$("[data-quiz] input").forEach(function (i) { i.addEventListener("change", advise); });
})();
