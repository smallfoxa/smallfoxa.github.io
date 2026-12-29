// 💀 «Остання Лисиця», вторая божественная: расколотая луна в призрачном огне и нимб из серпов (WebGL).
// На сцене (/cards) луна наливается по мере того, как сходятся души, краснеет, из темноты выходит череп лисы,
// и удар косы разрубает и рубашку карточки, и саму луну. Одна карточка получает сразу готовый ореол на прозрачном фоне.
window.FoxReaper = (() => {
  const HALF_W = 48;                  // половина ширины сцены в em карточки (карточка 30×40)
  const VERT = 'attribute vec2 p; varying vec2 uv; void main() { uv = p; gl_Position = vec4(p, 0., 1.); }';
  const COMMON = `
    precision highp float;
    varying vec2 uv;
    uniform vec2 uHalf;
    uniform float uTime, uAfter;
    const vec3 ICE = vec3(.86, 1., .97), TEAL = vec3(.13, .93, .82), DEEP = vec3(.02, .30, .55);
    const vec2 CUT = vec2(.8223, .5690), NRM = vec2(-.5690, .8223);   // линия удара косы, та же, что у половинок рубашки
    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float noise(vec2 p) {
      vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
      return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
    }
    float fbm(vec2 p) { float v = 0., a = .5; for (int i = 0; i < 4; i++) { v += a * noise(p); p = p * 2.03 + 17.1; a *= .5; } return v; }
    float noise3(vec3 p) { float i = floor(p.z), f = fract(p.z); f = f * f * (3. - 2. * f); return mix(noise(p.xy + i * 37.7), noise(p.xy + (i + 1.) * 37.7), f); }
    vec3 fire(float v) {                               // огонь слоями, как нарисован на карточке
      vec3 c = DEEP * smoothstep(.0, .30, v) * .75;
      c = mix(c, TEAL, smoothstep(.26, .44, v)); c = mix(c, vec3(.45, 1., .90), smoothstep(.54, .68, v));
      return mix(c, ICE, smoothstep(.80, .95, v));
    }`;

  // ---------- луна, огонь, ночь ----------
  const BACK = COMMON + `
    uniform vec2 uLimit;
    uniform float uPhase, uCrack, uBlood, uFire, uCut, uSolid;
    // кратеры: x — затемнение дна, y — освещённый вал
    vec2 craters(vec2 p) {
      vec2 n = floor(p), f = fract(p), r = vec2(0.);
      for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
        vec2 g = vec2(float(i), float(j)), id = n + g;
        float s = .10 + .30 * pow(hash(id + 4.4), 2.);
        vec2 d = f - g - .2 - .6 * vec2(hash(id), hash(id + 8.1));
        float l = length(d) / s;
        r.x += smoothstep(1., .55, l) * .5;
        r.y += smoothstep(.30, .0, abs(l - 1.)) * (.35 + .65 * dot(d / max(length(d), .001), vec2(.6, -.6)));
      }
      return r;
    }
    void main() {
      const float R = 21.;                             // карточка целиком помещается на луне
      vec2 p = uv * uHalf;
      float lim = min(uLimit.x, uLimit.y), side = dot(p, NRM) > 0. ? 1. : -1.;
      vec2 m = p - side * uCut * (CUT * 1.5 + NRM * .60);      // половинки луны разъехались вдоль удара
      float gap = 1. - smoothstep(-.02, .10, dot(m, NRM) * side); // щель между ними
      float r = length(m), out0 = max(r - R, 0.), outer = out0 * (uSolid > .5 ? 1. : 8. / max(lim - R, 3.));

      vec3 col = vec3(.006, .010, .017);
      float a = 0.;
      if (uSolid > .5) {
        vec2 k = p * .05 + vec2(uTime * .006, 0.);
        col += vec3(.012, .085, .10) * smoothstep(.35, .8, fbm(k * 2.1 + 3.)) + vec3(.055, .012, .05) * smoothstep(.45, .8, fbm(k * 2.8 + 21.));
        for (int i = 0; i < 2; i++) {
          float fi = float(i);
          vec2 g = p * (.36 + fi * .34) + fi * 9.1, id = floor(g), f = fract(g) - .5;
          f -= (vec2(hash(id), hash(id + 9.)) - .5) * .7;
          col += mix(vec3(.75, .95, 1.), vec3(1.), hash(id + 5.)) * step(.55, hash(id + 4.)) * smoothstep(.07, .0, length(f)) * (.5 + .5 * sin(uTime * (1. + 2. * hash(id + 3.)) + hash(id) * 6.28));
        }
        col *= 1. - .6 * uBlood;
      }

      // пламя душ: языки срываются с края луны и загибаются вверх
      vec2 dir = normalize(m - vec2(0., outer * .85) + .0001);
      float up = dir.y * .5 + .5;
      float n = noise3(vec3(dir * 4.2, uTime * .85 - outer * .22)) * .62 + noise3(vec3(dir * 11., uTime * 1.9 - outer * .5)) * .38;
      float len = (2.0 + 6.4 * up * up) * (.35 + 1.15 * n) * (.35 + .65 * uFire);
      float v = (1. - outer / max(len, .01)) * smoothstep(.0, .5, uFire) + (n - .5) * .5 * smoothstep(0., 1., outer);
      float flame = smoothstep(.02, .30, v) * smoothstep(0., .25, uFire) * step(.001, uFire);
      vec3 light = fire(v) * flame * 1.05;
      light += TEAL * exp(-outer * .20) * uFire * .30 + mix(TEAL, vec3(1., .12, .16), uBlood) * exp(-outer * .30) * (.12 * uPhase + .55 * uBlood);
      // искры-души поднимаются вверх
      for (int i = 0; i < 2; i++) {
        float fi = float(i);
        vec2 g = vec2(p.x * (.30 + fi * .16) + sin(p.y * .16 + uTime * .5 + fi * 2.) * .5, p.y * (.22 + fi * .12) - uTime * (.55 + fi * .35)), id = floor(g), f = fract(g) - .5;
        f -= (vec2(hash(id), hash(id + 9.)) - .5) * .6;
        light += mix(TEAL, ICE, .4) * step(.62, hash(id + 4.)) * exp(-dot(f, f) * 260.) * (.4 + .6 * sin(uTime * 3. + hash(id) * 6.28)) * (.35 + .65 * min(uFire, 1.)) * 1.5;
      }

      // сама луна
      vec2 q = m / R; float rr = min(dot(q, q), 1.); vec3 nrm = vec3(q, sqrt(1. - rr));
      vec2 s = q * (1. + .30 * rr);
      float sea = smoothstep(.40, .62, fbm(s * 1.9 + 9.)), grain = fbm(s * 9.);
      vec2 c1 = craters(s * 3.1 + 2.), c2 = craters(s * 7.3 + 11.);
      float tone = (.80 - .30 * sea + .22 * (grain - .5)) * (1. - .30 * c1.x - .22 * c2.x) + .22 * c1.y + .13 * c2.y;
      float ph = mix(2.75, 0., uPhase); vec3 L = normalize(vec3(sin(ph) * .94, sin(ph) * .34, cos(ph)));
      float lit = smoothstep(-.10, .30, dot(nrm, L)) * pow(max(nrm.z, 0.), .30);
      vec3 moon = tone * mix(vec3(.80, .90, .95), vec3(.92, .10, .10) * (.55 + .5 * tone), uBlood) * (lit * .98 + .018);
      // трещины с тем же огнём внутри
      float w1 = fbm(s * 2.3 + 5.), kr = min(abs(w1 - .47), abs(fbm(s * 3.7 + 31. + w1) - .46) * 1.25);
      float grow = smoothstep(1.35, .0, length(s - vec2(.55, .55)) * .62 + .85 - 1.5 * uCrack), wd = .016 * grow * uCrack;
      moon *= 1. - .85 * smoothstep(wd * 2.6 + .002, wd, kr) * step(.0015, wd);
      moon += mix(TEAL, vec3(1., .22, .18), uBlood * .8) * (smoothstep(wd, wd * .15, kr) * step(.0015, wd) * 1.5 + exp(-kr * 55.) * grow * uCrack * .28) * (.75 + .25 * sin(uTime * 2.3 + s.x * 5.));
      moon += TEAL * pow(rr, 9.) * .40 * min(uFire, 1.2);
      float disc = smoothstep(R + .10, R - .10, r) * (1. - gap * step(.001, uCut));

      if (uSolid > .5) {
        float body = smoothstep(R + .10, R - .10, r);
        col = mix(col, moon, disc) + light * (1. - disc);
        // свет из разреза: полоса через весь экран, быстро гаснет до тонкой нити
        float dl = abs(dot(p, NRM)), al = abs(dot(p, CUT));
        col += (ICE * exp(-dl * 2.6) + TEAL * exp(-dl * .55) * .55) * uCut * exp(-al * .030) * (.38 + 1.9 * exp(-uAfter * 1.7)) * (body * .8 + .35);
        // туман у земли, в нём и рождаются души
        float my = smoothstep(-9., -27., p.y), mist = fbm(vec2(p.x * .055 - uTime * .05, p.y * .12 + uTime * .03) + fbm(p * .06 + uTime * .03));
        col = mix(col, mix(vec3(.05, .20, .23), vec3(.30, .72, .72), mist * mist * 1.3) * (.6 + .5 * uPhase), my * smoothstep(.28, .75, mist) * .75);
        a = 1.;
      } else {
        col = moon * disc + light * (1. - disc);
        a = max(disc, clamp(max(light.r, max(light.g, light.b)), 0., 1.));
      }
      if (uAfter > 0. && uSolid > .5) {
        for (int i = 0; i < 2; i++) { float t = uAfter - float(i) * .30; if (t > 0.) { float w = (length(p * vec2(1., 1.6)) - t * 46.) / (1.4 + t * 2.); col += mix(TEAL, ICE, .35) * exp(-w * w) * exp(-t * 1.7) * .9; } }
        col += TEAL * exp(-uAfter * 2.4) * .55;
      }
      if (uSolid < .5) { float e = 1. - smoothstep(R + (lim - R) * .45, lim, length(p)); gl_FragColor = vec4(clamp(col, 0., 1.) * e, clamp(a, 0., 1.) * e); }
      else gl_FragColor = vec4(clamp(col, 0., 1.), 1.);
    }`;

  // ---------- поверх карточки: темнота, череп из дыма, удар косы ----------
  const FRONT = COMMON + `
    uniform sampler2D uTex;
    uniform float uVeil, uForm, uScale, uFade, uEyes, uSwing;
    vec3 skull(vec2 t) { vec2 k = smoothstep(vec2(0.), vec2(.03), t) * smoothstep(vec2(1.), vec2(.97), t); return texture2D(uTex, t).rgb * k.x * k.y; }
    void main() {
      vec2 p = uv * uHalf;
      vec3 col = vec3(0.);
      if (uForm > .001 && uFade > .001) {
        vec2 t = vec2(p.x, -p.y - 1.) / (50. * uScale) + .5;
        float w = noise(p * .20 + vec2(0., -uTime * 1.6)) - .5, w2 = noise(p * .55 + vec2(4., -uTime * 3.2)) - .5;
        float loose = 1. - uForm;                       // пока не собрался, дым рвётся сильнее
        vec2 warp = vec2(w + .5 * w2, abs(w) * .6) * (.012 + .16 * loose);
        vec3 s = skull(t + warp);
        for (int i = 1; i < 4; i++) { float fi = float(i); s += skull(t + warp * (1. + fi) + vec2(w2 * .02, .022 * fi)) * (.24 - .05 * fi) * (1. - min(s, 1.)); }  // хвосты дыма тянутся вверх
        float thr = fbm(p * .16 + vec2(0., -uTime * .5));
        s *= smoothstep(loose * 1.05 - .12, loose * 1.05 + .10, thr + .10);
        col += pow(s, vec3(1.35)) * uFade * .92;
        for (int i = 0; i < 2; i++) {                   // глаза вспыхивают
          vec2 e = (t - vec2(i == 0 ? .374 : .626, .492)) * 50. * uScale;
          col += (ICE * exp(-dot(e, e) * .55) * 1.5 + TEAL * exp(-dot(e, e) * .045) * .9 + ICE * exp(-abs(e.y) * 3.2) * exp(-abs(e.x) * .13) * .8) * uEyes * uFade;
        }
      }
      if (uSwing > 0.) {                                // след косы: тонкий светящийся серп
        vec2 c = NRM * -78.; float d = length(p - c) - 78., s = dot(p, CUT), head = mix(62., -66., min(uSwing, 1.)), b = (s - head) / 118.;
        float on = smoothstep(-.012, .012, b), th = 3.4 * pow(clamp(b, 0., 1.), .55) * pow(clamp(1. - b * .92, 0., 1.), .8) * exp(-max(uSwing - 1., 0.) * 1.6) + .02;
        float blade = smoothstep(th, th * .35, d) * smoothstep(-.10, .06, d);
        float gl = exp(-abs(d) * .34) * .55 + exp(-abs(d) * 1.4) * .9;
        col += (ICE * blade * 1.5 + TEAL * gl) * on * exp(-max(uSwing - 1., 0.) * 1.1);
      }
      float a = max(uVeil, clamp(max(col.r, max(col.g, col.b)), 0., 1.));
      gl_FragColor = vec4(clamp(col, 0., 1.), a);
    }`;

  // ---------- WebGL-слой ----------
  function layer(frag, names) {
    let gl = null, canvas = null, loc = null, failed = false;
    function init() {
      if (gl || failed) return !!gl;
      canvas = document.createElement('canvas');
      gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
      if (!gl) { failed = true; return false; }
      canvas.addEventListener('webglcontextlost', () => { gl = null; canvas.remove(); });
      const prog = gl.createProgram();
      for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, frag]]) {
        const sh = gl.createShader(type);
        gl.shaderSource(sh, src); gl.compileShader(sh);
        if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) { console.error('[FoxReaper]', gl.getShaderInfoLog(sh)); failed = true; gl = null; return false; }
        gl.attachShader(prog, sh);
      }
      gl.linkProgram(prog); gl.useProgram(prog);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      const p = gl.getAttribLocation(prog, 'p');
      gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
      loc = Object.fromEntries(['uHalf', 'uTime', 'uAfter', ...names].map(n => [n, gl.getUniformLocation(prog, n)]));
      return true;
    }
    return {
      init,
      size(w, h, half, cls) { canvas.width = w; canvas.height = h; canvas.className = cls; gl.viewport(0, 0, w, h); gl.uniform2f(loc.uHalf, half[0], half[1]); return canvas; },
      limit(l) { gl.uniform2f(loc.uLimit, l[0], l[1]); },
      texture(img) {
        gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
        for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, w, gl.CLAMP_TO_EDGE);
        for (const f of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, f, gl.LINEAR);
      },
      draw(v) { if (!gl) return; for (const k in v) gl.uniform1f(loc[k], v[k]); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); },
      clear() { if (gl) { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); } },
      remove() { if (canvas) canvas.remove(); }
    };
  }
  const back = layer(BACK, ['uLimit', 'uPhase', 'uCrack', 'uBlood', 'uFire', 'uCut', 'uSolid']);
  const front = layer(FRONT, ['uVeil', 'uForm', 'uScale', 'uFade', 'uEyes', 'uSwing']);
  let skullReady = null;
  /** Картинка черепа для сцены; без неё сцена пройдёт просто в темноте */
  function load() {
    skullReady = skullReady || new Promise(done => { const m = new Image(); m.onload = () => { if (front.init()) front.texture(m); done(); }; m.onerror = () => { skullReady = null; done(); }; m.src = '/assets/cards/162-skull.jpg'; });
    return skullReady;
  }

  // ---------- серебряный нимб: колесо из девяти серпов, а на ободе фазы луны и камни ----------
  const GEMS = ['#27E8CE', '#FF2B47', '#A97DFF', '#27E8CE', '#FF2B47', '#A97DFF', '#27E8CE', '#FF2B47', '#A97DFF'];
  let wrap = null, layers = null;
  const f1 = n => n.toFixed(1);
  const at = (deg, r) => { const a = deg * Math.PI / 180; return [Math.sin(a) * r, -Math.cos(a) * r]; };
  const P = (deg, r) => at(deg, r).map(f1).join(' ');
  const svg = body => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-300 -300 600 600" width="1200" height="1200"><defs>
      <radialGradient id="g" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="298"><stop offset=".70" stop-color="#F4FBFF"/><stop offset=".77" stop-color="#8296AC"/><stop offset=".82" stop-color="#EAF4FB"/><stop offset=".90" stop-color="#6B7E94"/><stop offset="1" stop-color="#F4FBFF"/></radialGradient>
      <filter id="b" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="4"/></filter></defs>${body}</svg>`);
  const glowing = (body, tone, k) => `<g filter="url(#b)" opacity="${k}" style="fill:${tone};stroke:${tone}">${body.replace(/ (fill|stroke)="(url\(#g\)|#[0-9A-F]{6})"/g, '')}</g>${body}`;

  function build() {
    const list = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');
    // серп: растёт из обода, загибается по ходу вращения; k — размер
    const sickle = (d, k) => {
      const h = 236 + 60 * k, a = 17 * k, o = `M${P(d - 2.6 * k, 235)} C${P(d - 4.2 * k, 235 + 34 * k)} ${P(d + 3 * k, h + 3)} ${P(d + a, h - 6 * k)}`;
      return `<path d="${o} C${P(d + 6.4 * k, h - 14 * k)} ${P(d + 2.6 * k, 235 + 24 * k)} ${P(d + 3.4 * k, 235)} Z" fill="url(#g)" stroke="#101826" stroke-width=".8"/>`
        + `<path d="${o} C${P(d + 5 * k, h - 6 * k)} ${P(d - .6 * k, 235 + 28 * k)} ${P(d - .4 * k, 235)} Z" fill="#0C1420" opacity=".62"/>`
        + `<path d="M${P(d + 3.2 * k, 238)} C${P(d + 2.6 * k, 235 + 24 * k)} ${P(d + 6.4 * k, h - 14 * k)} ${P(d + a, h - 6 * k)}" fill="none" stroke="#C8FFF4" stroke-width="1.3"/>`;
    };
    const wheel = list(9, i => sickle(i * 40, 1)) + list(9, i => sickle(i * 40 + 20, .62))
      + list(36, i => i % 2 ? `<path d="M${P(i * 10 - 1, 236)} L${P(i * 10 + 1.4, 247)} L${P(i * 10 + 1, 236)} Z" fill="url(#g)"/>` : '');
    const line = (r, w, c = 'url(#g)') => `<circle r="${r}" fill="none" stroke="${c}" stroke-width="${w}"/>`;
    // девять фаз луны от молодой к старой, между ними камни в серебряной оправе
    const moons = list(9, i => {
      const [x, y] = at(i * 40 + 20, 226.5), k = (i - 4) / 4.6, r = 6.6, big = Math.abs(k) < .06 ? 0 : 1;
      const phase = big ? `<path d="M0 ${-r} A${r} ${r} 0 0 ${k < 0 ? 1 : 0} 0 ${r} A${f1(r * Math.abs(1 - 2 * (1 - Math.abs(k))))} ${r} 0 0 ${(k < 0) === (Math.abs(k) > .5) ? 0 : 1} 0 ${-r} Z" fill="#F4FBFF"/>` : `<circle r="${r}" fill="#F4FBFF"/>`;
      return `<g transform="translate(${f1(x)} ${f1(y)}) rotate(${i * 40 + 20})"><circle r="${r + .8}" fill="#060A12" stroke="#9FB4C8" stroke-width=".9"/>${phase}</g>`;
    });
    const rim = line(218, 2.2) + line(221.6, .7, '#C9D8E6') + line(235, 2.8) + line(231.4, .7, '#C9D8E6')
      + list(9, i => [9, 11.6, 28.4, 31].map((o, j) => `<circle cx="${f1(at(i * 40 + o, 226.5)[0])}" cy="${f1(at(i * 40 + o, 226.5)[1])}" r="${j % 3 ? 1.3 : 2}" fill="#DDEAF4"/>`).join(''));
    const gems = list(9, i => { const [x, y] = at(i * 40, 226.5);
      return `<g transform="translate(${f1(x)} ${f1(y)}) rotate(${i * 40})"><circle r="18" fill="${GEMS[i]}" opacity=".60" filter="url(#b)"/><path d="M-19 0 Q-8 -3 0 -15 Q8 -3 19 0 Q8 3 0 15 Q-8 3 -19 0 Z" fill="url(#g)" stroke="#101826" stroke-width=".8"/><path d="M0 -10 L6 0 L0 10 L-6 0 Z" fill="${GEMS[i]}"/><path d="M0 -10 L6 0 L0 -2 L-6 0 Z" fill="#fff" opacity=".6"/></g>`; });
    const band = '<circle r="226.5" fill="none" stroke="#05090F" stroke-width="16" opacity=".9"/>';
    return [svg(glowing(wheel, '#27E8CE', .85)), svg(band + glowing(rim, '#27E8CE', .4) + moons + gems)];
  }

  function nimbus(flipAt) {
    if (wrap) wrap.remove();
    layers = layers || build();
    wrap = document.createElement('div');
    wrap.className = 'ec-nimbus reap';
    wrap.style.setProperty('--at', `${flipAt ? flipAt + .15 : .15}s`);
    wrap.innerHTML = `<img src="${layers[0]}" alt=""><img src="${layers[1]}" alt="">`;
    return wrap;
  }

  // ---------- ход сцены ----------
  let run = 0, stageOn = false;
  const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

  function launch(host, { solid, halfH, limit, flipAt, over }) {
    const my = ++run;
    if (!host || !back.init()) return;
    const W = 960, H = Math.round(W * halfH / HALF_W);
    host.append(back.size(W, H, [HALF_W, halfH], solid ? 'sky' : 'fc-tails'), nimbus(flipAt));
    back.limit(limit); back.draw({ uSolid: solid ? 1 : 0 });
    let overlay = !!(over && flipAt && front.init());
    if (overlay) { over.append(front.size(1440, 810, [HALF_W, halfH], 'reap-front')); front.clear(); }
    const t0 = performance.now();
    const frame = now => {
      if (my !== run) return;
      const t = (now - t0) / 1000, a = flipAt ? t - flipAt : t;
      const v = { uTime: t + 3, uAfter: 0, uPhase: 1, uCrack: 1, uBlood: 0, uFire: Math.min(1, t / 1.1), uCut: solid ? 1 : .45 };
      if (flipAt) {
        v.uAfter = Math.max(0, a);
        v.uPhase = smooth(.5, flipAt - 3.2, t);
        v.uCrack = .92 * smooth(3.5, flipAt - .4, t) + (a > 0 ? .08 : 0);
        v.uBlood = smooth(flipAt - 3.4, flipAt - 1.9, t) * (1 - smooth(0, .5, a));
        v.uFire = a < 0 ? .22 * smooth(flipAt - 2.4, flipAt - .6, t) : 1 + 1.1 * Math.exp(-a * 1.4);
        v.uCut = a < 0 ? 0 : 1 - Math.exp(-a * 5);
      }
      back.draw(v);
      if (overlay) {
        const lunge = smooth(-.72, -.18, a);
        if (a > 1.6) { overlay = false; front.remove(); }
        else if (a > -2.2) front.draw({
          uTime: t, uVeil: .93 * smooth(-1.75, -1.05, a) * (1 - smooth(-.02, .14, a)), uForm: smooth(-1.9, -.75, a), uScale: .84 + .08 * smooth(-1.9, -.5, a) + 1.5 * lunge * lunge,
          uFade: smooth(-1.9, -1.4, a) * (1 - smooth(-.34, -.16, a)), uEyes: smooth(-1.0, -.7, a) * (.6 + .15 * Math.sin(t * 17)) + lunge * 1.2, uSwing: Math.max(0, (a + .27) / .24)
        });
      }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }

  /** Сцена 1920×1080: host — фон, over — слой поверх карточки. flipAt — секунда удара косы; 0 — сразу готовый ореол */
  function startStage(host, over, flipAt = 0) {
    if (!host) return;
    stageOn = true;
    launch(host, { solid: true, halfH: 27, limit: [HALF_W, 27], flipAt, over });
  }
  /** Одна карточка: ореол прямо за ней. На сцене его уже рисует startStage */
  function startCard(aura, em, box) {
    if (stageOn || !aura) return;
    launch(aura, { solid: false, halfH: 30, limit: [box.clientWidth / 2 / em, box.clientHeight / 2 / em].map(v => Math.max(25, Math.min(29.5, v))), flipAt: 0 });
  }
  function stopCard() { if (!stageOn) stop(); }
  function stop() { run++; stageOn = false; back.remove(); front.remove(); if (wrap) wrap.remove(); }

  return { load, startStage, startCard, stopCard, stop };
})();
