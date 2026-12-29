// 🦊 Самоцветы божественных карточек, по девять у каждой. 0–8, богиня света: сакура, лёд, молния, звезда, огонь, капля, галактика, лист, луна.
// 9–17, богиня смерти: душа, воронье перо, ликорис, обсидиан, песочные часы, мотылёк, коса, фонарь, череп.
// Это заранее отрисованные 3D-кадры (assets/cards/gems), здесь они только показываются.
window.FoxGems = (() => {
  const NAMES = ['blossom', 'ice', 'bolt', 'star', 'flame', 'drop', 'galaxy', 'leaf', 'moon',
    'soul', 'feather', 'lily', 'obsidian', 'hourglass', 'moth', 'scythe', 'lantern', 'skull'];
  const COLORS = ['#FF8FC0', '#6CC6FF', '#A45BFF', '#FFC23D', '#FF6A1A', '#2FCBEE', '#A06BFF', '#4FE07A', '#C9D8FF',
    '#27E8CE', '#4E8FFF', '#FF2B47', '#3AD2E0', '#35F0D0', '#A97DFF', '#BFEAF5', '#2AE8C8', '#66F5E0'];
  const CELL = 224, N = 36, COLS = 6, TAU = Math.PI * 2;
  const SPEED = [9, 8, 9, 9, 17, 9, 8, 8, 8, 17, 9, 9, 8, 9, 13, 9, 9, 9]; // кадров в секунду; соседние кадры плавно перетекают
  const SET = 9, sheets = [], loading = [];   // набор 0 — свет, 1 — смерть; кадры грузятся набором

  /** Загрузить кадры; если файла нет, вместо самоцветов останутся старые рисованные фигурки */
  function load(set = 0) {
    loading[set] = loading[set] || Promise.all(NAMES.slice(set * SET, set * SET + SET).map(n => { const m = new Image(); m.src = `/assets/cards/gems/${n}.webp?v=1`; return m.decode().then(() => m); }))
      .then(list => { list.forEach((m, i) => { sheets[set * SET + i] = m; }); }).catch(() => { loading[set] = null; });
    return loading[set];
  }

  const cell = (x, i, k, size) => x.drawImage(sheets[i], k % COLS * CELL, Math.floor(k / COLS) * CELL, CELL, CELL, -size / 2, -size / 2, size, size);
  /** Самоцвет i с центром в (0,0); t — секунды */
  function draw(x, i, t, size) {
    const f = ((t * SPEED[i]) % N + N) % N, k = Math.floor(f), al = x.globalAlpha;
    cell(x, i, k, size);
    x.globalAlpha = al * (f - k); cell(x, i, (k + 1) % N, size); x.globalAlpha = al;
  }
  const stills = [];
  function still(i) {
    if (!stills[i]) { const c = document.createElement('canvas'); c.width = c.height = 160; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.translate(80, 80); cell(x, i, 4, 160); stills[i] = c.toDataURL(); }
    return stills[i];
  }

  // ---------- стихия в сцене открытия: сияние, лучи, золотая орбита, искры ----------
  const S = 440, C = S / 2;
  const sprite = (size, paint) => { const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d'); x.translate(size / 2, size / 2); paint(x); return c; };
  const alpha = (hex, a) => hex + Math.round(a * 255).toString(16).padStart(2, '0');
  const cache = {};
  function kit(color) {
    if (cache[color]) return cache[color];
    const glow = sprite(S, x => { const g = x.createRadialGradient(0, 0, 0, 0, 0, C); for (let k = 0; k <= 12; k++) g.addColorStop(k / 12, alpha(color, .62 * Math.exp(-k * k / 17) * (1 - k / 12))); x.fillStyle = g; x.fillRect(-C, -C, S, S); });
    const rays = sprite(S, x => { // тонкие лучи разной длины, к концу сходят на нет
      for (let k = 0; k < 22; k++) {
        const len = C * (.45 + .53 * Math.abs(Math.sin(k * 2.4 + 1))), w = k % 3 ? .016 : .034;
        const g = x.createRadialGradient(0, 0, 30, 0, 0, len); g.addColorStop(0, alpha(color, .55)); g.addColorStop(.4, alpha(color, .22)); g.addColorStop(1, alpha(color, 0));
        x.fillStyle = g; x.beginPath(); x.moveTo(0, 0); const a = k / 22 * TAU + Math.sin(k * 5.1) * .1; x.arc(0, 0, len, a - w, a + w); x.closePath(); x.fill();
      }
    });
    const dot = sprite(48, x => { const g = x.createRadialGradient(0, 0, 0, 0, 0, 24); g.addColorStop(0, '#FFFFFF'); g.addColorStop(.16, '#FFFFFF'); g.addColorStop(.34, alpha(color, .75)); g.addColorStop(1, alpha(color, 0)); x.fillStyle = g; x.fillRect(-24, -24, 48, 48); });
    // мягкая волна: светлый гребень, внутрь тянется цветной шлейф
    const wave = sprite(S, x => { const g = x.createRadialGradient(0, 0, 0, 0, 0, C); [[0, 0], [.35, 0], [.62, .16], [.80, .55]].forEach(([k, a]) => g.addColorStop(k, alpha(color, a))); g.addColorStop(.86, '#FFFFFFD0'); g.addColorStop(.91, alpha(color, .45)); g.addColorStop(1, alpha(color, 0)); x.fillStyle = g; x.fillRect(-C, -C, S, S); });
    return cache[color] = { glow, rays, dot, wave };
  }
  const band = {}; // ажурное кольцо: золотое или серебряное
  const METAL = [['#FFF3C4', '#D98E1C', '#FFE08A', '#FFFBE8', '#E09A24', '#FFE9AE', '#FFB52E'], ['#F4FBFF', '#5B6B80', '#C9D8E6', '#FFFFFF', '#6E8096', '#DDEAF4', '#27E8CE']];
  const ringOf = set => band[set] = band[set] || sprite(S, x => {
    const m = METAL[set], g = x.createLinearGradient(-110, -110, 110, 110); [0, .25, .45, .6, .78, 1].forEach((k, i) => g.addColorStop(k, m[i]));
    x.strokeStyle = x.fillStyle = g; x.shadowColor = m[6]; x.shadowBlur = 8;
    for (const [r, w] of [[112, 3], [103, 1.2]]) { x.beginPath(); x.arc(0, 0, r, 0, TAU); x.lineWidth = w; x.stroke(); }
    for (let k = 0; k < 48; k++) { const a = k / 48 * TAU; x.save(); x.rotate(a);
      if (k % 12 === 0) { x.beginPath(); x.moveTo(0, -132); x.lineTo(7, -110); x.lineTo(0, -92); x.lineTo(-7, -110); x.closePath(); x.fill(); }
      else if (k % 6 === 0) { x.beginPath(); x.arc(0, -112, 4.6, 0, TAU); x.fill(); }
      else { x.beginPath(); x.arc(0, -107.5, 1.3, 0, TAU); x.fill(); }
      x.restore(); }
  });
  const halfRing = (x, set, front, size, tilt, squash, spin) => { // ближняя или дальняя половина наклонённого кольца
    x.save(); x.rotate(tilt); x.beginPath(); x.rect(-C, front ? 0 : -C, S, C); x.clip(); x.scale(1, squash); x.rotate(spin); x.drawImage(ringOf(set), -size / 2, -size / 2, size, size); x.restore();
  };

  /** Оживить стихии: canvas.orb-c с data-i и data-w (секунда, когда стихия загорается).
   *  data-ride — душа из шествия: летит вокруг карточки по кругу (значение — место в цепочке 0..1) и к секунде data-in втягивается внутрь */
  function orbs(root) {
    const list = [...root.querySelectorAll('canvas.orb-c')].map(c => {
      c.width = c.height = S; const i = +c.dataset.i;
      return { c, x: c.getContext('2d'), i, set: Math.floor(i / SET), w: +c.dataset.w, ride: c.dataset.ride ? +c.dataset.ride : null, end: +c.dataset.in, k: kit(COLORS[i]), bits: Array.from({ length: 16 }, (_, j) => ({ a: j / 16 * TAU + Math.random(), r: 92 + Math.random() * 92, v: (.25 + Math.random() * .5) * (j % 2 ? 1 : -1), s: 9 + Math.random() * 17, p: Math.random() * TAU })) };
    });
    if (!list.length || !sheets[list[0].i]) return;
    ringOf(list[0].set);
    const t0 = performance.now();
    (function frame(now) {
      if (!list[0].x.canvas.isConnected) return;
      const time = (now - t0) / 1000;
      if (time > 9.6) return; // к перевороту карточки стихии уже влетели в неё
      requestAnimationFrame(frame);
      for (const o of list) {
        const t = time - o.w; if (t < 0) continue;
        const { x, k } = o, on = Math.min(1, t / .8), pulse = 1 + .07 * Math.sin(t * 3 + o.i);
        if (o.ride !== null) {
          // выплывает из тумана внизу, встаёт в хоровод; дальние прячутся за карточку, ближние проходят перед ней
          const up = 1 - Math.pow(1 - Math.min(1, t / 2.2), 3), pull = Math.max(0, Math.min(1, (time - o.end) / .9)), q = pull * pull * (3 - 2 * pull);
          const a = o.ride * TAU + time * .42 + q * 2.6, z = Math.sin(a), R = (1 - q) * (.72 + .28 * up);
          const px = Math.cos(a) * 760 * R, py = (z * 215 - 40 + Math.sin(time * 1.3 + o.i * 2) * 22) * (1 - q) + (1 - up) * 520, size = (.74 + .20 * z) * (1 - .72 * q);
          o.c.style.transform = `translate(${px.toFixed(1)}px, ${py.toFixed(1)}px) scale(${size.toFixed(3)})`;
          o.c.style.zIndex = z > 0 && pull < .6 ? 4 : 1; o.c.style.opacity = pull >= 1 ? 0 : (.80 + .20 * z) * Math.min(1, t / .6);
          if (pull >= 1) continue;
        }
        x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, S, S); x.translate(C, C);
        x.globalCompositeOperation = 'lighter';
        x.globalAlpha = on; x.save(); x.scale(pulse, pulse); x.drawImage(k.glow, -C, -C); x.restore();
        for (const [v, al] of [[.16, .85], [-.11, .6]]) { x.save(); x.rotate(t * v + o.i); x.globalAlpha = on * al * (.8 + .2 * Math.sin(t * 2.3 + v * 40)); x.drawImage(k.rays, -C, -C); x.restore(); }
        if (t < .9) { // вспышка появления: волна и белый всполох
          const q = t / .9, r = C * (.25 + .75 * (1 - (1 - q) * (1 - q)));
          x.globalAlpha = Math.pow(1 - q, 1.5); x.drawImage(k.wave, -r, -r, r * 2, r * 2);
        }
        x.globalCompositeOperation = 'source-over'; x.globalAlpha = on;
        const tilt = -.42 + .16 * Math.sin(t * .8 + o.i), squash = .30 + .08 * Math.sin(t * 1.1 + o.i * 2), grow = S * (.6 + .4 * (1 - Math.pow(1 - on, 3)));
        if (o.i !== 6) halfRing(x, o.set, false, grow, tilt, squash, t * .7);
        x.save(); x.translate(0, Math.sin(t * 1.9 + o.i) * 5); draw(x, o.i, t + o.i, 262); x.restore();
        if (o.i !== 6) halfRing(x, o.set, true, grow, tilt, squash, t * .7);
        x.globalCompositeOperation = 'lighter';
        for (const b of o.bits) {
          const a = b.a + t * b.v, r = b.r * (.5 + .5 * on), tw = .35 + .65 * Math.pow(.5 + .5 * Math.sin(t * 4 + b.p), 2), s = b.s * (.6 + .6 * tw);
          x.globalAlpha = on * tw; x.drawImage(k.dot, Math.cos(a) * r - s / 2, Math.sin(a) * r - s / 2, s, s);
        }
        if (t < .5) { x.globalAlpha = Math.pow(1 - t / .5, 2); x.save(); x.scale(6, 6); x.drawImage(k.dot, -24, -24); x.restore(); }
      }
    })(t0);
  }

  return { load, draw, still, orbs, ready: (set = 0) => !!sheets[set * SET] };
})();
