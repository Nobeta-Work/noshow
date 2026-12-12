// Slots are stable across polls and across sky changes. The aggregate from
// the server carries no per-visitor coordinates or persistent identity.

export function syncLights(lights, count, now, compact, still) {
  const total = Math.min(compact ? 7 : 18, Math.max(1, count));
  for (let i = 0; i < total; i++) {
    const previous = lights[i];
    if (!previous || previous.departed !== null) {
      lights[i] = { arrived: now, departed: null };
    }
  }
  for (let i = lights.length - 1; i >= total; i--) {
    const light = lights[i];
    light.departed ??= now;
    if (still || now - light.departed >= 5.2)
      lights.splice(i, 1);
  }
}

const desktopSlots = [[.415, .89], [.624, .68], [.295, .38], [.554, .18], [.754, .29], [.35, .69]];
const phoneSlots = [[.091, .85], [.908, .77], [.65, .21], [.28, .33], [.48, .12], [.775, .23], [.175, .26]];

export function paintLanterns(c, w, h, t, eclipse, low, still, lights) {
  const { PI, min, max, sin, cos } = Math, phone = w <= 620;
  const ease = v => { v = max(0, min(1, v)); return v * v * (3 - 2 * v); };
  const scale = min(1.48, max(.56, min(w / 660, h / 800)));
  const now = t, lamps = [];

  function place({ arrived, departed }, key) {
    const [u, near] = (phone ? phoneSlots : desktopSlots)[key] || [.05 + ((key * .618034) % 1) * .9, .14 + ((key * .364) % 1) * .44];
    const age = t - arrived;
    const self = key === 0;
    const on = self || still ? 1 : ease(age / 1.75);
    const drift = departed === null ? 0 : ease((now - departed) / 5.2);
    const alpha = on * (1 - ease((drift - .11) / .89));
    if (alpha < .006)
      return;
    const phase = key * 4.27;
    // Keep the controls clear at the sides of a desktop and the middle of a phone.
    const distant = phone ? Math.abs(u - .5) * w < 126 :
      u * w < 251 + .04 * w || (1 - u) * w < 188 + .04 * w;
    let x = u * w + min(w * .015, 22) * sin(now * .185 + phase) + sin(now * .37 + phase) * 2.6;
    x += drift * min(w * .055, 51) * (u < .5 ? -1 : 1);
    x = max(21, min(w - 21, x));
    const depth = (distant ? .29 : 1) * near * (1 - .76 * drift);
    const band = distant ? (phone ? .854 : .856) + .028 * depth :
      phone ? .872 + .034 * depth : .877 + .064 * depth;
    const y = h * band + scale * (1.26 * sin(now * 1.49 + phase) + .68 * sin(now * 2.06 + phase));
    const size = scale * (.40 + .69 * depth) * (.58 + .42 * on);
    lamps.push({ x, y, size, a: alpha * (.72 + .28 * depth), phase, arrival: self || still ? 1 : ease(age / 2.75) });
  }
  lights.forEach(place);
  c.save();
  c.globalCompositeOperation = 'source-over';
  c.lineCap = 'round';

  function glow(y, rx, ry, opacity, color) {
    c.save();
    c.translate(0, y);
    c.scale(rx, ry);
    const r = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    r.addColorStop(0, color);
    r.addColorStop(1, '#ff752800');
    c.fillStyle = r;
    c.globalAlpha *= opacity;
    c.fillRect(-1, -1, 2, 2);
    c.restore();
  }

  function petal(ink, ...p) {
    c.fillStyle = ink;
    c.beginPath();
    c.moveTo(p[0], p[1]);
    for (let i = 2; i < p.length; i += 2)
      c.lineTo(p[i], p[i + 1]);
    c.closePath();
    c.fill();
  }
  for (const { x, y, size, a, phase, arrival } of lamps.sort((p, q) => p.y - q.y)) {
    const z = now + phase, fire = .90 + .055 * sin(z * 2.62) + .045 * cos(z * 5.1);
    c.save();
    c.translate(x, y);
    c.scale(size, size);
    c.globalAlpha = a;
    glow(-10, 58, 43, .34 * fire, eclipse ? '#ff902e' : '#ff7f40');
    glow(1, 70, 6, .36 * fire, '#ff9f46');
    glow(10, 13, 27, .47 * fire, '#ff9944');
    // A fleeting wake at arrival, followed by two broken wavelets.
    c.lineWidth = .77 / Math.sqrt(size);
    for (let j = 0; j < 3; j++) {
      const age = j === 2 ? arrival : (z * .23 + j * .52) % 1;
      if (age >= 1)
        continue;
      const r = 16 + age * (j === 2 ? 58 : 31), from = .22 + sin(z * .29 + j) * .12;
      c.strokeStyle = eclipse ? '#ffcf87' : '#ffb383';
      c.globalAlpha = a * (j === 2 ? .74 : .48) * (1 - age);
      c.beginPath();
      c.ellipse(0, 0, r, r * .105, 0, from, PI - .54);
      c.stroke();
      c.beginPath();
      c.ellipse(0, 0, r, r * .105, 0, PI + .26, 2 * PI - .66);
      c.stroke();
    }
    // Independently sheared strips mirror the flame and the folded petals.
    const lines = low ? 9 : 15;
    for (let j = 0; j < lines; j++) {
      const f = j / lines, rx = (1.45 + 4 * f) * cos(2 * z + j * 2.7) + f * 4 * sin(z * 3 + j);
      const length = (24 - 18 * f) * (.61 + .31 * sin(j * 2.7 + z * 1.33));
      c.globalAlpha = a * (1 - f) ** 1.6 * fire * (.6 + .29 * sin(z * 1.53 + j));
      c.fillStyle = j % 4 === 2 ? '#fff2a7' : '#ffae48';
      c.fillRect(rx - length * .5, 1.2 + f * (23 + f * 9), length, .83 + 1.05 * cos(z + j) ** 2);
    }
    c.rotate(.04 * sin(z * 1.45) + .022 * cos(z * 1.79));
    c.globalAlpha = a;
    // Paper lotus: far petals, candle, amber folds and an ivory edge.
    glow(-10, 26, 23, .85 * fire, '#ffae36');
    petal('#fa9538', -12, -15, -1, -8, 12, -15, 8, -4, -8, -4);
    petal('#ffe799', -11, -14, -2, -10, 0, -3, -8, -8);
    petal('#ffcb72', 11, -14, 2, -10, 0, -3, 8, -8);
    const flicker = 1.4 * sin(4 * z) + .7 * cos(2.7 * z);
    c.fillStyle = '#fffdd7';
    c.beginPath();
    c.moveTo(0, -6);
    c.bezierCurveTo(-6, -10, 1, -13, flicker, -21 * fire);
    c.bezierCurveTo(1, -17, 6, -11, 0, -6);
    c.fill();
    petal('#fff7b8', -19, -11, -6, -8, 0, -12, 6, -8, 19, -11, 10, -1, -10, -1);
    petal('#ffcb70', -19, -11, -4, -5, 0, -2, -10, -2);
    petal('#ffa253', 19, -11, 4, -5, 0, -2, 10, -2);
    petal('#cc6638', -15, -7, -4, -5, 0, -2, -10, -1);
    petal('#db7832', 15, -7, 4, -5, 0, -2, 10, -1);
    petal('#fff0a5', -9, -5, 0, -10, 9, -5, 0, 0);
    petal('#ffb54b', 0, -10, 9, -5, 0, 0);
    c.globalAlpha = a * fire;
    glow(-11, 12, 12, .71, '#fff4a4');
    if (!low)
      for (let i = 0; i < 3; i++) {
        const f = (z * .23 + i * .36) % 1;
        c.globalAlpha = a * .89 * sin(PI * f) ** 2;
        c.fillStyle = '#ffde91';
        c.fillRect(6 * sin(z + i * 3) + f * 5, -17 - 22 * f, 1.14, 1.4);
      }
    c.restore();
  }
  c.restore();
}
