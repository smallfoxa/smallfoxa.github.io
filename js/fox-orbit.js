// 🦊 Кольцо вокруг міфічної карточки: у каждой своё — снежинки, угольки, ноты, пузырьки…
// Дальняя половина кольца летит за карточкой, ближняя перед ней. Включается из fox-tails.js.
window.FoxOrbit = (() => {
  const W = 1000, H = 460, UNIT = 20;   // 50×23 em карточки
  const RX = 21.5, RY = 5.2, TAU = Math.PI * 2;
  const rnd = (a, b) => a + Math.random() * (b - a);

  // ---------- фигурки: рисуются в квадрате -1..1; c = [светлый, тёмный, свечение] ----------
  const poly = (x, pts) => { x.beginPath(); pts.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); };
  const star = (x, n, r1, r2) => poly(x, Array.from({ length: n * 2 }, (_, i) => { const a = i * Math.PI / n - Math.PI / 2, r = i % 2 ? r2 : r1; return [Math.cos(a) * r, Math.sin(a) * r]; }));
  const circle = (x, cx, cy, r) => { x.beginPath(); x.arc(cx, cy, r, 0, TAU); };
  const line = (x, w, color, ...pts) => { x.beginPath(); pts.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.lineWidth = w; x.strokeStyle = color; x.stroke(); };
  const oval = (x, cx, cy, rx, ry, rot) => { x.beginPath(); x.ellipse(cx, cy, rx, ry, rot, 0, TAU); };

  const SHAPES = {
    star(x) { star(x, 5, .95, .42); x.fill(); },
    glint(x) { star(x, 4, 1, .13); x.fill(); circle(x, 0, 0, .22); x.fill(); },
    gem(x, c) {
      poly(x, [[-.45, -.7], [.45, -.7], [.85, -.2], [0, .9], [-.85, -.2]]); x.fill();
      poly(x, [[-.45, -.7], [.45, -.7], [.3, -.2], [-.3, -.2]]); x.fillStyle = 'rgba(255,255,255,.65)'; x.fill();
      line(x, .06, 'rgba(255,255,255,.75)', [-.85, -.2], [.85, -.2]); line(x, .05, 'rgba(255,255,255,.5)', [-.3, -.2], [0, .9], [.3, -.2]);
    },
    petal(x) {
      x.beginPath(); x.moveTo(0, .95); x.bezierCurveTo(-.9, .4, -.75, -.7, -.16, -.92); x.lineTo(0, -.68); x.lineTo(.16, -.92); x.bezierCurveTo(.75, -.7, .9, .4, 0, .95); x.fill();
      line(x, .05, 'rgba(255,255,255,.55)', [0, .7], [0, -.35]);
    },
    rose(x) { // лепесток розы
      x.beginPath(); x.moveTo(0, .9); x.bezierCurveTo(-1, .5, -1.05, -.7, -.3, -.85); x.bezierCurveTo(.1, -.95, .95, -.8, .9, -.1); x.bezierCurveTo(.85, .45, .4, .75, 0, .9); x.fill();
      x.beginPath(); x.moveTo(-.6, -.35); x.bezierCurveTo(-.2, -.7, .4, -.6, .62, -.25); x.lineWidth = .09; x.strokeStyle = 'rgba(255,255,255,.4)'; x.stroke();
    },
    blossom(x, c) {
      for (let i = 0; i < 5; i++) { x.save(); x.rotate(i * TAU / 5); x.translate(0, -.52); x.scale(.46, .48); SHAPES.petal(x); x.restore(); }
      circle(x, 0, 0, .2); x.fillStyle = c[3] || '#FF6FA8'; x.fill();
      for (let i = 0; i < 5; i++) { const a = i * TAU / 5 + .6; circle(x, Math.cos(a) * .3, Math.sin(a) * .3, .055); x.fillStyle = '#FFE9A0'; x.fill(); }
    },
    feather(x, c) { // изогнутое перо: бахрома по краям и стержень
      x.scale(.68, 1); x.beginPath(); x.moveTo(-.06, .58);
      for (const [a, b] of [[-.4, .34], [-.3, .24], [-.52, .02], [-.4, -.06], [-.5, -.34], [-.36, -.4], [-.34, -.66]]) x.lineTo(a, b);
      x.quadraticCurveTo(-.12, -.95, .34, -1); x.quadraticCurveTo(.36, -.7, .32, -.5);
      for (const [a, b] of [[.22, -.42], [.34, -.2], [.2, -.14], [.28, .12], [.16, .18], [.2, .38]]) x.lineTo(a, b);
      x.closePath(); x.lineJoin = 'round'; x.lineWidth = .1; x.strokeStyle = x.fillStyle; x.stroke(); x.fill();
      x.beginPath(); x.moveTo(.26, -.9); x.quadraticCurveTo(-.12, -.1, -.02, 1); x.lineWidth = .08; x.lineCap = 'round'; x.strokeStyle = c[3] || 'rgba(255,255,255,.85)'; x.stroke();
      x.lineWidth = .035; for (const y of [-.5, -.2, .1]) { x.beginPath(); x.moveTo(-.04, y + .2); x.lineTo(-.36, y); x.moveTo(-.02, y + .18); x.lineTo(.2, y); x.stroke(); }
    },
    note(x) {
      oval(x, -.22, .62, .36, .26, -.4); x.fill(); x.fillRect(.02, -.9, .13, 1.5);
      x.beginPath(); x.moveTo(.08, -.92); x.bezierCurveTo(.2, -.4, .8, -.4, .5, .2); x.bezierCurveTo(.55, -.15, .25, -.25, .08, -.35); x.fill();
    },
    notes(x) {
      oval(x, -.6, .64, .28, .2, -.4); x.fill(); oval(x, .48, .5, .28, .2, -.4); x.fill();
      x.fillRect(-.44, -.7, .11, 1.32); x.fillRect(.64, -.85, .11, 1.32); poly(x, [[-.44, -.72], [.75, -.9], [.75, -.58], [-.44, -.4]]); x.fill();
    },
    vinyl(x, c) {
      circle(x, 0, 0, .95); x.fillStyle = '#10131A'; x.fill();
      for (const r of [.8, .66, .52]) { circle(x, 0, 0, r); x.lineWidth = .03; x.strokeStyle = 'rgba(255,255,255,.35)'; x.stroke(); }
      x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, .9, -1.1, -.6); x.closePath(); x.fillStyle = 'rgba(255,255,255,.3)'; x.fill();
      circle(x, 0, 0, .34); x.fillStyle = c[0]; x.fill(); circle(x, 0, 0, .07); x.fillStyle = '#10131A'; x.fill();
    },
    mask(x) {
      x.beginPath();
      x.moveTo(0, -.2); x.bezierCurveTo(.3, -.5, .75, -.62, 1, -.5); x.bezierCurveTo(1, 0, .75, .5, .38, .46); x.bezierCurveTo(.2, .44, .12, .2, 0, .2);
      x.bezierCurveTo(-.12, .2, -.2, .44, -.38, .46); x.bezierCurveTo(-.75, .5, -1, 0, -1, -.5); x.bezierCurveTo(-.75, -.62, -.3, -.5, 0, -.2);
      for (const s of [1, -1]) { x.moveTo(s * .46 + .24, .02); x.ellipse(s * .46, .02, .24, .13, -s * .25, 0, TAU); }
      x.fill('evenodd');
      circle(x, 0, -.28, .1); x.fillStyle = '#6FC0FF'; x.fill();
    },
    flame(x, c) {
      const f = () => { x.beginPath(); x.moveTo(0, 1); x.bezierCurveTo(-.85, .95, -.75, .1, -.28, -.25); x.bezierCurveTo(-.3, .08, -.06, .08, -.06, -.3); x.bezierCurveTo(-.06, -.6, .05, -.8, .2, -1); x.bezierCurveTo(.12, -.5, .8, -.1, .68, .45); x.bezierCurveTo(.62, .88, .3, 1, 0, 1); x.fill(); };
      f(); x.save(); x.translate(0, .42); x.scale(.52, .55); x.fillStyle = c[3] || '#FFF3B0'; f(); x.restore();
    },
    rock(x, c) {
      poly(x, [[-.8, -.2], [-.3, -.8], [.45, -.7], [.9, 0], [.5, .75], [-.35, .8]]); x.fill();
      line(x, .12, c[2], [-.55, -.2], [-.1, -.1], [.1, .3], [.5, .4]); line(x, .1, c[2], [-.1, -.1], [.25, -.5]);
    },
    snow(x, c) {
      x.lineCap = 'round';
      for (let i = 0; i < 6; i++) { x.save(); x.rotate(i * TAU / 6); line(x, .12, c[0], [0, 0], [0, -.92]); line(x, .09, c[0], [-.24, -.78], [0, -.54], [.24, -.78]); line(x, .08, c[0], [-.17, -.46], [0, -.29], [.17, -.46]); x.restore(); }
    },
    shard(x) {
      poly(x, [[0, -1], [.36, -.45], [.28, .6], [0, 1], [-.3, .5], [-.36, -.4]]); x.fill();
      poly(x, [[0, -1], [.36, -.45], [.05, -.25]]); x.fillStyle = 'rgba(255,255,255,.8)'; x.fill();
      poly(x, [[.05, -.25], [0, 1], [-.3, .5], [-.36, -.4]]); x.fillStyle = 'rgba(255,255,255,.28)'; x.fill();
      line(x, .05, 'rgba(255,255,255,.9)', [-.36, -.4], [.05, -.25], [.36, -.45]); line(x, .05, 'rgba(255,255,255,.7)', [.05, -.25], [0, 1]);
    },
    bolt(x) { poly(x, [[.2, -1], [-.55, .12], [-.05, .12], [-.25, 1], [.55, -.22], [.05, -.22], [.45, -1]]); x.fill(); },
    bubble(x, c) {
      const g = x.createRadialGradient(-.2, -.2, .1, 0, 0, .9); g.addColorStop(0, 'rgba(255,255,255,.05)'); g.addColorStop(.7, 'rgba(160,240,255,.14)'); g.addColorStop(1, c[1]);
      circle(x, 0, 0, .88); x.fillStyle = g; x.fill(); x.lineWidth = .07; x.strokeStyle = c[0]; x.stroke();
      oval(x, -.38, -.42, .24, .13, -.8); x.fillStyle = '#fff'; x.fill(); circle(x, .4, .42, .09); x.fill();
    },
    pearl(x, c) {
      const g = x.createRadialGradient(-.3, -.35, .05, 0, 0, .85); g.addColorStop(0, '#fff'); g.addColorStop(.45, c[0]); g.addColorStop(1, c[1]);
      circle(x, 0, 0, .8); x.fillStyle = g; x.fill();
    },
    shell(x) {
      x.beginPath(); x.moveTo(-.25, .8); x.lineTo(.25, .8); x.lineTo(.95, -.1);
      for (let i = 0; i < 5; i++) { const a = -i * Math.PI / 5; x.arc(Math.cos(a - .314) * .74, -.12 + Math.sin(a - .314) * .62, .26, a + .5, a - 1.3, true); }
      x.closePath(); x.fill();
      for (const k of [-.66, -.33, 0, .33, .66]) line(x, .06, 'rgba(255,255,255,.75)', [k * .25, .7], [k, -.65 + Math.abs(k) * .5]);
    },
    starfish(x) {
      star(x, 5, .85, .36); x.lineJoin = 'round'; x.lineWidth = .24; x.strokeStyle = x.fillStyle; x.stroke(); x.fill(); x.fillStyle = 'rgba(255,255,255,.8)';
      for (let i = 0; i < 5; i++) { const a = i * TAU / 5 - Math.PI / 2; for (const r of [.25, .48, .68]) { circle(x, Math.cos(a) * r, Math.sin(a) * r, .055); x.fill(); } }
    },
    leaf(x) {
      x.beginPath(); x.moveTo(0, 1); x.bezierCurveTo(-.85, .5, -.7, -.5, 0, -1); x.bezierCurveTo(.7, -.5, .85, .5, 0, 1); x.fill();
      line(x, .07, 'rgba(255,255,255,.7)', [0, .85], [0, -.7]); for (const y of [-.25, .1, .45]) line(x, .045, 'rgba(255,255,255,.55)', [-.32, y - .22], [0, y], [.32, y - .22]);
    },
    drop(x) {
      x.beginPath(); x.moveTo(0, -1); x.bezierCurveTo(.25, -.45, .68, -.05, .68, .34); x.bezierCurveTo(.68, .75, .38, 1, 0, 1); x.bezierCurveTo(-.38, 1, -.68, .75, -.68, .34); x.bezierCurveTo(-.68, -.05, -.25, -.45, 0, -1); x.fill();
      oval(x, -.28, .42, .13, .27, .35); x.fillStyle = 'rgba(255,255,255,.85)'; x.fill();
    },
    galaxy(x, c) {
      x.lineCap = 'round';
      for (const s of [0, Math.PI]) for (let i = 0; i < 26; i++) { const k = i / 26, a = s + k * 4.4, r = .12 + k * .8; circle(x, Math.cos(a) * r, Math.sin(a) * r * .62, .15 * (1 - k * .75)); x.globalAlpha = 1 - k * .7; x.fill(); }
      x.globalAlpha = 1; circle(x, 0, 0, .2); x.fillStyle = '#fff'; x.fill();
    },
    scale(x) {
      x.beginPath(); x.moveTo(0, -.9); x.bezierCurveTo(.95, -.8, .95, .25, 0, 1); x.bezierCurveTo(-.95, .25, -.95, -.8, 0, -.9); x.fill();
      x.beginPath(); x.moveTo(-.48, -.4); x.bezierCurveTo(-.2, -.72, .3, -.7, .5, -.4); x.lineWidth = .14; x.strokeStyle = 'rgba(255,255,255,.75)'; x.stroke(); line(x, .06, 'rgba(255,255,255,.6)', [0, -.5], [0, .7]);
    },
    moon(x) { x.beginPath(); x.arc(0, 0, .9, -1.1, 1.1, true); x.bezierCurveTo(-.45, .5, -.45, -.5, .41, -.8); x.fill(); },
    bat(x, c) {
      x.beginPath(); x.moveTo(0, -.2);
      for (const s of [1, -1]) { x.moveTo(0, -.2); x.lineTo(s * .1, -.48); x.lineTo(s * .18, -.2); x.bezierCurveTo(s * .4, -.55, s * .78, -.6, s, -.25); x.bezierCurveTo(s * .82, -.2, s * .74, -.02, s * .72, .2); x.bezierCurveTo(s * .55, .02, s * .42, .08, s * .36, .34); x.bezierCurveTo(s * .25, .16, s * .1, .2, 0, .5); x.closePath(); }
      x.fill(); x.lineWidth = .05; x.strokeStyle = c[2]; x.stroke();
      x.fillStyle = '#FF4B5E'; for (const s of [1, -1]) { circle(x, s * .07, -.16, .045); x.fill(); }
    },
    pixel(x) { x.fillRect(-.6, -.6, 1.2, 1.2); x.clearRect(-.25, -.25, .5, .5); },
    hex(x, c) { poly(x, Array.from({ length: 6 }, (_, i) => [Math.cos(i * TAU / 6) * .85, Math.sin(i * TAU / 6) * .85])); x.globalAlpha = .3; x.fill(); x.globalAlpha = 1; x.lineWidth = .14; x.strokeStyle = c[0]; x.stroke(); },
    heart(x) {
      x.beginPath(); x.moveTo(0, .85); x.bezierCurveTo(-1.3, 0, -.85, -.95, 0, -.38); x.bezierCurveTo(.85, -.95, 1.3, 0, 0, .85); x.fill();
      oval(x, -.42, -.35, .2, .12, -.7); x.fillStyle = 'rgba(255,255,255,.85)'; x.fill();
    },
    bow(x, c) {
      for (const s of [1, -1]) { x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(s * .3, -.6, s, -.75, s * .95, -.1); x.bezierCurveTo(s * .95, .4, s * .3, .3, 0, 0); x.fill(); poly(x, [[0, 0], [s * .62, .85], [s * .28, .8], [s * .16, .95]]); x.fill(); }
      circle(x, 0, 0, .2); x.fillStyle = c[3] || '#fff'; x.fill();
    },
    gear(x, c) {
      x.beginPath();
      for (let i = 0; i < 10; i++) for (const [d, r] of [[-.2, .7], [-.13, .95], [.13, .95], [.2, .7]]) { const a = i * TAU / 10 + d; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
      x.closePath(); x.moveTo(.42, 0); x.arc(0, 0, .42, 0, TAU); x.fill('evenodd');
      line(x, .12, c[1], [-.44, 0], [.44, 0]); line(x, .12, c[1], [0, -.44], [0, .44]); circle(x, 0, 0, .16); x.fill();
    },
    text(x, c, s) { x.font = `bold ${s.length > 2 ? 1 : 1.35}px "Segoe UI Symbol", Georgia, serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s, 0, .06); }
  };

  // ---------- у каждой карточки своя свита ----------
  // dots — цвета огоньков; kit — фигурки: s форма, c цвета, n сколько, em размер.
  // turn: tumble — кувыркается, spin — крутится плоско, sway — покачивается; rise — всплывает (em); blink — вспыхивает; add — светится; flap — машет.
  // lines — светящиеся нити вдоль кольца; bolts — молнии; trail — за огоньками тянется след.
  const GOLD = ['#FFF6CC', '#F2AE2E', '#FFC44D'];
  // стихии девяти хвостов божественної карточки, по порядку хвостов на рисунке
  const ELEMENTS = [
    ['blossom', ['#FFF4F8', '#FF8FBE', '#FF9CC8', '#F0588F'], 'spin'], ['shard', ['#F2FCFF', '#58B8F5', '#8FDCFF'], 'sway'], ['bolt', ['#FFFFFF', '#A45BFF', '#9A4DFF'], 'sway'],
    ['star', ['#FFFBD8', '#FFC02E', '#FFD35C'], 'spin'], ['flame', ['#FFC23D', '#FF3D0A', '#FF6A1A'], ''], ['drop', ['#D8FFFA', '#1FA8C9', '#39CFE8'], 'sway'],
    ['galaxy', ['#FFD6F6', '#7C5BFF', '#B06BFF'], 'spin'], ['leaf', ['#C9FFB0', '#1F9E4A', '#5CE07A'], 'tumble'], ['moon', ['#FFFFFF', '#B9CCFF', '#D4E0FF'], 'sway']
  ];
  // и то же для богини смерти: душа, перо, ликорис, обсидиан, часы, мотылёк, коса, фонарь, череп
  const DEATH = [
    ['flame', ['#C8FFF4', '#0B8FA8', '#27E8CE', '#F2FFFC'], ''], ['feather', ['#3A4A66', '#080B14', '#4E8FFF', '#C9D8E6'], 'float'], ['blossom', ['#FF6A78', '#A00A22', '#FF2B47', '#FFD9A0'], 'spin'],
    ['shard', ['#4A6A78', '#060A12', '#3AD2E0'], 'sway'], ['drop', ['#C8FFF4', '#159E92', '#35F0D0'], 'sway'], ['petal', ['#E9DCFF', '#6E45D8', '#A97DFF'], 'tumble'],
    ['moon', ['#FFFFFF', '#7F95AA', '#BFEAF5'], 'sway'], ['gem', ['#C8FFF4', '#0B8F80', '#2AE8C8'], 'sway'], ['mask', ['#FFFFFF', '#A9BDB8', '#66F5E0'], 'sway']
  ];
  const THEMES = {
    141: { dots: ['#FFD86B', '#FF5B6E', '#FFF1C9', '#FF9AA8'], n: 80, kit: [ // спалахи камер, зірки, рубіни
      { s: 'glint', c: [['#FFFFFF', '#FFF4D8', '#FFFFFF']], n: 16, em: [2.4, 5], blink: 3.4, add: 1 },
      { s: 'star', c: [GOLD], n: 15, em: [1.2, 2.2], turn: 'tumble' }, { s: 'gem', c: [['#FF8FA0', '#C10A2E', '#FF3355']], n: 9, em: [1.2, 1.8], turn: 'sway' }] },
    142: { dots: ['#FFD98A', '#8FB4FF', '#FFF0C4', '#5F86FF'], n: 80, lines: [{ color: '#FFF3DC', w: 4.5, dash: [.1, 11], wave: [6, .35, .5] }], kit: [ // перли, маски, троянди
      { s: 'mask', c: [['#FFF2BF', '#D98F1F', '#FFC861']], n: 6, em: [2.8, 3.5], turn: 'sway' }, { s: 'rose', c: [['#FF9DB4', '#C2183F', '#FF5A80'], ['#FFD0DC', '#E8557C', '#FF8FAE']], n: 17, em: [1, 1.8], turn: 'tumble' }] },
    143: { dots: ['#FFD24D', '#FFF0B8', '#FFB02E', '#FFE58A'], n: 70, lines: [{ color: '#FFCF5C', w: 1.4, count: 5, gap: .52, wave: [3, .7, .9] }], kit: [ // нотний стан і чорне пір'я
      { s: 'note', c: [GOLD], n: 8, em: [2, 2.8], turn: 'sway' }, { s: 'notes', c: [GOLD], n: 6, em: [2.2, 2.9], turn: 'sway' }, { s: 'text', t: ['𝄞'], c: [GOLD], n: 3, em: [3.6, 4.2], turn: 'sway' },
      { s: 'feather', c: [['#4A3A2A', '#0C0810', '#FFB838', '#FFCF5C']], n: 9, em: [3, 4.2], turn: 'float' }] },
    144: { dots: ['#3DF0A0', '#C9FFDF', '#FFD66B', '#2BC9A4'], n: 70, lines: [{ color: '#4DF5AE', w: 1.4, count: 5, gap: .52, wave: [4, .9, 1.5] }], kit: [ // джаз: ноти й платівки
      { s: 'note', c: [['#D8FFE9', '#1FC57F', '#2BF59B'], GOLD], n: 10, em: [2, 2.8], turn: 'sway' }, { s: 'notes', c: [['#D8FFE9', '#1FC57F', '#2BF59B'], GOLD], n: 9, em: [2.2, 2.9], turn: 'sway' }, { s: 'vinyl', c: [['#FFC94D', '#000', '#3DF0A0'], ['#3DF0A0', '#000', '#3DF0A0']], n: 5, em: [2.4, 3], turn: 'spin' }] },
    145: { dots: ['#FF2FA8', '#28E6FF', '#FF7AD0', '#9A5BFF'], n: 34, v: 1.9, trail: 9, lines: [{ color: '#FF2FA8', w: 3, shift: -.7 }, { color: '#28E6FF', w: 3, shift: .7 }, { color: '#FFFFFF', w: 2.4, dash: [46, 60], run: 420 }], kit: [ // неонова траса
      { s: 'glint', c: [['#FFFFFF', '#FF9ADB', '#FF2FA8'], ['#FFFFFF', '#A8F6FF', '#28E6FF']], n: 14, em: [1.4, 2.6], blink: 5, add: 1 }] },
    146: { dots: ['#FF6A1A', '#FFC23D', '#FF3510', '#FFE27A'], n: 110, rise: 3.2, kit: [ // полум'я, іскри, лава
      { s: 'flame', c: [['#FFB02E', '#FF3D0A', '#FF5A14']], n: 22, em: [1.8, 3.4], rise: 2.2, add: 1 }, { s: 'rock', c: [['#5A3A34', '#1C0D0E', '#FF6A1A']], n: 10, em: [1.2, 2.1], turn: 'spin' }] },
    147: { dots: ['#BDEBFF', '#FFFFFF', '#6FC4FF', '#DDF6FF'], n: 90, v: .42, kit: [ // сніжинки й крижинки
      { s: 'snow', c: [['#FFFFFF', '#9FE0FF', '#5CC2FF']], n: 22, em: [1.6, 3.4], turn: 'spin' }, { s: 'shard', c: [['#F2FCFF', '#58B8F5', '#8FDCFF']], n: 11, em: [1.6, 2.6], turn: 'sway' }] },
    148: { dots: ['#B678FF', '#E9D4FF', '#7C5BFF', '#8FC8FF'], n: 80, v: .9, bolts: 12, kit: [ // гроза
      { s: 'bolt', c: [['#FFFFFF', '#B06BFF', '#9A4DFF'], ['#FFFFFF', '#8FC8FF', '#5C9BFF']], n: 19, em: [2.2, 3.8], blink: 1.6, add: 1 }] },
    149: { dots: ['#7DF3FF', '#D8FFFA', '#39BFE8', '#A0FFE0'], n: 50, v: .42, kit: [ // бульбашки, перли, мушлі
      { s: 'bubble', c: [['#E8FFFF', 'rgba(90,210,255,.75)', '#7DE8FF']], n: 26, em: [1, 2.9], rise: 2.6 }, { s: 'pearl', c: [['#FFEFFA', '#BFA8E8', '#FFFFFF']], n: 9, em: [.9, 1.4] },
      { s: 'shell', c: [['#FFE6F0', '#FF9FBE', '#FFC4D8']], n: 4, em: [1.9, 2.4], turn: 'sway' }, { s: 'starfish', c: [['#FFD9A0', '#FF8A6B', '#FFB48A']], n: 4, em: [1.8, 2.3], turn: 'spin' }] },
    150: { dots: ['#FFC4DC', '#FFFFFF', '#FF9CC4', '#FFE3EF'], n: 55, v: .42, kit: [ // цвіт сакури
      { s: 'petal', c: [['#FFF0F6', '#FF9CC2', '#FFB8D4'], ['#FFFFFF', '#FFC1DA', '#FFD5E6']], n: 34, em: [1.1, 2], turn: 'tumble' }, { s: 'blossom', c: [['#FFF4F8', '#FFA6C9', '#FFB8D4', '#F0588F']], n: 10, em: [2.2, 3.1], turn: 'spin' }] },
    151: { dots: ['#FF9AC8', '#FFD27A', '#FF6FAE', '#FFE9C4'], n: 80, rise: 1.6, kit: [ // луска і подих дракона
      { s: 'scale', c: [['#FFD9EA', '#E8558F', '#FF86B8'], ['#FFEFD0', '#E8A04A', '#FFC87A']], n: 22, em: [1.3, 2.2], turn: 'tumble' }, { s: 'flame', c: [['#FFB8DA', '#FF3D92', '#FF5CA8', '#FFF0F6']], n: 13, em: [1.7, 2.9], rise: 2, add: 1 }] },
    152: { dots: ['#C9DCFF', '#FFFFFF', '#8FB0FF', '#E8EEFF'], n: 90, v: .4, kit: [ // місяці та зорі
      { s: 'moon', c: [['#FFFFFF', '#A9C4FF', '#BFD4FF'], ['#FFFBE8', '#E8D9A0', '#FFF2C4']], n: 13, em: [1.7, 2.8], turn: 'sway' }, { s: 'glint', c: [['#FFFFFF', '#CFE0FF', '#A9C4FF']], n: 20, em: [1.3, 2.8], blink: 1.6, add: 1 }] },
    153: { dots: ['#FFF2B8', '#FFFFFF', '#FFD86B', '#FFE9A0'], n: 80, kit: [ // пір'я світла
      { s: 'feather', c: [['#FFFFFF', '#FFE6A3', '#FFE08A', '#F2B63D']], n: 21, em: [2, 3.5], turn: 'float' }, { s: 'glint', c: [['#FFFFFF', '#FFF0B8', '#FFD86B']], n: 15, em: [1.6, 3.4], blink: 1.8, add: 1 }] },
    154: { dots: ['#FF2A48', '#A30E2A', '#FF7A8C', '#D4143A'], n: 75, kit: [ // кажани, троянди, рубіни
      { s: 'bat', c: [['#4A1020', '#14030A', '#FF2A48']], n: 13, em: [2.6, 4], flap: 1 }, { s: 'rose', c: [['#FF6A80', '#8E0A24', '#FF2A48']], n: 17, em: [1, 1.8], turn: 'tumble' }, { s: 'gem', c: [['#FF7A8C', '#8E0A24', '#FF2A48']], n: 6, em: [1.1, 1.6], turn: 'sway' }] },
    155: { dots: ['#FF8A2B', '#FFD24D', '#FF4A2B', '#FFF0A0'], n: 100, rise: 2.4, kit: [ // вогняне пір'я
      { s: 'feather', c: [['#FFE36B', '#FF3B1F', '#FF7A1F', '#FFF6C4'], ['#FFC23D', '#D41F4A', '#FF5A3D', '#FFE9A0']], n: 21, em: [2.1, 3.6], turn: 'float' }, { s: 'flame', c: [['#FFC23D', '#FF4A14', '#FF7A1F']], n: 9, em: [1.5, 2.4], rise: 2, add: 1 }] },
    156: { dots: ['#25F0FF', '#FF3DD8', '#8FFFF6', '#8A5BFF'], n: 45, lines: [{ color: '#25F0FF', w: 2.2, dash: [70, 14, 6, 14], run: 90, shift: -.6 }, { color: '#FF3DD8', w: 1.8, dash: [22, 30], run: -120, shift: .6 }], kit: [ // пікселі та код
      { s: 'pixel', c: [['#C9FFFF', '#25D8FF', '#25F0FF'], ['#FFC9F6', '#FF3DD8', '#FF3DD8']], n: 20, em: [.8, 1.6], blink: 2.6 }, { s: 'hex', c: [['#8FFFF6', '#25D8FF', '#25F0FF'], ['#FF9AEC', '#FF3DD8', '#FF3DD8']], n: 9, em: [1.7, 2.6], turn: 'tumble' }, { s: 'text', t: ['0', '1'], c: [['#E8FFFF', '#25F0FF', '#25F0FF']], n: 14, em: [1.6, 2.2], blink: 3.2 }] },
    157: { dots: ['#FF9ADB', '#FFE27A', '#A9CBFF', '#FFFFFF'], n: 65, kit: [ // сердечка, зірочки, бантики
      { s: 'heart', c: [['#FFC4E4', '#FF4FA8', '#FF86C8'], ['#FFE3F4', '#C98BFF', '#D9A8FF']], n: 17, em: [1.4, 2.3], turn: 'sway' }, { s: 'star', c: [['#FFFBD8', '#FFC93D', '#FFE27A'], ['#F0FAFF', '#7FC4FF', '#A9DCFF']], n: 15, em: [1.3, 2.1], turn: 'spin' }, { s: 'bow', c: [['#FFB8DE', '#FF5FB4', '#FF86C8', '#FFF0B0']], n: 5, em: [2.3, 2.8], turn: 'sway' }] },
    158: { dots: ['#FFD27A', '#E8A04A', '#FFF0C4', '#C98A3D'], n: 90, v: .42, lines: [{ color: '#FFCF7A', w: 1.8, shift: -.75 }, { color: '#FFCF7A', w: 1.8, shift: .75 }, { color: '#FFE3A8', w: 16, dash: [2, 14.5], run: 20, alpha: .6 }], kit: [ // шестерні й циферблат
      { s: 'gear', c: [['#FFE9B0', '#B8782A', '#FFC861'], ['#F5D0B0', '#9A5A35', '#E8A070']], n: 13, em: [1.8, 3.4], turn: 'spin' }, { s: 'text', t: ['XII', 'III', 'VI', 'IX', 'I', 'V', 'X'], c: [['#FFF6DC', '#FFC861', '#FFB02E']], n: 14, em: [1.9, 2.5], turn: 'sway' }] },
    159: { dots: ['#FFB8EC', '#B8E8FF', '#D9FFE9', '#FFF0B8'], n: 75, kit: [ // кристали з веселкою
      { s: 'shard', c: [['#FFE3F8', '#FF8FD8', '#FFB8EC'], ['#E3F6FF', '#7FC4FF', '#A9DCFF'], ['#E8FFF4', '#7DEBC4', '#A8FFE0'], ['#F4E8FF', '#B08CFF', '#D0B8FF']], n: 24, em: [1.7, 3.2], turn: 'sway' }, { s: 'glint', c: [['#FFFFFF', '#FFFFFF', '#FFD9F6']], n: 15, em: [1.6, 3.6], blink: 2.2, add: 1 }] },
    161: { dots: ['#FFE9AE', '#FFFFFF', '#FFC44D', '#FFF6D8'], n: 95, v: .40, lines: [{ color: '#FFD873', w: 1.6, shift: -.9 }, { color: '#FFD873', w: 1.6, shift: .9 }], kit: ELEMENTS.map(([s, c, turn], gem) => ({ s, c: [c], gem, n: 2, em: [3.1, 3.7], turn })) }, // дев'ять стихій
    162: { dots: ['#27E8CE', '#C8FFF4', '#0FA6B8', '#FF3B52'], n: 80, v: .36, rise: 1.5, lines: [{ color: '#9FB4C8', w: 2.2, shift: -.9, dash: [9, 5, 2, 5], run: 14 }, { color: '#9FB4C8', w: 2.2, shift: .9, dash: [9, 5, 2, 5], run: -14 }], kit: DEATH.map(([s, c, turn], gem) => ({ s, c: [c], gem: gem + 9, n: 2, em: [3.2, 3.8], turn })) } // душі та срібний ланцюг
  };
  // Богиня галактики (160) и всё, чему своя свита не задана: звёздная пыль
  const GALAXY = { dots: ['rgba(255,110,205,.8)', 'rgba(150,120,255,.8)', 'rgba(90,190,255,.8)', 'rgba(130,255,225,.8)'], n: 150 };

  // ---------- спрайты ----------
  function dot(color) {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    const clear = color[0] === '#' ? color + '00' : 'rgba(0,0,0,0)';
    g.addColorStop(0, '#fff'); g.addColorStop(.18, '#fff'); g.addColorStop(.32, color[0] === '#' ? color + 'CC' : color); g.addColorStop(1, clear);
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    return c;
  }
  const BOX = 128, HALF = 42; // фигурка 84px, вокруг неё место под свечение
  function figure(kind, colors, text) {
    const flat = document.createElement('canvas'); flat.width = flat.height = BOX;
    const f = flat.getContext('2d');
    f.translate(BOX / 2, BOX / 2); f.scale(HALF, HALF);
    const g = f.createLinearGradient(-.4, -1, .4, 1); g.addColorStop(0, colors[0]); g.addColorStop(1, colors[1]);
    f.fillStyle = g; SHAPES[kind](f, colors, text);
    const c = document.createElement('canvas'); c.width = c.height = BOX;
    const x = c.getContext('2d');
    x.shadowColor = colors[2]; x.shadowBlur = 20; x.drawImage(flat, 0, 0); x.shadowBlur = 7; x.drawImage(flat, 0, 0);
    return c;
  }

  let theme = null, back = null, front = null, dots = [], figs = [], sprites = {}, id = '';

  function build() {
    const t = theme;
    const v = t.v || .55;
    dots = Array.from({ length: t.n }, (_, i) => {
      const big = i % 11 === 0;
      return { a: rnd(0, TAU), v: rnd(v, v * 1.22), r: rnd(-.08, .08), y: rnd(-.55, .55), s: big ? rnd(44, 66) : rnd(9, 25), c: i % 4, p: Math.random() };
    });
    figs = [];
    for (const k of t.kit || []) {
      const gem = k.gem != null && !!window.FoxGems && window.FoxGems.ready(Math.floor(k.gem / 9));
      const list = (k.t || ['']).flatMap(s => k.c.map(c => figure(k.s, c, s)));
      const from = rnd(0, TAU);
      for (let i = 0; i < k.n; i++) figs.push({ k, gem, img: list[i % list.length], a: from + (i + rnd(-.32, .32)) / k.n * TAU, v: v * rnd(.94, 1.08), r: rnd(-.09, .09), y: rnd(-.9, .9), s: rnd(k.em[0], k.em[1]) * UNIT * BOX / (HALF * 2), p: Math.random(), q: rnd(.7, 1.3) * (Math.random() < .5 ? -1 : 1), z: 0 });
      if (gem) figs.slice(-k.n).forEach((d, i) => { d.a = (i * t.kit.length + k.gem % 9) / (k.n * t.kit.length) * TAU; d.v = v; d.r = (k.gem % 2 ? .035 : -.035); d.y = (k.gem % 3 - 1) * .45; }); // самоцветы идут ровной цепочкой и не слипаются
    }
  }

  const px = (a, spread) => W / 2 + Math.cos(a) * RX * UNIT * spread;
  const py = (a, spread, y) => H / 2 + (Math.sin(a) * RY * spread + y) * UNIT;
  const depth = z => 1 + z * .35;
  const fade = (z, open) => Math.min(1, open * (.55 + .45 * depth(z)) * Math.min(1, Math.abs(z) * 5 + .25));

  function drawLines(x, isFront, t, open) {
    for (const l of theme.lines || []) for (let j = 0; j < (l.count || 1); j++) {
      const shift = (l.shift || 0) + (l.count ? (j - (l.count - 1) / 2) * l.gap : 0), wave = l.wave || [0, 0, 0];
      x.beginPath();
      for (let i = 0; i <= 48; i++) { const a = (i / 48 + (isFront ? 0 : 1)) * Math.PI; x[i ? 'lineTo' : 'moveTo'](px(a, open), py(a, open, shift + Math.sin(a * wave[0] + t * wave[2]) * wave[1])); }
      x.setLineDash(l.dash || []); x.lineDashOffset = -t * (l.run || 24);
      x.lineCap = l.dash && l.dash[0] < 1 ? 'round' : 'butt'; x.strokeStyle = l.color;
      const al = open * (l.alpha || .85) * (isFront ? 1 : .6);
      if (l.w < 10) { x.lineWidth = l.w * 4; x.globalAlpha = al * .22; x.stroke(); }
      x.lineWidth = l.w; x.globalAlpha = al; x.stroke();
    }
    x.setLineDash([]);
  }

  // Молнии бьют вдоль кольца: форма меняется несколько раз в секунду
  function drawBolts(x, isFront, t, open) {
    const noise = n => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
    for (let b = 0; b < (theme.bolts || 0); b++) {
      const step = Math.floor(t * 11 + b * .37), life = t * 11 + b * .37 - step;
      if (noise(b * 7 + Math.floor(step / 3)) < .35) continue;
      const from = noise(b * 3.1 + Math.floor(step / 3) * 5.7) * TAU, seg = 11;
      x.beginPath(); let any = false;
      for (let i = 0; i <= seg; i++) {
        const a = from + i * .085;
        if ((Math.sin(a) > 0) !== isFront) { any = false; continue; }
        const j = i % seg ? noise(step * 13 + b * 31 + i) - .5 : 0;
        x[any ? 'lineTo' : 'moveTo'](px(a, open * (1 + j * .05)), py(a, open, j * 3.4)); any = true;
      }
      x.lineJoin = 'round';
      for (const [w, color, al] of [[16, '#8A4DFF', .22], [6, '#C9A0FF', .6], [2.2, '#FFFFFF', 1]]) { x.lineWidth = w; x.strokeStyle = color; x.globalAlpha = al * open * (1 - life * .5); x.stroke(); }
    }
  }

  function drawDots(x, isFront, t, open) {
    for (const d of dots) {
      const steps = theme.trail || 1;
      for (let i = 0; i < steps; i++) {
        const a = d.a + t * d.v - i * .022, z = Math.sin(a);
        if ((z > 0) !== isFront) continue;
        const life = theme.rise ? (t * .45 + d.p) % 1 : 0, spread = (1 + d.r) * open;
        const size = d.s * depth(z) * (.75 + .25 * Math.sin(t * 5 + d.a * 9)) * (1 - i / steps * .7) * (1 - life * .5);
        x.globalAlpha = fade(z, open) * (1 - i / steps) * (theme.rise ? Math.min(1, life * 6) * (1 - life) * 1.3 : 1);
        x.drawImage(sprites[id][d.c], px(a, spread) - size / 2, py(a, spread, d.y - life * (theme.rise || 0)) - size / 2, size, size);
      }
    }
  }

  function drawFigs(x, isFront, t, open) {
    for (const d of figs) {
      if ((d.z > 0) !== isFront) continue;
      const k = d.k, a = d.a + t * d.v, spread = (1 + d.r) * open, life = k.rise ? (t * .38 + d.p) % 1 : 0;
      let size = d.s * depth(d.z) * Math.min(1, open * 1.4), al = fade(d.z, open), rot = 0, sx = 1, sy = 1, y = d.y + Math.sin(t * 1.3 + d.p * 20) * .3;
      if (d.gem) rot = Math.sin(t * 1.2 + d.p * TAU) * .2; // самоцвет сам поворачивается объёмно
      else if (k.turn === 'tumble') { rot = d.p * TAU + t * d.q * .9; sx = Math.cos(t * d.q * 2.1 + d.p * TAU); sx = (sx < 0 ? -1 : 1) * Math.max(.22, Math.abs(sx)); }
      else if (k.turn === 'spin') rot = d.p * TAU + t * d.q;
      else if (k.turn === 'sway') rot = Math.sin(t * 1.5 + d.p * TAU) * .32;
      else if (k.turn === 'float') { rot = 1.1 * d.q + Math.sin(t * 1.4 + d.p * TAU) * .5; sx = .86 + .14 * Math.sin(t * 1.9 + d.p * 9); }
      if (k.flap) { sy = .72 + .38 * Math.sin(t * 15 + d.p * TAU); rot = Math.sin(t * 1.7 + d.p * TAU) * .22; y += Math.sin(t * 2.6 + d.p * TAU) * .5; }
      if (k.blink) { const f = Math.pow(.5 + .5 * Math.sin(t * k.blink * Math.abs(d.q) + d.p * TAU), k.add ? 4 : 1); al *= k.add ? .12 + .88 * f : .45 + .55 * f; if (k.add) size *= .55 + .45 * f; }
      if (k.rise) { y -= life * k.rise; al *= Math.min(1, life * 5, (1 - life) * 3); }
      if (k.s === 'flame' && !d.gem) { sx = .85 + .15 * Math.sin(t * 11 + d.p * 30); sy = 1 + .14 * Math.sin(t * 14 + d.p * 40); rot = Math.sin(t * 3 + d.p * TAU) * .16; }
      x.globalAlpha = Math.min(1, al); x.globalCompositeOperation = k.add ? 'lighter' : 'source-over';
      x.save(); x.translate(px(a, spread), py(a, spread, y)); x.rotate(rot); x.scale(sx, sy);
      if (d.gem) window.FoxGems.draw(x, k.gem, t * .9 + d.p * 9, size); else x.drawImage(d.img, -size / 2, -size / 2, size, size);
      x.restore();
    }
  }

  function start(cardEl, aura, cardId) {
    stop();
    id = String(cardId); theme = THEMES[id] || GALAXY;
    sprites[id] = sprites[id] || theme.dots.map(dot);
    build();
    const ring = cls => { const c = document.createElement('canvas'); c.width = W; c.height = H; c.className = `fc-ring ${cls}`; return c; };
    back = ring('b'); front = ring('f');
    aura.append(back); cardEl.append(front);
  }

  /** t — секунды с появления, open — 0..1 */
  function draw(t, open) {
    if (!back) return;
    for (const d of figs) d.z = Math.sin(d.a + t * d.v);
    figs.sort((p, q) => p.z - q.z); // ближние поверх дальних
    for (const [c, isFront] of [[back, false], [front, true]]) {
      const x = c.getContext('2d');
      x.globalAlpha = 1; x.clearRect(0, 0, W, H);
      x.globalCompositeOperation = 'lighter';
      drawLines(x, isFront, t, open); drawBolts(x, isFront, t, open); drawDots(x, isFront, t, open); drawFigs(x, isFront, t, open);
    }
  }

  function stop() { if (back) { back.remove(); front.remove(); back = front = null; } }

  /** Картинки девяти стихий для сцены открытия; set 0 — богиня света, 1 — богиня смерти */
  const elements = (set = 0) => (set ? DEATH : ELEMENTS).map(([s, c], i) => ({ url: window.FoxGems && window.FoxGems.ready(set) ? window.FoxGems.still(set * 9 + i) : figure(s, c).toDataURL(), color: c[2] }));

  return { start, draw, stop, elements };
})();
