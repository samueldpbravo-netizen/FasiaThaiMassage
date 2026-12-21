/* De groene gordijnen uit het salon van Fasai. Ze schuiven open als je de pagina opent en bewegen even mee met de muis. */
(function () {
  "use strict";
  var cv = document.querySelector("[data-cloth]");
  if (!cv || !cv.getContext) return;
  var ctx = cv.getContext("2d"), calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var W = 0, H = 0, dpr = 1, small = false, open = calm ? 1 : 0, breeze = 0, push = 0, raf = 0, t0 = 0, seen = true;
  var ROWS = 26;

  function smooth(x) { x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); }
  function mix(a, b, t) { return a + (b - a) * t; }

  /* binnenrand van het open gordijn: breed bovenaan, samengebonden bij het koord, daarna weer losser */
  function edge(v) {
    var tie = small ? .47 : .6, top = small ? .3 : .31, pin = small ? .07 : .085, bot = small ? .12 : .15;
    if (v < tie) { var q = v / tie; return W * mix(top, pin, Math.pow(smooth(q), 1.15) * .75 + q * q * .25); }
    return W * mix(pin, bot, Math.pow((v - tie) / (1 - tie), .62));
  }

  function side(sign, time) {
    var folds = small ? 6 : 10, strips = small ? 84 : 170, tie = small ? .47 : .6;
    var closed = W / 2 + 8, xs = [], i, r, u, v;
    for (i = 0; i <= strips; i++) {
      u = i / strips;
      var col = [];
      for (r = 0; r <= ROWS; r++) {
        v = r / ROWS;
        var e = mix(closed, edge(v), open), ph = u * folds * Math.PI * 2;
        var amp = e / folds * .3;
        var x = e * u + Math.sin(ph + v * 1.1) * amp * (.35 + .65 * u);
        var free = v < tie ? v / tie : 1 - (v - tie) * .4;
        x += Math.sin(time * 1.7 + v * 3 + u * 2) * breeze * u * free * (small ? 5 : 10) + push * sign * u * free * 9;
        col.push(sign > 0 ? x : W - x);
      }
      xs.push(col);
    }
    for (i = 0; i < strips; i++) {
      u = (i + .5) / strips;
      var a = u * folds * Math.PI * 2, s = .5 + .5 * Math.cos(a + .5), fine = .5 + .5 * Math.cos(a * 2.7 + 1.3);
      var lit = s * .78 + fine * .22, warm = Math.pow(u, 3) * (.35 + .65 * s) * open;
      var base = [mix(12, 62, lit) + warm * 74, mix(38, 104, lit) + warm * 40, mix(34, 90, lit) + warm * 8];
      var g = ctx.createLinearGradient(0, 0, 0, H);
      function c(k) { return "rgb(" + base.map(function (n) { return Math.round(n * k); }).join(",") + ")"; }
      g.addColorStop(0, c(.5));
      g.addColorStop(.16, c(.88));
      g.addColorStop(tie - .12, c(1));
      g.addColorStop(tie, c(mix(.95, .5, open)));
      g.addColorStop(tie + .09, c(.92));
      g.addColorStop(1, c(.6));
      ctx.fillStyle = g;
      ctx.beginPath();
      var A = xs[i], B = xs[i + 1], ov = sign * .8;
      ctx.moveTo(A[0], 0);
      for (r = 1; r <= ROWS; r++) ctx.lineTo(A[r], H * r / ROWS);
      for (r = ROWS; r >= 0; r--) ctx.lineTo(B[r] + ov, H * r / ROWS);
      ctx.fill();
    }
    /* gouden koord */
    if (open > .55) {
      var k = smooth((open - .55) / .45), y = H * tie, w = edge(tie) * 1.16 + (push * sign) * 9, th = small ? 8 : 13;
      ctx.save();
      ctx.globalAlpha = k;
      if (sign < 0) { ctx.translate(W, 0); ctx.scale(-1, 1); }
      for (var p = 0; p < 2; p++) {
        ctx.beginPath();
        ctx.moveTo(-6, y - th * 1.4);
        ctx.quadraticCurveTo(w * .62, y + th * 1.7, w, y - th * .1);
        ctx.lineWidth = p ? th * .8 : th;
        ctx.strokeStyle = p ? "#d59a3f" : "rgba(8,22,19,.55)";
        ctx.lineCap = "round";
        if (!p) { ctx.save(); ctx.translate(0, th * .5); ctx.stroke(); ctx.restore(); } else ctx.stroke();
      }
      ctx.setLineDash([2, small ? 4 : 6]);
      ctx.lineCap = "butt";
      ctx.lineWidth = th * .8;
      ctx.strokeStyle = "rgba(108,62,14,.55)";
      ctx.stroke();
      ctx.restore();
    }
  }

  function draw(time) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    side(1, time); side(-1, time);
  }
  function size() {
    var r = cv.getBoundingClientRect();
    if (Math.abs(r.width - W) < 1 && Math.abs(r.height - H) < 1) return;
    W = r.width; H = r.height; small = W < 700;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    draw(performance.now() / 1000);
  }
  function loop(now) {
    raf = 0;
    if (!t0) t0 = now;
    if (open < 1) {
      var q = Math.min(1, Math.max(0, (now - t0 - 250) / 1900));
      open = 1 - Math.pow(1 - q, 3.2);
      breeze = Math.sin(q * Math.PI) * .9 + .25 * q;
    } else { breeze *= .972; push *= .94; }
    draw(now / 1000);
    if (seen && (open < 1 || breeze > .012 || Math.abs(push) > .012)) raf = requestAnimationFrame(loop);
  }
  function wake() { if (!raf && seen && !calm) raf = requestAnimationFrame(loop); }

  size();
  window.addEventListener("resize", size);
  if (calm) return;
  if (window.IntersectionObserver) new IntersectionObserver(function (e) { seen = e[0].isIntersecting; if (seen && open < 1) wake(); }).observe(cv);
  var px = null;
  window.addEventListener("pointermove", function (e) {
    if (e.pointerType !== "mouse" || open < 1 || !seen) return;
    if (px !== null) {
      var d = Math.max(-1, Math.min(1, (e.clientX - px) / 60));
      breeze = Math.min(1, breeze + Math.abs(d) * .08);
      push = Math.max(-1, Math.min(1, push + d * .06));
      wake();
    }
    px = e.clientX;
  }, { passive: true });
  wake();
})();
