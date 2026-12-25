/* What a reader of the Neuroengineering course can do besides moving forward: play with an instrument
 * inside a lesson, look terms up, go back to a finished stage, take a rewritten unit again without
 * losing the old answers, learn Python from the first line, and read an error in plain words.
 * The pages run in jsdom with a small course made for this test, so new lessons do not change it. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { JSDOM } = require('jsdom');

const LIVE = JSON.parse(fs.readFileSync('data/neuro.json'));
const copy = value => JSON.parse(JSON.stringify(value));
const squash = node => node.textContent.replace(/\s+/g, ' ').trim();
const esc = value =>
  String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('"', '&quot;');

const SWEEP = {
  kind: 'sweep',
  gate: 'open',
  title: 'Which waves are in this trace?',
  unit: 'µV',
  rateHz: 250,
  seconds: 1,
  frequency: { value: 2, min: 2, max: 70, step: 2 },
  parts: [
    { hz: 10, size: 20, turn: 0.1 },
    { hz: 60, size: 14, turn: 0.6 },
  ],
  explore: 'Move the test wave.',
  task: 'Find the wave above 40 Hz.',
  goal: [['hz', '>=', 60]],
  done: 'That is mains hum.',
};
const liveFigure = id => ({ kind: 'live', id, title: 'Waves', description: 'Move the slider.', instrument: SWEEP });
const FLOW = {
  kind: 'flow',
  title: 'The loop',
  description: 'Three steps in a circle.',
  loop: true,
  steps: [
    { name: 'Record', text: 'Microvolts arrive.' },
    { name: 'Decode', text: 'Numbers become a direction.' },
    { name: 'Act', text: 'The cursor moves.' },
  ],
};
// The first unit of the real course, rewritten with one of everything a lesson can hold.
function course(change = () => {}) {
  const data = copy(LIVE),
    path = data.learningPaths[0],
    unit = data.unitLessons[String(path.steps[0].order)];
  unit.sections = [
    { title: 'First idea', text: 'One paragraph.\n\nA second one.', figure: liveFigure('test-live-one') },
    {
      title: 'Second idea',
      text: 'With a chain.',
      figure: FLOW,
      table: {
        head: ['Signal', 'Size'],
        rows: [
          ['EEG', '10 µV'],
          ['Spike', '100 µV'],
        ],
      },
    },
    {
      title: 'Third idea',
      text: 'Another instrument.',
      figure: liveFigure('test-live-two'),
      think: { question: 'Why?', answer: 'Because.' },
    },
  ];
  unit.keyTerms = [{ term: 'spike', meaning: 'A short pulse from one neuron.' }, 'plain term'];
  unit.workedExample = 'Start with 10. Add 5.\n\nThe sum is 15.\n\nHalf of it is 7.5.';
  data.neuroCodeLessons = data.neuroCodeLessons.filter(lesson => !lesson.zero);
  const base = data.neuroCodeLessons.find(lesson => lesson.id === path.steps[0].neuroCodeLessonId);
  for (const [i, title] of ['Numbers and names', 'Give a value back', 'Lists'].entries())
    data.neuroCodeLessons.push({ ...copy(base), id: `py-test-${i + 1}`, title, zero: i + 1 });
  data.opening = {
    title: 'Why listen to a brain?',
    lede: 'A short start.',
    sections: [{ title: 'A person', text: 'Who cannot speak.', figure: FLOW }],
    sources: [{ title: 'A paper', url: 'https://example.org/paper' }],
  };
  data.topics[0].sources = [{ title: 'A topic paper', url: 'https://example.org/topic' }];
  change(data);
  return data;
}

function screen(route, { data = course(), saved, python } = {}) {
  const dom = new JSDOM('<!doctype html><body><div id="app"></div></body>', {
    url: 'http://localhost' + route,
    runScripts: 'outside-only',
    pretendToBeVisual: true,
  });
  const w = dom.window,
    errors = [];
  if (saved) w.localStorage.setItem('cs-neuro', JSON.stringify(saved));
  w.addEventListener('error', event => errors.push(event.error || event.message));
  w.scrollTo = () => {};
  w.HTMLElement.prototype.scrollIntoView = () => {};
  w.HTMLDialogElement.prototype.showModal = function () {
    this.setAttribute('open', '');
  };
  w.HTMLDialogElement.prototype.close = function () {
    this.removeAttribute('open');
  };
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
  w.fetch = async url => {
    const file = String(url).split('?')[0].replace(/^\//, '');
    return {
      ok: true,
      json: async () => (file === 'data/neuro.json' ? copy(data) : JSON.parse(fs.readFileSync(file))),
    };
  };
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
  w.runPythonCode = async code => (python ? python(code) : { ok: true, stdout: '', stderr: '' });
  const find = selector => w.document.querySelector(selector);
  return {
    w,
    find,
    errors,
    all: selector => [...w.document.querySelectorAll(selector)],
    open: () => w.renderNeuroEngineering({ fromUrl: true }),
    saved: () => JSON.parse(w.localStorage.getItem('cs-neuro')),
    run: code => vm.runInContext(code, ctx),
  };
}
const FIRST = LIVE.learningPaths[0].steps[0].id,
  tick = () => new Promise(resolve => setTimeout(resolve, 0));
async function opened(route, options) {
  const page = screen(route, options);
  await page.open();
  return page;
}
// Marks the first unit finished without walking it: the record is the one the site itself makes.
function finish(page) {
  page.run(`(() => { const step = neuroPath().steps[0], record = neuroUnitRecord(step);
    record.stageIdx = neuroStageKeys(record.content).length; record.completedAt = 1; NEURO_PROG.pathDone = [step.id]; saveNeuroProg(); })()`);
  return page.saved();
}

test('a lesson holds sections, a table, a chain of steps, terms with meanings and grouped steps', async () => {
  const page = await opened(`/neuro?unit=${FIRST}`);
  const titles = page.all('.nx-sec > h2').map(squash);
  assert.deepEqual(titles.slice(0, 4), ['Why it matters', 'First idea', 'Second idea', 'Third idea']);
  assert.equal(page.all('.nx-sec')[1].querySelectorAll(':scope > p').length, 2, 'A blank line starts a new paragraph');
  assert.deepEqual(page.all('.nx-table thead th').map(squash), ['Signal', 'Size']);
  assert.equal(page.all('.nx-table tbody tr').length, 2);
  assert.deepEqual(page.all('.nx-flow-steps li b').map(squash), ['Record', 'Decode', 'Act']);
  assert.match(squash(page.find('.nx-flow-back')), /back to the first step: Record/);
  assert.equal(squash(page.find('.nx-terms dt')), 'spike');
  assert.equal(squash(page.find('.nx-terms dd')), 'A short pulse from one neuron.');
  assert.ok(page.find('.nx-lesson-aside').textContent.includes('plain term'), 'A term without a meaning still shows');
  assert.deepEqual(
    page.all('.nx-steps li').map(squash),
    ['Start with 10. Add 5.', 'The sum is 15.', 'Half of it is 7.5.'],
    'The author decides what one step is'
  );
  assert.equal(squash(page.find('.nx-think summary span')), 'Why?');
  assert.deepEqual(page.errors, []);
});

test('two instruments in one lesson move on their own, and a task is marked when it is solved', async () => {
  const page = await opened(`/neuro?unit=${FIRST}`);
  const hosts = page.all('[data-live]');
  assert.deepEqual(
    hosts.map(host => host.dataset.live),
    ['test-live-one', 'test-live-two']
  );
  const sliders = hosts.map(host => host.querySelector('[data-bench-control="hz"]'));
  assert.equal(new Set(page.all('[id]').map(node => node.id)).size, page.all('[id]').length, 'No id twice on the page');
  assert.ok(hosts.every(host => host.querySelector('[data-bench-won]').hidden));
  sliders[0].value = '60';
  sliders[0].dispatchEvent(new page.w.Event('input', { bubbles: true }));
  assert.equal(hosts[0].querySelector('[data-bench-won]').hidden, true, 'Not while the slider is still moving');
  await new Promise(resolve => setTimeout(resolve, 750));
  assert.equal(hosts[0].querySelector('[data-bench-won]').hidden, false);
  assert.match(squash(hosts[0]), /That is mains hum\./);
  assert.equal(hosts[1].querySelector('[data-bench-won]').hidden, true, 'The second one is untouched');
  assert.equal(sliders[1].value, '2');
  assert.ok(!hosts[0].querySelector('svg').outerHTML.includes('NaN'));
  assert.deepEqual(page.errors, []);
});

test('the site refuses figures it cannot draw', async () => {
  const page = await opened('/neuro');
  const valid = figure => page.run(`neuroValidFigure(${JSON.stringify(figure)}) === true`);
  assert.equal(valid(FLOW), true);
  assert.equal(valid(liveFigure('fine')), true);
  for (const broken of [
    { ...FLOW, steps: FLOW.steps.slice(0, 1) },
    { ...FLOW, steps: Array(8).fill(FLOW.steps[0]) },
    { ...FLOW, steps: [{ name: 'Only a name' }, FLOW.steps[0]] },
    { ...FLOW, title: undefined },
    { ...liveFigure('Bad Id') },
    { ...liveFigure('fine'), instrument: { ...SWEEP, kind: 'unknown' } },
    { ...liveFigure('fine'), instrument: { ...SWEEP, rateHz: 0 } },
    { ...liveFigure('fine'), instrument: null },
  ])
    assert.equal(valid(broken), false, JSON.stringify(broken).slice(0, 90));
});

test('every figure of the course is drawn for a wide box and for a phone, with numbers only', async () => {
  const page = await opened('/neuro', { data: LIVE });
  const figures = [];
  for (const unit of Object.values(LIVE.unitLessons))
    for (const part of [unit, ...(unit.sections || [])]) if (part.figure) figures.push(part.figure);
  for (const item of [...LIVE.simulations, ...LIVE.neuroCodeLessons])
    if (item.series) figures.push({ kind: 'series', ...item.series });
  const still = figures.filter(figure => !['live', 'picture', 'flow'].includes(figure.kind));
  assert.ok(still.length > 20);
  for (const figure of still) {
    const box = page.w.document.createElement('div');
    box.innerHTML = page.run(`neuroFigureMarkup(${JSON.stringify(figure)})`);
    const width = name => Number(box.querySelector(`.neuro-fig-${name} svg`)?.getAttribute('viewBox').split(' ')[2]);
    assert.ok(width('wide') >= 560 && width('slim') <= 340, `${figure.title}: two drawings`);
    assert.doesNotMatch(box.innerHTML, /NaN|undefined|Infinity/, figure.title);
    const words = name => [...box.querySelectorAll(`.neuro-fig-${name} text`)].map(node => node.textContent);
    assert.ok(words('slim').length >= 2, `${figure.title}: the phone drawing names its axes`);
    for (const word of words('slim')) assert.ok(words('wide').join('|').includes(word.replace(/…$/, '')), word);
  }
});

test('new Python is explained above the task, in the unit and in the list', async () => {
  const data = course(d => {
      const step = d.learningPaths[0].steps[0];
      d.neuroCodeLessons.find(lesson => lesson.id === step.neuroCodeLessonId).newPython = [
        { code: 'total = 0\nprint(total)  # 0', text: 'A name for a number.' },
        { code: 'if 3 < 4:\n    print("yes")', text: 'Runs only when it is true.' },
      ];
    }),
    lesson = data.learningPaths[0].steps[0].neuroCodeLessonId;
  const page = await opened(`/neuro?code=${lesson}`, { data });
  assert.equal(squash(page.find('.nx-newpy .label')), 'New Python here');
  assert.deepEqual(
    page.all('.nx-newpy pre').map(node => node.textContent),
    ['total = 0\nprint(total)  # 0', 'if 3 < 4:\n    print("yes")'],
    'Line breaks and signs arrive as they were written'
  );
  assert.deepEqual(page.all('.nx-newpy p').map(squash), ['A name for a number.', 'Runs only when it is true.']);
  delete data.neuroCodeLessons.find(item => item.id === lesson).newPython;
  const plain = await opened(`/neuro?code=${lesson}`, { data });
  assert.equal(plain.find('.nx-newpy'), null);
  assert.deepEqual([page.errors, plain.errors], [[], []]);
});

test('the glossary lists every term once, finds it, and leads to the unit that explains it', async () => {
  const second = LIVE.learningPaths[0].steps[1];
  const data = course(d => {
    d.unitLessons[String(second.order)].keyTerms = [
      { term: 'spike', meaning: 'A second explanation that must not show.' },
      { term: 'drift (slow change)', meaning: 'A slow change over hours.' },
      { term: 'mV', meaning: 'A thousandth of a volt.' },
    ];
    d.topics[0].vocabulary = [
      { term: 'Drift', definition: 'From the library.' },
      { term: 'Zeta', definition: 'Only here.' },
    ];
  });
  const page = await opened('/neuro?view=glossary', { data });
  const rows = () => page.all('.nx-gloss').filter(row => !row.hidden && !row.closest('[hidden]'));
  const row = name => rows().find(item => squash(item.querySelector('dt')) === name);
  const names = rows().map(item => squash(item.querySelector('dt')));
  assert.equal(new Set(names).size, names.length, 'No term twice');
  assert.match(squash(row('Spike').querySelector('dd')), /^A short pulse from one neuron\. Unit 1 · /);
  assert.match(squash(row('Drift (slow change)')), /over hours/);
  assert.equal(row('Drift'), undefined, 'The unit comes before the library');
  assert.ok(row('mV'), 'A unit of measurement keeps its small letter');
  assert.equal(squash(page.find('#nxglosscount')), `${names.length} terms`);
  const find = page.find('#nxgloss');
  find.value = 'pulse  NEURON';
  find.dispatchEvent(new page.w.Event('input'));
  assert.ok(row('Spike') && rows().length < names.length);
  assert.match(squash(page.find('#nxglosscount')), new RegExp(`^${rows().length} of ${names.length} terms$`));
  find.value = 'zeta';
  find.dispatchEvent(new page.w.Event('input'));
  assert.deepEqual(
    rows().map(item => squash(item.querySelector('button'))),
    [`Library · ${data.topics[0].title}`]
  );
  find.value = '';
  find.dispatchEvent(new page.w.Event('input'));
  row('mV').querySelector('button').click();
  assert.match(page.w.location.search, new RegExp(`unit=${second.id}&stage=lesson`));
  assert.ok(page.find('.nx-terms-all [data-neuro-glossary]'), 'The lesson leads back to the glossary');
  page.find('.nx-terms-all [data-neuro-glossary]').click();
  assert.ok(page.find('#nxgloss'));
  assert.deepEqual(page.errors, []);
});

test('finished stages open again, the address names them, and nothing is lost', async () => {
  const page = await opened(`/neuro?unit=${FIRST}`);
  page.find('#neuro-unit-next').click();
  assert.ok(page.find('.nx-s-recall'));
  page.find('#neuro-recall').value = 'My own words';
  page.find('#neuro-recall').dispatchEvent(new page.w.Event('input', { bubbles: true }));
  page.run(`renderNeuroUnit('${FIRST}', { stage: 'lesson' })`);
  assert.ok(page.find('.nx-s-lesson'), 'The lesson is back');
  assert.equal(new URLSearchParams(page.w.location.search).get('stage'), 'lesson');
  assert.equal(page.saved().units[FIRST].stageIdx, 1, 'Looking back does not move the student back');
  page.find('#neuro-unit-next').click();
  assert.equal(page.find('#neuro-recall').value, 'My own words');
  assert.equal(
    new URLSearchParams(page.w.location.search).get('stage'),
    'recall',
    'The address names the stage in progress'
  );
  const reload = await opened(`/neuro?unit=${FIRST}&stage=lesson`, { saved: page.saved() });
  assert.ok(reload.find('.nx-s-lesson'), 'The address alone opens the lesson');
  const ahead = await opened(`/neuro?unit=${FIRST}&stage=debrief`, { saved: page.saved() });
  assert.ok(ahead.find('.nx-s-recall'), 'A stage that is not done yet cannot be jumped to');
});

test('an address nobody knows opens the course page and leaves no trap for the Back button', async () => {
  for (const query of [
    'unit=gone',
    'code=constructor',
    'sim=__proto__',
    'topic=toString',
    'subject=gone',
    'module=gone',
    'checkpoint=gone',
    'view=gone',
    `unit=${FIRST}&view=gone`,
  ]) {
    const page = await opened(`/neuro?${query}`);
    assert.ok(page.find('#ne-path'), query);
    assert.equal(page.w.location.search, '', query);
    assert.equal(page.w.history.length, 1, `${query} adds no step to go back through`);
    assert.deepEqual(page.errors, []);
  }
  const known = LIVE.neuroCodeLessons[0].id;
  assert.ok(
    (await opened(`/neuro?code=${known}&utm_source=mail`)).find('#neuro-code-editor'),
    'Other parameters are fine'
  );
  // Work on an exercise that has left the course still opens.
  const page = await opened(`/neuro?code=${known}`);
  page.run('saveNeuroProg()');
  const kept = page.saved();
  assert.ok(kept.code[known]);
  const smaller = course(data => {
    data.neuroCodeLessons = data.neuroCodeLessons.filter(lesson => lesson.id !== known);
  });
  const later = await opened(`/neuro?code=${known}`, { data: smaller, saved: kept });
  assert.equal(new URLSearchParams(later.w.location.search).get('code'), known);
  assert.deepEqual(later.errors, []);
});

test('Continue leads to the unit that is under way, even when units were added in front of it', async () => {
  const third = LIVE.learningPaths[0].steps[2].id;
  const page = await opened(`/neuro?unit=${third}`);
  const hub = () => {
    page.run('renderNeuroEngineering()');
    return tick().then(() => squash(page.find('#ne-path')));
  };
  assert.equal(await hub(), 'Continue · Unit 1', 'A unit that was only looked at does not count');
  page.run(`neuroUnitAdvance(NEURO_PROG.units['${third}'], 'lesson')`);
  assert.equal(await hub(), 'Continue · Unit 3');
  assert.equal(page.find('.neuro-trackrow.current').dataset.unit, third);
  page.run(`NEURO_PROG.pathDone.push('${third}')`);
  assert.equal(await hub(), 'Continue · Unit 1');
});

test('a unit that was rewritten can be taken again and the earlier record stays', async () => {
  const before = finish(await opened(`/neuro?unit=${FIRST}`)),
    order = String(LIVE.learningPaths[0].steps[0].order);
  const newer = course(data => {
    data.unitLessons[order].revision = (data.unitLessons[order].revision || 1) + 1;
    data.unitLessons[order].sections[0].title = 'The new first idea';
  });
  const page = await opened(`/neuro?unit=${FIRST}`, { data: newer, saved: before });
  assert.match(squash(page.find('.nx-s-done')), /rewritten since you finished it/);
  assert.deepEqual(page.saved().pathDone, [FIRST], 'It still counts as done');
  assert.equal(page.run(`neuroUnitRestart(neuroPath().steps[0])`), true);
  const record = page.saved().units[FIRST];
  assert.equal(record.stageIdx, 0);
  assert.equal(record.before.completedAt, 1, 'The finished record is kept inside the new one');
  assert.ok(before.units[FIRST].content.unit.sections && !record.before.content.unit.sections, 'without its lesson');
  assert.equal(record.content.unit.sections[0].title, 'The new first idea');
  // Someone in the middle of the old version is told as well, and can start over or go on.
  const middle = await opened(`/neuro?unit=${FIRST}`);
  assert.equal(middle.find('#neunitnewer'), null);
  middle.find('#neuro-unit-next').click();
  const under = await opened(`/neuro?unit=${FIRST}`, { data: newer, saved: middle.saved() });
  assert.ok(under.find('.nx-s-recall'), 'The old version goes on where it was');
  assert.match(squash(under.find('#neunitnewer')), /rewritten since you started it/);
  under.find('#neunitnewer button').click();
  assert.match(squash(under.find('.nx-s-lesson')), /The new first idea/);
  assert.equal(under.find('#neunitnewer'), null);
  assert.equal(under.saved().units[FIRST].before.stageIdx, 1);
  const same = await opened(`/neuro?unit=${FIRST}`, { saved: before });
  assert.ok(!/rewritten since/.test(squash(same.find('.nx-s-done'))), 'An unchanged unit says nothing');
});

test('the first pass through a unit survives every later rewrite and a browser without room', async () => {
  const order = String(LIVE.learningPaths[0].steps[0].order),
    version = n =>
      course(data => {
        data.unitLessons[order].revision = (data.unitLessons[order].revision || 1) + n;
        data.unitLessons[order].sections[0].title = `Version ${n}`;
      });
  const first = finish(await opened(`/neuro?unit=${FIRST}`)),
    second = await opened(`/neuro?unit=${FIRST}`, { data: version(1), saved: first });
  let saves = 0;
  second.w.countSave = () => saves++;
  second.run(
    '{ const write = StudyStorage.write; StudyStorage.write = function (...all) { countSave(); return write.apply(this, all); }; }'
  );
  assert.equal(second.run(`neuroUnitRestart(neuroPath().steps[0])`), true);
  assert.equal(saves, 1, 'Old and new record are written together, so a full browser cannot lose one of them');
  assert.equal(second.saved().units[FIRST].before.completedAt, 1);
  // Only opened, never worked on: the next rewrite replaces it, and the first pass moves along.
  const third = await opened(`/neuro?unit=${FIRST}`, { data: version(2), saved: second.saved() }),
    record = third.saved().units[FIRST];
  assert.equal(record.content.unit.sections[0].title, 'Version 2');
  assert.equal(record.before.completedAt, 1);
  assert.equal(record.before.content.unit.revision, first.units[FIRST].content.unit.revision, 'Not version 1');
});

test('a finished unit keeps the answers with their questions, and the lesson comes from the course', async () => {
  const page = await opened(`/neuro?unit=${FIRST}`),
    weigh = value => JSON.stringify(value).length,
    fresh = weigh(page.saved().units[FIRST]);
  page.run(`(() => { const record = NEURO_PROG.units['${FIRST}'], c = record.content;
    const answer = (question, choice) => { neuroAnswerRecord(record, question); neuroChoose(record, question, choice); };
    for (const key of neuroStageKeys(c)) {
      if (key === 'recall') record.recall = c.unit.activeRecallPrompts.map((_, i) => ({ draft: 'Words ' + i, revealedAt: 1 }));
      if (key === 'quiz') c.checks.forEach(q => answer(q, q.correctIndex));
      if (key === 'code') {
        record.codeWork = neuroNewCodeWork(c.code);
        record.codeWork.draft = '# mine\\n' + c.code.solution;
        record.codeWork.attempts.push({ passed: true, cases: [], draft: record.codeWork.draft, at: 1, support: {} });
      }
      if (key === 'sim') answer({ id: 'simulation', choices: c.sim.choices }, c.sim.bestAnswerIndex);
      if (!neuroUnitAdvance(record, key)) throw Error('stuck at ' + key);
    } })()`);
  const record = page.saved().units[FIRST],
    live = LIVE.unitLessons[String(LIVE.learningPaths[0].steps[0].order)];
  assert.ok(record.completedAt);
  assert.deepEqual(Object.keys(record.content.unit), ['revision', 'activeRecallPrompts']);
  assert.equal(record.content.checks.length, live.checks.length);
  assert.ok(record.codeWork.content.solution && !record.content.code.solution, 'The exercise is kept once');
  assert.ok(weigh(record) < fresh * 0.75, `${weigh(record)} of ${fresh} characters`);
  // Read again by a page that starts from storage: everything can be opened, nothing counts as damaged.
  const later = await opened(`/neuro?unit=${FIRST}`, { saved: page.saved() }),
    look = async stage => {
      later.run(`renderNeuroUnit('${FIRST}', { stage: '${stage}' })`);
      await tick();
      return squash(later.find('#neunitstages'));
    };
  assert.equal(later.find('dialog'), null);
  assert.match(squash(later.find('.nx-s-done')), /Words 0/);
  assert.match(await look('lesson'), /First idea.*Second idea/);
  assert.ok(!/rewritten after you read it/.test(await look('lesson')));
  assert.match(await look('recall'), /Words 1/);
  await look('code');
  assert.match(later.find('#neuro-code-editor').value, /^# mine/);
  assert.ok(squash(later.find('.nx-s-code')).includes(record.codeWork.content.challengePrompt.slice(0, 40)));
  await look('sim');
  assert.ok(later.find('.nx-s-sim .explain'));
  assert.deepEqual(later.errors, []);
});

test('work done inside a unit is marked in the lists, and the statistics never pass their totals', async () => {
  const page = await opened(`/neuro?unit=${FIRST}`),
    step = LIVE.learningPaths[0].steps[0];
  page.run(`(() => { const step = neuroPath().steps[0], record = neuroUnitRecord(step);
    record.stageIdx = neuroStageKeys(record.content).length; record.completedAt = 1;
    record.codeWork = { draft: 'x', attempts: [{ passed: true }] };
    NEURO_PROG.pathDone = [step.id]; neuroUnitRestart(step); })()`);
  page.run('renderNeuroSimLibrary()');
  await tick();
  if (step.simulationId && !LIVE.unitLessons[String(step.order)].simulation)
    assert.match(squash(page.find(`[data-sim="${step.simulationId}"]`)), /done$/);
  const app = fs.readFileSync('app.js', 'utf8'),
    totals = /const NEURO_TOTALS = \{[^}]*\};/.exec(app)[0],
    snapshot = /function neuroStatsSnapshot\(\) \{[^]*?\n\}/.exec(app)[0],
    stats = saved =>
      vm.runInNewContext(`${totals}\n${snapshot}\nneuroStatsSnapshot()`, { loadJSON: () => copy(saved) });
  const units = page.saved().units;
  assert.ok(units[FIRST].before, 'The unit was started again');
  assert.deepEqual([stats({ units }).codeDone, stats({ units }).simDone <= 1], [1, true]);
  assert.equal(stats({ code: { a: { passed: true, ts: 1 }, b: true, c: {} } }).codeDone, 2, 'Passes from summer 2026');
  // Everything there is to do, done in the units and again from the lists.
  const all = {
    pathDone: LIVE.learningPaths[0].steps.map(item => item.id),
    code: Object.fromEntries(LIVE.neuroCodeLessons.map(lesson => [lesson.id, { latest: { passed: true } }])),
    simWork: Object.fromEntries(LIVE.simulations.map(sim => [sim.id, { completedAt: 1 }])),
    units: Object.fromEntries(
      LIVE.learningPaths[0].steps.map(item => [
        item.id,
        {
          completedAt: 1,
          codeWork: { attempts: [{ passed: true }] },
          content: {
            code: { id: item.neuroCodeLessonId },
            sim:
              LIVE.unitLessons[String(item.order)].simulation || (item.simulationId ? { id: item.simulationId } : null),
          },
        },
      ])
    ),
  };
  const full = stats(all);
  assert.deepEqual(
    [full.pathDone, full.codeDone, full.simDone],
    [full.pathTotal, full.codeTotal, full.simTotal],
    'Everything done is exactly the total'
  );
});

test('a rewritten exercise is offered next to the saved code, and an untouched copy refreshes silently', async () => {
  const id = LIVE.neuroCodeLessons.find(lesson => lesson.checks && !lesson.packages && !lesson.zero).id;
  const page = await opened(`/neuro?code=${id}`);
  const editor = page.find('#neuro-code-editor');
  editor.value = 'def mine():\n    return 1';
  editor.dispatchEvent(new page.w.Event('input', { bubbles: true }));
  const newer = course(data => {
    const lesson = data.neuroCodeLessons.find(item => item.id === id);
    lesson.revision = (lesson.revision || 1) + 1;
    lesson.codeExample = 'def fresh():\n    return 2';
  });
  const again = await opened(`/neuro?code=${id}`, { data: newer, saved: page.saved() });
  assert.match(again.find('#neuro-code-editor').value, /def mine/);
  again.find('[data-code-again]').click();
  assert.match(again.find('#neuro-code-editor').value, /def fresh/);
  assert.match(again.saved().code[id].before.draft, /def mine/);
  const untouched = await opened(`/neuro?code=${id}`);
  untouched.run('saveNeuroProg()');
  const silent = await opened(`/neuro?code=${id}`, { data: newer, saved: untouched.saved() });
  assert.equal(silent.find('[data-code-again]'), null);
  assert.match(silent.find('#neuro-code-editor').value, /def fresh/);
  // After Reset the editor holds the starter, and the page has promised to keep the draft from before.
  const reset = untouched.saved();
  for (const text of ['codeExample', 'solution']) {
    reset.code[id].current.previousDraft = reset.code[id].current.content[text];
    const plain = await opened(`/neuro?code=${id}`, { data: newer, saved: reset });
    assert.equal(plain.find('[data-code-again]'), null, `${text} is not the student’s own`);
  }
  reset.code[id].current.previousDraft = 'def mine():\n    return 1';
  const kept = await opened(`/neuro?code=${id}`, { data: newer, saved: reset });
  kept.find('[data-code-again]').click();
  assert.match(kept.saved().code[id].before.previousDraft, /def mine/);
});

test('a restored backup file cannot put its own HTML on a page', async () => {
  const TAG = '<a id="owned" href="https://example.org/">Sign in again</a>',
    lesson = LIVE.neuroCodeLessons.find(item => item.checks && !item.packages && !item.zero),
    sim = LIVE.simulations.find(item => item.instrument?.kind === 'filter');
  const code = await opened(`/neuro?code=${lesson.id}`);
  code.run('saveNeuroProg()');
  const work = code.saved().code[lesson.id].current;
  work.attempts.push({
    draft: work.draft,
    at: 1,
    passed: false,
    message: TAG,
    stdout: TAG,
    stderr: TAG,
    cases: [{ passed: false, actual: TAG, expected: TAG, line: TAG, argsPreserved: false }],
  });
  const lab = await opened(`/neuro?sim=${sim.id}`);
  lab.run('saveNeuroProg()');
  const record = lab.saved().simWork[sim.id];
  record.content.instrument.event.name = TAG;
  // The file also chooses the name of a record. "notes" is a name that the restore check does not look into.
  const saved = { pathDone: [], code: { notes: { current: work } }, simWork: { notes: record } };
  for (const [route, text] of [
    ['/neuro?code=notes', '.nx-cases'],
    ['/neuro?sim=notes', '.nx-live-key'],
  ]) {
    const page = await opened(route, { saved });
    assert.match(page.find(text).textContent, /<a id="owned"/i, route + ' shows the text');
    assert.equal(page.find('#owned'), null, route + ' has no link from the file');
  }
});

test('the course opens with a project list from before 2.48.0, as after a rollback', async () => {
  const page = screen('/neuro'),
    load = page.w.fetch;
  page.w.fetch = async url => {
    const data = await (await load(url)).json();
    for (const project of data.milestones || []) {
      project.unlockUnit = project.requires.length;
      delete project.requires;
    }
    return { ok: true, json: async () => data };
  };
  await page.open();
  assert.equal(page.all('[data-module]').length > 0, true);
  assert.deepEqual(page.errors, []);
});

test('the first lines of Python: an ordered list, the next lesson, and no duplicate in the normal list', async () => {
  const page = await opened('/neuro?view=python');
  assert.deepEqual(page.all('#neuro-zero .neuro-row-title').map(squash), [
    '1. Numbers and names',
    '2. Give a value back',
    '3. Lists',
  ]);
  assert.equal(squash(page.find('#neuro-zero-go')), 'Start: Numbers and names');
  page.run("neuroCodeEntry('py-test-1').latest = { passed: true }; saveNeuroProg()");
  const later = await opened('/neuro?view=python', { saved: page.saved() });
  assert.equal(squash(later.find('#neuro-zero-go')), 'Continue: Give a value back');
  assert.equal(squash(later.find('#neuro-zero .pill')), 'done');
  later.find('#neuro-zero-go').click();
  assert.match(squash(later.find('.nx-ex-brief .neuro-eyebrow')), /^Python from zero · 2 of 3/);
  assert.match(squash(later.find('#neback')), /Back to Python from zero/);
  const list = await opened('/neuro?view=code');
  assert.ok(!list.all('#necodelab [data-code]').some(row => row.dataset.code.startsWith('py-test')));
  assert.match(squash(list.find('.neuro-body')), /Python from zero has 3 short lessons/);
  assert.deepEqual([...page.errors, ...later.errors, ...list.errors], []);
});

test('the opening page and the library name their sources', async () => {
  const page = await opened('/neuro?view=primer');
  assert.equal(squash(page.find('h1')), 'Why listen to a brain?');
  assert.ok(page.find('.nx-flow') && page.find('main.nx-bench .neuro-body'));
  assert.equal(page.find('.nx-sources a').href, 'https://example.org/paper');
  page.find('#primer-next').click();
  assert.equal(new URLSearchParams(page.w.location.search).get('unit'), FIRST);
  const topic = await opened(`/neuro?topic=${LIVE.topics[0].id}`);
  assert.ok(topic.all('.nx-sources a').some(link => link.href === 'https://example.org/topic'));
});

test('the last stage of a module opens the next thing worth doing', async () => {
  const path = LIVE.learningPaths[0],
    orders = path.modules[0].unitOrders,
    ids = path.steps.filter(step => orders.includes(step.order)).map(step => step.id);
  const page = await opened('/neuro');
  const cards = done =>
    page.run(
      `(() => { NEURO_PROG.pathDone = ${JSON.stringify(done)}; return JSON.stringify(neuroOpened(neuroPath().steps.find(step => step.id === ${JSON.stringify(ids.at(-1))})).map(card => [card.tag, card.title, card.text])); })()`
    );
  assert.deepEqual(JSON.parse(cards(ids.slice(0, -1))), [], 'Nothing opens while a unit is missing');
  const open = JSON.parse(cards(ids));
  assert.ok(open.some(card => card[0] === 'Module 1 complete' && card[1] === 'Take the checkpoint'));
  assert.match(open.at(-1)[2], /^Ten mixed questions from .+\. Eight right is a pass\.$/);
  // Projects ask for named units, so a course that grows in front does not lock them again.
  const requires = JSON.parse(fs.readFileSync('data/neuro-milestones.json')).milestones[0].requires;
  const unlocked = done =>
    page.run(
      `(() => { NEURO_PROG.pathDone = ${JSON.stringify(done)}; return neuroMilestoneUnlocked(NEURO.milestones.milestones[0]); })()`
    );
  assert.equal(unlocked(requires), true);
  assert.equal(unlocked(requires.slice(1)), false);
});

test('the last unit closes the course, or names the units that are still open', async () => {
  const data = course(d => {
      d.opening.ending = { title: 'The circle is closed', text: 'You began with a question.\n\nAnswer it now.' };
    }),
    ids = data.learningPaths[0].steps.map(step => step.id);
  const ended = async (done, change = '') => {
    const page = await opened('/neuro', { data });
    page.run(`(() => { const step = neuroPath().steps.at(-1), record = neuroUnitRecord(step);
      record.stageIdx = neuroStageKeys(record.content).length; record.completedAt = 1;
      NEURO_PROG.pathDone = ${JSON.stringify(done)}; ${change}; saveNeuroProg(); renderNeuroUnit(step.id); })()`);
    return page;
  };
  const buttons = page => page.all('.nx-s-done .endbtns button').map(squash);
  const page = await ended(ids);
  assert.equal(squash(page.find('.nx-s-done > h2')), 'The circle is closed');
  assert.deepEqual(page.all('.nx-done-end').map(squash), ['You began with a question.', 'Answer it now.']);
  assert.match(squash(page.find('#neuro-after-path')), /^Next project: /);
  assert.match(squash(page.find('.nx-next')), /Take the checkpoint/);
  page.find('#neuro-opening').click();
  assert.equal(squash(page.find('h1')), 'Why listen to a brain?');
  // A card below already leads to the same place: no button repeats it.
  const once = await ended(ids, 'neuroOpened = () => [{ id: neuroAfterPath().id, tag: "", title: "", text: "" }]');
  assert.ok(once.find('.nx-next-card') && !once.find('#neuro-after-path'));
  // Somebody who took the units out of order is led back, and the course does not say it is over.
  const early = await ended(ids.filter((_, i) => i !== 3 && i !== 5));
  assert.equal(squash(early.find('.nx-s-done > h2')), `Unit ${ids.length} complete`);
  assert.match(squash(early.find('.nx-s-done')), /This is the last unit\. Two units before it are still open\./);
  assert.ok(buttons(early).includes('Continue · Unit 4') && !early.find('#neuro-opening'));
  early.find('#neuro-open-unit').click();
  assert.equal(new URLSearchParams(early.w.location.search).get('unit'), ids[3]);
  assert.match(squash((await ended(ids.slice(1))).find('.nx-s-done')), /One unit before it is still open\./);
});

test('a checkpoint result from the time of six questions keeps its own total', async () => {
  const id = LIVE.learningPaths[0].modules[0].id;
  const saved = await opened('/neuro').then(page => {
    page.run('saveNeuroProg()');
    return page.saved();
  });
  saved.checkpoints = { [id]: { attempts: 1, best: 5, passedAt: 5, last: [], current: null } };
  const page = await opened('/neuro', { saved });
  assert.match(squash(page.find(`[data-checkpoint="${id}"]`)), /Passed · best 5\/6/);
  page.find(`[data-checkpoint="${id}"]`).click();
  assert.equal(page.all('#necpquestions [data-q]').length, 10);
  const right = Object.fromEntries(
    JSON.parse(page.run(`JSON.stringify(neuroCheckpointPool(neuroModules()[0]))`)).map(item => [
      item.prompt,
      item.correctIndex,
    ])
  );
  const take = good => {
    for (let n = 0; n < 10; n++) {
      const block = page.find(`#necpquestions [data-q="${n}"]`),
        choice = right[block.querySelector('p.q').textContent];
      block.querySelector(`[data-cp-choice="${n < good ? choice : Number(!choice)}"]`).click();
    }
    return page.saved().checkpoints[id];
  };
  // Seven of ten is less than five of six, so the earlier result stays the best one.
  let record = take(7);
  assert.deepEqual([record.best, record.total, record.passedAt, record.attempts], [5, undefined, 5, 2]);
  page.find('#necpretake').click();
  record = take(10);
  assert.deepEqual([record.best, record.total, record.passedAt, record.attempts], [10, 10, 5, 3]);
});

test('a six-question exam that was under way is drawn again, and page and record agree on a pass', async () => {
  const id = LIVE.learningPaths[0].modules[0].id,
    page = await opened('/neuro');
  page.run(`(() => { const module = neuroModules()[0], record = neuroCheckpointRecord(module), run = record.current;
    run.ids = run.ids.slice(0, 6); run.order = Object.fromEntries(run.ids.map(id => [id, run.order[id]]));
    run.answers = { [run.ids[0]]: 0 }; saveNeuroProg(); })()`);
  const old = page.saved();
  assert.equal(old.checkpoints[id].current.ids.length, 6);
  const again = await opened(`/neuro?checkpoint=${id}`, { saved: old });
  assert.equal(again.all('#necpquestions [data-q]').length, 10);
  assert.deepEqual(again.saved().checkpoints[id].current.answers, {});
  // Seven right is not a pass, eight right is, on the page and in the record.
  for (const [right, passes] of [
    [7, false],
    [8, true],
  ]) {
    const round = await opened(`/neuro?checkpoint=${id}`, { saved: old }),
      answers = JSON.parse(round.run(`JSON.stringify(neuroCheckpointPool(neuroModules()[0]))`));
    for (let n = 0; n < 10; n++) {
      const block = round.find(`#necpquestions [data-q="${n}"]`),
        question = answers.find(item => item.prompt === block.querySelector('p.q').textContent),
        choice = n < right ? question.correctIndex : (question.correctIndex + 1) % question.choices.length;
      block.querySelector(`[data-cp-choice="${choice}"]`).click();
    }
    assert.equal(!!round.saved().checkpoints[id].passedAt, passes, `${right} right`);
    assert.equal(/Checkpoint passed/.test(squash(round.find('#app'))), passes, `${right} right`);
  }
});

test('Python that never started is no attempt, and the page says what to do', async () => {
  const id = LIVE.neuroCodeLessons.find(lesson => lesson.checks && !lesson.zero).id,
    page = await opened(`/neuro?code=${id}`, {
      python: () => ({
        ok: false,
        reason: 'runtime',
        stdout: '',
        stderr: 'Error: The download of numpy did not finish.',
      }),
    }),
    editor = page.find('#neuro-code-editor');
  editor.value = 'x = 1';
  editor.dispatchEvent(new page.w.Event('input', { bubbles: true }));
  for (const button of page.all('button').filter(item => /^(Run|Check)/.test(squash(item)))) {
    button.click();
    for (let i = 0; i < 5; i++) await tick();
    assert.match(
      squash(page.find('#app')),
      /Python could not load\. Check your connection and try again\. Your code is saved\./
    );
    const { current } = page.saved().code[id];
    assert.equal(current.draft, 'x = 1');
    assert.ok(!current.lastRun && !current.attempts?.length, squash(button));
  }
});

test('Python errors arrive as the student’s own line, the message and one plain sentence', async () => {
  const page = await opened('/neuro');
  const trace = [
    'Traceback (most recent call last):',
    '  File "/lib/python312.zip/_pyodide/_base.py", line 501, in eval_code',
    '  File "<exec>", line 3, in <module>',
    '  File "<exec>", line 2, in rate',
    "NameError: name 'cout' is not defined",
  ].join('\n');
  const report = page.run(
    `neuroPythonReport(${JSON.stringify(trace)}, ${JSON.stringify('def rate(count):\n    return cout\nrate(3)')})`
  );
  assert.equal(
    report,
    "Line 2:  return cout\nNameError: name 'cout' is not defined\n\nPython does not know the name cout at this point. Check the spelling, capital letters included, and give it a value on an earlier line."
  );
  const unbound = "UnboundLocalError: cannot access local variable 'rms' where it is not associated with a value",
    plain = line => page.run(`neuroPythonPlain(${JSON.stringify(unbound)}, ${JSON.stringify(line)}, '')`);
  assert.match(plain('rms = rms(samples)'), /rms is now the name of a value/);
  assert.match(plain('total = rms + 1'), /^rms is used before it has a value/);
  const advice = item => page.run(`neuroCaseAdvice(${JSON.stringify(item)})`);
  assert.match(advice({ expected: '3', actual: 'None' }), /print only shows it/);
  assert.match(advice({ expected: 'True', actual: "'True'" }), /quotation marks/);
  assert.match(advice({ expected: '[1, 2]', actual: '[1, 2]', argsPreserved: false }), /build a new list/);
  assert.match(advice({ expected: 'ValueError', actual: '3' }), /raise ValueError/);
  assert.match(advice({ expected: '[1]', actual: '1' }), /A list was expected/);
  assert.equal(advice({ expected: '3', actual: '4' }), '', 'No guess where none is safe');
  // A row is compared entry by entry: 4.0 is 4, so the row that is really wrong gets named.
  assert.match(
    advice({ expected: '[[4, 5, 1], [5, 5, 0]]', actual: '[[4.0, 5.0, 1.0], [5.0, 5.0, 2.0]]' }),
    /position 1, counted from 0: your list has \[5\.0, 5\.0, 2\.0\] there, and it should be \[5, 5, 0\]/
  );
  // An empty result says nothing about what its entries should look like.
  assert.match(advice({ expected: '[]', actual: '[[1, 2]]' }), /^Your list has 1 entry, and it should have 0/);
  assert.match(advice({ expected: '[1, 2]', actual: '[[1, 2]]' }), /a list inside your list/);
  assert.match(advice({ expected: '-1.6', actual: '1.6' }), /subtraction, or at the line that should turn the sign/);
  assert.match(
    advice({ expected: "{'counts': [2]}", actual: "{'counts': [2], 'sound': 0}" }),
    /For this input the result should not have the entry "sound"/
  );
  // The input is named as what it is, and so is the new thing to build.
  const changed = (args, expected, arrays) =>
    page.run(
      `neuroCaseAdvice(${JSON.stringify({ expected, actual: expected, argsPreserved: false })}, '', ${JSON.stringify({ checks: { arrays, cases: [{ args }] } })}, 0)`
    );
  assert.match(changed([{ a: 1 }, ['a']], '{}'), /changed the input it was given\. .*build a new dictionary/);
  assert.match(changed([[[1, 2]], [1, 1]], '[[0, 1]]', true), /changed the array it was given\. .*build a new array/);
  assert.equal(advice({ passed: true, expected: '3', actual: '3' }), '');
  // Rounding noise of the computer is not shown, a real difference still is.
  const neat = text => page.run(`neuroPyNeat(${JSON.stringify(text)})`);
  assert.equal(neat('5.000000000000001'), '5.0');
  assert.equal(neat('[0.30000000000000004, -1.1102230246251565e-16, 5.930318754633062]'), '[0.3, 0.0, 5.93031875]');
  assert.equal(neat('5.9303'), '5.9303');
  assert.equal(neat("{'rate': 12, 'v1.00000000001': 'x'}"), "{'rate': 12, 'v1.00000000001': 'x'}");
});

test('no script of the site uses a lookbehind, because Safari before 16.4 would lose the whole file', () => {
  const scripts = fs.readdirSync('.').filter(name => name.endsWith('.js'));
  assert.ok(scripts.includes('neuro.js') && scripts.includes('code-evaluator.js'));
  for (const name of scripts) assert.doesNotMatch(fs.readFileSync(name, 'utf8'), /\(\?<[!=]/, name);
});
