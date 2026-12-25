// The five instruments of the module "Clean signals" (adc, alias, filter, robust, clouds): their numbers
// against independent calculations, their tasks, their drawings at five widths and their validator.
// scripts/fixtures/neuro-instruments-clean.py made the reference numbers.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { JSDOM } = require('jsdom');

const base = fs.readFileSync('neuro-instruments.js', 'utf8'),
  own = base.slice(base.indexOf('/* ---------- Clean signals:'), base.indexOf('/* ---------- Trained decoders:')),
  examples = JSON.parse(fs.readFileSync('scripts/fixtures/neuro-instruments-clean.json', 'utf8'));
const escapes = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
globalThis.esc = text => String(text ?? '').replace(/[&<>"']/g, sign => escapes[sign]);
vm.runInThisContext(base, { filename: 'neuro-instruments.js' });
const get = name => vm.runInThisContext(name);

const KINDS = ['adc', 'alias', 'filter', 'robust', 'clouds'],
  USES = ['lab', 'lesson'],
  WIDTHS = [240, 320, 390, 520, 560, 760], // the engine draws every plot at 560 first
  sim = { id: 'test' };
const cases = KINDS.flatMap(kind => USES.map(use => ({ kind, use, spec: examples[kind][use] })));
const each = (name, run) => cases.forEach(item => test(`${item.kind} ${item.use}: ${name}`, t => run(item, t)));
const tools = new Map(cases.map(({ spec }) => [spec, get('neuroBenchTool')(sim, spec)]));
const toolOf = spec => tools.get(spec) || get('neuroBenchTool')(sim, spec);
const startOf = tool => Object.fromEntries(tool.controls(true).map(control => [control.key, control.value]));
const factsAt = (spec, set = {}) => {
  const tool = toolOf(spec),
    state = { ...startOf(tool), ...set };
  return { ...tool.facts(state, tool.compute(state)) };
};
const met = (spec, set) => get('neuroBenchMet')(factsAt(spec, set), spec.goal);
const stepsOf = control =>
  control.toggle
    ? [0, 1]
    : Array.from({ length: Math.round((control.max - control.min) / control.step) + 1 }, (_, i) =>
        Number((control.min + i * control.step).toFixed(6))
      );
const settings = (tool, pick) =>
  tool
    .controls(true)
    .reduce((all, control) => all.flatMap(set => pick(control).map(value => ({ ...set, [control.key]: value }))), [{}]);
const near = (value, wanted, off, what) =>
  assert.ok(Math.abs(value - wanted) <= off, `${what}: ${value} instead of ${wanted}`);

/* ---------- The numbers ---------- */

test('adc: the size of a step', () => {
  // The numbers of the unit: 10 mV cut into 2 ** 10, 2 ** 12 and 2 ** 16 steps, and a spike of 50 µV.
  const spec = structuredClone(examples.adc.lab);
  spec.spikes[1].size = 50;
  for (const [bits, step, steps] of [
    [10, 9.77, 5],
    [12, 2.44, 20],
    [16, 0.153, 328],
  ]) {
    const facts = factsAt(spec, { bits, range: 4 });
    near(facts.step, step, 0.005, `step at ${bits} bits`);
    assert.equal(Math.round(50 / facts.step), steps);
  }
  for (const { spec: example } of cases.filter(item => item.kind === 'adc'))
    for (const set of settings(toolOf(example), stepsOf)) {
      const facts = factsAt(example, set),
        range = example.range.values[set.range];
      assert.equal(facts.range, range);
      near(facts.step, (range * 1000) / 2 ** set.bits, 1e-12, 'step');
      near(facts.stepsPerSpike, example.spikes[example.look].size / facts.step, 0.05, 'steps per spike');
      near(facts.rate, (example.channels * example.rateHz * set.bits) / 8 / 1e6, 1e-12, 'data per second');
    }
});

test('adc: clipped samples as counted by the Python reference', () => {
  const wanted = { lab: [12460, 9541, 3313, 1805, 0, 0], lesson: [5838, 3677, 813, 0, 0, 0] };
  for (const use of USES)
    assert.deepEqual(
      wanted[use].map((_, range) => factsAt(examples.adc[use], { range }).clipped),
      wanted[use]
    );
});

test('adc: the stairs in the close-up are true multiples of the step', () => {
  const spec = examples.adc.lab,
    tool = toolOf(spec),
    state = { bits: 8, range: 4 },
    step = 39.0625;
  const svg = tool.draw(state, tool.compute(state), { W: 760, H: tool.height(760) }, true).svg,
    stairs = [...svg.matchAll(/class="neuro-fig-line" points="([^"]+)"/g)].at(-1)[1],
    truth = [...svg.matchAll(/class="neuro-fig-compare nx-live-other" points="([^"]+)"/g)].at(-1)[1];
  const heights = text => text.split(' ').map(point => Number(point.split(',')[1]));
  // The deepest point of the true curve and its first point are known: the scale follows from them.
  const pulse = ms => 1.0055 * (0.3 * Math.exp(-(((ms - 0.5) / 0.25) ** 2)) - Math.exp(-((ms / 0.15) ** 2)));
  const wave = time => 1000 * Math.sin(2 * Math.PI * (3 * time + 0.3));
  const volts = Array.from({ length: 61 }, (_, n) => {
    const time = (Math.round((0.2 - 0.0007) * 30000) + n) / 30000;
    return wave(time) + 70 * pulse((time - 0.2) * 1000);
  });
  const drawn = heights(truth),
    deepest = volts.indexOf(Math.min(...volts)),
    scale = (drawn[deepest] - drawn[0]) / (volts[0] - volts[deepest]);
  heights(stairs).forEach((y, i) => {
    const stored = Math.round(volts[Math.floor(i / 2)] / step) * step;
    near(y, drawn[0] + (volts[0] - stored) * scale, 0.25, `stair ${i}`);
  });
});

test('alias: the seen wave passes through every sample and is the only one that slow', () => {
  const at = (wave, time) => wave.size * Math.sin(2 * Math.PI * (wave.hz * time + wave.turn));
  for (const { spec } of cases.filter(item => item.kind === 'alias')) {
    const tool = toolOf(spec);
    for (const set of settings(tool, stepsOf)) {
      const { hz, rate } = set,
        facts = factsAt(spec, set),
        { real, seen, times } = tool.compute(set);
      // The nearest multiple of the rate, found by trying them all.
      const wanted = Math.min(...Array.from({ length: 12 }, (_, i) => Math.abs(hz - i * rate)));
      assert.equal(facts.apparent, wanted);
      assert.equal(facts.apparent, Math.min(hz % rate, rate - (hz % rate)));
      assert.ok(facts.apparent <= rate / 2);
      assert.equal(facts.fooled, rate > 2 * hz ? 0 : 1);
      if (!facts.fooled) assert.equal(facts.apparent, hz);
      for (const time of times) near(at(seen, time), at(real, time), 1e-9, `${hz} Hz at ${rate}`);
    }
  }
  const alias = (hz, rate) => factsAt(examples.alias.lab, { hz, rate }).apparent;
  assert.deepEqual([alias(90, 100), alias(90, 80), alias(60, 50), alias(100, 50)], [10, 10, 10, 0]);
  // Exactly two samples per cycle: right speed, wrong size.
  near(
    Math.abs(toolOf(examples.alias.lab).compute({ hz: 90, rate: 180 }).seen.size),
    50 * Math.sin(0.1 * Math.PI),
    1e-9,
    'size'
  );
});

test('alias: both drawn curves run through every dot', () => {
  for (const { spec } of cases.filter(item => item.kind === 'alias')) {
    const tool = toolOf(spec),
      geom = { W: 610, H: tool.height(610) };
    settings(tool, stepsOf).forEach((set, i) => {
      if (i % 5) return;
      const { svg } = tool.draw(set, tool.compute(set), geom, true),
        dots = [...svg.matchAll(/<circle class="neuro-fig-dot is-on" cx="([^"]+)" cy="([^"]+)"/g)].map(m => [
          +m[1],
          +m[2],
        ]);
      for (const cls of ['nx-live-probe', 'neuro-fig-line']) {
        const numbers = svg
            .match(new RegExp(`class="${cls}" d="(M[^"]+)"`))[1]
            .match(/-?[\d.]+/g)
            .map(Number),
          points = numbers.flatMap((x, n) => (n % 2 ? [] : [[x, numbers[n + 1]]]));
        // M start C control control end S control end S ...: the first control of an S mirrors the last one.
        let [from, first] = points,
          left = [...dots];
        for (let n = 2; n < points.length; n += 2) {
          const [second, to] = [points[n], points[n + 1]],
            here = left.filter(([x]) => x <= to[0] + 0.06);
          for (const [x, y] of here) {
            const u = (x - from[0]) / (to[0] - from[0]),
              v = 1 - u;
            const drawn = v ** 3 * from[1] + 3 * v * v * u * first[1] + 3 * v * u * u * second[1] + u ** 3 * to[1];
            near(drawn, y, 1, `${cls} at ${JSON.stringify(set)}`);
          }
          left = left.slice(here.length);
          [from, first] = [to, [2 * to[0] - second[0], 2 * to[1] - second[1]]];
        }
        assert.equal(left.length, 0);
      }
    });
  }
});

// [low, high, future, spike %, hum %, drift %, delay ms, bump after, bump before (µV)], from scipy.signal.lfilter.
const FILTER = {
  lab: [
    [0, 10000, 0, 100, 100, 100, 0, 27.1, 0],
    [60, 10000, 0, 90.39, 48.62, 0.43, -0.005, 34.91, 0],
    [100, 10000, 0, 84.5, 25.14, 0.15, -0.008, 37.6, 0],
    [150, 10000, 0, 77.66, 12.9, 0.07, -0.012, 39.89, 0],
    [200, 10000, 0, 71.36, 7.62, 0.04, -0.015, 40.63, 0],
    [300, 10000, 0, 60.22, 3.46, 0.02, -0.021, 41.47, 0],
    [200, 5000, 0, 65.99, 7.62, 0.04, 0.002, 39.91, 0],
    [300, 2000, 0, 39.45, 3.45, 0.02, 0.038, 32.1, 0],
    [0, 500, 0, 22.82, 97.91, 100.04, 0.245, 1.07, 0],
    [60, 10000, 1, 92.98, 24.07, 0, 0, 27.95, 2.64],
    [200, 10000, 1, 76.57, 0.6, 0, 0.001, 25.41, 7.26],
    [300, 3000, 1, 40.74, 0.12, 0, -0.001, 18.12, 6.36],
  ],
  lesson: [
    [0, 5, 0, 56.9, 0.7, 96.05, 42.511, 14.03, 0],
    [0, 10, 0, 78.91, 2.73, 98.43, 25.302, 21.11, 0],
    [0, 20, 0, 92.34, 10.12, 99.34, 13.781, 23.36, 0],
    [0, 30, 0, 96.22, 20.24, 99.59, 9.23, 23.78, 0],
    [0.5, 20, 0, 75.12, 10.09, 17.8, 9.637, 36.39, 0],
    [2, 500, 0, 50.2, 98.64, 3.35, -10.99, 41.76, 0],
    [0, 20, 1, 85.96, 1.02, 99.92, -0.237, 22.67, 0],
    [0.5, 10, 1, 56.41, 0.07, 15.09, -0.786, 21.08, 4.51],
  ],
};
const share = value => (value < 9.95 ? Math.round(value * 10) / 10 : Math.round(value));

for (const use of USES)
  test(`filter ${use}: height, hum, drift, delay and bumps as in SciPy`, () => {
    const spec = examples.filter[use],
      tool = toolOf(spec),
      digits = use === 'lab' ? 10 : 1;
    for (const [low, high, future, spike, hum, drift, delay, after, before] of FILTER[use]) {
      const state = { low: spec.low.values.indexOf(low), high: spec.high.values.indexOf(high), future },
        result = tool.compute(state),
        facts = tool.facts(state, result),
        name = `${low} to ${high} Hz${future ? ' with later samples' : ''}`;
      near(facts.spike, share(spike), 0.051, `event left, ${name}`);
      near(facts.hum, share(hum), 0.101, `hum left, ${name}`);
      near(facts.drift, share(drift), 0.101, `drift left, ${name}`);
      near(facts.delay, Math.round(delay * digits) / digits, 1e-9, `delay, ${name}`);
      near(result.shape.after, after, 0.02, `bump after, ${name}`);
      near(result.shape.before, before, 0.02, `bump before, ${name}`);
      near(result.shape.depth, (spike / 100) * spec.event.size, 0.02 * spec.event.size, `depth, ${name}`);
    }
  });

test('filter: the hum that is left agrees with the formula of the filter', () => {
  // One leaky average answers a wave of frequency f with a / |1 - (1 - a) × exp(-iw)|, w = 2 × pi × f / rate.
  // What is left after subtracting it is (1 - a) × |1 - exp(-iw)| / |1 - (1 - a) × exp(-iw)|.
  for (const use of USES) {
    const spec = examples.filter[use],
      rate = spec.rateHz,
      w = (2 * Math.PI * spec.hum.hz) / rate,
      size = q => Math.hypot(1 - q * Math.cos(w), q * Math.sin(w));
    for (const set of settings(toolOf(spec), stepsOf)) {
      const low = spec.low.values[set.low],
        high = spec.high.values[set.high],
        q = edge => Math.exp((-2 * Math.PI * edge) / rate);
      let left = 1;
      if (low) left *= ((q(low) * size(1)) / size(q(low))) ** 2;
      if (high < rate / 2) left *= ((1 - q(high)) / size(q(high))) ** 2;
      if (set.future) left *= left;
      const { hum } = factsAt(spec, set);
      // The measured value is an RMS over a stretch that need not hold whole cycles.
      near(hum, 100 * left, Math.max(0.12, 3 * left), `${low} to ${high} Hz`);
    }
  }
});

test('filter: the event has the promised width and depth', () => {
  const pulse = get('neuroBenchCleanPulse');
  for (const width of [0.2, 0.245, 60]) {
    const ms = Array.from({ length: 40001 }, (_, n) => (n / 20000 - 1) * width),
      deep = ms.map(at => -pulse(at, width)),
      top = Math.max(...deep),
      wide = ms.filter((_, n) => deep[n] >= top / 2);
    near(top, 1, 0.0005, 'depth');
    near((wide.at(-1) - wide[0]) / width, 1, 0.002, `width ${width}`);
  }
});

// [busy, noise measure, estimate, found/false alarms for every k], from the Python reference.
const ROBUST = {
  lab: [
    [0, 0, 9.4245, '5/5 5/1 5/0 5/0 5/0 3/0 2/0 1/0 1/0 0/0 0/0 0/0 0/0'],
    [0, 1, 8.5825, '5/7 5/4 5/0 5/0 5/0 5/0 3/0 2/0 1/0 1/0 0/0 0/0 0/0'],
    [1, 0, 24.3367, '6/0 5/0 5/0 5/0 5/0 5/0 5/0 5/0 5/0 5/0 5/0 5/0 5/0'],
    [1, 1, 9.2435, '10/5 10/1 10/0 10/0 10/0 8/0 8/0 6/0 6/0 5/0 5/0 5/0 5/0'],
  ],
  lesson: [[0, 0, 18.6079, '7/5 7/1 7/0 7/0 3/0 2/0 1/0 1/0 0/0 0/0 0/0']],
};
for (const use of USES)
  test(`robust ${use}: estimates, hits and false alarms as in NumPy`, () => {
    const spec = examples.robust[use],
      steps = stepsOf(spec.k);
    for (const [busy, median, sigma, counts] of ROBUST[use]) {
      const list = steps.map(k => factsAt(spec, { k, busy, median }));
      list.forEach((facts, i) => {
        near(facts.sigma, sigma, 0.0001, 'noise estimate');
        near(facts.threshold, -steps[i] * sigma, 0.001, 'threshold');
        assert.equal(facts.found + facts.missed, spec.spikes.at.length + (busy ? spec.loud.at.length : 0));
      });
      assert.equal(list.map(facts => `${facts.found}/${facts.falseAlarms}`).join(' '), counts);
    }
  });

test('robust: the noise is bell-shaped, and both estimates agree on noise alone', () => {
  const noise = get('neuroBenchCleanNoise')(30000, 10, 2),
    count = noise.length,
    part = sigmas => noise.filter(value => value < -10 * sigmas).length / count,
    sorted = noise.map(Math.abs).sort((a, b) => a - b);
  near(Math.sqrt(noise.reduce((sum, value) => sum + value * value, 0) / count), 10, 0.15, 'size');
  near(sorted[count / 2] / 0.6745, 10, 0.25, 'median / 0.6745');
  // The normal distribution has 15.87 %, 2.275 % and 0.135 % of its values below -1, -2 and -3 sigma.
  near(part(1), 0.1587, 0.006, 'below -1 sigma');
  near(part(2), 0.02275, 0.003, 'below -2 sigma');
  near(part(3), 0.00135, 0.0007, 'below -3 sigma');
});

// [split, tilt, spikes A, short A, spikes B, short B, wrong group], from the Python reference.
const CLOUDS = {
  lab: [
    [110, 0, 36, 4, 22, 1, 14],
    [90, 30, 25, 0, 33, 0, 1],
    [170, 0, 57, 10, 1, 0, 27],
    [100, 45, 25, 0, 33, 0, 1],
    [75, -20, 10, 0, 48, 7, 22],
    [90, 0, 23, 0, 35, 2, 13],
    [120, 60, 28, 2, 30, 0, 4],
  ],
  lesson: [
    [120, 0, 41, 7, 1, 0, 19],
    [75, 0, 15, 0, 27, 1, 7],
    [80, 0, 18, 0, 24, 0, 4],
    [85, 0, 21, 0, 21, 0, 3],
    [90, 0, 23, 0, 19, 0, 3],
    [95, 0, 25, 1, 17, 0, 3],
    [40, 0, 0, 0, 42, 7, 20],
  ],
};
for (const use of USES)
  test(`clouds ${use}: groups, short intervals and wrong spikes as in the Python reference`, () => {
    for (const [split, tilt, countA, shortA, countB, shortB, mixed] of CLOUDS[use])
      assert.deepEqual(factsAt(examples.clouds[use], use === 'lab' ? { split, tilt } : { split }), {
        split,
        tilt,
        countA,
        countB,
        shortA,
        shortB,
        mixed,
      });
  });

test('clouds: no neuron breaks the 2 ms rule by itself, and no two spikes melt into one', () => {
  for (const { spec } of cases.filter(item => item.kind === 'clouds'))
    for (const seed of [0, 1, 9, 24, 50, 100, 200]) {
      const spikes = get('neuroBenchCleanSpikes')({ ...spec, seed });
      assert.equal(spikes.length, spec.cells[0].spikes + spec.cells[1].spikes);
      spikes.forEach((spike, i) => assert.ok(!i || spike.time - spikes[i - 1].time >= 0.6 - 1e-9, `seed ${seed}`));
      for (const who of [0, 1]) {
        const own = spikes.filter(spike => spike.who === who);
        own.forEach((spike, i) => assert.ok(!i || spike.time - own[i - 1].time >= 3 - 1e-9, `seed ${seed}`));
      }
    }
});

test('clouds lab: no cut on one electrode alone keeps the 2 ms rule', () => {
  const spikes = get('neuroBenchCleanSpikes')(examples.clouds.lab),
    fast = group => group.filter((spike, i) => i && spike.time - group[i - 1].time < 2).length;
  for (const key of ['x', 'y'])
    for (const { [key]: cut } of spikes) {
      const groups = [spikes.filter(spike => spike[key] > cut), spikes.filter(spike => spike[key] <= cut)];
      assert.ok(fast(groups[0]) + fast(groups[1]) >= 2, `${key} at ${cut}`);
    }
});

/* ---------- The tasks ---------- */

each('the task is open at the start and `solve` reaches it', ({ spec }) => {
  assert.equal(get('neuroBenchValid')(spec, sim), true);
  assert.equal(met(spec, {}), false);
  assert.equal(met(spec, spec.solve), true);
  const names = Object.keys(factsAt(spec));
  spec.goal.forEach(([fact]) => assert.ok(names.includes(fact), fact));
});

test('the obvious wrong ideas fail', () => {
  const lab = kind => examples[kind].lab,
    all = kind => settings(toolOf(lab(kind)), stepsOf),
    works = kind => all(kind).filter(set => met(lab(kind), set));
  // adc: more bits alone, a wider range alone, or everything at its maximum.
  assert.deepEqual(works('adc'), [{ bits: 12, range: 4 }]);
  // alias: twice the frequency is not enough, and far too fast is not the slowest speed.
  assert.deepEqual(works('alias'), [{ hz: 90, rate: 190 }]);
  assert.equal(factsAt(lab('alias'), { rate: 180 }).apparent, 90);
  // filter: an edge at the hum (60 Hz), the edge from the books (300 Hz), any high edge, later samples.
  assert.deepEqual(works('filter'), [{ low: 5, high: 5, future: 0 }]);
  // robust: no multiple of the standard deviation works while the neighbor fires. In the calm recording it does.
  assert.ok(works('robust').every(set => set.median === 1));
  assert.deepEqual(
    works('robust').map(set => set.k),
    [3, 3.5, 4]
  );
  const calm = set => factsAt(lab('robust'), { ...set, busy: 0 });
  for (const median of [0, 1]) assert.equal(calm({ k: 3.5, median }).missed + calm({ k: 3.5, median }).falseAlarms, 0);
  // clouds: no upright line works, and wherever the rule is kept, few spikes are in the wrong group.
  const clean = all('clouds').filter(set => {
    const { shortA, shortB } = factsAt(lab('clouds'), set);
    return !shortA && !shortB;
  });
  assert.equal(clean.length, 29);
  assert.ok(clean.every(set => set.tilt > 0 && factsAt(lab('clouds'), set).mixed <= 4));
  assert.equal(works('clouds').length, 29);
});

test('the lessons have the solutions that their texts name', () => {
  const works = kind => settings(toolOf(examples[kind].lesson), stepsOf).filter(set => met(examples[kind].lesson, set));
  assert.deepEqual([...new Set(works('adc').map(set => set.range))], [3]);
  assert.deepEqual(
    works('alias').map(set => set.rate),
    [50, 70]
  );
  assert.deepEqual(
    works('filter').map(set => examples.filter.lesson.high.values[set.high]),
    [20]
  );
  assert.deepEqual(
    works('robust').map(set => set.k),
    [3, 3.5]
  );
  assert.deepEqual(
    works('clouds').map(set => set.split),
    [80, 85, 90]
  );
});

test('the numbers in the texts are the numbers that the instruments show', () => {
  const says = (kind, use, ...words) =>
      words.forEach(word => assert.ok(examples[kind][use].done.includes(word), `${kind} ${use}: ${word}`)),
    at = (kind, use, set) => factsAt(examples[kind][use], set);
  // adc: 1 mV and 5 mV in the lesson.
  says('adc', 'lesson', '1.22 µV instead of 0.24 µV', '49 steps instead of 246');
  near(at('adc', 'lesson', { range: 3 }).step, 1.22, 0.005, 'step at 5 mV');
  near(at('adc', 'lesson', { range: 1 }).step, 0.24, 0.005, 'step at 1 mV');
  near(at('adc', 'lesson', { range: 3 }).stepsPerSpike, 49, 0.5, 'steps at 5 mV');
  near(at('adc', 'lesson', { range: 1 }).stepsPerSpike, 246, 0.5, 'steps at 1 mV');
  // alias: the wave that seems to shrink.
  says('alias', 'lab', 'from 50 to 15.5 µV');
  near(Math.abs(toolOf(examples.alias.lab).compute({ hz: 90, rate: 180 }).seen.size), 15.5, 0.05, 'size at 180');
  // filter: three edges in the lab, two in the lesson.
  says('filter', 'lab', '71% of the spike and 7.6% of the hum');
  assert.deepEqual([at('filter', 'lab', { low: 5 }).spike, at('filter', 'lab', { low: 5 }).hum], [71, 7.6]);
  near(at('filter', 'lab', { low: 2 }).hum, 50, 2, 'half of the hum at 60 Hz');
  assert.ok(at('filter', 'lab', { low: 6 }).spike < 70);
  says('filter', 'lesson', '14 ms late', 'a fifth of its height and comes 25 ms late');
  assert.equal(at('filter', 'lesson', { high: 4 }).delay, 14);
  assert.equal(at('filter', 'lesson', { high: 2 }).delay, 25);
  near(at('filter', 'lesson', { high: 2 }).spike, 80, 2, 'height at 10 Hz');
  assert.equal(at('filter', 'lesson', { high: 4, future: 1 }).delay, 0);
  // robust: the estimate with the loud neighbor, twice that, and the median with and without the neighbor.
  says('robust', 'lab', '24 µV instead of 8', '3 to 4 times the noise works with the neighbor and without');
  near(at('robust', 'lab', { median: 0 }).sigma, 24, 0.5, 'standard deviation');
  assert.ok(at('robust', 'lab', { median: 0, k: 2 }).missed > 0);
  for (const k of [3, 3.5, 4])
    for (const busy of [0, 1]) {
      const { missed, falseAlarms } = at('robust', 'lab', { median: 1, k, busy });
      assert.equal(missed + falseAlarms, 0);
    }
  // clouds: between 80 and 90 µV a few spikes are still in the wrong group.
  says('clouds', 'lesson', 'Between 80 and 90 µV');
  for (const split of [80, 85, 90]) assert.ok([3, 4].includes(at('clouds', 'lesson', { split }).mixed));
});

/* ---------- The drawings and the texts ---------- */

// Every text of a drawing with its box. The widths are estimates: 7.3 px per letter for the mono labels,
// 6.6 px for the numbers on the axes.
function textBoxes(svg) {
  const boxes = [],
    shifts = [];
  for (const match of svg.matchAll(/<(\/?)(\w+)([^>]*)>/g)) {
    const [tag, close, name, rest] = match;
    if (name === 'g') {
      const move = rest.match(/translate\(([-\d.]+) ([-\d.]+)\)/);
      if (close) shifts.pop();
      else shifts.push(move ? [Number(move[1]), Number(move[2])] : [0, 0]);
    }
    if (name !== 'text' || close) continue;
    const start = match.index + tag.length,
      text = svg.slice(start, svg.indexOf('</text>', start)).replace(/&\w+;|&#\d+;/g, '*'),
      place = (key, axis) =>
        Number(rest.match(new RegExp(` ${key}="([^"]+)"`))[1]) + shifts.reduce((sum, shift) => sum + shift[axis], 0),
      wide = text.length * (/nx-live-(axis|tag)/.test(rest) ? 7.3 : 6.6),
      anchor = rest.match(/text-anchor="(\w+)"/)?.[1],
      left = place('x', 0) - (anchor === 'end' ? wide : anchor === 'middle' ? wide / 2 : 0),
      y = place('y', 1);
    if (text) boxes.push({ text, left, right: left + wide, top: y - 9, bottom: y + 2 });
  }
  return boxes;
}

each('drawing, readouts and table are complete at every width and every extreme', ({ kind, spec }) => {
  const tool = toolOf(spec),
    ends = control => (control.toggle ? [0, 1] : [...new Set([control.min, control.value, control.max])]),
    list = [...settings(tool, ends), { ...startOf(tool), ...spec.solve }];
  for (const W of WIDTHS)
    for (const set of list)
      for (const full of [false, true]) {
        const H = tool.height(W),
          state = { ...set },
          view = get('neuroBenchView')(tool, state, { W, H }, full),
          where = `${kind} ${W} px ${JSON.stringify(set)}`,
          values = tool
            .controls(full)
            .map(control => (control.toggle ? control.label : control.text(state[control.key])));
        const everything = [view.svg, view.read, view.table, view.say, tool.key(full), ...values].join('\n');
        assert.doesNotMatch(everything, /NaN|undefined|Infinity|null|\[object/, where);
        assert.ok(H > 200 && H < 440, `${where}: height ${H}`);
        // Every line as a list of points: polylines, and the curved paths of the sampling instrument.
        const lines = [
          ...[...view.svg.matchAll(/ points="([^"]*)"/g)].map(m =>
            m[1].split(' ').map(point => point.split(',').map(Number))
          ),
          ...[...view.svg.matchAll(/ d="M([^"]*C[^"]*)"/g)].map(m => {
            const numbers = m[1].match(/-?[\d.]+/g).map(Number);
            return numbers.flatMap((x, n) => (n % 2 ? [] : [[x, numbers[n + 1]]]));
          }),
        ];
        assert.ok(kind === 'clouds' || lines.length > 0, where);
        for (const line of lines) assert.ok(line.length <= 128, `${where}: ${line.length} points in one line`);
        assert.ok((view.svg.match(/<circle/g) || []).length <= 60, `${where}: too many dots`);
        assert.doesNotMatch(view.svg, /clipPath|<svg[^>]*>.*<svg|style=|fill="#|stroke="#/s, where);
        const reads = tool.read(state, tool.compute(state), full);
        assert.ok(reads.length >= 2 && reads.length <= 4, `${where}: ${reads.length} readouts`);
        // Nothing is drawn outside the picture.
        for (const [x, y] of lines.flat()) assert.ok(x >= 0 && x <= W && y >= 0 && y <= H, `${where}: point ${x} ${y}`);
        const boxes = textBoxes(view.svg);
        assert.ok(boxes.length >= 6, `${where}: ${boxes.length} labels`);
        boxes.forEach((a, i) => {
          assert.ok(
            a.left >= -1 && a.right <= W + 1 && a.top >= -1 && a.bottom <= H + 1,
            `${where}: "${a.text}" leaves`
          );
          for (const b of boxes.slice(i + 1))
            assert.ok(
              a.left >= b.right || b.left >= a.right || a.top >= b.bottom || b.top >= a.bottom,
              `${where}: "${a.text}" and "${b.text}" overlap`
            );
        });
      }
});

each('in a page: width, sliders, tick boxes, handle and reset work', async ({ kind, use, spec }) => {
  const { document, Event } = new JSDOM('<main></main>').window,
    page = document.querySelector('main'),
    find = selector => page.querySelector(selector);
  let resize;
  globalThis.ResizeObserver = class {
    constructor(run) {
      resize = run;
    }
    observe() {}
    disconnect() {}
  };
  const id = { id: `page-${kind}-${use}` };
  page.innerHTML = get('neuroBenchMarkup')(id, spec, true);
  get('neuroBenchMount')(page, id, spec, true);
  const plot = find('[data-bench-plot]'),
    won = find('[data-bench-won]'),
    reset = find('[data-bench-reset]'),
    input = key => find(`[data-bench-control="${key}"]`),
    now = key => (input(key).type === 'checkbox' ? Number(input(key).checked) : Number(input(key).value));
  const move = (key, value) => {
    if (input(key).type === 'checkbox') input(key).checked = !!value;
    else input(key).value = value;
    input(key).dispatchEvent(new Event('input', { bubbles: true }));
  };
  const start = startOf(toolOf(spec)),
    atStart = () => Object.entries(start).every(([key, value]) => now(key) === value);
  assert.ok(atStart() && won.hidden && reset.disabled);
  // The page gets narrow: the plot is drawn again at its real width.
  Object.defineProperty(plot, 'clientWidth', { value: 316 });
  resize();
  const H = toolOf(spec).height(316);
  assert.equal(plot.querySelector('svg').getAttribute('viewBox'), `0 0 316 ${H}`);
  // The task, solved with the sliders alone.
  const read = find('[data-bench-read]').textContent;
  for (const [key, value] of Object.entries(spec.solve)) move(key, value);
  await new Promise(resolve => setTimeout(resolve, 750)); // a task counts once the slider rests
  assert.ok(!won.hidden && !reset.disabled);
  assert.equal(won.textContent, spec.done);
  assert.notEqual(find('[data-bench-read]').textContent, read);
  reset.click();
  assert.ok(atStart() && reset.disabled);
  assert.equal(find('[data-bench-read]').textContent, read);
  // The handle on the threshold: the line follows the pointer to the nearest step of the slider.
  const handle = find('[data-bench-grip]');
  assert.equal(!!handle, kind === 'robust');
  if (!handle) return;
  plot.getBoundingClientRect = () => ({ top: 100, height: H });
  const top = () => 100 + (parseFloat(handle.style.top) / 100) * H,
    point = (type, clientY) =>
      handle.dispatchEvent(
        Object.assign(new Event(type, { bubbles: true, cancelable: true }), { clientY, pointerId: 1 })
      );
  const heights = stepsOf(spec.k).map(k => (move('k', k), top()));
  heights.forEach((y, i) => assert.ok(!i || y > heights[i - 1]));
  point('pointerdown', heights.at(-1) + 3);
  heights.forEach((y, i) => {
    point('pointermove', y + 3 + (i % 2 ? 1 : -1));
    assert.equal(now('k'), stepsOf(spec.k)[i]);
  });
  point('pointerup', 0);
  point('pointermove', heights[0]);
  assert.equal(now('k'), spec.k.max);
});

each('one slider step is fast', ({ kind, use, spec }) => {
  const tool = toolOf(spec),
    list = settings(tool, stepsOf),
    geom = { W: 760, H: tool.height(760) },
    step = set => {
      const from = performance.now();
      get('neuroBenchView')(tool, { ...set }, geom, true);
      return performance.now() - from;
    };
  for (let i = 0; i < 40; i++) step(list[i % list.length]);
  const times = Array.from({ length: 200 }, (_, i) => step(list[(i * 7) % list.length])).sort((a, b) => a - b);
  // The fastest quarter counts, so that other programs on the same computer do not decide the result.
  assert.ok(times[50] < 5, `${times[50]} ms`);
});

each('the same setting always gives the same picture', ({ spec }) => {
  const picture = () => get('neuroBenchMarkup')({ id: 'twice' }, spec, true);
  assert.equal(picture(), picture());
});

test('controls: at most three, sliders of up to about 60 positions, names and values that fit on a phone', () => {
  for (const { spec } of cases) {
    const controls = toolOf(spec).controls(true);
    assert.ok(controls.filter(control => !control.toggle).length <= 2 && controls.length <= 3);
    for (const control of controls) assert.ok(stepsOf(control).length <= 61, control.key);
    // Above a slider stand its name and its value. On the smallest phone (a plot of 240 px) that row is
    // 226 px wide. Measured there: 8 px per letter of the name, which can break between words, and 8.4 px
    // per letter of the value, which cannot break.
    for (const control of controls.filter(item => !item.toggle)) {
      const word = Math.max(...control.label.split(' ').map(part => part.length));
      for (const value of stepsOf(control))
        assert.ok(word * 8 + control.text(value).length * 8.4 <= 218, `${control.label}: ${control.text(value)}`);
    }
  }
});

test('the examples explain every field and every fact, in plain words', () => {
  const banned =
    /—|\s–\s|\bUnits? \d|\bdelve|\bcrucial|\bseamless|\bleverag|\bunlock|not just\b|\bin today's\b|\bpowerful\b|\bimportant to\b|\bnote that\b|<[a-z/!]/i;
  const walk = value =>
    typeof value === 'string'
      ? assert.doesNotMatch(value, banned)
      : value && typeof value === 'object' && Object.values(value).forEach(walk);
  walk(examples);
  for (const { kind, spec } of cases) {
    const own = Object.keys(spec).filter(key => !(key in examples.common));
    own.forEach(key => assert.ok(examples[kind].fields[key]?.name, `${kind}: field ${key} is not explained`));
    assert.deepEqual(Object.keys(factsAt(spec)).sort(), Object.keys(examples[kind].facts).sort());
    const tool = toolOf(spec),
      state = startOf(tool);
    [tool.key(true), ...tool.read(state, tool.compute(state), true).flat()].forEach(walk);
    assert.ok(
      tool
        .key(true)
        .split(/[.](?:\s|$)/)
        .filter(Boolean).length <= 2,
      `${kind}: key has more than two sentences`
    );
  }
});

/* ---------- The validator ---------- */

const BROKEN = {
  adc: {
    'no title': spec => delete spec.title,
    'no wave': spec => delete spec.wave,
    'wave without a frequency': spec => delete spec.wave.hz,
    'spikes is not a list': spec => (spec.spikes = 'three'),
    'no spike': spec => (spec.spikes = []),
    'an empty spike': spec => (spec.spikes[0] = null),
    'a spike after the end': spec => (spec.spikes[0].at = 9),
    'look at a missing spike': spec => (spec.look = 7),
    'range is not in the list': spec => (spec.range.value = 3),
    'range list falls': spec => spec.range.values.reverse(),
    'range list missing': spec => (spec.range = { value: 2, min: 1, max: 3, step: 1 }),
    'half bits': spec => (spec.bits.step = 0.5),
    'too many bits': spec => (spec.bits.max = 40),
    'too many samples': spec => (spec.seconds = 1.9),
    'half a channel': spec => (spec.channels = 96.5),
    'a jump in words': spec => (spec.jump = 'big'),
    'rate as text': spec => (spec.rateHz = '30000'),
  },
  alias: {
    'no unit': spec => delete spec.unit,
    'no hz': spec => delete spec.hz,
    'hz is a number': spec => (spec.hz = 90),
    'start outside the slider': spec => (spec.hz.value = 500),
    'rate from zero': spec => Object.assign(spec.rate, { min: 0, value: 0 }),
    'steps of a half': spec => (spec.rate.step = 0.5),
    'no size': spec => (spec.size = 0),
    'no turn': spec => delete spec.turn,
    'plot too long for the wave': spec => (spec.seconds = 0.2),
    'too many dots': spec => (spec.rate.max = 900),
    'no time': spec => (spec.seconds = 0),
    'null instead of a slider': spec => (spec.rate = null),
  },
  filter: {
    'no event': spec => delete spec.event,
    'event without a name': spec => (spec.event.name = ' '),
    'event without times': spec => (spec.event.at = []),
    'time outside the plot': spec => (spec.event.at = [999999]),
    'event narrower than two samples': spec => (spec.event.width = 0.05),
    'no hum': spec => (spec.hum = null),
    'hum faster than the samples can show': spec => (spec.hum.hz = 9000),
    'no drift': spec => delete spec.drift,
    'noise as text': spec => (spec.noise = 'little'),
    'low is a plain slider': spec => (spec.low = { value: 1, min: 0, max: 5, step: 1 }),
    'low start not in the list': spec => (spec.low.value = 77),
    'high edge above half the rate': spec => (spec.high.values = [500, 20000]),
    'high edge at zero': spec => (spec.high.values[0] = 0),
    'edge too slow to settle': spec => (spec.low.values[1] = 0.001),
    'no future': spec => delete spec.future,
    'future as a number': spec => (spec.future.value = 1),
    'too long': spec => (spec.ms = 4000),
  },
  robust: {
    'no spikes': spec => delete spec.spikes,
    'spikes without times': spec => (spec.spikes.at = null),
    'a spike before the start': spec => (spec.spikes.at[0] = -3),
    'spikes that touch': spec => (spec.spikes.at = [10, 11]),
    'loud spike on a quiet one': spec =>
      (spec.loud = { label: 'x', size: 100, at: [spec.spikes.at[0] + 1], value: true }),
    'loud without a label': spec => (spec.loud = { size: 100, at: [30], value: true }),
    'loud start as a number': spec => (spec.loud = { label: 'x', size: 100, at: [30], value: 1 }),
    'median in words': spec => (spec.median = { value: 'yes' }),
    'no noise': spec => (spec.noise = 0),
    'half a seed': spec => (spec.seed = 1.5),
    'seed too large': spec => (spec.seed = 1000),
    'k from zero': spec => (spec.k.min = 0),
    'k missing': spec => (spec.k = undefined),
    'too many samples': spec => (spec.ms = 400),
    'too slow': spec => (spec.rateHz = 100),
  },
  clouds: {
    'one neuron': spec => spec.cells.pop(),
    'empty neurons': spec => (spec.cells = [null, null]),
    'cells is an object': spec => (spec.cells = {}),
    'half a spike': spec => (spec.cells[0].spikes = 20.5),
    'too many dots': spec => (spec.cells[0].spikes = 40),
    'neuron without a place': spec => delete spec.cells[1].y,
    'no time': spec => delete spec.seconds,
    'too short for the spikes': spec => (spec.seconds = 0.05),
    'spread too large': spec => (spec.spread = 2),
    'negative jitter': spec => (spec.jitter = -1),
    'seed as text': spec => (spec.seed = '7'),
    'one axis': spec => (spec.axes = ['Depth']),
    'axes missing': spec => delete spec.axes,
    'no split': spec => delete spec.split,
    'line almost lying down': spec => (spec.tilt = { value: 0, min: -89, max: 89, step: 1 }),
    'tilt is a number': spec => (spec.tilt = 30),
  },
};
each('the validator refuses broken specs without falling over', ({ kind, spec }) => {
  const valid = get('neuroBenchValid'),
    broken = Object.entries(BROKEN[kind]);
  assert.ok(broken.length >= 10);
  for (const [name, damage] of broken) {
    const copy = structuredClone(spec);
    damage(copy);
    assert.equal(valid(copy, sim), false, `${kind}: ${name}`);
  }
  // Every field alone, missing or replaced by nonsense, must not make the validator throw.
  for (const key of Object.keys(spec))
    for (const nonsense of [undefined, null, 0, 'x', [], {}, [null], { value: null }, NaN])
      assert.equal(typeof valid({ ...structuredClone(spec), [key]: nonsense }, sim), 'boolean', `${kind}.${key}`);
});

test('the file only adds functions and registry lines, under names that are free', () => {
  const names = [...own.matchAll(/^function (\w+)/gm)].map(match => match[1]);
  const top = own
    .split('\n')
    .filter(line => /^\S/.test(line) && !/^(\/\/|\/\*|\}|\)|\];?$)/.test(line))
    .map(line =>
      line.replace(/^(function \w+|NEURO_BENCH_KINDS\.\w+ = neuroBench\w+;|NEURO_BENCH_CHECKS\.\w+ = ).*/, '$1')
    );
  assert.ok(
    top.every(line => /^(function |NEURO_BENCH_KINDS\.|NEURO_BENCH_CHECKS\.)/.test(line)),
    top.join('\n')
  );
  assert.equal(new Set(names).size, names.length);
  if (!base.includes('function neuroBenchAdc('))
    names.forEach(name => assert.doesNotMatch(base, new RegExp(`(function|const|let) ${name}\\b`), name));
  assert.doesNotMatch(own, /Math\.random|Date\b|setTimeout|document\.|window\./);
});
