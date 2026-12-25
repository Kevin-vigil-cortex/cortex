/* Cross-tab conflict detection for the shared clinical records app.js loads before study-storage.js. */
const { test } = require('node:test'),
  assert = require('node:assert/strict'),
  fs = require('node:fs'),
  vm = require('node:vm'),
  { JSDOM } = require('jsdom');
const app = fs.readFileSync('app.js', 'utf8'),
  storageSource = fs.readFileSync('study-storage.js', 'utf8');
// The boot slice: STUDY_CORE_KEYS, studyBootCopies, store, loadJSON, safeSet and the save helpers.
const boot = app.slice(
  app.indexOf('// Raw copies of the shared clinical records'),
  app.indexOf('const SECTION_SCRIPTS')
);
const A = '{"cardiology":{"seen":[],"answered":1,"correct":1,"xp":10}}';
const B =
  '{"cardiology":{"seen":[],"answered":1,"correct":1,"xp":10},"neurology":{"seen":["nr-101"],"answered":1,"correct":1,"xp":10}}';
function harness() {
  const dom = new JSDOM('<!doctype html><body></body>', {
      url: 'http://localhost/reference',
      runScripts: 'outside-only',
    }),
    w = dom.window,
    ctx = dom.getInternalVMContext();
  w.HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  w.HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
  w.localStorage.setItem('cs-progress', A);
  w.localStorage.setItem('cs-history', '[]');
  vm.runInContext(boot, ctx);
  const S = () => vm.runInContext('StudyStorage', ctx);
  return {
    w,
    ctx,
    S,
    loadStorage: () => vm.runInContext(storageSource, ctx),
    otherTab: (key, value) => {
      w.localStorage.setItem(key, value);
      w.dispatchEvent(new w.StorageEvent('storage', { key, newValue: value, storageArea: w.localStorage }));
    },
    // medAwardXP (reference.js) mutates store.progress then calls saveProgress -> safeSet.
    awardMedicine() {
      const p = vm.runInContext('store.progress', ctx);
      p.medicine = { seen: [], answered: 1, correct: 1, xp: 10 };
      return vm.runInContext('saveProgress(),safeSet("cs-progress",JSON.stringify(store.progress))', ctx);
    },
    close: () => dom.window.close(),
  };
}
test('app.js records the raw copy it loaded for every shared clinical key', () => {
  const h = harness(),
    copies = JSON.parse(JSON.stringify(vm.runInContext('studyBootCopies', h.ctx)));
  assert.deepEqual(copies, { 'cs-progress': A, 'cs-cases': null, 'cs-history': '[]', 'cs-streak': null });
  assert.equal(JSON.stringify(vm.runInContext('store.progress', h.ctx)), A);
  h.close();
});
test('with no cross-tab change the first Medicine award saves normally', () => {
  const h = harness();
  h.loadStorage();
  assert.equal(h.S().paused, false);
  assert.equal(h.awardMedicine(), true);
  assert.deepEqual(Object.keys(JSON.parse(h.w.localStorage.getItem('cs-progress'))), ['cardiology', 'medicine']);
  h.close();
});
test('a change made by another tab before study-storage.js loaded pauses saving instead of overwriting it', () => {
  const h = harness();
  h.w.localStorage.setItem('cs-progress', B);
  h.loadStorage();
  assert.equal(h.S().conflicted, true);
  assert.equal(h.w.document.querySelector('#study-conflict-title').textContent, 'Newer study work was saved.');
  assert.equal(h.awardMedicine(), false);
  assert.equal(h.w.localStorage.getItem('cs-progress'), B);
  const records = h.S().recovery().records;
  assert.equal(JSON.stringify(records['cs-progress'].saved), B);
  assert.deepEqual(Object.keys(records['cs-progress'].thisTab), ['cardiology', 'medicine']);
  assert.ok('cs-cases' in records && 'cs-history' in records && 'cs-streak' in records);
  h.close();
});
test('a storage event for a shared key this tab has not written yet is treated as a conflict', () => {
  const h = harness();
  h.loadStorage();
  assert.equal(h.S().paused, false);
  h.otherTab('cs-progress', B);
  assert.equal(h.S().conflicted, true);
  assert.equal(h.awardMedicine(), false);
  assert.equal(h.w.localStorage.getItem('cs-progress'), B);
  h.close();
});
test('a shared key that was absent at boot and appears later is also a conflict', () => {
  const h = harness();
  h.loadStorage();
  h.otherTab('cs-streak', '{"current":3,"longest":3,"lastDate":"2026-09-07"}');
  assert.equal(h.S().conflicted, true);
  assert.equal(vm.runInContext('saveStreak(),safeSet("cs-streak",JSON.stringify(store.streak))', h.ctx), false);
  assert.equal(JSON.parse(h.w.localStorage.getItem('cs-streak')).current, 3);
  h.close();
});
test('study-storage.js still loads and saves when no boot copies exist', () => {
  const dom = new JSDOM('<!doctype html><body></body>', {
      url: 'http://localhost/practice',
      runScripts: 'outside-only',
    }),
    w = dom.window;
  const ctx = dom.getInternalVMContext();
  vm.runInContext(storageSource, ctx);
  const S = vm.runInContext('StudyStorage', ctx);
  assert.equal(S.paused, false);
  assert.equal(S.write('cs-pharm', { a: 1 }), true);
  assert.equal(w.localStorage.getItem('cs-pharm'), '{"a":1}');
  dom.window.close();
});
test('a confirmed workspace replacement opens one recovery dialog and excludes the new workspace from old-tab copies', () => {
  const dom = new JSDOM('<!doctype html><body></body>', {
      url: 'http://localhost/academy',
      runScripts: 'outside-only',
    }),
    w = dom.window,
    ctx = dom.getInternalVMContext();
  w.HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  w.HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
  const rawSet = w.Storage.prototype.setItem.bind(w.localStorage);
  rawSet('cs-note', '{"text":"original saved note"}');
  w.CortexProgress = require('../auth-progress.js');
  vm.runInContext(fs.readFileSync('auth.js', 'utf8'), ctx);
  vm.runInContext(storageSource, ctx);
  const S = vm.runInContext('StudyStorage', ctx);
  S.watch('cs-note', () => ({ text: 'draft held by old tab' }));
  rawSet(w.CortexProgress.OWNER, JSON.stringify({ id: 'guest', token: 'restored-workspace' }));
  rawSet('cs-note', '{"text":"new workspace note"}');
  w.dispatchEvent(new w.StorageEvent('storage', { key: w.CortexProgress.OWNER, storageArea: w.localStorage }));
  assert.equal(w.document.querySelectorAll('dialog[open]').length, 1);
  assert.equal(w.document.querySelector('#account-work-paused'), null);
  assert.equal(w.document.querySelector('#study-conflict-title').textContent, 'Your active workspace changed.');
  assert.equal(S.conflicted, true);
  assert.equal(S.write('cs-note', { text: 'stale write' }), false);
  assert.equal(w.localStorage.getItem('cs-note'), '{"text":"new workspace note"}');
  const copy = S.recovery().records['cs-note'];
  assert.equal(copy.saved.text, 'original saved note');
  assert.equal(copy.thisTab.text, 'draft held by old tab');
  assert.throws(() => w.CortexAccount.snapshot());
  dom.window.close();
});
test('Escape keeps the recovery notice open and Enter cannot activate the lesson behind a native dialog', () => {
  const h = harness();
  h.loadStorage();
  h.S().workspaceChanged();
  const dialog = h.w.document.querySelector('#study-save-conflict'),
    button = dialog.querySelector('button');
  const escape = new h.w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
  button.dispatchEvent(escape);
  assert.equal(escape.defaultPrevented, true);
  assert.equal(dialog.open, true);
  const next = h.w.document.createElement('button');
  next.setAttribute('data-next', '');
  let advances = 0;
  next.onclick = () => advances++;
  h.w.document.body.appendChild(next);
  const keyboard = app.split('/* ---------- keyboard ---------- */')[1].split('\nboot();')[0];
  vm.runInContext(keyboard, h.ctx);
  button.dispatchEvent(new h.w.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
  assert.equal(advances, 0);
  dialog.close();
  next.dispatchEvent(new h.w.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
  assert.equal(advances, 1);
  h.close();
});
/* Back and Forward can bring a page back from the browser's memory exactly as it was left. */
const homePage = app.slice(
  app.indexOf('// Back can also bring back a page that never loaded study-storage.js'),
  app.indexOf('let _routerReady = false;')
);
function kept({ section = true } = {}) {
  const h = harness();
  let hidden = false,
    handled = 0;
  h.reloads = 0;
  h.w.reloadPage = () => h.reloads++;
  h.w.CortexProgress = { OWNER: 'cortex-progress-owner-v1' };
  Object.defineProperty(h.w.document, 'hidden', { get: () => hidden });
  const source = section ? storageSource : homePage;
  vm.runInContext(source.replaceAll('location.reload()', 'reloadPage()'), h.ctx);
  // Stands for the handlers that save or sync as soon as a page is visible again.
  h.w.document.addEventListener('visibilitychange', () => hidden || handled++);
  const show = (type, persisted) => {
    const target = type === 'visibilitychange' ? h.w.document : h.w;
    target.dispatchEvent(Object.assign(new h.w.Event(type, { bubbles: true }), { persisted }));
  };
  return Object.assign(h, {
    leave(persisted = true) {
      show('pagehide', persisted);
      hidden = true;
      show('visibilitychange');
    },
    back(persisted = true) {
      hidden = false;
      show('visibilitychange');
      show('pageshow', persisted);
    },
    backInBackground: () => show('pageshow', true),
    handled: () => handled,
    warning: () => h.w.document.querySelector('#study-conflict-title')?.textContent ?? null,
  });
}
test('Back opens newer work instead of calling it a conflict, before any other handler can save', () => {
  const h = kept();
  h.leave();
  h.otherTab('cs-progress', B);
  assert.equal(h.warning(), null, 'nothing is shown while the page is out of sight');
  h.back();
  assert.equal(h.reloads, 1);
  assert.equal(h.handled(), 0);
  // Chromium delivers the changes that happened in the meantime after the page is back.
  h.otherTab('cs-progress', B);
  assert.equal(h.warning(), null);
  assert.equal(h.w.localStorage.getItem('cs-progress'), B);
  h.close();
});
test('a page that comes back to unchanged records stays as it was and still notices another tab', () => {
  const h = kept();
  h.leave();
  h.back();
  assert.equal(h.reloads, 0);
  assert.equal(h.handled(), 1);
  assert.equal(h.awardMedicine(), true);
  h.otherTab('cs-progress', B);
  assert.equal(h.warning(), 'Newer study work was saved.');
  assert.equal(h.reloads, 0);
  h.close();
});
test('Back after signing in or out opens the page of the current account', () => {
  const h = kept();
  h.leave();
  h.otherTab('cortex-progress-owner-v1', '{"id":"someone","token":"new"}');
  assert.equal(h.warning(), null);
  h.back();
  assert.equal(h.reloads, 1);
  assert.equal(h.warning(), null);
  h.close();
});
test('unsaved work keeps its warning and its page when Back returns to it', () => {
  const h = kept();
  h.otherTab('cs-progress', B);
  assert.equal(h.awardMedicine(), false);
  h.leave();
  h.back();
  assert.equal(h.reloads, 0);
  assert.equal(h.S().conflicted, true);
  assert.equal(h.warning(), 'Newer study work was saved.');
  assert.deepEqual(Object.keys(h.S().recovery().records['cs-progress'].thisTab), ['cardiology', 'medicine']);
  h.close();
});
test('the old page stands still while the newer copy opens, and warns if that never opens', () => {
  const h = kept();
  let giveUp,
    clocksStopped = 0;
  h.w.setTimeout = run => {
    giveUp = run;
    return 1;
  };
  h.w.addEventListener('study-storage-paused', () => clocksStopped++);
  h.leave();
  h.otherTab('cs-progress', B);
  h.back();
  assert.equal(h.w.document.body.inert, true);
  assert.equal(clocksStopped, 1);
  assert.equal(h.S().writeRaw('cs-history', '[1]'), false, 'not even a record that nobody else changed');
  assert.equal(h.w.localStorage.getItem('cs-history'), '[]');
  assert.equal(h.warning(), null);
  giveUp();
  assert.equal(h.warning(), 'Newer study work was saved.');
  assert.equal(h.awardMedicine(), false);
  assert.equal(h.w.localStorage.getItem('cs-progress'), B);
  h.close();
});
test('leaving again before the newer copy is there does not end in the old page', () => {
  const h = kept();
  h.leave();
  h.otherTab('cs-progress', B);
  h.back();
  h.leave();
  h.back();
  assert.equal(h.reloads, 2);
  assert.equal(h.warning(), null);
  h.close();
});
test('a page that comes back in a background tab opens newer work too', () => {
  const h = kept();
  h.leave();
  h.otherTab('cs-progress', B);
  h.backInBackground();
  assert.equal(h.reloads, 1);
  h.close();
});
test('an unfinished case and a page without a connection stay, and still warn before saving', () => {
  for (const keep of [
    h => vm.runInContext('session = { finished: false }', h.ctx),
    h => Object.defineProperty(h.w.navigator, 'onLine', { get: () => false }),
  ]) {
    const h = kept();
    keep(h);
    h.leave();
    h.otherTab('cs-progress', B);
    h.back();
    assert.equal(h.reloads, 0);
    assert.equal(h.awardMedicine(), false);
    assert.equal(h.warning(), 'Newer study work was saved.');
    assert.equal(h.w.localStorage.getItem('cs-progress'), B);
    h.close();
  }
  const done = kept();
  vm.runInContext('session = { finished: true }', done.ctx);
  done.leave();
  done.otherTab('cs-progress', B);
  done.back();
  assert.equal(done.reloads, 1);
  done.close();
  const downloaded = kept();
  Object.defineProperty(downloaded.w.navigator, 'onLine', { get: () => false });
  downloaded.w.CortexOffline = { selected: () => 'a downloaded course' };
  downloaded.leave();
  downloaded.otherTab('cs-progress', B);
  downloaded.back();
  assert.equal(downloaded.reloads, 1);
  downloaded.close();
});
test('a page in memory still reports storage that fails', () => {
  const h = kept();
  h.leave();
  h.w.Storage.prototype.setItem = () => {
    throw new Error('full');
  };
  assert.equal(h.S().writeRaw('cs-history', '[1]'), false);
  h.back();
  assert.equal(h.warning(), 'Your latest work could not be saved.');
  assert.equal(h.reloads, 0);
  h.close();
});
test('only a page kept in memory opens again: any other one warns as soon as a record changes', () => {
  const h = kept();
  h.leave(false);
  h.otherTab('cs-progress', B);
  h.back(false);
  assert.equal(h.reloads, 0);
  assert.equal(h.warning(), 'Newer study work was saved.');
  h.close();
});
test('the home page also loads again when Back finds newer records or another account', () => {
  const returns = (change, persisted = true) => {
    const h = kept({ section: false });
    h.leave(persisted);
    change?.(h);
    h.back(persisted);
    h.close();
    return h.reloads;
  };
  assert.equal(returns(), 0);
  assert.equal(
    returns(h => h.otherTab('cs-progress', B)),
    1
  );
  assert.equal(
    returns(h => h.otherTab('cortex-progress-owner-v1', '{"id":"someone","token":"new"}')),
    1
  );
  assert.equal(
    returns(h => h.otherTab('cs-progress', B), false),
    0
  );
  // Without a connection the page would be lost.
  assert.equal(
    returns(h => {
      Object.defineProperty(h.w.navigator, 'onLine', { get: () => false });
      h.otherTab('cs-progress', B);
    }),
    0
  );
  const slow = kept({ section: false });
  let giveUp;
  slow.w.setTimeout = run => (giveUp = run);
  slow.leave();
  slow.otherTab('cs-progress', B);
  slow.back();
  assert.equal(slow.w.document.body.inert, true, 'no input is lost on the old copy');
  giveUp();
  assert.equal(slow.w.document.body.inert, false);
  slow.close();
  // Once a section is open, study-storage.js decides, because it knows about unsaved work.
  assert.equal(
    returns(h => {
      h.loadStorage();
      h.otherTab('cs-progress', B);
    }),
    0
  );
});
