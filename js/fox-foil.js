// ✨ Живая карточка: параллакс по карте глубины + фольга в цветах канала (WebGL).
// Рядом с артом /assets/cards/01.jpg должна лежать карта глубины 01-depth.jpg (белое ближе, чёрное дальше).
// Нет WebGL или карты глубины — карточка просто остаётся обычной картинкой.
window.FoxFoil = (() => {
  const W = 840, H = 1120;
  // у каждой редкости свой эффект в шейдере; back — рубашка
  const LEVEL = { common: 0, rare: 1, epic: 2, legendary: 3, mythic: 4, back: 5, divine: 6, death: 7 };

  const VERT = `
    attribute vec2 p; varying vec2 uv;
    void main() { uv = vec2(p.x * .5 + .5, .5 - p.y * .5); gl_Position = vec4(p, 0., 1.); }`;

  const FRAG = `
    precision highp float;
    varying vec2 uv;
    uniform sampler2D uImg, uDepth;
    uniform vec2 uTilt;      // -1..1
    uniform float uTime, uLevel;

    const vec3 PINK = vec3(1., .47, .73), BLUE = vec3(.45, .84, 1.), LILAC = vec3(.76, .55, 1.), MINT = vec3(.62, .98, .92);

    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float noise(vec2 p) {
      vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
      return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
    }
    float fbm(vec2 p) { float v = 0., a = .5; for (int i = 0; i < 4; i++) { v += a * noise(p); p = p * 2.03 + 17.1; a *= .5; } return v; }
    vec3 lighten(vec3 a, vec3 b) { return 1. - (1. - a) * (1. - clamp(b, 0., 1.)); }

    // Опал — только у міфічної: розовый, сиреневый, голубой, мятный; золота нет, оно у легендарної
    vec3 opal(float t) {
      t = fract(t) * 4.;
      if (t < 1.) return mix(PINK, LILAC, t);
      if (t < 2.) return mix(LILAC, BLUE, t - 1.);
      if (t < 3.) return mix(BLUE, MINT, t - 2.);
      return mix(MINT, PINK, t - 3.);
    }
    // Цвета канала — у рубашки
    vec3 foxFoil(float t) {
      t = fract(t) * 3.;
      if (t < 1.) return mix(PINK, LILAC, smoothstep(0., 1., t));
      if (t < 2.) return mix(LILAC, BLUE, smoothstep(1., 2., t));
      return mix(BLUE, PINK, smoothstep(2., 3., t));
    }
    // < 0 внутри сердечка
    float heart(vec2 p) {
      p.x = abs(p.x); p.y = -p.y + .25;
      if (p.y + p.x > 1.) return length(p - vec2(.25, .75)) - .3536;
      vec2 a = p - vec2(0., 1.), b = p - .5 * max(p.x + p.y, 0.);
      return sqrt(min(dot(a, a), dot(b, b))) * sign(p.x - p.y);
    }
    float star(vec2 p) { p = abs(p); return max(0., 1. - (sqrt(p.x) + sqrt(p.y)) * 1.15); }

    // Сетка блёсток: каждая вспыхивает при своём угле наклона
    float glitter(vec2 q, float cells, float density) {
      vec2 g = q * cells, id = floor(g), f = fract(g) - .5;
      if (hash(id) > density) return 0.;
      vec2 c = (vec2(hash(id + 3.1), hash(id + 7.7)) - .5) * .4;
      float flash = pow(max(0., sin(hash(id + 1.7) * 6.283 + dot(uTilt, vec2(5., 4.)) + uTime * .8)), 6.);
      return star((f - c) * 3.2) * 1.4 * flash;
    }
    // Парящие вверх сердечки
    float floaters(vec2 q, float cells, float density, float speed) {
      q.y += uTime * speed;
      vec2 g = q * cells, id = floor(g), f = fract(g) - .5;
      if (hash(id + 21.) > density) return 0.;
      vec2 c = (vec2(hash(id + 4.), hash(id + 5.)) - .5) * .45;
      f -= c; f.x += sin(uTime * 1.3 + hash(id) * 6.) * .04;
      return smoothstep(.1, -.12, heart(f * (6. + hash(id + 6.) * 5.))) * (.45 + .4 * hash(id + 8.));
    }
    // Падающие хлопья: снег у рідкісної, сусальное золото у легендарної. x — форма, y — мерцание
    vec2 falling(vec2 q, float cells, float density, float speed, float size) {
      q.y -= uTime * speed;
      vec2 g = q * cells, id = floor(g), f = fract(g) - .5;
      if (hash(id + 33.) > density) return vec2(0.);
      f -= (vec2(hash(id + 4.), hash(id + 5.)) - .5) * .5;
      f.x += sin(uTime * 1.1 + hash(id) * 6.) * .09;
      return vec2(smoothstep(size, size * .3, length(f)), .5 + .5 * sin(uTime * 3. + hash(id + 2.) * 6.283 + uTilt.x * 4.));
    }
    // Грани: x — вспышка при своём наклоне, y — ребро, z — номер
    vec3 facets(vec2 p) {
      vec2 n = floor(p), f = fract(p);
      float d1 = 9., d2 = 9., id = 0.;
      for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
        vec2 g = vec2(float(i), float(j));
        vec2 r = g + vec2(hash(n + g), hash(n + g + 17.3)) * .85 - f;
        float dd = dot(r, r);
        if (dd < d1) { d2 = d1; d1 = dd; id = hash(n + g + 5.5); } else if (dd < d2) d2 = dd;
      }
      float flash = pow(.5 + .5 * sin(id * 6.283 + dot(uTilt, vec2(4.2, 3.4)) + uTime * .5), 5.);
      return vec3(flash, smoothstep(.10, .0, sqrt(d2) - sqrt(d1)), id);
    }
    float box(vec2 p, vec2 b, float r) { vec2 k = abs(p) - b + r; return length(max(k, 0.)) + min(max(k.x, k.y), 0.) - r; }

    float depthAt(vec2 s) { return texture2D(uDepth, clamp(s, .002, .998)).r; }

    void main() {
      vec2 base = (uv - .5) * (uLevel > 6.5 ? 1. : .93) + .5;
      vec2 shift = uTilt * vec2(.054, .042);

      // Идём от ближнего слоя к дальнему, пока не встретим поверхность
      float h = 1., prevH = 1., prevD = 0.;
      vec2 s = base;
      for (int i = 0; i <= 28; i++) {
        h = 1. - float(i) / 28.;
        s = base - shift * (h - .55);
        float d = depthAt(s);
        if (d >= h) { float a = d - h, b = prevH - prevD; h = mix(h, prevH, a / max(a + b, .0001)); s = base - shift * (h - .55); break; }
        prevH = h; prevD = d;
      }
      vec2 cs = clamp(s, .002, .998);
      vec3 dm = texture2D(uDepth, cs).rgb;
      float d = dm.g;                                       // точный силуэт — для масок
      vec3 col = texture2D(uImg, cs).rgb;

      vec2 q = vec2(uv.x, uv.y * 1.3333);
      float back = 1. - smoothstep(.34, .60, d), fig = 1. - back;
      float halo = smoothstep(.02, .50, dm.b - d) * back; halo *= halo;   // мягкое свечение вокруг лисички
      float body = fig * smoothstep(.36, .5, uv.y);         // наряд, но не лицо
      float lum = dot(col, vec3(.3, .59, .11));
      float wave = uv.x * .9 + uv.y * .55 + uTilt.x * .75 + uTilt.y * .45;
      vec3 shineTone = vec3(1., .96, .98);
      float shinePower = .13, alpha = 1.;

      if (uLevel < .5) {
        // ЗВИЧАЙНА — простая карточка: немного розовых сердечек, фольги нет
        float hs = floaters(q + shift * .6, 5., .20, .035) * back;
        col = mix(col, vec3(1., .72, .86), hs * .7);
        shinePower = .10;

      } else if (uLevel < 1.5) {
        // РІДКІСНА — лёд: холодный свет, тонкие полосы, иней по краям, снег
        vec3 ICE = vec3(.62, .88, 1.);
        col = mix(col, vec3(lum) * vec3(.80, .98, 1.16) * .55 + col * vec3(.50, .56, .62), back * .60);
        float band = pow(.5 + .5 * sin(wave * 5.5), 3.), lines = .5 + .5 * sin(wave * 95.);
        col = lighten(col, ICE * band * (.30 + .70 * lines) * back * .50);
        float edge = min(min(uv.x, 1. - uv.x), min(uv.y, 1. - uv.y) * 1.3333);
        vec3 fc = facets(q * 9.);
        float frost = smoothstep(.17, .0, edge + (fbm(q * 7.) - .47) * .20);
        col = mix(col, vec3(.86, .96, 1.), clamp(frost * (.42 + .50 * fc.y + .45 * fc.x), 0., 1.) * (.40 + .60 * back));
        vec2 s1 = falling(q + shift * .5, 9., .50, .05, .13), s2 = falling(q - shift * 1.5 + 4.3, 5., .30, .09, .10);
        col = mix(col, vec3(1.), s1.x * back * .85);
        col = mix(col, vec3(1.), s2.x * .75 * smoothstep(.16, .34, abs(uv.x - .5)));
        shineTone = vec3(.80, .95, 1.); shinePower = .22;

      } else if (uLevel < 2.5) {
        // ЕПІЧНА — тёмная магия: клубящийся дым и молнии за спиной
        vec3 VIO = vec3(.46, .14, 1.), MAG = vec3(.95, .34, 1.);
        vec2 w = q * 2.7 + shift * 5.;
        float n1 = fbm(w + vec2(uTime * .10, uTime * .22));
        float n = fbm(w * 1.2 + 2.4 * vec2(n1, 1. - n1) + vec2(-uTime * .07, uTime * .16));
        float smoke = smoothstep(.34, .72, n);
        col = mix(col, vec3(lum) * vec3(.34, .16, .62) + col * vec3(.34, .22, .46), back * .78);
        col = lighten(col, mix(VIO, MAG, smoothstep(.4, .75, n1)) * smoke * back * .80);
        float L = 0.;
        for (int i = 0; i < 3; i++) {
          float fi = float(i), tt = uTime * .75 + fi * .37, slot = floor(tt), ph = fract(tt);
          float x = .08 + .84 * hash(vec2(slot, fi + 3.)) + (fbm(vec2(q.y * 3.2, slot + fi * 9.)) - .47) * .62;
          float dist = abs(q.x - x);
          L += (.0042 / (dist + .0042) + .22 * exp(-dist * 16.)) * step(.30, hash(vec2(slot, fi))) * exp(-ph * 4.5);
        }
        col += vec3(.86, .74, 1.) * L * back + VIO * L * fig * .22;
        col += mix(VIO, MAG, .5 + .5 * sin(uTime * 2.)) * halo * (.45 + 1.3 * min(L, 1.));
        shineTone = vec3(.82, .62, 1.); shinePower = .15;

      } else if (uLevel < 3.5) {
        // ЛЕГЕНДАРНА — литое золото: фон отчеканен, лучи-гравировка, сусальные хлопья, золото на наряде
        vec3 DARK = vec3(.36, .17, .02), MID = vec3(1., .69, .16), HI = vec3(1., .96, .72);
        vec3 metal = mix(mix(DARK, MID, smoothstep(.02, .60, lum)), HI, smoothstep(.55, 1., lum));
        col = mix(col, metal, back * .80);
        vec2 rc = q - vec2(.5, .48) + shift * .5;
        float an = atan(rc.y, rc.x), rr = length(rc);
        float cut = smoothstep(-.25, .25, sin(an * 22.));                                    // гравировка
        float sheen = pow(.5 + .5 * sin(an * 2. + uTilt.x * 3.4 + uTilt.y * 2. + uTime * .5), 3.); // блик ходит по кругу, как по металлу
        col *= 1. - (1. - cut) * back * .16 * smoothstep(.1, .3, rr);
        col = lighten(col, HI * MID * (.22 + .78 * cut) * sheen * back * .60);
        vec2 f1 = falling(q + shift * .6, 12., .42, .055, .16), f2 = falling(q - shift * 1.6 + 2.7, 6., .26, .10, .10);
        col = mix(col, mix(MID, HI, f1.y), f1.x * back);
        col = mix(col, mix(MID, HI, f2.y), f2.x * smoothstep(.16, .34, abs(uv.x - .5)));
        float jewel = smoothstep(.45, .92, lum) * body;
        col = lighten(col, vec3(1., .80, .34) * jewel * (.16 + .84 * pow(.5 + .5 * sin(wave * 9. + uTime * .6), 4.)) * .62);
        col = lighten(col, MID * halo * .55);
        shineTone = vec3(1., .88, .50); shinePower = .30;

      } else if (uLevel < 4.5) {
        // МІФІЧНА — портал: в глубине живая галактика, рамка из опала, а лисичка выходит из карточки наружу.
        // Холст больше карточки (36×48em против 30×40em): всё, что за рамкой, прозрачно, кроме самой лисички.
        vec2 fp = (uv - .5) * vec2(1., 1.3333);
        float fd = box(fp, vec2(.4167, .5556), .0556);          // < 0 внутри карточки
        float inner = fd + .030;                                // внутренний край рамки
        float pop = smoothstep(.53, .62, d) * (1. - smoothstep(.36, .47, fp.y));   // что выходит вперёд; низ остаётся за рамкой

        float ca = (.004 + .008 * length(uTilt)) * back;
        col.r = mix(col.r, texture2D(uImg, clamp(cs + vec2(ca, 0.), .002, .998)).r, .85);
        col.b = mix(col.b, texture2D(uImg, clamp(cs - vec2(ca, 0.), .002, .998)).b, .85);

        // галактика закручивается за спиной; чем дальше фон, тем сильнее он растворяется в ней
        float far = 1. - smoothstep(.12, .46, d);
        vec2 gc = q - vec2(.5, .52) + shift * 2.2;
        float gr = length(gc), sw = 1.1 / (gr + .22) + uTime * .16;
        vec2 gk = mat2(cos(sw), -sin(sw), sin(sw), cos(sw)) * gc;
        float n1 = fbm(gk * 5. + 3.), n2 = fbm(gk * 8. + 11. - uTime * .06);
        vec3 gal = vec3(.05, .02, .16) + opal(gr * 1.1 - uTime * .06) * smoothstep(.38, .76, n1) * 1.05 + opal(gr * 1.1 + .45) * smoothstep(.46, .80, n2) * .8;
        gal += vec3(1.) * (glitter(q + shift * 1.6, 26., .7) + glitter(q + shift * .8 + 5.3, 42., .6) * .8);
        col = mix(col, col * mix(vec3(.50, .40, .85), vec3(1.), lum), back * .70);
        col = lighten(mix(col, gal, far * .50), gal * back * .42);

        // раз в несколько секунд от лисички расходится волна света
        float ph = fract(uTime * .19), wr = abs(gr - ph * 1.25), pulse = exp(-wr * wr * 900.) * (1. - ph);
        col = lighten(col, opal(atan(gc.y, gc.x) * .3183 + uTime * .1) * pulse * (.35 + .65 * back));

        float st = glitter(q + shift * 1.2, 24., .55);
        col += (opal(wave * 2.) * .35 + .75) * st * mix(.10, 1.1, back);
        float jewel = smoothstep(.55, .95, lum) * body;
        col += opal(wave * 1.6 + uTime * .1) * jewel * pow(.5 + .5 * sin(noise(q * 26.) * 12. + dot(uTilt, vec2(6., 5.)) + uTime), 4.) * .55;
        col += opal(atan(q.y - .6, q.x - .5) * .3183 + uTime * .12) * halo * .95;
        vec3 gp = vec3(dot(uv - .5, normalize(vec2(1., .55))) - uTilt.x * .85) + vec3(-.035, 0., .035);
        col = lighten(col, exp(-gp * gp * 90.) * .24);          // блик, разложенный в спектр

        // рамка: гранёный опал, цвет бежит по кругу и меняется от наклона
        float nac = fbm(fp * 7. + uTilt * .5 + uTime * .05), vein = fbm(fp * 16. - nac * 3.);   // перламутровые разводы
        float a2 = atan(fp.y, fp.x * 1.25), across = clamp(-fd / .030, 0., 1.);
        vec3 gem = mix(opal(a2 * .4775 + uTime * .07 + uTilt.x * .4 + nac * 1.3), vec3(1.), .16 + .55 * smoothstep(.45, .70, vein));
        gem *= .62 + .55 * sin(across * 3.1416);
        gem += vec3(1.) * pow(.5 + .5 * sin((fp.x + fp.y) * 14. - uTilt.x * 5. + uTime * .6), 12.) * .45 + glitter(q + 3.7, 46., .7) * .8;
        float comet = pow(.5 + .5 * cos(a2 - uTime * 1.3), 30.) + pow(.5 - .5 * cos(a2 - uTime * 1.3), 30.);
        gem += comet * .9;
        gem = mix(gem, vec3(.10, .03, .22), smoothstep(.0035, .0015, abs(inner)) + smoothstep(-.0045, -.002, fd));
        // тень от лисички на рамку: видно, что она впереди
        float shade = smoothstep(.34, .62, texture2D(uDepth, clamp(cs + vec2(-.014, -.018), .002, .998)).b);
        gem *= 1. - .55 * shade;

        float onFrame = smoothstep(-.0015, .0015, inner);
        col *= 1. - smoothstep(-.035, .0, inner) * .45 * (1. - onFrame) * (1. - pop);      // рамка отбрасывает тень внутрь
        col = mix(col, gem, onFrame * (1. - pop));

        // за карточкой: лисичка есть, фона нет; у края холста она рассыпается в звёздную пыль
        float ed = min(min(uv.x, 1. - uv.x), min(uv.y, 1. - uv.y) * 1.3333);
        float diss = smoothstep(.0, .075, ed - .012 - (fbm(q * 13. + uTime * .3) - .28) * .11);
        float outside = smoothstep(-.001, .0015, fd);
        col += opal(wave * 2. + uTime * .2) * (1. - diss) * outside * 1.2;
        alpha = mix(1., pop * diss, outside);
        shinePower = 0.;

      } else if (uLevel > 6.5) {
        // БОЖЕСТВЕННА, богиня смерти — дым и огонь душ шевелятся, череп лисы поднимается над рамкой,
        // рамка из чёрного серебра с цепью, по внешнему краю горит призрачный огонь.
        vec3 ICE = vec3(.86, 1., .97), TEAL = vec3(.13, .93, .82), RED = vec3(1., .12, .20), SILVER = vec3(.76, .84, .93);
        vec2 fp = (uv - .5) * vec2(1., 1.3333);
        float fd = box(fp, vec2(.4167, .5556), .0556);
        float inner = fd + .030;
        float low = 1. - smoothstep(.37, .47, fp.y);
        float pop = smoothstep(.43, .50, d) * low;
        // дым, череп и пламя на рисунке колышутся: фон читается со сдвигом, фигура остаётся на месте
        vec2 wob = (vec2(noise(q * 8. + vec2(0., uTime * .95)), noise(q * 8. + vec2(7.3, uTime * 1.15))) - .5) * .020 * (1. - smoothstep(.34, .42, d));
        vec2 ws = clamp(cs + wob, .002, .998);
        wob *= 1. - smoothstep(.36, .44, texture2D(uDepth, ws).g);
        col = texture2D(uImg, clamp(cs + wob, .002, .998)).rgb;
        lum = dot(col, vec3(.3, .59, .11));

        // огонь душ: всё бирюзовое на рисунке дышит, от фонаря идут волны
        float soul = smoothstep(.10, .38, min(col.g, col.b) - col.r);
        float flow = pow(.5 + .5 * sin(q.y * 17. + uTime * 2.1 + noise(q * 7. + uTime * .4) * 5.), 2.);
        col = lighten(col, mix(TEAL, ICE, .25) * soul * (.05 + .34 * flow));
        vec2 lp = (cs - vec2(.702, .606)) * vec2(1., 1.3333); float ld = length(lp);
        col = lighten(col, TEAL * exp(-ld * ld * 110.) * (.30 + .22 * noise(vec2(uTime * 5., 3.))));
        col = lighten(col, ICE * exp(-abs(ld - .26 * fract(uTime * .28)) * 70.) * (1. - fract(uTime * .28)) * .34);
        // глазницы черепа: раз в несколько секунд в них разгорается пламя
        float wake = .30 + .70 * pow(.5 + .5 * sin(uTime * 1.05), 5.);
        for (int i = 0; i < 2; i++) {
          vec2 ep = (cs - vec2(i == 0 ? .436 : .564, .160)) * vec2(1., 1.3333);
          ep.x += (noise(vec2(uTime * 4., ep.y * 60.)) - .5) * .008;
          col = lighten(col, (ICE * exp(-dot(ep, ep) * 5200.) * 1.4 + TEAL * exp(-dot(ep, ep) * 900.) * .7) * wake);
        }
        // ликорисы тлеют, лезвие косы ловит свет, серебряное шитьё мерцает
        float lily = smoothstep(.14, .36, col.r - col.b) * smoothstep(.42, .20, col.g);
        col += RED * lily * (.10 + .34 * pow(.5 + .5 * sin(uTime * 1.5 + noise(q * 5.) * 8.), 3.));
        float steel = smoothstep(.80, .90, d) * step(cs.x, .37) * step(cs.y, .42);
        float gl3 = (cs.x * .9 + cs.y * .6 - (-.25 + 1.6 * fract(uTime * .15 + uTilt.x * .12))) * 13.;
        col = lighten(col, ICE * steel * (exp(-gl3 * gl3) * .85 + .10));
        float jewel = smoothstep(.34, .72, lum) * body * (1. - soul) * (1. - lily);
        col += SILVER * jewel * pow(.5 + .5 * sin(wave * 12. - uTime * .9 + noise(q * 22.) * 5.), 5.) * .55;
        // искры-души поднимаются, над землёй ползёт туман
        vec2 s1 = falling(q + shift * .6, 11., .34, -.060, .10), s2 = falling(q - shift * 1.4 + 3.1, 6., .22, -.095, .075);
        col = lighten(col, mix(TEAL, ICE, s1.y) * s1.x * back * .9);
        float m1 = fbm(vec2(q.x * 3. - uTime * .10, q.y * 6. + uTime * .05) + shift * 3.);
        col = lighten(col, vec3(.10, .42, .42) * smoothstep(.40, .75, m1) * smoothstep(.55, 1.05, uv.y) * (.35 + .65 * back) * .8);
        col += TEAL * halo * .42;
        vec3 gp = vec3(dot(uv - .5, normalize(vec2(1., .55))) - uTilt.x * .85) + vec3(-.02, 0., .02);
        col = lighten(col, exp(-gp * gp * 110.) * vec3(.13, .20, .21));
        col *= 1. - smoothstep(.20, .44, fp.y) * .88;                         // тень под названием
        col = lighten(col, mix(TEAL, ICE, s2.y) * s2.x * .9);

        // рамка: чёрное серебро, по нему сплетённая цепь, в просветах огонь
        float side = step(abs(fp.y) - .5556, abs(fp.x) - .4167);
        float along = mix(fp.x, fp.y, side), ac = clamp(inner / .030, 0., 1.);
        float w1 = sin(along * 92.), y1 = abs(ac - .5 - .26 * w1), y2 = abs(ac - .5 + .26 * w1), over = step(0., cos(along * 92.));
        float l1 = smoothstep(.150, .085, y1), l2 = smoothstep(.150, .085, y2);
        float sheen = pow(.5 + .5 * sin(along * 13. - uTilt.x * 5. - uTilt.y * 4. + uTime * .7), 3.);
        vec3 gem = vec3(.022, .030, .045) + TEAL * (.10 + .34 * pow(.5 + .5 * sin(along * 26. + uTime * 1.9), 2.)) * smoothstep(.5, .1, abs(ac - .5));
        vec3 lk1 = SILVER * (.20 + .80 * smoothstep(.12, .0, y1)) * (.45 + .85 * sheen), lk2 = SILVER * (.20 + .80 * smoothstep(.12, .0, y2)) * (.45 + .85 * sheen);
        gem = mix(gem, mix(lk1, lk2, over), mix(l1, l2, over)); gem = mix(gem, mix(lk2, lk1, over), mix(l2, l1, over) * (1. - mix(l1, l2, over)));
        gem = mix(gem, vec3(.01, .015, .025), (1. - max(l1, l2)) * smoothstep(.20, .155, min(y1, y2)) * .8);
        float rimIn = smoothstep(.0040, .0012, abs(inner - .0030)), rimOut = smoothstep(.0050, .0016, abs(fd + .0040));
        gem = mix(gem, SILVER * (.50 + .75 * sheen) + ICE * .12, max(rimIn, rimOut));
        float a2 = atan(fp.y, fp.x * 1.25), comet = pow(.5 + .5 * cos(a2 + uTime * .9), 40.) + pow(.5 - .5 * cos(a2 + uTime * .9), 40.);
        gem += mix(TEAL, ICE, .5) * comet * .75 + ICE * glitter(q + 3.7, 50., .5) * .6;
        float shade = smoothstep(.40, .62, texture2D(uDepth, clamp(cs + vec2(-.014, -.018), .002, .998)).b);
        gem *= 1. - .45 * shade;

        // череп — дух: просвечивает поверх рамки и поднимается над карточкой
        float ghost = smoothstep(.08, .38, lum) * soul * (1. - smoothstep(.26, .33, cs.y)) * smoothstep(.002, .03, cs.y) * (1. - pop) * (.72 + .28 * sin(uTime * 1.3));
        ghost *= smoothstep(.0, .10, cs.x - .22) * (1. - smoothstep(.62, .72, cs.x));
        float onFrame = smoothstep(-.0015, .0015, inner);
        col *= 1. - smoothstep(-.035, .0, inner) * .5 * (1. - onFrame) * (1. - pop) * (1. - ghost);
        col = mix(col, gem, onFrame * (1. - max(pop, ghost * .85)));

        // снаружи: языки огня от рамки вверх, у края холста фигура рассыпается искрами
        float ed = min(min(uv.x, 1. - uv.x), min(uv.y, 1. - uv.y) * 1.3333);
        float diss = smoothstep(.0, .05, ed - .006 - (fbm(q * 15. + uTime * .3) - .28) * .07);
        float outside = smoothstep(-.001, .0015, fd);
        float n2 = noise(vec2(fp.x * 15., fp.y * 9. + uTime * 1.25)) * .6 + noise(vec2(fp.x * 34. + 5., fp.y * 20. + uTime * 2.6)) * .4;
        float reach = .022 + .042 * smoothstep(.1, -.5, fp.y);
        float fl = (1. - max(fd, 0.) / (reach * (.10 + 3.4 * n2 * n2 * n2))) * smoothstep(.0, .03, ed);
        vec3 flame = mix(mix(vec3(.02, .28, .50), TEAL, smoothstep(.12, .45, fl)), ICE, smoothstep(.62, .95, fl));
        float zone = smoothstep(.17, .10, abs(uv.x - .5)) * smoothstep(-.40, -.52, fp.y);   // над карточкой место для ушей черепа
        float fa = smoothstep(.0, .55, fl) * .90 * (1. - .85 * zone);
        float solid = max(pop * diss, ghost * diss);
        col += mix(TEAL, ICE, .4) * (1. - diss) * outside * pop * 1.2;
        col = mix(col, mix(flame, col * (1. + .55 * ghost), solid), outside);
        alpha = mix(1., max(solid, fa), outside);
        shinePower = 0.;

      } else if (uLevel > 5.5) {
        // БОЖЕСТВЕННА — живое затмение: корона дышит, девять хвостов светятся каждый своим цветом,
        // рамка из чёрного обсидиана с золотыми прожилками. Холст больше карточки, как у міфічної.
        vec3 WHITE = vec3(1., .97, .88), GOLD = vec3(1., .74, .28);
        vec2 fp = (uv - .5) * vec2(1., 1.3333);
        float fd = box(fp, vec2(.4167, .5556), .0556);
        float inner = fd + .030;
        float low = 1. - smoothstep(.37, .47, fp.y);
        float pop = smoothstep(.43, .50, d) * low;             // выходят лисичка, хвосты и летящие осколки
        pop *= smoothstep(.115, .145, cs.y);                   // кольцо затмения с рисунка остаётся внутри рамки
        float space = 1. - smoothstep(.40, .47, d);
        float tail = smoothstep(.45, .53, d) * (1. - smoothstep(.77, .86, d)) * smoothstep(.10, .20, abs(cs.x - .498)) * (1. - smoothstep(.66, .74, cs.y));

        // корона вокруг чёрного солнца: положение диска взято с рисунка
        vec2 e = (cs - vec2(.498, .190)) * vec2(1., 1.3333);
        float er = length(e), eo = max(er - .183, 0.);
        vec2 ed2 = e / max(er, .001);
        float rays = noise(ed2 * 7. + vec2(uTime * .22, 0.)) * .6 + noise(ed2 * 19. - vec2(0., uTime * .3)) * .4;
        float corona = exp(-eo * mix(34., 5.5, rays * rays)) * smoothstep(.178, .186, er);
        col = lighten(col, mix(WHITE, GOLD, smoothstep(0., .22, eo)) * corona * space * (.50 + .28 * sin(uTime * 1.6)));
        col *= 1. - (1. - smoothstep(.168, .180, er)) * space * .9;          // диск остаётся чёрным
        // лучи света медленно вращаются по космосу
        float beam = pow(.5 + .5 * sin(atan(e.y, e.x) * 9. + uTime * .25 + uTilt.x * 1.2), 6.) * smoothstep(.2, .5, er) * exp(-er * 1.4);
        col = lighten(col, GOLD * beam * space * .45);
        col += (glitter(q + shift * 1.6, 30., .55) + glitter(q + shift * .8 + 5.3, 46., .45) * .7) * WHITE * space;

        // по хвостам от лисички к кончикам бежит волна их собственного света
        float reachT = length((cs - vec2(.498, .47)) * vec2(1., 1.3333));
        float flow = pow(.5 + .5 * sin(reachT * 26. - uTime * 2.6 + noise(q * 9.) * 2.), 3.);
        vec3 own = col / max(max(col.r, max(col.g, col.b)), .05);
        col = lighten(col, own * own * tail * (.14 + .62 * flow));
        col += WHITE * glitter(q + shift + 2.1, 34., .6) * tail * 1.1;

        // золотое шитьё переливается, планета в ладонях светится
        float jewel = smoothstep(.50, .90, lum) * body * smoothstep(.02, .22, col.r - col.b) * (1. - tail);
        col += GOLD * jewel * pow(.5 + .5 * sin(wave * 12. - uTime * 1.1 + noise(q * 22.) * 5.), 5.) * .75;
        vec2 gl2 = (cs - vec2(.502, .421)) * vec2(1., 1.3333);
        float gd = length(gl2);
        col = lighten(col, vec3(.62, .86, 1.) * exp(-gd * gd * 240.) * (.30 + .16 * sin(uTime * 2.1)));
        col = lighten(col, WHITE * exp(-abs(gd - .058 - .10 * fract(uTime * .35)) * 90.) * (1. - fract(uTime * .35)) * .55);
        col += GOLD * halo * .55;
        vec3 gp = vec3(dot(uv - .5, normalize(vec2(1., .55))) - uTilt.x * .85) + vec3(-.02, 0., .02);
        col = lighten(col, exp(-gp * gp * 110.) * vec3(.24, .21, .15));
        col *= 1. - smoothstep(.20, .44, fp.y) * .88;                         // тень под названием, общая для платья и фона

        // рамка: обсидиан, по нему светящиеся золотые трещины, вдоль краёв литые канты
        float cr = abs(fbm(fp * 6.5 + 4.) - .47), cr2 = abs(fbm(fp * 13. + 19.) - .47);
        float a2 = atan(fp.y, fp.x * 1.25);
        float live = .55 + .45 * sin(a2 * 3. - uTime * 1.4 + uTilt.x * 2.);
        float crack = smoothstep(.020, .003, cr) + smoothstep(.013, .002, cr2) * .55;
        vec3 gem = vec3(.030, .022, .040) + vec3(.16, .15, .20) * pow(.5 + .5 * sin((fp.x + fp.y) * 11. - uTilt.x * 5. + uTime * .5), 10.);
        gem += mix(GOLD, WHITE, live) * crack * (.55 + .75 * live);
        float rimIn = smoothstep(.0040, .0012, abs(inner - .0032)), rimOut = smoothstep(.0046, .0014, abs(fd + .0042));
        float spin = .5 + .5 * sin(a2 * 2. + uTime * .9 - uTilt.x * 3.);
        gem = mix(gem, mix(vec3(.80, .50, .10), WHITE, spin * spin), max(rimIn, rimOut));
        float comet = pow(.5 + .5 * cos(a2 - uTime * 1.1), 40.) + pow(.5 - .5 * cos(a2 - uTime * 1.1), 40.);
        gem += WHITE * comet * .85 + WHITE * glitter(q + 3.7, 50., .6) * .7;
        float shade = smoothstep(.40, .62, texture2D(uDepth, clamp(cs + vec2(-.014, -.018), .002, .998)).b);
        gem *= 1. - .45 * shade;

        float onFrame = smoothstep(-.0015, .0015, inner);
        col *= 1. - smoothstep(-.035, .0, inner) * .5 * (1. - onFrame) * (1. - pop);
        col = mix(col, gem, onFrame * (1. - pop));

        // у края холста хвосты и подол рассыпаются золотой пылью
        float ed = min(min(uv.x, 1. - uv.x), min(uv.y, 1. - uv.y) * 1.3333);
        float diss = smoothstep(.0, .06, ed - .008 - (fbm(q * 15. + uTime * .3) - .28) * .09);
        float outside = smoothstep(-.001, .0015, fd);
        col += mix(GOLD, WHITE, .4) * (1. - diss) * outside * 1.2;
        alpha = mix(1., pop * diss, outside);
        shinePower = 0.;

      } else {
        // РУБАШКА — фольга в цветах канала
        vec3 foil = foxFoil(wave + (noise(q * 3.5 + uTime * .12) - .5) * .9);
        float k = back * .7 * (.35 + .65 * (.5 + .5 * sin(wave * 12.6 + uv.x * 3.8)));
        col = lighten(mix(col, col * (foil * .75 + .42), k), foil * k * .34);
        col += (foil * .4 + .7) * (glitter(q, 20., .5) + glitter(q + 5.3, 34., .42) * .8) * mix(.2, 1., back);
        shinePower = .20;
      }

      // Глянцевый блик через всю карточку
      float pos = dot(uv - .5, normalize(vec2(1., .55))) - uTilt.x * .85;
      col = lighten(col, shineTone * (exp(-pos * pos * 60.) + .35 * exp(-(pos - .16) * (pos - .16) * 900.)) * shinePower);

      gl_FragColor = vec4(clamp(col, 0., 1.) * alpha, alpha);
    }`;

  let gl = null, canvas = null, loc = null, failed = false, run = 0;

  function init() {
    if (gl || failed) return !!gl;
    canvas = document.createElement('canvas');
    canvas.width = W; canvas.height = H; canvas.className = 'fc-live';
    gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: false });
    if (!gl) { failed = true; return false; }
    canvas.addEventListener('webglcontextlost', () => { gl = null; canvas.remove(); });
    const prog = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src); gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        console.error('[FoxFoil]', gl.getShaderInfoLog(sh)); failed = true; gl = null; return false;
      }
      gl.attachShader(prog, sh);
    }
    gl.linkProgram(prog); gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const p = gl.getAttribLocation(prog, 'p');
    gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    loc = Object.fromEntries(['uImg', 'uDepth', 'uTilt', 'uTime', 'uLevel'].map(n => [n, gl.getUniformLocation(prog, n)]));
    rearReady = false;
    for (let unit = 0; unit < 4; unit++) { // 0–1 — лицо, 2–3 — рубашка для вращения
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, w, gl.CLAMP_TO_EDGE);
      for (const f of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, f, gl.LINEAR);
    }
    gl.uniform1i(loc.uImg, 0); gl.uniform1i(loc.uDepth, 1);
    gl.viewport(0, 0, W, H);
    return true;
  }

  const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error(src)); i.src = src; });
  const depthUrl = card => card.image.replace(/\.(\w+)$/, '-depth.$1');

  // Карта глубины для шейдера: R — силуэт, расширенный на несколько пикселей (при сдвиге тянется фон,
  // а не волосы лисички), G — исходная глубина для масок, B — широкое размытие для свечения вокруг лисички
  function prepareDepth(img) {
    const w = 420, h = 560, c = document.createElement('canvas');
    c.width = w; c.height = h;
    const x = c.getContext('2d');
    x.drawImage(img, 0, 0, w, h);
    const px = x.getImageData(0, 0, w, h), n = w * h;
    let src = new Float32Array(n);
    for (let i = 0; i < n; i++) src[i] = px.data[i * 4];
    const orig = src;
    const pass = (from, step, count, len, r, fn) => {
      const out = new Float32Array(n);
      for (let a = 0; a < count; a++) for (let b = 0; b < len; b++) {
        let v = 0, k = 0;
        for (let j = Math.max(0, b - r); j <= Math.min(len - 1, b + r); j++) { v = fn(v, from[step === 1 ? a * w + j : j * w + a]); k++; }
        out[step === 1 ? a * w + b : b * w + a] = fn === Math.max ? v : v / k;
      }
      return out;
    };
    const add = (a, b) => a + b;
    // размытие бегущей суммой: быстро при любом радиусе
    const blur = (from, step, count, len, r) => {
      const out = new Float32Array(n);
      for (let a = 0; a < count; a++) {
        const at = j => from[step === 1 ? a * w + Math.max(0, Math.min(len - 1, j)) : Math.max(0, Math.min(len - 1, j)) * w + a];
        let sum = 0;
        for (let j = -r; j <= r; j++) sum += at(j);
        for (let b = 0; b < len; b++) { out[step === 1 ? a * w + b : b * w + a] = sum / (2 * r + 1); sum += at(b + r + 1) - at(b - r); }
      }
      return out;
    };
    let glow = orig;
    for (let i = 0; i < 2; i++) glow = blur(blur(glow, 1, h, w, 12), w, w, h, 12);
    src = pass(pass(src, 1, h, w, 6, Math.max), w, w, h, 6, Math.max);
    src = pass(pass(src, 1, h, w, 2, add), w, w, h, 2, add);
    for (let i = 0; i < n; i++) { px.data[i * 4] = src[i]; px.data[i * 4 + 1] = orig[i]; px.data[i * 4 + 2] = glow[i]; }
    x.putImageData(px, 0, 0);
    return c;
  }

  // Плавное «покачивание в руке»
  function tiltAt(t) {
    return [Math.sin(t * 1.15) * .85 + Math.sin(t * .47) * .15, Math.cos(t * .83) * .7];
  }

  // Рубашка на обороте: грузим один раз, дальше она ждёт в видеопамяти
  let rearReady = false;
  function loadRear() {
    const c = window.FoxCard.BACK, was = gl;
    if (rearReady) return;
    Promise.all([load(c.image), load(depthUrl(c))]).then(([img, depth]) => {
      if (!gl || gl !== was) return;
      gl.activeTexture(gl.TEXTURE2); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
      gl.activeTexture(gl.TEXTURE3); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, prepareDepth(depth));
      rearReady = true;
    }).catch(() => {}); // останется обычная картинка рубашки
  }
  // Сильный поворот не должен растягивать параллакс: дальше предела он просто останавливается
  const soft = (deg, by) => Math.tanh(deg / by) * 1.1;
  const limit = v => Math.max(-1.2, Math.min(1.2, v));

  /** Оживляет карточку. tiltEl — обёртка, которая наклоняется вместе с параллаксом. delay — мс до начала покачивания.
   *  host/art — что оживляем: лицо карточки или рубашку.
   *  spin — функция (now) => { yaw, pitch, sway }: карточку крутят рукой, на обороте видна .fox-back внутри tiltEl */
  function animate(root, card, { tiltEl = null, delay = 0, host = '.fox-card', art: artSel = '.fc-art', spin = null } = {}) {
    const my = ++run;
    stopFx();
    const art = root.querySelector(artSel);
    const t0 = performance.now();
    let live = false, turned = false, rearOn = false;
    const rear = spin && tiltEl.querySelector('.fox-back');
    const level = LEVEL[window.FoxCard.skin(card)] || LEVEL[card.rarity] || 0;

    // Какая сторона сейчас рисуется на холсте. Меняем её ровно на ребре, поэтому подмены не видно
    function side() {
      const want = turned && rearReady;
      if (want === rearOn) return;
      rearOn = want;
      if (want) rear.appendChild(canvas); else art.insertBefore(canvas, art.querySelector('.fc-shine'));
      gl.uniform1i(loc.uImg, want ? 2 : 0); gl.uniform1i(loc.uDepth, want ? 3 : 1);
      gl.uniform1f(loc.uLevel, want ? LEVEL.back : level);
    }

    if (init()) {
      gl.uniform1i(loc.uImg, 0); gl.uniform1i(loc.uDepth, 1);
      if (spin) loadRear();
      Promise.all([load(card.image), load(depthUrl(card))]).then(([img, depth]) => {
        if (my !== run || !gl) return;
        gl.activeTexture(gl.TEXTURE0); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
        gl.activeTexture(gl.TEXTURE1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, prepareDepth(depth));
        gl.uniform1f(loc.uLevel, level);
        live = true;
        frame(performance.now(), true);
        art.insertBefore(canvas, art.querySelector('.fc-shine'));
        root.querySelector(host).classList.add('is-live');
        const el = root.querySelector(host);
        if (card.rarity === 'mythic' && window.FoxTails) window.FoxTails.start(el, root.clientWidth, card.id);
        if (card.rarity === 'divine') { // вместо хвостов — затмение, вокруг летят девять стихий
          const aura = el.querySelector('.fc-aura');
          const halo = window.FoxCard.skin(card) === 'death' ? window.FoxReaper : window.FoxEclipse; // богиню смерти окружает расколотая луна
          if (halo) halo.startCard(aura, parseFloat(getComputedStyle(el).fontSize) || 20, root.parentElement || root);
          if (window.FoxOrbit) { window.FoxOrbit.start(el, aura, card.id); orbit = true; }
        }
      }).catch(() => {}); // нет карты глубины — остаётся обычный арт
    }

    function frame(now, once) {
      if (my !== run) return;
      const t = Math.max(0, now - t0 - delay) / 1000;
      const ease = Math.min(1, t / .8);
      let [x, y] = tiltAt(t).map(v => v * ease);
      if (spin) {
        const s = spin(now);
        const yaw = x * 15 * s.sway + s.yaw, pitch = -y * 8 * s.sway + s.pitch;
        const near = Math.round(yaw / 180), local = yaw - near * 180; // угол к той стороне, что смотрит на зрителя
        turned = near % 2 !== 0;
        tiltEl.classList.toggle('turned', turned);
        tiltEl.style.transform = `perspective(2200px) rotateX(${pitch.toFixed(2)}deg) rotateY(${(yaw % 360).toFixed(2)}deg)`;
        x = limit(x * s.sway + soft(local - x * 15 * s.sway, 22)); y = limit(y * s.sway - soft(s.pitch, 20));
      } else if (tiltEl) tiltEl.style.transform = `perspective(2200px) rotateY(${(x * 15).toFixed(2)}deg) rotateX(${(-y * 8).toFixed(2)}deg)`;
      if (live && gl) {
        side();
        gl.uniform2f(loc.uTilt, x, y);
        gl.uniform1f(loc.uTime, (now - t0) / 1000);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        if (turned) { /* хвосты и стихии за рубашкой не видны */ }
        else if (window.FoxTails) window.FoxTails.draw((now - t0) / 1000, Math.min(1, (now - t0) / 1700), [x, y]);
        if (orbit && !turned) window.FoxOrbit.draw((now - t0) / 1000, Math.min(1, (now - t0) / 1700));
      }
      if (!once) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  let orbit = false; // кольцо стихий у божественної; у міфічної его ведёт fox-tails.js
  function stopFx() {
    if (window.FoxTails) window.FoxTails.stop();
    if (orbit) { window.FoxOrbit.stop(); orbit = false; }
    if (window.FoxEclipse) window.FoxEclipse.stopCard();
    if (window.FoxReaper) window.FoxReaper.stopCard();
  }

  function stop() { run++; if (canvas) canvas.remove(); stopFx(); }

  return { animate, stop, depthUrl };
})();
