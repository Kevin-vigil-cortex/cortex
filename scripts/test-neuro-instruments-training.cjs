// The five instruments of the module "Trained decoders" (fit, ridge, chance, kalman, sentence): their
// numbers against independent calculations, their tasks, their drawings and their validator.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');
const vm = require('node:vm');

const read = file => fs.readFileSync(file, 'utf8');
const ENGINE = read('neuro-instruments.js');
const MINE = ENGINE.slice(ENGINE.indexOf('/* ---------- Trained decoders:'));
const EXAMPLES = JSON.parse(read('scripts/fixtures/neuro-instruments-training.json'));
const KINDS = ['fit', 'ridge', 'chance', 'kalman', 'sentence'];
const SPECS = KINDS.flatMap(kind => ['lab', 'lesson'].map(which => [`${kind} ${which}`, EXAMPLES[kind][which]]));
const WIDTHS = [240, 320, 390, 520, 760];

// The engine files in one context, loaded as kit/check.mjs does it.
const escape = text =>
  String(text ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('"', '&quot;');
const context = vm.createContext({
  console,
  Date,
  Math,
  JSON,
  URL,
  URLSearchParams,
  Set,
  Map,
  esc: escape,
  StudyStorage: {
    paused: false,
    read: (key, fallback) => fallback,
    watch() {},
    write: () => true,
    sessionFailed() {},
  },
  window: { addEventListener() {} },
  document: { getElementById: () => null },
  fetch: async () => ({ ok: true, json: async () => ({ milestones: [] }) }),
});
for (const file of ['code-evaluator.js', 'neuro-instruments.js', 'neuro.js']) {
  vm.runInContext(read(file), context, { filename: file });
}
const call = (name, ...args) => {
  context.args = args;
  return vm.runInContext(`${name}(...args)`, context);
};

const copy = value => JSON.parse(JSON.stringify(value));
const tool = spec => {
  const made = call('neuroBenchTool', { id: 'test' }, spec);
  assert.ok(made, 'the validator accepts the settings');
  return made;
};
const start = made => Object.fromEntries(made.controls(true).map(control => [control.key, control.value]));
const places = control =>
  control.toggle
    ? [0, 1]
    : Array.from({ length: Math.round((control.max - control.min) / control.step) + 1 }, (_, i) =>
        call('neuroBenchSnap', control.min + i * control.step, control)
      );
const combine = (made, pick) =>
  made
    .controls(true)
    .reduce(
      (list, control) => list.flatMap(state => pick(control).map(value => ({ ...state, [control.key]: value }))),
      [{}]
    );
const corners = made => combine(made, control => (control.toggle ? [0, 1] : [control.min, control.value, control.max]));
const facts = (made, state) => {
  const full = { ...start(made), ...state };
  return made.facts(full, made.compute(full));
};
const met = (made, state, goal) => call('neuroBenchMet', facts(made, state), goal);
const near = (have, want, tolerance, name) =>
  assert.ok(Math.abs(have - want) <= tolerance, `${name}: ${have} is not within ${tolerance} of ${want}`);
const plain = text => text.replaceAll('\u00a0', ' ');

// Reference numbers, computed with numpy 2.4, scipy 1.17 and scikit-learn 1.9. The command, from this folder:
//   python3 reference.py instruments-training-examples.json
// and reference.py is the script below. It knows none of the formulas used in instruments-training.js: the line
// comes from polyfit, ridge from scikit-learn, and the filter's estimate from one weighted least-squares problem
// per step, over all readings so far.
// import json, sys
// import numpy as np
// from scipy.stats import binom
// from sklearn.linear_model import Ridge
// ex = json.load(open(sys.argv[1])); two = ('lab', 'lesson'); out = {}
// def noise(seed, count):  # the engine's fixed list: a small integer generator, two draws per number
//     s, z = 20261224, []
//     def draw():
//         nonlocal s
//         s = (s * 1664525 + 1013904223) % 2**32
//         return s / 2**32
//     for _ in range(seed * 900 + count): z.append((draw() + draw() - 1) * 6**0.5)
//     return np.array(z[seed * 900:])
// def line(points):
//     x, y = np.array(points, float).T; slope, intercept = np.polyfit(x, y, 1)
//     return [slope, intercept, np.mean((y - slope * x - intercept)**2)]
// out['fit'] = {w: [line(ex['fit'][w]['points'])] + ([line(ex['fit'][w]['points'] + [ex['fit'][w]['outlier']])] if 'outlier' in ex['fit'][w] else []) for w in two}
// def ridge(s):
//     T = s['bins'] - 1 + s['train'] + s['bins'] + s['held']; z = noise(s['seed'], T * (s['cells'] + 1)).reshape(s['cells'] + 1, T); v = [z[0][0]]
//     for t in range(1, T): v.append(.7 * v[-1] + .51**.5 * z[0][t])
//     g = np.array([s['follow'] if c + 1 in s['knows'] else 0 for c in range(s['cells'])])[:, None]; rate = g * np.array(v) + (1 - g * g)**.5 * z[1:]
//     X = np.array([[rate[c, t - b] for c in range(s['cells']) for b in range(s['bins'])] for t in range(s['bins'] - 1, T)]); y = s['speed'] * np.array(v[s['bins'] - 1:])
//     a, b = slice(0, s['train']), slice(s['train'] + s['bins'], None); r = []
//     for i in range(s['penalty']['max']):
//         m = Ridge(alpha=s['from'] * 10**(i / s['perDecade'])).fit(X[a], y[a]); r.append([np.mean((m.predict(X[p]) - y[p])**2) for p in (a, b)] + [abs(m.coef_).max()])
//     m = Ridge(alpha=s['from'] * 10**((s['solve']['penalty'] - 1) / s['perDecade'])).fit(X[a], y[a])
//     return dict(errors=np.array(r).round(5).tolist(), weights=m.coef_.round(5).tolist())
// out['ridge'] = {w: ridge(ex['ridge'][w]) for w in two}
// out['chance'] = [[n, k, w, float(f'{binom.sf(k - 1, n, 1 / w):.8g}')] for n, k, w in ((40, 25, 2), (40, 26, 2), (56, 35, 2), (200, 125, 2), (200, 200, 2), (10, 0, 2), (40, 16, 4), (100, 20, 8), (60, 5, 26), (333, 150, 3))]
// def track(s, r, q):  # best estimate of the last position from all readings so far, by weighted least squares, with no filter equations
//     knots = np.array(s['path'], float); t = np.arange(knots[-1, 0] + 1); real = np.interp(t, *knots.T)
//     for (a, low), (b, high) in zip(knots, knots[1:]): k = (t >= a) & (t <= b); real[k] = low + (high - low) * np.sin(np.pi / 2 * (t[k] - a) / (b - a))**2
//     z = real + s['noise'] * noise(s['seed'], len(t)); x = []
//     for n in range(1, len(t) + 1):
//         A = np.vstack([np.eye(n) / r**.5, (np.eye(n)[1:] - np.eye(n)[:-1]) / q**.5]); x.append(np.linalg.lstsq(A, np.r_[z[:n] / r**.5, np.zeros(n - 1)], rcond=None)[0][-1])
//     return real, z, np.array(x)
// def kalman(s):
//     v = s['variances']; places = range(s['r']['min'], s['r']['max'] + 1), range(s['q']['min'], s['q']['max'] + 1); miss = {}
//     for r in places[0]:
//         for q in places[1]:
//             ratio = v[q - 1] / v[r - 1]  # only the ratio matters, so every ratio is solved once
//             if ratio not in miss: real, z, x = track(s, 1., ratio); miss[ratio] = abs(x - real).mean()
//     real, z, x = track(s, v[s['solve']['r'] - 1], v[s['solve']['q'] - 1]); d = [abs(x[k:] - real[:len(real) - k]).mean() for k in range(11)]
//     return dict(raw=abs(z - real).mean(), best=min(miss.values()), errors=[[v[r - 1], v[q - 1], miss[v[q - 1] / v[r - 1]]] for r, q in ((1, 1), (1, 9), (9, 1), (5, 3), (5, 5), (5, 1), (3, 6))], track=x[::6].round(6).tolist(), late=int(np.argmin(d)), way=abs(np.diff(x)).sum() / abs(np.diff(real)).sum())
// out['kalman'] = kalman(ex['kalman']['lab'])
// print(json.dumps(out, default=float))
const REFERENCE = {
  fit: {
    lab: [
      [0.296302791, 1.10980474, 3.73757839],
      [0.121226994, 4.46932515, 14.2006525],
    ],
    lesson: [[0.399558963, -3.01780951, 2.99287749]],
  },
  ridge: {
    lab: {
      errors: [
        [0.63547, 11.39951, 2.21608],
        [0.64354, 10.46416, 2.04292],
        [0.65827, 9.36436, 1.8229],
        [0.68229, 8.19838, 1.56547],
        [0.71696, 7.09019, 1.29138],
        [0.76191, 6.13574, 1.21182],
        [0.81642, 5.37356, 1.21276],
        [0.88226, 4.80055, 1.18417],
        [0.96634, 4.40369, 1.1253],
        [1.08296, 4.17911, 1.03869],
        [1.2567, 4.13785, 0.96255],
        [1.52612, 4.307, 0.8994],
        [1.94629, 4.72747, 0.81166],
        [2.58084, 5.44097, 0.70284],
        [3.47208, 6.45779, 0.5808],
        [4.59674, 7.71765, 0.4566],
        [5.84705, 9.08322, 0.34173],
        [7.0692, 10.38795, 0.24466],
        [8.13285, 11.50378, 0.16884],
        [8.97454, 12.37587, 0.11327],
        [9.59417, 13.01253, 0.07446],
        [10.0273, 13.45513, 0.04826],
        [10.31948, 13.75264, 0.03098],
        [10.51197, 13.94819, 0.01976],
        [10.63682, 14.07485, 0.01256],
        [10.71699, 14.1561, 0.00796],
      ],
      weights: [
        0.01007, -0.05605, -0.1568, 0.49394, 0.27686, 0.22222, -0.1797, -0.11056, 0.13136, -0.41898, -0.36817, -0.40175,
        0.92988, 0.40006, 0.07303, -0.03622, 0.23162, -0.24672, 0.96255, 0.2103, -0.2351, -0.60836, -0.13872, 0.09252,
      ],
    },
    lesson: {
      errors: [
        [0.71959, 14.9559, 2.42434],
        [0.72451, 14.23075, 2.33773],
        [0.73492, 13.27348, 2.21557],
        [0.75534, 12.10977, 2.05216],
        [0.79182, 10.83651, 1.84791],
        [0.85058, 9.60463, 1.77891],
        [0.9366, 8.55658, 1.73112],
        [1.05478, 7.76519, 1.66182],
        [1.2157, 7.22979, 1.56788],
        [1.44401, 6.92549, 1.44739],
        [1.78395, 6.85763, 1.30053],
        [2.29386, 7.08473, 1.13097],
        [3.02333, 7.69531, 0.94677],
        [3.97818, 8.74245, 0.75978],
        [5.09584, 10.17202, 0.58333],
        [6.25709, 11.80717, 0.42893],
        [7.33316, 13.41758, 0.30333],
        [8.23461, 14.81894, 0.20764],
        [8.93001, 15.92544, 0.13858],
        [9.43366, 16.73821, 0.0908],
        [9.78216, 17.3054, 0.05873],
        [10.01577, 17.68758, 0.03766],
        [10.16906, 17.93916, 0.02401],
        [10.26824, 18.10225, 0.01525],
        [10.33183, 18.20695, 0.00966],
        [10.37237, 18.27374, 0.00611],
      ],
      weights: [
        0.90334, 0.50051, 0.55526, -0.24806, -0.20972, -0.49836, 0.159, 0.22162, 0.08228, -0.36962, -0.37726, -0.33121,
        1.30053, 0.67731, -0.34506, -0.17163, -0.08202, -0.00973, -0.12258, -0.56755,
      ],
    },
  },
  chance: [
    [40, 25, 2, 0.076929972],
    [40, 26, 2, 0.040345234],
    [56, 35, 2, 0.040713407],
    [200, 125, 2, 0.00024971324],
    [200, 200, 2, 6.2230153e-61],
    [10, 0, 2, 1.0],
    [40, 16, 4, 0.026244884],
    [100, 20, 8, 0.022030051],
    [60, 5, 26, 0.080725464],
    [333, 150, 3, 5.9532368e-6],
  ],
  kalman: {
    raw: 1.64810276,
    best: 0.959783293,
    errors: [
      [0.25, 0.25, 1.09623607],
      [0.25, 64, 1.64240501],
      [64, 0.25, 2.32100207],
      [4, 1, 0.959783293],
      [4, 4, 1.09623607],
      [4, 0.25, 1.27267251],
      [1, 8, 1.49491404],
    ],
    track: [-0.831541, 1.487484, 3.555182, 7.325585, 8.488204, 8.988985, 3.560835],
    late: 1,
    way: 2.14387614,
  },
};

test('the file holds only function declarations and registry lines, with names nobody else uses', () => {
  for (const line of MINE.split('\n'))
    if (line && !/^\s/.test(line))
      assert.match(line, /^(function neuroBench\w+\(|NEURO_BENCH_(KINDS|CHECKS)\.\w+ =|\/\/|\/\*|\})/);
  const names = [...MINE.matchAll(/^function (\w+)/gm)].map(match => match[1]);
  assert.equal(new Set(names).size, names.length);
  const others = [...ENGINE.replace(MINE, '').matchAll(/^(?:function|const|let) (\w+)/gm)].map(match => match[1]);
  assert.deepEqual(
    names.filter(name => others.includes(name)),
    []
  );
  assert.doesNotMatch(MINE, /Math\.random|\bDate\b|#[0-9a-f]{3,6}\b|rgba?\(|style="/);
});

test('the site accepts both examples of every kind, and each task is open at the start and done with solve', () => {
  for (const [name, spec] of SPECS) {
    assert.equal(call('neuroBenchValid', spec, {}), true, name);
    const made = tool(spec);
    assert.equal(met(made, {}, spec.goal), false, `${name} is not solved at the start`);
    assert.equal(met(made, spec.solve, spec.goal), true, `${name} is solved`);
    const controls = made.controls(true);
    for (const [key, value] of Object.entries(spec.solve))
      assert.ok(places(controls.find(control => control.key === key)).includes(value), `${name}: ${key} ${value}`);
    const figure = { id: 'live-test', kind: 'live', title: 'A title', description: 'A sentence.', instrument: spec };
    assert.equal(call('neuroValidFigure', figure), true, `${name} works inside a lesson`);
    assert.doesNotMatch(call('neuroFigureMarkup', figure), /NaN|undefined|Infinity|\[object/);
  }
});

test('every field and every fact is explained, and nothing else is', () => {
  const common = ['kind', 'gate', 'title', 'explore', 'task', 'goal', 'done', 'solve'];
  for (const kind of KINDS) {
    const { fields, facts: told, lab, lesson } = EXAMPLES[kind];
    const keys = new Set([lab, lesson].flatMap(Object.keys).filter(key => !common.includes(key)));
    if (kind === 'sentence') {
      for (const key of ['right', 'options', 'text', 'signal', 'language']) keys.add(key);
    }
    assert.deepEqual(Object.keys(fields).sort(), [...keys].sort(), `${kind}: fields`);
    const reported = new Set([lab, lesson].flatMap(spec => Object.keys(facts(tool(spec), {}))));
    assert.deepEqual(Object.keys(told).sort(), [...reported].sort(), `${kind}: facts`);
    for (const text of Object.values({ ...fields, ...told })) assert.ok(text.length > 12);
  }
});

test('the texts keep to the guide', () => {
  const banned =
    /—|\s–\s|\bUnits? \d|\bdelve|\bcrucial|\bseamless|\bleverag|\bunlock|not just\b|\bpowerful\b|\bnote that\b|<[a-z/!]/i;
  for (const [name, spec] of SPECS)
    for (const key of ['title', 'explore', 'task', 'done']) {
      assert.doesNotMatch(spec[key], banned, `${name} ${key}`);
      for (const sentence of spec[key].split(/(?<=[.!?:])\s+/))
        assert.ok(sentence.split(/\s+/).length <= 24, `${name} ${key}: ${sentence}`);
    }
});

test('fit: the best line is the one of numpy, and no other line does better', () => {
  for (const which of ['lab', 'lesson']) {
    const spec = EXAMPLES.fit[which];
    const sets = [spec.points, ...(spec.outlier ? [[...spec.points, spec.outlier]] : [])];
    sets.forEach((points, i) => {
      const best = call('neuroBenchFitBest', points),
        [slope, intercept, error] = REFERENCE.fit[which][i];
      near(best.slope, slope, 1e-8, 'slope');
      near(best.intercept, intercept, 1e-7, 'intercept');
      near(best.error, error, 1e-7, 'error');
      // The mean squared error of any line, added up here once more.
      const made = tool(spec);
      for (const state of combine(made, control =>
        control.toggle ? [i] : places(control).filter((_, k) => k % 5 === 0)
      )) {
        const have = facts(made, state),
          errors = points.map(([x, y]) => (state.slope * x + state.intercept - y) ** 2);
        const mean = errors.reduce((a, b) => a + b, 0) / points.length;
        near(have.error, mean, 1e-9 * (1 + mean), 'mean squared error');
        near(have.ratio, mean / error, 1e-6 * (1 + have.ratio), 'ratio');
        assert.ok(have.error >= have.best - 1e-12);
        near(have.share, i ? (100 * errors.at(-1)) / (mean * points.length) : 0, 1e-9, 'share');
      }
    });
  }
  // The example with five points worked out by hand: means 3 and 5, slope 18 / 10, intercept -0.4.
  const hand = call('neuroBenchFitBest', [
    [1, 2],
    [2, 3],
    [3, 4],
    [4, 7],
    [5, 9],
  ]);
  near(hand.slope, 1.8, 1e-12, 'slope by hand');
  near(hand.intercept, -0.4, 1e-12, 'intercept by hand');
});

test('ridge: errors and weights are those of scikit-learn at every penalty', () => {
  for (const which of ['lab', 'lesson']) {
    const spec = EXAMPLES.ridge[which],
      made = tool(spec),
      want = REFERENCE.ridge[which];
    want.errors.forEach(([train, held, largest], i) => {
      const have = facts(made, { penalty: i + 1 });
      near(have.train, train, 2e-5, `${which} training error ${i + 1}`);
      near(have.held, held, 2e-5, `${which} held-out error ${i + 1}`);
      near(have.largest, largest, 2e-5, `${which} largest weight ${i + 1}`);
      near(have.strength, spec.from * 10 ** (i / spec.perDecade), 1e-9 * have.strength, 'penalty');
    });
    const lowest = Math.min(...want.errors.map(row => row[1]));
    near(facts(made, spec.solve).gap, want.errors[spec.solve.penalty - 1][1] / lowest - 1, 1e-5, 'gap');
    const { weights } = made.compute({ ...start(made), ...spec.solve });
    want.weights.forEach((weight, i) => near(weights[i], weight, 2e-5, `${which} weight ${i}`));
  }
});

test('ridge: the weights solve the ridge equations, and the toy recording is what the comment says', () => {
  const spec = EXAMPLES.ridge.lab,
    data = call('neuroBenchRidgeData', spec),
    [fit] = call('neuroBenchRidgeFits', data, [7]);
  const mean = list => list.reduce((a, b) => a + b, 0) / list.length,
    center = fit.weights.map((_, i) => mean(data.train.map(moment => moment.inputs[i]))),
    base = mean(data.train.map(moment => moment.speed));
  // At the minimum the slope of (squared errors + 7 * squared weights) is zero for every weight.
  const over = data.train.map(
    moment => fit.weights.reduce((sum, w, i) => sum + w * (moment.inputs[i] - center[i]), base) - moment.speed
  );
  fit.weights.forEach((w, i) =>
    near(
      data.train.reduce((sum, m, k) => sum + over[k] * (m.inputs[i] - center[i]), 7 * w),
      0,
      1e-9,
      `equation ${i}`
    )
  );
  assert.equal(data.train.length, spec.train);
  assert.equal(data.held.length, spec.held);
  const used = new Set(data.train.flatMap(moment => [...moment.inputs]));
  assert.ok(!data.held.some(moment => moment.inputs.some(value => used.has(value))), 'no rate is in both parts');
  assert.equal(data.train[4].inputs[0], data.train[5].inputs[1], 'the second input is the first one, one bin later');
  // A long recording shows the promised numbers: correlation 0.65 and none, spread 4, 0.7 kept per bin.
  const long = call('neuroBenchRidgeData', { ...spec, cells: 2, bins: 1, knows: [1], train: 6000, held: 10 }).train;
  const related = (a, b) => {
    const [ma, mb] = [mean(a), mean(b)],
      sum = (x, y, mx, my) => mean(x.map((value, i) => (value - mx) * (y[i] - my)));
    return sum(a, b, ma, mb) / Math.sqrt(sum(a, a, ma, ma) * sum(b, b, mb, mb));
  };
  const speed = Array.from(long, moment => moment.speed),
    cell = i => Array.from(long, moment => moment.inputs[i]);
  near(related(cell(0), speed), 0.65, 0.04, 'a cell that follows');
  near(related(cell(1), speed), 0, 0.04, 'a cell that does not');
  near(related(speed.slice(1), speed.slice(0, -1)), 0.7, 0.04, 'speed one bin later');
  near(Math.sqrt(mean(speed.map(value => value ** 2))), 4, 0.25, 'spread of the speed');
});

test('chance: the bars and p are exact, checked with whole numbers of any size', () => {
  for (const ways of [2, 3, 4, 8, 26])
    for (let trials = 4; trials <= 200; trials += 14) {
      const share = call('neuroBenchGuesser', trials, ways);
      assert.equal(share.length, trials + 1);
      // Ways to get exactly k right: (trials over k) * (ways - 1) ** (trials - k), out of ways ** trials.
      const all = BigInt(ways) ** BigInt(trials),
        exact = part => Number((part * 10n ** 30n) / all) / 1e30;
      let choose = 1n,
        tail = all;
      for (let k = 0; k <= trials; k++) {
        const count = choose * BigInt(ways - 1) ** BigInt(trials - k);
        near(share[k], exact(count), 1e-12, `exactly ${k} of ${trials}`);
        const sum = share.slice(k).reduce((a, b) => a + b, 0);
        near(sum, exact(tail), 1e-12, `at least ${k} of ${trials}`);
        tail -= count;
        choose = (choose * BigInt(trials - k)) / BigInt(k + 1);
      }
    }
  for (const [trials, hits, ways, p] of REFERENCE.chance) {
    const spec = {
      ...EXAMPLES.chance.lab,
      ways,
      trials: { value: trials, min: trials, max: trials + 1, step: 1 },
      share: { value: 0, min: 0, max: 100, step: 100 / 60 },
    };
    const made = call('neuroBenchChance', spec),
      have = facts(made, { share: (100 * hits) / trials, decoders: 1 });
    assert.equal(have.hits, hits);
    near(have.p / p, 1, 1e-7, `p for ${hits} of ${trials}`);
  }
});

test('chance: the numbers the course quotes, and the best of many decoders', () => {
  const made = tool(EXAMPLES.chance.lab),
    at = (trials, share, decoders = 1) => facts(made, { trials, share, decoders });
  near(at(40, 62.5).p, 0.0769, 5e-5, '25 of 40');
  near(at(40, 65).p, 0.0403, 5e-5, '26 of 40');
  near(at(200, 62.5).p, 0.00025, 5e-7, '125 of 200');
  assert.deepEqual([at(40, 62.5).hits, at(40, 65).hits, at(200, 62.5).hits], [25, 26, 125]);
  for (const decoders of [1, 2, 7, 20])
    for (const share of [45, 57.5, 65, 72.5]) {
      const { p, luck } = at(40, share, decoders);
      near(luck, 1 - (1 - p) ** decoders, 1e-12, `best of ${decoders}`);
    }
  near(at(40, 65, 20).luck, 0.5612, 5e-5, 'the best of 20 decoders');
  assert.equal(at(40, 0).p, 1);
  // `first` marks the smallest number that guessing explains badly, at every number of trials.
  for (const trials of [10, 40, 100, 200]) {
    const good = places(made.controls(true)[1])
      .map(share => at(trials, share))
      .filter(have => have.p < 0.05 && have.first === 1);
    assert.ok(new Set(good.map(have => have.hits)).size <= 1);
  }
});

test('kalman: the hand example and the weighted mean of two guesses', () => {
  const have = facts(tool(EXAMPLES.kalman.lesson), {});
  near(have.gain, 0.25, 1e-12, 'gain');
  near(have.estimate, 2.75, 1e-12, 'estimate');
  near(have.variance, 0.75, 1e-12, 'variance');
  // Two bell curves multiplied: every guess counts as much as one divided by its variance.
  for (const [x, p, z, r, q] of [
    [2, 0.5, 5, 3, 0.5],
    [-4, 7, 1, 0.2, 3],
    [0, 0.01, 9, 60, 0.001],
  ]) {
    const [step] = call('neuroBenchKalmanRun', [z], { at: x, variance: p }, r, q),
      [a, b] = [1 / (p + q), 1 / r];
    near(step.both.at, (x * a + z * b) / (a + b), 1e-12, 'weighted mean');
    near(step.both.variance, 1 / (a + b), 1e-12, 'variance of both');
  }
});

// The estimate of the last position from all readings so far, without any filter equation: the track that makes
// sum((reading - x) ** 2) / r + sum((x - x before) ** 2) / q smallest. Its equations form a band of three
// diagonals. One divided by the last pivot is the variance of the last position.
function lastOfBestTrack(readings, r, q) {
  const count = readings.length;
  let pivot = 0,
    right = 0;
  for (let t = 0; t < count; t++) {
    const own = 1 / r + (t ? 1 / q : 0) + (t < count - 1 ? 1 / q : 0),
      before = t ? 1 / q / pivot : 0;
    right = readings[t] / r + before * right;
    pivot = own - before / q;
  }
  return [right / pivot, 1 / pivot];
}
test('kalman: every estimate of the track is the best one from all readings so far', () => {
  const spec = EXAMPLES.kalman.lab,
    made = tool(spec);
  for (const state of corners(made)) {
    const { steps } = made.compute(state),
      rows = made.table(state, made.compute(state)).rows,
      [r, q] = [spec.variances[state.r - 1], spec.variances[state.q - 1]];
    const path = call('neuroBenchKalmanPath', spec.path),
      noise = call('neuroBenchTrainNoise', spec.seed, path.length),
      readings = Array.from(path, (value, i) => value + spec.noise * noise[i]);
    assert.equal(rows.length, 40);
    steps.forEach((step, t) => {
      const [at, variance] = lastOfBestTrack(readings.slice(0, t + 1), r, q);
      near(step.both.at, at, 1e-7, `step ${t}, r ${r}, q ${q}`);
      near(step.both.variance / variance, 1, 1e-7, `variance at step ${t}`);
    });
    // After many steps the gain settles at the value the two variances set.
    const wide = (q + Math.sqrt(q * q + 4 * q * r)) / 2;
    if (q / r > 0.02) near(steps.at(-1).gain, wide / (wide + r), 2e-3, 'settled gain');
  }
});

test('kalman: errors, lag and path agree with the reference', () => {
  const spec = EXAMPLES.kalman.lab,
    made = tool(spec),
    want = REFERENCE.kalman,
    solved = facts(made, spec.solve);
  near(solved.raw, want.raw, 1e-7, 'error of the readings');
  near(solved.best, want.best, 1e-7, 'best error');
  near(solved.way, want.way, 1e-6, 'path');
  assert.equal(solved.late, want.late);
  const place = value => spec.variances.indexOf(value) + 1;
  for (const [r, q, error] of want.errors)
    near(facts(made, { r: place(r), q: place(q) }).error, error, 1e-7, `r ${r}, q ${q}`);
  made
    .compute({ ...start(made), ...spec.solve })
    .steps.filter((_, t) => t % 6 === 0)
    .forEach((step, i) => near(step.both.at, want.track[i], 1e-5, `estimate at step ${6 * i}`));
  // Both sliders one place up: the same track, a less certain filter.
  const [a, b] = [spec.solve, { r: spec.solve.r + 1, q: spec.solve.q + 1 }].map(state => facts(made, state));
  near(a.error, b.error, 1e-12, 'only the ratio counts');
  near(b.variance / a.variance, 2, 1e-12, 'but the claimed variance doubles');
});

test('sentence: the winner has the largest signal * language ** weight, and wrong words are counted by hand', () => {
  for (const which of ['lab', 'lesson']) {
    const spec = EXAMPLES.sentence[which],
      made = tool(spec);
    for (const weight of places(made.controls(true)[0])) {
      const result = made.compute({ weight });
      spec.items.forEach((item, i) => {
        const products = item.options.map(option => option.signal * option.language ** weight);
        assert.equal(result.picks[i].pick, products.indexOf(Math.max(...products)), `${which} ${weight}, item ${i}`);
      });
    }
    // Ten times less likely costs one point: the points in the table are those logarithms.
    const options = spec.items.flatMap(item => item.options),
      { rows } = made.table({ weight: 0.6 }, made.compute({ weight: 0.6 }));
    rows.forEach((row, i) => {
      near(Number(row[3]), -Math.log10(options[i].signal), 6e-4, 'points from the signal');
      near(Number(row[4]), -0.6 * Math.log10(options[i].language), 6e-4, 'points from the language model');
    });
  }
  // The same count by trying every way to change, drop or add a word.
  const slow = (a, b) =>
    !a.length || !b.length
      ? a.length + b.length
      : Math.min(
          slow(a.slice(1), b.slice(1)) + (a[0] === b[0] ? 0 : 1),
          slow(a.slice(1), b) + 1,
          slow(a, b.slice(1)) + 1
        );
  for (const [meant, shown, wrong, words] of [
    ['I am not fine', 'I am fine', 1, 4],
    ['I want the water', 'I want the waiter', 1, 4],
    ['please bring me the red cup', 'please bring the bread cup', 2, 6],
    ['yes', 'no thank you', 3, 1],
    ['one two three', 'one two three', 0, 3],
    ['open the big door', 'the big old door please', 3, 4],
  ]) {
    const have = call('neuroBenchWordErrors', meant, shown);
    assert.equal(have.wrong, wrong, `${meant} / ${shown}`);
    assert.equal(have.words, words);
    assert.equal(slow(meant.split(' '), shown.split(' ')), wrong);
  }
});

test('the obvious wrong ideas do not solve the lab tasks', () => {
  const fails = (kind, state, idea) =>
    assert.equal(met(tool(EXAMPLES[kind].lab), state, EXAMPLES[kind].lab.goal), false, `${kind}: ${idea}`);
  const clean = { outlier: 1, slope: 0.3, intercept: 1 };
  fails('fit', clean, 'keep the best line of the good trials');
  fails('fit', { ...clean, outlier: 0 }, 'ignore the broken trial');
  for (const slope of places(tool(EXAMPLES.fit.lab).controls(true)[0]))
    fails('fit', { outlier: 1, slope, intercept: 0 }, 'a line through zero');
  fails('ridge', { penalty: 1 }, 'the lowest training error');
  fails('ridge', { penalty: 26 }, 'the strictest penalty');
  fails('chance', { share: 52.5 }, 'more than half');
  fails('chance', { share: 62.5 }, '25 of 40');
  fails('chance', { share: 67.5 }, 'enough, but not the smallest number');
  fails('chance', { trials: 200, share: 57.5 }, 'other numbers of trials');
  fails('kalman', { r: 1, q: 9 }, 'trust only the readings');
  fails('kalman', { r: 9, q: 1 }, 'trust only the model');
  for (let place = 1; place <= 9; place++) fails('kalman', { r: place, q: place }, 'the same number for both');
  for (const weight of [0, 1, 2]) fails('sentence', { weight }, `weight ${weight}`);
});

test('the tasks have few answers among all settings', t => {
  const count = spec => {
    const made = tool(spec),
      states = combine(made, control => (control.key === 'decoders' ? [1] : places(control)));
    return [states.filter(state => met(made, state, spec.goal)).length, states.length];
  };
  const [labs, lessons] = ['lab', 'lesson'].map(which => KINDS.map(kind => count(EXAMPLES[kind][which])));
  assert.deepEqual(
    labs.map(pair => pair[0]),
    [16, 2, 1, 15, 3]
  );
  t.diagnostic(
    `answers of all settings: labs ${labs.map(pair => pair.join('/'))}, lessons ${lessons.map(pair => pair.join('/'))}`
  );
  for (const [good, all] of [...labs, ...lessons]) assert.ok(good > 0 && good / all < 0.6, `${good} of ${all}`);
});

test('ridge: the training error points to the wrong end, and curves stay drawn after going back', () => {
  for (const which of ['lab', 'lesson']) {
    const made = tool(EXAMPLES.ridge[which]),
      rows = places(made.controls(true)[0]).map(penalty => facts(made, { penalty }));
    rows.slice(1).forEach((row, i) => assert.ok(row.train > rows[i].train && row.largest < rows[i].largest * 1.02));
    const best = rows.findIndex(row => row.gap === 0);
    assert.ok(best > 5 && best < 18, 'the lowest held-out error lies inside');
    rows.slice(1).forEach((row, i) => assert.ok(i < best ? row.held < rows[i].held : row.held > rows[i].held));
    const state = start(made),
      drawn = () =>
        made.draw(state, made.compute(state), { W: 640, H: 460 }).svg.match(/<polyline[^>]*points="[^"]*"/g);
    assert.equal(drawn()[0].match(/,/g).length, 1);
    state.penalty = 20;
    assert.equal(drawn()[0].match(/,/g).length, 20);
    state.penalty = 6;
    assert.equal(drawn()[0].match(/,/g).length, 20);
    assert.match(made.read(state, made.compute(state)).at(-1)[1], /at penalty/);
  }
});

// Where every text of a drawing lies, from its place, its anchor and a careful guess at its width.
function boxes(svg) {
  const list = [],
    shift = [0];
  for (const [tag, attributes, inside] of svg.matchAll(/<(?:g|text)\b([^>]*)>([^<]*)|<\/g>/g)) {
    if (tag.startsWith('</')) shift.pop();
    else if (tag.startsWith('<g'))
      shift.push(shift.at(-1) + Number(attributes.match(/translate\(0 ([\d.]+)\)/)?.[1] || 0));
    else {
      const get = name => attributes.match(new RegExp(`${name}="([^"]*)"`))?.[1] || '',
        text = inside.replaceAll('&amp;', '&').replaceAll('&lt;', '<').replaceAll('&quot;', '"'),
        size = text.length * (/nx-live-tag/.test(get('class')) ? 6.9 : /nx-live-axis/.test(get('class')) ? 7.1 : 6.4),
        x = Number(get('x')) - { end: size, middle: size / 2 }[get('text-anchor')] || Number(get('x'));
      list.push({ text, x, right: x + size, y: Number(get('y')) + shift.at(-1) });
    }
  }
  return list;
}
test('nothing broken, crowded or out of place at any width and any extreme', () => {
  const styles = read('styles.css'),
    own = ENGINE.split('/* instruments-training.js */')[0],
    classes = new Set();
  let drawings = 0;
  for (const [name, spec] of SPECS) {
    const made = tool(spec),
      states = [
        ...corners(made),
        ...made
          .controls(true)
          .flatMap(control => places(control).map(value => ({ ...start(made), [control.key]: value }))),
      ];
    for (const width of WIDTHS) {
      const geom = call('neuroBenchGeom', width, made);
      for (const state of states) {
        const at = `${name} at ${width}px, ${JSON.stringify(state)}`,
          view = call('neuroBenchView', made, { ...state }, geom, true);
        drawings++;
        for (const part of [view.svg, view.read, view.table, view.say, view.task])
          assert.doesNotMatch(part, /NaN|undefined|Infinity|null|\[object/, at);
        for (const [, points] of view.svg.matchAll(/<polyline[^>]*points="([^"]*)"/g))
          assert.ok(points.split(' ').length <= 128, at);
        assert.ok((view.svg.match(/<circle/g) || []).length <= 60, at);
        const texts = boxes(view.svg);
        texts.forEach((a, i) => {
          assert.ok(a.x > -4 && a.right < geom.W + 8 && a.y > 8 && a.y < geom.H, `"${a.text}" is outside, ${at}`);
          for (const b of texts.slice(i + 1))
            assert.ok(
              Math.abs(a.y - b.y) >= 10 || a.right <= b.x || b.right <= a.x,
              `"${a.text}" and "${b.text}" overlap, ${at}`
            );
        });
        for (const [, names] of view.svg.matchAll(/class="([^"]*)"/g))
          for (const cls of names.split(' ')) classes.add(cls);
      }
    }
  }
  assert.ok(drawings > 2500, `${drawings} drawings`);
  // Colors come only from classes that the site has or that the engine itself uses.
  if (styles)
    for (const cls of classes) assert.ok(styles.includes(`.${cls}`) || own.includes(cls), `the style ${cls} exists`);
});

// Reads a drawing back. What a student sees has to be what the numbers say.
const numbers = text => (text.match(/-?\d+(?:\.\d+)?/g) || []).map(Number);
const drawing = (made, change = {}) => {
  const state = { ...start(made), ...change },
    result = made.compute(state),
    { svg } = made.draw(state, result, call('neuroBenchGeom', 760, made), true);
  const all = pattern => [...svg.matchAll(pattern)].map(match => match[1]);
  return {
    state,
    result,
    svg,
    all,
    lines: cls => all(new RegExp(`<polyline class="${cls}"[^>]*points="([^"]*)"`, 'g')),
  };
};
const pairs = text => text.split(' ').map(numbers);

test('fit, drawn: every stick runs from its trial to the line, and its length is what is left over', () => {
  const made = tool(EXAMPLES.fit.lab),
    { result, all, lines } = drawing(made, { slope: 0.3, intercept: 2, outlier: 1 }),
    stick = text => text.split('M').slice(1).map(numbers),
    sticks = [
      ...stick(all(/<path class="neuro-fig-compare" d="([^"]*)"/g)[0]),
      ...stick(all(/<path class="nx-live-in" d="([^"]*)"/g)[0]),
    ],
    dots = all(/<circle class="neuro-fig-dot"([^>]*)>/g).map(numbers),
    [[x1, y1], [x2, y2]] = pairs(lines('nx-live-cut')[0]);
  assert.equal(sticks.length, 17);
  assert.equal(dots.length, 16);
  const sum = list => list.reduce((total, value) => total + Math.abs(value), 0),
    scale = sum(sticks.map(([, from, to]) => to - from)) / sum(result.left);
  sticks.forEach(([x, from, to], i) => {
    near(to - from, scale * result.left[i], 0.25, `stick ${i}`);
    near(y1 + ((y2 - y1) * (x - x1)) / (x2 - x1), to, 0.25, `stick ${i} ends on the line`);
    if (dots[i]) near(Math.hypot(dots[i][0] - x, dots[i][1] - from), 0, 0.2, `stick ${i} starts at its trial`);
  });
  // With the best line the broken trial makes 45.3 % of all squared error.
  assert.match(drawing(made, EXAMPLES.fit.lab.solve).svg, />45 % of the error</);
});

test('ridge, drawn: both curves share one scale and every weight has its bar', () => {
  const made = tool(EXAMPLES.ridge.lab);
  const state = start(made);
  state.near = 1;
  state.far = 26;
  state.penalty = 6;
  const { all, lines, result } = drawing(made, state),
    want = REFERENCE.ridge.lab.errors,
    [held] = lines('neuro-fig-line').map(pairs),
    [train] = lines('neuro-fig-compare nx-live-other').map(pairs),
    scale = (held[0][1] - train[0][1]) / (want[0][1] - want[0][0]);
  assert.equal(held.length, 26);
  for (let i = 0; i < 26; i++) {
    near(held[i][1] - train[0][1], scale * (want[i][1] - want[0][0]), 0.3, `held-out curve ${i}`);
    near(train[i][1] - train[0][1], scale * (want[i][0] - want[0][0]), 0.3, `training curve ${i}`);
  }
  assert.ok(scale < 0, 'a larger error is drawn higher');
  const bars = all(/<rect class="(?:neuro-fig-bar|nx-live-bar)"([^>]*)>/g).map(numbers),
    tall = Math.max(...bars.map(bar => bar[3])) / result.largest;
  assert.equal(bars.length, 24);
  bars.forEach(([, , , height], i) => near(height, Math.max(0.5, tall * Math.abs(result.weights[i])), 0.6, `bar ${i}`));
});

test('chance, drawn: the amber part of the hill is p', () => {
  for (const [which, change] of [
    ['lab', { share: 65 }],
    ['lab', { share: 52.5 }],
    ['lab', { trials: 200, share: 55 }],
    ['lesson', {}],
  ]) {
    const { all, result, svg } = drawing(tool(EXAMPLES.chance[which]), change),
      area = cls =>
        all(new RegExp(`<path class="${cls}" d="([^"]*)"`, 'g'))
          .flatMap(d => [...d.matchAll(/v-([\d.]+)h/g)].map(match => Number(match[1])))
          .reduce((a, b) => a + b, 0),
      [grey, amber] = [area('nx-live-bar'), area('nx-live-bar is-now')];
    near(amber / (grey + amber), result.p, 0.004, 'amber part');
    assert.ok(svg.includes(`>${result.hits} of `));
  }
});

test('kalman, drawn: the width of every curve is its variance and its peak is its position', () => {
  for (const [which, change] of [
    ['lesson', {}],
    ['lesson', { r: 13, q: 11 }],
    ['lab', { r: 5, q: 3 }],
    ['lab', { r: 3, q: 6 }],
  ]) {
    const spec = EXAMPLES.kalman[which],
      { state, result, lines, all } = drawing(tool(spec), change),
      said = spec.variances[state.r - 1],
      floor = numbers(all(/<path class="neuro-fig-axis" d="([^"]*)"/g)[0])[1];
    // The logarithm of a bell curve is a parabola: three points give its middle and its width.
    const measure = text => {
      const points = pairs(text).map(([x, y]) => [x, floor - y]),
        top = Math.max(...points.map(point => point[1])),
        good = points.filter(point => point[1] > top * 0.4),
        [a, b, c] = [good[0], good[Math.floor(good.length / 2)], good.at(-1)].map(([x, y]) => [x, Math.log(y)]),
        tilt = ([x, u], [z, v]) => (v - u) / (z - x),
        bend = (tilt(b, c) - tilt(a, b)) / (c[0] - a[0]);
      return { at: (a[0] + b[0] - tilt(a, b) / bend) / 2, variance: -1 / (2 * bend), top };
    };
    const [model, reading, both] = ['neuro-fig-compare nx-live-other', 'nx-live-out', 'neuro-fig-line'].map(cls =>
        measure(lines(cls)[0])
      ),
      scale = (reading.at - model.at) / (result.reading.at - result.model.at);
    for (const [name, seen, told] of [
      ['model', model, result.model],
      ['reading', reading, { at: result.reading.at, variance: said }],
      ['both', both, { at: result.both.at, variance: 1 / (1 / result.model.variance + 1 / said) }],
    ]) {
      near(seen.variance / scale ** 2 / told.variance, 1, 0.05, `${which}: width of ${name}`);
      near((seen.at - model.at) / scale, told.at - result.model.at, 0.05, `${which}: place of ${name}`);
      // The same area under every curve: half as wide is twice as tall.
      near(seen.top / both.top, Math.sqrt(both.variance / seen.variance), 0.03, `${which}: height of ${name}`);
    }
  }
});

test('sentence, drawn: bars are as long as their points, and the marked one is the shortest', () => {
  for (const [which, weight] of [
    ['lab', 0],
    ['lab', 0.6],
    ['lab', 2],
    ['lesson', 1],
  ]) {
    const { items } = EXAMPLES.sentence[which],
      { result, all, svg } = drawing(tool(EXAMPLES.sentence[which]), { weight }),
      place = text => numbers(svg.match(new RegExp(`<text ([^>]*)>${text}</text>`))[1])[1],
      marks = [...svg.matchAll(/<rect class="(nx-live-event|nx-live-margin)"([^>]*)>/g)].map(match => [
        match[1],
        ...numbers(match[2]),
      ]);
    assert.equal(marks.length, items.length);
    items.forEach((item, i) => {
      const [cls, , top, , height] = marks[i];
      item.options.forEach((option, j) => {
        const inside = place(option.text) > top && place(option.text) < top + height;
        assert.equal(inside, result.picks[i].pick === j, `${option.text} at weight ${weight}`);
      });
      assert.equal(cls, result.picks[i].right ? 'nx-live-event' : 'nx-live-margin');
    });
    // The first two bars are the legend.
    const signal = all(/<rect class="neuro-fig-bar"([^>]*)>/g)
        .slice(1)
        .map(numbers),
      points = items.flatMap(item => item.options.map(option => -Math.log10(option.signal))),
      scale = signal[0][2] / points[0];
    signal.forEach((bar, k) => near(bar[2], scale * points[k], 0.2, `signal bar ${k}`));
    const ends = [...svg.matchAll(/<text class="nx-live-tag[^"]*" x="([\d.]+)"[^>]*>(\d\.\d\d)( shown| wrong)?</g)];
    assert.equal(ends.length, points.length);
    for (const [, x, total] of ends) near((x - signal[0][0] - 7) / scale, Number(total), 0.01, 'end of the bar');
  }
});

test('a row of tags never overlaps and stays between its edges', () => {
  const texts = ['model', 'reading', 'both'];
  for (const right of [170, 232, 700])
    for (let place = 0; place < 1000; place++) {
      const tags = texts.map((text, i) => ({ text, at: 8 + ((right - 16) * (Math.floor(place / 10 ** i) % 10)) / 9 })),
        row = call('neuroBenchTrainRow', tags, 8, right);
      row.forEach((tag, i) => {
        assert.ok(tag.x - tag.half >= 8 - 1e-9 && tag.x + tag.half <= right + 1e-9, `${tag.text} leaves the plot`);
        assert.ok(!i || row[i - 1].x + row[i - 1].half <= tag.x - tag.half + 1e-9, `${tag.text} overlaps`);
      });
    }
});

test('controls, readouts, key and table say something useful', () => {
  for (const [name, spec] of SPECS) {
    const made = tool(spec),
      controls = made.controls(true),
      sliders = controls.filter(control => !control.toggle);
    assert.ok(sliders.length <= (spec.kind === 'chance' ? 3 : 2) && controls.length - sliders.length <= 1, name);
    for (const control of sliders) {
      const texts = places(control).map(value => control.text(value));
      assert.ok(texts.length <= 61 && texts.every(text => text && !/NaN|undefined/.test(text)), name);
      assert.ok(new Set(texts).size === texts.length, `${name}: ${control.key} has a text of its own at every place`);
    }
    const key = made.key(true);
    assert.ok(key.split(/(?<=[.])\s+/).length <= 2 && key.length < 260, `${name}: ${key}`);
    for (const state of [start(made), { ...start(made), ...spec.solve }]) {
      const result = made.compute(state),
        list = made.read(state, result, true),
        table = made.table(state, result, true);
      assert.ok(list.length >= 2 && list.length <= 4, name);
      for (const [label, value, tone = ''] of list)
        assert.ok(label && String(value) && ['', 'good', 'warn', 'bad'].includes(tone), `${name}: ${label}`);
      assert.ok(table.rows.length > 0 && table.rows.length <= 60);
      assert.ok(table.rows.every(row => row.length === table.head.length));
    }
  }
  const words = (kind, which, state) => {
    const made = tool(EXAMPLES[kind][which]),
      full = { ...start(made), ...state };
    return plain(made.read(full, made.compute(full), true).flat().join(' | '));
  };
  assert.match(words('chance', 'lab', { share: 65 }), /26 of 40 = 65 %.*4 times in 100, p = 0\.040/);
  assert.match(words('chance', 'lab', { trials: 200, share: 62.5 }), /2\.5 times in 10,000, p = 0\.00025/);
  assert.match(words('kalman', 'lesson', {}), /0\.25: go 25 % of the way.*2\.75 cm, variance 0\.75/);
  assert.match(words('kalman', 'lab', { r: 9, q: 1 }), /4 steps late/);
  assert.match(words('sentence', 'lab', { weight: 2 }), /Call Ellen \(wrong\).*2 of 9 = 22 %/);
  assert.match(words('fit', 'lab', {}), /19\.66 \(cm\/s\)².*2\.1 cm\/s too high/);
});

test('one slider step stays far below 5 ms', t => {
  // The time this process itself used, best of five rounds, so a busy machine cannot make the test fail.
  const used = () => {
    const { user, system } = process.cpuUsage();
    return (user + system) / 1000;
  };
  for (const [name, spec] of SPECS) {
    const made = tool(spec),
      geom = call('neuroBenchGeom', 760, made),
      states = made
        .controls(true)
        .flatMap(control => places(control).map(value => ({ ...start(made), [control.key]: value })));
    const rounds = Array.from({ length: 5 }, () => {
      const from = used();
      for (const state of states) call('neuroBenchView', made, { ...state }, geom, true);
      return (used() - from) / states.length;
    });
    const step = Math.min(...rounds),
      from = used();
    tool(spec);
    t.diagnostic(`${name}: ${step.toFixed(2)} ms per step, ${(used() - from).toFixed(1)} ms to build`);
    assert.ok(step < 5, `${name}: ${step} ms`);
  }
});

const change = (spec, edit) => {
  const broken = copy(spec);
  edit(broken);
  return broken;
};
test('signs in the settings cannot break the page', () => {
  const sign = 'a <b & "c"',
    edits = {
      fit: s => Object.assign(s, { axes: [sign, sign], units: [sign, sign, sign] }),
      ridge: s => (s.unit = sign),
      chance: s => (s.title = sign),
      kalman: s => (s.unit = sign),
      sentence: s => (s.items[0].options[s.items[0].right - 1].text = sign),
    };
  for (const [name, spec] of SPECS) {
    const odd = change(spec, edits[spec.kind]),
      made = tool(odd),
      figure = { id: 'live-test', kind: 'live', title: 'A title', description: 'A sentence.', instrument: odd };
    let found = 0;
    for (const state of [start(made), { ...start(made), ...spec.solve }]) {
      const view = call('neuroBenchView', made, state, call('neuroBenchGeom', 760, made), true);
      for (const part of [view.svg, view.read, view.table, call('neuroFigureMarkup', figure)]) {
        assert.ok(!part.includes('<b &') && !part.includes('& "c"') && !part.includes('"c"'), name);
        found += part.split('a &lt;b &amp; &quot;c&quot;').length - 1;
      }
    }
    assert.ok(found > 0, `${name}: the text is shown`);
  }
});

test('at least ten broken settings of every kind are refused, without an error', () => {
  const edits = {
    fit: [
      s => delete s.points,
      s => (s.points = s.points.slice(0, 3)),
      s => (s.points[2] = [4]),
      s => (s.points[2] = [4, 'five']),
      s => (s.points[2] = null),
      s => (s.points[2] = [-3, 4]),
      s => (s.points = s.points.map(point => [20, point[1]])),
      s => (s.points = s.points.map(point => [point[0], point[0] / 5])),
      s => (s.outlier = [58]),
      s => (s.outlier = 'yes'),
      s => (s.axes = ['Firing rate']),
      s => (s.units = ['spikes/s', 'cm/s']),
      s => delete s.slope,
      s => (s.slope.step = 0),
      s => (s.slope.step = 0.001),
      s => (s.slope.value = 0.01),
      s => (s.slope.min = 0.35),
      s => (s.intercept.max = -2.5),
      s => (s.goal = [['ration', '<=', 1.05]]),
      s => (s.goal = [['ratio', '<=', '1.05']]),
    ],
    ridge: [
      s => delete s.unit,
      s => (s.cells = 0),
      s => (s.cells = 2.5),
      s => (s.bins = 9),
      s => (s.knows = []),
      s => (s.knows = [1, 1]),
      s => (s.knows = [99]),
      s => (s.knows = 2),
      s => (s.follow = 1.2),
      s => (s.train = 5),
      s => (s.held = 1000),
      s => (s.seed = -1),
      s => (s.seed = 0.5),
      s => (s.from = 0),
      s => (s.perDecade = 0),
      s => (s.penalty.min = 0),
      s => (s.penalty.step = 0.5),
      s => (s.penalty.max = 90),
      s => delete s.penalty,
      s => (s.goal[0][0] = 'gapp'),
    ],
    chance: [
      s => delete s.ways,
      s => (s.ways = 1),
      s => (s.ways = 2.5),
      s => delete s.trials,
      s => (s.trials.min = 0),
      s => (s.trials.max = 4000),
      s => (s.trials.step = 0.5),
      s => (s.trials.value = 41),
      s => delete s.share,
      s => (s.share.max = 120),
      s => (s.share.min = -10),
      s => (s.share.step = 0.1),
      s => (s.decoders = 'many'),
      s => (s.decoders = { value: 0, min: 0, max: 20, step: 1 }),
      s => (s.goal[0][0] = 'score'),
    ],
    kalman: [
      s => delete s.unit,
      s => delete s.variances,
      s => (s.variances = [4]),
      s => (s.variances[1] = 0),
      s => s.variances.reverse(),
      s => (s.variances[0] = -1),
      s => (s.variances[2] = 'one'),
      s => delete s.r,
      s => (s.r.min = 0),
      s => (s.q.max = 40),
      s => (s.q.step = 2),
      s => (s.q.value = 1.5),
      s => (s.goal[0][0] = 'rate'),
    ],
    sentence: [
      s => delete s.weight,
      s => (s.weight.min = -1),
      s => (s.weight.max = 50),
      s => delete s.items,
      s => (s.items = []),
      s => (s.items = [...s.items, ...s.items]),
      s => (s.items[0] = null),
      s => (s.items[0].right = 0),
      s => (s.items[0].right = 4),
      s => (s.items[0].options = s.items[0].options.slice(0, 1)),
      s => (s.items[0].options[1] = null),
      s => (s.items[0].options[1].text = ''),
      s => (s.items[0].options[1].text = s.items[0].options[0].text),
      s => (s.items[0].options[1].text = 'a sentence that is far too long to draw'),
      s => (s.items[0].options[1].signal = 0),
      s => (s.items[0].options[1].signal = 0.9),
      s => (s.items[0].options[1].language = '0.1'),
      s => (s.goal[0][0] = 'rihgt'),
    ],
  };
  const track = [
    s => (s.path = 'up'),
    s => (s.path = [[0, 0]]),
    s => (s.path[0] = [1, 0]),
    s => (s.path[2] = null),
    s => (s.path[2][0] = 3),
    s => (s.path = s.path.map(knot => [knot[0], 4])),
    s => (s.path = [...s.path, [90, 3]]),
    s => (s.noise = 0),
    s => (s.seed = 2.5),
    s => (s.look = 0),
    s => (s.look = 40),
  ];
  const single = [
    s => delete s.before,
    s => (s.before = [2]),
    s => (s.before[1] = 0),
    s => delete s.reading,
    s => (s.reading = s.before[0]),
    s => (s.goal = [['ratio', '<=', 1.05]]),
  ];
  for (const kind of KINDS) {
    const list = ['lab', 'lesson'].flatMap(which => [
      ...edits[kind].map(edit => [which, edit]),
      ...(kind === 'kalman' ? (which === 'lab' ? track : single) : []).map(edit => [which, edit]),
    ]);
    const tried = list.filter(([which]) => which === 'lab').length;
    assert.ok(tried >= 10, `${kind}: ${tried}`);
    for (const [which, edit] of list) {
      const spec = EXAMPLES[kind][which];
      let broken;
      try {
        broken = change(spec, edit);
      } catch {
        continue; // This example has no such part (only the lab brings an outlier, for one).
      }
      assert.equal(call('neuroBenchValid', broken, {}), false, `${kind} ${which}: ${edit}`);
    }
  }
});

test('junk in any field is refused or can still be drawn', () => {
  const junk = [null, 'x', '', 0, -1, 0.5, 1e9, NaN, Infinity, [], {}, [null], true];
  const walk = (value, at = []) =>
    value && typeof value === 'object'
      ? [...(at.length ? [at] : []), ...Object.keys(value).flatMap(key => walk(value[key], [...at, key]))]
      : [at];
  let tried = 0,
    drawn = 0;
  for (const [name, spec] of SPECS)
    for (const at of walk(spec).filter(at => !['title', 'explore', 'task', 'done', 'solve'].includes(at[0])))
      for (const value of junk) {
        const broken = copy(spec),
          parent = at.slice(0, -1).reduce((part, key) => part[key], broken);
        parent[at.at(-1)] = value;
        tried++;
        const where = `${name}: ${at.join('.')} = ${String(value)}`,
          answer = call('neuroBenchValid', broken, {});
        assert.equal(typeof answer, 'boolean', where);
        if (!answer) continue;
        drawn++;
        const made = tool(broken);
        for (const state of corners(made)) {
          const view = call('neuroBenchView', made, state, call('neuroBenchGeom', 320, made), true);
          for (const part of [view.svg, view.read, view.table])
            assert.doesNotMatch(part, /NaN|undefined|Infinity/, where);
        }
      }
  assert.ok(tried > 3000 && drawn > 20, `${tried} tried, ${drawn} drawn`);
});
