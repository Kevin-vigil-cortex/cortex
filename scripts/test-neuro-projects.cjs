/* Reference Python is executed in CPython; this does not verify the browser runtime. */
const { test } = require('node:test'),
  assert = require('node:assert/strict');
const fs = require('node:fs'),
  vm = require('node:vm'),
  { spawnSync } = require('node:child_process');
const crypto = require('node:crypto').webcrypto;
const Core = require('../neuro-project-engine.js'),
  Backup = require('../study-backup.js');
const data = JSON.parse(fs.readFileSync('data/neuro-projects.json')),
  projects = data.projects;
const clone = value => JSON.parse(JSON.stringify(value));
const context = vm.createContext({
  Date,
  Math,
  JSON,
  Map,
  console,
  runPythonCode: async code => {
    const output = spawnSync('python3', ['-'], { input: code, encoding: 'utf8', timeout: 5000, maxBuffer: 2000000 });
    return {
      ok: output.status === 0,
      stdout: output.stdout || '',
      stderr: output.stderr || output.error?.message || '',
    };
  },
});
vm.runInContext(fs.readFileSync('code-evaluator.js', 'utf8'), context);
const evaluate = (code, project) => context.neuroCodeEvaluateOJT(code, project, () => {});
const memo = {
  result: 'Eight of the 24 samples reach the threshold, and they form six separate bumps in the trace.',
  limitation: 'The function only sees numbers, so it cannot tell a spike from a loose wire or a movement.',
  next: 'I would raise the threshold in small steps and count the bumps again after every single step.',
};
const passed = project => ({
  passed: true,
  message: 'Listed cases passed.',
  cases: project.checks.cases.map(() => ({
    passed: true,
    actual: 'recorded value',
    expected: 'reference value',
    argsPreserved: true,
  })),
});

test('all six reference implementations pass the 57 documented input cases in CPython', async () => {
  assert.equal(projects.length, 6);
  let checks = 0;
  for (const project of projects) {
    Core.validateProject(project);
    assert.equal(await Core.inputDigest(project, crypto), project.inputSha256);
    const result = await evaluate(project.solution, project);
    assert.equal(result.passed, true, project.id + ': ' + JSON.stringify(result));
    assert.ok(result.cases[0].value);
    checks += result.cases.length;
    assert.equal((await evaluate(project.starter, project)).passed, false, 'An unimplemented starter cannot pass');
  }
  assert.equal(checks, 57);
});
test('plausible wrong algorithms fail beyond the original example', async () => {
  const mutants = [
    'import json\ndef analyze_signal(samples, threshold, sample_rate_hz):\n    return json.loads(' +
      JSON.stringify(JSON.stringify(projects[0].checks.cases[0].expected)) +
      ')',
    projects[1].solution.replaceAll('i - start', '1'),
    projects[2].solution.replace('samples[max(0, i - window + 1):i + 1]', 'samples[i:min(len(samples), i + window)]'),
    projects[3].solution.replace(/ {4}bias = -0\.5[^\n]+/, '    bias = 0.0'),
    projects[4].solution.replace('positions[max(0, t - delay_steps)]', 'positions[t]'),
    projects[5].solution.replace("remove_baseline(channel, data['window'])['residual']", 'channel'),
  ];
  for (let i = 0; i < projects.length; i++)
    assert.equal((await evaluate(mutants[i], projects[i])).passed, false, 'Weak algorithm passed ' + projects[i].id);
});
test('every rule in a task has a case, so a program that forgets one of them fails', async () => {
  const slips = [
    // [project, line of the solution, the same line with a slip]
    [0, 'if x >= threshold]', 'if i and x >= threshold]'],
    [0, 'sample_rate_hz <= 0', 'sample_rate_hz == 0'],
    [1, 'min(range(start, i), key=lambda j: samples[j])', 'samples.index(min(samples[start:i]))'],
    [1, 'multiplier <= 0', 'multiplier == 0'],
    [1, ' or sample_rate_hz <= 0', ''],
    [2, '    _values(samples)\n', ''],
    [2, 'window < 1', 'window == 0'],
    [2, 'type(window) is not int', 'window is True'],
    [3, 'len(row) != dimensions', 'len(row) > dimensions'],
    [3, 'set(train_y) != {-1, 1}', '-1 not in train_y'],
    [3, 'set(train_y) != {-1, 1}', '1 not in train_y'],
    [4, ' or gain < 0', ''],
    [4, ' or delay_steps < 0', ''],
    [4, ' or max_speed <= 0', ''],
    [4, ' or dt <= 0', ''],
    [5, " + decoder['bias']\n", '\n'],
    [5, 'abs(score) <=', 'abs(row[1] - row[0]) <='],
    [5, 'abs(score) <=', 'abs(score) <'],
    [5, "data['hold_steps'] < 1", "data['hold_steps'] == 0"],
    [5, 'len(trial) != 2', 'len(trial) < 2'],
  ];
  await Promise.all(
    slips.map(async ([index, line, slip]) => {
      const project = projects[index],
        code = project.solution.replace(line, slip);
      assert.notEqual(code, project.solution, line);
      assert.equal((await evaluate(code, project)).passed, false, `${project.id}: ${line} -> ${slip}`);
    })
  );
});
test('all project input checksums survive saved JSON and the known signed-zero record remains recoverable', async () => {
  for (const project of projects) {
    const saved = clone(Core.create(project, 'saved-json-round-trip', 1));
    assert.equal(await Core.verifyInputs(saved.content, crypto), true, project.id);
    assert.equal(await Core.inputDigest(project, crypto), await Core.inputDigest(saved.content, crypto));
  }
  const legacy = clone(projects.find(project => project.id === 'spike-detector'));
  legacy.revision = 1;
  legacy.inputSha256 = 'fc384baf91e4481bc8d5bd48b57b8c521b7a85921179910271f35018e96e26f2';
  assert.equal(await Core.verifyInputs(legacy, crypto), true);
  legacy.checks.cases[0].args[0][0] += 0.1;
  assert.equal(await Core.verifyInputs(legacy, crypto), false, 'Compatibility must not accept changed samples');
});
test('independent numerical checks verify sample duration, grouping, baseline edges and centroid geometry', () => {
  const sample = projects[0].checks.cases[0],
    x = sample.args[0],
    result = sample.expected;
  assert.equal(result.sample_count, x.filter(v => v >= -50).length);
  assert.equal(result.duration_s, 0.024);
  assert.notEqual(result.duration_s, (x.length - 1) / sample.args[2]);
  const detector = projects[1].checks.cases[0],
    values = detector.args[0],
    mean = values.reduce((a, b) => a + b) / values.length;
  const threshold = mean - 3.5 * Math.sqrt(values.reduce((s, v) => s + (v - mean) ** 2, 0) / values.length);
  assert.ok(Math.abs(threshold - detector.expected.threshold) < 1e-10);
  const groups = [];
  values.forEach((v, i) => {
    if (v < threshold) {
      if (i === 0 || values[i - 1] >= threshold) groups.push([]);
      groups.at(-1).push(i);
    }
  });
  assert.deepEqual(
    groups.map(group => group.length),
    detector.expected.events.map(e => e.width_samples)
  );
  for (const event of detector.expected.events) assert.equal(event.width_ms, event.width_samples / 2);
  const edge = projects[2].checks.cases.find(c => c.args[0].length === 3 && c.args[1] === 2);
  assert.deepEqual(edge.args[0], [2, 4, 6]);
  assert.deepEqual(edge.expected, { baseline: [2, 3, 5], residual: [0, 1, 1] });
  const decoder = projects[3].checks.cases[0],
    [rows, labels, heldout] = decoder.args;
  const centers = [-1, 1].map(label =>
    [0, 1].map(
      j =>
        rows.filter((_, i) => labels[i] === label).reduce((s, row) => s + row[j], 0) /
        labels.filter(y => y === label).length
    )
  );
  const distance = (row, center) => row.reduce((s, x, j) => s + (x - center[j]) ** 2, 0);
  assert.deepEqual(
    heldout.map(row => (distance(row, centers[1]) < distance(row, centers[0]) ? 1 : -1)),
    decoder.expected.test_predictions
  );
});
test('delayed cursor outputs obey the recurrence, saturation and complete capstone chain', () => {
  for (const example of projects[4].checks.cases.filter(c => !c.raises)) {
    const [targets, gain, delay, speed, dt] = example.args,
      { positions, commands } = example.expected;
    assert.equal(positions.length, targets.length + 1);
    assert.equal(commands.length, targets.length);
    targets.forEach((target, t) => {
      const u = Math.max(-speed, Math.min(speed, gain * (target - positions[Math.max(0, t - delay)])));
      assert.ok(Math.abs(commands[t] - u) < 1e-10);
      assert.ok(Math.abs(positions[t + 1] - positions[t] - u * dt) < 1e-10);
    });
  }
  const first = projects[5].checks.cases[0],
    settings = first.args[0],
    output = first.expected;
  assert.deepEqual(output.train_features, [
    [3, 1],
    [3, 1],
    [1, 3],
    [1, 3],
  ]);
  assert.deepEqual(output.test_features, [
    [3, 1],
    [1, 3],
    [2, 2],
    [1, 3],
  ]);
  assert.deepEqual(output.predictions, [-1, 1, 0, 1]);
  assert.equal(output.positions.length, settings.test_trials.length * settings.hold_steps + 1);
  assert.ok(!Object.hasOwn(settings, 'test_labels'));
  assert.ok(!Object.hasOwn(settings, 'testLabels'));
  // A score inside the margin or on its edge is a 0, and a 0 leaves the target where it was.
  for (const { args, expected } of projects[5].checks.cases.filter(c => !c.raises)) {
    const { margin, hold_steps: hold } = args[0];
    let target = 0;
    expected.predictions.forEach((prediction, i) => {
      const [a, b] = expected.test_features[i],
        score = expected.weights[0] * a + expected.weights[1] * b + expected.bias;
      assert.equal(prediction, Math.abs(score) <= margin ? 0 : Math.sign(score));
      target = prediction || target;
      assert.deepEqual(expected.targets.slice(i * hold, (i + 1) * hold), Array(hold).fill(target));
    });
  }
  const [silent, edge, biased, dead] = [
    'no spikes in any test trial',
    'edge of the margin',
    'the bias is not 0',
    'the first channel is dead',
  ].map(name => projects[5].checks.cases.find(item => item.label.includes(name)));
  assert.ok(
    silent.expected.positions.every(position => position === 0),
    'Without spikes the cursor never moves'
  );
  assert.deepEqual(edge.expected.predictions, [-1, 0, 0, 1]);
  assert.equal(biased.expected.bias, -2.5);
  assert.deepEqual(biased.expected.predictions, [-1, 0, 1]);
  assert.deepEqual(dead.expected.predictions, [1, 1, 1], 'A margin does not catch a dead channel');
});
test('project completion freezes the prediction, code result and memo without changing legacy records', () => {
  const original = clone(projects[0]),
    work = Core.create(original, 'first-project', 1000),
    legacy = { passed: true, ts: 50 };
  original.prompt = 'Changed source';
  assert.notEqual(work.content.prompt, original.prompt);
  assert.throws(() => Core.begin(work, 'missing-prediction', 1100));
  Core.edit(work, 'prediction', 'Eight qualifying samples, not eight neurons.');
  Core.edit(work, 'draft', 'def analyze_signal(*args): return {}');
  const attempt = Core.begin(work, 'first-check', 1200);
  assert.equal(Core.edit(work, 'prediction', 'Rewrite after seeing output'), false);
  assert.equal(Core.finish(work, attempt.id, passed(work.content), 1300), true);
  assert.equal(Core.complete(work, 1400), false);
  for (const key of Core.MEMO) Core.edit(work, key, 'ok');
  assert.equal(Core.complete(work, 1400), false, 'Three times ok does not finish a project');
  for (const key of Core.MEMO) Core.edit(work, key, memo[key]);
  Core.edit(work, 'draft', 'changed');
  assert.equal(Core.ready(work), false);
  Core.edit(work, 'draft', attempt.draft);
  assert.equal(Core.complete(work, 1500), true);
  assert.equal(Core.edit(work, 'result', 'Later rewrite'), false);
  assert.equal(Core.complete(work, 1600), false);
  Core.validateWork(work);
  assert.deepEqual(legacy, { passed: true, ts: 50 });
});
test('interruption retains code and first prediction without a pass; broken saved output is rejected', () => {
  const work = Core.create(projects[0], 'interrupted-project', 1000);
  Core.edit(work, 'prediction', 'My prediction');
  const attempt = Core.begin(work, 'pending-check', 1100);
  assert.equal(Core.interrupt(work), true);
  assert.equal(Core.ready(work), false);
  assert.equal(Core.finish(work, attempt.id, passed(work.content)), false);
  Core.validateWork(work);
  for (const damage of [
    w => (w.content.preview.samples = 'broken'),
    w => (w.firstPrediction = null),
    w => {
      w.attempts[0].status = 'done';
      w.attempts[0].result = { passed: false, message: 'failed', cases: {} };
    },
  ]) {
    const value = clone(work);
    damage(value);
    assert.throws(() => Core.validateWork(value));
  }
});
test('portable project code is plain text while older HTML snapshots retain markup validation', async () => {
  const work = Core.create(projects[0], 'portable-project', 1000);
  work.draft = 'def f(x, cutoff):\n    if x<cutoff:\n        return "<script>plain code string</script>"\n';
  const records = {
    'cs-neuro': JSON.stringify({
      projects: { [work.content.id]: { current: work, history: [] } },
      milestones: { old: { passed: true } },
    }),
  };
  const file = await Backup.create(records, 'local', { crypto });
  assert.deepEqual((await Backup.parse(file, { crypto })).data, records);
  await assert.rejects(
    () =>
      Backup.create(
        { 'cs-neuro': JSON.stringify({ units: { old: { content: '<script>not allowed</script>' } } }) },
        'local',
        { crypto }
      ),
    /HTML/
  );
});
test('new project prerequisite records must identify actual units and the preceding completed project', () => {
  const project = projects[1];
  assert.equal(Core.unlocked(project, [project.prerequisites.at(-1)], null), false);
  assert.equal(Core.unlocked(project, project.prerequisites, null), false);
  assert.equal(
    Core.unlocked(project, project.prerequisites, { history: [{ completedAt: 1234 }], current: null }),
    true
  );
});
test('saved check strings mark truncation with the full length instead of cutting silently', async () => {
  const project = projects[4],
    long = project.checks.cases.findIndex(c => !c.raises && JSON.stringify(c.expected).length > 2000);
  assert.ok(long >= 0, 'The cursor project has an expected value beyond the 2000-character view');
  const result = await evaluate(
    'def control_cursor(targets, gain, delay_steps, max_speed, dt):\n    return {"positions": [0.0] * (len(targets) + 1), "commands": [123456789.0] * len(targets)}\n',
    project
  );
  assert.equal(result.passed, false);
  const item = result.cases[long];
  assert.match(item.expected, /… \(truncated; full length \d+ characters\)$/);
  assert.match(item.actual, /… \(truncated; full length \d+ characters\)$/);
  assert.ok(Number(item.expected.match(/full length (\d+)/)[1]) > 2000);
  const short = result.cases.find(c => c.expected.length < 200);
  assert.ok(short);
  assert.doesNotMatch(short.expected, /truncated/);
  const reference = await evaluate(project.solution, project);
  assert.match(reference.cases[long].actual, /truncated/);
  assert.equal(reference.cases[long].passed, true);
});
test('a memo answer needs 12 words, and the one about the result a number', () => {
  const words = count => Array.from({ length: count }, (_, i) => 'word' + 'x'.repeat(i)).join(' ');
  assert.deepEqual(Core.memoState('limitation', words(11)), { words: 11, number: true, done: false });
  assert.deepEqual(Core.memoState('limitation', words(12)), { words: 12, number: true, done: true });
  assert.deepEqual(Core.memoState('result', words(12)), { words: 12, number: false, done: false });
  assert.equal(Core.memoState('result', words(11) + ' -62.0').done, true);
  assert.equal(Core.memoState('next', '. , - ... ! ? ; : / ( ) * + =').words, 0, 'Punctuation is not a word');
  assert.equal(Core.memoState('next', undefined).words, 0);
});
test('every project brings a starter with the right shape, steps, hints and a small example that is true', async () => {
  for (const project of projects) {
    const wanted = project.checks.cases[0].expected,
      first = (await evaluate(project.starter, project)).cases[0].value;
    assert.deepEqual(Object.keys(first).sort(), Object.keys(wanted).sort(), project.id);
    for (const key of Object.keys(wanted))
      assert.equal(
        Array.isArray(first[key]) ? 'list' : typeof first[key],
        Array.isArray(wanted[key]) ? 'list' : typeof wanted[key]
      );
    assert.ok(project.steps.length >= 3 && project.steps.length <= 5);
    project.steps.forEach((_, i) => assert.ok(project.starter.includes(`    # ${i + 1}. `), project.id));
    assert.ok(project.hints.length >= 1);
    const small = { ...project, checks: { ...project.checks, cases: [project.example], captureResultIndices: [0] } };
    assert.equal((await evaluate(project.solution, small)).passed, true, project.id);
    assert.equal((await evaluate(project.starter, small)).passed, false, project.id);
    for (const item of project.newPython) {
      const shown = spawnSync('python3', ['-'], { input: item.code, encoding: 'utf8' });
      assert.equal(shown.status, 0, item.code);
      assert.ok(shown.stdout.trim(), 'A new piece of Python shows something');
    }
  }
});
test('the numbers in the project texts are the numbers in the data', () => {
  const [viewer, detector, drift, decoder, cursor, capstone] = projects;
  const says = (text, ...parts) =>
    parts.forEach(part => assert.ok(text.includes(part), part + ' is missing in: ' + text));
  const mean = values => values.reduce((a, b) => a + b, 0) / values.length,
    spread = values => Math.sqrt(mean(values.map(v => (v - mean(values)) ** 2)));
  assert.match(viewer.prompt, /sample_count counts the samples that reached the threshold, not all samples/);
  assert.equal(viewer.checks.cases[0].expected.sample_count, 8);
  // The fifth dip stays above the threshold because the spikes themselves widen the spread.
  const { args, expected } = detector.checks.cases[0],
    [samples] = args;
  assert.equal(expected.events.length, 4);
  assert.equal(samples[117], -62);
  assert.ok(samples[117] > expected.threshold);
  const lows = [28, 71, 117, 163, 209],
    quiet = samples.filter((v, i) => lows.every(low => Math.abs(i - low) > 2));
  assert.equal(quiet.length, samples.length - 25);
  assert.equal(Math.round(spread(quiet)), 6);
  says(detector.look.answer, '-62.0', expected.threshold.toFixed(1), spread(samples).toFixed(1), 'about 6 µV');
  const sizes = samples.map(Math.abs).sort((a, b) => a - b),
    noise = (sizes[119] + sizes[120]) / 2 / 0.6745;
  says(detector.extension, 'median', '0.6745', noise.toFixed(1), (-3.5 * noise).toFixed(1));
  const dips = samples.filter((v, i) => v < -3.5 * noise && !(samples[i - 1] < -3.5 * noise)).length;
  assert.equal(dips, 5, 'The median method finds all five');
  // Windows 5, 1 and 15 on one and the same signal.
  assert.deepEqual(
    drift.checks.cases.slice(0, 3).map(c => c.args[1]),
    [5, 1, 15]
  );
  drift.checks.cases.slice(1, 3).forEach(c => assert.deepEqual(c.args[0], drift.checks.cases[0].args[0]));
  const residual = drift.checks.cases.slice(0, 3).map(c => c.expected.residual);
  assert.ok(residual[1].every(v => v === 0));
  assert.deepEqual(
    residual.map(v => Math.round(v[11])),
    [-11, 0, -14]
  );
  assert.deepEqual(
    residual.map(v => mean(v.slice(-10)).toFixed(1)),
    ['0.3', '0.0', '1.1']
  );
  says(drift.look.answer, '14 µV', '11 µV', '1.1 µV', '0.3 µV');
  // One held-out point lies exactly on the line.
  assert.match(decoder.prompt, /labels are the numbers -1 and \+1/);
  const line = decoder.checks.cases[0].expected;
  assert.equal(line.weights[0] * 3 + line.weights[1] * 3 + line.bias, 0);
  assert.deepEqual(decoder.preview.test[2], [3, 3]);
  assert.equal(decoder.preview.testLabels[2], -1);
  assert.equal(line.test_predictions[2], -1, 'A tie is not above 0, as in the units');
  says(decoder.look.answer, '(3, 3)', 'exactly on the line');
  // The lower end of the exact 95% interval for 4 of 4.
  assert.equal((0.025 ** (1 / 4)).toFixed(2), '0.40');
  says(decoder.look.answer, '40%');
  // How far the cursor shoots past the first target, for 80, 0 and 150 ms.
  const past = cursor.checks.cases.slice(0, 3).map(c => Math.max(...c.expected.positions.slice(5, 61)) - 1);
  assert.deepEqual(
    past.map(v => Math.round(Math.max(0, v) * 100)),
    [9, 0, 37]
  );
  says(cursor.look.answer, '9%', '37%');
  assert.ok(cursor.sources.length >= 3);
  assert.deepEqual(capstone.checks.cases[0].expected.predictions, [-1, 1, 0, 1]);
  says(capstone.modelMemo.result, '3 of 4', 'Trial 3');
  assert.deepEqual(capstone.preview.testLabels, [-1, 1, -1, 1]);
});
test('runs from the first edition stay valid, finished or not, and an unfinished one can be set aside', () => {
  for (const project of projects) {
    const old = clone(project);
    for (const key of Core.TEACHING) delete old[key];
    old.revision = 1;
    const work = Core.create(old, 'old-run', 1000);
    Core.edit(work, 'prediction', 'An old prediction');
    Core.finish(work, Core.begin(work, 'old-check', 1100).id, passed(old), 1200);
    // The first edition finished a project with any three non-empty answers.
    const finished = clone(work);
    for (const key of Core.MEMO) finished.memo[key] = 'ok';
    finished.completedAt = 1300;
    finished.completion = { attemptId: 'old-check', memo: clone(finished.memo), assisted: false };
    finished.runId = 'old-finished-run';
    assert.equal(Core.validateRecords({ [project.id]: { current: finished, history: [] } }), true);
    assert.equal(Core.completed({ current: finished, history: [] }), true);
    const records = {
      [project.id]: { current: Core.create(project, 'new-run', 2000), history: [finished], earlier: [work] },
    };
    assert.equal(Core.validateRecords(records), true);
    assert.throws(() =>
      Core.validateRecords({ [project.id]: { ...records[project.id], earlier: [{ ...work, runId: 'new-run' }] } })
    );
    assert.throws(() => Core.validateRecords({ [project.id]: { ...records[project.id], history: [work] } }));
  }
  const broken = clone(projects[0]);
  broken.steps = ['Only one step'];
  assert.throws(() => Core.validateProject(broken));
});
test('a long evening of checks keeps the first check, the first pass and the last ten', () => {
  const work = Core.create(projects[0], 'long-evening', 1000);
  Core.edit(work, 'prediction', 'It will take a while');
  for (let i = 0; i < 30; i++) {
    Core.edit(work, 'draft', 'attempt ' + i);
    const attempt = Core.begin(work, 'check-' + i, 1100 + i);
    Core.finish(work, attempt.id, i === 7 ? passed(work.content) : { passed: false, message: 'Not yet' }, 1200 + i);
  }
  assert.deepEqual(
    work.attempts.map(a => a.id),
    ['check-0', 'check-7', ...Array.from({ length: 10 }, (_, i) => 'check-' + (20 + i))]
  );
  Core.validateWork(work);
});
