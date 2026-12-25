/* Actual project controllers and StudyStorage in jsdom, with a CPython execution adapter.
 * This is not a real-browser, file-dialog or Pyodide acceptance test.
 */
const { test } = require('node:test'),
  assert = require('node:assert/strict');
const fs = require('node:fs'),
  vm = require('node:vm'),
  { spawnSync } = require('node:child_process');
const { JSDOM } = require('jsdom'),
  crypto = require('node:crypto').webcrypto;
const Core = require('../neuro-project-engine.js');
const data = JSON.parse(fs.readFileSync('data/neuro-projects.json')),
  projects = data.projects;
const units = JSON.parse(fs.readFileSync('data/neuro.json')).learningPaths[0].steps.map(s => s.id),
  KEY = 'cs-neuro';
const byId = id => projects.find(p => p.id === id);
// Three answers that keep the memo rule: twelve words each, and a number in the first.
const MEMO = {
  result: 'My function gave 6 right answers, and the picture shows the same thing as the table below it.',
  limitation: 'The inputs were made up, so this says nothing about how it would do on a real recording.',
  next: 'I would add noise step by step and watch at which point the first answer turns wrong.',
};
const tick = () => new Promise(resolve => setImmediate(resolve));
function python(code) {
  const r = spawnSync('python3', ['-'], { input: code, encoding: 'utf8', timeout: 5000, maxBuffer: 2000000 });
  return { ok: r.status === 0, stdout: r.stdout || '', stderr: r.stderr || r.error?.message || '' };
}
const defaultSaved = () =>
  new Map([
    [KEY, JSON.stringify({ pathDone: units, milestones: { 'neural-signal-viewer': { passed: true, ts: 50 } } })],
  ]);
function harness(seed = defaultSaved(), path = '/neuro?project=neural-signal-viewer') {
  const dom = new JSDOM('<!doctype html><body><div id="app"></div></body>', {
    url: 'http://localhost' + path,
    runScripts: 'outside-only',
    pretendToBeVisual: true,
    storageQuota: 20000000,
  });
  const w = dom.window,
    ctx = dom.getInternalVMContext(),
    errors = [],
    fetched = [],
    downloads = [],
    blobs = new Map(),
    shown = [],
    copied = [],
    packages = [];
  let failure = false,
    fetchFailure = false,
    fetchGate = null,
    holdExecution = false,
    failResult = false,
    prelude = '',
    broken = '',
    jumps = 0,
    executions = 0;
  for (const [key, value] of seed) w.localStorage.setItem(key, value);
  const originalSet = w.Storage.prototype.setItem;
  w.Storage.prototype.setItem = function (key, value) {
    if (failure && key === KEY) throw new w.DOMException('Test quota', 'QuotaExceededError');
    return originalSet.call(this, key, value);
  };
  w.addEventListener('error', event => {
    errors.push(event.error);
    event.preventDefault();
  });
  w.HTMLDialogElement.prototype.showModal = function () {
    this.setAttribute('open', '');
  };
  w.HTMLDialogElement.prototype.close = function () {
    this.removeAttribute('open');
  };
  w.TextEncoder = TextEncoder;
  Object.defineProperty(w, 'crypto', { value: crypto });
  w.scrollTo = () => jumps++;
  w.HTMLElement.prototype.scrollIntoView = function (options) {
    shown.push([this, options]);
  };
  Object.defineProperty(w.navigator, 'clipboard', { value: { writeText: async text => copied.push(text) } });
  w.confirm = () => true;
  w.CortexProgress = { OWNER: 'test-owner' };
  w.stopTimer = () => {};
  w.session = null;
  w.el = html => {
    const t = w.document.createElement('template');
    t.innerHTML = html;
    return t.content.firstElementChild;
  };
  w.esc = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
  w.topbar = () => w.el('<header>Neuroengineering</header>');
  w.sectionUrl = () => '/neuro';
  w.setView = root => w.document.querySelector('#app').replaceChildren(root);
  w.Blob = class {
    constructor(parts) {
      this.text = parts.join('');
    }
  };
  w.URL.createObjectURL = blob => {
    const url = 'blob:test-' + blobs.size;
    blobs.set(url, blob.text);
    return url;
  };
  w.URL.revokeObjectURL = () => {};
  w.HTMLAnchorElement.prototype.click = function () {
    downloads.push({ name: this.download, text: blobs.get(this.href) });
  };
  w.fetch = async url => {
    fetched.push(url);
    if (fetchGate) await fetchGate;
    return { ok: !fetchFailure, json: async () => JSON.parse(fs.readFileSync(String(url).split('?')[0])) };
  };
  w.runPythonCode = async (code, options = {}) => {
    executions++;
    packages.push(options.packages);
    if (holdExecution)
      return new Promise(resolve => {
        const finish = () => resolve({ ok: false, reason: 'stopped', stdout: '', stderr: 'Stopped in test adapter' });
        if (options.signal.aborted) finish();
        else options.signal.addEventListener('abort', finish, { once: true });
      });
    if (broken) return { ok: false, reason: broken, stdout: '', stderr: 'No Python in this test' };
    const result = python(prelude + code);
    if (failResult) failure = true;
    return result;
  };
  const run = code => vm.runInContext(code, ctx);
  for (const file of [
    'study-storage.js',
    'code-evaluator.js',
    'neuro-project-engine.js',
    'neuro-practitioner.js',
    'neuro.js',
  ])
    run(fs.readFileSync(file, 'utf8'));
  const find = selector => w.document.querySelector(selector);
  const click = selector => {
    const node = find(selector);
    assert.ok(node, 'Missing ' + selector + ': ' + find('main')?.textContent.slice(0, 200));
    node.click();
    assert.equal(errors.length, 0, errors[0]?.stack);
  };
  const input = (selector, value) => {
    const node = find(selector);
    assert.ok(node, selector);
    node.value = value;
    node.dispatchEvent(new w.Event('input', { bubbles: true }));
  };
  return {
    w,
    dom,
    run,
    find,
    click,
    input,
    fetched,
    downloads,
    errors,
    shown,
    copied,
    packages,
    text: selector => find(selector).textContent.replace(/\s+/g, ' ').trim(),
    entry: () => w.renderNeuroEngineering({ fromUrl: true }),
    async until(predicate) {
      const end = Date.now() + 2000;
      while (!predicate() && Date.now() < end) await new Promise(resolve => setTimeout(resolve, 5));
      assert.ok(predicate(), 'Expected async project view did not settle');
    },
    state: () => JSON.parse(w.localStorage.getItem(KEY)),
    work: id => JSON.parse(w.localStorage.getItem(KEY)).projects?.[id]?.current,
    raw: () => w.localStorage.getItem(KEY),
    force(key, value) {
      originalSet.call(w.localStorage, key, value);
    },
    snapshot: () =>
      new Map(
        Array.from({ length: w.localStorage.length }, (_, i) => {
          const key = w.localStorage.key(i);
          return [key, w.localStorage.getItem(key)];
        })
      ),
    async open(id, runId) {
      w.history.pushState({}, '', '/neuro?project=' + id + (runId ? '&run=' + runId : ''));
      await this.entry();
    },
    async start(id) {
      await this.open(id);
      click('#project-start');
    },
    async check(project) {
      input('#project-prediction', 'I predict a result that depends on these inputs.');
      input('#project-code', project.solution);
      click('#project-check');
      await tick();
    },
    memo() {
      for (const key of Core.MEMO) input(`[data-project-memo="${key}"]`, MEMO[key]);
    },
    async solution() {
      click('#project-reference');
      await tick();
      click('#project-reference-open');
    },
    download(selector) {
      click(selector);
      return downloads.at(-1);
    },
    get executions() {
      return executions;
    },
    get jumps() {
      return jumps;
    },
    set prelude(value) {
      prelude = value;
    },
    set broken(value) {
      broken = value;
    },
    set fail(value) {
      failure = value;
    },
    set fetchFail(value) {
      fetchFailure = value;
    },
    set fetchGate(value) {
      fetchGate = value;
    },
    set hold(value) {
      holdExecution = value;
    },
    set failResult(value) {
      failResult = value;
    },
    close() {
      dom.window.close();
    },
  };
}

test('all six projects check, finish, export and preserve prior completion records through real controllers', async () => {
  const h = harness(),
    before = h.raw();
  await h.entry();
  assert.equal(h.raw(), before, 'Opening the specification is read-only');
  for (const p of projects) {
    await h.start(p.id);
    assert.equal(h.work(p.id).draft, p.starter);
    await h.solution();
    assert.ok(h.work(p.id).modelViewedAt);
    await h.check(p);
    const checked = h.work(p.id);
    assert.equal(checked.attempts.at(-1).result.passed, true, p.id);
    assert.equal(h.find('#project-prediction').readOnly, true);
    assert.equal(h.find('#project-finish').disabled, true);
    h.memo();
    assert.equal(h.find('#project-finish').disabled, false);
    h.click('#project-finish');
    const work = h.work(p.id);
    assert.ok(work.completedAt);
    assert.equal(work.completion.assisted, true);
    Core.validateWork(work);
    assert.ok(h.find('#project-new'));
    assert.match(h.find('main').textContent, /not an independent review of your work/);
    const file = h.download('#project-python'),
      reproduced = python(file.text);
    assert.match(file.name, /^[a-z_]+\.py$/);
    assert.equal(reproduced.ok, true, reproduced.stderr);
    assert.match(reproduced.stdout, new RegExp(`${p.checks.cases.length} of ${p.checks.cases.length} cases passed`));
    assert.equal(JSON.parse(h.download('#project-record').text).work.runId, work.runId);
    // Both files are for other people. They speak in the student's voice and never to the student.
    for (const text of [file.text, h.download('#project-report').text])
      assert.doesNotMatch(text, /\byou(?:r|rs)?\b/i, p.id);
  }
  assert.deepEqual(h.state().milestones['neural-signal-viewer'], { passed: true, ts: 50 });
  assert.equal(h.executions, 6);
  h.close();
});
test('actual unit prerequisites and prior project access replace the old any-N-units gate', async () => {
  const locked = harness(new Map([[KEY, JSON.stringify({ pathDone: units.slice(7), milestones: {} })]]));
  await locked.entry();
  assert.equal(locked.find('#project-start').disabled, true);
  locked.close();
  const retained = harness(
    new Map([[KEY, JSON.stringify({ pathDone: [], milestones: { 'spike-detector': { passed: true, ts: 123 } } })]]),
    '/neuro?project=spike-detector'
  );
  await retained.entry();
  assert.equal(retained.find('#project-start').disabled, false);
  retained.click('#project-start');
  assert.match(retained.find('main').textContent, /finished an earlier form of this project/);
  retained.close();
});
test('a stored revision-one spike project resumes without the catalog after signed-zero normalization', async () => {
  const project = JSON.parse(JSON.stringify(projects.find(p => p.id === 'spike-detector')));
  project.revision = 1;
  project.inputSha256 = 'fc384baf91e4481bc8d5bd48b57b8c521b7a85921179910271f35018e96e26f2';
  const work = Core.create(project, 'legacy-spike-run', 1);
  work.prediction = 'Preserve this prediction across reload.';
  const saved = new Map([
    [KEY, JSON.stringify({ pathDone: [], projects: { 'spike-detector': { current: work, history: [] } } })],
  ]);
  const h = harness(saved, '/neuro?project=spike-detector&run=legacy-spike-run');
  h.fetchFail = true;
  await h.entry();
  assert.equal(h.find('h1').textContent, 'Spike Detector + Feature Vector');
  assert.equal(h.find('#project-prediction').value, work.prediction);
  assert.equal(h.fetched.length, 0, 'A frozen record must resume without new content');
  assert.equal(h.raw(), saved.get(KEY), 'Compatibility must preserve the original saved checksum');
  h.close();
});
test('saved work reloads without a course/catalog request and an edited draft requires a fresh check', async () => {
  const h = harness();
  await h.start(projects[0].id);
  await h.check(projects[0]);
  h.memo();
  h.input('#project-code', projects[0].solution + '\n# a changed draft');
  assert.equal(h.find('#project-finish').disabled, true);
  const work = h.work(projects[0].id),
    next = harness(h.snapshot(), '/neuro?project=' + projects[0].id + '&run=' + work.runId);
  next.fetchFail = true;
  await next.entry();
  assert.equal(next.fetched.length, 0);
  assert.equal(next.find('#project-code').value, work.draft);
  assert.equal(next.find('#project-finish').disabled, true);
  assert.deepEqual(next.work(projects[0].id).content, projects[0]);
  // Finishing a run that came from storage still leads to the next project.
  next.click('#project-check');
  await tick();
  next.click('#project-finish');
  assert.equal(next.text('#project-after'), 'Next project');
  next.fetchFail = false;
  next.click('#project-after');
  await next.until(() => next.find('#project-start'));
  assert.equal(next.find('h1').textContent, 'Spike Detector + Feature Vector');
  assert.equal(next.find('#project-start').disabled, false);
  h.close();
  next.close();
});
test('failed draft/start/check writes retain work and never launch Python before the first save succeeds', async () => {
  const h = harness();
  await h.entry();
  const before = h.raw();
  h.fail = true;
  h.click('#project-start');
  assert.equal(h.raw(), before);
  h.fail = false;
  h.run('StudyStorage.retry()');
  await h.until(() => h.find('#project-code'));
  const saved = h.raw();
  h.fail = true;
  h.input('#project-code', 'def f(x):\n    return x<2');
  assert.equal(h.raw(), saved);
  assert.match(
    h.run("StudyStorage.recovery().records['cs-neuro'].thisTab.projects['neural-signal-viewer'].current.draft"),
    /x<2/
  );
  h.fail = false;
  h.run('StudyStorage.retry()');
  await tick();
  h.input('#project-prediction', 'My saved prediction');
  h.input('#project-code', projects[0].solution);
  h.fail = true;
  h.click('#project-check');
  assert.equal(h.executions, 0);
  h.fail = false;
  h.run('StudyStorage.retry()');
  // The recovered save settles a few milliseconds later, so one event-loop turn is not always enough.
  await h.until(() => h.work(projects[0].id).attempts.at(-1)?.status === 'interrupted');
  assert.equal(h.work(projects[0].id).attempts.at(-1).status, 'interrupted');
  assert.equal(h.executions, 0);
  assert.equal(h.find('#project-finish').disabled, true);
  h.close();
});
test('failed result and completion saves do not advance the visible state until recovery', async () => {
  const h = harness();
  await h.start(projects[0].id);
  h.failResult = true;
  await h.check(projects[0]);
  assert.ok(h.find('#study-save-conflict'));
  assert.equal(h.work(projects[0].id).attempts.at(-1).status, 'running');
  h.fail = false;
  h.failResult = false;
  h.run('StudyStorage.retry()');
  await tick();
  assert.equal(h.work(projects[0].id).attempts.at(-1).result.passed, true);
  h.memo();
  h.fail = true;
  h.click('#project-finish');
  assert.equal(h.work(projects[0].id).completedAt, null);
  assert.equal(h.find('#project-new'), null);
  h.fail = false;
  h.run('StudyStorage.retry()');
  // Recovery verifies the saved inputs asynchronously before rebuilding the completed view.
  await h.until(() => h.find('#project-new'));
  assert.ok(h.work(projects[0].id).completedAt);
  assert.ok(h.find('#project-new'));
  h.close();
});
test('Stop and navigation cancel an active check; reloading a pending check never assigns a pass', async () => {
  const h = harness();
  await h.start(projects[0].id);
  h.input('#project-prediction', 'I predict a stopping case.');
  h.input('#project-code', projects[0].solution);
  h.hold = true;
  h.click('#project-check');
  assert.equal(h.find('#project-stop').hidden, false);
  h.click('#project-stop');
  await tick();
  assert.equal(h.work(projects[0].id).attempts.at(-1).result.passed, false);
  assert.equal(h.text('#project-status'), 'Stopped.');
  assert.equal(h.find('#project-code').readOnly, false);
  h.click('#project-check');
  const snapshot = h.snapshot(),
    runId = h.work(projects[0].id).runId;
  h.w.history.pushState({}, '', '/academy');
  h.w.setView(h.w.el('<main>A different page</main>'));
  await tick();
  assert.equal(h.find('main').textContent, 'A different page');
  assert.equal(h.work(projects[0].id).attempts.at(-1).result.passed, false);
  const next = harness(snapshot, '/neuro?project=' + projects[0].id + '&run=' + runId);
  await next.entry();
  assert.equal(next.work(projects[0].id).attempts.at(-1).status, 'interrupted');
  assert.equal(next.find('#project-finish').disabled, true);
  h.close();
  next.close();
});
test('Python that never started says so and does not count as a check', async () => {
  const h = harness(),
    id = projects[0].id;
  await h.start(id);
  for (const reason of ['runtime', 'load-timeout', 'unsupported', 'busy']) {
    h.broken = reason;
    await h.check(projects[0]);
    assert.equal(h.text('#project-result h2'), 'Python could not start');
    assert.equal(h.work(id).attempts.at(-1).status, 'interrupted', reason);
    assert.equal(h.find('#project-check').disabled, false);
  }
  h.broken = '';
  h.click('#project-check');
  await tick();
  assert.equal(h.text('#project-result h2'), 'All 7 cases passed');
  h.close();
});
test('new account and newer-tab records cannot be replaced by this project', async () => {
  for (const owner of [false, true]) {
    const h = harness();
    await h.start(projects[0].id);
    h.input('#project-prediction', 'Before conflict');
    const key = owner ? 'test-owner' : KEY,
      value = owner ? 'new-owner' : JSON.stringify({ pathDone: [], milestones: {} });
    h.force(key, value);
    h.w.dispatchEvent(new h.w.StorageEvent('storage', { key, storageArea: h.w.localStorage }));
    h.click('#project-check');
    assert.equal(h.executions, 0);
    assert.equal(h.w.localStorage.getItem(key), value);
    assert.equal(h.run('StudyStorage.conflicted'), true);
    h.close();
  }
});
test('wrong-shaped returned data remains inspectable without crashing or earning completion', async () => {
  const h = harness(
    new Map([[KEY, JSON.stringify({ pathDone: units, milestones: { 'leftright-decoder': { passed: true } } })]]),
    '/neuro?project=leftright-decoder'
  );
  await h.entry();
  h.click('#project-start');
  h.input('#project-prediction', 'My function may return a wrong shape.');
  h.input(
    '#project-code',
    'def fit_decoder(*args):\n    return {"test_predictions": [1,1,1,1], "train_predictions": "bad"}\n'
  );
  h.click('#project-check');
  await tick();
  assert.equal(h.errors.length, 0);
  assert.equal(h.find('#project-finish').disabled, true);
  assert.match(h.text('#project-result h2'), /^0 of 9 cases passed$/);
  assert.match(h.text('.nx-case-help'), /has no key "weights" and "bias"/);
  assert.equal(h.find('.nx-finding'), null, 'A result of the wrong shape has no picture');
  h.close();
});
test('completed history stays fixed when a new run begins, and corrupt input snapshots are retained for recovery', async () => {
  const h = harness();
  await h.start(projects[0].id);
  await h.check(projects[0]);
  h.memo();
  h.click('#project-finish');
  const original = h.work(projects[0].id);
  h.click('#project-new');
  assert.notEqual(h.work(projects[0].id).runId, original.runId);
  await h.open(projects[0].id, original.runId);
  assert.equal(h.find('#project-code').readOnly, true);
  assert.equal(h.find('#project-check'), null);
  assert.deepEqual(h.state().projects[projects[0].id].history[0], original);
  const snapshot = h.snapshot(),
    damaged = h.state();
  damaged.projects[projects[0].id].current.content.checks.cases[0].args[0][0] += 1;
  snapshot.set(KEY, JSON.stringify(damaged));
  const bad = harness(snapshot, '/neuro?project=' + projects[0].id);
  const raw = bad.raw();
  await bad.entry();
  assert.equal(bad.raw(), raw);
  assert.ok(bad.find('#study-save-conflict'));
  h.close();
  bad.close();
});
test('late catalog downloads do not replace a newer route', async () => {
  const h = harness();
  let release;
  h.fetchGate = new Promise(resolve => {
    release = resolve;
  });
  const pending = h.entry();
  h.w.history.pushState({}, '', '/academy');
  h.w.setView(h.w.el('<main>Other route</main>'));
  release();
  await pending;
  assert.equal(h.find('main').textContent, 'Other route');
  h.close();
});
test('Back leaves a project with a current run instead of re-pushing the run URL', async () => {
  const h = harness(defaultSaved(), '/neuro'),
    id = projects[0].id;
  // Mirror app.js: popstate re-routes from the URL; the hub itself is outside this harness.
  h.w.addEventListener('popstate', () => {
    if (new URLSearchParams(h.w.location.search).has('project')) h.w.renderNeuroEngineering({ fromUrl: true });
    else h.w.setView(h.w.el('<main>Hub</main>'));
  });
  const popped = () =>
    new Promise(resolve => h.w.addEventListener('popstate', () => setTimeout(resolve, 20), { once: true }));
  await h.w.renderNeuroMilestone(id);
  await h.until(() => h.find('#project-start'));
  assert.equal(h.w.history.length, 2);
  assert.equal(h.w.location.search, '?project=' + id);
  h.click('#project-start');
  const runId = h.work(id).runId;
  assert.equal(h.w.location.search, `?project=${id}&run=${runId}`);
  assert.equal(h.w.history.length, 2, 'Start replaces the project entry');
  let back = popped();
  h.w.history.back();
  await back;
  assert.equal(h.w.location.search, '');
  assert.equal(h.find('main').textContent, 'Hub');
  assert.equal(h.w.history.length, 2);
  let forward = popped();
  h.w.history.forward();
  await forward;
  await h.until(() => h.find('#project-code'));
  assert.equal(h.w.location.search, `?project=${id}&run=${runId}`);
  assert.equal(h.w.history.length, 2, 'Re-routing to the same run writes no history');
  // A bookmark or old entry without the run parameter resolves to the current run in place.
  h.w.history.pushState({}, '', '/neuro?project=' + id);
  await h.entry();
  await h.until(() => h.find('#project-code'));
  assert.equal(h.w.location.search, `?project=${id}&run=${runId}`);
  assert.equal(h.w.history.length, 3);
  back = popped();
  h.w.history.back();
  await back;
  assert.equal(h.w.location.search, `?project=${id}&run=${runId}`);
  back = popped();
  h.w.history.back();
  await back;
  assert.equal(h.find('main').textContent, 'Hub');
  h.close();
});
test('the saved record omits the reference until it is opened in-app', async () => {
  const h = harness(),
    id = projects[0].id;
  await h.start(id);
  const hidden = JSON.parse(h.download('#project-record').text);
  assert.equal(hidden.work.content.solution, undefined);
  assert.equal(hidden.work.content.modelMemo, undefined);
  assert.match(hidden.omitted, /reference/);
  assert.equal(hidden.work.runId, h.work(id).runId);
  assert.deepEqual(h.work(id).content, projects[0], 'The saved record itself is untouched');
  await h.solution();
  const shown = JSON.parse(h.download('#project-record').text);
  assert.equal(shown.work.content.solution, projects[0].solution);
  assert.deepEqual(shown.work.content.modelMemo, projects[0].modelMemo);
  assert.equal(shown.omitted, undefined);
  h.close();
});

/* The points the project pages were rebuilt for, one test each. */
// The code of the first project with one part swapped, so exactly one thing is wrong.
const swap = (from, to) => {
  const code = projects[0].solution.replace(from, to);
  assert.notEqual(code, projects[0].solution, String(from));
  return code;
};
async function checked(h, code) {
  h.input('#project-prediction', 'About 8 samples reach the threshold.');
  h.input('#project-code', code);
  h.click('#project-check');
  await tick();
}
test('1: the answer to a check stands at the button and under the editor, on the same page', async () => {
  const h = harness();
  await h.start(projects[0].id);
  const main = h.find('main'),
    area = h.find('#project-code'),
    jumps = h.jumps;
  h.click('#project-check');
  assert.match(h.text('#project-status'), /First write down what you expect/);
  assert.equal(h.w.document.activeElement, h.find('#project-prediction'));
  assert.equal(h.find('#project-prediction').getAttribute('aria-invalid'), 'true');
  assert.equal(h.executions, 0);
  assert.equal(h.work(projects[0].id).attempts.length, 0, 'A missing prediction is not a check');
  await checked(h, projects[0].solution);
  assert.equal(h.find('main'), main, 'The page is not built again');
  assert.equal(h.find('#project-code'), area);
  assert.equal(h.jumps, jumps, 'Nothing scrolls to the top');
  assert.equal(h.text('#project-status'), 'All 7 cases passed.');
  assert.ok(h.find('.nx-win-foot #project-status'), 'The message stands next to the buttons');
  assert.ok(h.find('.nx-editor-win ~ #project-result'), 'The result follows the editor');
  assert.equal(h.w.document.activeElement, h.find('#project-result h2'));
  assert.deepEqual({ ...h.shown.at(-1)[1] }, { behavior: 'auto', block: 'nearest' });
  h.close();
});
test('2: the first failed case is open, with its call and one sentence that names the mistake', async () => {
  const h = harness();
  await h.start(projects[0].id);
  for (const [code, sentence] of [
    [
      swap(/return dict\(mean=[^]*$/, 'return [sum(samples) / len(samples), min(samples)]\n'),
      /returned a list, and the task asks for a dictionary with the keys "mean", "minimum", "maximum", "duration_s", "above_indices" and "sample_count"/,
    ],
    [swap('sample_count=', 'sample_counts='), /has no key "sample_count"\. You wrote "sample_counts" instead/],
    [swap('duration_s=', 'Duration='), /has no key "duration_s"\. You wrote "Duration" instead/],
    [swap(/, minimum=min\(samples\), maximum=max\(samples\)/, ''), /has no key "minimum" and "maximum"\.$/],
    [
      swap('sample_count=len(indices))', 'sample_count=len(indices), unit="mV")'),
      /has a key that nobody asked for: "unit"/,
    ],
    [
      swap('sum(samples) / len(samples)', 'str(sum(samples) / len(samples))'),
      /mean should be a number, and your function returned a text/,
    ],
    [swap('above_indices=indices', 'above_indices=indices[1:]'), /above_indices has 7 entries, and 8 are expected/],
    [
      swap('above_indices=indices', 'above_indices=[i + 1 for i in indices]'),
      /above_indices\[0\] is 4, and 3 is expected/,
    ],
    [swap('above_indices=indices', 'above_indices=tuple(indices)'), /round brackets\. That is a tuple/],
    [
      swap('len(samples) / sample_rate_hz', '(len(samples) - 1) / sample_rate_hz'),
      /duration_s is 0\.023, and 0\.024 is expected/,
    ],
    [swap('return dict(', 'result = dict('), /handed back nothing/],
    [swap('_values(samples)', 'samples.append(0); samples.pop(0)'), /changed the list it was given/],
    [swap('sum(samples)', 'totl'), /does not know the name totl.*It happened in line 15: return dict\(mean=totl/],
  ]) {
    await checked(h, code);
    assert.match(h.text('.nx-case-help > p'), sentence);
    assert.match(h.text('.nx-case-help > b'), /^Start with case 1: The 24-sample recording$/);
    assert.equal(
      h.text('.nx-case-help .nx-call'),
      'analyze_signal([-72, -70, -68, -42, -65, …] (24 values), -50, 1000)'
    );
  }
  // The two results stand next to each other, and a wrong row says so in words.
  await checked(h, swap('sample_count=', 'sample_counts='));
  const rows = [...h.w.document.querySelectorAll('.nx-case-help tbody tr')].map(row => row.textContent);
  assert.equal(rows.length, 7);
  assert.equal(rows.filter(text => /right$/.test(text)).length, 5);
  assert.ok(
    rows.some(text => /^sample_countmissing8different$/.test(text)),
    rows.join(' | ')
  );
  assert.ok(rows.some(text => /^sample_counts8nobody asked for itdifferent$/.test(text)));
  assert.deepEqual(
    rows.slice(0, 2).map(text => /different$/.test(text)),
    [true, true],
    'What differs comes first'
  );
  // Equal numbers in round brackets: only Python's own text shows the difference.
  await checked(h, swap('above_indices=indices', 'above_indices=tuple(indices)'));
  assert.match(h.text('.nx-case-help'), /'above_indices': \(3, 5, 6, 9, 10, 13, 16, 19\)/);
  // Cases that should stop with an error say how, and Python that never reached the function says where.
  await checked(h, swap('or sample_rate_hz <= 0', ''));
  assert.match(h.text('.nx-case-help > b'), /case 6: A sample rate of 0/);
  await checked(h, 'def analyze(samples):\n    return 1');
  assert.match(
    h.text('#project-result'),
    /There is no function called analyze_signal.*Keep the first line of the starter: def analyze_signal\(samples, threshold, sample_rate_hz\):/
  );
  await checked(h, '\ndef analyze_signal(samples, threshold, sample_rate_hz)\n    return 1');
  assert.match(
    h.text('#project-result'),
    /Line 2: def analyze_signal\(samples, threshold, sample_rate_hz\).*ends with a colon/
  );
  await checked(h, `print("x" * 17000)\n${projects[0].solution}`);
  assert.match(h.text('#project-result'), /Too much was printed/);
  h.close();
});
test('2: events inside a list are compared key by key', async () => {
  const h = harness(
      new Map([[KEY, JSON.stringify({ pathDone: units, milestones: { 'spike-detector': { passed: true } } })]]),
      '/neuro?project=spike-detector'
    ),
    p = byId('spike-detector');
  await h.start(p.id);
  await checked(h, p.solution.replace(/width_ms/g, 'width'));
  assert.match(
    h.text('.nx-case-help > p'),
    /The dictionary events\[0\] has no key "width_ms"\. You wrote "width" instead/
  );
  await checked(h, p.solution.replace(/1000 \* /, ''));
  assert.match(h.text('.nx-case-help > p'), /events\[0\]\["width_ms"\] is /);
  h.close();
});
// A saved record in which the exercises behind a project were passed with the student's own code.
const lessons = JSON.parse(fs.readFileSync('data/neuro.json')).neuroCodeLessons;
const passedWith = (id, draft) => {
  const content = lessons.find(item => item.id === id);
  return {
    content,
    draft: 'later work in the editor',
    attempts: [{ draft, at: 5, passed: true }],
    support: {},
    startedAt: 1,
  };
};
test('3: the starter returns the right structure, and the student can bring their own functions along', async () => {
  const count =
      'LIMIT = 3\ndef count_events(samples, threshold):\n    """Counts\n    crossings."""\n    n = 0\n    for sample in samples:\n        n += sample >= threshold\n    return min(n, LIMIT)\n\ntrace = [1, 2]\nprint(count_events(trace, 1))',
    features = 'import math\ndef window_features(samples):\n    return [math.sqrt(4)]\nprint(window_features([1]))';
  const saved = {
    pathDone: units,
    milestones: { 'neural-signal-viewer': { passed: true } },
    code: { 'code-loops-spike-counting': { current: passedWith('code-loops-spike-counting', count) } },
    units: {},
  };
  const h = harness(new Map([[KEY, JSON.stringify(saved)]]), '/neuro?project=spike-detector');
  await h.start('spike-detector');
  const buttons = () => [...h.w.document.querySelectorAll('[data-project-insert]')].map(node => node.textContent);
  assert.deepEqual(buttons(), ['Insert my count_events'], 'Only exercises the student has passed');
  h.click('[data-project-insert="code-loops-spike-counting"]');
  const draft = h.work('spike-detector').draft;
  assert.equal(h.find('#project-code').value, draft);
  assert.ok(draft.startsWith('LIMIT = 3\n\n\ndef count_events('), draft.slice(0, 80));
  assert.ok(!draft.includes('trace') && !draft.includes('print('), 'Trial lines stay behind');
  assert.ok(draft.indexOf('def count_events') < draft.indexOf('def detect_runs'));
  assert.ok(python(draft + '\nassert count_events([1, 5, 6, 7, 8], 5) == 3').ok);
  assert.match(h.text('#project-status'), /^Inserted count_events above detect_runs\.$/);
  h.click('[data-project-insert="code-loops-spike-counting"]');
  assert.equal(h.work('spike-detector').draft, draft, 'A second press changes nothing');
  assert.match(h.text('#project-status'), /already in the editor/);
  // More than the editor can hold is refused with a message, and nothing is lost.
  const full = byId('spike-detector').starter + '#'.repeat(39900 - byId('spike-detector').starter.length);
  h.input('#project-code', full);
  h.click('[data-project-insert="code-loops-spike-counting"]');
  assert.match(h.text('#project-status'), /^That is more than the editor can hold/);
  assert.equal(h.find('#project-code').value, full);
  assert.equal(h.work('spike-detector').draft, full);
  // Another function of the same name is never overwritten.
  h.input('#project-code', draft.replace('n = 0', 'n = 1'));
  h.click('[data-project-insert="code-loops-spike-counting"]');
  assert.match(h.text('#project-status'), /already has count_events with other lines/);
  h.close();
  // The capstone takes the functions of all four projects before it, from finished or open runs.
  const groups = {};
  for (const id of byId('closed-loop-capstone').buildsOn) {
    const p = byId(id),
      work = Core.create(p, 'run-' + id, 10);
    Core.edit(work, 'prediction', 'It passes.');
    Core.edit(work, 'draft', id === 'noise-smoother' ? 'import statistics\n' + p.solution : p.solution);
    const attempt = Core.begin(work, 'check-' + id);
    Core.finish(work, attempt.id, {
      passed: true,
      message: 'ok',
      cases: p.checks.cases.map(() => ({ passed: true, actual: '', expected: '', argsPreserved: true })),
    });
    groups[id] = { current: work, history: [] };
  }
  const capstone = harness(
    new Map([
      [
        KEY,
        JSON.stringify({
          pathDone: units,
          milestones: { 'closed-loop-capstone': { passed: true } },
          projects: groups,
          code: { 'code-feature-extraction': { current: passedWith('code-feature-extraction', features) } },
        }),
      ],
    ]),
    '/neuro?project=closed-loop-capstone'
  );
  await capstone.start('closed-loop-capstone');
  const all = [...capstone.w.document.querySelectorAll('[data-project-insert]')].map(node => node.textContent);
  assert.deepEqual(all, [
    'Insert all',
    'Insert my remove_baseline',
    'Insert my detect_runs',
    'Insert my fit_decoder',
    'Insert my control_cursor',
  ]);
  capstone.click('[data-project-insert=""]');
  const code = capstone.work('closed-loop-capstone').draft;
  for (const name of ['remove_baseline', 'detect_runs', 'fit_decoder', 'control_cursor', 'run_pipeline'])
    assert.equal(code.split(`def ${name}(`).length, 2, name);
  assert.ok(code.startsWith('import statistics\nimport math\n'));
  assert.equal(code.split('import math').length, 2, 'An import stands there once');
  assert.ok(python(code).ok);
  capstone.close();
});
test('4: the editor works as in the units, and Run tries a small example without counting as a check', async () => {
  const h = harness(),
    id = projects[0].id;
  await h.start(id);
  const area = h.find('#project-code'),
    key = (name, extra = {}) => {
      const event = new h.w.KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true, ...extra });
      area.dispatchEvent(event);
      return event;
    };
  area.focus();
  area.setSelectionRange(0, 0);
  assert.equal(key('Tab').defaultPrevented, true);
  assert.ok(h.work(id).draft.startsWith('    def analyze_signal'), 'Tab indents, and the draft is saved');
  h.input('#project-code', 'print("hello")\n' + projects[0].solution);
  key('Enter', { ctrlKey: true });
  await tick();
  assert.equal(h.executions, 1);
  assert.equal(h.text('#project-result h2'), 'The small example is right');
  assert.equal(h.text('.nx-case-help .nx-call'), 'analyze_signal([-70, -50, -40, -60], -50, 100)');
  assert.equal(h.text('#project-output'), 'hello');
  assert.equal(h.w.document.activeElement, area, 'The keyboard stays in the editor');
  assert.equal(h.work(id).attempts.length, 0);
  assert.equal(h.find('#project-prediction').readOnly, false);
  h.input('#project-code', projects[0].solution.replace('x >= threshold', 'x > threshold'));
  h.click('#project-run');
  await tick();
  assert.equal(h.text('#project-result h2'), 'The small example is not right yet');
  assert.match(h.text('.nx-case-help > p'), /above_indices has 1 entry, and 2 are expected/);
  // The status line is read aloud, so "Saved." is written once and not after every key.
  let told = 0;
  new h.w.MutationObserver(() => told++).observe(h.find('#project-status'), { childList: true });
  for (const text of ['a', 'ab', 'abc']) {
    h.input('#project-code', text);
    await tick();
  }
  assert.equal(h.text('#project-status'), 'Saved.');
  assert.equal(told, 1);
  h.close();
});
test('4: the More menu closes for the keyboard and for a press outside, but not under a click in Safari', async () => {
  const h = harness();
  await h.start(projects[0].id);
  const more = h.find('.neuro-sandbox-more'),
    summary = more.querySelector('summary'),
    leave = relatedTarget =>
      summary.dispatchEvent(new h.w.FocusEvent('focusout', { bubbles: true, relatedTarget: relatedTarget || null })),
    press = selector => h.find(selector).dispatchEvent(new h.w.Event('pointerdown', { bubbles: true }));
  more.open = true;
  // What Safari sends when a button in the menu is pressed: no new place for the focus, or only the window around it.
  leave(null);
  leave(h.find('.nx-editor-win'));
  press('#project-hint');
  assert.equal(more.open, true);
  h.click('#project-hint');
  await tick();
  assert.equal(more.open, false);
  assert.equal(h.w.document.querySelectorAll('#project-help .sochint').length, 1);
  more.open = true;
  leave(h.find('#project-code'));
  assert.equal(more.open, false);
  more.open = true;
  press('.nx-win-bar');
  assert.equal(more.open, false);
  more.open = true;
  summary.dispatchEvent(new h.w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  assert.equal(more.open, false);
  assert.equal(h.w.document.activeElement, summary);
  h.close();
});
test('5: NumPy is loaded when the code imports it, and its numbers and arrays count as plain ones', async () => {
  const h = harness(),
    id = projects[0].id;
  await h.start(id);
  // A stand-in for the package: values that only become plain through tolist().
  h.prelude = `
import sys, types
class Value:
    def __init__(self, value): self.value = value
    def tolist(self): return self.value
module = types.ModuleType('numpy')
module.array = module.float64 = Value
sys.modules['numpy'] = module
`;
  const code = projects[0].solution
    .replace('import math', 'import math\nimport numpy as np')
    .replace('mean=sum(samples) / len(samples)', 'mean=np.float64(sum(samples) / len(samples))')
    .replace('above_indices=indices', 'above_indices=np.array(indices)');
  await checked(h, code);
  assert.deepEqual([...h.packages.at(-1)], ['numpy']);
  assert.equal(h.text('#project-result h2'), 'All 7 cases passed');
  assert.deepEqual(h.work(id).attempts.at(-1).result.cases[0].value.above_indices, [3, 5, 6, 9, 10, 13, 16, 19]);
  await checked(h, '# numpy is only named here\n' + projects[0].solution);
  assert.equal(h.packages.at(-1).length, 0);
  for (const p of projects) assert.doesNotMatch(p.solution, /numpy/);
  h.close();
});
test('6: results are pictures and tables, and the raw data is folded away', async () => {
  const everything = Object.fromEntries(projects.map(p => [p.id, { passed: true }]));
  const h = harness(new Map([[KEY, JSON.stringify({ pathDone: units, milestones: everything })]]));
  const rows = index =>
    [...h.w.document.querySelectorAll('.nx-finding')[index].querySelectorAll('.nx-table tbody tr')]
      .filter(row => !row.closest('details'))
      .map(row => [...row.children].map(cell => cell.textContent));
  const expected = {
    'neural-signal-viewer': [
      ['Mean', '-60.208 mV'],
      ['Smallest sample', '-73 mV'],
      ['Largest sample', '-38 mV'],
      ['Duration', '0.024 s'],
      ['Samples at or above -50 mV', '8 of 24'],
      ['Their positions', '3, 5, 6, 9, 10, 13, 16, 19'],
    ],
    'spike-detector': [
      ['Event 1', '28', '14 ms', '-82.6 µV', '1 sample, 0.5 ms'],
      ['Event 2', '71', '35.5 ms', '-93 µV', '2 samples, 1 ms'],
      ['Event 3', '163', '81.5 ms', '-87.4 µV', '2 samples, 1 ms'],
      ['Event 4', '209', '104.5 ms', '-71.8 µV', '1 sample, 0.5 ms'],
    ],
    'noise-smoother': [
      ['Window 1', '0 µV', '0 µV', '0 µV'],
      ['Window 5', '11.3 µV', '7.4 µV', '0.3 µV'],
      ['Window 15', '14.3 µV', '3.9 µV', '1.1 µV'],
    ],
    'leftright-decoder': [
      ['Point A', '(4, 2)', '-5.33', '-1', '-1', 'right'],
      ['Point B', '(2, 4)', '5.33', '+1', '+1', 'right'],
      ['Point C', '(3, 3)', '0', '-1', '-1', 'right, exactly on the line'],
      ['Point D', '(5, 1)', '-10.67', '-1', '-1', 'right'],
    ],
    'cursor-simulator': [
      ['No delay', '0%', '0.41 s', '0%', '0.48 s'],
      ['80 ms delay', '9%', '0.43 s', '6%', 'not before the end'],
      ['150 ms delay', '37%', 'not before the next jump', '21%', 'not before the end'],
    ],
    'closed-loop-capstone': [
      ['Trial 1', '3 and 1', '-4', '-1', '-1', 'right'],
      ['Trial 2', '1 and 3', '4', '+1', '+1', 'right'],
      ['Trial 3', '2 and 2', '0', '0', '-1', 'unsure, exactly on the line'],
      ['Trial 4', '1 and 3', '4', '+1', '+1', 'right'],
    ],
  };
  for (const p of projects) {
    await h.start(p.id);
    await h.check(p);
    assert.deepEqual(rows(0), expected[p.id], p.id);
    const raw = h.find('.nx-raw');
    assert.ok(raw.closest('details') && !raw.closest('details').open, p.id);
    assert.doesNotMatch(h.find('#project-result').innerHTML, /NaN|undefined|Infinity/);
    for (const node of h.w.document.querySelectorAll('.nx-finding .neuro-series'))
      assert.ok(node.querySelector('svg title, svg[aria-label]'), p.id);
  }
  const figures = () => h.w.document.querySelectorAll('.nx-finding .neuro-series');
  await h.open('cursor-simulator');
  assert.equal(figures().length, 1, 'All delays share one picture');
  assert.equal(figures()[0].querySelectorAll('.nx-key li').length, 4, 'The target and three delays');
  await h.open('leftright-decoder');
  assert.ok(figures()[0].querySelector('line.neuro-series-threshold'), 'The line of the decoder');
  const rings = () => figures()[0].querySelector('svg').querySelectorAll('.nx-point-ring').length;
  assert.equal(rings(), 0);
  // The capstone shows its margin, the unsure trial, and all six sessions with their own number of trials.
  await h.open('closed-loop-capstone');
  assert.ok(figures()[0].querySelector('polygon.neuro-fig-band'), 'The margin along the line');
  assert.match(h.text('#project-result'), /Test trials right: 3 of 4\. Unsure: 1\./);
  assert.match(h.text('#project-result'), /Shaded: trial 3 \(unsure, so the old target stays\)\./);
  assert.deepEqual(
    rows(1).map(row => row.at(-1)),
    ['-1, +1, 0, +1', '-1, +1, 0, +1', '0, 0, 0, 0', '-1, 0, 0, +1', '-1, 0, +1', '+1, +1, +1']
  );
  // A point that comes out wrong gets a ring and a marked row.
  await h.open('leftright-decoder');
  await checked(h, byId('leftright-decoder').solution.replace('+ bias > 0', '+ bias >= 0'));
  assert.equal(rings(), 1, 'One ring for the wrong point');
  assert.equal(h.w.document.querySelectorAll('.nx-finding tr.is-off').length, 1);
  assert.equal(rows(0)[2].at(-1), 'wrong, exactly on the line');
  // The name of a point never stands on another point, in the wide and in the narrow picture.
  for (const id of ['leftright-decoder', 'closed-loop-capstone']) {
    await h.open(id);
    for (const svg of figures()[0].querySelectorAll('.neuro-series-plot svg')) {
      const number = (node, key) => Number(node.getAttribute(key)),
        spots = [...svg.querySelectorAll('.nx-point > :is(circle, rect):not(.nx-point-ring)')].map(node =>
          node.tagName === 'rect'
            ? [number(node, 'x') + 5.5, number(node, 'y') + 5.5]
            : [number(node, 'cx'), number(node, 'cy')]
        ),
        names = [...svg.querySelectorAll('.nx-point text')].map(node => [number(node, 'x'), number(node, 'y') - 5]);
      assert.equal(names.length, 4);
      for (const [nx, ny] of names)
        for (const [cx, cy] of spots)
          assert.ok(Math.abs(nx - cx) >= 10 || Math.abs(ny - cy) >= 11, `${id} ${nx} ${ny}`);
    }
  }
  // A class of these pictures that another part of the site styles can hide them. That happened once.
  const css = fs.readFileSync('styles.css', 'utf8'),
    from = css.indexOf('MIDNIGHT — Neuroengineering, the project pages'),
    to = css.indexOf('/* ====', from),
    elsewhere = css.slice(0, from) + css.slice(to) + fs.readFileSync('academy.css', 'utf8'),
    marks = new Set(
      [...h.w.document.querySelectorAll('.nx-finding svg [class]')].flatMap(node =>
        [...node.classList].filter(name => name.startsWith('nx-'))
      )
    );
  assert.ok(from > 0 && to > from && marks.has('nx-point'));
  for (const name of marks) assert.doesNotMatch(elsewhere, new RegExp(`\\.${name}(?![\\w-])`), name);
  h.close();
});
test('7: the export is one Python file that runs anywhere and one report, without private data', async () => {
  const h = harness(),
    p = projects[0];
  await h.start(p.id);
  // Trial lines leave the file: what was printed, and the inputs that were copied and pasted for it.
  // Comments, helpers and the values that a function uses stay in it.
  h.click('[data-project-copy="0"]');
  await tick();
  const own = `FACTOR = 1\n${p.solution
    .replace('sum(samples) / len(samples)', 'FACTOR * sum(samples) / len(samples)')
    .replace(/return (dict\([\s\S]*\))\n$/, 'result = $1\n    return result\n')}
# my first try
print(analyze_signal([1, 2], 1, 10))
print(
    "a longer line",
)
${h.copied.at(-1)}
result = analyze_signal(samples, threshold, sample_rate_hz)
for index in result["above_indices"]:
    print("one of them", index)
`;
  assert.ok(own.includes('FACTOR * sum') && own.includes('return result') && own.includes('\nsamples = [-72'));
  await checked(h, own);
  assert.equal(h.text('#project-result h2'), 'All 7 cases passed');
  h.memo();
  h.click('#project-finish');
  const work = h.work(p.id),
    file = h.download('#project-python'),
    report = h.download('#project-report');
  assert.equal(file.name, 'neural_signal_viewer.py');
  assert.equal(report.name, 'neural_signal_viewer_report.md');
  assert.ok(file.text.startsWith('"""Neural Signal Viewer\n'));
  assert.ok(file.text.includes('def _values(samples, allow_empty=False):'));
  assert.ok(file.text.includes('\nFACTOR = 1\n'));
  for (const trial of ['a longer line', 'my first try', 'one of them', '\nsamples = ', '\nthreshold = ', '\nresult = '])
    assert.ok(!file.text.includes(trial), trial);
  assert.ok(file.text.trimEnd().endsWith('if __name__ == "__main__":\n    raise SystemExit(0 if check_all() else 1)'));
  assert.ok(file.text.split('\n').every(line => line.length <= 120));
  const good = python(file.text);
  assert.equal(good.ok, true, good.stderr);
  assert.match(good.stdout, /^Neural Signal Viewer\n\n {2}PASS 1\. The 24-sample recording\n/);
  assert.match(
    good.stdout,
    /7 of 7 cases passed\.\n\nResult of case 1, The 24-sample recording:\n {2}mean: -60\.208\n/
  );
  // The runner is honest: with a mistake it says so and ends with an error code.
  const bad = python(file.text.replace('x >= threshold', 'x > threshold'));
  assert.equal(bad.ok, false);
  assert.match(
    bad.stdout,
    / {2}FAIL 2\. A sample exactly at the threshold counts\n {7}returned \{.*\}\n {7}expected \{.*\}\n/
  );
  assert.doesNotMatch(bad.stdout, /7 of 7/);
  for (const heading of [
    '# Neural Signal Viewer',
    '## Question',
    '## Method',
    '## Results',
    '## What I make of it',
    '## What this does not show',
  ])
    assert.ok(report.text.includes(heading + '\n'), heading);
  assert.ok(report.text.includes('| Duration | 0.024 s |'));
  assert.ok(report.text.includes('expected result in 7 of 7 listed cases'));
  for (const key of Core.MEMO) assert.ok(report.text.includes(MEMO[key]));
  assert.ok(report.text.includes(`**What I found**\n\n${MEMO.result}\n`));
  assert.match(report.text, new RegExp(`\\d{1,2} [A-Z][a-z]+ ${new Date().getFullYear()}`));
  for (const text of [file.text, report.text]) {
    assert.doesNotMatch(text, /test-owner|localhost|@|undefined|\[object/);
    assert.ok(!text.includes(work.runId) && !text.includes(work.attempts[0].id));
    assert.doesNotMatch(text, /—| – /);
  }
  for (const project of projects)
    assert.doesNotMatch(project.provenance, /\.json|\.py\b|\//, 'No file names of the site in a text for others');
  h.close();
});
test('7: code that was changed after the last check is exported as not checked', async () => {
  const h = harness();
  await h.start(projects[0].id);
  await h.check(projects[0]);
  h.input('#project-code', projects[0].starter);
  const report = h.download('#project-report').text;
  assert.match(report, /The current code has not been checked yet/);
  assert.match(report, /\(not written yet\)/);
  assert.equal(python(h.download('#project-python').text).ok, false);
  h.close();
});
test('8: three times "ok" does not finish a project, and nobody grades the text', async () => {
  const h = harness(),
    finish = () => h.find('#project-finish').disabled;
  await h.start(projects[0].id);
  await h.check(projects[0]);
  assert.match(h.text('#project-memo'), /Nobody grades them/);
  for (const key of Core.MEMO) h.input(`[data-project-memo="${key}"]`, 'ok');
  assert.equal(finish(), true);
  assert.equal(h.text('#project-count-result'), '1 of 12 words, and a number from your result is missing');
  h.memo();
  assert.equal(finish(), false);
  assert.equal(h.text('#project-gate'), 'Everything is there.');
  h.input('[data-project-memo="result"]', MEMO.result.replace('6', 'six'));
  assert.equal(finish(), true);
  assert.equal(h.text('#project-count-result'), '18 words, and a number from your result is missing');
  assert.equal(h.text('#project-gate'), 'Still missing: your answer to “What did you find?”.');
  h.close();
});
test('9: the solution opens after a question, and every project has hints', async () => {
  const h = harness(),
    id = projects[0].id;
  await h.start(id);
  h.click('#project-reference');
  await tick();
  assert.match(h.text('.nx-ask'), /Open the solution\? This marks the run as assisted\. Try the hint first\?/);
  assert.equal(h.work(id).modelViewedAt, null);
  assert.ok(!h.find('main').textContent.includes('def _number'), 'The question does not show the code');
  h.click('#project-reference-close');
  assert.equal(h.find('.nx-ask'), null);
  h.click('#project-reference');
  await tick();
  h.click('.nx-ask [data-project-hint]');
  await tick();
  assert.equal(h.find('.nx-ask'), null);
  assert.ok(h.text('#project-help').includes(projects[0].hints[0].replace(/\s+/g, ' ')));
  assert.equal(h.work(id).modelViewedAt, null, 'A hint is not the solution');
  h.click('#project-help [data-project-hint]');
  await tick();
  h.click('#project-hint');
  await tick();
  assert.equal(h.w.document.querySelectorAll('#project-help .sochint').length, 3);
  assert.equal(h.find('#project-help [data-project-hint]'), null, 'There is no fourth hint');
  await h.open(id);
  assert.equal(h.w.document.querySelectorAll('#project-help .sochint').length, 3, 'Opened hints stay open');
  await h.solution();
  assert.ok(h.work(id).modelViewedAt);
  assert.ok(h.find('.nx-solution').textContent.includes('def _number'));
  // It folds when Python runs, so the result stands close to the button again.
  assert.equal(h.find('.nx-solution').open, true);
  h.click('#project-run');
  await tick();
  assert.equal(h.find('.nx-solution').open, false);
  for (const p of projects) assert.ok(p.hints.length, p.id);
  h.close();
});
test('10: inputs are short to read and complete to copy', async () => {
  const everything = Object.fromEntries(projects.map(p => [p.id, { passed: true }]));
  const h = harness(new Map([[KEY, JSON.stringify({ pathDone: units, milestones: everything })]]));
  for (const p of projects) {
    await h.start(p.id);
    const items = [...h.w.document.querySelectorAll('.nx-inputs li')];
    assert.equal(items.length, p.checks.cases.length);
    for (const line of items.flatMap(item => item.querySelector('pre').textContent.split('\n')))
      assert.ok(line.length <= 110, line);
    h.click('[data-project-copy="0"]');
    await tick();
    const pasted = python(`${p.solution}\n${h.copied.at(-1)}`);
    assert.equal(pasted.ok, true, pasted.stderr);
    assert.ok(pasted.stdout.length > 20, 'The pasted lines call the function and print its result');
    assert.equal(h.find('[data-project-copy="0"]').textContent, 'Copied');
  }
  await h.open(projects[0].id);
  assert.match(
    h.find('.nx-inputs li pre').textContent,
    /^samples = \[-72, -70, -68, -42, -65, …\] \(24 values\)\nthreshold = -50\nsample_rate_hz = 1000$/
  );
  h.close();
});
/* A run as the first edition of the projects really saved it, finished with "ok" three times. Its code was
   the reference solution, so the two copies of it are filled in from there. */
const OLD_RUN = String.raw`{"version":1,"runId":"project-1750000000000-old001","startedAt":1750000000000,"content":{"id":"leftright-decoder","revision":1,"title":"Weighted Linear Decoder","prerequisites":["bci-path-01-time-series","bci-path-02-spike-detection","bci-path-03-firing-rate","bci-path-04-signal-noise","bci-path-05-filtering-smoothing","bci-path-06-feature-extraction","bci-path-13-population-vectors","bci-path-07-simple-decoder","bci-path-09-decoder-drift","bci-path-14-weighted-decoder"],"previousProject":"noise-smoother","objective":"Fit an inspectable two-class linear rule using training data only and keep the held-out result separate.","prompt":"Implement fit_decoder(train_x, train_y, test_x). Compute each class centroid from its training rows. Set weights = centroid(+1) - centroid(-1) and bias = -0.5*(sum(centroid(+1)^2)-sum(centroid(-1)^2)). Predict +1 when dot(weights,x)+bias >= 0, else -1. Return weights, bias, train_predictions and test_predictions. This is the equal-prior Euclidean nearest-centroid boundary with an explicit +1 tie rule.","method":["Rows must have equal nonzero dimensions and finite values. Both integer labels -1 and +1 must occur in training; their count must match train_x.","test_x may be empty. Test labels are never an input to this function.","Report small synthetic train and held-out proportions separately. The exercise does not demonstrate generalization to biological recordings, calibrate confidence, or estimate a deployed BCI accuracy."],"inputContract":"Use plain Python lists and dictionaries. Finite numeric values only; booleans are not numbers. Do not modify input arguments. Invalid cases listed below must raise ValueError. Floating results are compared with relative tolerance 1e-7 and absolute tolerance 1e-9.","rubric":["The function returns the documented structure and passes every listed input case.","The recorded prediction precedes the first check; the saved run identifies its exact code and input revision.","The memo describes the observed result, one limitation and a specific next test. Written quality requires human review."],"starter":"def fit_decoder(train_x, train_y, test_x):\n    # Implement the documented method. Do not modify the inputs.\n    raise NotImplementedError(\"Build your analysis here\")\n","solution":"import math\n\ndef _number(value):\n    return type(value) in (int, float) and math.isfinite(value)\n\ndef _values(samples, allow_empty=False):\n    if not isinstance(samples, list) or (not allow_empty and not samples) or not all(_number(x) for x in samples):\n        raise ValueError('Expected a list of finite numbers')\n\ndef fit_decoder(train_x, train_y, test_x):\n    if not isinstance(train_x, list) or not train_x or not isinstance(test_x, list):\n        raise ValueError('Training and test inputs must be lists')\n    _values(train_x[0])\n    dimensions = len(train_x[0])\n    for row in train_x + test_x:\n        _values(row)\n        if len(row) != dimensions:\n            raise ValueError('Feature dimensions must agree')\n    if not isinstance(train_y, list) or len(train_y) != len(train_x) or any(type(y) is not int or y not in (-1, 1) for y in train_y) or set(train_y) != {-1, 1}:\n        raise ValueError('Training labels must include both -1 and +1')\n    means = {}\n    for label in (-1, 1):\n        rows = [row for row, y in zip(train_x, train_y) if y == label]\n        means[label] = [sum(row[j] for row in rows) / len(rows) for j in range(dimensions)]\n    weights = [p - n for p, n in zip(means[1], means[-1])]\n    bias = -0.5 * (sum(x * x for x in means[1]) - sum(x * x for x in means[-1]))\n    def predict(rows):\n        return [1 if sum(w * x for w, x in zip(weights, row)) + bias >= 0 else -1 for row in rows]\n    return dict(weights=weights, bias=bias, train_predictions=predict(train_x), test_predictions=predict(test_x))\n","checks":{"function":"fit_decoder","preserveArgs":true,"captureExampleResult":true,"captureResultIndices":[0],"cases":[{"label":"Separate synthetic training and held-out rows","args":[[[4,1],[3,1],[5,2],[1,4],[1,3],[2,5]],[-1,-1,-1,1,1,1],[[4,2],[2,4],[3,3],[5,1]]],"expected":{"weights":[-2.666666666666667,2.666666666666667],"bias":0,"train_predictions":[-1,-1,-1,1,1,1],"test_predictions":[-1,1,1,-1]}},{"label":"Translation requires the bias term","args":[[[11],[13]],[-1,1],[[10],[12],[14]]],"expected":{"weights":[2],"bias":-24,"train_predictions":[-1,1],"test_predictions":[-1,1,1]}},{"label":"Unequal class counts use separate centroids","args":[[[0,0],[2,0],[10,0]],[-1,-1,1],[[5,0],[6,0]]],"expected":{"weights":[9,0],"bias":-49.5,"train_predictions":[-1,-1,1],"test_predictions":[-1,1]}},{"label":"Three features and reversed labels","args":[[[0,0,0],[2,2,2]],[1,-1],[[1,1,1],[2,2,2]]],"expected":{"weights":[-2,-2,-2],"bias":6,"train_predictions":[1,-1],"test_predictions":[1,-1]}},{"label":"Empty held-out set is permitted","args":[[[0],[2]],[-1,1],[]],"expected":{"weights":[2],"bias":-2,"train_predictions":[-1,1],"test_predictions":[]}},{"label":"One training class is insufficient","args":[[[0],[2]],[1,1],[[1]]],"raises":"ValueError"},{"label":"Mismatched feature dimensions are invalid","args":[[[0],[2]],[-1,1],[[1,2]]],"raises":"ValueError"}]},"modelMemo":{"result":"The initial split uses six training rows and four held-out rows. The coefficients are inspectable and are derived only from the training centroids.","limitation":"Repeatedly choosing parameters after seeing the four held-out labels would turn them into development data. Their observed proportion is not an unbiased final deployment estimate, and a centroid model can underfit or fail under distribution change.","next":"Write down a new frozen session split and evaluation rule before inspecting its labels. Compare errors and class balance, not only a single accuracy number."},"sources":[{"title":"scikit-learn: nearest-centroid classification","url":"https://scikit-learn.org/stable/modules/generated/sklearn.neighbors.NearestCentroid.html"},{"title":"scikit-learn: keeping training and test information separate","url":"https://scikit-learn.org/stable/common_pitfalls.html#data-leakage"}],"provenance":"Original synthetic feature rows with designated labels; no human or animal data. Training rows are fixed independently of the four displayed evaluation labels.","preview":{"kind":"decoder","train":[[4,1],[3,1],[5,2],[1,4],[1,3],[2,5]],"trainLabels":[-1,-1,-1,1,1,1],"test":[[4,2],[2,4],[3,3],[5,1]],"testLabels":[-1,1,-1,-1],"units":"synthetic feature counts"},"review":{"status":"pending","reviewer":null,"reviewedOn":null,"authorCheckedOn":"2026-09-07"},"inputSha256":"a6ae1ef18cae9808257dc80f52a137699a5e11ff560c6ca6311699740f84ffd2"},"prediction":"ok","firstPrediction":{"text":"ok","recordedAt":1750000000000},"attempts":[{"id":"check-1750000000100-old001","startedAt":1750000000000,"status":"done","result":{"passed":true,"mode":"function","cases":[{"passed":true,"actual":"{'weights': [-2.666666666666667, 2.666666666666667], 'bias': -0.0, 'train_predictions': [-1, -1, -1, 1, 1, 1], 'test_predictions': [-1, 1, 1, -1]}","expected":"{'weights': [-2.666666666666667, 2.666666666666667], 'bias': 0, 'train_predictions': [-1, -1, -1, 1, 1, 1], 'test_predictions': [-1, 1, 1, -1]}","argsPreserved":true,"value":{"weights":[-2.666666666666667,2.666666666666667],"bias":0,"train_predictions":[-1,-1,-1,1,1,1],"test_predictions":[-1,1,1,-1]}},{"passed":true,"actual":"{'weights': [2.0], 'bias': -24.0, 'train_predictions': [-1, 1], 'test_predictions': [-1, 1, 1]}","expected":"{'weights': [2], 'bias': -24, 'train_predictions': [-1, 1], 'test_predictions': [-1, 1, 1]}","argsPreserved":true},{"passed":true,"actual":"{'weights': [9.0, 0.0], 'bias': -49.5, 'train_predictions': [-1, -1, 1], 'test_predictions': [-1, 1]}","expected":"{'weights': [9, 0], 'bias': -49.5, 'train_predictions': [-1, -1, 1], 'test_predictions': [-1, 1]}","argsPreserved":true},{"passed":true,"actual":"{'weights': [-2.0, -2.0, -2.0], 'bias': 6.0, 'train_predictions': [1, -1], 'test_predictions': [1, -1]}","expected":"{'weights': [-2, -2, -2], 'bias': 6, 'train_predictions': [1, -1], 'test_predictions': [1, -1]}","argsPreserved":true},{"passed":true,"actual":"{'weights': [2.0], 'bias': -2.0, 'train_predictions': [-1, 1], 'test_predictions': []}","expected":"{'weights': [2], 'bias': -2, 'train_predictions': [-1, 1], 'test_predictions': []}","argsPreserved":true},{"line":20,"passed":true,"actual":"ValueError: Training labels must include both -1 and +1","expected":"ValueError","argsPreserved":true},{"line":18,"passed":true,"actual":"ValueError: Feature dimensions must agree","expected":"ValueError","argsPreserved":true}],"stdout":"","stderr":"","message":"7/7 input cases passed.","explanation":"The submitted function passed the listed input cases. This is exercise evidence, not a general proficiency score."},"assisted":false,"finishedAt":1750000000001}],"memo":{"result":"ok","limitation":"ok","next":"ok"},"modelViewedAt":null,"completedAt":1750000000002,"completion":{"attemptId":"check-1750000000100-old001","memo":{"result":"ok","limitation":"ok","next":"ok"},"assisted":false}}`;
const oldRun = () => {
  const run = JSON.parse(OLD_RUN);
  run.draft = run.attempts[0].draft = run.content.solution;
  return run;
};
const OLD_ID = oldRun().runId;
const oldRecord = work =>
  new Map([
    [
      KEY,
      JSON.stringify({
        pathDone: units,
        milestones: {},
        projects: { 'leftright-decoder': { current: work, history: [] } },
      }),
    ],
  ]);
test('12: a project finished in the first edition stays finished and opens without the new content', async () => {
  const saved = oldRecord(oldRun()),
    h = harness(saved, '/neuro?project=leftright-decoder');
  h.fetchFail = true;
  await h.entry();
  assert.equal(h.raw(), saved.get(KEY), 'Opening an old record does not rewrite it');
  assert.equal(h.fetched.length, 0);
  assert.equal(h.w.neuroMilestonePassed('leftright-decoder'), true);
  assert.equal(h.find('h1').textContent, 'Weighted Linear Decoder');
  assert.match(h.text('#project-take'), /^Finished\. This is yours to show/);
  assert.equal(h.find('#project-code').readOnly, true);
  assert.equal(h.find('[data-project-memo="result"]').value, 'ok');
  assert.ok(h.find('.nx-finding svg'), 'Its old result is drawn the new way');
  assert.doesNotMatch(h.find('main').innerHTML, /undefined|NaN|\[object/);
  const file = python(h.download('#project-python').text);
  assert.equal(file.ok, true, file.stderr);
  assert.match(h.download('#project-report').text, /## Results/);
  // The rewritten project starts as a new run, and the old one becomes history as it was.
  h.fetchFail = false;
  h.click('#project-renew');
  await h.until(() => h.work('leftright-decoder').runId !== OLD_ID);
  const group = h.state().projects['leftright-decoder'];
  assert.deepEqual(group.history, [oldRun()]);
  assert.equal(group.current.content.revision, byId('leftright-decoder').revision);
  assert.equal(group.current.draft, byId('leftright-decoder').starter);
  assert.equal(h.w.neuroMilestonePassed('leftright-decoder'), true, 'A new run does not take the pass away');
  await h.open('leftright-decoder', OLD_ID);
  assert.match(h.text('main'), /You are looking at a run from 15 June 2025/);
  h.close();
});
test('12: an unfinished run of the first edition can go on as it is or move to the new version', async () => {
  const work = {
      ...oldRun(),
      completedAt: null,
      completion: null,
      draft: 'def fit_decoder(a, b, c):\n    return {}\n',
    },
    saved = oldRecord(work),
    h = harness(saved, '/neuro?project=leftright-decoder');
  await h.entry();
  assert.equal(h.raw(), saved.get(KEY));
  assert.equal(h.find('#project-code').value, work.draft);
  h.click('#project-run');
  await tick();
  assert.match(h.text('.nx-case-help > p'), /has no key/, 'Run takes a short case when no small example was saved');
  h.click('#project-hint');
  await h.until(() => h.find('#project-help .sochint'));
  h.click('#project-renew');
  await h.until(() => h.work('leftright-decoder').runId !== OLD_ID);
  const group = h.state().projects['leftright-decoder'];
  assert.equal(group.current.draft, work.draft, 'The code comes along');
  assert.equal(group.current.prediction, 'ok');
  assert.equal(group.current.memo.result, 'ok');
  assert.equal(group.history.length, 0);
  assert.equal(group.earlier[0].runId, OLD_ID);
  Core.validateRecords(h.state().projects);
  h.click('[data-project-history]');
  await h.until(() => /can no longer be changed/.test(h.find('main').textContent));
  assert.equal(h.find('#project-code').readOnly, true);
  h.close();
});
