import { paintLanterns } from './lanterns.js';

function createCanvas(width, height) {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  return c;
}

// Static sky, growing wood and water are cached separately. Only the moving
// branch tips, breeze and reflections are repainted once growth finishes.

export function makeTree(ctx, w, h, dpr = 1, seed = 0, low = false, sprout = false, eclipse = false) {
  const { min, max, abs, cos, sin, floor, sqrt, hypot, atan2, PI } = Math, tau = PI * 2;
  const compact = w < 660 || w / h < .94, fine = !compact && !low;
  const stream = key => {
    let state = (seed ^ key) >>> 0;
    return () => {
      let v = state = state + 0x6D2B79F5 | 0;
      v = Math.imul(v ^ v >>> 15, v | 1);
      v ^= v + Math.imul(v ^ v >>> 7, v | 61);
      return ((v ^ v >>> 14) >>> 0) / 4294967296;
    };
  };
  let random = stream(31415926);
  const signed = () => random() * 2 - 1, mix = (a, b, t) => a + (b - a) * t;
  const ox = w / 2, rim = max(91, h * .114), cap = max(98, h * .123), hedge = h * .533;
  // Let the canvas crop the outer branches in portrait without resizing the sky or water.
  const viewportScale = min(w / 1600, h * .00136), sy = (hedge - cap) / 455;
  const sx = max(viewportScale, h * .84 / 1600);
  const aspectWarp = scale => min(1, max(0, sy / scale - 1));
  const warp = aspectWarp(sx), norm = max(.43, min(1.7, sqrt(viewportScale * sy)));
  const X = x => ox + sx * x * (1 + .24 * warp) / (1 + .24 * warp * abs(x) / 789);
  const Y = y => y < 568 ? cap + (y - 113) * sy : h * (.533 + (y - 568) * .001114);
  const moonR = min(.267 * h, .171 * w * (1 + aspectWarp(viewportScale) * 1.13)), my = max(h * .364, rim + moonR);
  const cacheRatio = min(dpr, low ? 1.25 : 2, sqrt((low ? 1450000 : 2800000) / (w * h)));
  const cache = createCanvas(max(1, Math.round(w * cacheRatio)), max(1, Math.round(h * cacheRatio)));
  const g = cache.getContext('2d', { alpha: false });
  g.scale(cache.width / w, cache.height / h);
  g.lineCap = 'round';
  g.lineJoin = 'round';
  const starField = [], twigs = [], buds = [], dust = [], flurries = [];

  function disk(c, x, y, r) { c.beginPath(); c.arc(x, y, r, 0, tau); c.fill(); }

  function light(c, x, y, r, a, rgb = '130,170,255') {
    if (a < .001)
      return;
    const grad = c.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, 'rgba(' + rgb + ',' + a + ')');
    grad.addColorStop(.48, 'rgba(' + rgb + ',' + a * .38 + ')');
    grad.addColorStop(1, 'rgba(' + rgb + ',0)');
    c.fillStyle = grad;
    c.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  const skyRand = stream(0x13146);

  function bloom(c, x, y, rx, ry, a, rgb, rotation = 0) {
    c.save();
    c.translate(x, y);
    c.rotate(rotation);
    c.scale(rx, ry);
    light(c, 0, 0, 1, a, rgb);
    c.restore();
  }

  function jewel(c, x, y, r, ink, ratio = .7) {
    c.fillStyle = ink;
    c.beginPath();
    c.moveTo(x, y - r);
    c.quadraticCurveTo(x + .08 * r, y - .11 * r, x + ratio * r, y);
    c.quadraticCurveTo(x + .08 * r, y + .11 * r, x, y + r);
    c.quadraticCurveTo(x - .08 * r, y + .11 * r, x - r * ratio, y);
    c.quadraticCurveTo(x - .08 * r, y - .11 * r, x, y - r);
    c.fill();
  }

  function sunset() {
    const bg = g.createLinearGradient(0, 0, 0, h * .83);
    const colors = ['#060e1a', '#0d1e2c', '#132b39', '#1a3b49', '#59717a'];
    [0, .32, .68, .89, 1].forEach((k, i) => bg.addColorStop(k, colors[i]));
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    const shoreY = h * .988, shoreX = w * .633, shoreR = h * .188, shoreTop = shoreY - shoreR, waterLine = h * .841;
    bloom(g, ox, my, moonR * 1.92, moonR * 1.85, .145, '234,122,71');
    bloom(g, ox, shoreTop, w * .64, h * .14, .32, '255,161,119');
    const moon = g.createLinearGradient(0, my - moonR, 0, my + moonR);
    moon.addColorStop(0, '#ffcf9b');
    moon.addColorStop(.63, '#ff8257');
    moon.addColorStop(1, '#ff553f');
    g.fillStyle = moon;
    disk(g, ox, my, moonR);
    const seedWave = (x, p) => sin(x * 9.12 + p) + .53 * sin(x * 22.5 + p * 1.3) + .235 * cos(x * 51.2 - p) + .12 * cos(x * 108 + p * 3) + .061 * sin(x * 238 - p) + .021 * cos(x * 652 + p);
    // Low foothills float in the last trace of daylight, well below the canopy.
    function ridge(a, color, scale, phase) {
      const grad = g.createLinearGradient(0, a * h - h * .07, 0, waterLine);
      grad.addColorStop(0, color);
      grad.addColorStop(1, '#253746');
      g.fillStyle = grad;
      g.beginPath();
      g.moveTo(0, waterLine);
      for (let x = 0; x <= w + 2; x += 1.8) {
        let v = x / w, k = abs(v * 2 - 1), s = k * k * (3 - 2 * k);
        g.lineTo(x, h * (a - (.11 + .89 * s) * scale * (1.12 + .33 * seedWave(v * 1.9, phase)) + .003 * skyRand()));
      }
      g.lineTo(w, waterLine);
      g.closePath();
      g.fill();
    }
    ridge(.816, '#2a3e4e', .101, 2.8);
    bloom(g, ox, h * .816, w * .63, h * .06, .29, '250,164,124');
    ridge(.832, '#142535', .08, 1.04);
    ridge(.856, '#0c1c2a', .071, 4.86);
    g.fillStyle = '#fbe7c6';
    for (let i = 0, n = min(145, w * h / 6400); i < n; i++) {
      const x = w * skyRand(), y = h * (.01 + skyRand() * .64), r = .16 + .83 * skyRand() ** 4;
      if ((x - ox) ** 2 + (y - my) ** 2 < moonR * moonR)
        continue;
      if (i % 10 === 2)
        starField.push([x, y, r, skyRand() * tau]);
      else {
        g.globalAlpha = .23 + .38 * skyRand();
        disk(g, x, y, r);
      }
    }
    g.globalAlpha = 1;
    // Glancing light on dark water. The convex island hides the lower bole.
    const lake = g.createLinearGradient(0, waterLine, 0, h);
    lake.addColorStop(0, '#172a36');
    lake.addColorStop(.33, '#0c1c29');
    lake.addColorStop(1, '#050e1a');
    g.fillStyle = lake;
    g.fillRect(0, waterLine, w, h - waterLine);
    bloom(g, ox, waterLine, w * .52, h * .09, .28, '226,136,119');
    bloom(g, ox, h * .94, moonR * .75, h * .28, .15, '238,109,75');
    const shimmer = [];
    for (let i = 0; i < (low ? 350 : 960); i++) {
      const v = skyRand(), y = waterLine + v * v * (h - waterLine);
      const x = ox + (skyRand() + skyRand() + skyRand() - 1.5) * (i % 3 ? w * .91 : moonR * (.8 - .17 * v));
      const l = (.5 + skyRand() ** 2 * 1.3) * (.5 + v * .65) * min(54, w * .055);
      const f = abs(x - ox) / moonR;
      const ink = f < .62 && i % 3 === 0 ? (f < .26 ? '#ffb478' : '#ed7856') : (i % 5 ? '#38617b' : '#88b4c6');
      g.globalAlpha = .036 + skyRand() ** 3 * .16;
      g.fillStyle = ink;
      g.fillRect(x - l / 2, y, l, max(.4, norm * .72 * skyRand()));
      if (f < .62 && (i % 3 === 0 || skyRand() < .15))
        shimmer.push([x, y, l, v, skyRand() * tau]);
    }
    g.globalAlpha = 1;
    function surface(c, t) {
      for (const [u, y, l, k, p] of shimmer) {
        let d = abs(u - ox) / moonR, tilt = .5 + .5 * sin(p + t * (1.1 + k * .55)), x = u + 5 * norm * sin(p + t * .74);
        const z = expNeg(d * d * 14);
        c.globalAlpha = (.05 + .81 * z) * (.24 + .76 * tilt ** 2) * (1 - .61 * k);
        c.fillStyle = d < .13 ? '#ffcf96' : '#ff855f';
        const span = l * (.19 + .48 * tilt);
        c.fillRect(x - span * .5, y, span, max(.58, norm * (.53 + .7 * tilt)));
      }
      c.globalAlpha = 1;
    }
    function expNeg(x) { return Math.exp(-x); }
    const isle = createCanvas(cache.width, Math.ceil(cache.height * .224)), q = isle.getContext('2d');
    q.scale(cache.width / w, cache.height / h);
    q.translate(0, -h * .776);
    const hill = x => shoreY - shoreR * sqrt(max(0, 1 - ((x - ox) / shoreX) ** 2));
    q.beginPath();
    q.moveTo(0, waterLine);
    for (let x = 0; x <= w + 2; x += 1.4) {
      const d = abs(x - ox) / ox;
      q.lineTo(x, min(waterLine, hill(x) + .007 * h * d * seedWave(x / w * 1.53, .14) + .00086 * h * skyRand()));
    }
    q.lineTo(w, waterLine);
    q.closePath();
    q.fillStyle = '#080f1a';
    q.fill();
    q.fillRect(0, waterLine - 1, w, 1.25);
    for (let i = 0; i < (low ? 290 : 810); i++) {
      const x = ox + (skyRand() - .5) * w * .695, y = hill(x) + h * .0012;
      if (y > waterLine - 2)
        continue;
      q.lineWidth = .63 * max(.8, norm);
      q.strokeStyle = i % 7 ? '#08121c' : '#141c21';
      const r = (1 + .87 * skyRand() + 8 * skyRand() ** 7) * max(.61, norm);
      q.beginPath();
      q.moveTo(x, y);
      q.quadraticCurveTo(x + .3 * r, y - .7 * r, x + r * (skyRand() - .76), y - r);
      q.stroke();
    }
    // Keep the entire cropped waterline opaque where the trunk continues below the bank.
    q.drawImage(cache, 0, waterLine * cache.height / h, cache.width, (h - waterLine) * cache.height / h, 0, waterLine, w, h - waterLine);
    const line = q.createLinearGradient(0, 0, w, 0);
    for (const [pos, col] of [[0, '#debba322'], [.33, '#ecb59066'], [.5, '#f8be94cd'], [.67, '#ecb59066'], [1, '#debba322']])
      line.addColorStop(pos, col);
    q.fillStyle = line;
    q.fillRect(0, waterLine, w, .71);
    return function shore(c, t) {
      c.drawImage(isle, 0, h * .776, w, h * .224);
      surface(c, t);
    };
  }

  function blueHour() {
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#030712');
    bg.addColorStop(.45, '#07132a');
    bg.addColorStop(.845, '#102948');
    bg.addColorStop(1, '#030816');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    // A single edge of the occluded moon catches the light.
    const sky = moonR * 1.85;
    light(g, ox, my, sky, .57, '17,58,115');
    const horizon = h * .841;
    bloom(g, ox, horizon, w * .58, h * .23, .28, '33,80,130');
    const glowX = ox + moonR * .66, glowY = my + moonR * .75;
    light(g, glowX, glowY, moonR * 1.37, .53, '30,97,182');
    const penumbra = g.createRadialGradient(ox, my, moonR * .92, ox, my, moonR * 1.5);
    for (const [p, color] of [[0, '#8ad9ff00'], [.13, '#83d6ff91'], [.15, '#5fbcff66'], [.2, '#429bff34'], [.36, '#1f7aff17'], [1, '#237bff00']])
      penumbra.addColorStop(p, color);
    g.fillStyle = penumbra;
    disk(g, ox, my, moonR * 1.5);
    light(g, glowX, glowY, moonR * .53, .67, '65,148,244');
    light(g, glowX, glowY, moonR * .16, .61, '136,210,255');
    const crescent = g.createLinearGradient(ox - moonR * .43, my - moonR * .6, glowX, glowY);
    crescent.addColorStop(0, '#294161');
    crescent.addColorStop(.78, '#499cf2');
    crescent.addColorStop(.97, '#aee9ff');
    crescent.addColorStop(1, '#e0f9ff');
    g.fillStyle = crescent;
    disk(g, ox, my, moonR + .5);
    g.save();
    g.clip();
    const lunar = g.createRadialGradient(ox - moonR * .22, my - moonR * .3, 0, ox, my, moonR * 1.03);
    lunar.addColorStop(0, '#030714');
    lunar.addColorStop(.75, '#071025');
    lunar.addColorStop(.95, '#09172d');
    lunar.addColorStop(1, '#142f51');
    g.fillStyle = lunar;
    disk(g, ox - moonR * .009, my - moonR * .012, moonR * 1.003);
    g.restore();
    g.fillStyle = '#c4dfff';
    for (let i = 0, n = min(low ? 35 : 118, w * h / 6700); i < n; i++) {
      const x = w * skyRand(), y = h * skyRand() * .78, r = .22 + .8 * skyRand() ** 3;
      if (hypot(x - ox, y - my) < moonR + 2)
        continue;
      if (i % 9 === 2)
        starField.push([x, y, r, skyRand() * tau]);
      else {
        g.globalAlpha = .16 + .48 * skyRand();
        disk(g, x, y, r);
      }
    }
    g.globalAlpha = 1;
    // The dark lake folds the tree back into itself below the horizon.
    // A small, cached set of horizontal strips reflects the live trunk.
    const reflection = [];
    for (let y = 0; y < h - horizon;) {
      const t = y / (h - horizon), step = 1 + floor(skyRand() * (2 + t * 6));
      reflection.push([y, step, (skyRand() - .5) * (4 + t * 112), .4 * (1 - t) ** 2 * (.31 + .69 * skyRand())]);
      y += step;
    }
    const sea = g.createLinearGradient(0, horizon, 0, h);
    sea.addColorStop(0, '#0a1a32');
    sea.addColorStop(.21, '#08162b');
    sea.addColorStop(.68, '#050d1e');
    sea.addColorStop(1, '#030915');
    const bank = g.createLinearGradient(0, horizon, w, horizon);
    for (const [p, color] of [[0, '#44668915'], [.34, '#6abaea55'], [.48, '#a1dfffbb'], [.5, '#edfbff'], [.52, '#a1dfffbb'], [.66, '#6abaea55'], [1, '#44668915']])
      bank.addColorStop(p, color);
    let lakeReady = false;
    return function shore(c, t) {
      if (lakeReady) {
        c.save();
        for (let i = 0; i < 18; i++) {
          const y = horizon + (.005 + .0074 * i) * h;
          c.globalAlpha = (.5 + .5 * sin(t * 1.5 + i * 3.42)) * .105;
          c.fillStyle = '#a3d6ff';
          c.fillRect(ox + sin(i * 17.1 + t * .4) * w * .046 - (.02 * w), y, w * (.016 + .024 * sin(i * .49 + t * .79) ** 2), .71);
        }
        c.restore();
        return;
      }
      c.save();
      c.fillStyle = sea;
      c.fillRect(0, horizon, w, h - horizon);
      const ratio = cache.height / h;
      for (const [y, step, delta, opacity] of reflection) {
        c.globalAlpha = opacity;
        const spread = abs(delta) + 1;
        c.drawImage(cache, 0, (horizon - y * 1.28 - step) * ratio, cache.width, step * ratio, delta - spread, horizon + y, w + 2 * spread, step + .35);
      }
      c.globalAlpha = 1;
      bloom(c, ox, horizon, w * .35, h * .017, .28, '74,160,226');
      bloom(c, ox, horizon, w * .10, h * .027, .39, '124,191,255');
      c.fillStyle = bank;
      c.fillRect(0, horizon - .65, w, 1.2);
      c.restore();
      if (done >= min(steps, Math.ceil(1.55 * rate))) {
        const y = floor(horizon * .998);
        g.drawImage(c.canvas, 0, y * c.canvas.height / h, c.canvas.width, (h - y) * c.canvas.height / h, 0, y, w, h - y);
        lakeReady = true;
      }
    };
  }
  const shore = eclipse ? blueHour() : sunset();
  // Opposite tones on the two sides of the disk give the tree a cut-paper silhouette.

  function vein(outside, inside = '#21151e') {
    if (eclipse)
      return outside;
    const v = g.createRadialGradient(ox, my, 0, ox, my, moonR + .55);
    v.addColorStop(0, inside);
    v.addColorStop(moonR / (moonR + .55), inside);
    v.addColorStop(1, outside);
    return v;
  }
  // A shared deformation field keeps the scaffold joined while varying its outline.
  random = stream(0x7248556);
  const flip = random() < .5 ? 1 : -1, phase = random() * tau, phaseB = random() * tau;
  const skew = signed() * .036, bend = signed() * 14, arch = signed() * 27, roll = signed() * 15;
  const strut = (x, y, r) => {
    const f = min(1, abs(x) / 610), k = min(1, max(0, (560 - y) / 185));
    return [flip * (x * (1 + skew) + k * (bend + 23 * sin(x * .009 + y * .011 + phase) + 11 * cos(y * .021 + phaseB)) + roll * sin(y * .022 + phaseB)),
      y + (arch * sin(x * .008 + phaseB) + 23 * cos(x * .012 + y * .01 + phase) + 12 * sin(y * .018 + phase)) * f, r];
  };

  function softened(t, s) { return s * t / (s + abs(t)); }

  function fitX(x) { x *= .952; return X(abs(x) < 714 ? x : Math.sign(x) * (714 + softened(abs(x) - 714, 98))); }

  function fitY(y) {
    return Y(y < 143 ? 143 + softened(y - 143, 56) : y > 509 ? 509 + softened(y - 509, 87) : y);
  }

  function samples(row, step, divisions = 0) {
    const a = [];
    for (let i = 0; i < row.length - 1; i++) {
      const p = row[max(i - 1, 0)], q = row[i], r = row[i + 1], s = row[min(row.length - 1, i + 2)];
      const n = divisions || max(3, Math.ceil(hypot(r[0] - q[0], r[1] - q[1]) / step));
      for (let j = 0; j < n; j++) {
        const t = j / n, b = t * t, d = b * t, u = b - .5 * d - .5 * t, v = 1 - 2.5 * b + 1.5 * d, jj = .5 * t + 2 * b - 1.5 * d, f = .5 * (d - b);
        a.push([u * p[0] + v * q[0] + jj * r[0] + f * s[0], u * p[1] + v * q[1] + jj * r[1] + f * s[1], u * p[2] + v * q[2] + jj * r[2] + f * s[2], i + t]);
      }
    }
    a.push([...row.at(-1), row.length - 1]);
    return a;
  }
  const trunk = [[0, 850, 86], [-15, 759, 43], [-14, 696, 41], [12, 633, 52], [-19, 583, 49], [-49, 535, 50], [-16, 483, 31], [-4, 431, 24], [-27, 383, 17], [3, 334, 12], [23, 281, 9], [31, 234, 6], [12, 185, 3.2], [29, 145, .45]].map(x => strut(...x));
  trunk[0][0] = 0;
  trunk[0][1] = 850;
  const limbs = [];

  function limb(parent, index, ...tail) {
    const anchor = parent[index], row = [[anchor[0], anchor[1], min(anchor[2] * .8, tail[0][2] * 1.09)]], dx = signed() * 34, dy = signed() * 33;
    for (let i = 0; i < tail.length; i++) {
      const p = strut(...tail[i]), t = (i + 1) / tail.length;
      p[0] += (dx + signed() * 11) * t;
      p[1] += (dy + signed() * 9) * t;
      row.push(p);
    }
    row.parent = parent;
    row.join = index;
    limbs.push(row);
    return row;
  }
  const left = limb(trunk, 5, [-95, 487, 32], [-156, 461, 17], [-238, 476, 12], [-300, 466, 9], [-363, 430, 8], [-422, 432, 6], [-511, 412, 4], [-597, 452, 2], [-679, 448, .45]);
  const upper = limb(trunk, 6, [-96, 406, 23], [-157, 355, 18], [-212, 344, 11], [-258, 287, 8], [-277, 235, 6], [-239, 201, 3.6], [-234, 162, .6]);
  const right = limb(trunk, 5, [20, 484, 30], [88, 462, 21], [167, 432, 16], [231, 447, 12], [319, 410, 9], [390, 379, 7], [479, 399, 5], [557, 387, 3], [646, 377, 1.4], [718, 411, .4]);
  const high = limb(trunk, 6, [14, 428, 23], [53, 364, 17], [108, 321, 10], [177, 294, 7], [204, 231, 4.7], [215, 193, 3], [248, 153, .4]);
  const ltop = limb(upper, 2, [-242, 346, 13], [-300, 324, 9], [-330, 279, 6], [-401, 250, 4], [-468, 214, .55]);
  const lwide = limb(ltop, 2, [-384, 322, 6], [-456, 299, 4], [-532, 294, 3], [-583, 263, 1.6], [-663, 270, .45]);
  limb(lwide, 3, [-598, 312, 2], [-628, 337, 1.1], [-696, 330, .3]);
  limb(upper, 5, [-321, 182, 3], [-360, 156, .5]);
  limb(upper, 3, [-192, 275, 7], [-165, 222, 4], [-111, 186, .6]);
  limb(left, 2, [-248, 425, 8], [-292, 401, 5], [-392, 379, .4]);
  limb(left, 3, [-307, 504, 6], [-395, 506, 3.1], [-520, 547, .4]);
  limb(left, 7, [-544, 465, 3], [-611, 493, 1.7], [-657, 497, .3]);
  const rtop = limb(right, 4, [245, 386, 10], [337, 337, 7.2], [394, 284, 5], [435, 226, 3.4], [501, 202, .55]);
  const rwide = limb(rtop, 2, [408, 316, 5.5], [494, 302, 4], [558, 264, 2.1], [661, 249, .55]);
  limb(rwide, 2, [592, 318, 3], [654, 308, 1.8], [704, 342, .5]);
  limb(rtop, 3, [339, 233, 3.6], [271, 214, 2.4], [258, 174, .35]);
  limb(high, 4, [247, 267, 5], [284, 204, 2], [321, 167, .35]);
  limb(trunk, 8, [66, 331, 10], [103, 253, 5.4], [150, 207, 3], [167, 151, .4]);
  limb(trunk, 9, [-69, 274, 7], [-83, 216, 4.8], [-73, 184, 1.8], [-86, 164, .35]);
  limb(right, 2, [173, 472, 8], [254, 513, 5], [328, 499, 3], [405, 539, .55]);
  limb(right, 6, [461, 433, 6], [532, 457, 3.4], [623, 482, .45]);
  limb(right, 3, [200, 372, 9], [267, 336, 4.2], [302, 304, .4]);
  limb(left, 6, [-444, 391, 4.5], [-535, 358, 3.6], [-604, 373, 1.8], [-694, 348, .4]);
  limb(left, 8, [-659, 425, 2.3], [-720, 411, .35]);
  limb(right, 7, [513, 362, 3.8], [580, 327, 2.3], [643, 328, .4]);
  limb(right, 8, [606, 429, 2.7], [685, 453, .45]);
  limb(upper, 4, [-324, 270, 4.4], [-361, 221, 2.4], [-396, 201, .45]);
  limb(high, 2, [89, 370, 5.5], [168, 347, 3.2], [216, 362, .4]);
  limb(upper, 1, [-112, 338, 6], [-116, 287, 4], [-167, 243, 2], [-217, 234, .4]);
  limb(trunk, 6, [-113, 417, 7], [-174, 404, 3.4], [-230, 364, .4]);
  limb(left, 4, [-403, 461, 4.1], [-474, 508, 2.5], [-531, 525, .4]);
  limb(right, 4, [317, 456, 5.2], [381, 476, 3], [457, 477, .4]);
  limb(ltop, 3, [-366, 230, 3], [-385, 209, 1.8], [-428, 188, .5]);
  limb(trunk, 10, [72, 253, 4], [85, 201, 2], [53, 149, .5]);
  limb(trunk, 7, [-65, 366, 7], [-74, 309, 5], [-131, 289, 2.4], [-159, 251, .35]);
  limb(left, 5, [-412, 382, 4.3], [-492, 369, 2.8], [-530, 326, .34]);
  limb(right, 6, [428, 335, 5.2], [509, 302, 3.4], [568, 303, .5]);
  limb(trunk, 9, [46, 287, 6], [39, 234, 4], [14, 204, .4]);
  // A field of timed paths. A child starts only after its parent reaches the
  // junction. Append new ink to the same raster; no per-frame path rebuild.
  random = stream(0x176bb6);
  const widthScale = max(.54, norm), thin = compact || low, quality = low ? .57 : compact ? .74 : 1;
  const rate = low ? 20 : 30, steps = sprout ? Math.ceil(3.52 * rate) : 1;
  const frameFor = sec => sprout ? min(steps - 1, max(0, floor(sec * rate))) : 0;
  let stages = Array.from({ length: steps }, () => [[], [], [], [], [], [], [], [], []]), done = 0;
  const glowTips = [];

  function prepare(row, when, speed) {
    row.clock = [when];
    for (let i = 1; i < row.length; i++) {
      const a = row[i - 1], b = row[i];
      row.clock.push(row.clock[i - 1] + hypot(b[0] - a[0], b[1] - a[1]) * speed);
    }
  }

  function at(row, index) {
    const k = floor(index);
    return mix(row.clock[k], row.clock[k + 1] ?? row.clock[k], index - k);
  }
  const tones = (eclipse ? ['#fbfbff', '#e5eeff', '#d4e6ff', '#deeeff', '#e3f8ff', '#e9efff', '#aecdf8'] : ['#f8e6cd', '#f6ecd9', '#d4dee0', '#f4e6d1', '#fef1cc', '#e1e9e7', '#a4bdc9']).map((v, i) => vein(v, ['#141a24', '#211b24', '#161825', '#2b1821', '#211720', '#0f1821', '#3e2224'][i]));
  const smallTone = ['#d6d9d9ba', '#ece4ced1', '#e6e1dedc', '#faead7df', '#faeddce8', '#f8f3e2f6'].map((v, i) => vein(v, ['#2e1a24a4', '#211423b5', '#171424da', '#191622eb', '#171828ef', '#101626f6'][i]));
  const glimmer = vein('#f8e6ccce', '#381d28b6');

  function fibre(row, isTrunk = false) {
    // Below these junctions, the three helical leaders own the wood.
    const join = isTrunk ? 6 : (row === left || row === right ? 1 : 0);
    const a = samples(row, thin ? 8 : 4.5).filter(p => p[3] >= join), last = a.length - 1;
    const rib = a.map(([x, y, r, idx], j) => {
      let p = a[max(0, j - 1)], q = a[min(j + 1, last)], dx = q[0] - p[0], dy = q[1] - p[1], l = hypot(dx, dy) || 1;
      const k = isTrunk ? min(1, max(0, (y - 413) / 150)) : 0;
      return [fitX(x), isTrunk ? Y(y) : fitY(y), r * mix(-dy / l, 1, k) * sx * (.952 + warp * .21), r * dx / l * sy * (1 - k), at(row, idx)];
    });
    const count = max(3, Math.round((isTrunk ? 49 : row[1][2] * 1.86 + 1) * quality));
    for (let k = 0; k < count; k++) {
      const f = (2 * k + 1) / count - 1, p = signed() * 1.32, r = random() * tau, s = random();
      const twist = (isTrunk ? 14 : 6) + random() * 4;
      const tone = tones[floor(random() * tones.length)], lw = (.41 + .71 * s) * (isTrunk ? 1.54 : 1.15) * widthScale * (thin ? 1.24 : 1) * (k % 13 === 6 ? 2 : 1);
      const alpha = min(1, (isTrunk ? .52 : .44) + .51 * s);
      const delay = (.01 + abs(f) ** 1.65 * .31 + random() * .07) * (isTrunk ? 1 : .55);
      const start = join ? Math.ceil((.5 + .5 * sin(k * 41.7)) * min(9, a.length * .15)) : 0;
      let seg = null, px, py, current = -1;
      for (let j = 0; j <= last; j++) {
        const t = j / last, pt = rib[j];
        let q = f * (.90 + .114 * sin(8 * t + p)) + .21 * sin(twist * t + p) + .13 * sin(20 * t + r) + .042 * sin(42 * t + p);
        if (k % 12 === 1)
          q += .22 * sin(8 * t + r);
        if (isTrunk) {
          q += .147 * sin(25 * t + f * 5 + phase);
          q = mix(f, q, min(1, t * 6));
        }
        const swell = isTrunk ? 0 : sin(t * PI) * (1.85 + .13 * row[1][2]) * norm;
        const ebb = isTrunk ? 1 + min(1, t * 5) * .105 * sin(33 * t + f * 8 + r * .26) : 1;
        if (j < 9)
          q *= join ? .38 + .62 * j / 9 : .14 + .86 * j / 9;
        const xx = pt[0] + pt[2] * q * ebb + swell * sin(t * 17 + twist) * .65, yy = pt[1] + pt[3] * q + swell * cos(t * 20 + twist) * 1.03;
        if (j > start) {
          const frame = frameFor(pt[4] + delay);
          if (frame !== current) {
            seg = [tone, lw, alpha, px, py];
            stages[frame][7].push(seg);
            current = frame;
          }
          seg.push(xx, yy);
          if (k === floor(count * .5) && j % 3 === 0 && sprout)
            stages[frame][8].push([xx, yy, isTrunk ? 1.4 : .58]);
        }
        px = xx;
        py = yy;
      }
    }
  }
  prepare(trunk, -.052, .00264);
  fibre(trunk, true);
  for (const row of limbs) {
    prepare(row, row.parent.clock[row.join] + .05, .00193);
    fibre(row);
  }
  // Project three unequal, intertwined leaders. Successive cross sections
  // share a height and clock, so the nearer wood masks the receding fibres.

  function growHelix() {
    const rand = stream(0x6ea1d7), drift = (rand() - .5) * .31, lean = (rand() - .5) * 13;
    const tint = (cold, warm, ink) => vein(eclipse ? cold : warm, ink);
    const shade = tint('#385986', '#425264', '#47242a');
    const core = tint('#6388b7', '#adada2', '#261725');
    const lights = [tint('#f5fbff', '#fff4dc', '#160f1b'), tint('#b7d8ff', '#e2ddd3', '#191526'),
      tint('#fffffd', '#fff7e6', '#130f17'), tint('#c5dfff', '#d7dcda', '#2d1c22')];
    const edge = tint('#f4fdff', '#fffdf4', '#be6141');
    // y, spine, radius, azimuth in radians, cross-section scale
    const ring = [[859, 0, 55, 3.72, 1.89], [809, -13, 39, 3.09, 1.32], [762, -12, 31, 2.38, 1],
      [716, 0, 28, 1.21, .93], [675, 12, 32, .32, 1.03], [636, 1, 32, -.55, 1.01],
      [599, -20, 29, -1.39, .97], [565, -31, 30, -2.12, 1.05], [533, -31, 35, -2.87, 1.06]];
    const fork = trunk.clock[5];
    const leaders = [
      { size: 29, offset: 0, row: left, join: 1 },
      { size: 28, offset: 4.19, row: right, join: 1 },
      { size: 19, offset: 2.03, row: trunk, join: 6 }
    ];
    const divisions = thin ? 13 : 23, bands = [];
    for (const [n, { size, offset, row, join }] of leaders.entries()) {
      const knots = ring.map(([y, axis, r, angle, f], j) => {
        const theta = angle + offset + drift + .11 * sin(.76 * j + n);
        const centre = axis + lean * sin(.78 * j) + roll * .54 * sin(.022 * y + phaseB);
        const spread = 1 + warp * .36 * min(1, (9 - j) / 2);
        return [flip * (centre + r * cos(theta)) * spread, y, size * f * spread * (1 + .09 * sin(j * 1.6 + offset)), sin(theta)];
      });
      // Carry the curves into the actual left, right and upward scaffolds.
      for (let j = 0; j <= 2; j++) {
        const point = row[join + j];
        knots.push([point[0], point[1], point[2] * [.87, .68, .04][j], .4]);
      }
      const line = samples(knots.map(k => k.slice(0, 3)), 0, divisions);
      const ribs = line.map(([x, y, r, u], j) => {
        const p = line[max(0, j - 1)], q = line[min(line.length - 1, j + 1)];
        const dx = q[0] - p[0], dy = q[1] - p[1], len = hypot(dx, dy) || 1;
        const a = min(1, max(0, (u - 7) * .35)), idx = floor(u);
        const z = mix(knots[idx][3], knots[idx + 1]?.[3] ?? knots[idx][3], u - idx);
        const age = u <= 8 ? mix(-.055, fork, (ring[0][0] - y) / (ring[0][0] - ring[8][0])) : at(row, join + u - 9);
        return [fitX(x), Y(y), r * sx * (.952 + warp * .21) * mix(1, -dy / len, a), r * sy * dx / len * a, z, u, age];
      });
      const count = Math.round(size * quality * 2.23);
      for (let k = 0; k < count; k++) {
        const f = (k + .5) / count * 2 - 1, fly = k % 12 === 1 || k % 12 === 9;
        const phi = rand() * tau, s = rand(), amplitude = fly ? .44 : .093;
        const toneIndex = k % 4, rim = k % 14 === 3;
        const width = (.36 + .84 * s) * widthScale * (thin ? 1.2 : 1) * (fly ? .71 : 1);
        const curve = ribs.map(([x, y, dx, dy, , t]) => {
          const surge = .138 * sin(1.58 * t + offset + f * 2) + .068 * cos(2.36 * t + f * 5 + offset);
          const a = f * (1 + .09 * sin(1.4 * t + offset)) + surge + amplitude * sin(t * (1.16 + .36 * s) + phi) + .042 * cos(3.4 * t + phi);
          return [x + dx * a, y + dy * a];
        });
        // Project the surface depth onto the growth clock. A back-facing
        // strand arrives first at crossings. An independent delay feathers
        // both the advancing tips and the seams between consecutive frames.
        const lag = .012 + .048 * rand() + .094 * abs(f) ** 1.9;
        let seg, bucket, veil;
        for (let j = 1; j < ribs.length; j++) {
          const [, , , , z, u, age] = ribs[j];
          const front = (z + 1) * .5;
          const band = max(0, floor((age + lag + .144 * front) * rate));
          if (band !== bucket) {
            bucket = band;
            const crest = .5 + .5 * cos(5.1 * f + u * 1.17 + n);
            const bright = max(.10, min(1, .33 + .39 * z + .49 * crest + .30 * (s - .5)));
            const weight = min(1, (11 - u) * .72);
            const group = (bands[band] ??= []);
            const dark = !fly && k % 6 === 4;
            const tone = dark ? shade : rim ? edge : lights[toneIndex];
            const lw = width * (dark ? 1.45 : .91 + .92 * crest);
            const alpha = weight * (dark ? .55 - .31 * z : bright * (rim ? .8 : fly ? .72 : 1));
            seg = [tone, lw, alpha, ...curve[j - 1]];
            if (!fly && k % 2 === 1) {
              veil = [core, width * 3.45, weight * (.38 + .20 * z), ...curve[j - 1]];
              group.unshift(veil);
            }
            group.push(seg);
            if (sprout && u < 9 && k === floor(count / 2))
              stages[band][8].push([...curve[j], n ? .92 : 1.23]);
          }
          seg.push(...curve[j]);
          if (veil)
            veil.push(...curve[j]);
        }
      }
    }
    bands.forEach((group, i) => stages[min(steps - 1, i)][7].push(...group));
  }
  growHelix();
  // The outer crown is a collection of small forks sprung from the scaffold.
  random = stream(0x94d32e5);

  function branch(x, y, dir, len, depth, out, start) {
    const turn = .82 * signed(), ang = dir + turn;
    const xGain = 1 + warp * .66 * (1 - min(1, abs(x) / 800) ** 3), yGain = 1 - warp * .30;
    const mx = x + cos(dir) * len * .49 * xGain, my = y + sin(dir) * len * .49 * yGain;
    const xx = mx + cos(ang) * len * .51 * xGain, yy = my + sin(ang) * len * .51 * yGain;
    const p = [fitX(x), fitY(y), fitX(mx), fitY(my), fitX(xx), fitY(yy)];
    const end = start + .033 + len * .00365, frame = frameFor(end);
    if (depth === 0 && random() < .061) {
      p.push(random() * tau, frame);
      twigs.push(p);
    }
    else
      stages[frame][depth].push(p);
    if (depth === 0) {
      if (random() < .91)
        stages[frameFor(end + .1 + random() * .28)][6].push([p[4], p[5], .52 + random() * .86]);
      if (random() < .072)
        buds.push([p[4], p[5], random() * tau, frameFor(end + .12)]);
      return;
    }
    const vy = yy < 162 ? .13 : yy > 483 ? -.52 : -.36;
    const a = atan2(.87 * sin(ang) + vy * .48, cos(ang) * .86 + out * .086);
    let side = random() < .5 ? 1 : -1;
    branch(xx, yy, a + side * (.13 + random() * .34), len * (.52 + random() * .22), depth - 1, out, end);
    branch((x + mx * 2 + xx) / 4, (y + my * 2 + yy) / 4, a - side * (.62 + random() * .58), len * (.49 + random() * .22), depth - 1, out, end);
    if (depth >= 2 && random() < .64)
      branch(xx, yy, a + side * (.75 + random() * .32), len * .51, depth - 2, out, end);
  }

  function crown(row) {
    const a = samples(row, 5), spacing = low ? 7 : compact ? 6 : 4;
    let sense = random() < .5 ? -1 : 1;
    for (let j = spacing; j < a.length; j += spacing + floor(random() * 3)) {
      const [x, y, r] = a[j], prev = a[max(0, j - 4)], out = x < 0 ? -1 : 1;
      if (abs(x) < 93 && y > 358)
        continue;
      if (random() > .16)
        sense = -sense;
      const tangent = atan2(y - prev[1], x - prev[0]), side = sense;
      const len = (27 + min(12, r * 1.43)) * (.75 + random() * .52) * (abs(x) > 653 ? .79 : 1) * (y < 195 ? .76 : 1);
      branch(x, y, tangent + side * (.53 + random() * .77), len, fine && random() > .78 ? 5 : 4, out, at(row, a[j][3]) + .09 + random() * .14);
    }
    const [x, y] = a.at(-1), out = x < 0 ? -1 : 1;
    for (let i = -2; i <= 2; i++)
      branch(x, y, (out < 0 ? PI : 0) + i * .64, 19 + random() * 17, fine && i === 0 ? 5 : 4, out, row.clock.at(-1) + .1);
  }
  for (let row of limbs)
    crown(row);
  const top = trunk.slice(8);
  top.clock = trunk.clock.slice(8);
  crown(top);

  function paintLayer(layer) {
    for (const seg of layer[7]) {
      g.globalAlpha = seg[2];
      g.lineWidth = seg[1];
      g.strokeStyle = seg[0];
      g.beginPath();
      g.moveTo(seg[3], seg[4]);
      for (let k = 5; k < seg.length; k += 2)
        g.lineTo(seg[k], seg[k + 1]);
      g.stroke();
    }
    g.globalAlpha = 1;
    for (const p of layer[8])
      glowTips.push([p[0], p[1], p[2], done / rate]);
    for (let i = 5; i >= 0; i--) {
      const group = layer[i];
      g.lineWidth = [.46, .55, .73, .98, 1.25, 1.45][i] * max(.68, norm);
      g.strokeStyle = smallTone[i];
      for (let j = 0; j < group.length; j++) {
        if (j % 160 === 0)
          g.beginPath();
        const p = group[j];
        g.moveTo(p[0], p[1]);
        g.quadraticCurveTo(p[2], p[3], p[4], p[5]);
        if (j % 160 === 159 || j + 1 === group.length)
          g.stroke();
      }
    }
    g.fillStyle = glimmer;
    for (const [x, y, r] of layer[6]) {
      let d = r * max(.67, norm);
      g.fillRect(x - .5 * d, y - .5 * d, d, d);
    }
  }

  function growTo(n) {
    while (done < n) {
      paintLayer(stages[done]);
      stages[done++] = null;
    }
    if (done === steps)
      stages = null;
  }
  if (!sprout)
    growTo(steps);
  random = stream(0xd982fe);
  for (let i = 0, n = low ? 10 : compact ? 15 : 27; i < n; i++)
    dust.push([random(), random(), random(), random() * tau]);
  const gust = { x: 0, y: 0, t: -10 }, influence = compact ? 78 : 127;

  function breeze(x, y, t, tap = false) {
    if (y > hedge + 6 || y < cap - 10)
      return;
    gust.x = x;
    gust.y = y;
    gust.t = t;
    if (!tap)
      return;
    let n = 0;
    const maxSeeds = low ? 10 : 17;
    for (let i = 0; i < buds.length && n < maxSeeds; i++) {
      const p = buds[i];
      if (p[3] >= done)
        continue;
      if ((p[0] - x) ** 2 + (p[1] - y) ** 2 < influence * influence * .53) {
        flurries.push([p[0], p[1], t, signed(), random(), p[2]]);
        n++;
      }
    }
    if (flurries.length > 54)
      flurries.splice(0, flurries.length - 54);
  }
  // A brief glint marks fresh growth. After the last limb only the small
  // wind-responsive tips, specks of pollen and highlights remain dynamic.

  function atmosphere(c, t, still) {
    if (!still) {
      for (let i = glowTips.length - 1; i >= 0; i--) {
        const [x, y, r, born] = glowTips[i], age = t - born;
        if (age > .30) {
          glowTips.splice(i, 1);
          continue;
        }
        let k = (1 - age / .30) ** 2;
        c.globalAlpha = k;
        light(c, x, y, 11 * norm * r, .6, '255,180,96');
        jewel(c, x, y, 3.2 * norm * r, '#fff5d5');
      }
    }
    else
      glowTips.length = 0;
    c.globalAlpha = 1;
    for (let i = 0; i < (low ? 6 : 14); i++) {
      const age = (t * .057 + i * .371 + .31) % 1, px = ox + (i % 2 ? 1 : -1) * w * (.077 + ((i * .383) % 1) * .356) + sin(age * 5 + i) * 27 * norm;
      const py = h * (.30 + age * .49 + .061 * sin(i * .72));
      if (!still && sprout && t < 2.2 && done < steps)
        continue;
      c.globalAlpha = sin(PI * age) ** 1.3 * (.7 + .24 * sin(t + i * 2));
      c.save();
      c.translate(px, py);
      c.rotate(1.2 * sin(age * 7 + i) - 1);
      c.beginPath();
      let n = norm * (2.35 + 1.2 * sin(i * 2)), b = n * (.19 + .22 * abs(sin(t * 1.58 + i)));
      c.moveTo(-n, 0);
      c.quadraticCurveTo(0, -2 * b, n, 0);
      c.quadraticCurveTo(0, b, -n, 0);
      c.fillStyle = eclipse ? '#d4ecff' : i % 3 ? '#ffb675' : '#ffeecc';
      c.fill();
      c.restore();
    }
    c.globalAlpha = 1;
  }

  function draw(t, still, lights) {
    if (still)
      t = 4;
    if (stages)
      growTo(still ? steps : min(steps, floor(t * rate)));
    const c = ctx;
    c.save();
    c.setTransform(c.canvas.width / w, 0, 0, c.canvas.height / h, 0, 0);
    c.drawImage(cache, 0, 0, w, h);
    const breath = .5 - .5 * cos(t * .81);
    if (eclipse)
      light(c, ox + moonR * .66, my + moonR * .75, moonR * .36, .015 + .11 * breath, '126,211,255');
    else
      light(c, ox, my, moonR * 1.35, .012 + .039 * breath, '255,162,80');
    c.strokeStyle = glimmer;
    c.lineWidth = .59 * widthScale + .14;
    c.beginPath();
    const age = t - gust.t;
    for (let i = 0; i < twigs.length; i++) {
      const p = twigs[i], x = p[4], y = p[5];
      if (p[7] >= done)
        continue;
      let wind = sin(t * .98 + x * .009 + p[6] * .14) * .18 + .071 * sin(t * 1.9 + p[6]);
      if (!still && age >= 0 && age < 1.34) {
        const r = ((x - gust.x) ** 2 + (y - gust.y) ** 2) / (influence * influence);
        if (r < 1)
          wind += (1 - r) ** 2 * (1 - age / 1.34) * cos(age * 5.5) * .98;
      }
      const dx = (p[1] - y) * wind, dy = (x - p[0]) * wind;
      c.moveTo(p[0], p[1]);
      c.quadraticCurveTo(p[2] + dx * .19, p[3] + dy * .19, x + dx, y + dy);
    }
    c.stroke();
    c.globalCompositeOperation = 'lighter';
    c.fillStyle = '#d4e8ff';
    for (const [x, y, r, phase] of starField) {
      c.globalAlpha = .5 + .34 * sin(phase + t * 1.1);
      disk(c, x, y, r);
    }
    for (let i = 0; i < buds.length; i += low ? 6 : 3) {
      if (buds[i][3] >= done)
        continue;
      const [x, y, phase] = buds[i], v = sin(t * .94 + phase + x * .012);
      if (v > .77) {
        c.globalAlpha = .75 * ((v - .77) / .23) ** 2;
        disk(c, x, y, (.78 + .71 * v) * max(.66, norm));
      }
    }
    for (const [u, v, r, p] of dust) {
      let age = (v + t * (.015 + .018 * r)) % 1;
      const x = ox + (u - .5) * min(w * .98, viewportScale * 1380) + sin(t * .61 + p + age * 3) * 15 * norm;
      const y = h * (.635 - age * .53);
      c.globalAlpha = sin(age * PI) ** 2 * (.52 + .37 * cos(p + t * 1.56));
      disk(c, x, y, (.35 + r * 1.2) * max(.64, norm));
    }
    c.globalAlpha = 1;
    if (!still)
      for (let i = flurries.length - 1; i >= 0; i--) {
        let [x, y, at, s, r, p] = flurries[i], dt = t - at;
        if (dt > 3.15) {
          flurries.splice(i, 1);
          continue;
        }
        if (dt < 0)
          continue;
        const k = dt / 3.15, alpha = sin(PI * k) ** .65;
        x += norm * (dt * s * 28 + sin(dt * 3.3 + p) * k * 19);
        y += norm * (dt * dt * (10 + r * 6) - dt * 31);
        c.globalAlpha = alpha;
        c.fillStyle = eclipse ? '#f3f7ff' : '#ffd396';
        c.beginPath();
        c.ellipse(x, y, norm * (3.1 + r * 1.6), norm * (.55 + abs(cos(dt * 5 + p))), dt * 2.8 + p, 0, tau);
        c.fill();
        light(c, x, y, 9 * norm, .45, '190,214,255');
      }
    atmosphere(c, t, still);
    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = 1;
    shore(c, t);
    paintLanterns(c, w, h, t, eclipse, low, still, lights);
    c.restore();
  }
  return { draw, breeze, disk: { x: ox, y: my, r: moonR }, onDisk: (x, y) => (x - ox) ** 2 + (y - my) ** 2 <= moonR ** 2, get growing() { return done < steps; } };
}
