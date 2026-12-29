// 🦊 Девять хвостов кицунэ за міфічною карткой (WebGL); кольцо вокруг неё рисует fox-orbit.js.
// Включается из fox-foil.js только для міфічної. Нет WebGL — карточка остаётся без хвостов.
window.FoxTails = (() => {
  const EM_W = 96, EM_H = 60;          // размер сцены в em карточки (карточка 30×40)
  const W = 960, H = 600;
  const VERT = 'attribute vec2 p; varying vec2 uv; void main() { uv = p; gl_Position = vec4(p, 0., 1.); }';
  const FRAG = `
    precision highp float;
    varying vec2 uv;
    uniform float uTime, uOpen, uReach;   // секунды, 0..1 раскрытие, длина хвостов под размер окна
    uniform vec2 uTilt;
    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float noise(vec2 p) {
      vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
      return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
    }
    // опал: розовый → сиреневый → голубой → мятный, без золота
    vec3 opal(float t) {
      t = fract(t) * 4.;
      vec3 a = vec3(1., .42, .78), b = vec3(.68, .42, 1.), c = vec3(.34, .72, 1.), d = vec3(.50, 1., .88);
      if (t < 1.) return mix(a, b, t);
      if (t < 2.) return mix(b, c, t - 1.);
      if (t < 3.) return mix(c, d, t - 2.);
      return mix(d, a, t - 3.);
    }
    void main() {
      vec2 p = uv * vec2(${EM_W / 2}., ${EM_H / 2}.) - vec2(0., -13.) - uTilt * vec2(-1.2, .8);
      float ang = atan(p.x, p.y), dist = length(p);
      vec3 col = vec3(0.); float alpha = 0.;

      for (int j = 0; j < 9; j++) {
        float fj = float(j), k = floor((9. - fj) * .5), side = mod(fj, 2.) < .5 ? -1. : 1.;
        float id = k * side, open = smoothstep(0., 1., clamp(uOpen * 1.6 - k * .12, 0., 1.));
        float base = id * .40 + side * min(k, 1.) * .17, th = base * open;   // хвосты смотрят в стороны, где их не закрывает карточка
        float len = mix(41., 48., abs(sin(base))) * uReach * open + .001;
        float r = dist / len;
        if (r > 1.05) continue;
        th += side * min(k, 1.) * (.30 * sin(r * 3.1) - .42 * r * r) + sin(uTime * 1.1 + id * 1.7 - r * 3.4) * .15 * r;   // изгиб кончика и покачивание
        float x = (ang - th) * dist;                                                             // расстояние поперёк хвоста
        float w = 17.5 * uReach * pow(max(r, 0.), 1.05) * pow(max(1. - r, 0.), .56);
        float fur = noise(vec2(r * 15. - uTime * .9, id * 9. + sign(x) * 4.)) - .5 + (noise(vec2(r * 42. - uTime * 1.6, id * 5. + sign(x) * 2.)) - .5) * .5;
        w *= 1. + fur * .42;
        float e = abs(x) / max(w, .001);
        float body = smoothstep(1., .62, e + (noise(vec2(x * 5. + id * 3., r * 20. - uTime * 1.2)) - .5) * .30);
        float strand = noise(vec2(x * 1.5 + id * 13., r * 9. - uTime * 1.1)) * .6 + noise(vec2(x * 3.4 + id * 7., r * 16. - uTime * 1.7)) * .4;
        vec3 tone = opal(id * .13 + r * .32 - uTime * .045);
        vec3 c = tone * (.34 + .75 * strand) * mix(.55, 1.15, r);
        c += tone * smoothstep(.45, 1., e) * .75;                                                // светящийся контур
        c = mix(c, vec3(1., .97, 1.) * (.78 + .3 * strand), smoothstep(.66, .86, r + (strand - .5) * .34) * .88);   // белый кончик, как у лисы
        float run = fract(uTime * .33 + id * .21);
        c += vec3(1.) * exp(-pow((r - run) * 16., 2.)) * .55 * strand;                           // волна света бежит к кончику
        col = mix(col, c, body * .96); alpha = mix(alpha, 1., body * .96);
        float glow = exp(-max(abs(x) - w, 0.) * .42) * (1. - body) * smoothstep(1.05, .75, r) * smoothstep(.05, .3, r) * .42;
        col += tone * glow * (1. - alpha * .7); alpha = max(alpha, glow);
      }
      col += vec3(1., .75, .95) * exp(-dist * .085) * .35 * uOpen; alpha = max(alpha, exp(-dist * .085) * .5 * uOpen);
      vec2 edge = smoothstep(vec2(1.), vec2(.93), abs(uv));                                       // края холста не видны
      alpha = clamp(alpha, 0., 1.) * edge.x * edge.y;
      gl_FragColor = vec4(min(col, 1.) * alpha, alpha);
    }`;

  let gl = null, canvas = null, loc = null, failed = false, on = false, reach = 1;

  function init() {
    if (gl || failed) return !!gl;
    canvas = document.createElement('canvas');
    canvas.width = W; canvas.height = H; canvas.className = 'fc-tails';
    gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
    if (!gl) { failed = true; return false; }
    canvas.addEventListener('webglcontextlost', () => { gl = null; canvas.remove(); });
    const prog = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src); gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) { console.error('[FoxTails]', gl.getShaderInfoLog(sh)); failed = true; gl = null; return false; }
      gl.attachShader(prog, sh);
    }
    gl.linkProgram(prog); gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const p = gl.getAttribLocation(prog, 'p');
    gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    loc = Object.fromEntries(['uTime', 'uOpen', 'uReach', 'uTilt'].map(n => [n, gl.getUniformLocation(prog, n)]));
    gl.viewport(0, 0, W, H);
    return true;
  }

  function start(cardEl, hostWidth, cardId) {
    stop();
    if (!cardEl || !init()) return;
    const aura = cardEl.querySelector('.fc-aura');
    if (!aura) return;
    const em = parseFloat(getComputedStyle(cardEl).fontSize) || 20;
    reach = Math.max(.6, Math.min(1, (hostWidth / 2 / em - 1) / 47));
    aura.append(canvas);
    if (window.FoxOrbit) window.FoxOrbit.start(cardEl, aura, cardId);
    on = true;
  }

  /** t — секунды с появления, open — 0..1 */
  function draw(t, open, tilt) {
    if (!on || !gl) return;
    gl.uniform1f(loc.uTime, t); gl.uniform1f(loc.uOpen, open); gl.uniform1f(loc.uReach, reach); gl.uniform2f(loc.uTilt, tilt[0], tilt[1]);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    if (window.FoxOrbit) window.FoxOrbit.draw(t, open);
  }

  function stop() {
    on = false;
    if (canvas) canvas.remove();
    if (window.FoxOrbit) window.FoxOrbit.stop();
  }

  return { start, draw, stop };
})();
