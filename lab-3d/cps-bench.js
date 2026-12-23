// CPS tutorial bench. The lesson supplies the station order and owns all progress.
// Geometry is in bench-local units, so the same camera also fits the touch targets.
import * as T from 'three';

const TAU = Math.PI * 2;
const clamp = v => Math.max(0, Math.min(1, v));
const ease = v => (1 - Math.cos(Math.PI * clamp(v))) / 2;
const teal = '#116171',
  brass = '#f9b455',
  steel = '#c8dce0',
  ink = '#112f43';

function texture(width, height, paint) {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  paint(c.getContext('2d'), width, height);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// A shared chamfered block catches the strip lights on the instrument housings.
function softBlock() {
  const geo = new T.BoxGeometry(1, 1, 1, 6, 6, 6);
  const { position, normal } = geo.attributes,
    v = new T.Vector3(),
    c = new T.Vector3();
  for (let i = 0; i < position.count; i++) {
    v.fromBufferAttribute(position, i);
    c.copy(v).clampScalar(-0.434, 0.434);
    v.sub(c).normalize();
    normal.setXYZ(i, v.x, v.y, v.z);
    c.addScaledVector(v, 0.066);
    position.setXYZ(i, c.x, c.y, c.z);
  }
  return geo;
}

function nameplate(item, done) {
  return texture(512, 224, (p, w, h) => {
    p.beginPath();
    p.roundRect(2, 2, w - 4, h - 4, 25);
    p.clip();
    p.fillStyle = '#f8fcfa';
    p.fillRect(0, 0, w, h);
    p.fillStyle = done ? '#157565' : teal;
    p.fillRect(0, 0, w, 18);
    const text = (s, y, size, weight, color) => {
      p.font = weight + ' ' + size + 'px Arial, sans-serif';
      p.textAlign = 'center';
      p.textBaseline = 'middle';
      p.fillStyle = color;
      p.fillText(s, w / 2, y, w - 24);
    };
    text(item.label, item.detail ? 85 : 122, 86, 700, ink);
    if (item.detail) text(item.detail, 171, 59, 600, teal);
  });
}

function specimen(route, step) {
  return texture(256, 520, (p, w, h) => {
    p.fillStyle = '#d1f6ffb0';
    p.fillRect(0, 0, w, h);
    p.fillStyle = '#fdfdfc';
    p.fillRect(0, 0, w, 130);
    p.fillStyle = route === 'II' ? '#5b8f88' : '#d98b4a';
    p.fillRect(0, 129, w, 9);
    p.strokeStyle = '#ebffff';
    p.lineWidth = 9;
    p.strokeRect(0, 0, w, h);
    p.fillStyle = ink;
    p.font = 'bold 57px Arial';
    p.textAlign = 'center';
    p.fillText('CPS ' + route, 128, 75);
    for (let i = 0; i < 42; i++) p.fillRect(23 + i * 5, 91, 1 + ((i * 23) % 4), 25);
    p.beginPath();
    p.moveTo(46, 216);
    p.bezierCurveTo(174, 133, 235, 227, 209, 312);
    p.bezierCurveTo(194, 360, 99, 407, 49, 356);
    p.bezierCurveTo(10, 322, 28, 246, 46, 216);
    p.clip();
    p.fillStyle = step > 8 ? '#d5ad76' : '#eda477';
    p.fillRect(0, 0, w, h);
    let seed = 121;
    function rnd() {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    }
    p.lineWidth = 5;
    for (let i = 0; i < 9; i++) {
      p.beginPath();
      p.moveTo(-10, 310 + i * 16);
      p.bezierCurveTo(65, 300 + i * 16, 85, 205 + i * 16, 255, 196 + i * 16);
      p.strokeStyle = i % 2 ? '#be6d3a6b' : '#ffe6b67d';
      p.stroke();
    }
    for (let i = 0; i < 600; i++) {
      p.beginPath();
      p.arc(rnd() * w, 174 + rnd() * 240, rnd() * 3, 0, TAU);
      p.fillStyle = i % 4 ? '#ae603b66' : '#fff3b666';
      p.fill();
    }
    if (step > 8)
      for (let i = 0; i < 28; i++) {
        p.beginPath();
        p.arc(rnd() * w, 174 + rnd() * 240, 1 + rnd() * 6, 0, TAU);
        p.fillStyle = '#241f21';
        p.fill();
      }
  });
}

// Hand-painted highlights in local glass coordinates, with the front kept translucent.
// This avoids framebuffer refraction passes on mobile hardware.
function glassSkin() {
  return texture(1024, 256, (p, w, h) => {
    const shine = p.createLinearGradient(0, 0, w, 0);
    for (const [x, a] of [
      [0, 0.12],
      [0.2, 0.23],
      [0.247, 0.92],
      [0.26, 0.18],
      [0.284, 0.66],
      [0.31, 0.2],
      [0.35, 0.12],
      [0.363, 0.77],
      [0.384, 0.43],
      [0.39, 0.08],
      [0.49, 0.01],
      [0.61, 0.1],
      [0.655, 0.54],
      [0.671, 0.12],
      [0.7, 0.27],
      [0.74, 0.93],
      [0.754, 0.23],
      [1, 0.12],
    ])
      shine.addColorStop(x, 'rgba(224,255,255,' + a + ')');
    p.fillStyle = shine;
    p.fillRect(0, 0, w, h);
    p.fillStyle = '#ffffffc0';
    for (let i = 0; i < 14; i++) p.fillRect(655, 28 + i * 15, i % 3 ? 13 : 25, 2);
    for (const y of [0, 7, h - 11, h - 3]) p.fillRect(0, y, w, 3);
  });
}

function counter() {
  return texture(1024, 512, (p, w, h) => {
    const grad = p.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#153044');
    grad.addColorStop(0.35, '#386271');
    grad.addColorStop(1, '#112f43');
    p.fillStyle = grad;
    p.fillRect(0, 0, w, h);
    let n = 7;
    p.fillStyle = '#caeff519';
    for (let i = 0; i < 38500; i++) {
      n = (n * 16807) % 2147483647;
      p.fillRect(n % w, Math.floor(n / w) % h, 1, 1);
    }
    p.strokeStyle = '#b7f9ff13';
    for (let i = 0; i < w; i += 48) {
      p.beginPath();
      p.moveTo(i, 0);
      p.lineTo(i, h);
      p.moveTo(0, i);
      p.lineTo(w, i);
      p.stroke();
    }
  });
}

export function mountCpsBench(host, { onPick, onFallback } = {}) {
  const canvas = document.createElement('canvas');
  let renderer;
  try {
    const context = canvas.getContext('webgl2', { antialias: true, alpha: false });
    if (!context) return null;
    renderer = new T.WebGLRenderer({ canvas, context, antialias: true });
  } catch {
    return null;
  }
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-4, 4, 2, -2, 0.1, 60);
  const frame = document.createElement('div');
  frame.style.cssText = 'width:100%;height:100%;position:relative;overflow:hidden;isolation:isolate';
  canvas.style.cssText = 'display:block;width:100%;height:100%;touch-action:pan-y;user-select:none';
  canvas.setAttribute('aria-hidden', 'true');
  frame.append(canvas);
  host.append(frame);
  scene.background = new T.Color('#2c5868');
  const dot = document.createElement('div');
  dot.style.cssText =
    'position:absolute;pointer-events:none;filter:drop-shadow(0 2px 2px #10273788);transform:translate(-50%,-100%);line-height:0';
  dot.innerHTML =
    '<svg viewBox="0 0 48 43" width="100%" aria-hidden="true"><path d="M18 4h12v13h11L24 37 7 17h11Z" fill="#ff922b" stroke="#fff9e9" stroke-width="5" stroke-linejoin="round"/></svg>';
  frame.append(dot);
  const solids = new Map(),
    shapes = new Map();
  const shape = (key, make) => {
    if (!shapes.has(key)) shapes.set(key, make());
    return shapes.get(key);
  };
  const block = shape('box', softBlock);
  const cyl = shape('cyl', () => new T.CylinderGeometry(1, 1, 1, 56));
  const wall = shape('wall', () => new T.CylinderGeometry(1, 1, 1, 64, 1, true));
  const panel = shape('plane', () => new T.PlaneGeometry(1, 1));
  const shade = texture(128, 128, p => {
    const g = p.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, '#001e32d6');
    g.addColorStop(0.48, '#00182a83');
    g.addColorStop(1, '#00182800');
    p.fillStyle = g;
    p.fillRect(0, 0, 128, 128);
  });
  const floor = counter(),
    glass = glassSkin();
  const solid = color => {
    const key = color.isColor ? color.getHex() : color;
    if (!solids.has(key)) solids.set(key, new T.MeshStandardMaterial({ color, roughness: 0.34, metalness: 0.12 }));
    return solids.get(key);
  };
  const used = new Set();
  function flat(properties) {
    const mat = new T.MeshBasicMaterial(properties);
    used.add(mat);
    return mat;
  }
  function part(parent, geometry, material, x, y, z, w = 1, h = 1, d = 1) {
    const mesh = new T.Mesh(geometry, material.isMaterial ? material : solid(material));
    mesh.scale.set(w, h, d);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }
  const box = (g, m, ...args) => part(g, block, m, ...args);
  const drum = (g, m, x, y, z, r, h) => part(g, cyl, m, x, y, z, r, h, r);
  const rim = (g, m, x, y, z, r, t = 0.025) => {
    const tube = shape('rim' + t, () => new T.TorusGeometry(1, t, 10, 64));
    const band = part(g, tube, m, x, y, z, r, r, r);
    band.rotation.x = -Math.PI / 2;
    return band;
  };
  function shadow(g, x, y, z, w, d) {
    const mesh = part(g, panel, flat({ map: shade, transparent: true, depthWrite: false }), x, y, z, w, d);
    mesh.rotation.x = -Math.PI / 2;
    mesh.renderOrder = -3;
  }
  function clear() {
    for (const m of used) {
      if (m.map && m.map !== shade && m.map !== glass && m.map !== floor) m.map.dispose();
      m.dispose();
    }
    used.clear();
    scene.clear();
  }
  let state,
    slide,
    home,
    targets = [],
    width = 0,
    height = 0,
    disposed = false,
    drag = null,
    release = null,
    anim = null,
    raf = 0;
  const origin = new T.Vector3();
  const draw = () => {
    if (!disposed) renderer.render(scene, camera);
  };
  function dressing(span) {
    scene.add(new T.HemisphereLight(0xefffff, 0xa7bfcd, 1.82));
    const sun = new T.DirectionalLight(0xffeed6, 2.05);
    sun.position.set(-4, 7, 5);
    scene.add(sun);
    const back = new T.DirectionalLight(0xa5f1ff, 2.4);
    back.position.set(4, 6, -5);
    scene.add(back);
    const top = part(scene, panel, flat({ map: floor }), 0, -0.14, 1, 21, 12);
    top.rotation.x = -Math.PI / 2;
    box(scene, '#204958', 0, 1.6, -3.46, 30, 4, 0.1);
    for (let i = -8; i <= 8; i++) box(scene, '#346776', i * 1.49, 1.38, -3.35, 1.472, 2.72, 0.1);
    box(scene, ink, 0, 0.12, -3.23, 30, 0.35, 0.1);
    box(scene, flat({ color: '#5f9da2' }), 0, 0.32, -3.19, 30, 0.021, 0.08);
    box(scene, '#1e4658', 0, 1.45, -3.2, 30, 0.026, 0.1);
    // Instrument silhouettes at the margins leave the working area open.
    const x = span / 2 + 0.43;
    for (let i = 0; i < 3; i++) {
      const a = -x - i * 0.83,
        y = 0.87 + 0.26 * (i % 2);
      drum(scene, '#254758', a, y / 2 - 0.12, -2, 0.39, y);
      drum(scene, '#295569', a, y - 0.09, -2, 0.24, 0.18);
      drum(scene, teal, a, y + 0.04, -2, 0.267, 0.13);
      rim(scene, '#75a0a5', a, y + 0.084, -2, 0.263, 0.047);
      shadow(scene, a, -0.13, -2, 1.73, 1.45);
      for (let j = 0; j < 3; j++) box(scene, '#254758', a, 0.373 - j * 0.064, -1.599, 0.38 - j * 0.047, 0.023, 0.012);
      drum(scene, '#5d8591', a, 0.34, -2, 0.394, 0.32);
      drum(scene, '#416672', a, 0.43, -2, 0.398, 0.04);
    }
    for (let i = 0; i < 6; i++) {
      const a = x + i * 0.32;
      drum(scene, '#538692', a, 0.52, -2, 0.114, 1.3);
      drum(scene, '#7ca9b1', a, 0.88, -2, 0.116, 0.29);
      drum(scene, i % 2 ? teal : '#30526b', a, 1.18, -2, 0.139, 0.2);
    }
    for (const y of [0.12, 0.61]) box(scene, '#254859', x + 0.79, y, -2, 2.1, 0.115, 0.61);
    for (const a of [x - 0.21, x + 1.78]) box(scene, ink, a, 0.25, -2, 0.07, 0.75, 0.59);
    shadow(scene, 0.1, -0.13, 0.17, span * 1.37, 3.6);
    box(scene, ink, 0, -0.023, 0, span + 0.05, 0.2, 2.34);
    box(scene, steel, 0, 0.08, 0, span, 0.074, 2.29);
    box(scene, '#8aafba', 0, 0.115, 0, span - 0.11, 0.028, 2.13);
    box(scene, '#12394c', 0, -0.012, 1.165, span - 0.1, 0.12, 0.025);
    for (let i = 0; i < 19; i++)
      box(scene, steel, -0.67 + i * 0.075, -0.008, 1.181, 0.012, i % 3 ? 0.035 : 0.071, 0.014);
  }
  function jar(g, item) {
    const liquid = new T.Color(item.color || '#66c8dd');
    const gleam = flat({ color: '#e4fcff' });
    drum(g, '#80bfc8', 0, 0.126, 0, 0.685, 0.08);
    drum(g, liquid.clone().multiplyScalar(0.7), 0, 0.194, 0, 0.654, 0.091);
    drum(g, liquid, 0, 0.69, 0, 0.654, 0.94);
    drum(g, liquid.clone().lerp(new T.Color('#f2ffff'), 0.15).multiplyScalar(0.8), 0, 1.16, 0, 0.658, 0.024);
    for (const [start, arc, r] of [
      [0.16, 0.64, 0.55],
      [0.88, 0.15, 0.55],
      [3.71, 1.17, 0.62],
    ]) {
      const line = shape('glint' + start, () => new T.RingGeometry(r - 0.015, r, 28, 1, start, arc));
      part(g, line, gleam, 0, 1.176, 0).rotation.x = -Math.PI / 2;
    }
    rim(g, gleam, 0, 1.175, 0, 0.645, 0.012);
    const surface = part(
      g,
      wall,
      flat({ map: glass, transparent: true, depthWrite: false }),
      0,
      0.87,
      0,
      0.705,
      1.46,
      0.705
    );
    surface.rotation.y = Math.PI;
    surface.renderOrder = 2;
    for (const y of [0.123, 0.207, 1.483, 1.585]) rim(g, '#b6e3eb', 0, y, 0, 0.692, 0.045);
    for (const y of [0.23, 1.5, 1.606]) rim(g, gleam, 0, y, 0, 0.695, 0.012);
    if (item.kind === 'heat') {
      drum(g, ink, 0, 0.27, 0, 0.764, 0.3);
      drum(g, brass, 0, 0.395, 0, 0.771, 0.048);
      box(g, teal, 0, 0.27, 0.76, 0.47, 0.163, 0.03);
      for (let i = 0; i < 3; i++) box(g, flat({ color: '#ffdb8e' }), (i - 1) * 0.115, 0.27, 0.785, 0.06, 0.085, 0.012);
    }
  }
  function accessory(g, item) {
    const drying = item.kind === 'dry';
    box(g, teal, 0, 0.23, 0, 1.32, 0.28, 1.21);
    box(g, steel, 0, 0.38, 0, 1.38, 0.1, 1.25);
    if (drying) {
      for (let i = -2; i <= 2; i++) {
        box(g, ink, i * 0.26, 0.72, -0.34, 0.085, 0.64, 0.085);
        box(g, '#3c9fa6', i * 0.26, 1.046, -0.34, 0.092, 0.07, 0.092);
      }
      for (let i = -3; i <= 3; i++) box(g, ink, i * 0.14, 0.44, 0.15, 0.041, 0.03, 0.48);
    } else {
      box(g, '#24556b', 0, 0.755, 0, 1.26, 0.65, 1.08);
      for (let i = 0; i < 6; i++) {
        box(g, i % 2 ? '#9bcfdc' : '#c9f8f6', 0, 1.09 + i * 0.044, 0.02, 0.9, 0.034, 0.8);
      }
      box(g, '#ecffff', 0, 1.35, 0.016, 0.86, 0.033, 0.75).rotation.y = 0.2;
    }
  }
  function rack(g) {
    box(g, ink, 0, 0.18, 0, 1.21, 0.36, 1.16);
    box(g, teal, 0, 0.352, 0, 1.17, 0.07, 1.15);
    box(g, '#83d4ce', 0, 0.22, 0.584, 0.62, 0.045, 0.026);
    for (let i = 0; i < 3; i++) box(g, '#092b3b', 0, 0.39, i * 0.28 - 0.28, 0.93, 0.04, 0.115);
    for (const x of [-0.507, 0.507]) {
      box(g, steel, x, 0.63, 0.055, 0.086, 0.6, 0.55);
      box(g, ink, x, 0.93, 0.055, 0.103, 0.08, 0.57);
    }
    slide = new T.Group();
    scene.add(slide);
    home = g.position.clone().add(new T.Vector3(0, 1.2, 0.1));
    slide.position.copy(home);
    const pane = box(slide, flat({ color: '#a1dfef', opacity: 0.46, transparent: true }), 0, 0, 0, 0.82, 1.68, 0.055);
    pane.renderOrder = 7;
    const face = part(
      slide,
      panel,
      flat({ map: specimen(state.route, state.step), transparent: true }),
      0,
      0,
      0.035,
      0.82,
      1.68
    );
    face.renderOrder = 8;
    slide.rotation.x = -0.13;
  }

  function projected(pos) {
    const v = pos.clone().project(camera);
    return { x: ((v.x + 1) * width) / 2, y: ((1 - v.y) * height) / 2 };
  }
  function resize() {
    if (disposed || !state) return;
    width = frame.clientWidth || 1;
    height = frame.clientHeight || 1;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    const aspect = width / height;
    const range = Math.max(3.56, (1.95 + targets.length * 1.85) / aspect);
    camera.left = (-range * aspect) / 2;
    camera.right = -camera.left;
    camera.top = range / 2;
    camera.bottom = -camera.top;
    camera.position.set(0, 8.7, 16);
    camera.lookAt(0, 0.93, 0);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    const active = targets[state.active];
    dot.hidden = !!state.completed || !active;
    if (!dot.hidden) {
      const pos = projected(new T.Vector3(active.x, active.top + 0.13, 0));
      dot.style.width = Math.max(24, Math.min(60, (0.54 * height) / range)) + 'px';
      dot.style.left = pos.x + 'px';
      dot.style.top = pos.y + 'px';
    }
    draw();
  }
  function update(next) {
    if (disposed) return;
    release = null;
    reset();
    state = next;
    clear();
    const n = state.items.length,
      span = 1.55 + n * 1.85;
    dressing(span);
    const holder = new T.Group();
    scene.add(holder);
    holder.position.set(0.8 - span / 2, 0.14, 0);
    shadow(holder, 0, 0, 0.05, 1.88, 1.82);
    rack(holder);
    targets = state.items.map((item, i) => {
      const g = new T.Group();
      scene.add(g);
      const x = 1.55 + 0.925 + i * 1.85 - span / 2;
      g.position.set(x, 0.14, 0);
      const focus = !state.completed && state.active === i;
      const done = state.completed || i < state.active;
      const isJar = item.kind !== 'dry' && item.kind !== 'cover' && item.kind !== 'slide';
      shadow(g, 0.02, 0, 0.04, 2.06, 2.25);
      const halo = flat({ color: focus ? '#ff9224' : done ? '#066958' : '#527780' });
      rim(g, halo, 0, 0.021, 0, 0.855, 0.064);
      if (focus) rim(g, flat({ color: '#ffeda8' }), 0, 0.052, 0, 0.861, 0.027);
      if (isJar) jar(g, item);
      else accessory(g, item);
      const name = part(g, panel, flat({ map: nameplate(item, done), transparent: true }), 0, 0.86, 0.783, 1.34, 0.586);
      name.rotation.x = -0.31;
      name.renderOrder = 4;
      if (done) {
        const m = flat({ color: '#effff7' });
        drum(g, '#167962', 0, 1.25, 0.8, 0.148, 0.035).rotation.x = Math.PI / 2;
        box(g, m, -0.04, 1.227, 0.826, 0.09, 0.031, 0.01).rotation.z = -0.8;
        box(g, m, 0.032, 1.251, 0.826, 0.162, 0.031, 0.01).rotation.z = 0.8;
      }
      return { x, halo, top: isJar ? 1.84 : 1.51, isJar };
    });
    resize();
  }

  function xy(event) {
    const r = canvas.getBoundingClientRect();
    return { x: event.clientX - r.left, y: event.clientY - r.top };
  }
  function hit(point) {
    // Each generous target extends to the midpoint between neighboring jars.
    const unit = height / (2 * camera.top);
    return targets.findIndex(({ x }) => {
      const p = projected(origin.set(x, 1, 0));
      return Math.abs(point.x - p.x) < unit * 0.925 && point.y > p.y - unit * 1.65 && point.y < p.y + unit * 1.45;
    });
  }
  function overSlide(point) {
    const p = projected(home);
    const unit = height / (2 * camera.top);
    return Math.abs(point.x - p.x) < unit * 0.73 && Math.abs(point.y - p.y) < unit * 1.15;
  }
  function down(e) {
    if (!state || anim || drag || !e.isPrimary || e.button !== 0 || state.completed) return;
    const p = xy(e);
    const source = overSlide(p);
    const index = hit(p);
    if (!source && index < 0) return;
    canvas.setPointerCapture(e.pointerId);
    drag = { source, index, start: p, id: e.pointerId };
  }
  function move(e) {
    if (!state || anim || state.completed) return;
    const p = xy(e);
    canvas.style.cursor = drag?.source ? 'grabbing' : overSlide(p) ? 'grab' : hit(p) >= 0 ? 'pointer' : 'default';
    if (drag?.id !== e.pointerId || !drag.source) return;
    const scale = (2 * camera.top) / height;
    slide.position.set(home.x + (p.x - drag.start.x) * scale, home.y + 0.34 - (p.y - drag.start.y) * scale, 1.12);
    draw();
  }
  function up(e) {
    if (!drag || e.pointerId !== drag.id) return;
    const p = xy(e),
      i = hit(p),
      d = drag;
    const accepted = e.type === 'pointerup' && i >= 0 && (d.source || d.index === i);
    release = accepted && d.source ? slide.position.clone() : null;
    reset();
    if (accepted) onPick?.(i);
    release = null;
  }
  function reset() {
    if (drag && canvas.hasPointerCapture(drag.id)) canvas.releasePointerCapture(drag.id);
    drag = null;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    if (anim) {
      anim();
      anim = null;
    }
    if (slide) {
      slide.position.copy(home);
      slide.rotation.set(-0.13, 0, 0);
      draw();
    }
    canvas.style.cursor = 'default';
  }
  function play(index) {
    const target = targets[index];
    if (disposed || !target || state.reduced) return Promise.resolve();
    reset();
    dot.hidden = true;
    const from = release || home;
    const twice = state.step === 9 && index === 0;
    const start = performance.now();
    return new Promise(resolve => {
      anim = resolve;
      function tick(now) {
        const t = clamp((now - start) / (twice ? 930 : 850));
        // Lift the section clear of the rack and center it over the vessel before lowering it.
        const outbound = ease((t - 0.02) / 0.25),
          inbound = ease((t - 0.73) / 0.25);
        const travel = outbound - inbound;
        const lift = ease(t / 0.18) - ease((t - 0.82) / 0.18);
        const dip = twice
          ? ease((t - 0.26) / 0.1) - ease((t - 0.38) / 0.1) + ease((t - 0.52) / 0.1) - ease((t - 0.64) / 0.1)
          : ease((t - 0.28) / 0.17) - ease((t - 0.55) / 0.17);
        slide.position.set(
          from.x + (target.x - from.x) * outbound + (home.x - target.x) * inbound,
          home.y + (from.y - home.y) * (1 - ease(t / 0.18)) + lift * 0.77 - dip * (target.isJar ? 1.02 : 0.49),
          from.z * (1 - outbound) + home.z * inbound
        );
        slide.rotation.x = -0.13 * (1 - travel) - (target.isJar ? 0 : 1.4 * dip);
        slide.rotation.z = -0.12 * Math.sin(t * TAU) * lift;
        target.halo.color.set(dip > 0.55 ? '#76ffdb' : '#ff9224');
        draw();
        if (t < 1) raf = requestAnimationFrame(tick);
        else {
          dot.hidden = state.completed;
          reset();
        }
      }
      raf = requestAnimationFrame(tick);
    });
  }
  function lost(e) {
    e.preventDefault();
    if (disposed) return;
    destroy();
    onFallback?.();
  }
  const watch = new ResizeObserver(resize);
  watch.observe(frame);
  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('webglcontextlost', lost);
  function destroy() {
    if (disposed) return;
    disposed = true;
    reset();
    watch.disconnect();
    canvas.removeEventListener('webglcontextlost', lost);
    canvas.removeEventListener('pointerdown', down);
    canvas.removeEventListener('pointermove', move);
    canvas.removeEventListener('pointerup', up);
    canvas.removeEventListener('pointercancel', up);
    clear();
    for (const resource of [...solids.values(), ...shapes.values(), shade, glass, floor]) resource.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    frame.remove();
  }
  return { update, play, destroy };
}
