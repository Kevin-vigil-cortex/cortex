// Cortical / white matter junction. Simulate two nearby cuts independently.
// Only the gross anatomy and approximate plaque positions persist across cuts.
const tau = Math.PI * 2;
const black = '#171522';
const clamp = t => Math.max(0, Math.min(1, t));

export function drawPanel(g, figure, panel) {
  const cps = panel === 'B';
  let state = cps ? 92347 : 17589;
  const random = () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296;
  const signed = () => random() * 2 - 1;
  const normal = () => signed() + signed() + signed();
  const pick = values => values[Math.floor(values.length * random())];
  const cortex = (x, y) => clamp((980 + 60 * Math.sin(x * 0.004) - y) / 320);
  const deposits = cps
    ? [
        [294, 289, 119, 111, -0.37],
        [656, 810, 153, 96, 0.26],
      ]
    : [
        [272, 306, 107, 93, -0.46],
        [686, 783, 146, 88, 0.23],
      ];
  function dot(x, y, rx, ry, a, color, alpha) {
    g.fillStyle = color;
    g.globalAlpha = alpha;
    g.beginPath();
    g.ellipse(x, y, rx, ry, a, 0, tau);
    g.fill();
  }
  function glow(x, y, rx, ry, a, color, alpha) {
    g.save();
    g.translate(x, y);
    g.rotate(a);
    g.scale(rx, ry);
    const gradient = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    gradient.addColorStop(0, color);
    gradient.addColorStop(0.48, color + 'a0');
    gradient.addColorStop(1, color + '00');
    g.globalAlpha = alpha;
    g.fillStyle = gradient;
    g.fillRect(-1, -1, 2, 2);
    g.restore();
  }
  // Incomplete silver impregnation gives irregular width and short dark beads.
  function strand(x, y, a, length, w, turn, shade, opacity, step = 2.3) {
    let bend = 0;
    g.strokeStyle = shade;
    g.beginPath();
    g.moveTo(x, y);
    for (let j = 0; j < length; j++) {
      bend = 0.53 * bend + signed() * turn;
      a += bend * 0.44;
      x += step * (Math.cos(a) + signed() * 0.45);
      y += step * (Math.sin(a) + signed() * 0.45);
      g.lineTo(x, y);
      if (random() < 0.21 || j === length - 1) {
        g.lineWidth = w * (0.35 + random() * 1.12);
        g.globalAlpha = (0.53 + random() * 0.47) * opacity;
        g.stroke();
        g.beginPath();
        g.moveTo(x, y);
      }
    }
  }
  g.lineJoin = 'round';
  g.lineCap = 'round';
  const tissue = g.createLinearGradient(0, 0, 320, 1400);
  tissue.addColorStop(0, cps ? '#cdc8af' : '#f0dcaa');
  tissue.addColorStop(0.59, cps ? '#bbb9ab' : '#e8cc94');
  tissue.addColorStop(1, cps ? '#b6b6b4' : '#ead39f');
  g.fillStyle = tissue;
  g.fillRect(0, 0, 1000, 1400);
  for (let i = 0; i < 12500; i++) {
    const x = random() * 1000,
      y = random() * 1400,
      r = 3 + Math.pow(random(), 2) * 42;
    glow(
      x,
      y,
      r,
      r * (0.22 + random() * 0.6),
      random() * tau,
      random() < 0.45 ? '#fffdf8' : cps ? '#805323' : '#6c421c',
      (0.035 + random() * 0.18) * (cps ? 0.5 : 1)
    );
  }
  // Fine, unstained sections of the neuropil and numerous normal fibers in A.
  for (let i = 0; i < (cps ? 9400 : 26200); i++) {
    const x = random() * 1050 - 25,
      y = random() * 1450 - 25;
    const a = random() * tau + Math.cos(y * 0.007) * 0.5;
    const color = pick(['#ffffff', '#ffffff', '#fffdf6', '#694125', '#815025']);
    strand(x, y, a, 6 + Math.floor(random() * 13), 0.5 + random() * 6, 0.78, color, cps ? 0.07 : 0.22);
  }
  if (!cps) {
    for (let i = 0; i < 6200; i++) {
      const x = random() * 1060 - 30,
        y = random() * 1460 - 30;
      const a =
        random() < 0.6 ? tau * random() : Math.PI * Math.round(random()) + 0.3 * Math.sin(y * 0.01) + signed() * 0.56;
      strand(
        x,
        y,
        a,
        6 + Math.floor(random() ** 2 * 64),
        0.67 + 2.55 * random() ** 2,
        0.18 + random() * 0.5,
        pick([black, black, '#4c2815', '#5b3612', '#532b1c']),
        0.24 + 0.58 * random()
      );
    }
  }
  // Cortical threads, never a mat of silver-positive axons in the white matter of B.
  for (let i = 0; i < 414; i++) {
    const x = 1000 * random(),
      y = random() * 985;
    if (random() < cortex(x, y))
      strand(
        x,
        y,
        tau * random(),
        4 + Math.floor(27 * random() ** 2),
        0.75 + random() * 2.52,
        0.82,
        black,
        0.52 + random() * 0.48
      );
  }
  // A deliberately isolated thread cluster for the third interactive marker.
  if (cps) {
    for (const [x, y, a, n] of [
      [565, 375, 1.25, 36],
      [603, 442, 2.5, 21],
      [517, 440, 0.2, 23],
      [560, 469, 1.75, 19],
    ]) {
      strand(x, y, a, n, 3.15, 0.69, black, 1);
    }
  }
  // Exclude nuclei from the centers of plaques. White matter is more cellular.
  const cells = [];
  for (let i = 0; i < 355; i++) {
    const x = random() * 1000,
      y = random() * 1400;
    const cortical = cortex(x, y);
    if (
      random() < cortical * 0.46 ||
      deposits.some(([u, v, w, h]) => Math.hypot((x - u) / w, (y - v) / h) < 1.02) ||
      cells.some(([u, v]) => Math.hypot(x - u, y - v) < 19)
    )
      continue;
    cells.push([x, y]);
    const a = normal() * 0.65;
    const r = 6 + random() * 7;
    const neuron = random() < 0.41 * cortical;
    const dark = random() < 0.65;
    g.save();
    g.translate(x, y);
    g.rotate(a);
    if (!cps) {
      glow(0, 0, 2 * r, 2.4 * r, 0, '#fffcf6', 0.94);
      dot(0, 0, r * 1.68, r * 1.86, 0, '#f6f3e9', 0.55);
    }
    if (neuron) {
      glow(1, -9, 33, 58, 0, '#bf7628', 0.34);
      glow(1, -36, 12, 52, 0.1, '#c98a2f', 0.21);
      for (let j = 0; j < 65; j++)
        dot(normal() * 11, normal() * 18 - 8, 0.6 + random() * 3, 1 + random() * 4, a, '#6f321a', random() * 0.19);
    }
    const ink = dark && !neuron ? '#292235' : '#75401e';
    const ry = r * (0.8 + random() * 0.57);
    dot(0, 0, r, ry, a, ink, 0.56 + random() * 0.39);
    dot(0.3, -0.45, r * 0.72, ry * 0.72, a, neuron ? '#f3ae63' : '#dbc3a4', dark ? 0.13 : 0.47);
    for (let j = 0; j < 38; j++) {
      const rad = random() ** 0.38,
        angle = random() * tau;
      dot(
        rad * r * Math.sin(angle),
        rad * ry * Math.cos(angle),
        0.5 + random() * 2.9,
        1 + random() * 2.5,
        angle,
        random() < 0.8 ? black : '#ffe5c5',
        random() * 0.65
      );
    }
    dot(r * signed() * 0.5, ry * signed() * 0.5, r * 0.32, r * 0.27, 0.4, black, 0.88);
    g.restore();
  }
  for (const [x, y] of [
    [744, 196],
    [370, 670],
    [501, 66],
    [856, 612],
    [91, 425],
    [879, 345],
  ]) {
    g.save();
    g.translate(x + normal() * 14, y + normal() * 14);
    g.rotate(random() * tau);
    const w = random() * 11 + 3,
      weight = 0.55 + random() * 0.44,
      twist = normal() * 8;
    glow(0, 2, 28, 44, 0.2, '#be6121', 0.76);
    for (let i = 0; i < 56; i++) {
      const s = random() < weight ? 1 : -1;
      g.beginPath();
      g.moveTo(twist + normal() * 4, -33 + normal() * 9);
      g.bezierCurveTo(
        s * w * 1.32 + twist + normal() * 5,
        -9,
        s * w * 1.5 + normal() * 6,
        17 + normal() * 7,
        normal() * 7,
        17 + normal() * 5
      );
      g.lineWidth = 1 + random() * 2.8;
      g.strokeStyle = black;
      g.globalAlpha = 0.57;
      g.stroke();
    }
    g.restore();
  }
  for (const [x, y, w, h, rot] of deposits) {
    g.save();
    g.translate(x, y);
    g.rotate(rot);
    g.scale(w / 110, h / 110);
    glow(0, 0, 173, 164, 0, '#78401d', 0.8);
    const blebs = Array.from({ length: 12 }, () => [signed() * 79, signed() * 75, random() * 12 + 7]);
    for (const [u, v, r] of blebs) glow(u, v, r * 1.8, r * 2.3, 0.4, '#fffcf3', 0.94);
    const nearGap = (u, v) => blebs.some(([xx, yy, r]) => Math.hypot(u - xx, v - yy) < r);
    for (let i = 0; i < (cps ? 3650 : 655); i++) {
      const a = random() * tau,
        rad = random() ** 0.46 * 106 + normal() * 10;
      const u = Math.cos(a) * rad,
        v = Math.sin(a) * rad;
      if (nearGap(u, v)) continue;
      const shade = cps
        ? pick([black, black, '#10111a', '#201d23'])
        : pick(['#804524', '#63351d', '#9b6322', '#462525']);
      dot(u, v, random() * 5 + 0.5, random() * 7 + 1, a, shade, random() * 0.45 + 0.32);
      if (i % 3 === 0) strand(u, v, a + Math.PI / 2, 11, random() * 4 + 1, 1, shade, 0.7, 1.3);
    }
    for (let i = 0; i < (cps ? 185 : 114); i++) {
      const a = random() * tau,
        rad = random() * 0.85 * 117 + normal() * 14;
      const u = Math.cos(a) * rad,
        v = Math.sin(a) * rad;
      if (nearGap(u, v)) continue;
      strand(
        u,
        v,
        a + 1.2 + signed(),
        7 + Math.floor(random() * 14),
        2 + random() ** 2 * (cps ? 11 : 9),
        1.32,
        black,
        0.97
      );
    }
    for (let i = 0; i < 5200; i++) {
      const a = random() * tau,
        rad = 99 * random() ** 0.4 + normal() * 21;
      dot(
        Math.cos(a) * rad,
        Math.sin(a) * rad,
        0.5 + random() * 2.6,
        random() * 2 + 0.5,
        a,
        random() < 0.91 ? (cps ? black : '#361e1a') : '#df9d3a',
        random() * 0.71
      );
    }
    g.restore();
  }
  g.globalAlpha = 1;
  finish(g, random, cps);
}

// A small displacement field softens regular outlines. Fine-grained chromatic
// variation and a slight falloff in focus give the marks integrated edges.
function finish(g, random, cps) {
  const { width: w, height: h } = g.canvas;
  const spare = document.createElement('canvas');
  spare.width = w;
  spare.height = h;
  const t = spare.getContext('2d', { willReadFrequently: true });
  t.filter = 'blur(1.45px)';
  t.drawImage(g.canvas, 0, 0);
  const input = t.getImageData(0, 0, w, h).data;
  const image = g.createImageData(w, h);
  const out = image.data;
  function noise(size) {
    const stride = Math.ceil(w / size) + 1;
    const grid = Float32Array.from({ length: stride * (Math.ceil(h / size) + 1) }, () => random() - 0.5);
    return (x, y) => {
      const xx = x / size,
        yy = y / size,
        ax = xx % 1,
        ay = yy % 1,
        i = Math.floor(xx) + stride * Math.floor(yy);
      return (
        (grid[i] * (1 - ax) + grid[i + 1] * ax) * (1 - ay) +
        (grid[i + stride] * (1 - ax) + grid[i + stride + 1] * ax) * ay
      );
    };
  }
  const dx = noise(9),
    dy = noise(12),
    fine = noise(3),
    medium = noise(7),
    large = noise(41),
    color = noise(13);
  for (let y = 0, i = 0; y < h; y++)
    for (let x = 0; x < w; x++, i += 4) {
      const f = fine(x, y),
        m = medium(x, y);
      const u = Math.max(0, Math.min(w - 1, Math.round(x + dx(x, y) * 8 + f * 4)));
      const v = Math.max(0, Math.min(h - 1, Math.round(y + dy(x, y) * 8 + m * 4)));
      const j = (u + v * w) * 4;
      const n = (random() + random() - 1) * 15 + (f * 26 + m * 22 + large(x, y) * 15) * (cps ? 0.68 : 1);
      const c = color(x, y) * 14;
      out[i] = input[j] + n + c;
      out[i + 1] = input[j + 1] + n;
      out[i + 2] = input[j + 2] + n - c;
      out[i + 3] = 255;
    }
  g.putImageData(image, 0, 0);
}
