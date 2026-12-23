// Synthetic silver-stain teaching fields for the observations in Velasco (1992),
// Figs. 2, 4 and 5. Geometry is built from scratch, including all tissue texture.
// The matched field uses separate random streams for morphology and stain uptake.
const TAU = 2 * Math.PI;
const ink = '#161425';

function generator(seed) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// Inhomogeneous ground color, irregular tissue edges, granular precipitate
// and a slight loss of focus at the periphery, all at output resolution.
function optics(c, seed, power) {
  const rnd = generator(seed);
  const { width: w, height: h } = c.canvas;
  const data = c.getImageData(0, 0, w, h);
  const raw = data.data;
  const out = c.createImageData(w, h);
  const dest = out.data;
  const unit = w / 1000;
  function noise(spacing) {
    spacing *= unit;
    const stride = Math.ceil(w / spacing) + 3;
    const lattice = Float32Array.from({ length: stride * (Math.ceil(h / spacing) + 3) }, () => rnd() - 0.5);
    return (x, y) => {
      const xx = x / spacing,
        yy = y / spacing;
      const i = (xx | 0) + (yy | 0) * stride;
      const a = xx - (xx | 0),
        b = yy - (yy | 0);
      const first = lattice[i] * (1 - a) + lattice[i + 1] * a;
      const next = lattice[i + stride] * (1 - a) + lattice[i + stride + 1] * a;
      return first * (1 - b) + next * b;
    };
  }
  const large = noise(46),
    medium = noise(13),
    fine = noise(4.2),
    tiny = noise(1.7);
  const lens = power ** 0.64;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const low = large(x, y),
        mid = medium(x, y),
        grit = fine(x, y),
        micro = tiny(x, y);
      const dx = unit * lens * (low * 9 + grit * 2.8 + micro * 1.8);
      const dy = unit * lens * (mid * 6 - micro * 2.1 + grit * 1.4);
      const xx = Math.min(w - 2, Math.max(1, Math.round(x + dx)));
      const yy = Math.min(h - 2, Math.max(1, Math.round(y + dy)));
      const j = (yy * w + xx) * 4;
      const distance = (x / w - 0.5) ** 2 + (y / h - 0.5) ** 2;
      const softness = 0.13 + 0.05 * distance;
      const opacity = 0.24 + raw[j + 1] / 280;
      const noiseValue =
        opacity * (low * 13 + mid * 18 + grit * 26 + micro * 34 + (rnd() + rnd() - 1) * 23) - distance * 10;
      for (let k = 0; k < 3; k++) {
        const p = j + k;
        const blur = raw[p - 4] + raw[p + 4] + raw[p - w * 4] + raw[p + w * 4] - 4 * raw[p];
        dest[i + k] = raw[p] + softness * blur + noiseValue + (rnd() - 0.5) * 8;
      }
      dest[i + 3] = 255;
    }
  c.putImageData(out, 0, 0);
}

// A field profile describes color, relative scale, cell and thread density.
// A and B of Figure 5 share an exact coordinate system and seed.
const fields = {
  '2A': [1211, '#e8c991', 0.8, 197, 1080],
  '2B': [3572, '#d7ccac', 1, 136, 4220],
  '4A': [8672, '#cbc6ab', 1, 146, 2250],
  '4B': [4617, '#e8e4d5', 2.5, 23, 304],
  '5A': [4812, '#eee4e1', 1.5, 61, 540],
  '5B': [4812, '#e4dfe5', 1.5, 61, 540],
};

export function drawPanel(ctx, figure, panel) {
  const key = String(figure) + panel;
  const [seed, paper, power, nCells, nThreads] = fields[key];
  const height = figure === 5 ? 1200 : 1400;
  const second = figure === 4 || key === '5B';
  const gray = figure === 5;
  let r = generator(seed);
  const spread = () => r() + r() - 1;
  const c = ctx;
  c.save();
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.fillStyle = paper;
  c.fillRect(0, 0, 1000, height);

  function dot(x, y, rx, ry, angle, color, alpha = 1) {
    c.beginPath();
    c.ellipse(x, y, rx, ry, angle, 0, TAU);
    c.globalAlpha = alpha;
    c.fillStyle = color;
    c.fill();
  }
  function haze(x, y, rx, ry, angle, color, alpha) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.scale(rx, ry);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, color);
    g.addColorStop(0.53, color + '82');
    g.addColorStop(1, color + '00');
    c.fillStyle = g;
    c.globalAlpha = alpha;
    c.fillRect(-1, -1, 2, 2);
    c.restore();
  }
  // A fiber has varying local density and short segments of intermittent silver uptake.
  function strand(x, y, theta, n, step, width, turn, opacity = 1, color = ink) {
    let curvature = 0;
    const base = theta;
    c.beginPath();
    c.moveTo(x, y);
    for (let i = 0; i < n; i++) {
      curvature = curvature * 0.45 + spread() * turn;
      theta += (base - theta) * 0.09 + curvature;
      x += step * (Math.cos(theta) + spread() * 0.69);
      y += step * (Math.sin(theta) + spread() * 0.69);
      c.lineTo(x, y);
      if (r() < 0.23 || i === n - 1) {
        c.globalAlpha = opacity * (0.55 + 0.45 * r());
        c.strokeStyle = color;
        c.lineWidth = width * (0.33 + 1.22 * r());
        c.stroke();
        if (r() < 0.28) dot(x, y, width * (0.25 + r() * 0.67), width * (0.43 + r()), theta, color, opacity * 0.78);
        c.beginPath();
        c.moveTo(x, y);
      }
    }
  }

  // A low-contrast directed weave, stain mottling and many small, pale tissue spaces.
  for (let i = 0; i < 2450; i++) {
    const x = r() * 1000,
      y = r() * height;
    haze(
      x,
      y,
      9 + r() * 77,
      11 + r() * 55,
      Math.sin(x * 0.012) + r(),
      r() < 0.43 ? '#ffffff' : gray ? '#be957f' : '#b2873e',
      (0.042 + r() * 0.119) * (gray ? 0.42 : 0.85)
    );
  }
  for (let i = 0; i < 13000 / power; i++) {
    const x = r() * 1000,
      y = r() * height;
    const a = Math.sin(x * 0.01 + y * 0.005) * 1.5 + spread();
    strand(
      x,
      y,
      a,
      4 + Math.floor(r() * 9),
      1.7 * power,
      0.38 + r() * power,
      0.27,
      0.064 + r() * 0.08,
      r() < 0.57 ? '#fffef4' : '#553a29'
    );
  }
  for (let i = 0; i < 4050 / power; i++) {
    const x = r() * 1000,
      y = r() * height,
      radius = (1 + r() ** 4 * 6) * power;
    haze(x, y, radius, radius * (1 + r()), r() * TAU, '#fffcf5', (0.24 + r() * 0.48) * (gray ? 0.47 : 0.79));
  }

  // Neuronal somata and smaller nuclei are deliberately variable in size,
  // orientation and section depth. More of their internal detail shows with CPS II.
  function cell(x, y, size, angle) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.scale(size * (0.83 + 0.51 * r()), size);
    const d = 0.71 + r() * 0.29;
    const stain = second ? '#b54623' : '#cc7628';
    haze(0, 0, 20, 34, 0.14, '#fffbe7', 0.95);
    haze(-1, -5, 17, 34, 0.08, stain, d * (second ? 0.93 : 0.77));
    haze(2, 1, 13, 21, -0.12, stain, d * 0.64);
    haze(2, -20, 7, 17, 0.2, '#dcad33', 0.47);
    for (let i = 0; i < 85; i++) {
      const xx = spread() * 12,
        yy = spread() * 22;
      dot(xx, yy, r() * 0.96, r() * 2.1, r(), r() < 0.33 ? '#f4bc63' : '#69292a', d * (0.045 + r() * 0.27));
    }
    const nx = spread() * 3,
      ny = spread() * 5;
    const a = (second ? 0.61 : 0.13) + 0.25 * r();
    haze(nx, ny, 9, 11, 0, '#5d1c1d', a);
    dot(nx, ny, 4 + r() * 2, 6 + r() * 2, r(), '#401725', a * 0.65);
    const k = second ? 0.89 : 0.27;
    dot(nx - 1, ny + 1, 2.6 + r(), 2.4 + r(), r(), ink, k);
    for (let j = 0; j < 17; j++)
      dot(nx + spread() * 6, ny + spread() * 7, 0.35 + r(), 0.25 + r() * 0.9, 0, ink, k * 0.5);
    c.restore();
  }

  // Reserve a few landmarks for the atlas probes. All other landmarks come
  // from a seeded spacing pass that leaves the interior of a plaque clear.
  const plaques = {
    '2A': [
      [224, 945, 108, 0.23],
      [728, 223, 63, 0.9],
      [456, 317, 36, -0.67],
      [947, 810, 65, -0.29],
      [516, 1250, 53, 0.7],
      [790, 1099, 45, 0.23],
      [115, 108, 37, 0.2],
    ],
    '2B': [
      [371, 623, 98, 0.72],
      [443, 779, 83, 0.42],
      [750, 383, 67, 0.2],
      [113, 1087, 37, -0.29],
    ],
    '4A': [[572, 1105, 127, 0.32]],
    '4B': [[520, 760, 264, 0.15]],
  }[key] || [[462, 495, 149, 0.33]];
  const tangles = {
    '2A': [[558, 676, 1.18, -0.51]],
    '2B': [
      [648, 658, 0.92, 0.36],
      [716, 866, 1.12, 0.49],
    ],
    '4A': [
      [369, 240, 1.12, 0.48],
      [670, 610, 0.95, -0.51],
    ],
    '4B': [[167, 1187, 1.7, -0.48]],
  }[key] || [
    [768, 244, 1.38, 0.36],
    [238, 919, 1.21, -0.45],
  ];
  const occupied = (x, y, pad) =>
    plaques.some(([px, py, sz]) => Math.hypot(x - px, y - py) < sz * 1.15 + pad) ||
    tangles.some(([px, py, sz]) => Math.hypot(x - px, y - py) < sz * 33 + pad);
  r = generator(seed + 61);
  if (figure !== 5 && key !== '4B') {
    const limit = key === '2B' ? 31 : 15;
    for (let attempts = 0; tangles.length < limit && attempts < 200; attempts++) {
      const x = 25 + r() * 950,
        y = 28 + r() * (height - 56);
      if (occupied(x, y, 55) || (key === '2B' && Math.hypot(x - 585, y - 1090) < 166)) continue;
      tangles.push([x, y, power * (0.6 + 0.67 * r()), spread() * 1.69]);
    }
  }
  r = generator(seed + 192);
  const cells = [];
  for (let i = 0; i < nCells * 3 && cells.length < nCells; i++) {
    const x = r() * 1000,
      y = r() * height;
    const size = (0.48 + r() ** 1.4 * 0.82) * power;
    if (occupied(x, y, 7) || cells.some(([u, v, s]) => Math.hypot(x - u, y - v) < (s + size) * 13)) continue;
    cells.push([x, y, size, spread() * 1.51 + 0.22 * Math.sin(x * 0.02)]);
  }
  for (const args of cells) cell(...args);

  r = generator(seed + 913);
  for (let i = 0; i < nThreads; i++) {
    const x = r() * 1000,
      y = r() * height;
    if (plaques.some(([u, v, sz]) => Math.hypot(x - u, y - v) < sz * 0.88)) continue;
    const width = ((key === '2B' ? 1.03 : 0.75) + r() ** 1.7 * 1.71) * power;
    const heading = Math.sin(x * 0.01 + y * 0.004) + r() * TAU;
    const n = 4 + Math.floor(47 * r() ** 1.78);
    strand(
      x,
      y,
      heading,
      n,
      2.25 * power,
      width,
      0.43,
      (key === '2B' ? 0.49 : 0.37) + r() * (key === '2B' ? 0.51 : 0.62)
    );
  }
  if (figure === 5) {
    r = generator(1518);
    strand(728, 526, -1.34, 42, 3.8, 4.6, 0.28, 0.99);
    strand(728, 526, 1.66, 33, 3.9, 4, 0.3, 0.97);
  }
  if (key === '2B') {
    for (let j = 0; j < 15; j++)
      strand(584 + spread() * 108, 1088 + spread() * 115, TAU * r(), 43, 2.7, 0.88 + r() * 2, 0.33, 0.96);
  }
  for (let i = 0; i < 35500 / power; i++) {
    const x = r() * 1000,
      y = r() * height;
    dot(
      x,
      y,
      (0.2 + r() * 0.65) * power,
      (0.16 + r() ** 3 * 2.5) * power,
      r() * TAU,
      r() < 0.35 ? '#9d4b12' : ink,
      0.12 + r() ** 2 * 0.54
    );
  }

  // Curving and flame-like neurofibrillary bundles. The residual bright
  // region within a bundle varies with the angle of section.
  function tangle(x, y, size, angle) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.scale(size, size);
    haze(0, 1, 30, 47, 0, '#fef6dd', 0.86);
    haze(0, -1, 19, 27, 0, '#b46322', 0.77);
    haze(1, 1, 10, 13, 0, '#fbce78', 0.9);
    const profile = r();
    const hook = profile < 0.36 || x === 558;
    const solid = !hook && profile > 0.67;
    const bias = hook ? (r() > 0.5 ? 1 : 0) : r() * 0.96 + 0.02;
    const width = solid ? 9 : 13 + r() * 10;
    const length = hook ? 0.8 + r() * 0.5 : 0.48 + r() * 0.62;
    const corner = spread() * 23;
    const offset = spread() * 10,
      bend = spread() * 29,
      tip = spread() * 22 - 5;
    for (let j = 0; j < (solid ? 50 : 33); j++) {
      const side = r() < bias ? 1 : -1;
      const edge = side * (width * 0.2 + r() * width) + corner * 0.2,
        tail = side * 13 + offset + spread() * 13;
      c.beginPath();
      c.moveTo(offset + corner * 0.5 + spread() * 13, 10 + r() * 16);
      c.bezierCurveTo(
        edge * 1.29,
        (16 + r() * 11) * length,
        edge * 1.12,
        (-19 - r() * 12) * length,
        bend + spread() * 7,
        (-13 - r() * 8) * length
      );
      if (r() < 0.4)
        c.bezierCurveTo(
          bend * 1.2,
          -27 * length,
          tip + spread() * 9,
          -33 * length,
          tip + spread() * 7,
          (-33 - r() * 14) * length
        );
      c.lineWidth = 0.6 + r() * 3;
      c.strokeStyle = ink;
      c.globalAlpha = 0.62 + r() * 0.38;
      c.stroke();
      if (r() < 0.31) strand(tail, spread() * 14, -1.4, 8, 1.65, 1 + r() * 2, 0.81, 0.77);
    }
    for (let j = 0; j < 106; j++) {
      const t = hook ? r() * 3.12 + (bias ? -1.57 : 1.57) : r() * TAU,
        rad = (solid ? 5 : 13) + spread() * 9;
      dot(Math.cos(t) * rad, Math.sin(t) * rad * 1.5 + 4, 0.5 + r() ** 2 * 3, 0.5 + r() * 3, t, ink, 0.46 + r() * 0.54);
    }
    c.restore();
  }
  r = generator(seed + 461);
  for (const args of tangles) tangle(...args);

  // Beyond the fine peripheral network, some profiles take up a continuous,
  // almost black deposit over a swollen, winding part of their length.
  function thickProcess(width, x, y, ...segments) {
    c.beginPath();
    c.moveTo(x, y);
    for (let i = 0; i < segments.length; i += 6) c.bezierCurveTo(...segments.slice(i, i + 6));
    c.strokeStyle = ink;
    c.lineWidth = width;
    c.globalAlpha = 0.96;
    c.stroke();
    dot(x, y, width * 0.86, width * 0.59, 1.2, ink, 0.94);
  }

  function plaque(x, y, size, angle) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    const width = key === '2B' ? 0.72 + 0.16 * Math.cos(x) : 0.94;
    c.scale((size * width) / 100, (size * 1.09) / 100);
    if (key === '2B') c.transform(1, 0, 0.35 * Math.sin(size), 1, 0, 0);
    const phase = r() * TAU;
    const contour = t =>
      1 + (key === '2B' ? 0.19 : 0.078) * Math.cos(4 * t + phase) + 0.06 * Math.sin(t * 5) + 0.055 * Math.cos(t * 2);
    const loose = key === '4B';
    haze(0, 0, 156, 143, 0.4, '#a36119', gray ? 0.09 : second ? 0.22 : 0.3);
    for (let j = 0; j < 93; j++) {
      const t = r() * TAU,
        d = 64 + spread() * 53;
      haze(
        Math.cos(t) * d,
        Math.sin(t) * d,
        13 + r() * 24,
        12 + r() * 23,
        t,
        r() < 0.27 ? '#664327' : '#be6f17',
        (0.04 + r() * 0.12) * (gray ? 0.47 : 0.75)
      );
    }
    haze(0, 0, 62, 59, -0.4, gray ? '#faeff5' : '#fffae3', 0.78);
    haze(0, 0, 35, 34, -0.4, gray ? '#fff8f0' : '#f9f6cf', 0.57);
    haze(-7, 4, 17, 19, 0.4, '#d6942b', loose ? 0.53 : 0.23);
    // Fine processes form a broken crown. The thickest profiles include
    // swollen tips, short branches, and clumps of dark outer deposits.
    for (let i = 0; i < 105; i++) {
      const t = (i * TAU) / 105;
      const d = (81 + spread() * 28) * contour(t);
      const a = Math.cos(t) * d,
        b = Math.sin(t) * d;
      const load = 0.47 + 0.25 * Math.sin(3 * t + phase) + 0.14 * Math.cos(7 * t) + spread() * 0.61;
      strand(a, b, t + 1.15, 15, 1.78, 0.65 + r() * 1.04, 0.59, 0.69);
      if (load < 0.17) continue;
      if (i % 3 === 0) strand(a, b, t + spread(), 14, 2.35, 1 + r() * 1.21, 0.38, 0.87);
      if (load < (loose ? 0.61 : 0.55)) continue;
      for (let j = 0; j < (loose ? 1 : 3); j++) {
        const u = a + spread() * 14,
          v = b + spread() * 11;
        strand(u, v, t - 1.58 + spread() * 1.7, 9 + Math.floor(r() * 9), 2.15, 1.85 + r() * 3.9, 0.48, 0.99);
        dot(u, v, 1 + r() * 4.5, 1 + r() * 2.9, t, ink, 0.91);
      }
      for (let j = 0; j < 35; j++)
        dot(a + spread() * 17, b + spread() * 16, 0.36 + r() * 1.3, 0.42 + r() ** 2 * 3.5, t, ink, 0.36 + r() * 0.64);
    }
    if (loose) {
      for (let j = 0; j < 23; j++) {
        const a = r() * TAU;
        strand(Math.cos(a) * 66, Math.sin(a) * 64, a + 1.25, 23, 2.1, 1.7 + r() * 2.6, 0.57, 0.97);
      }
      for (let j = 0; j < 14; j++)
        strand(79 + spread() * 13, 7 + spread() * 32, 1.4 + spread(), 15, 2.6, 1.5 + r() * 2.8, 0.44, 0.95);
    }
    if (loose) {
      thickProcess(4.6, -71, 21, -51, 22, -81, -7, -57, -15, -35, -24, -67, -34, -54, -51);
      thickProcess(6.2, 38, 24, 40, 8, 59, 30, 58, 13, 56, -4, 75, 5, 77, -23);
      thickProcess(4.9, 16, -46, 31, -62, 7, -63, 6, -78, 5, -87, 25, -83, 27, -106);
      thickProcess(5.3, -2, 69, 9, 56, 19, 77, 37, 64, 44, 57, 31, 48, 56, 45);
      thickProcess(3.4, -39, -42, -42, -60, -18, -38, -28, -67, -31, -79, -11, -71, -17, -90);
      thickProcess(3.2, -30, 41, -51, 55, -58, 30, -67, 52, -73, 69, -92, 62, -97, 74);
    }
    if (gray) {
      thickProcess(7.6, -52, 13, -65, 4, -45, -11, -60, -24, -69, -30, -54, -43, -43, -46);
      thickProcess(8.6, 43, 5, 36, -9, 58, -6, 49, -24, 40, -39, 73, -20, 63, -46);
      thickProcess(6.9, -11, -48, -16, -65, 1, -48, 5, -69, 7, -80, 19, -64, 28, -69);
      thickProcess(8.5, 1, 63, 20, 34, 17, 75, 39, 56, 52, 48, 26, 38, 59, 32);
      thickProcess(5.1, -24, 57, -45, 68, -47, 37, -73, 46);
    }
    if (!second) {
      // A dense core and a second, discontinuous peripheral deposit
      // obscure some of the same neurites visible in the paired image.
      const peripheral = figure === 2 && size > 98;
      const radius = peripheral ? 35 : 42 + r() * 9;
      const count = peripheral ? 3760 : 5870;
      const eccentricity = peripheral ? -9 : spread() * 10;
      for (let i = 0; i < count; i++) {
        const t = TAU * r();
        const core = i < count * 0.31;
        const dist = core
          ? radius * Math.sqrt(r()) + spread() * 9 + 6 * Math.cos(t * 5)
          : 76 + spread() * 34 + 6 * Math.sin(t * 5);
        const d = dist * contour(t);
        dot(
          d * Math.cos(t) + (core ? eccentricity : 0),
          d * Math.sin(t) + (core ? 4 : 0),
          0.6 + r() * 2.95,
          0.5 + r() ** 2 * 5.26,
          t,
          ink,
          0.6 + r() * 0.4
        );
      }
      if (peripheral) {
        for (let j = 0; j < 53; j++) {
          const a = TAU * r();
          strand(Math.cos(a) * 55, Math.sin(a) * 54, a + spread(), 13, 2.4, 1.4 + r() * 2.7, 0.59, 0.91);
        }
      }
      for (let j = 0; j < 913; j++) {
        const t = r() * TAU,
          d = (91 + spread() * 26) * contour(t);
        dot(Math.cos(t) * d, Math.sin(t) * d, 0.22 + r() * 1.7, 0.2 + r() * 2.4, t, ink, 0.53 + r() * 0.47);
      }
    }
    c.restore();
  }
  r = generator(seed + 641);
  for (const args of plaques) plaque(...args);
  c.restore();
  optics(c, seed + 13, power);

  if (key === '4A') {
    // Printed guide arrow sits above the optical plane.
    c.save();
    c.translate(487, 989);
    c.rotate(0.911);
    c.beginPath();
    c.moveTo(0, 0);
    for (const [x, y] of [
      [-63, -19],
      [-51, -5],
      [-262, -5],
      [-262, 5],
      [-51, 5],
      [-63, 19],
    ])
      c.lineTo(x, y);
    c.closePath();
    c.lineJoin = 'round';
    c.lineWidth = 6;
    c.strokeStyle = '#fffdf4';
    c.stroke();
    c.fillStyle = ink;
    c.fill();
    c.restore();
  }
}
