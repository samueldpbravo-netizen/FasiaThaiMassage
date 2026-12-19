(function () {
  "use strict";
  var F = window.FASAI, U = window.FASAI_U, $ = U.$, $$ = U.$$;
  var form = $("[data-bform]"), sel = $("[data-bmassage]"), amount = $("[data-bamount]");
  var fFor = $("[data-bfor]"), fFrom = $("[data-bfrom]"), msg = $("[data-bmsg]"), err = $("[data-berr]");

  sel.innerHTML = F.massages.map(function (m) {
    return [45, 60, 90].filter(function (d) { return m.p[d]; }).map(function (d) {
      return '<option value="' + m.id + "|" + d + '">' + U.esc(m.name + ", " + U.dur(d) + ", €" + m.p[d]) + "</option>";
    }).join("");
  }).join("");

  function kind() { return ($('input[name=kind]:checked', form) || {}).value || "massage"; }
  function chosen() {
    var p = sel.value.split("|"), m = F.massages.filter(function (x) { return x.id === p[0]; })[0];
    return { m: m, d: +p[1] };
  }
  function eur() { var v = Math.round(+amount.value || 0); return v; }

  function preview() {
    var k = kind();
    $("[data-bmassage-wrap]").hidden = k !== "massage";
    $("[data-bamount-wrap]").hidden = k !== "bedrag";
    if (k === "massage") {
      var c = chosen();
      $("[data-vwhat]").textContent = c.m.name;
      $("[data-vprice]").textContent = U.durLong(c.d);
    } else {
      $("[data-vwhat]").textContent = "Tegoed";
      $("[data-vprice]").textContent = "€" + (eur() || "…") + ", voor een massage naar keuze";
    }
    $("[data-vfor]").textContent = fFor.value.trim() || "…";
    $("[data-vfrom]").textContent = fFrom.value.trim() || "…";
    $("[data-vmsg]").textContent = msg.value.trim();
    $("[data-bcount]").textContent = msg.value.length + " van 120";
  }
  form.addEventListener("input", function (e) { preview(); var f = e.target.closest(".f"); if (f) f.classList.remove("miss"); });
  form.addEventListener("change", preview);

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var via = (e.submitter && e.submitter.dataset.via) || "whatsapp";
    var need = [], name = $("[data-bname]").value.trim(), phone = $("[data-bphone]").value.trim();
    $$(".f.miss", form).forEach(function (f) { f.classList.remove("miss"); });
    function miss(el) { el.closest(".f").classList.add("miss"); }
    if (kind() === "bedrag" && (eur() < 20 || eur() > 500)) { need.push("een bedrag tussen €20 en €500"); miss(amount); }
    if (!fFor.value.trim()) { need.push("voor wie de bon is"); miss(fFor); }
    if (!name) { need.push("je naam"); miss($("[data-bname]")); }
    if (phone.replace(/\D/g, "").length < 9) { need.push("je telefoonnummer"); miss($("[data-bphone]")); }
    if (need.length) {
      err.textContent = "Nog nodig: " + (need.length > 1 ? need.slice(0, -1).join(", ") + " en " + need[need.length - 1] : need[0]) + ".";
      return;
    }
    err.textContent = "";
    var what;
    if (kind() === "massage") { var c = chosen(); what = c.m.name + ", " + U.durLong(c.d) + " (€" + c.m.p[c.d] + ")"; }
    else what = "tegoed van €" + eur();
    var body = "Hallo Fasai, ik wil graag een cadeaubon kopen.\n\n" +
      "Bon: " + what + "\n" +
      "Voor: " + fFor.value.trim() + "\n" +
      (fFrom.value.trim() ? "Van: " + fFrom.value.trim() + "\n" : "") +
      (msg.value.trim() ? "Boodschap op de bon: " + msg.value.trim() + "\n" : "") +
      "\nMijn naam: " + name + "\nMijn telefoon: " + phone + "\n\n" +
      "Wanneer kan ik de bon komen betalen en ophalen?";
    U.send(via, "Cadeaubon voor " + fFor.value.trim(), body);
  });
  preview();
})();
