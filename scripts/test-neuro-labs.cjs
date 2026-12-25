/* State/handler and real CPython checks. These are not browser or Pyodide walkthroughs. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { spawnSync } = require('node:child_process');
const data = JSON.parse(fs.readFileSync('data/neuro.json'));
const source = fs.readFileSync('neuro.js', 'utf8');
const evaluator = fs.readFileSync('code-evaluator.js', 'utf8');
const instruments = fs.readFileSync('neuro-instruments.js', 'utf8');
const plain = value => JSON.parse(JSON.stringify(value));
function python(code) {
  const result = spawnSync('python3', ['-'], { input: code, encoding: 'utf8', timeout: 5000 });
  return { ok: result.status === 0, stdout: result.stdout || '', stderr: result.stderr || result.error?.message || '' };
}
function element(html = '') {
  let content = html;
  const nodes = new Map();
  const node = {
    children: [],
    value: '',
    dataset: {},
    disabled: false,
    hidden: false,
    readOnly: false,
    appendChild(child) {
      this.children.push(child);
      return child;
    },
    remove() {},
    focus() {},
    scrollIntoView() {},
    addEventListener(type, callback) {
      this['on' + type] = callback;
    },
    classList: { add() {}, remove() {} },
    get html() {
      return content;
    },
    get innerHTML() {
      return content;
    },
    set innerHTML(value) {
      content = value;
      nodes.clear();
    },
    querySelector(selector) {
      return this.querySelectorAll(selector)[0] || null;
    },
    querySelectorAll(selector) {
      if (selector === '[data-manual-trace] textarea')
        return this.querySelector('[data-manual-trace]')?.querySelectorAll('textarea') || [];
      const found = [];
      for (const match of content.matchAll(/<(button|textarea|div|p|pre|input)\b([^>]*)>/g)) {
        const tag = match[1],
          attrs = match[2],
          id = attrs.match(/\bid="([^"]+)"/)?.[1];
        const attr = selector.match(/^\[([^\]]+)\]$/)?.[1];
        if (!(
          selector === tag ||
          selector === '#' + id ||
          (attr && new RegExp('\\b' + attr + '(?:=|\\s|$)').test(attrs))
        ))
          continue;
        const key = id ? '#' + id : String(match.index);
        if (!nodes.has(key)) {
          const end = content.indexOf('</' + tag + '>', match.index + match[0].length);
          const inner = end < 0 ? '' : content.slice(match.index + match[0].length, end);
          const child = element(inner);
          child.disabled = /\bdisabled\b/.test(attrs);
          child.readOnly = /\breadonly\b/.test(attrs);
          child.hidden = /\bhidden\b/.test(attrs);
          if (tag === 'textarea') child.value = inner;
          for (const entry of attrs.matchAll(/data-([a-z-]+)="([^"]*)"/g))
            child.dataset[entry[1].replace(/-([a-z])/g, (_, c) => c.toUpperCase())] = entry[2];
          nodes.set(key, child);
        }
        found.push(nodes.get(key));
      }
      return found;
    },
  };
  return node;
}
function harness(saved = new Map(), content = data) {
  let invalid = 0,
    fail = false,
    lastMain,
    lastRoot,
    mode = 'python';
  const location = new URL('http://localhost/neuro'),
    historyCalls = [],
    events = new Map();
  const storage = {
    paused: false,
    read: (key, fallback) => (saved.has(key) ? JSON.parse(saved.get(key)) : fallback),
    watch() {},
    sessionFailed() {
      invalid++;
      this.paused = true;
    },
    write(key, value) {
      if (fail) {
        this.paused = true;
        return false;
      }
      saved.set(key, JSON.stringify(value));
      return true;
    },
  };
  const context = vm.createContext({
    console,
    Date,
    Math,
    JSON,
    URL,
    URLSearchParams,
    Set,
    Map,
    AbortController,
    Blob,
    setTimeout,
    StudyStorage: storage,
    location,
    LETTERS: ['A', 'B', 'C', 'D'],
    history: Object.fromEntries(
      ['pushState', 'replaceState'].map(name => [
        name,
        (_, __, url) => {
          historyCalls.push(name);
          location.href = new URL(url, location).href;
        },
      ])
    ),
    window: { addEventListener: (name, callback) => events.set(name, callback) },
    document: {
      querySelector() {
        return null;
      },
      createElement: () => ({ click() {} }),
    },
    sectionUrl: () => '/neuro',
    esc: value => String(value ?? ''),
    topbar: () => element(),
    setView: node => {
      lastRoot = node;
    },
    el: html => {
      const node = element(html);
      if (html.includes('<main')) lastMain = node;
      return node;
    },
    fetch: async file => ({
      ok: true,
      json: async () => (file.includes('milestones') ? { milestones: [] } : structuredClone(content)),
    }),
    runPythonCode: async (code, options = {}) => {
      if (mode === 'python') return python(code);
      options.onStatus?.('Running test stub');
      options.onOutput?.({ stdout: 'partial output', stderr: '' });
      return new Promise(resolve =>
        options.signal.addEventListener(
          'abort',
          () => resolve({ ok: false, reason: 'stopped', stdout: 'partial output', stderr: 'Stopped' }),
          { once: true }
        )
      );
    },
  });
  vm.runInContext(evaluator, context);
  vm.runInContext(instruments, context);
  vm.runInContext(source, context);
  return {
    context,
    saved,
    storage,
    events,
    location,
    historyCalls,
    run: code => vm.runInContext(code, context),
    get main() {
      return lastMain;
    },
    get root() {
      return lastRoot;
    },
    get invalid() {
      return invalid;
    },
    set fail(value) {
      fail = value;
    },
    set mode(value) {
      mode = value;
    },
  };
}
(async () => {
  const h = harness();
  await h.run('loadNeuro()');
  let cases = 0;
  for (const lesson of data.neuroCodeLessons) {
    assert.ok(lesson.checks, lesson.id);
    const result = await h.context.neuroCodeEvaluateOJT(lesson.solution, lesson);
    assert.equal(result.passed, true, lesson.id + ': ' + JSON.stringify(result));
    cases += result.cases.length;
    assert.equal(
      (await h.context.neuroCodeEvaluateOJT(lesson.codeExample, lesson)).passed,
      false,
      lesson.id + ' starter has work left'
    );
    assert.equal(
      (await h.context.neuroCodeEvaluateOJT('print(' + JSON.stringify(lesson.expectedOutput) + ')', lesson)).passed,
      false,
      'Printout cannot replace ' + lesson.checks.function
    );
    const output = python(lesson.solution);
    assert.equal(output.ok, true);
    assert.equal(
      output.stdout.trim(),
      lesson.expectedOutput.trim(),
      lesson.id + ' visible example matches the solution'
    );
    assert.ok(lesson.sources.every(item => item.url.startsWith('https://')));
  }
  // One typical slip per exercise. A check that lets it through would call a wrong program right.
  const wrong = {
    'code-variables-voltage': 'def voltage_difference(a, b):\n    return a - b',
    'code-plotting-eeg-series': 'def time_axis(n, r):\n    return [(i + 1) / r for i in range(n)]',
    'code-feature-extraction':
      'def window_features(x):\n    m = sum(x) / len(x)\n    return [m, abs(m), sum(v >= m for v in x)]',
    'code-simple-bci-decoder':
      'def linear_command(f, w, b):\n    s = f[0] * w[0] + f[1] * w[1] + b\n    return [s, "right" if s >= 0 else "left"]',
    'code-weighted-linear-decoder': 'def accuracy(t, w, b):\n    return 1.0',
    'code-closed-loop-rule':
      'def count_outcomes(s, r, t):\n    alarms = [v > t for v in s]\n    return [sum(a and e for a, e in zip(alarms, r)), sum(a and not e for a, e in zip(alarms, r)), sum(e and not a for a, e in zip(alarms, r))]',
    'code-decoder-drift': 'def channel_changes(b, n):\n    return [[y[0] - x[0], y[1] / x[1]] for x, y in zip(b, n)]',
    'code-data-minimization': 'def select_features(r, needed):\n    return {name: r.get(name) for name in needed}',
    'code-adc-microvolts':
      'def to_microvolts(codes, bits, mv):\n    if bits < 1:\n        raise ValueError\n    return [c * mv / 2 ** bits for c in codes]',
    'code-alias': 'def apparent_frequency(hz, rate):\n    return abs(rate - hz)',
    'code-leaky-filter':
      'def leaky_average(x, a):\n    y, out = 0, []\n    for v in x:\n        y += a * (v - y)\n        out.append(y)\n    return out',
    'code-robust-noise': 'def noise_size(x):\n    return sorted(x)[len(x) // 2] / 0.6745',
    'code-refractory': 'def count_short(t):\n    return sum(t[i + 1] - t[i] <= 2 for i in range(len(t) - 1))',
    'code-fit-line':
      'def fit_line(r, s):\n    slope = (s[-1] - s[0]) / (r[-1] - r[0])\n    return [slope, s[0] - slope * r[0]]',
    'code-p-value':
      'import math\ndef p_value(right, trials):\n    if right > trials:\n        raise ValueError\n    return math.comb(trials, right) / 2 ** trials',
    'code-kalman-step':
      'def kalman_step(e, v, r, c, n):\n    if n <= 0:\n        raise ValueError\n    g = v / (v + n)\n    return [e + g * (r - e), (1 - g) * v]',
    'code-collapse':
      'def collapse(s):\n    out = ""\n    for c in s:\n        if c != "_" and not out.endswith(c):\n            out += c\n    return out',
  };
  // Slips in one line of the model solution that an earlier set of cases let through.
  const slips = [
    ['code-abstain-rule', 'elif score > threshold', 'elif score > margin'],
    ['code-closed-loop-rule', 'hits += 1', 'hits = 1'],
    ['code-cursor-step', 'return position + clipped * dt', 'return max(0, position + clipped * dt)'],
    ['code-channel-rescale', '(f - m) / s', '(f - m) // s'],
    ['code-channel-rescale', 'any(min(u) == max(u) for u in use)', 'min(use[-1]) == max(use[-1])'],
    ['code-channel-rescale', 'any(min(u) == max(u) for u in use)', 'any(min(r) == max(r) for r in rest)'],
    ['code-channel-rescale', 'any(min(u) == max(u) for u in use)', 'any(u[0] == u[-1] for u in use)'],
    ['code-channel-rescale', 'any(min(u) == max(u) for u in use)', 'any(s == 0 for s in scales)'],
    ['code-channel-rescale', 'spread(u) for u in use', 'spread(r) for r in rest'],
    ['code-fit-line', 'min(rates) == max(rates)', 'len(set(rates)) == len(rates) == 1'],
    ['code-fit-line', 'min(rates) == max(rates)', 'sum((r - sum(rates) / len(rates)) ** 2 for r in rates) == 0'],
    ['code-latency-budget', 'any(d < 0 for d in delays_ms)', 'any(d <= 0 for d in delays_ms)'],
    ['code-confidence-gate', 'if distance < 0', 'if score < 0'],
    ['code-on-device-summary', 'min(samples) == max(samples)', 'samples[0] == samples[-1]'],
    ['code-data-minimization', 'if name in record:\n    ', 'if name not in record:\n            break\n'],
    ['code-capstone-pipeline', 'count_events(clean, threshold)', 'len([v for v in clean if v <= threshold])'],
  ].map(([id, line, slip]) => {
    const model = data.neuroCodeLessons.find(x => x.id === id).solution;
    assert.ok(model.includes(line), id + ': ' + line);
    return [id, model.replace(line, slip)];
  });
  for (const [id, code] of [...Object.entries(wrong), ...slips]) {
    assert.equal(python(code).ok, true, id + ' slip is Python that runs');
    assert.equal(
      (
        await h.context.neuroCodeEvaluateOJT(
          code,
          data.neuroCodeLessons.find(x => x.id === id)
        )
      ).passed,
      false,
      id + ' common mistake is detected'
    );
  }
  const plot = {
    title: 'Five values',
    description: 'Made up for this test.',
    values: [2, -1, 8, 3, -2],
    sampleRateHz: 5,
    unit: 'µV',
  };
  assert.equal(h.context.neuroValidSeries(plot), true);
  for (const series of [...data.neuroCodeLessons, ...data.simulations].map(x => x.series).filter(Boolean)) {
    assert.equal(h.context.neuroValidSeries(series), true);
    const markup = h.context.neuroSeriesMarkup(series);
    assert.ok(markup.includes(series.xLabel || 'Time (s)'));
    assert.ok(markup.includes((series.yLabel || 'Amplitude') + ' (' + series.unit + ')'));
    assert.match(markup, /scope="col"/);
    assert.ok(!markup.includes('NaN') && !markup.includes('Infinity'));
    // Two drawings of the same figure: one for wide screens, one for phones. Only one is shown at a time.
    const drawings = markup.match(/<div class="neuro-fig-(?:wide|slim)">[\s\S]*?<\/svg>/g);
    assert.equal(drawings?.length, 2, series.title);
    for (const drawing of drawings) {
      // A dense trace is drawn as a line alone, a sparse one shows every sample.
      const dots = (drawing.match(/class="neuro-fig-dot"/g) || []).length;
      assert.ok(dots === series.values.length || (dots === 0 && series.values.length > 40), series.title);
      const rings = (drawing.match(/class="neuro-series-marker"/g) || []).length;
      assert.equal(rings, (series.markerIndices || []).length, series.title);
    }
  }
  // A unit's figure sits under the lesson or inside one of its sections.
  const figures = data.learningPaths[0].steps.flatMap(step => {
    const unit = data.unitLessons[String(step.order)],
      own = [unit.figure, ...(unit.sections || []).map(part => part.figure)].filter(Boolean);
    assert.ok(own.length, step.id + ' has a figure');
    return own;
  });
  for (const figure of figures) {
    assert.equal(h.context.neuroValidFigure(figure), true, figure.title);
    const markup = h.context.neuroFigureMarkup(figure);
    if (figure.kind === 'picture') {
      assert.ok(fs.existsSync(figure.src), figure.src);
      assert.equal((markup.match(/<li>/g) || []).length, figure.marks.length, figure.title + ' names every number');
      assert.match(markup, /nx-pic-credit/, figure.title + ' credits its source');
      continue;
    }
    if (figure.kind === 'flow') {
      for (const step of figure.steps) assert.ok(markup.includes(step.name), figure.title + ' shows ' + step.name);
      continue;
    }
    assert.match(markup, /<svg /, figure.title);
    assert.match(markup, /scope="col"/, figure.title + ' has an exact-values table');
    assert.ok(!/NaN|Infinity|undefined/.test(markup), figure.title + ' renders only finite values');
  }
  assert.deepEqual(
    [...new Set(figures.map(figure => figure.kind))].sort(),
    ['bars', 'events', 'flow', 'live', 'picture', 'scatter', 'series'],
    'Every figure kind is exercised'
  );
  for (const bad of [
    { kind: 'bars', title: 'x', description: 'y', unit: 'Hz', labels: ['a'], values: [Number.NaN] },
    { kind: 'bars', title: 'x', description: 'y', unit: 'Hz', labels: ['a', 'b'], values: [1] },
    {
      kind: 'scatter',
      title: 'x',
      description: 'y',
      xLabel: 'a',
      yLabel: 'b',
      groups: ['l', 'r'],
      points: [{ x: 1, y: 1, group: 2 }],
    },
    { kind: 'events', title: 'x', description: 'y', durationS: 1, rows: [{ label: 'a', times: [2] }] },
    {
      kind: 'series',
      title: 'x',
      description: 'y',
      unit: 'mV',
      sampleRateHz: 1,
      values: [1, 2],
      compare: { label: 'c', values: [1] },
    },
    { kind: 'pie', title: 'x', description: 'y' },
  ])
    assert.equal(h.context.neuroFigureMarkup(bad), '', 'Malformed figures render nothing');
  assert.equal(h.context.neuroValidSeries({ ...plot, sampleRateHz: 0 }), false);
  assert.equal(h.context.neuroValidSeries({ ...plot, values: [NaN] }), false);
  assert.equal(h.context.neuroSeriesMarkup(null), '');
  assert.match(h.context.neuroSeriesMarkup({ ...plot, values: [0] }), /<circle/);
  for (const sim of data.simulations) {
    assert.ok(
      data.topics.some(topic => topic.id === sim.relatedTopicId),
      sim.id + ' topic exists'
    );
    h.context.renderNeuroSim(sim.id);
    const record = h.run('NEURO_PROG.simWork')[sim.id];
    const bad = (sim.bestAnswerIndex + 1) % sim.choices.length;
    h.main
      .querySelectorAll('[data-sim-choice]')
      .find(button => Number(button.dataset.simChoice) === bad)
      .onclick();
    const answeredAt = record.answers.simulation.answeredAt;
    assert.equal(record.answers.simulation.chosen, bad);
    assert.ok(h.main.html.includes('First answer needs review'));
    h.main
      .querySelectorAll('[data-sim-choice]')
      .find(button => Number(button.dataset.simChoice) === sim.bestAnswerIndex)
      .onclick();
    assert.equal(record.answers.simulation.chosen, bad);
    assert.equal(record.answers.simulation.answeredAt, answeredAt);
    const input = h.main.querySelector('#sim-debrief');
    input.value = 'The supplied denominator describes only this synthetic example.';
    input.oninput();
    h.main.querySelector('#sim-complete').onclick();
    const at = record.completedAt;
    assert.ok(at);
    assert.equal(h.context.neuroCompleteSim(record), false);
    assert.equal(record.completedAt, at);
    assert.equal(h.main.querySelector('#sim-debrief').readOnly, true);
    assert.equal(h.context.neuroValidSimWork(record), true);
  }
  assert.deepEqual(plain(h.run('NEURO_PROG.sims')), {}, 'New comparisons do not overwrite legacy simulation history');
  const changed = structuredClone(data);
  changed.simulations.forEach(sim => {
    sim.title = 'Changed title';
    sim.choices[0].label = 'Changed option';
  });
  const reload = harness(h.saved, changed);
  await reload.run('loadNeuro()');
  reload.context.renderNeuroSim(data.simulations[0].id);
  assert.ok(reload.main.html.includes(data.simulations[0].title));
  assert.ok(!reload.main.html.includes('Changed title'));
  assert.equal(reload.location.search, '?sim=' + data.simulations[0].id);
  reload.context.renderNeuroSimLibrary();
  assert.equal(reload.location.search, '?view=sims');
  assert.equal(reload.historyCalls.at(-1), 'pushState', 'Different labs retain a Back entry');
  reload.context.neuroRoute('unit-1', 'lesson');
  reload.context.neuroRoute('unit-1', 'recall');
  assert.equal(reload.historyCalls.at(-1), 'replaceState', 'Stage changes do not flood Back history');
  reload.location.href = 'http://localhost/neuro?sim=' + data.simulations[1].id;
  await reload.context.renderNeuroEngineering({ fromUrl: true });
  assert.ok(reload.main.html.includes(data.simulations[1].title));
  const damaged = JSON.parse(h.saved.get('cs-neuro'));
  damaged.simWork[data.simulations[0].id].answers.simulation.chosen = 99;
  const badSaved = new Map([['cs-neuro', JSON.stringify(damaged)]]),
    bad = harness(badSaved);
  assert.equal(bad.invalid, 1);
  assert.equal(badSaved.get('cs-neuro'), JSON.stringify(damaged));
  const failed = harness();
  await failed.run('loadNeuro()');
  failed.context.renderNeuroSim(data.simulations[0].id);
  failed.fail = true;
  failed.main.querySelectorAll('[data-sim-choice]')[0].onclick();
  assert.equal(failed.storage.paused, true);
  assert.ok(!failed.main.html.includes('sim-debrief'), 'Failed answer save must not reveal feedback');
  assert.equal(
    JSON.parse(failed.saved.get('cs-neuro')).simWork[data.simulations[0].id].answers.simulation.chosen,
    undefined
  );
  failed.fail = false;
  failed.storage.paused = false;
  failed.run('saveNeuroProg()');
  failed.events.get('study-storage-recovered')();
  await new Promise(resolve => setImmediate(resolve));
  assert.ok(
    failed.main.html.includes('sim-debrief'),
    'Recovery returns to the saved simulation and reveals retained answer'
  );

  // Exercise the same controls used by the Python editor, without simulating browser rendering.
  const code = data.neuroCodeLessons.find(x => x.id === 'code-variables-voltage'),
    shell = element();
  const c = harness();
  await c.run('loadNeuro()');
  let continued = 0;
  c.context.mountNeuroCodeSandbox(code, code.id, { requirePass: true, onDone: () => continued++ }, shell);
  const sandbox = shell.children[0],
    button = name => sandbox.querySelector('[data-' + name + ']');
  button('trace-code').onclick();
  let host = button('manual-trace');
  assert.equal(host.querySelector('#trace-reveal').disabled, true);
  host.querySelectorAll('[data-trace-prediction]').forEach((input, i) => {
    input.value = i === 0 ? '20' : 'I predict -5';
    input.oninput();
  });
  host.querySelector('#trace-reveal').onclick();
  assert.equal(host.querySelectorAll('[data-trace-prediction]')[0].readOnly, true);
  const work = c.run('NEURO_PROG.code')[code.id].current;
  assert.deepEqual(plain(work.manualTrace.predictions), ['20', 'I predict -5']);
  assert.equal(c.context.neuroWorkComplete(work), false);
  const comparison = host.querySelector('#trace-comparison');
  comparison.value = 'Subtracting a negative resting value makes the example difference positive.';
  comparison.oninput();
  host.querySelector('#trace-complete').onclick();
  const traceAt = work.manualTrace.completedAt;
  assert.ok(traceAt);
  assert.equal(c.context.neuroWorkComplete(work), true);
  assert.equal(work.attempts.length, 0);
  assert.match(c.context.neuroCodeEvidenceLabel(work), /has not passed Python/);
  assert.equal(button('continue-row').hidden, false);
  button('code-done').onclick();
  button('code-done').onclick();
  assert.equal(continued, 1);
  c.mode = 'stall';
  const pending = button('run-code').onclick();
  assert.equal(button('stop-code').hidden, false);
  assert.equal(sandbox.querySelector('#neuro-code-editor').readOnly, true);
  assert.equal(button('trace-code').disabled, true);
  button('stop-code').onclick();
  await pending;
  assert.equal(work.lastRun.reason, 'stopped');
  assert.equal(work.attempts.length, 0);
  assert.equal(button('stop-code').hidden, true);
  assert.equal(sandbox.querySelector('#neuro-code-editor').readOnly, false);
  assert.equal(work.manualTrace.completedAt, traceAt);
  const checking = button('check-code').onclick();
  button('stop-code').onclick();
  await checking;
  assert.equal(work.attempts.at(-1).passed, false);
  assert.equal(work.attempts.at(-1).reason, 'stopped');
  c.mode = 'python';
  const editor = sandbox.querySelector('#neuro-code-editor');
  editor.value = code.solution;
  editor.oninput();
  await button('check-code').onclick();
  assert.equal(work.attempts.at(-1).passed, true);
  assert.ok(c.context.neuroCodeEvidenceLabel(work).includes(`${code.checks.cases.length}/${code.checks.cases.length}`));
  const stored = harness(c.saved);
  assert.equal(stored.invalid, 0);
  assert.equal(stored.run('NEURO_PROG.code')[code.id].current.manualTrace.completedAt, traceAt);
  const malformed = JSON.parse(c.saved.get('cs-neuro'));
  malformed.code[code.id].current.manualTrace.predictions = [];
  assert.equal(harness(new Map([['cs-neuro', JSON.stringify(malformed)]])).invalid, 1);
  console.log(
    `Neuro labs: ${data.neuroCodeLessons.length} reference functions / ${cases} CPython cases, ${Object.keys(wrong).length + slips.length} wrong algorithms, ${data.simulations.length} saved simulation journeys, immutable first choices/content, plot math/labels, recovery/routes, manual trace without false pass and Stop/retry handlers passed. Browser/Pyodide checks remain separate.`
  );
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
