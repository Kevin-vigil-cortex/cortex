// Figure 6. A synthetic GFAP field and an adjacent section after silver enhancement.
// Geometry is grown from branching rules. No source photographs are used.
const TAU = 2 * Math.PI;
const width = 1000;
const height = 1400;
const clamp = v => Math.min(1, Math.max(0, v));

function stream(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

// Smoothly joining random values gives coarse changes in illumination, subtle
// variation in focus and the smaller-scale mottling of a cut tissue surface.
function noise(r, size) {
  const columns = Math.ceil(width / size) + 2;
  const grid = Float32Array.from({ length: columns * (Math.ceil(height / size) + 2) }, () => 2 * r() - 1);
  return (x, y) => {
    const u = x / size,
      v = y / size;
    const i = Math.floor(u),
      j = Math.floor(v);
    const k = j * columns + i;
    const a = u - i,
      b = v - j;
    const sx = a * a * (3 - 2 * a),
      sy = b * b * (3 - 2 * b);
    return (
      (1 - sy) * ((1 - sx) * grid[k] + sx * grid[k + 1]) +
      sy * ((1 - sx) * grid[k + columns] + sx * grid[k + columns + 1])
    );
  };
}

function tissueEdge(y) {
  return (
    242 -
    0.313 * y +
    44 * Math.sin(y / 118 + 0.45) +
    6 * Math.cos(y / 23) +
    3 * Math.sin(y / 6.9) -
    2 * Math.sin(y / 2.7)
  );
}

function stain(ctx, enhanced) {
  const r = stream(enhanced ? 714 : 537);
  const signed = () => r() * 2 - 1;
  const between = (a, b) => a + (b - a) * r();
  const side = () => (r() < 0.5 ? -1 : 1);
  ctx.lineCap = ctx.lineJoin = 'round';
  ctx.fillStyle = ctx.strokeStyle = '#fff';
  function dot(x, y, radius, aspect, direction, opacity) {
    ctx.globalAlpha = clamp(opacity);
    ctx.beginPath();
    ctx.ellipse(x, y, radius, radius * aspect, direction, 0, TAU);
    ctx.fill();
  }
  function segment(x, y, u, v, weight, amount) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(u, v);
    ctx.lineWidth = weight;
    ctx.globalAlpha = clamp(amount);
    ctx.stroke();
  }

  // GFAP-positive processes leave a broader proximal trunk and taper into a
  // crooked arbor. Some are cut by the section before reaching their fine tips.
  function grow(x, y, direction, reach, gauge, level, intensity) {
    let turn = signed() * 0.12;
    let radius = 1;
    const steps = Math.ceil(reach / between(4.8, 8.2));
    const forks = [];
    let nextFork = between(0.15, 0.42);
    const branchSpace = between(0.2, 0.43);
    for (let i = 0; i < steps; i++) {
      const t = i / steps;
      turn = 0.63 * turn + signed() * (0.18 + 0.04 * level);
      direction += turn + signed() * (0.22 + 0.06 * level);
      const distance = (reach / steps) * between(0.7, 1.35);
      const u = x + distance * Math.cos(direction);
      const v = y + distance * Math.sin(direction);
      radius = 0.5 * radius + 0.5 * between(0.56, 1.42);
      const weight = gauge * (0.34 + 0.66 * (1 - t) ** 1.65) * radius;
      const amount = intensity * (1 - t * (enhanced ? 0.08 : 0.64)) * between(0.67, 1.11);
      if (u < tissueEdge(v) + 2) {
        dot(x, y, weight * 1.25, 0.5, 1.9, amount);
        break;
      }
      segment(x, y, u, v, weight, amount);
      if (r() < 0.16) dot(x, y, weight * between(0.52, 1.06), 0.59, direction + signed(), amount * 0.74);
      if (t >= nextFork && level < 3 && gauge > 2.9 && reach > 33) {
        const branch = side();
        forks.push([
          u,
          v,
          direction + branch * between(0.38, 1.38),
          reach * between(0.24, 0.61),
          gauge * between(0.34, 0.68),
          level + 1,
          intensity * between(0.66, 0.98),
        ]);
        direction -= branch * between(0.04, 0.29);
        nextFork = t + branchSpace * between(0.72, 1.35);
      }
      x = u;
      y = v;
    }
    for (const f of forks) grow(...f);
  }
  function cell(x, y, scale, intensity) {
    const axis = TAU * r();
    const body = scale * between(12, 22);
    dot(x, y, body, 0.7, axis, intensity * 0.82);
    for (let k = 0; k < 10; k++) {
      const shift = body * signed();
      dot(
        x + shift * Math.cos(axis) + signed() * 6,
        y + shift * Math.sin(axis) + signed() * 6,
        body * between(0.37, 0.83),
        between(0.36, 0.83),
        axis + signed(),
        intensity * 0.43
      );
    }
    const count = Math.round(between(5, 10));
    for (let i = 0; i < count; i++) {
      const dir = axis + ((i + signed() * 0.55) * TAU) / count;
      const offsetX = Math.cos(dir) * body,
        offsetY = Math.sin(dir) * body;
      const gauge = between(6, 15) * scale;
      const reach = (enhanced ? between(61, 197) : between(45, 161)) * scale;
      const level = (enhanced ? between(0.67, 1) : between(0.34, 0.77)) * intensity;
      segment(x, y, x + offsetX, y + offsetY, gauge * 1.4, level);
      grow(x + offsetX, y + offsetY, dir, reach, gauge, 0, level);
    }
  }
  // The two planes share a margin and broad cell distribution, but distinct
  // arbors and cut profiles. Preserve an isolated teaching example in A.
  const foci = [
    [314, 526, 1.06],
    [416, 613, 0.83],
    [744, 223, 1.03],
    [205, 847, 1.09],
    [712, 926, 1.13],
    [427, 1165, 1.12],
    [485, 85, 0.89],
    [94, 1076, 0.84],
    [882, 540, 0.83],
    [563, 391, 0.62],
    [970, 1143, 1.16],
    [212, 1344, 0.86],
    [668, 1333, 0.7],
    [260, 289, 0.76],
  ];
  for (const [i, [x, y, scale]] of foci.entries()) {
    const anchor = enhanced ? i === 1 : i === 0;
    const shift = anchor ? 0 : 35;
    const amount = enhanced ? between(0.78, 1) : anchor ? 0.295 : between(0.029, 0.18);
    cell(x + signed() * shift, y + signed() * shift, scale, amount);
  }
  for (let i = 0; i < 16; i++) {
    const y = between(-50, 1450),
      x = tissueEdge(y) + between(10, 225);
    if (x > 0 && Math.hypot(x - 314, y - 526) > 120)
      cell(x, y, between(0.46, 0.94), enhanced ? between(0.56, 0.95) : between(0.036, 0.17));
  }
  // Fragments in the plane and a denser filament network at the tissue margin.
  for (let i = 0; i < (enhanced ? 625 : 396); i++) {
    const y = between(-120, 1500);
    const x = i < 173 ? tissueEdge(y) + between(12, 165) : between(-115, 1115);
    if (x < tissueEdge(y) || x < 0) continue;
    const near = x - tissueEdge(y) < 224;
    grow(
      x,
      y,
      TAU * r(),
      between(30, near ? 177 : 125),
      between(2.1, near ? 9.5 : 7.2),
      1,
      enhanced ? between(0.27, 0.93) : between(0.018, 0.091)
    );
  }
  for (let y = 0; y < 910; y += between(3, 11)) {
    const x = tissueEdge(y);
    if (x < 0) continue;
    const amount = enhanced ? between(0.58, 1) : between(0.027, 0.14);
    dot(x + between(2, 9), y, between(5, 19), between(0.25, 0.8), 1.86 + signed() * 0.27, amount);
    if (r() < 0.37) grow(x + 6, y, between(-1.24, 1.45), between(30, 157), between(4, 13), 0, amount);
  }
  if (enhanced) {
    // Thin silver-positive processes frequently pass through the section
    // without the corresponding soma. Vary their density across the field.
    const patches = noise(r, 154);
    for (let i = 0; i < 515; i++) {
      const x = between(5, 996),
        y = between(5, 1395);
      if (x < tissueEdge(y) + 80) continue;
      const local = patches(x, y) + (x > 840 ? -0.12 : 0.04);
      if (local < -0.48 && r() < 0.8) continue;
      const reach = between(31, 154);
      const direction = TAU * r();
      const thickness = between(1.1, 4.5);
      const amount = between(0.21, 0.87);
      grow(x, y, direction, reach, thickness, 1, amount);
      if (r() < 0.47) grow(x, y, direction + Math.PI + signed() * 0.49, reach * 0.74, thickness, 1, amount);
    }
    // Shorter, partially sectioned arbors have very uneven spacing.
    for (let i = 0; i < 7; i++) {
      const x = between(68, 497),
        y = between(96, 1280);
      if (x > tissueEdge(y) + 68 && Math.hypot(x - 416, y - 613) > 105)
        cell(x, y, between(0.42, 0.61), between(0.52, 0.9));
    }
    for (let i = 0; i < 940; i++) {
      const x = between(0, 1000),
        y = between(0, 1400);
      if (x < tissueEdge(y)) continue;
      dot(x, y, between(0.75, 2.9), between(0.3, 1.1), r() * TAU, between(0.11, 0.69));
    }
  }
  ctx.globalAlpha = 1;
}

function alphaMap(ctx, softness, scale) {
  if (!softness) return ctx.getImageData(0, 0, ctx.canvas.width, ctx.canvas.height).data;
  const layer = document.createElement('canvas');
  layer.width = ctx.canvas.width;
  layer.height = ctx.canvas.height;
  const g = layer.getContext('2d', { willReadFrequently: true });
  g.filter = 'blur(' + softness * scale + 'px)';
  g.drawImage(ctx.canvas, 0, 0);
  return g.getImageData(0, 0, layer.width, layer.height).data;
}

export function drawPanel(ctx, figure, panel) {
  const enhanced = panel === 'B';
  const w = ctx.canvas.width,
    h = ctx.canvas.height,
    scale = w / width;
  ctx.save();
  stain(ctx, enhanced);
  ctx.restore();
  const alpha = alphaMap(ctx, 0, scale);
  const lens = alphaMap(ctx, enhanced ? 1.48 : 2.7, scale);
  const haze = alphaMap(ctx, enhanced ? 4 : 5.8, scale);
  const r = stream(enhanced ? 1587 : 43);
  const illumination = noise(r, 297),
    focus = noise(r, 127);
  const field = noise(r, 49),
    cloud = noise(r, 16);
  const fibril = noise(r, 5.1),
    salt = noise(r, 2.1);
  const shiftX = noise(r, 12),
    shiftY = noise(r, 7);
  const image = ctx.createImageData(w, h),
    pixels = image.data;
  for (let j = 0; j < h; j++) {
    const y = j / scale;
    const edge = tissueEdge(y);
    for (let i = 0; i < w; i++) {
      const x = i / scale,
        p = 4 * (j * w + i);
      const light = illumination(x, y),
        z = focus(x, y),
        tissue = field(x, y),
        lobule = cloud(x, y);
      const grain = fibril(x, y),
        silver = salt(x, y);
      const u = clamp((i + scale * (shiftX(x, y) * 2.6 + grain * 1.4 + silver * 0.74)) / (w - 1)) * (w - 1);
      const v = clamp((j + scale * (shiftY(x, y) * 2.1 + silver * 1.5 + grain * 0.72)) / (h - 1)) * (h - 1);
      const k = 4 * (Math.round(v) * w + Math.round(u)) + 3;
      const density = alpha[k] / 255,
        soft = lens[k] / 255,
        mist = haze[k] / 255;
      const crisp = (enhanced ? 0.29 : 0.26) + 0.18 * z;
      const coated = density * crisp + soft * (0.83 - crisp) + 0.17 * mist;
      const deposit = clamp(coated * (1 + 0.32 * grain + 0.25 * silver + 0.22 * lobule));
      const d = enhanced ? 1 - (1 - deposit) ** 2.38 : Math.pow(deposit, 0.9);
      const inside = clamp(0.5 + (x - edge + grain * 3 + silver * 1.5) / 7);
      const depth =
        (0.48 + 0.52 * inside) * (light * 7.2 + z * 4 + tissue * 3.8 + lobule * 5.2 + grain * 5.8 + silver * 10.1);
      const texture = depth * (1 - 0.77 * d) + (r() + r() + r() - 1.5) * (7 + 3 * (1 - d));
      const region = inside * (enhanced ? 15 : 8);
      const red = (enhanced ? 211 : 138) - region;
      const green = (enhanced ? 209 : 150) - region;
      const blue = (enhanced ? 215 : 175) - 0.7 * region;
      // Slight color separation at the strongest contrast edges.
      const fringe = enhanced && i > 1 && k > 4 && k < alpha.length - 5 ? (lens[k - 4] - lens[k + 4]) * 0.12 : 0;
      pixels[p] = fringe + red * (1 - d) + (enhanced ? 19 : 74) * d + texture + 1.4 * tissue;
      pixels[p + 1] = green * (1 - d) + (enhanced ? 24 : 34) * d + texture;
      pixels[p + 2] = -fringe + blue * (1 - d) + (enhanced ? 47 : 61) * d + texture - 1.35 * lobule;
      pixels[p + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
}
