/* The 3D lotus.
   Smoothness comes from three things:
   1. every moving value is a critically damped spring (no snapping, no overshoot),
   2. scroll position is smoothed before it drives anything,
   3. the lotus pose is blended continuously between sections instead of switching at a threshold. */
(function () {
  "use strict";
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var API = { init: function () {}, refresh: function () {}, pulse: function () {}, glow: function () {} };
  window.FasaiLotus = API;

  /* critically damped spring, returns the new value and updates v.v */
  function damp(cur, tgt, v, smooth, dt) {
    var w = 2 / smooth, x = w * dt, e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
    var ch = cur - tgt, tmp = (v.v + w * ch) * dt;
    v.v = (v.v - w * tmp) * e;
    return tgt + (ch + tmp) * e;
  }
  function sv() { return { v: 0 }; }
  function smoother(x) { x = Math.min(1, Math.max(0, x)); return x * x * x * (x * (x * 6 - 15) + 10); }
  function ss(a, b, x) { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }
  function lerp(a, b, t) { return a + (b - a) * t; }

  API.init = function () {
    if (!window.THREE) return;
    var canvas = document.getElementById("gl"), renderer;
    if (!canvas) return;
    try {
      renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
    } catch (e) { return; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.setClearColor(0x000000, 0);

    var scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x041310, 0.045);
    var camera = new THREE.PerspectiveCamera(38, 1, 0.1, 60);

    function glowTex() {
      var c = document.createElement("canvas"); c.width = c.height = 128; var x = c.getContext("2d");
      var g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
      g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.25, "rgba(255,255,255,.5)"); g.addColorStop(1, "rgba(255,255,255,0)");
      x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c);
    }
    var GT = glowTex();

    scene.add(new THREE.HemisphereLight(0x7fe3c3, 0x04130f, 0.75));
    var warm = new THREE.PointLight(0xffc980, 2.2, 18); warm.position.set(2, 3.5, 4); scene.add(warm);
    var jade = new THREE.PointLight(0x34d3a8, 1.6, 18); jade.position.set(-3, 1.5, -2); scene.add(jade);

    /* petals */
    function petalGeo(len, wid, curl) {
      var g = new THREE.PlaneGeometry(1, 1, 10, 22), p = g.attributes.position;
      for (var i = 0; i < p.count; i++) {
        var u = p.getX(i) + 0.5, v = p.getY(i) + 0.5;
        var half = Math.pow(Math.sin(Math.PI * Math.pow(v, 0.72)), 0.85);
        var s = (u - 0.5) * 2;
        p.setXYZ(i, s * wid * half * 0.5, v * len, -curl * len * v * v - s * s * 0.2 * wid * half);
      }
      g.computeVertexNormals(); return g;
    }
    var uGlow = { value: 0.4 }, uTime = { value: 0 };
    var VS = "varying vec2 vUv;varying vec3 vN;varying vec3 vV;void main(){vUv=uv;vN=normalize(normalMatrix*normal);vec4 mv=modelViewMatrix*vec4(position,1.);vV=mv.xyz;gl_Position=projectionMatrix*mv;}";
    var FS = [
      "uniform vec3 uBase;uniform vec3 uMid;uniform vec3 uTip;uniform float uGlow;uniform float uTime;",
      "varying vec2 vUv;varying vec3 vN;varying vec3 vV;",
      "void main(){",
      " vec3 n=normalize(vN); if(!gl_FrontFacing) n=-n;",
      " vec3 v=normalize(-vV);",
      " float fres=pow(1.-max(dot(n,v),0.),2.4);",
      " float t=vUv.y; float x=(vUv.x-.5)*2.;",
      " vec3 col=mix(uBase,uMid,smoothstep(.0,.5,t)); col=mix(col,uTip,smoothstep(.42,1.,t));",
      " float vein=pow(abs(cos(x*(7.+t*5.))),16.)*.14*(1.-t*.5);",
      " col-=vein*vec3(.2,.38,.22);",
      " vec3 L=normalize(vec3(.4,.8,.6)); float d=dot(n,L)*.5+.5;",
      " col*=.5+.65*d;",
      " col+=uGlow*(1.-t)*vec3(1.,.78,.35)*.38;",
      " col+=fres*vec3(.35,.95,.72)*.32;",
      " col+=pow(max(dot(reflect(-L,n),v),0.),24.)*.18;",
      " gl_FragColor=vec4(col,1.);}"
    ].join("\n");
    function petalMat(b, m, t) {
      return new THREE.ShaderMaterial({
        vertexShader: VS, fragmentShader: FS, side: THREE.DoubleSide,
        uniforms: { uBase: { value: new THREE.Color(b) }, uMid: { value: new THREE.Color(m) }, uTip: { value: new THREE.Color(t) }, uGlow: uGlow, uTime: uTime }
      });
    }
    var rings = [
      { n: 8, len: 2.05, wid: 1.05, t0: 0.16, t1: 1.38, curl: 0.16, r: 0.28, off: 0, c: ["#f6ecd2", "#f2b5cb", "#e1689b"] },
      { n: 8, len: 1.85, wid: 1.0, t0: 0.12, t1: 1.08, curl: 0.2, r: 0.22, off: Math.PI / 8, c: ["#f9efd0", "#f4b0c6", "#e5628f"] },
      { n: 7, len: 1.55, wid: 0.95, t0: 0.09, t1: 0.8, curl: 0.22, r: 0.16, off: 0.2, c: ["#ffe9b0", "#f6b9b9", "#ea6f9a"] },
      { n: 6, len: 1.2, wid: 0.85, t0: 0.05, t1: 0.52, curl: 0.25, r: 0.1, off: 0.5, c: ["#ffe39a", "#f7c0a0", "#f08aa8"] },
      { n: 5, len: 0.8, wid: 0.7, t0: 0.0, t1: 0.22, curl: 0.3, r: 0.05, off: 0.1, c: ["#ffe08a", "#ffd0a0", "#f6a0a8"] }
    ];
    var lotus = new THREE.Group();
    var bloom = new THREE.Group(); lotus.add(bloom);
    var petals = [];
    rings.forEach(function (R, ri) {
      var geo = petalGeo(R.len, R.wid, R.curl), mat = petalMat(R.c[0], R.c[1], R.c[2]);
      for (var i = 0; i < R.n; i++) {
        var pivot = new THREE.Group(); pivot.rotation.y = R.off + i * Math.PI * 2 / R.n + (Math.random() - 0.5) * 0.12;
        var m = new THREE.Mesh(geo, mat); m.position.z = R.r; m.rotation.z = (Math.random() - 0.5) * 0.1;
        pivot.add(m); bloom.add(pivot);
        petals.push({ m: m, ring: ri, R: R, j: (Math.random() - 0.5) * 0.18, ph: Math.random() * 6.28 });
      }
    });
    var pod = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.11, 0.2, 28), new THREE.MeshStandardMaterial({ color: 0xcaa24a, roughness: 0.5, metalness: 0.2, emissive: 0x4a3a10, emissiveIntensity: 0.5 }));
    pod.position.y = 0.42; bloom.add(pod);
    var stN = 90, stPos = new Float32Array(stN * 3);
    for (var s = 0; s < stN; s++) { var a = Math.random() * 6.28, r = 0.14 + Math.random() * 0.3; stPos[s * 3] = Math.cos(a) * r; stPos[s * 3 + 1] = 0.3 + Math.random() * 0.3; stPos[s * 3 + 2] = Math.sin(a) * r; }
    var stG = new THREE.BufferGeometry(); stG.setAttribute("position", new THREE.BufferAttribute(stPos, 3));
    bloom.add(new THREE.Points(stG, new THREE.PointsMaterial({ map: GT, size: 0.11, color: 0xffd37a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })));
    var core = new THREE.Sprite(new THREE.SpriteMaterial({ map: GT, color: 0xffc46a, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending }));
    core.scale.set(3.4, 3.4, 1); core.position.y = 0.5; bloom.add(core);

    /* water glow + ripples */
    var wg = new THREE.Mesh(new THREE.CircleGeometry(5, 64), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: "varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: "varying vec2 vUv;void main(){float r=length(vUv-.5)*2.;float a=pow(max(1.-r,0.),2.2)*.42;gl_FragColor=vec4(vec3(.1,.7,.55)*a*1.5,a);}"
    }));
    wg.rotation.x = -Math.PI / 2; wg.position.y = -0.02; lotus.add(wg);
    var ripples = [];
    for (var q = 0; q < 4; q++) {
      var rm = new THREE.Mesh(new THREE.RingGeometry(0.97, 1, 120), new THREE.MeshBasicMaterial({ color: 0x58e0b8, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
      rm.rotation.x = -Math.PI / 2; rm.position.y = 0.01; lotus.add(rm); ripples.push(rm);
    }
    scene.add(lotus);

    /* lily pads */
    var padMat = new THREE.MeshStandardMaterial({ color: 0x14684f, roughness: 0.55, metalness: 0.05, side: THREE.DoubleSide, emissive: 0x03150f });
    var pads = [], padSpec = [[-3.6, -0.9, 1.5, 0.9], [3.9, -0.9, 2.2, 0.7], [-5.2, -0.9, -1.2, 1.1], [5.6, -0.9, -0.8, 1.0], [-1.8, -0.9, 3.4, 0.6], [2.2, -0.9, -3, 1.2], [-2.4, -0.9, -4, 1.0]];
    padSpec.forEach(function (sp) {
      var m = new THREE.Mesh(new THREE.CircleGeometry(sp[3], 40, 0.35, Math.PI * 2 - 0.7), padMat);
      m.rotation.x = -Math.PI / 2; m.rotation.z = Math.random() * 6.28; m.position.set(sp[0], sp[1], sp[2]); scene.add(m); pads.push(m);
    });

    /* fireflies */
    var FN = 200, fpos = new Float32Array(FN * 3), fb = [];
    for (var f = 0; f < FN; f++) fb.push({ x: (Math.random() - 0.5) * 16, y: Math.random() * 6, z: (Math.random() - 0.5) * 10 - 1, sp: 0.05 + Math.random() * 0.12, ph: Math.random() * 6.28 });
    var fg = new THREE.BufferGeometry(); fg.setAttribute("position", new THREE.BufferAttribute(fpos, 3));
    var fm = new THREE.PointsMaterial({ map: GT, size: 0.16, color: 0xf6d083, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending });
    scene.add(new THREE.Points(fg, fm));

    /* ---- layout + motion state ---- */
    var W = 1, H = 1, wide = true, docH = 1;
    var secs = [];
    var P = { x: 0, y: 0, z: 0, s: 1 }, VX = sv(), VY = sv(), VZ = sv(), VS_ = sv();
    var scrollSm = window.scrollY || 0, VSC = sv();
    var rotY = 0, openV = reduce ? 1 : 0, openT = reduce ? 1 : 0, VO = sv();
    var glowT = 0.4, VG = sv();
    var ptr = { x: 0, y: 0, px: 0, py: 0 }, VPX = sv(), VPY = sv();
    var t0 = performance.now(), first = true;

    function poseFor(sec) {
      var side = sec.side;
      if (!wide) return sec.hero ? { x: 0, y: 0.9, z: -0.4, s: 0.8 } : { x: 0, y: 1.4, z: -3, s: 0.8 };
      if (side === "r") return { x: 2.7, y: 0, z: 0, s: 1 };
      if (side === "l") return { x: -2.7, y: 0, z: 0, s: 1 };
      return { x: 0, y: 1.4, z: -3.6, s: 0.9 };
    }
    function blend(a, b, t) { return { x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), z: lerp(a.z, b.z, t), s: lerp(a.s, b.s, t) }; }
    function poseAt(mid) {
      if (!secs.length) return { x: wide ? 2.7 : 0, y: 0, z: 0, s: 1 };
      var zone = H * 0.45, best = -1, bd = 1e9, k;
      for (k = 1; k < secs.length; k++) { var d = Math.abs(mid - secs[k].top); if (d < bd) { bd = d; best = k; } }
      if (best > 0 && bd < zone) {
        var x = smoother((mid - (secs[best].top - zone)) / (2 * zone));
        return blend(poseFor(secs[best - 1]), poseFor(secs[best]), x);
      }
      var i = 0; for (k = 0; k < secs.length; k++) if (mid >= secs[k].top) i = k;
      return poseFor(secs[i]);
    }

    function measure() {
      W = window.innerWidth; H = window.innerHeight; wide = W >= 900;
      var sy = window.scrollY || 0;
      docH = document.documentElement.scrollHeight;
      secs = [].slice.call(document.querySelectorAll("#app [data-side]")).map(function (el) {
        var r = el.getBoundingClientRect();
        return { top: r.top + sy, side: el.getAttribute("data-side"), hero: el.hasAttribute("data-hero") };
      });
      secs.sort(function (a, b) { return a.top - b.top; });
    }
    function resize() {
      measure();
      renderer.setSize(W, H, false); camera.aspect = W / H;
      var asp = W / H; camera.position.set(0, 1.15, asp < 1 ? 7.2 + (1 - asp) * 8 : 7.2); camera.updateProjectionMatrix();
    }
    var pending = false;
    function schedule() { if (pending) return; pending = true; requestAnimationFrame(function () { pending = false; measure(); }); }
    window.addEventListener("resize", resize); resize();
    window.addEventListener("pointermove", function (e) { ptr.x = (e.clientX / W - 0.5) * 2; ptr.y = (e.clientY / H - 0.5) * 2; }, { passive: true });
    try { var app = document.getElementById("app"); if (app && window.ResizeObserver) new ResizeObserver(schedule).observe(app); } catch (e) {}
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(schedule);

    API.refresh = function () { measure(); };
    API.pulse = function () {
      if (reduce) return;
      openT = 0.7; setTimeout(function () { openT = 1; }, 520);
    };
    API.glow = function (v) { glowT = v; };

    var last = performance.now();
    function frame(ts) {
      requestAnimationFrame(frame);
      var dt = Math.min(0.05, (ts - last) / 1000); last = ts; if (dt <= 0) return;
      var t = ts / 1000;

      /* smoothed scroll drives everything */
      var raw = window.scrollY || 0, prev = scrollSm;
      scrollSm = damp(scrollSm, raw, VSC, 0.22, dt);
      var dS = scrollSm - prev;

      /* pose: blended continuously between sections, then sprung */
      var tp = poseAt(scrollSm + H * 0.5);
      if (first) { P.x = tp.x; P.y = tp.y; P.z = tp.z; P.s = tp.s; first = false; }
      P.x = damp(P.x, tp.x, VX, 0.9, dt); P.y = damp(P.y, tp.y, VY, 0.9, dt);
      P.z = damp(P.z, tp.z, VZ, 0.9, dt); P.s = damp(P.s, tp.s, VS_, 0.9, dt);
      lotus.position.set(P.x, -0.9 + P.y + (reduce ? 0 : Math.sin(t * 0.9) * 0.025), P.z);
      lotus.scale.setScalar(P.s);

      /* opening: spring, starts after a short beat */
      if (!reduce && t - t0 / 1000 > 0.5 && openT === 0) openT = 1;
      openV = damp(openV, openT, VO, 1.5, dt);
      uTime.value = t;
      uGlow.value = damp(uGlow.value, glowT, VG, 0.7, dt);
      core.material.opacity = 0.35 + uGlow.value * 0.35 + Math.sin(t * 1.6) * 0.05;
      var ob = Math.max(0, openV) * 1.03;
      for (var i = 0; i < petals.length; i++) {
        var p = petals[i], o = ss(p.ring * 0.1, p.ring * 0.1 + 0.62, ob);
        p.m.rotation.x = p.R.t0 + (p.R.t1 - p.R.t0) * o + p.j * o + (reduce ? 0 : Math.sin(t * 0.8 + p.ph) * 0.02);
      }

      /* rotation accumulates, so it never jumps */
      if (!reduce) rotY += dt * 0.07 + dS * 0.0015;
      bloom.rotation.y = rotY;

      /* camera + pointer parallax */
      ptr.px = damp(ptr.px, ptr.x, VPX, 0.7, dt); ptr.py = damp(ptr.py, ptr.y, VPY, 0.7, dt);
      lotus.rotation.x = 0.12 + ptr.py * 0.08; lotus.rotation.z = ptr.px * -0.04;
      var sp = Math.min(1, scrollSm / Math.max(1, docH - H));
      camera.position.x = ptr.px * 0.5; camera.position.y = 1.15 + sp * 0.7 + ptr.py * -0.2;
      camera.lookAt(0, 0.2, 0);

      for (var r = 0; r < ripples.length; r++) {
        var ph = ((t * 0.2) + r / ripples.length) % 1, sc = 0.8 + ph * 7;
        ripples[r].scale.set(sc, sc, sc);
        ripples[r].material.opacity = reduce ? 0.12 : (1 - ph) * Math.min(1, ph / 0.06) * 0.32 * Math.min(1, Math.max(0, openV) * 2);
      }
      for (var q = 0; q < pads.length; q++) { pads[q].position.y = -0.9 + Math.sin(t * 0.7 + q) * 0.012; pads[q].rotation.z += dt * 0.01 * (q % 2 ? 1 : -1); }
      var fa = fg.attributes.position.array;
      for (var f = 0; f < FN; f++) {
        var b = fb[f], y = ((b.y + (reduce ? 0 : t) * b.sp + sp * 2) % 6) - 1;
        fa[f * 3] = b.x + Math.sin(t * 0.4 + b.ph) * 0.35; fa[f * 3 + 1] = y; fa[f * 3 + 2] = b.z + Math.cos(t * 0.3 + b.ph) * 0.35;
      }
      fg.attributes.position.needsUpdate = true;
      fm.opacity = 0.65 + Math.sin(t * 2) * 0.12;
      renderer.render(scene, camera);
    }
    requestAnimationFrame(frame);
  };
})();
