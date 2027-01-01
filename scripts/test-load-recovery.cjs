/* The real app in jsdom with downloads that fail or arrive late. A page whose material did not download must
 * say so and offer it again where the learner is, a late page must not replace the one they went to, and
 * saved work must survive both. Scripts and data come from this checkout; nothing is stubbed but the browser.
 */
const { test, afterEach } = require('node:test');
const { webcrypto } = require('node:crypto');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { JSDOM } = require('jsdom');

const bootScripts = [...fs.readFileSync('index.html', 'utf8').matchAll(/<script[^>]*src="\/([^"?]+\.js)/g)].map(
  match => match[1]
);

// A failed assertion must not leave a page with running timers behind: the run would never end.
const pages = new Set();
afterEach(() => {
  pages.forEach(page => page.close());
  pages.clear();
});

async function open(address, { failing = [], saved = {} } = {}) {
  const dom = new JSDOM('<!doctype html><body><div id="app"></div></body>', {
    url: 'http://localhost' + address,
    runScripts: 'outside-only',
    pretendToBeVisual: true,
  });
  const w = dom.window,
    context = dom.getInternalVMContext(),
    fail = new Set(failing),
    held = [],
    alerts = [];
  let holding = false;
  pages.add(w);
  Object.defineProperty(w, 'crypto', { value: webcrypto });
  w.TextEncoder = TextEncoder;
  w.scrollTo = () => {};
  w.HTMLElement.prototype.scrollIntoView = () => {};
  w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
  w.IntersectionObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  w.HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  w.HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
  w.alert = message => alerts.push(message);
  w.confirm = () => true;
  w.fetch = async url => {
    const file = String(url).split('?')[0].replace(/^\//, '');
    if (holding && file.startsWith('data/')) await new Promise(resolve => held.push(resolve));
    if (fail.has(file) || !file.startsWith('data/')) throw new TypeError('Failed to fetch');
    return { ok: true, status: 200, json: async () => JSON.parse(fs.readFileSync(file, 'utf8')) };
  };
  for (const [key, value] of Object.entries(saved)) w.localStorage.setItem(key, value);
  const run = code => vm.runInContext(code, context);
  const loaded = new Set();
  w.runFile = file => {
    if (loaded.has(file)) return;
    loaded.add(file);
    vm.runInContext(fs.readFileSync(file, 'utf8'), context, { filename: file });
  };
  for (const file of bootScripts) {
    w.runFile(file);
    if (file === 'app.js') run("loadScript = async src => runFile(src.split('?')[0]);");
  }
  const settle = async () => {
    for (let i = 0; i < 12; i++) await new Promise(resolve => setTimeout(resolve, 2));
  };
  await settle();
  const find = selector => w.document.querySelector(selector);
  return {
    w,
    run,
    find,
    fail,
    alerts,
    settle,
    hold: () => (holding = true),
    async release() {
      holding = false;
      while (held.length) {
        held.splice(0).forEach(resolve => resolve());
        await settle();
      }
    },
    async click(selector) {
      assert.ok(find(selector), 'Missing ' + selector);
      find(selector).click();
      await settle();
    },
    title: () => find('#app h1')?.textContent,
    address: () => w.location.pathname + w.location.search,
  };
}

/* ---------- a late page does not replace the one the learner went to ---------- */

for (const section of ['dat', 'neuro', 'socrates', 'mcat', 'stats'])
  test(`${section} arriving late leaves the page opened since alone`, async () => {
    const h = await open('/');
    h.hold();
    h.run(`navigateSection('${section}')`);
    await h.settle();
    h.run("navigateSection('pomodoro')");
    await h.settle();
    const title = h.title();
    assert.match(title, /Focus/);
    await h.release();
    assert.equal(h.title(), title);
    assert.equal(h.address(), '/focus');
    // The same section still opens when asked for again.
    h.run(`navigateSection('${section}')`);
    await h.settle();
    assert.notEqual(h.title(), title);
  });

test('the 5-minute session, a clinical case and the review hub do not open over a later page', async () => {
  const actions = {
    '/': "document.querySelector('#m-quick').click()",
    '/practice': "startRandomCase(SPECIALTIES.find(s => s.key === 'cardiology'))",
    '/practice?review': 'renderReview()',
    '/practice?mixed': 'startMixedCase()',
  };
  for (const [address, action] of Object.entries(actions)) {
    const h = await open(address);
    h.hold();
    h.run(action);
    await h.settle();
    h.run("navigateSection('pomodoro')");
    await h.settle();
    await h.release();
    assert.match(h.title(), /Focus/, action);
    assert.equal(h.run('session'), null, action);
  }
});

test('the last of two review tabs pressed while the case list loads is the one shown', async () => {
  const h = await open('/practice');
  h.hold();
  h.run("renderReview('missed'); renderReview('search')");
  await h.release();
  assert.equal(h.find('.cs-subtabs .active').dataset.tab, 'search');
});

/* ---------- a failed download says so and is offered again in place ---------- */

test('MCAT pages keep their address when lessons fail, and Retry opens the page that was asked for', async () => {
  for (const [address, file, heading] of [
    ['/mcat?view=progress', 'data/mcat-course.json', /See what is changing/],
    ['/mcat?view=coverage&category=1A', 'data/mcat-course.json', /./],
    ['/mcat?view=coverage', 'data/mcat-outline.json', /./],
    ['/mcat?view=course&unit=starting-check', 'data/mcat-course.json', /./],
  ]) {
    const h = await open(address, { failing: [file] });
    assert.equal(h.title(), 'Course unavailable', address);
    assert.equal(h.address(), address);
    await h.click('#course-retry');
    assert.equal(h.title(), 'Course unavailable', 'still offline');
    h.fail.clear();
    await h.click('#course-retry');
    assert.notEqual(h.title(), 'Course unavailable');
    assert.match(h.title(), heading);
    assert.equal(h.address(), address);
  }
});

test('a lesson link survives a failed lesson download', async () => {
  const unit = JSON.parse(fs.readFileSync('data/mcat-course.json', 'utf8')).units[0];
  const h = await open('/mcat?view=course&unit=' + unit.id, { failing: ['data/mcat-course.json'] });
  h.fail.clear();
  await h.click('#course-retry');
  assert.equal(h.title(), unit.title);
});

test('CARS without its passages explains itself, offers Retry and cannot start an empty passage', async () => {
  const h = await open('/mcat?view=cars', { failing: ['data/mcat-cars.json'] });
  assert.equal(h.find('#rand').disabled, true);
  assert.match(h.find('.course-notice').textContent, /CARS passages/);
  h.fail.clear();
  await h.click('#mcat-data-retry');
  assert.equal(h.title(), 'CARS Studio.');
  assert.equal(h.find('#rand').disabled, false);
  assert.ok(h.find('#plist .row'));
});

test('the case bank reports a case list that did not load and recovers without a reload', async () => {
  const h = await open('/practice', { failing: ['data/manifest.json'] });
  h.run('renderClinicalCaseBank()');
  assert.doesNotMatch(h.find('main').textContent, /Generating/);
  await h.click('#cases-retry');
  assert.equal(h.find('#cases-retry').disabled, false, 'a second failure can be retried');
  h.fail.clear();
  await h.click('#cases-retry');
  assert.equal(h.find('#cases-retry'), null);
  assert.equal(h.find('.cs-card').disabled, false);
  assert.equal(h.find('#mixed').disabled, false);
});

test('a case that cannot download says so, and search can ask for its list again', async () => {
  const h = await open('/practice', { failing: ['data/cardiology.json', 'data/index.json'] });
  h.run("startRandomCase(SPECIALTIES.find(s => s.key === 'cardiology'))");
  await h.settle();
  h.run('startMixedCase()');
  await h.settle();
  assert.equal(h.alerts.length, 2);
  h.run("renderReview('search')");
  await h.settle();
  h.fail.clear();
  await h.click('#search-retry');
  assert.equal(h.find('#search-retry'), null);
  assert.equal(h.find('.cs-subtabs .active').dataset.tab, 'search');
});

test('a neuro project whose list did not download can be tried again', async () => {
  const h = await open('/neuro?project=neural-signal-viewer', { failing: ['data/neuro-milestones.json'] });
  await h.settle();
  assert.equal(h.title(), 'The project could not open.');
  h.fail.clear();
  await h.click('#project-retry');
  assert.equal(h.title(), 'Neural Signal Viewer');
  assert.ok(h.find('#project-start'));
});

test('Performance drugs reports a failed download and retries it', async () => {
  const h = await open('/medicine', { failing: ['data/performance-drugs.json'] });
  h.run("renderPerformanceDrugs('hub')");
  await h.settle();
  assert.equal(h.title(), 'Performance drugs could not load.');
  h.fail.clear();
  await h.click('#ped-retry');
  assert.equal(h.title(), 'Performance Enhancing Drugs.');
});

test('a missing lesson file can be retried from the weekly plan and the mistake investigation', async () => {
  for (const view of ['weekly', 'diagnose', 'review']) {
    const h = await open('/mcat?view=' + view, { failing: ['data/mcat-course.json'] });
    assert.equal(h.title(), 'Learning tools could not load.');
    h.fail.clear();
    await h.click('#v2-retry');
    assert.notEqual(h.title(), 'Learning tools could not load.', view);
    assert.equal(h.address(), '/mcat?view=' + view);
  }
});

test('a rehearsal whose questions did not download offers them again', async () => {
  const h = await open('/mcat?view=rehearsal', { failing: ['data/mcat-questions.json'] });
  await h.settle();
  assert.match(h.find('#rehearsal-setup').textContent, /Unavailable/);
  h.fail.clear();
  await h.click('#mcat-data-retry');
  await h.settle();
  assert.doesNotMatch(h.find('#rehearsal-setup').textContent, /Unavailable/);
});

test('the Medicine tools on the activity page open with their material', async () => {
  const saved = {
    'cs-pharm': '{"drill":{"correct":1,"total":2},"byCat":{},"learned":{}}',
    'cs-micro': '{"drill":{"correct":1,"total":2},"byCat":{},"guidedSection":3}',
    'cs-labs': '{"drill":{"correct":1,"total":2},"byPanel":{},"guidedSection":2}',
    'cs-ekg': '{"drill":{"correct":1,"total":2},"byCat":{},"reviewed":[]}',
  };
  for (const [tile, heading] of [
    ['#stats-medpath', /Medicine/],
    ['#stats-pharm', /Pharmacology/],
    ['#stats-micro', /Microbiology/],
    ['#stats-labs', /Lab values/],
    ['#stats-ekg', /ECG/],
  ]) {
    const h = await open('/mcat?view=progress', { saved });
    h.run('renderAcademyStats()');
    await h.click(tile);
    await h.settle();
    assert.match(h.title(), heading, tile);
    assert.equal(h.w.location.pathname, '/medicine', tile);
    if (['#stats-micro', '#stats-labs'].includes(tile)) assert.ok(h.find('#refbody .opt'), tile + ' has a question');
  }
});

/* ---------- saved work ---------- */

test('going over an earlier Medicine group keeps the later ones complete', async () => {
  const h = await open('/medicine', { saved: { 'cs-micro': '{"drill":{},"byCat":{},"guidedSection":3}' } });
  h.run("renderRefSet('micro', 'learn', { section: medicinePathKeys('micro')[0] })");
  const group = () => h.find('.ped-pathband .label').textContent;
  const first = group();
  for (let i = 0; i < 200 && group() === first; i++) {
    h.find('#refbody .opt').click();
    h.find('#refbody [data-next]').click();
  }
  assert.notEqual(group(), first);
  assert.equal(JSON.parse(h.w.localStorage.getItem('cs-micro')).guidedSection, 3);
});

test('finished performance-drug modules count on the Medicine path before that course is opened', async () => {
  const course = JSON.parse(fs.readFileSync('data/performance-drugs.json', 'utf8'));
  const hormones = {};
  for (const tab of ['steroid', 'peptide', 'amine'])
    hormones[tab] = {
      learned: course.hormoneTabs[tab].agents.map(agent => agent.id || agent.name),
      aspects: {},
      quizBest: 100,
    };
  const h = await open('/medicine', { saved: { 'cs-ped': JSON.stringify({ hormones }) } });
  assert.equal(h.run('medicinePathProgress().phases.ped.done'), 3);
});

test('restarting the guided plan leaves a paused timed passage its remaining time', async () => {
  const h = await open('/mcat');
  h.run(`{
    const plan = buildPlan('120');
    plan.active = { day: 1, id: 'cars', type: 'cars', title: 'CARS' };
    saveGuidePlan(plan);
    startCars(MCAT.cars[0], true);
    studyPausePassage('cars', cars);
    cars = null;
    const paused = loadResume('cars');
    paused._remain = 480000;
    paused.deadline = Date.now() - 60000; // paused yesterday: its old deadline is long gone
    StudyStorage.write('cs-mcat-r-cars', paused);
    renderGuide();
  }`);
  assert.ok(h.run("loadResume('cars').guideTask"));
  await h.click('#restart');
  assert.equal(h.run("loadResume('cars').guideTask"), undefined);
  assert.equal(h.run("loadResume('cars')._remain"), 480000);
});

test('Performance drugs does not write over newer or damaged progress', async () => {
  const newer = '{"hormones":{"steroid":{"learned":["a","b"],"aspects":{}}}}';
  const h = await open('/medicine');
  h.w.localStorage.setItem('cs-ped', newer);
  h.run("pedRecordMiss('steroid', 'x', 'where')");
  assert.equal(h.w.localStorage.getItem('cs-ped'), newer);
  assert.match(h.find('#study-conflict-title').textContent, /Newer study work/);

  const damaged = '{"hormones":{"steroid';
  const d = await open('/medicine', { saved: { 'cs-ped': damaged } });
  d.run("pedRecordMiss('steroid', 'x', 'where')");
  assert.equal(d.w.localStorage.getItem('cs-ped'), damaged);
  assert.match(d.find('#study-conflict-title').textContent, /could not be read/);

  const fine = await open('/medicine', { saved: { 'cs-ped': newer } });
  fine.run("pedRecordMiss('steroid', 'x', 'where')");
  const kept = JSON.parse(fine.w.localStorage.getItem('cs-ped'));
  assert.deepEqual(kept.hormones.steroid.learned, ['a', 'b']);
  assert.equal(kept.misses.length, 1);
});

test('a damaged shared record is kept for recovery when another section saves to it', async () => {
  const damaged = '{"current":41,"longest":';
  const h = await open('/mcat', { saved: { 'cs-streak': damaged } });
  h.run('bumpStreak()');
  assert.equal(h.w.localStorage.getItem('cs-streak'), damaged);
  assert.match(h.find('#study-conflict-title').textContent, /could not be read/);
});
