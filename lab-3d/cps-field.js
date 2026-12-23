// Original teaching illustration of a single section. Velasco (1992), Figs. 4–5,
// informed the appearance of the two stains. Coordinates and contrast are illustrative.
const W = 1100;
const H = 850;
const TAU = Math.PI * 2;
const anchors = { plaque: [-111, -4, 83], tangle: [101, -58, 38], thread: [74, 65, 35] };
const fields = new Map();
const clamp = n => Math.max(0, Math.min(1, n));
const smooth = n => clamp(n) ** 2 * (3 - 2 * clamp(n));

function generator(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
function surface(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function grain(ctx, r, size, opacity) {
  const tile = surface(220, 170);
  const g = tile.getContext('2d');
  const image = g.createImageData(tile.width, tile.height);
  for (let i = 0; i < image.data.length; i += 4) {
    const shade = (r() + r()) * 126;
    image.data[i] = shade;
    image.data[i + 1] = shade;
    image.data[i + 2] = shade;
    image.data[i + 3] = 255;
  }
  g.putImageData(image, 0, 0);
  ctx.save();
  ctx.globalAlpha = opacity;
  ctx.fillStyle = ctx.createPattern(tile, 'repeat');
  ctx.scale(size, size);
  ctx.fillRect(-W / 2 / size, -H / 2 / size, W / size, H / size);
  ctx.restore();
}

// Use independent streams so that changing the silver method leaves the tissue registered.
function field(second) {
  if (fields.has(second)) return fields.get(second);
  const sheet = surface(W * 1.6, H * 1.6);
  const c = sheet.getContext('2d');
  c.scale(1.6, 1.6);
  c.translate(W / 2, H / 2);
  c.fillStyle = second ? '#fff2cc' : '#f9ead5';
  c.fillRect(-W / 2, -H / 2, W, H);
  c.lineCap = 'round';
  c.lineJoin = 'round';
  const ink = '#151424';
  function oval(x, y, a, b, angle, color, alpha) {
    c.beginPath();
    c.ellipse(x, y, a, b, angle, 0, TAU);
    c.fillStyle = color;
    c.globalAlpha = alpha;
    c.fill();
  }
  function halo(x, y, rx, ry, angle, color, alpha) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.scale(rx, ry);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, color);
    g.addColorStop(1, color + '00');
    c.fillStyle = g;
    c.globalAlpha = alpha;
    c.fillRect(-1, -1, 2, 2);
    c.restore();
  }
  // A fine, irregular path with beads that catch the stain along its length.
  function filament(r, x, y, direction, count, width, turn, alpha, step = 2.2) {
    c.beginPath();
    c.moveTo(x, y);
    let bend = 0;
    for (let j = 0; j < count; j++) {
      bend = bend * 0.52 + (r() - 0.5) * turn;
      direction += bend * 0.45;
      x += step * Math.cos(direction) + (r() - 0.5) * step * 0.86;
      y += step * Math.sin(direction) + (r() - 0.5) * step * 0.86;
      c.lineTo(x, y);
      if (r() < 0.17 || j === count - 1) {
        c.globalAlpha = alpha * (0.68 + r() * 0.32);
        c.strokeStyle = ink;
        c.lineWidth = width * (0.45 + r());
        c.stroke();
        c.beginPath();
        c.moveTo(x, y);
      }
    }
  }
  let r = generator(57234);
  for (let i = 0; i < 1600; i++) {
    const x = (r() - 0.5) * W,
      y = (r() - 0.5) * H;
    halo(
      x,
      y,
      5 + r() * 55,
      5 + r() * 24,
      Math.sin(x * 0.01) + r(),
      r() > 0.5 ? '#c28235' : '#ffffff',
      0.08 + r() * 0.14
    );
  }
  // Perikarya and smaller nuclei. Darker brown nuclear staining in CPS-II.
  for (let i = 0; i < 735; i++) {
    const x = (r() - 0.5) * W,
      y = (r() - 0.5) * H,
      size = 0.3 + r() ** 2 * 1.22,
      angle = Math.sin(x * 0.015) + r() - 0.5;
    if (Math.hypot(x + 111, y + 4) < 62 || Math.hypot(x - 101, y + 58) < 32) continue;
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.scale(size, size);
    halo(0, 0, 13, 26, 0, '#fffdf1', 0.95);
    halo(0, 1, 11, 20, 0.05, '#cb671b', second ? 0.63 : 0.4);
    halo(1, -10, 5, 17, 0.13, '#c4924b', 0.29);
    for (let j = 0; j < 16; j++) {
      oval((r() - 0.5) * 10, (r() - 0.5) * 17, 0.25 + r() * 1.5, 0.5 + r() * 2, r(), '#9e421f', 0.04 + r() * 0.18);
    }
    halo(0, 3, 6.3, 7, 0.22, '#76291e', second ? 0.97 : 0.5);
    oval(0, 3, 3.6, 4.8, 0.2, '#461e1d', second ? 0.5 : 0.12);
    oval(-1, 2.2, 1.5, 1.1, r(), ink, second ? 0.94 : 0.45);
    c.restore();
  }
  r = generator(5398);
  for (let i = 0; i < 2750; i++) {
    const x = (r() - 0.5) * W,
      y = (r() - 0.5) * H;
    if (Math.hypot(x + 111, y + 4) < 65 || Math.hypot(x - 74, y - 65) < 34) continue;
    filament(r, x, y, r() * TAU, 3 + Math.floor(r() ** 2 * 23), 0.43 + r() ** 2 * 1.5, 1.75, 0.24 + r() * 0.71);
  }
  for (let i = 0; i < 30000; i++) {
    const x = (r() - 0.5) * W,
      y = (r() - 0.5) * H;
    oval(
      x,
      y,
      0.15 + r() * 0.65,
      0.1 + r() ** 2 * 2.1,
      Math.sin(x * 0.015) + r(),
      r() < 0.5 ? '#844316' : ink,
      0.08 + r() ** 2 * 0.4
    );
  }
  // Twisted flame-shaped bundles, tapering to a single process.
  function tangle(x, y, scale, angle) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.scale(scale, scale);
    halo(0, 3, 24, 40, 0.05, '#fffdeb', 1);
    halo(0, 5, 20, 31, 0.05, '#b26122', 0.54);
    const arch = 6 + r() * 11,
      lean = (r() - 0.5) * 20,
      tail = -27 - r() * 11,
      side = r() * 0.58 + 0.2;
    for (let j = 0; j < 29; j++) {
      const width = (r() < side ? 1 : -1) * (r() ** 0.68 * arch + 1);
      const mid = lean + (r() - 0.5) * 8;
      const start = (r() - 0.5) * 23,
        end = 13 + r() * 11;
      c.beginPath();
      c.moveTo(start, end);
      c.bezierCurveTo(width * 1.4, 14 + r() * 14, width * 1.4, -6 - r() * 17, mid, -10 - r() * 10);
      if (r() > 0.18) c.bezierCurveTo(lean * 1.3, -23, lean, -24, lean * 2 + (r() - 0.5) * 7, tail + (r() - 0.5) * 16);
      c.strokeStyle = ink;
      c.globalAlpha = 0.32 + 0.65 * r();
      c.lineWidth = 0.4 + r() * 1.52;
      c.stroke();
      filament(r, start, end, -Math.PI / 2, 9, 0.6 + r() * 2, 1.6, 0.78, 1.65);
    }
    for (let j = 0; j < 165; j++) {
      oval(
        (r() + r() - 1) * arch * 1.2,
        (r() + r() - 1) * 29 + 3,
        0.25 + r() ** 2 * 2,
        0.35 + r() * 2.7,
        r(),
        ink,
        0.16 + r() * 0.65
      );
    }
    c.restore();
  }
  r = generator(833);
  for (const spot of [
    [101, -58, 1.32, 0.33],
    [-291, -138, 0.81, -0.9],
    [-258, 110, 0.74, 0.36],
    [287, 84, 1.14, 0.82],
    [224, -193, 0.83, -0.4],
    [-18, 218, 0.92, 0.48],
    [-91, -216, 0.89, -0.6],
    [36, -291, 0.74, 0.8],
    [355, -22, 0.74, 0.52],
    [-415, 8, 1.2, -0.4],
    [-60, 337, 0.92, -0.6],
    [150, 242, 0.75, 0.26],
  ])
    tangle(...spot);
  r = generator(477);
  for (const direction of [-0.64, Math.PI - 0.64]) filament(r, 74, 65, direction, 21, 2.4, 1.03, 1, 2.55);

  function plaque(x, y, size, rotation) {
    c.save();
    c.translate(x, y);
    c.rotate(rotation);
    c.scale(size * 0.92, size * 1.06);
    halo(0, 0, 105, 100, 0.4, '#c28a32', 0.74);
    halo(0, 0, 45, 41, -0.4, '#fff9ee', 0.98);
    halo(0, 0, 31, 30, 0.1, '#fffef4', 0.99);
    // Short, uneven neuritic arcs clustered around the deposit.
    for (let i = 0; i < 43; i++) {
      const a = (i * TAU) / 43 + r() * 0.1,
        rad = 39 + Math.sin(a * 3) * 7 + r() * 15;
      const xx = Math.cos(a) * rad,
        yy = Math.sin(a) * rad;
      const strong = Math.sin(a * 4.8 + 1) + r() * 1.25 > 0.41;
      filament(r, xx, yy, a - 1.4, 11, 1 + r() * 3.1, 2.8, 0.93, 2);
      if (strong) {
        for (let j = 0; j < 4; j++) filament(r, xx, yy, a + 1.4 + r() * 1.1, 7, 1.5 + r() * 3, 3, 0.92, 1.8);
        for (let j = 0; j < 37; j++)
          oval(
            xx + (r() + r() - 1) * 14,
            yy + (r() + r() - 1) * 14,
            0.35 + r() ** 2 * 3,
            0.6 + r() * 2,
            a,
            ink,
            0.5 + r() * 0.5
          );
      }
      filament(r, xx, yy, a + (r() - 0.5) * 2, 16, 0.65 + r(), 2, 0.87, 2);
    }
    if (!second) {
      const deposit = generator(9012);
      halo(0, 0, 41, 41, 0.1, ink, 1);
      for (let i = 0; i < 3800; i++) {
        const t = deposit() * TAU;
        const d =
          (i < 1400 ? Math.sqrt(deposit()) * 29 : 48 + (deposit() + deposit() - 1) * 21) +
          Math.sin(t * 5) * 3 +
          Math.cos(t * 9) * 2 +
          (i < 1400 ? 6 * Math.sin(t) : 5 * Math.cos(t * 3));
        oval(
          d * Math.cos(t),
          d * Math.sin(t),
          0.35 + deposit() * 2.3,
          0.5 + deposit() ** 2 * 4.2,
          t,
          ink,
          0.58 + deposit() * 0.42
        );
      }
    }
    c.restore();
  }
  r = generator(4620);
  plaque(-111, -4, 1, 0.37);
  plaque(310, -162, 0.58, -0.56);
  plaque(-342, 210, 0.76, 0.54);
  plaque(163, 321, 0.72, 0.49);
  grain(c, r, 2.5, 0.086);
  grain(c, r, 0.625, 0.14);
  fields.set(second, sheet);
  return sheet;
}

export function drawCpsField(
  canvas,
  { route = 'I', development = 0.7, zoom = 1, focus = null, highContrast = false } = {}
) {
  const w = canvas.clientWidth || 740,
    h = canvas.clientHeight || 430;
  const dpi = Math.min(2, window.devicePixelRatio || 1, 2050 / Math.max(w, h));
  const width = Math.round(w * dpi),
    height = Math.round(h * dpi);
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
  const scale = Math.max(width / W, height / H, Math.min(width / 700, height / 430)) * zoom;
  const points = {};
  for (const [name, [x, y]] of Object.entries(anchors)) {
    points[name] = { x: 0.5 + (x * scale) / width, y: 0.5 + (y * scale) / height };
  }
  const ctx = canvas.getContext('2d');
  if (!ctx) return points;
  const d = clamp(development);
  const fog = smooth((d - 0.78) / 0.22);
  ctx.save();
  ctx.fillStyle = '#fff9ec';
  ctx.fillRect(0, 0, width, height);
  ctx.translate(width / 2, height / 2);
  ctx.scale(scale, scale);
  ctx.globalAlpha = 0.025 + 0.975 * smooth((d - 0.11) / 0.57);
  if (highContrast) ctx.filter = 'grayscale(1) contrast(165%)';
  ctx.drawImage(field(route === 'II'), -W / 2, -H / 2, W, H);
  if (highContrast) ctx.filter = 'none';
  if (fog > 0) {
    ctx.globalAlpha = fog * 0.86;
    ctx.fillStyle = highContrast ? '#1a1a1a' : '#231915';
    ctx.fillRect(-W / 2, -H / 2, W, H);
  }
  ctx.restore();
  const light = ctx.createRadialGradient(
    width * 0.5,
    height * 0.49,
    0,
    width * 0.5,
    height * 0.49,
    Math.hypot(width, height) * 0.55
  );
  light.addColorStop(0, '#ffffff00');
  light.addColorStop(0.6, '#5a321408');
  light.addColorStop(1, '#43281254');
  ctx.fillStyle = light;
  if (!highContrast) ctx.fillRect(0, 0, width, height);
  if (Object.hasOwn(anchors, focus)) {
    const [x, y, radius] = anchors[focus];
    ctx.beginPath();
    ctx.arc(width * 0.5 + x * scale, height * 0.5 + y * scale, radius * scale, 0, TAU);
    ctx.lineWidth = 4 * dpi;
    ctx.strokeStyle = 'rgba(255,255,255,.85)';
    ctx.stroke();
    ctx.lineWidth = 1.7 * dpi;
    ctx.strokeStyle = highContrast ? '#000' : '#045365';
    ctx.stroke();
  }
  return points;
}
