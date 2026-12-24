// The DAT lesson screens (dat-course.js) and coverage map (dat-coverage.js) in jsdom, driven
// through the real router (dat.js), the real engine and the real data files.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { JSDOM } = require('jsdom');
const { outline, course, questions, rc } = require('./dat-data.cjs');

const KEY = 'cs-dat-course-v1',
  DAY = 86400000,
  MODULES = ['mcat-course-engine.js', 'dat-course.js', 'mcat-coverage.js', 'dat-coverage.js'];
const eligible = course.units.filter(u => u.placementEligible !== false);

function harness(saved = {}) {
  const dom = new JSDOM('<!doctype html><div id="app"></div>', {
    url: 'http://localhost/dat',
    runScripts: 'outside-only',
  });
  const w = dom.window,
    context = dom.getInternalVMContext(),
    store = new Map(Object.entries(saved).map(([k, v]) => [k, JSON.stringify(v)])),
    failed = [];
  let clock = Date.parse('2026-12-23T18:00:00Z');
  w.Date.now = () => clock;
  Object.assign(w, {
    IS_LOCAL_PREVIEW: true,
    LETTERS: ['A', 'B', 'C', 'D', 'E', 'F'],
    sectionUrl: id => '/' + id,
    stopTimer() {},
    el: html => {
      const t = w.document.createElement('template');
      t.innerHTML = html.trim();
      return t.content.firstElementChild;
    },
    esc: value =>
      String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;'),
    setView: node => w.document.querySelector('#app').replaceChildren(node),
    topbar: () => w.el('<header>Cortex</header>'),
    StudyStorage: {
      read: (key, fallback) => (store.has(key) ? JSON.parse(store.get(key)) : fallback),
      watch() {},
      write: (key, value) => !!store.set(key, JSON.stringify(value)),
      remove: key => store.delete(key),
      sessionFailed: keys => failed.push(...keys),
    },
    fetch: async file => ({
      ok: true,
      json: async () => JSON.parse(fs.readFileSync(file.split('?')[0], 'utf8')),
    }),
  });
  for (const file of ['academy.js', 'dat.js', ...MODULES]) vm.runInContext(fs.readFileSync(file, 'utf8'), context);
  const find = s => w.document.querySelector(s),
    all = s => [...w.document.querySelectorAll(s)];
  return {
    w,
    store,
    failed,
    find,
    all,
    text: s => find(s)?.textContent.replace(/\s+/g, ' ').trim() || '',
    saved: () => JSON.parse(store.get(KEY)),
    tick: ms => (clock += ms),
    go(query) {
      w.history.replaceState({}, '', '/dat?' + query);
      return w.renderDATEntry();
    },
    pick(name, value) {
      const input = find(`input[name="${name}"][value="${value}"]`);
      input.checked = true;
      input.dispatchEvent(new w.Event('change', { bubbles: true }));
    },
    click(s) {
      const node = find(s);
      assert.ok(node, 'nothing to click at ' + s);
      assert.ok(!node.disabled, s + ' is disabled');
      node.click();
    },
    close: () => w.close(),
  };
}
const checksOf = u => u.questions.filter(q => q.kind === 'check');
const wrong = q => (q.answer + 1) % q.options.length;
function finishReading(h) {
  h.click('#dat-course-learned');
  h.click('#dat-course-reveal');
  h.click('#dat-course-explored');
}
function answer(h, q, chosen) {
  assert.equal(h.text('.course-check h2'), q.stem.replace(/\s+/g, ' ').trim());
  assert.equal(h.find('#dat-course-submit').disabled, true, 'no answer, no submit');
  h.pick('dat-course-answer', chosen);
  h.click('#dat-course-submit');
}

test('the course home lists every lesson under its chapter, filters by section and counts from the data', async () => {
  const h = harness();
  await h.go('view=course');
  assert.deepEqual(
    h.all('[data-dat-unit]').map(a => a.dataset.datUnit),
    course.chapters.flatMap(c => c.units)
  );
  assert.match(h.text('.course-hero-index'), new RegExp(`${course.units.length} ?lessons?`));
  assert.match(h.text('.course-coverage'), new RegExp(`0/${course.units.length} lessons complete`));
  assert.match(h.text('#dat-course-growing'), /still being written/);
  h.click('[data-dat-course-filter="gchem"]');
  assert.deepEqual(
    h.all('[data-dat-unit]').map(a => a.dataset.datUnit),
    course.units.filter(u => u.section === 'gchem').map(u => u.id)
  );
  assert.equal(h.store.has(KEY), false, 'looking at the list saves nothing');
  h.close();
});

test('every lesson runs learn, explore, apply and record, and completes under its own key', async () => {
  for (const u of course.units) {
    const h = harness();
    await h.go('view=course&unit=' + u.id);
    assert.equal(h.text('main h1'), u.title);
    assert.equal(h.all('.course-blocks article').length, u.blocks.length);
    assert.equal(h.all('.dat-course-figure svg').length, (u.figures || []).length);
    assert.equal(h.find('[data-dat-course-stage="check"]').disabled, true, 'questions wait for the example');
    finishReading(h);
    const [first, second] = checksOf(u);
    answer(h, first, first.answer);
    assert.match(h.text('.course-feedback'), /^Correct/);
    h.click('#dat-course-next');
    answer(h, second, wrong(second));
    assert.match(h.text('.course-feedback'), /^Not quite/);
    assert.ok(h.find('#dat-course-reread'));
    h.click('#dat-course-next');
    assert.match(h.text('.course-record h2'), /Lesson complete/);
    assert.match(h.text('.course-record-stats'), /1\/2/);
    assert.equal(h.all('[data-dat-card]').length, u.cards.length);
    assert.ok(h.all('[data-dat-practice]').length >= 1, u.id + ' links to practice');
    const r = h.saved().units[u.id];
    assert.equal(r.dueAt, r.completedAt + DAY);
    assert.equal(h.saved().activeUnit, null);
    assert.deepEqual([...h.store.keys()], [KEY]);
    h.close();
  }
});

test('a draft answer, a shown result and the step survive leaving; first answers never change', async () => {
  const h = harness(),
    u = course.units[0],
    [first] = checksOf(u);
  await h.go('view=course&unit=' + u.id);
  finishReading(h);
  h.pick('dat-course-answer', wrong(first));
  await h.go('view=course');
  assert.match(h.text('#dat-course-continue'), /Continue lesson/);
  await h.go('view=course&unit=' + u.id);
  assert.equal(h.find('input[name="dat-course-answer"]:checked').value, String(wrong(first)));
  h.click('#dat-course-submit');
  await h.go('view=course&unit=' + u.id);
  assert.match(h.text('.course-feedback'), /^Not quite/, 'the result is still open');
  h.click('[data-dat-course-stage="check"]');
  assert.equal(h.text('.course-check h2'), checksOf(u)[1].stem, 'an answered question is not asked again');
  assert.equal(h.saved().units[u.id].attempts.length, 1);
  h.close();
});

test('the later check opens after a day with a new question and then waits again', async () => {
  const h = harness(),
    u = course.units[0],
    [later] = u.questions.filter(q => q.kind === 'delayed');
  await h.go('view=course&unit=' + u.id);
  finishReading(h);
  for (const q of checksOf(u)) {
    answer(h, q, q.answer);
    h.click('#dat-course-next');
  }
  assert.equal(h.find('#dat-course-later'), null);
  h.tick(DAY - 1);
  await h.go('view=course&unit=' + u.id);
  assert.equal(h.find('.course-check'), null, 'not a minute early');
  h.tick(1);
  await h.go('view=course');
  assert.match(h.text('#dat-course-continue'), /Take later check/);
  await h.go('view=course&unit=' + u.id);
  answer(h, later, later.answer);
  h.click('#dat-course-next');
  assert.match(h.text('.course-record h2'), /1\/3 later checks answered/);
  assert.equal(h.find('#dat-course-later'), null);
  h.close();
});

test('a missed later check reopens the lesson text, and rereading it moves the suggestion on', async () => {
  const h = harness(),
    [u, second] = course.units,
    later = u.questions.find(q => q.kind === 'delayed');
  await h.go('view=course&unit=' + u.id);
  finishReading(h);
  for (const q of checksOf(u)) {
    answer(h, q, q.answer);
    h.click('#dat-course-next');
  }
  h.tick(DAY);
  await h.go('view=course&unit=' + u.id);
  answer(h, later, wrong(later));
  h.click('#dat-course-next');
  assert.match(h.text('.course-record h2'), /1\/3 later checks answered/);
  await h.go('view=course');
  assert.match(h.text('#dat-course-continue'), /Revisit lesson/);
  await h.go('view=course&unit=' + u.id);
  assert.equal(h.all('.course-blocks article').length, u.blocks.length, 'the lesson itself, not its record');
  const before = h.store.get(KEY);
  for (const next of ['#dat-course-learned', '[data-dat-course-stage="explore"]']) {
    h.store.set(KEY, before);
    h.w.resetDatState();
    await h.go('view=course&unit=' + u.id);
    h.click(next);
    await h.go('view=course&unit=' + u.id);
    assert.ok(h.find('.course-explore'), 'a reload stays on the example after ' + next);
  }
  await h.go('view=course');
  assert.ok(h.text('.course-coverage').includes('Next: ' + second.title));
  h.close();
});

test('a finished lesson leads to its record and no longer promises questions', async () => {
  const h = harness(),
    u = course.units[0];
  await h.go('view=course&unit=' + u.id);
  assert.match((h.click('#dat-course-learned'), h.text('#dat-course-explored')), /Answer two questions/);
  h.click('#dat-course-reveal');
  h.click('#dat-course-explored');
  for (const q of checksOf(u)) {
    answer(h, q, q.answer);
    assert.equal(h.find('[data-dat-course-stage="check"]').disabled, false, 'a result is open');
    h.click('#dat-course-next');
  }
  assert.equal(h.find('[data-dat-course-stage="check"]').disabled, true);
  h.click('[data-dat-course-stage="learn"]');
  h.click('#dat-course-learned');
  assert.match(h.text('#dat-course-explored'), /Open learning record/);
  h.click('#dat-course-explored');
  assert.match(h.text('.course-record h2'), /Lesson complete/);
  h.close();
});

test('the line under the notes stops saying that saving is paused once it works again', async () => {
  const h = harness();
  await h.go('view=course&unit=' + course.units[0].id);
  h.find('#dat-course-status').textContent = 'Saving is paused. Keep this tab open and copy important notes.';
  h.w.dispatchEvent(new h.w.Event('study-storage-recovered'));
  assert.equal(h.text('#dat-course-status'), 'Saved on this device.');
  h.close();
});

test('the starting check asks one question per eligible lesson, resumes, and never predicts a score', async () => {
  const h = harness();
  await h.go('view=course&unit=starting-check');
  assert.match(h.text('main'), new RegExp(`${eligible.length} short questions`));
  h.click('#dat-placement-start');
  for (const [i, u] of eligible.entries()) {
    if (i === 1) await h.go('view=course&unit=starting-check');
    const q = u.questions[0];
    assert.equal(h.text('.course-check h2'), q.stem);
    assert.match(h.text('.course-check .label'), new RegExp(`^${i + 1} / ${eligible.length}`));
    if (i === 0) h.click('#dat-placement-skip');
    else {
      h.pick('dat-placement-answer', i === 2 ? wrong(q) : q.answer);
      h.click('#dat-placement-next');
    }
  }
  assert.match(
    h.text('.course-notice'),
    new RegExp(`${eligible.length - 2}/${eligible.length - 1} correct · 1 skipped`)
  );
  assert.match(
    h.find('#dat-placement-open').getAttribute('href'),
    new RegExp('unit=' + eligible[2].id),
    'the miss leads'
  );
  assert.ok(h.saved().placement.doneAt);
  h.close();
});

test('an unknown lesson shows the list, and a damaged record is kept for recovery', async () => {
  const h = harness();
  await h.go('view=course&unit=no-such-lesson');
  assert.ok(h.find('#dat-course-units'));
  h.close();
  const damaged = harness({ [KEY]: { units: [] } });
  await damaged.go('view=course');
  assert.deepEqual(damaged.failed, [KEY]);
  assert.deepEqual(JSON.parse(damaged.store.get(KEY)), { units: [] }, 'nothing written over it');
  damaged.close();
});

test('reset drops the cached record so the next account starts from its own', async () => {
  const h = harness();
  await h.go('view=course&unit=' + course.units[0].id);
  h.store.delete(KEY);
  h.w.resetDatState();
  await h.go('view=course');
  assert.match(h.text('#dat-course-continue'), /Open lesson/);
  h.close();
});

test('the coverage map counts every banked question once and links each area to real practice', async () => {
  const h = harness();
  await h.go('view=coverage');
  const categories = outline.concepts.flatMap(c => c.categories);
  assert.deepEqual(
    h.all('[data-dat-category]').map(d => d.dataset.datCategory),
    categories.map(c => c.id)
  );
  const reading = rc.passages.reduce((n, p) => n + p.questions.length, 0),
    rows = h.w.DatCoverage.rows();
  assert.equal(
    rows.reduce((n, row) => n + row.practiceCount, 0),
    questions.length + reading
  );
  for (const row of rows) {
    const href = h.find(`[data-dat-category="${row.id}"] a.btn`).getAttribute('href');
    assert.match(href, /view=(drill|qr|rc|pat)/, row.id);
    if (row.section === 'pat') assert.match(href, /subtest=[a-z]+/, row.id);
  }
  assert.ok(h.text('#dat-coverage-ochem').includes('Candidate Guide'));
  h.close();
});

test('coverage filters narrow the list, keep their state in the address and say when nothing matches', async () => {
  const h = harness();
  await h.go('view=coverage&section=gchem&gaps=1');
  const shown = () => h.all('[data-dat-category]').filter(d => !d.hidden);
  const gaps = h.w.DatCoverage.rows().filter(r => r.section === 'gchem' && !r.lessons.length);
  assert.deepEqual(
    shown().map(d => d.dataset.datCategory),
    gaps.map(r => r.id)
  );
  const input = h.find('input[name="query"]');
  input.value = 'zzzz';
  input.dispatchEvent(new h.w.Event('input', { bubbles: true }));
  assert.equal(shown().length, 0);
  assert.equal(h.find('#dat-coverage-empty').hidden, false);
  assert.match(h.w.location.search, /view=coverage&q=zzzz&section=gchem&gaps=1/);
  h.close();
});

test('every example topic in the coverage search field finds an area', async () => {
  const h = harness();
  await h.go('view=coverage');
  const input = h.find('input[name="query"]'),
    examples = input.placeholder.replace('…', '').split(', ');
  assert.equal(examples.length, 3);
  for (const word of examples) {
    input.value = word;
    input.dispatchEvent(new h.w.Event('input', { bubbles: true }));
    assert.ok(
      h.all('[data-dat-category]').some(d => !d.hidden),
      word
    );
  }
  h.close();
});
