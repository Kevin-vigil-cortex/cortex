// Original low-power illustration for the CPS tutorial. The fields share the same
// anatomic landmarks but have independent cortical contours, nuclei and vessels.
const TAU = 2 * Math.PI;
const clamp = a => Math.max(0, Math.min(1, a));
function step(a, b, x) {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
}
function band(a, b, v, edge) {
  return step(a - edge, a + edge, v) * step(b + edge, b - edge, v);
}

function tissue(affected) {
  let seed = affected ? 0x1e4157 : 0x56cbd6;
  const rand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
    return (seed >>> 0) / 4294967296;
  };
  const bell = () => rand() + rand() + rand() - 1.5;
  // Smooth fields at several scales control chroma, focal plane and layer width.
  const field = Float32Array.from({ length: 65536 }, () => 2 * rand() - 1);
  function noise(x, y) {
    x += 1024;
    y += 1024;
    const u = x | 0,
      v = y | 0,
      p = (u + v * 256) & 65535;
    const f = x - u,
      g = y - v;
    const sx = f * f * (3 - 2 * f),
      sy = g * g * (3 - 2 * g);
    const top = field[p] * (1 - sx) + field[(p + 1) & 65535] * sx;
    const bot = field[(p + 256) & 65535] * (1 - sx) + field[(p + 257) & 65535] * sx;
    return top + (bot - top) * sy;
  }
  // The upper field bends with the hippocampal margin. The lighter interval
  // below the stratum oriens separates the horn from the lower neocortex.
  const margin = x =>
    affected
      ? 559 + 12 * Math.sin(x * 0.008 - 1.1) - 31 * Math.exp((-x * x) / 15000) + 0.012 * x
      : 537 + 51 * Math.sin(x * 0.0048 + 0.2) + 0.013 * x;
  const arch = x =>
    affected
      ? 294 - 241 * Math.exp((-x * x) / 19300) + 34 * Math.sin(x * 0.0057 - 0.47)
      : 282 + 29 * Math.sin(x * 0.0056);
  const cortex = x =>
    affected ? 885 + 47 * Math.sin(x * 0.005 + 2) - 0.027 * x : 927 + 43 * Math.sin(x * 0.004 + 1.4);
  const sulcus = x => (affected ? 1247 + 173 * step(260, 790, x) + 31 * Math.cos(x * 0.011) : 1600);
  const scale = 1.5,
    width = 1000 * scale,
    height = 1400 * scale;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const g = canvas.getContext('2d', { willReadFrequently: true });
  const image = g.createImageData(width, height),
    pix = image.data;
  const coordinates = Array.from({ length: width }, (_, i) => {
    const x = i / scale;
    return { x, m: margin(x), a: arch(x), c: cortex(x), s: sulcus(x) };
  });
  // Continuous, warm transmitted light. Shape the light background before
  // depositing any individual dark profiles. No axon paths in either field.
  for (let j = 0; j < height; j++) {
    const y = j / scale;
    for (let i = 0; i < width; i++) {
      const { x, m, a, c, s } = coordinates[i],
        k = 4 * (j * width + i);
      const mottling = noise(x * 0.009, y * 0.011);
      const medium = noise(x * 0.037, y * 0.049 + 30);
      const fine = noise(x * 0.14, y * 0.162 + 110);
      const h = y + 13 * mottling + 5 * medium + 2 * fine;
      const belt = band(m - 64, m + 33, h, 62);
      const white = band(m + 48, c - 54, h, 71);
      const lower = step(c - 85, c + 88, h);
      const horn = band(a, m - 73, h, 82);
      const split = band(s, s + 104, h, 14);
      const chroma = noise(x * 0.004 + 12, y * 0.003) + 0.54 * mottling;
      const light =
        6 * chroma +
        5 * medium +
        7 * fine +
        7 * noise(x * 0.47 + 26, y * 0.43) +
        14 * bell() -
        9 * ((x - 520) / 570) ** 2 -
        5 * ((y - 810) / 740) ** 2;
      let red, green, blue;
      if (affected) {
        const out = step(c + 76, s, h);
        const veil = step(160, 30, y);
        red = 210 - 5 * horn - 5 * belt + 13 * white - 2 * lower + 11 * out + 11 * veil;
        green = 181 - 5 * horn - 6 * belt + 20 * white + lower + 28 * out + 15 * veil;
        blue = 132 + 7 * horn + 11 * belt + 26 * white + 9 * lower + 55 * out + 26 * veil;
      } else {
        const depth = band(m - 72, c - 53, h, 152);
        red = 211 - 10 * depth + 3 * lower;
        green = 164 + depth + 10 * lower;
        blue = 109 + 21 * depth + 14 * lower;
      }
      pix[k] = red + (218 - red) * split + light;
      pix[k + 1] = green + (211 - green) * split + light + 2 * medium;
      pix[k + 2] = blue + (210 - blue) * split + light * 1.06 - 7 * chroma;
      pix[k + 3] = 255;
    }
  }
  // A tilted elliptical optical profile with a dense core and diffuse edge.
  // Apply directly to the film to preserve structures smaller than one pixel.
  function dab(x, y, rx, ry, direction, col, op) {
    x *= scale;
    y *= scale;
    rx *= scale;
    ry *= scale;
    const c = Math.cos(direction),
      s = Math.sin(direction);
    const w = Math.abs(rx * c) + Math.abs(ry * s),
      h = Math.abs(ry * c) + Math.abs(rx * s);
    const l = Math.max(0, Math.floor(x - w)),
      r = Math.min(width, Math.ceil(x + w));
    const t = Math.max(0, Math.floor(y - h)),
      b = Math.min(height, Math.ceil(y + h));
    for (let j = t; j < b; j++) {
      for (let i = l; i < r; i++) {
        const dx = i - x,
          dy = j - y;
        const d = ((dx * c + dy * s) / rx) ** 2 + ((dy * c - dx * s) / ry) ** 2;
        if (d >= 1) continue;
        const k = 4 * (j * width + i),
          a = op * Math.min(1, (1 - d) * 1.43);
        pix[k] += (col[0] - pix[k]) * a;
        pix[k + 1] += (col[1] - pix[k + 1]) * a;
        pix[k + 2] += (col[2] - pix[k + 2]) * a;
      }
    }
  }
  const ink = [45, 35, 45],
    russet = [95, 45, 27],
    slate = [64, 53, 63],
    clear = [249, 235, 207],
    amber = [205, 125, 44];
  // Some vessels are cut longitudinally, others across their lumen.
  function lumen(x, y, r, elongation, tilt) {
    const tint = [237, 228, 213];
    dab(x, y, r * elongation * 1.46, r * 1.58, tilt, clear, 0.45);
    dab(x, y, r * elongation, r, tilt, slate, 0.47);
    dab(x, y, r * elongation * 0.93, r * 0.84, tilt, tint, 0.94);
    for (let j = 0; j < r * 1.55; j++) {
      const a = rand() * TAU;
      const u = r * elongation * (0.93 + 0.1 * bell()) * Math.cos(a),
        v = r * (0.92 + 0.12 * bell()) * Math.sin(a);
      dab(
        x + u * Math.cos(tilt) - v * Math.sin(tilt),
        y + u * Math.sin(tilt) + v * Math.cos(tilt),
        0.85 + rand() * 2,
        0.64 + rand(),
        tilt + a + Math.PI / 2,
        slate,
        0.43 + rand() * 0.44
      );
    }
  }
  for (let i = 0; i < 110; i++) {
    const x = rand() * 1000,
      y = rand() * 1400;
    lumen(x, y, 1.4 + rand() ** 3 * 6, 1.1 + rand() ** 2 * 2.78, rand() * TAU);
  }
  // Differentiate pale cell bodies, small glial nuclei and coarser neuronal
  // nuclei. Orient local groups along the curved lamina, with imperfect spacing.
  for (let i = 0; i < 28900; i++) {
    const x = rand() * 1000,
      y = rand() * 1400;
    const h = y + noise(x * 0.019, y * 0.018) * 19;
    const belt = band(margin(x) - 104, cortex(x) - 68, h, 94);
    const lower = step(cortex(x) - 65, cortex(x) + 50, h);
    const gap = band(sulcus(x) - 10, sulcus(x) + 114, h, 20);
    if (rand() > (0.23 + 0.7 * belt + 0.107 * lower + 0.16 * noise(x * 0.006, y * 0.011)) * (1 - gap)) continue;
    const tilt = bell() * 1.2 + (1 - belt) * (1.3 + 0.31 * Math.cos(x * 0.012 + y * 0.009));
    const r = (0.94 + rand() * 1.38) * (affected ? 0.76 : 0.97),
      aspect = 1.06 + rand() * 0.73;
    const dark = affected ? 0.17 + 0.33 * rand() : 0.29 + 0.43 * rand() + belt * 0.07;
    if (rand() < 0.22) dab(x + 1, y - 0.9, r * aspect * 2.53, r * 2.18, tilt, clear, 0.21 + rand() * 0.33);
    dab(x, y, r * aspect * 1.54, r * 1.35, tilt, amber, 0.28);
    dab(x, y, r * aspect, r, tilt, rand() < 0.49 + belt * 0.49 ? slate : russet, dark);
    dab(x - 0.2, y + 0.1, r * 0.45, r * 0.45, tilt, ink, dark);
  }
  // Fine mottling in the neuropil, independent of any silver-positive lesion.
  for (let i = 0; i < 132000; i++) {
    const x = rand() * 1000,
      y = rand() * 1400;
    if (y > sulcus(x) && y < sulcus(x) + 104) continue;
    const tint = rand();
    dab(
      x,
      y,
      0.46 + rand() * 1.9,
      0.42 + rand() * 0.7,
      rand() * TAU,
      tint < 0.44 ? russet : tint < 0.66 ? amber : clear,
      0.062 + rand() * 0.22
    );
  }
  if (affected) {
    // Below the resolution of individual threads, a multitude of short bent
    // silver segments add up to a gray band in the stratum oriens.
    for (let i = 0; i < 11400; i++) {
      let x = rand() * 1000,
        y = margin(x) + bell() * 63 - 19;
      const tilt = -0.38 + 0.52 * bell() + 0.14 * Math.cos(x * 0.007);
      const length = 1.3 + rand() * 6.9;
      const count = Math.ceil(length);
      for (let j = 0; j < count; j++) {
        dab(x, y, 1.1, 0.42 + rand() * 0.45, tilt, slate, 0.083 + rand() * 0.27);
        x += Math.cos(tilt);
        y += Math.sin(tilt) + bell() * 0.52;
      }
    }
    // Distinct pear-shaped profiles and their narrow, tapering silver tips.
    for (let i = 0; i < 2170; i++) {
      const x = rand() * 1000,
        y = rand() * 1400;
      const h = y + 26 * noise(x * 0.012, y * 0.009);
      const upper = band(arch(x) - 18, margin(x) - 49, h, 25);
      const lower = band(cortex(x) + 9, sulcus(x) - 8, h, 42);
      const base = step(sulcus(x) + 88, sulcus(x) + 146, h);
      if (rand() > 0.95 * upper + 0.75 * lower + base) continue;
      const r = 1.4 + rand() ** 2 * 2.67;
      const tilt = upper
        ? 2.09 + 0.54 * bell() + 0.25 * Math.sin(x * 0.012)
        : 1.06 * bell() + 0.51 * Math.sin(y * 0.016);
      const u = Math.cos(tilt),
        v = Math.sin(tilt);
      dab(x, y, 3.42 * r, 2.18 * r, tilt, clear, 0.37);
      for (let j = 0; j < 21; j++) {
        const s = rand(),
          a = r * (s * 4.25 - 1.42),
          b = r * bell() * (1 - s) * 1.5;
        dab(
          x + a * u - b * v,
          y + a * v + b * u,
          r * (0.4 + 0.5 * rand()),
          r * (1 - s) * 0.62 + 0.4,
          tilt,
          ink,
          0.48 + rand() * 0.45
        );
      }
    }
    // Compact granular deposits with irregular neuritic rims. A subset have
    // a lucent center, and each profile has independently broken arcs.
    function deposit(x, y, r) {
      const core = rand() > 0.2,
        tilt = rand() * TAU,
        stretch = 0.51 + rand() * 0.5;
      const u = Math.cos(tilt),
        v = Math.sin(tilt);
      dab(x, y, r * 1.72, r * 1.6 * stretch, tilt, clear, 0.4);
      dab(x, y, r * 1.2, r * 1.1 * stretch, tilt, slate, 0.38);
      if (core) dab(x, y, r * 0.73, r * 0.81 * stretch, tilt, ink, 0.71);
      const phase = rand() * TAU;
      // Tiny broken profiles around the silver mass keep its edge granular at zoom.
      // Use independent spatial noise so the lesion distribution stays fixed.
      for (let j = 0; j < r * 6; j++) {
        const a = phase + j * 2.4,
          offset = noise(x + j, y + j);
        const dist = r * (0.93 + 0.53 * offset);
        const p = dist * Math.cos(a),
          q = dist * Math.sin(a) * stretch;
        const size = 0.46 + r * 0.058 * (1 + noise(x + j, y));
        dab(x + p * u - q * v, y + p * v + q * u, size * 1.7, size, tilt + a, slate, 0.27 + Math.abs(offset) * 0.5);
      }
      for (let i = 0; i < r * 11; i++) {
        const a = rand() * TAU,
          edge = rand() < 0.61;
        const distance = r * ((edge ? 0.79 : core ? 0.44 : 0.88) + bell() * 0.31 + 0.07 * Math.sin(4 * a + phase));
        const p = Math.cos(a) * distance,
          q = Math.sin(a) * distance * stretch;
        const size = 0.42 + r * (0.07 + rand() * 0.15);
        dab(
          x + p * u - q * v,
          y + p * v + q * u,
          size * 1.42,
          size,
          tilt + a + bell(),
          rand() < 0.79 ? ink : slate,
          0.31 + rand() * 0.64
        );
      }
    }
    for (let i = 0; i < 87; i++) {
      const x = rand() * 1000;
      const top = i < 19;
      const a = top ? arch(x) - 36 : cortex(x) + 42,
        b = top ? margin(x) - 67 : sulcus(x) - 20;
      const y = a + (b - a) * rand();
      deposit(x, y, top ? 7 + rand() ** 1.4 * 11 : 4 + rand() ** 1.8 * 9);
    }
    for (let i = 0; i < 6; i++) {
      const x = 125 + rand() * 257;
      lumen(x, sulcus(x) + 15 + rand() * 78, 3 + rand() * 6, 1.21 + rand() * 0.38, rand() * TAU);
    }
  }
  // A slight optical softening precedes the finer independent film grain.
  const source = pix.slice();
  for (let i = 2 * width + 2; i < width * (height - 2) - 2; i++) {
    const k = i * 4;
    const grain = bell() * 9;
    for (let ch = k; ch < k + 3; ch++) {
      const sum = source[ch - 4] + source[ch + 4] + source[ch - width * 4] + source[ch + width * 4];
      pix[ch] =
        source[ch] * 0.25 +
        sum * 0.1475 +
        0.04 * (source[ch - 8] + source[ch + 8] + source[ch - width * 8] + source[ch + width * 8]) +
        grain +
        bell() * 6;
    }
  }
  g.putImageData(image, 0, 0);
  return canvas;
}

export function drawPanel(ctx, figure, panel) {
  const affected = panel === 'A';
  ctx.drawImage(tissue(affected), 0, 0, 1000, 1400);
  if (!affected) return;
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineWidth = 3.3;
  ctx.strokeStyle = '#fff0d9';
  ctx.fillStyle = '#262337';
  for (const x of [296, 394, 492]) {
    const y = 550 + 14 * Math.sin(x * 0.008 - 1.1);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 10, y + 34);
    ctx.lineTo(x + 3, y + 34);
    ctx.lineTo(x + 3, y + 105);
    ctx.lineTo(x - 3, y + 105);
    ctx.lineTo(x - 3, y + 34);
    ctx.lineTo(x - 10, y + 34);
    ctx.closePath();
    ctx.stroke();
    ctx.fill();
  }
  ctx.restore();
}
