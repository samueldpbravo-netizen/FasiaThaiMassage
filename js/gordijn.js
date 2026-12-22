/* De groene gordijnen van Fasai, als stof in 3D (WebGL, zonder bibliotheek).
   De bovenkant wordt opengetrokken, de rest hangt eraan: de onderkant loopt na en hangt dan rustig uit.
   De plooien schuiven eerst samen aan de binnenkant, net als bij een echt gordijn op een rail. */
(function () {
  "use strict";
  var cv = document.querySelector("[data-cloth]");
  if (!cv) return;
  var hero = cv.parentNode, calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var opt = { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: "low-power" };
  var gl = cv.getContext("webgl", opt);
  if (!gl) { hero.classList.add("no-gl", "ready"); return; }

  var M = 16;                       /* punten in de hoogte waarmee we het hangen uitrekenen */
  var W = 0, H = 0, dpr = 1, S = {}; /* maten */
  var pos = new Float32Array(M), vel = new Float32Array(M);
  var cloth, soft, buf = {}, raf = 0, start = 0, prev = 0, slow = 0, stil = 0, wacht = .35, klok = 0, done = calm, seen = true;

  /* ---------- stof ---------- */
  var PLACE = [
    "uniform float n, p0, pm, len, seed;",
    /* waar ligt punt u van de stof (0 = muur, 1 = binnenrand) als het gordijn hier w breed is: x, diepte, vorm */
    "vec3 place(float u, float v, float w) {",
    "  float s = u + .011 * sin(u * 19. + v * 1.5 + seed) + .006 * sin(u * 43. - v * 2.3 + seed * 2.);",
    "  float f = mix(-.3, 1.3, clamp((w / n - pm) / (p0 - pm), 0., 1.)), k = .075;",
    "  float a = p0 - pm, q0 = log(1. + exp(-f / k));",
    "  float X = pm * s + a * (s - k * (log(1. + exp((s - f) / k)) - q0));",
    "  float X1 = pm + a * (1. - k * (log(1. + exp((1. - f) / k)) - q0));",
    "  float p = (pm + a / (1. + exp((s - f) / k))) * w / (X1 * n);",
    "  float t = 6.28318 * n * s, i = floor(n * s + .25);",
    "  float A = .34 * sqrt(max(len * len - p * p, 0.)) * (.86 + .2 * sin(i * 2.4 + seed * 3.)) * (.62 + .38 * smoothstep(0., .3, v));",
    "  float shape = sin(t) + .2 * sin(2. * t + 1.2 + v * .8);",
    "  float B = .118 * p * smoothstep(p0 * .85, pm * 1.5, p);",
    "  return vec3(X / X1 * w - B * sin(2. * t), A * shape, shape);",
    "}"
  ].join("\n");

  var VS = [
    "precision highp float;",
    "attribute vec2 a; uniform vec2 size; uniform float side, hem, E[" + M + "]; varying vec3 c;",
    PLACE,
    "float edge(float v) {",
    "  float f = v * " + (M - 1) + ".; int i = int(min(floor(f), " + (M - 2) + ".)); float t = f - float(i);",
    "  float a = E[i == 0 ? 0 : i - 1], b = E[i], d = E[i + 1], e = E[i > " + (M - 3) + " ? " + (M - 1) + " : i + 2];",
    "  return b + .5 * t * (d - a + t * (2. * a - 5. * b + 4. * d - e + t * (3. * (b - d) + e - a)));",
    "}",
    "void main() {",
    "  float w = edge(a.y) * (1. + .05 * a.y * a.y);",
    "  vec3 q = place(a.x, a.y, w);",
    "  q.x -= 10. * (1. - a.x); float x = side > 0. ? q.x : size.x - q.x, y = a.y * hem + q.y * .2 * (a.y * 1.5 - .35);",
    "  c = vec3(a, w);",
    "  gl_Position = vec4(x / size.x * 2. - 1., 1. - y / size.y * 2., -q.y / 900. - side * .07, 1.);",
    "}"
  ].join("\n");

  var FS = [
    "precision highp float;",
    "varying vec3 c; uniform float side, hem;",
    PLACE,
    "float h(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }",
    "float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }",
    "void main() {",
    "  float u = c.x, v = c.y, e = .02 / n;",
    "  vec3 a = place(u - e, v, c.z), b = place(u + e, v, c.z), m = place(u, v, c.z);",
    "  vec2 t = b.xy - a.xy;",
    "  float back = step(t.x, 0.);",
    "  vec3 N = normalize(vec3(-t.y * side, .1 * length(t), abs(t.x) + .0001));",
    "  vec3 L = normalize(vec3(side * .62, .38, .7)), V = vec3(0., 0., 1.);",
    "  float d = clamp(dot(N, L) * .8 + .2, 0., 1.);",
    "  float ao = smoothstep(-1.25, .75, m.z);",
    /* zijde: een brede zachte glans en een smalle streep licht op de kop van elke plooi */
    "  float g = max(dot(N, normalize(L + V)), 0.);",
    "  float sheen = pow(g, 7.) * .3 + pow(g, 42.) * .34;",
    "  vec2 th = vec2(u * n * len, v * hem);",
    "  float weave = (noise(vec2(th.x * .05, th.y * 1.1)) - .5) * .085 + (noise(vec2(th.x * 1.3, th.y * .035)) - .5) * .06;",
    "  vec3 dark = vec3(.030, .105, .090), mid = vec3(.150, .345, .295), hi = vec3(.560, .735, .640), gold = vec3(.86, .74, .47);",
    "  float lit = d * mix(.3, 1., ao);",
    "  vec3 col = mix(dark, mid, smoothstep(.02, .78, lit));",
    "  col = mix(col, hi, sheen * mix(.35, 1., ao));",
    "  col += gold * pow(1. - N.z, 2.5) * .11 * ao * d;",
    /* daglicht dat van opzij door de dunne stof schijnt, het sterkst aan de binnenrand */
    "  col += vec3(.20, .30, .19) * pow(u, 5.) * .34 * (.4 + .6 * ao);",
    "  col *= 1. + weave * 1.5;",
    "  col *= mix(.5, 1., smoothstep(0., .13, v)) * mix(1., .8, smoothstep(.72, 1., v));",
    "  col *= 1. - .42 * back;",
    /* gestikte zoom onderaan en aan de binnenrand */
    "  float z1 = ((1. - v) * hem - 26.) / 1.1, z2 = (1. - u) * n * len - 11.;",
    "  col *= 1. - .3 * min(exp(-z1 * z1) + exp(-z2 * z2), 1.);",
    "  gl_FragColor = vec4(col, 1.);",
    "}"
  ].join("\n");

  /* schaduw op de muur naast het gordijn en op de vloer eronder */
  var SV = "precision highp float; attribute vec4 a; uniform vec2 size; varying vec2 t; void main() { t = a.zw; gl_Position = vec4(a.x / size.x * 2. - 1., 1. - a.y / size.y * 2., .9, 1.); }";
  var SF = "precision highp float; varying vec2 t; void main() { float a = pow(max(1. - t.x, 0.), 2.2) * t.y; gl_FragColor = vec4(vec3(.10, .13, .09) * a, a); }";

  function program(vs, fs, names) {
    var p = gl.createProgram();
    [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(function (x) {
      var s = gl.createShader(x[0]); gl.shaderSource(s, x[1]); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    });
    gl.bindAttribLocation(p, 0, "a"); gl.linkProgram(p);
    var o = { p: p };
    names.forEach(function (k) { o[k] = gl.getUniformLocation(p, k); });
    return o;
  }
  function init() {
    cloth = program(VS, FS, ["size", "side", "hem", "E", "n", "p0", "pm", "len", "seed"]);
    soft = program(SV, SF, ["size"]);
    buf.v = gl.createBuffer(); buf.i = gl.createBuffer(); buf.s = gl.createBuffer();
    gl.enableVertexAttribArray(0);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    W = 0; size();
  }

  function mesh() {
    var cols = S.n * 40, rows = 40, v = new Float32Array((cols + 1) * (rows + 1) * 2), ix = new Uint16Array(cols * rows * 6), k = 0, r, i;
    for (r = 0; r <= rows; r++) for (i = 0; i <= cols; i++) { v[k++] = i / cols; v[k++] = r / rows; }
    k = 0;
    for (r = 0; r < rows; r++) for (i = 0; i < cols; i++) { var q = r * (cols + 1) + i; ix[k++] = q; ix[k++] = q + 1; ix[k++] = q + cols + 1; ix[k++] = q + 1; ix[k++] = q + cols + 2; ix[k++] = q + cols + 1; }
    gl.bindBuffer(gl.ARRAY_BUFFER, buf.v); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buf.i); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW);
    S.count = ix.length;
  }
  function size() {
    var r = cv.getBoundingClientRect();
    if (!r.width || (Math.abs(r.width - W) < 1 && Math.abs(r.height - H) < 1)) return;
    var wide = Math.abs(r.width - W) >= 1;
    W = r.width; H = r.height; dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    var phone = W < 700;
    S.closed = W / 2 + 6;
    S.open = phone ? W * .125 : Math.min(W * .152, 470);
    S.n = phone ? 4 : Math.max(6, Math.min(13, Math.round(W / 2 / 84)));
    S.p0 = S.closed / S.n; S.pm = S.open / S.n; S.len = S.p0 * 1.42;
    S.hem = H - (phone ? 16 : 26);
    if (wide) { mesh(); for (var i = 0; i < M; i++) { pos[i] = done ? S.open : S.closed; vel[i] = 0; } }
    draw();
  }

  /* ---------- tekenen ---------- */
  function shadows() {
    var o = [], R = Math.max(26, S.open * .34), i, s;
    function add(s, list, dark) { list.forEach(function (q) { o.push(s ? W - q[0] : q[0], q[1], q[2], dark * (q[3] === undefined ? 1 : q[3])); }); }
    for (s = 0; s < 2; s++) {
      for (i = 0; i < M - 1; i++) {
        var a = pos[i] - 8, b = pos[i + 1] * (i === M - 2 ? 1.04 : 1) - 8, y = S.hem * i / (M - 1), y2 = S.hem * (i + 1) / (M - 1);
        add(s, [[a, y, 0], [a + R, y, 1], [b, y2, 0], [b, y2, 0], [a + R, y, 1], [b + R, y2, 1]], .34);
      }
      var e = pos[M - 1] * 1.04 - 8, h = S.hem, m = Math.max(0, e - 30);
      add(s, [[0, h - 18, 0], [m, h - 18, 0], [0, h + 22, 1], [0, h + 22, 1], [m, h - 18, 0], [m, h + 22, 1]], .55);
      add(s, [[m, h - 18, 0, 1.6], [e, h - 18, 0], [e, h, 0], [m, h - 18, 0, 1.6], [e, h, 0], [m, h + 22, 1], [m, h + 22, 1], [e, h, 0], [e, h + 22, 1]], .34);
      add(s, [[e, h, 0], [e + R, h, 1], [e, h + 22, 1]], .34);
    }
    return new Float32Array(o);
  }
  function draw() {
    if (gl.isContextLost()) return;
    gl.viewport(0, 0, cv.width, cv.height);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    var sh = shadows();
    gl.disable(gl.DEPTH_TEST);
    gl.useProgram(soft.p); gl.uniform2f(soft.size, W, H);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf.s); gl.bufferData(gl.ARRAY_BUFFER, sh, gl.DYNAMIC_DRAW);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.TRIANGLES, 0, sh.length / 4);
    gl.enable(gl.DEPTH_TEST);
    gl.useProgram(cloth.p);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf.v); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buf.i);
    gl.uniform2f(cloth.size, W, H); gl.uniform1f(cloth.hem, S.hem); gl.uniform1fv(cloth.E, pos);
    gl.uniform1f(cloth.n, S.n); gl.uniform1f(cloth.p0, S.p0); gl.uniform1f(cloth.pm, S.pm); gl.uniform1f(cloth.len, S.len);
    [1, -1].forEach(function (s) {
      gl.uniform1f(cloth.side, s); gl.uniform1f(cloth.seed, s > 0 ? .4 : 2.1);
      gl.drawElements(gl.TRIANGLES, S.count, gl.UNSIGNED_SHORT, 0);
    });
  }

  /* ---------- bewegen: een hangende ketting, de spanning is bovenaan het grootst ---------- */
  function step(dt) {
    var g = 5.6, i, h2 = (M - 1) * (M - 1);
    for (i = 1; i < M; i++) {
      var T0 = 1.28 - (i - .5) / (M - 1), T1 = 1.28 - (i + .5) / (M - 1);
      var f = -T0 * (pos[i] - pos[i - 1]) + (i < M - 1 ? T1 * (pos[i + 1] - pos[i]) : 0);
      vel[i] += (g * h2 * f * (i === M - 1 ? 1.4 : 1) - 2.1 * vel[i]) * dt;
    }
    for (i = 1; i < M; i++) pos[i] += vel[i] * dt;
  }
  function loop(now) {
    raf = 0;
    now /= 1000;
    /* onder het laadscherm hangt het gordijn al dicht, het gaat pas open als dat weg is */
    if (!start && document.documentElement.classList.contains("laadt")) { if (!stil) { stil = 1; draw(); } raf = requestAnimationFrame(loop); return; }
    if (!start) { start = now; prev = 0; wacht = stil ? .08 : .35; }
    var gap = prev ? now - prev : .016, left = Math.min(.05, gap), i, q, e;
    /* trage computer: eerst minder scherp tekenen, en gaat het dan nog niet, meteen open */
    if (!done && gap > .06 && ++slow === 4) { dpr = .75; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    if (!done && slow > 14) { done = true; for (i = 0; i < M; i++) { pos[i] = S.open; vel[i] = 0; } }
    prev = now;
    while (left > 1e-6) {
      var d = Math.min(left, 1 / 480);
      if (!done) {
        q = Math.max(0, Math.min(1, (klok - wacht) / 2.7));
        e = q < .5 ? 4 * q * q * q : 1 - Math.pow(2 - 2 * q, 3) / 2;
        pos[0] = S.closed + (S.open - S.closed) * e;
        if (q >= 1) done = true;
      }
      step(d); left -= d; klok += d; /* eigen klok: een haperend beeld geeft geen zweepslag in de stof */
    }
    draw();
    var move = 0;
    for (i = 1; i < M; i++) move = Math.max(move, Math.abs(vel[i]), Math.abs(pos[i] - pos[0]) * 2);
    if (seen && (!done || move > .6)) raf = requestAnimationFrame(loop);
    else { prev = 0; if (done) for (i = 0; i < M; i++) { pos[i] = S.open; vel[i] = 0; } }
  }
  function wake() { if (!raf && seen && !calm) { prev = 0; raf = requestAnimationFrame(loop); } }

  try { init(); } catch (e) { hero.classList.add("no-gl", "ready"); return; }
  hero.classList.add("ready");
  window.addEventListener("resize", size);
  cv.addEventListener("webglcontextlost", function (e) { e.preventDefault(); cancelAnimationFrame(raf); raf = 0; });
  cv.addEventListener("webglcontextrestored", function () { init(); wake(); });
  if (calm) return;
  if (window.IntersectionObserver) new IntersectionObserver(function (e) { seen = e[0].isIntersecting; if (seen && !done) wake(); }).observe(cv);

  /* met de muis langs de stof strijken */
  var mx = null;
  hero.addEventListener("pointermove", function (e) {
    if (e.pointerType !== "mouse" || !done) return;
    var x = e.clientX, y = (e.clientY - cv.getBoundingClientRect().top) / H * (M - 1);
    if (mx !== null) {
      var dx = Math.max(-40, Math.min(40, x - mx)), l = x < S.open + 50, r = x > W - S.open - 50;
      if (l || r) { for (var i = 1; i < M; i++) vel[i] += (l ? dx : -dx) * .9 * Math.exp(-Math.pow((i - y) / 3, 2)); wake(); }
    }
    mx = x;
  }, { passive: true });
  wake();
})();
