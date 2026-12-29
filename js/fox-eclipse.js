// 🌑 Затмение за божественною карткою (WebGL): чёрное солнце с живой короной.
// На сцене (/cards) сначала видно само солнце, на него наползает луна, и в момент переворота корона вспыхивает.
// Одна карточка (просмотр по списку) получает сразу полное затмение на прозрачном фоне. Нет WebGL — фон просто тёмный.
window.FoxEclipse = (() => {
  const HALF_W = 48;                  // половина ширины сцены в em карточки (карточка 30×40)
  const VERT = 'attribute vec2 p; varying vec2 uv; void main() { uv = p; gl_Position = vec4(p, 0., 1.); }';
  const FRAG = `
    precision highp float;
    varying vec2 uv;
    uniform vec2 uHalf, uLimit;                       // половина холста в em; где свечение должно погаснуть
    uniform float uTime, uMoon, uPower, uDiamond, uAfter, uSolid;
    // uMoon 0..1 — луна закрыла солнце, uPower — сила короны, uAfter — секунды после вспышки, uSolid — 1: космос, 0: прозрачно
    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float noise(vec2 p) {
      vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
      return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
    }
    float fbm(vec2 p) { float v = 0., a = .5; for (int i = 0; i < 4; i++) { v += a * noise(p); p = p * 2.03 + 17.1; a *= .5; } return v; }
    void main() {
      const float R = 21.;                            // карточка целиком помещается в чёрный диск
      vec2 p = uv * uHalf;
      float r = length(p);
      vec2 dir = p / max(r, .001);
      float lim = min(uLimit.x, uLimit.y);
      float outer = max(r - R, 0.) * (uSolid > .5 ? 1. : 14. / max(lim - R, 3.));   // у отдельной карточки корона сжата под размер окна

      // корона: тонкие нити плазмы разной длины, чуть закрученные; от белого через золото к розовому и сиреневому
      float curl = outer * .007 + .05 * sin(uTime * .23);
      vec2 cd = mat2(cos(curl), -sin(curl), sin(curl), cos(curl)) * dir;
      float n1 = noise(cd * 2.7 + vec2(uTime * .06, 4.)), n2 = noise(cd * 8. - vec2(uTime * .10, 0.)), n3 = noise(cd * 27. + vec2(0., uTime * .18)), n4 = noise(cd * 80. - uTime * .12);
      float ray = pow(n1 * .60 + n2 * .40, 2.3);
      float len = (1.5 + 27. * ray) * (.55 + .75 * uPower);
      float wisp = fbm(cd * 6. + vec2(outer * .16 - uTime * .5, uTime * .07));
      float threads = mix(1., .18 + 1.25 * n3 * n3 + .95 * n4 * n4, smoothstep(.2, 3.5, outer));
      float cor = exp(-outer / len) * uPower * threads * (.60 + .70 * wisp);
      vec3 edge = vec3(1., .97, .90), gold = vec3(1., .76, .34);
      vec3 hue = .55 + .45 * cos(6.2832 * (atan(p.y, p.x) / 6.2832 + uTime * .02 + vec3(0., .33, .67)));
      vec3 tone = mix(edge, gold, smoothstep(0., 3., outer));
      tone = mix(tone, vec3(1., .48, .56), smoothstep(4., 12., outer) * .80);
      tone = mix(tone, mix(vec3(.58, .40, 1.), hue, .45), smoothstep(10., 22., outer));
      vec3 light = tone * cor * 1.55;
      light += mix(gold, vec3(1., .42, .62), smoothstep(0., 9., outer)) * exp(-outer * .20) * uPower * .20;   // мягкое сияние под нитями
      float rim = exp(-outer * 2.4) * uPower;          // ослепительное кольцо
      light += edge * rim * 1.25;
      // искры, которые солнечный ветер уносит от диска
      vec2 sg = vec2((atan(p.y, p.x) / 6.2832 + .5) * 66., outer * .30 - uTime * .42), si = floor(sg);
      si.x = mod(si.x, 66.);
      vec2 sf = fract(sg) - .5 - (vec2(hash(si), hash(si + 5.)) - .5) * .6;
      float sp = step(.62, hash(si + 2.)) * smoothstep(.17, .0, length(sf)) * exp(-outer * .10) * smoothstep(.0, 1.2, outer);
      light += mix(edge, gold, hash(si + 8.)) * sp * min(uPower, 1.) * (.55 + .45 * sin(uTime * 6. + hash(si) * 6.28)) * 1.3;
      light += vec3(1., .30, .42) * exp(-outer * .9) * smoothstep(.62, .80, n2) * uPower * .9;   // розовые протуберанцы

      // солнце, пока луна его не закрыла
      float bright = 1. - uMoon;
      vec2 moon = vec2(-2.15, .42) * R * bright;       // луна заходит слева
      float inSun = smoothstep(R + .12, R - .12, r), inMoon = smoothstep(R + .35, R + .05, length(p - moon));
      float grain = fbm(p * .34 + uTime * .12);
      vec3 sun = mix(vec3(1., .62, .14), vec3(1., .96, .74), smoothstep(.25, .75, grain + .35 * (1. - r / R)));
      light += gold * exp(-outer * .13) * bright * .75 * step(.001, bright);
      vec3 col = vec3(.012, .008, .024);
      float a = 0.;

      if (uSolid > .5) {
        // космос: звёзды проступают, когда гаснет солнце
        float dark = smoothstep(.55, 1., uMoon);
        vec2 k = p * .05 + uTime * .004;
        col += vec3(.05, .035, .14) * smoothstep(.35, .8, fbm(k * 2.2 + 3.)) + vec3(.10, .055, .02) * smoothstep(.45, .8, fbm(k * 3. + 21.));
        for (int i = 0; i < 3; i++) {
          float fi = float(i);
          vec2 g = p * (.34 + fi * .26) + fi * 9.1 + uTime * (.012 + fi * .01), id = floor(g), f = fract(g) - .5;
          f -= (vec2(hash(id), hash(id + 9.)) - .5) * .7;
          float tw = .55 + .45 * sin(uTime * (1. + 2. * hash(id + 3.)) + hash(id) * 6.28);
          col += mix(vec3(1., .86, .62), vec3(.75, .86, 1.), hash(id + 5.)) * step(.42, hash(id + 4.)) * smoothstep(.07, .0, length(f)) * tw * (.25 + .75 * dark) * 1.3;
        }
      }
      // чёрный диск луны, по краю едва видный пепельный свет
      vec3 disc = vec3(.006, .004, .012) + vec3(.09, .06, .10) * pow(clamp(r / R, 0., 1.), 9.) * uMoon;
      float cover = max(inSun, inMoon);
      vec3 body = mix(sun, disc, inMoon);
      if (uSolid > .5) {
        // луна вне солнца не светится и не видна, просто гасит звёзды
        col = mix(col, body, cover) + light * (1. - inSun * .999) * (1. - inMoon * smoothstep(0., .04, bright));
        a = 1.;
      } else {
        col = body * inSun + light * (1. - inSun);
        a = max(inSun, clamp(max(light.r, max(light.g, light.b)), 0., 1.));
      }

      // «бриллиантовое кольцо» — последняя точка света перед полным затмением
      vec2 dp = p - vec2(.80, .60) * R;
      float dr = length(dp), spike = exp(-abs(dp.x) * 1.7) * exp(-abs(dp.y) * .06) + exp(-abs(dp.y) * 1.7) * exp(-abs(dp.x) * .06);
      float dia = uDiamond * (exp(-dr * .22) * 1.5 + spike * .9);
      col += vec3(1., .96, .86) * dia; a = max(a, min(dia, 1.));

      // волны света после вспышки
      if (uAfter > 0.) {
        for (int i = 0; i < 3; i++) {
          float t = uAfter - float(i) * .28;
          if (t > 0.) { float w = (r - R * .7 - t * 34.) / (1.1 + t * 1.6); float s = exp(-w * w) * exp(-t * 1.5); col += mix(edge, hue, .45) * s * 1.1; a = max(a, s); }
        }
        col += edge * exp(-uAfter * 2.2) * exp(-outer * .05) * .8;
      }

      if (uSolid < .5) {                               // края холста и окна не видны
        float e = 1. - smoothstep(R + (lim - R) * .45, lim, r);
        a *= e;
        gl_FragColor = vec4(clamp(col, 0., 1.) * e, clamp(a, 0., 1.));
      } else gl_FragColor = vec4(clamp(col, 0., 1.), 1.);
    }`;

  let gl = null, canvas = null, loc = null, failed = false, run = 0, stageOn = false;

  function init() {
    if (gl || failed) return !!gl;
    canvas = document.createElement('canvas');
    gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
    if (!gl) { failed = true; return false; }
    canvas.addEventListener('webglcontextlost', () => { gl = null; canvas.remove(); });
    const prog = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src); gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) { console.error('[FoxEclipse]', gl.getShaderInfoLog(sh)); failed = true; gl = null; return false; }
      gl.attachShader(prog, sh);
    }
    gl.linkProgram(prog); gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const p = gl.getAttribLocation(prog, 'p');
    gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    loc = Object.fromEntries(['uHalf', 'uLimit', 'uTime', 'uMoon', 'uPower', 'uDiamond', 'uAfter', 'uSolid'].map(n => [n, gl.getUniformLocation(prog, n)]));
    return true;
  }

  // ---------- золотой нимб: вектор, поэтому чёткий при любом размере; два слоя вращаются навстречу ----------
  // цвета камней — стихии девяти хвостов
  const GEMS = ['#FF8FBE', '#6CC6FF', '#A45BFF', '#FFC02E', '#FF5A1A', '#1FC4DC', '#7C5BFF', '#3CCB5E', '#D4E0FF'];
  let wrap = null, layers = null;
  const f1 = n => n.toFixed(1);
  const at = (deg, r) => { const a = deg * Math.PI / 180; return [Math.sin(a) * r, -Math.cos(a) * r]; };
  const P = (deg, r) => at(deg, r).map(f1).join(' ');
  const blade = (deg, r0, r1, half, mid = .22) => `M${P(deg, r0)} L${P(deg + half, r0 + (r1 - r0) * mid)} L${P(deg, r1)} L${P(deg - half, r0 + (r1 - r0) * mid)} Z`;
  // тёмная грань на правой половине клинка — чтобы металл выглядел гранёным
  const facet = (deg, r0, r1, half, mid = .22) => `<path d="M${P(deg, r0)} L${P(deg + half, r0 + (r1 - r0) * mid)} L${P(deg, r1)} Z" fill="#7A3E00" opacity=".45"/>`;
  const svg = body => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-300 -300 600 600" width="1200" height="1200"><defs>
      <radialGradient id="g" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="298"><stop offset=".70" stop-color="#FFF8DC"/><stop offset=".77" stop-color="#F0AE35"/><stop offset=".82" stop-color="#FFF1B8"/><stop offset=".90" stop-color="#E2931F"/><stop offset="1" stop-color="#FFE9AE"/></radialGradient>
      <filter id="b" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="4"/></filter></defs>${body}</svg>`);
  const glowing = (body, k = .8) => `<g filter="url(#b)" opacity="${k}">${body}</g>${body}`;

  function build() {
    const list = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');
    // лучи нимба: девять больших клинков, между ними поменьше и тонкие иглы
    const rays = list(9, i => `<path d="${blade(i * 40, 236, 294, 1.9)}" fill="url(#g)" stroke="#6B3A05" stroke-width=".7"/>${facet(i * 40, 236, 294, 1.9)}<path d="M${P(i * 40, 238)} L${P(i * 40, 291)}" stroke="#FFFDF0" stroke-width=".9"/>`)
      + list(18, i => `<path d="${blade(i * 20 + 10, 237, 262, 1.1)}" fill="url(#g)"/>${facet(i * 20 + 10, 237, 262, 1.1)}`)
      + list(9, i => `<path d="${blade(i * 40 + 20, 237, 278, 1.5)}" fill="url(#g)" stroke="#6B3A05" stroke-width=".5"/>${facet(i * 40 + 20, 237, 278, 1.5)}`)
      + list(108, i => i % 12 && i % 6 ? `<path d="M${P(i * 360 / 108, 238)} L${P(i * 360 / 108, i % 3 ? 245 : 251)}" stroke="#FFDF94" stroke-width="${i % 3 ? .8 : 1.3}"/>` : '')
      + list(9, i => `<circle cx="${f1(at(i * 40, 296)[0])}" cy="${f1(at(i * 40, 296)[1])}" r="2.4" fill="#FFFBE8"/>`);
    // обод: литые канты, бусины, завитки-полумесяцы и камни
    const line = (r, w, c = 'url(#g)') => `<circle r="${r}" fill="none" stroke="${c}" stroke-width="${w}"/>`;
    const rim = line(218, 2.2) + line(221.5, .8, '#FFF6D0') + line(235, 2.6) + line(231.2, .7, '#FFF6D0')
      + list(9, i => list(5, j => { const d = i * 40 + 10 + j * 5; return `<circle cx="${f1(at(d, 226.5)[0])}" cy="${f1(at(d, 226.5)[1])}" r="${j === 2 ? 3 : 1.7}" fill="${j === 2 ? '#FFFBE8' : '#FFD873'}"/>`; })
        + [1, -1].map(s => `<path d="M${P(i * 40 + s * 4.4, 220)} Q${P(i * 40 + s * 8.6, 226.5)} ${P(i * 40 + s * 4.4, 233)} Q${P(i * 40 + s * 6.4, 226.5)} ${P(i * 40 + s * 4.4, 220)} Z" fill="url(#g)"/>`).join(''));
    const gems = list(9, i => { const [x, y] = at(i * 40, 226.5), t = `translate(${f1(x)} ${f1(y)}) rotate(${i * 40})`;
      return `<g transform="${t}"><circle r="19" fill="${GEMS[i]}" opacity=".55" filter="url(#b)"/><path d="M0 -15 L10 0 L0 15 L-10 0 Z" fill="url(#g)" stroke="#6B3A05" stroke-width=".8"/><path d="M0 -11 L7 0 L0 11 L-7 0 Z" fill="${GEMS[i]}"/><path d="M0 -11 L7 0 L0 -2 L-7 0 Z" fill="#fff" opacity=".6"/></g>`; });
    const band = `<circle r="226.5" fill="none" stroke="#1C0B1E" stroke-width="16" opacity=".82"/>`;   // тёмная подложка: золото читается и на белом свете
    return [svg(glowing(rays, .9)), svg(band + glowing(rim, .55) + gems)];
  }

  // flipAt — секунда, когда нимб раскрывается вместе со вспышкой; 0 — сразу
  function nimbus(flipAt) {
    if (wrap) wrap.remove();
    layers = layers || build();
    wrap = document.createElement('div');
    wrap.className = 'ec-nimbus';
    wrap.style.setProperty('--at', `${flipAt ? flipAt + .1 : .15}s`);
    wrap.innerHTML = `<img src="${layers[0]}" alt=""><img src="${layers[1]}" alt="">`;
    return wrap;
  }

  const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

  function launch(host, { solid, halfH, limit, flipAt }) {
    const my = ++run;
    if (!host || !init()) return;
    const W = 960, H = Math.round(W * halfH / HALF_W);
    canvas.width = W; canvas.height = H; canvas.className = solid ? 'sky' : 'fc-tails';
    gl.viewport(0, 0, W, H);
    host.append(canvas, nimbus(flipAt));
    gl.uniform2f(loc.uHalf, HALF_W, halfH); gl.uniform2f(loc.uLimit, limit[0], limit[1]); gl.uniform1f(loc.uSolid, solid ? 1 : 0);
    const t0 = performance.now(), total = flipAt * .70;     // полное затмение наступает раньше переворота
    const frame = now => {
      if (my !== run || !gl) return;
      const t = (now - t0) / 1000;
      let moon = 1, power = Math.min(1, t / .9), diamond = 0, after = 0;
      if (flipAt) {
        moon = smooth(flipAt * .14, total, t);
        after = t - flipAt;
        diamond = Math.exp(-Math.pow((t - total + .12) / (t < total ? .30 : .50), 2));
        // до переворота корона тихая, но дышит всё сильнее; после — вспышка и ровный свет
        power = .22 * smooth(total - .9, total, t) + (after < 0 ? .33 * smooth(total, flipAt, t) * (1 + .25 * Math.sin(t * 13)) : .78 + 1.1 * Math.exp(-after * 1.3));
      }
      power *= 1 + .07 * Math.sin(t * 1.3);
      gl.uniform1f(loc.uTime, t); gl.uniform1f(loc.uMoon, moon); gl.uniform1f(loc.uPower, power); gl.uniform1f(loc.uDiamond, diamond); gl.uniform1f(loc.uAfter, Math.max(0, after));
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }

  /** Сцена 1920×1080. flipAt — на какой секунде переворачивается карточка; 0 — сразу полное затмение */
  function startStage(host, flipAt = 0) {
    if (!host) return;
    stageOn = true;
    launch(host, { solid: true, halfH: 27, limit: [HALF_W, 27], flipAt });
  }

  /** Одна карточка: затмение прямо за ней. На сцене его уже рисует startStage */
  function startCard(aura, em, box) {
    if (stageOn || !aura) return;
    launch(aura, { solid: false, halfH: 30, limit: [box.clientWidth / 2 / em, box.clientHeight / 2 / em].map(v => Math.max(25, Math.min(29.5, v))), flipAt: 0 });
  }

  function stopCard() { if (!stageOn) stop(); }
  function stop() { run++; stageOn = false; if (canvas) canvas.remove(); if (wrap) wrap.remove(); }

  return { startStage, startCard, stopCard, stop };
})();
