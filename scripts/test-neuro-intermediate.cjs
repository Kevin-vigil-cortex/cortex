/* The intermediate tier (NumPy exercises) and the module checkpoints.
 * Exercises: the data is consistent with the course, the checker handles arrays in real CPython with
 * NumPy, and the exercise screen asks the runner for NumPy. Checkpoints: the draw, the first-answer
 * scoring, the pass mark, saving and the screens, in jsdom. Pyodide itself is covered by the browser
 * suite. python3 needs NumPy for this file (pip install numpy). */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { spawnSync } = require('node:child_process');
const { JSDOM } = require('jsdom');

const data = JSON.parse(fs.readFileSync('data/neuro.json'));
const path = data.learningPaths[0],
  steps = path.steps,
  modules = path.modules;
const lessons = data.neuroCodeLessons,
  numpy = lessons.filter(lesson => lesson.packages),
  byId = Object.fromEntries(lessons.map(lesson => [lesson.id, lesson])),
  sim = id => data.simulations.find(item => item.id === id);
const moduleOf = lessonId => {
  const step = steps.find(item => item.neuroCodeLessonId === lessonId);
  return step ? modules.find(module => module.unitOrders.includes(step.order)).id : null;
};
const esc = value =>
  String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('"', '&quot;');

/* ---------- The exercises ---------- */
assert.equal(numpy.length, modules.length * 2, 'Two NumPy exercises for every module');
for (const module of modules)
  assert.equal(numpy.filter(lesson => lesson.moduleId === module.id).length, 2, 'Two per module: ' + module.id);
for (const lesson of numpy) {
  const label = lesson.id;
  assert.deepEqual(lesson.packages, ['numpy'], label);
  assert.equal(lesson.difficulty, 'intermediate', label);
  assert.equal(lesson.checks.arrays, true, label);
  assert.ok(lesson.checks.cases.length >= 6, label + ' has at least six cases');
  assert.ok(
    steps.every(step => step.neuroCodeLessonId !== lesson.id),
    label + ' is optional, not a unit stage'
  );
  if (lesson.buildsOn) {
    assert.ok(byId[lesson.buildsOn] && !byId[lesson.buildsOn].packages, label + ' revisits a plain-Python exercise');
    assert.equal(moduleOf(lesson.buildsOn), lesson.moduleId, label + ' revisits an exercise from its own module');
  }
  for (const code of [lesson.codeExample, lesson.solution]) {
    assert.ok(code.startsWith('import numpy as np\n\ndef ' + lesson.checks.function + '('), label + ' code shape');
    assert.match(code.split('\n\n').at(-1), /^ *print\(/m, label + ' ends by printing its example');
  }
  assert.ok(
    lesson.codeExample.split('\n').every(line => line.length <= 62),
    label + ' starter lines fit the editor without wrapping'
  );
  const notes = code => code.match(/#.*/g) || [];
  assert.ok(
    notes(lesson.codeExample).some(note => !notes(lesson.solution).includes(note)),
    label + ' starter marks what to change'
  );
  assert.ok(
    lesson.sources.some(source => source.url.startsWith('https://numpy.org/doc/stable/')),
    label + ' links the NumPy documentation'
  );
  assert.ok(lesson.reviewStatus && lesson.hint && lesson.oneLineMaster && lesson.expectedOutput, label);
  assert.ok(lesson.challengePrompt.includes(lesson.checks.function + '('), label + ' names the function to write');
}

/* ---------- The numbers are the course's own ---------- */
// A NumPy exercise shows the same example as the lab or the plain-Python exercise it goes back to.
const cases = id => byId[id].checks.cases,
  answersOf = id => cases(id).map(item => JSON.stringify(item.expected));
{
  const decoder = sim('sim-dec-score-boundary'),
    first = cases('code-np-decode-trials')[0];
  assert.deepEqual(first.expected[0], decoder.series.values, 'The six decoder scores from the lab');
  assert.deepEqual(
    first.args[0].map((row, i) => [...row, first.args[1][i]]),
    decoder.instrument.trials,
    'The six labeled trials from the lab'
  );
  assert.equal(first.expected[1], 5 / 6, 'Five of six, as the lab shows');
  for (const id of ['sim-bci-latency-trace', 'sim-bci-speed-limit'])
    assert.ok(answersOf('code-np-delayed-cursor').includes(JSON.stringify(sim(id).series.values)), id + ' trace');
  const cost = sim('sim-cl-confirm-cost'),
    day = JSON.stringify(cost.series.values.slice(0, 16)),
    triggers = cases('code-np-confirm-triggers').filter(item => JSON.stringify(item.args[0]) === day);
  assert.ok(triggers.length >= 2, 'The start of the recorded day, with more than one setting');
  const setting = label => {
    const found = cost.instrument.presets.find(item => item.label === label);
    return triggers.find(item => item.args[1] === found.threshold && item.args[2] === found.confirm);
  };
  assert.deepEqual(setting('Fast').expected, [4, 10], 'Fast answers the cable bump, too');
  assert.deepEqual(setting('Steady').expected, [12], 'Steady waits for the third window');
  const priced = cases('code-np-error-costs')[0],
    { settings, falseAction, missedEvent } = cost.instrument.costs;
  assert.deepEqual(priced.args, [
    settings.map(s => s.falseActions),
    settings.map(s => s.missed),
    falseAction,
    missedEvent,
  ]);
  assert.deepEqual(priced.expected, [[30, 12, 34], 1], 'The steady setting is cheapest at these costs');
  for (const [np, plain] of [
    ['code-np-count-episodes', 'code-loops-spike-counting'],
    ['code-np-confirm-triggers', 'code-consecutive-confirm'],
  ])
    assert.ok(
      cases(plain).some(item => cases(np).some(other => JSON.stringify(other) === JSON.stringify(item))),
      np + ' shares a case with ' + plain
    );
  // The same line, once from the formula and once from the matrices.
  const line = cases('code-fit-line')[0],
    ridge = cases('code-np-fit-ridge').find(item => item.args[2] === 0);
  assert.deepEqual([ridge.args[0].flat(), ridge.args[1]], line.args, 'The four windows of the line fit');
  assert.deepEqual([...ridge.expected].reverse(), line.expected, 'Without a penalty, ridge is the fitted line');
}

/* ---------- The checker with arrays, in CPython ---------- */
const evaluator = vm.createContext({ console, JSON, Date, Math, Map });
vm.runInContext(fs.readFileSync('code-evaluator.js', 'utf8'), evaluator);
function check(lesson, code) {
  const marker = 'CHECK_MARK:';
  const script = vm.runInContext('neuroCodeCheckScript', evaluator)(code, lesson, marker);
  const run = spawnSync('python3', ['-'], { input: script, encoding: 'utf8', timeout: 20000 });
  assert.equal(run.status, 0, lesson.id + ' check script failed (python3 needs NumPy):\n' + run.stderr);
  const line = run.stdout.split('\n').find(item => item.startsWith(marker));
  return JSON.parse(line.slice(marker.length)).cases;
}
for (const lesson of numpy) {
  const solved = check(lesson, lesson.solution);
  assert.ok(
    solved.every(item => item.passed),
    lesson.id + ' solution passes: ' + JSON.stringify(solved.filter(item => !item.passed))
  );
  assert.ok(!check(lesson, lesson.codeExample).every(item => item.passed), lesson.id + ' starter does not pass');
}
{
  const average = byId['code-np-moving-average'];
  const asList = average.solution.replace(
    'return np.convolve(samples, weights, mode="valid")',
    'return [float(v) for v in np.convolve(samples, weights, mode="valid")]'
  );
  assert.notEqual(asList, average.solution);
  assert.ok(
    check(average, asList).every(item => item.passed),
    'A plain list of numbers is as good as an array'
  );
  const loop = `import numpy as np\n\ndef moving_average(samples, width):\n    if not isinstance(width, int) or not 1 <= width <= len(samples):\n        raise ValueError("width")\n    return [sum(samples[i:i + width]) / width for i in range(len(samples) - width + 1)]\n`;
  assert.ok(
    check(average, loop).every(item => item.passed),
    'A correct loop passes too: the result is what is checked'
  );
  // Every slip below must change the program and must not get through.
  const slip = (id, ...changes) => {
    const code = changes.reduce((text, [from, to]) => {
      assert.ok(text.includes(from), `${id}: ${from}`);
      return text.replace(from, to);
    }, byId[id].solution);
    return check(byId[id], code);
  };
  const kept = slip('code-np-normalize-session', [
    '    centered = features - rest_means\n    return centered / spreads',
    '    features -= rest_means\n    return features / spreads',
  ]);
  assert.ok(
    kept.some(item => !item.passed),
    'Changing an input array fails the case'
  );
  const failsAt = (id, ...changes) => {
    const result = slip(id, ...changes);
    assert.ok(!result.every(item => item.passed), `${id}: ${changes[0][1]} is caught`);
    return result;
  };
  failsAt('code-np-confirm-triggers', ['np.ones(n), mode="valid") == n', 'np.ones(n) / n, mode="valid") == 1']);
  failsAt('code-np-decode-trials', ['scores > 0', 'scores > scores.mean()']);
  failsAt('code-np-normalize-session', ['return centered / spreads', 'return (centered / spreads).round(1)']);
  // Without its guard the simulation runs to the end and reads the wrong positions: Python stops nobody here.
  const unguarded = failsAt('code-np-delayed-cursor', [
    '        seen = 0\n        if n >= delay_steps:\n            seen = positions[n - delay_steps]',
    '        seen = positions[n - delay_steps]',
  ]);
  assert.ok(unguarded.every(item => !/IndexError/.test(item.actual)));
  failsAt('code-np-confirm-triggers', ['+ n - 1', '+ n']);
  failsAt('code-np-confirm-triggers', ['values >= threshold', 'values > threshold']);
  failsAt('code-np-decode-trials', ['np.where(scores > 0', 'np.where(scores >= 0']);
  failsAt('code-np-count-episodes', ['samples <= threshold', 'samples < threshold']);
  failsAt('code-np-normalize-session', ['centered / spreads', 'centered']);
  failsAt('code-np-common-median', ['np.median', 'np.mean']);
  const starter = byId['code-np-delayed-cursor'],
    traced = check(starter, starter.codeExample),
    noDelay = starter.checks.cases.findIndex(item => item.expected && item.args[2] === 0);
  assert.ok(noDelay >= 0 && traced[noDelay].passed, 'Without a delay the starter is right');
  assert.ok(
    traced.some((item, i) => starter.checks.cases[i].args[2] > 0 && !item.passed),
    'Ignoring the delay is caught'
  );
}
// Plain-Python exercises are checked exactly as before: lists stay lists and nothing imports NumPy.
{
  const plainLesson = byId['code-noise-smoothing'];
  assert.ok(check(plainLesson, plainLesson.solution).every(item => item.passed));
  const tuple = plainLesson.solution.replace('return result', 'return tuple(result)');
  assert.ok(!check(plainLesson, tuple).every(item => item.passed), 'Without arrays a tuple is not a list');
  const script = vm.runInContext('neuroCodeCheckScript', evaluator)(plainLesson.solution, plainLesson, 'M:');
  assert.ok(
    script.includes("arrays = bool(spec.get('arrays'))") && script.includes('if arrays:\n        import numpy as np')
  );
}

/* ---------- Screens ---------- */
function screen(route, seed, random) {
  const dom = new JSDOM('<!doctype html><body><div id="app"></div></body>', {
    url: 'http://localhost' + route,
    runScripts: 'outside-only',
    pretendToBeVisual: true,
  });
  const w = dom.window,
    errors = [],
    runs = [];
  if (seed) w.localStorage.setItem('cs-neuro', JSON.stringify(seed));
  w.addEventListener('error', event => errors.push(event.error || event.message));
  w.scrollTo = () => {};
  w.HTMLElement.prototype.scrollIntoView = () => {};
  // jsdom has no modal dialogs; the storage layer opens one when saved work cannot be read.
  w.HTMLDialogElement.prototype.showModal = function () {
    this.setAttribute('open', '');
  };
  w.HTMLDialogElement.prototype.close = function () {
    this.removeAttribute('open');
  };
  if (random) w.Math.random = random;
  w.el = html => {
    const template = w.document.createElement('template');
    template.innerHTML = html;
    return template.content.firstElementChild;
  };
  w.esc = esc;
  w.LETTERS = ['A', 'B', 'C', 'D', 'E'];
  w.topbar = () => w.el('<header>Neuroengineering</header>');
  w.sectionUrl = () => '/neuro';
  w.setView = root => w.document.querySelector('#app').replaceChildren(root);
  w.fetch = async url => ({
    ok: true,
    json: async () => JSON.parse(fs.readFileSync(String(url).split('?')[0].replace(/^\//, ''))),
  });
  const ctx = dom.getInternalVMContext();
  for (const file of [
    'study-storage.js',
    'code-evaluator.js',
    'neuro-project-engine.js',
    'neuro-practitioner.js',
    'neuro-instruments.js',
    'neuro.js',
  ])
    vm.runInContext(fs.readFileSync(file, 'utf8'), ctx);
  w.runPythonCode = async (code, options) => {
    runs.push({ code, packages: options.packages });
    return { ok: true, stdout: '', stderr: '' };
  };
  const find = selector => w.document.querySelector(selector);
  return {
    w,
    find,
    errors,
    runs,
    all: selector => [...w.document.querySelectorAll(selector)],
    open: () => w.renderNeuroEngineering({ fromUrl: true }),
    saved: () => JSON.parse(w.localStorage.getItem('cs-neuro')),
    raw: () => w.localStorage.getItem('cs-neuro'),
    run: code => vm.runInContext(code, ctx),
  };
}
const tick = () => new Promise(resolve => setTimeout(resolve, 0));
// A repeatable stand-in for Math.random, so a draw can be asserted exactly and varied by seed.
function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
// A module's exam asks the questions written for it. A unit without any lends its two quick checks.
const stepAt = order => steps.find(step => step.order === order),
  examOf = order => data.checkpointQuestions?.[stepAt(order).id] || data.unitLessons[String(order)].checks,
  questionsOf = module => module.unitOrders.flatMap(order => examOf(order).map(question => ({ ...question, order }))),
  unitOf = question => steps.findIndex(step => examOf(step.order).some(item => item.id === question.id)) + 1,
  indexOf = id => modules.findIndex(module => module.id === id) + 1;
const byPrompt = Object.fromEntries(
  modules.flatMap(module => questionsOf(module).map(question => [question.prompt, question]))
);
assert.equal(Object.keys(byPrompt).length, modules.flatMap(questionsOf).length, 'No exam question is asked twice');

(async () => {
  /* ----- exercise screen and list ----- */
  const exercise = screen('/neuro?code=code-np-decode-trials');
  await exercise.open();
  assert.equal(exercise.find('.nx-tag-tier').textContent, 'Intermediate · NumPy');
  assert.equal(
    exercise.find('.nx-builds').textContent,
    `This builds on “${byId['code-weighted-linear-decoder'].title}”, an exercise in plain Python.`
  );
  assert.ok(exercise.all('.nx-ex-brief details summary').some(node => node.textContent === 'New to NumPy arrays?'));
  assert.ok(
    !exercise.all('.nx-ex-brief details summary').some(node => node.textContent === 'New to Python functions?')
  );
  assert.match(exercise.find('.nx-task').textContent, /List inputs arrive as NumPy arrays\./);
  assert.equal(exercise.find('#neuro-code-editor').value, byId['code-np-decode-trials'].codeExample.trim());
  exercise.find('[data-run-code]').click();
  await tick();
  await tick();
  exercise.find('[data-check-code]').click();
  await tick();
  await tick();
  assert.equal(exercise.runs.length, 2, 'Run and Check both reach the runner');
  assert.deepEqual(
    exercise.runs.map(run => [...run.packages]),
    [['numpy'], ['numpy']],
    'Both ask for NumPy'
  );
  assert.deepEqual(exercise.errors, []);
  const plain = screen('/neuro?code=code-noise-smoothing');
  await plain.open();
  assert.equal(plain.find('.nx-tag-tier'), null);
  assert.ok(plain.all('.nx-ex-brief details summary').some(node => node.textContent === 'New to Python functions?'));
  plain.find('[data-run-code]').click();
  await tick();
  await tick();
  assert.deepEqual([...plain.runs[0].packages], [], 'Plain exercises load nothing extra');
  assert.equal(
    plain.run("JSON.stringify(neuroCodePackages({ packages: ['numpy', 'micropip', 'pandas'] }))"),
    '["numpy"]'
  );
  assert.equal(plain.run("JSON.stringify(neuroCodePackages({ packages: 'numpy' }))"), '[]');

  const list = screen('/neuro?view=code');
  await list.open();
  const plainCount = lessons.filter(lesson => !lesson.packages && !lesson.zero).length;
  assert.ok(
    list
      .find('.neuro-lede')
      .textContent.startsWith(`${plainCount} exercises in plain Python and ${numpy.length} in NumPy.`)
  );
  assert.deepEqual(
    list.all('.neuro-tier').map(node => node.textContent.replace(/\s+/g, ' ').trim()),
    ['Foundations plain Python', 'Intermediate NumPy']
  );
  assert.equal(list.all('#necodelab [data-code]').length, plainCount);
  assert.deepEqual(
    list.all('#necodelab-numpy [data-code]').map(row => row.dataset.code),
    modules.flatMap(module => numpy.filter(lesson => lesson.moduleId === module.id)).map(lesson => lesson.id),
    'NumPy exercises follow the modules'
  );
  const inUnits = steps.map(step => step.neuroCodeLessonId).filter((id, i, all) => id && all.indexOf(id) === i);
  assert.deepEqual(
    list
      .all('#necodelab [data-code]')
      .map(row => row.dataset.code)
      .slice(0, inUnits.length),
    inUnits,
    'Exercises stand in the order the units use them, extra practice comes last'
  );
  const labs = screen('/neuro?view=sims');
  await labs.open();
  const shown = labs.all('#nesimlib [data-sim]').map(row => row.dataset.sim);
  assert.equal(new Set(shown).size, shown.length, 'A lab that two units share is listed once');
  assert.deepEqual([...shown].sort(), data.simulations.map(item => item.id).sort(), 'Every lab is listed');
  labs.find(`[data-sim="${shown[0]}"]`).click();
  assert.equal(new URLSearchParams(labs.w.location.search).get('sim'), shown[0]);
  assert.deepEqual(labs.errors, []);
  for (const lesson of numpy) {
    const module = modules.find(item => item.id === lesson.moduleId);
    assert.ok(
      list
        .find(`#necodelab-numpy [data-code="${lesson.id}"] .neuro-row-sub`)
        .textContent.endsWith(`Module ${indexOf(module.id)}: ${module.title}`)
    );
  }
  list.find('#necodelab-numpy [data-code="code-np-error-costs"]').click();
  assert.equal(list.find('h1').textContent, byId['code-np-error-costs'].title);
  assert.equal(list.find('.nx-builds'), null, 'An exercise that revisits a lab names no earlier exercise');
  assert.deepEqual(list.errors, []);

  /* ----- the draw ----- */
  const drawer = screen('/neuro');
  await drawer.open();
  for (const module of modules) {
    const pool = questionsOf(module),
      unseen = Math.min(10, pool.length - 10);
    assert.ok(pool.length >= 10, module.id + ' has enough questions for one exam');
    for (let seed = 1; seed <= 40; seed++) {
      drawer.w.Math.random = seeded(seed * 7919);
      const run = drawer.run(
        `(() => { const module = neuroModules().find(item => item.id === ${JSON.stringify(module.id)}); const first = neuroCheckpointDraw(module); return JSON.stringify([first, neuroCheckpointDraw(module, first.ids)]); })()`
      );
      const [first, second] = JSON.parse(run);
      for (const draw of [first, second]) {
        assert.equal(draw.ids.length, 10);
        assert.equal(new Set(draw.ids).size, 10, 'No question twice');
        const drawn = draw.ids.map(id => pool.find(question => question.id === id));
        assert.ok(drawn.every(Boolean), 'Every question comes from this module');
        for (const order of module.unitOrders)
          assert.equal(drawn.filter(question => question.order === order).length, 2, 'Two questions from every unit');
        for (const question of drawn)
          assert.deepEqual(
            [...draw.order[question.id]].sort(),
            question.choices.map((_, i) => i),
            'Options are a full shuffle'
          );
        assert.deepEqual(draw.answers, {});
      }
      const repeated = second.ids.filter(id => first.ids.includes(id)).length;
      assert.equal(repeated, 10 - unseen, 'A retake asks everything that was not asked yet before it repeats');
    }
  }
  assert.deepEqual(drawer.raw(), null, 'Drawing and viewing the hub saves nothing');
  assert.equal(drawer.all('[data-checkpoint]').length, modules.length, 'One checkpoint row per module on the hub');
  assert.equal(
    drawer.find('[data-checkpoint="signals"]').textContent.replace(/\s+/g, ' ').trim(),
    `Checkpoint Module ${indexOf('signals')} mixed review 10 mixed questions →`
  );

  /* ----- a pass ----- */
  const page = screen('/neuro?checkpoint=decoding', null, seeded(11));
  await page.open();
  const decoding = modules[indexOf('decoding') - 1],
    after = modules[indexOf('decoding')],
    unitNumbers = decoding.unitOrders.map(order => steps.indexOf(stepAt(order)) + 1);
  assert.equal(page.find('.neuro-eyebrow').textContent, `Module ${indexOf('decoding')} checkpoint`);
  assert.equal(page.find('h1').textContent, `${decoding.title}: mixed review.`);
  assert.ok(
    page
      .find('.neuro-lede')
      .textContent.startsWith(
        `Ten questions from Units ${unitNumbers[0]}–${unitNumbers.at(-1)}, in a new mix each time. Eight right is a pass.`
      )
  );
  assert.equal(page.find('#necpmeta').textContent, '0 of 10 answered');
  assert.equal(page.all('#necpquestions [data-q]').length, 10);
  assert.equal(page.find('#necpresult'), null);
  const answer = (target, n, right) => {
    const block = target.find(`#necpquestions [data-q="${n}"]`),
      question = byPrompt[block.querySelector('p.q').textContent];
    assert.match(
      block.querySelector('.nx-q-n').textContent,
      new RegExp(`^Question ${n + 1} of 10 · Unit ${unitOf(question)}$`)
    );
    const pick = right ? question.correctIndex : (question.correctIndex + 1) % question.choices.length;
    block.querySelector(`[data-cp-choice="${pick}"]`).click();
    return question;
  };
  const firstQuestion = answer(page, 0, true);
  assert.equal(page.find('#necpmeta').textContent, '1 of 10 answered');
  const explain = page.find('[data-q="0"] .explain');
  assert.equal(explain.querySelector('b').textContent, 'Correct first answer');
  assert.ok(explain.textContent.includes(firstQuestion.explanation));
  assert.equal(page.w.document.activeElement, explain, 'Focus moves to the explanation');
  assert.ok(
    page.all('[data-q="0"] [data-cp-choice]').every(button => button.disabled),
    'The first answer is final'
  );
  page.find('[data-q="0"] [data-cp-choice]').click();
  assert.equal(page.saved().checkpoints.decoding.attempts, 0, 'Nothing is scored until every question is answered');
  for (let n = 1; n < 10; n++) answer(page, n, true);
  assert.equal(page.find('#necpmeta').textContent, 'Attempt 1 finished · passed');
  const result = page.find('#necpresult');
  assert.ok(result.classList.contains('is-passed'));
  assert.equal(result.querySelector('.label').textContent, 'Checkpoint passed');
  assert.equal(result.querySelector('.nx-cp-score').textContent, '10 of 10');
  assert.equal(result.querySelector('.nx-cp-take').textContent, 'Every first answer was right.');
  assert.equal(page.w.document.activeElement, result);
  assert.equal(
    result.querySelector('[data-module]').textContent,
    `Module ${indexOf(after.id)} · ${after.title} →`,
    'A pass leads to the next module'
  );
  assert.deepEqual(
    [...result.querySelectorAll('[data-code]')].map(button => button.dataset.code),
    numpy.filter(lesson => lesson.moduleId === 'decoding').map(lesson => lesson.id),
    'A pass points at the module in NumPy'
  );
  let saved = page.saved().checkpoints.decoding;
  assert.deepEqual(
    [saved.attempts, saved.best, saved.total, saved.last.length, typeof saved.passedAt],
    [1, 10, 10, 10, 'number']
  );
  assert.ok(
    !/[<>]/.test(JSON.stringify(page.saved().checkpoints)),
    'Only ids and numbers are saved, so backups stay inert'
  );
  const passedAt = saved.passedAt;

  /* ----- a retake that falls short keeps the pass ----- */
  result.querySelector('#necpretake').click();
  assert.equal(page.find('#necpmeta').textContent, '0 of 10 answered · passed');
  assert.equal(page.find('#necpresult'), null);
  const again = page.saved().checkpoints.decoding.current.ids;
  assert.equal(
    again.filter(id => saved.last.includes(id)).length,
    10 - Math.min(10, questionsOf(decoding).length - 10),
    'The next mix uses the questions that are still new'
  );
  const missed = [0, 1, 2].map(n => answer(page, n, false));
  assert.equal(page.find('[data-q="1"] .explain b').textContent, 'First answer needs review');
  for (let n = 3; n < 10; n++) answer(page, n, true);
  const units = [...new Set(missed.map(unitOf))].sort((a, b) => a - b);
  const where = units.length === 1 ? `Unit ${units[0]}` : `Units ${units.slice(0, -1).join(', ')} and ${units.at(-1)}`;
  const short = page.find('#necpresult');
  assert.ok(!short.classList.contains('is-passed'));
  assert.equal(short.querySelector('.label').textContent, 'Not yet');
  assert.equal(short.querySelector('.nx-cp-score').textContent, '7 of 10');
  assert.equal(
    short.querySelector('.nx-cp-take').textContent,
    `Eight right is a pass. The questions you missed come from ${where}. Reread ${units.length === 1 ? 'that lesson' : 'those lessons'}, then try a new mix. Your earlier pass still stands.`
  );
  assert.deepEqual(
    [...short.querySelectorAll('[data-cp-unit]')].map(button => button.textContent),
    units.map(unit => `Reread Unit ${unit}`)
  );
  assert.equal(short.querySelector('[data-module]'), null, 'No next-module button on a short attempt');
  saved = page.saved().checkpoints.decoding;
  assert.deepEqual([saved.attempts, saved.best, saved.passedAt], [2, 10, passedAt]);
  short.querySelector('[data-cp-unit]').click();
  assert.match(page.find('h1').textContent, new RegExp(steps[units[0] - 1].title.slice(0, 12)));
  assert.deepEqual(page.errors, []);

  /* ----- eight of ten is the least that passes ----- */
  const eight = screen('/neuro?checkpoint=signals', null, seeded(6));
  await eight.open();
  for (let n = 0; n < 10; n++) answer(eight, n, n > 1);
  assert.equal(eight.find('.nx-cp-score').textContent, '8 of 10');
  assert.match(eight.find('.nx-cp-take').textContent, /^You missed 2 questions, from Units? \d+( and \d+)?\.$/);
  assert.ok(eight.find('#necpresult').classList.contains('is-passed'));

  /* ----- one miss is named; a reload shows the finished attempt ----- */
  const five = screen('/neuro?checkpoint=signals', null, seeded(5));
  await five.open();
  const slip = answer(five, 3, false);
  for (const n of [0, 1, 2, 4, 5, 6, 7, 8, 9]) answer(five, n, true);
  assert.equal(five.find('.nx-cp-score').textContent, '9 of 10');
  assert.equal(five.find('.nx-cp-take').textContent, `You missed one question, from Unit ${unitOf(slip)}.`);
  assert.ok(five.find('#necpresult').classList.contains('is-passed'));
  const reopened = screen('/neuro?checkpoint=signals', five.saved());
  await reopened.open();
  assert.equal(reopened.find('#necpmeta').textContent, 'Attempt 1 finished · passed');
  assert.equal(reopened.find('.nx-cp-score').textContent, '9 of 10');
  assert.equal(reopened.all('[data-cp-choice]:not([disabled])').length, 0);
  // The hub and the module page show the result and still write nothing.
  const before = JSON.stringify(reopened.saved());
  reopened.find('#neback').click();
  assert.equal(reopened.find('h1').textContent, 'Signals.');
  assert.match(reopened.find('[data-checkpoint="signals"]').textContent, /Passed · best 9\/10/);
  assert.deepEqual(
    reopened.all('.neuro-module .neuro-rows [data-code]').map(button => button.dataset.code),
    numpy.filter(lesson => lesson.moduleId === 'signals').map(lesson => lesson.id)
  );
  assert.equal(JSON.stringify(reopened.saved()), before);
  reopened.find('[data-checkpoint="signals"]').click();
  assert.equal(reopened.find('h1').textContent, 'Signals: mixed review.');
  assert.deepEqual([...five.errors, ...reopened.errors], []);

  /* ----- saved records: a retired question forces a new draw, a damaged record is not overwritten ----- */
  const stale = five.saved();
  stale.checkpoints.signals.current.ids[0] = 'retired-question';
  stale.checkpoints.signals.current.order['retired-question'] = [0, 1, 2, 3];
  stale.checkpoints.signals.current.answers = {};
  delete stale.checkpoints.signals.current.finishedAt;
  const redrawn = screen('/neuro?checkpoint=signals', stale, seeded(9));
  await redrawn.open();
  assert.equal(redrawn.find('#necpmeta').textContent, '0 of 10 answered · passed');
  assert.ok(!redrawn.saved().checkpoints.signals.current.ids.includes('retired-question'));
  assert.equal(redrawn.saved().checkpoints.signals.attempts, 1, 'The result so far is kept');
  const valid = code => redrawn.run(`neuroValidCheckpoint(${code})`);
  const good = JSON.stringify(five.saved().checkpoints.signals);
  assert.equal(valid(good), true);
  assert.equal(valid(JSON.stringify({ attempts: 0, best: 0, passedAt: null, last: [], current: null })), true);
  for (const damage of [
    'null',
    '[]',
    JSON.stringify({ attempts: -1, best: 0, passedAt: null, last: [], current: null }),
    JSON.stringify({ attempts: 1, best: 'six', passedAt: null, last: [], current: null }),
    JSON.stringify({ attempts: 1, best: 1, passedAt: 'yesterday', last: [], current: null }),
    JSON.stringify({ attempts: 1, best: 1, passedAt: null, last: [3], current: null }),
    JSON.stringify({ attempts: 1, best: 1, total: 'ten', passedAt: null, last: [], current: null }),
    good.replace('"answers":{', '"answers":{"not-drawn":0,'),
    good.replace(/"order":\{"([^"]+)":\[[^\]]+\]/, '"order":{"$1":[0,0,1,2]'),
    good.replace('"startedAt":', '"startedAt":"soon","was":'),
  ])
    assert.equal(valid(damage), false, damage.slice(0, 60));
  const damaged = five.saved();
  damaged.checkpoints.signals.best = 'six';
  const guarded = screen('/neuro?checkpoint=signals', damaged);
  assert.ok(guarded.find('dialog[open]'), 'The reader is told that saved work could not be read');
  await guarded.open().catch(() => {});
  assert.equal(
    guarded.saved().checkpoints.signals.best,
    'six',
    'A record that cannot be read is left exactly as it was'
  );

  /* ----- routes ----- */
  const unknown = screen('/neuro?checkpoint=no-such-module');
  await unknown.open();
  assert.equal(unknown.find('[data-checkpoint="signals"]') != null, true, 'An unknown checkpoint opens the hub');
  assert.equal(page.w.location.search.startsWith('?unit='), true);
  assert.equal(five.w.location.search, '?checkpoint=signals');
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
