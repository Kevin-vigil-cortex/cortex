// Public availability contract: which Academy tracks are open on the live site, and how the
// catalog and the offline download list present closed ones. Guards against a track being closed or
// opened by accident. Edit `available` in academy.js to change it.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { JSDOM } = require('jsdom');
const { CLOSED, closeCourses } = require('./fixtures/close-courses.cjs');

const ALL = ['mcat', 'dat', 'socrates', 'practice', 'anatomy', 'reference', 'neuro', 'lab'];
// What stays open once the closed-course tests below have closed CLOSED. The lab has no offline pack
// (conventions §1 rule 11), so the open packs are these four.
const OPEN = ['mcat', 'dat', 'practice', 'neuro', 'lab'];
const OPEN_PACKS = ['mcat', 'dat', 'practice', 'neuro'];

function harness(local, preview = null, closed = CLOSED) {
  const dom = new JSDOM('<!doctype html><div id="app"></div>', {
    url: 'https://cortex.example/academy',
    runScripts: 'outside-only',
  });
  const w = dom.window,
    context = dom.getInternalVMContext();
  Object.assign(w, {
    IS_LOCAL_PREVIEW: local,
    ...(preview ? { PREVIEW_COURSES: new Set(preview) } : {}),
    sectionUrl: id => '/' + id,
    stopTimer() {},
    el: html => {
      const t = w.document.createElement('template');
      t.innerHTML = html;
      return t.content.firstElementChild;
    },
    esc: value => String(value),
    setView: node => w.document.querySelector('#app').replaceChildren(node),
  });
  w.topbar = () => w.el('<header>Academy</header>');
  vm.runInContext(closeCourses(fs.readFileSync('academy.js', 'utf8'), closed), context);
  return { w, dom };
}

test('every course is open to the public, with no status label', () => {
  const { w, dom } = harness(false, null, []);
  const tracks = Array.from(w.CortexAcademy.tracks);
  assert.deepEqual(
    tracks.filter(t => t.available).map(t => t.id),
    ALL
  );
  w.CortexAcademy.renderCatalog();
  assert.equal(w.document.querySelectorAll('.academy-status, .academy-course--closed').length, 0);
  assert.doesNotMatch(w.document.body.textContent, /View course status|In review/);
  dom.window.close();
});

test('closing a course in the catalog closes that course only', () => {
  const { w, dom } = harness(false);
  // Array.from re-creates the list in this realm; jsdom's arrays fail deepEqual on prototype.
  const tracks = Array.from(w.CortexAcademy.tracks);
  assert.equal(tracks.length, 8);
  assert.deepEqual(
    tracks.filter(t => t.available).map(t => t.id),
    OPEN
  );
  assert.deepEqual(
    tracks.filter(t => !t.available).map(t => t.id),
    CLOSED
  );
  for (const id of OPEN) assert.equal(w.CortexAcademy.status(tracks.find(t => t.id === id)), '');
  for (const id of CLOSED) assert.equal(w.CortexAcademy.status(tracks.find(t => t.id === id)), 'Under construction');
  dom.window.close();
});

test('the public catalog labels closed courses and points them at the course status page', () => {
  const { w, dom } = harness(false);
  w.CortexAcademy.renderCatalog();
  const statuses = [...w.document.querySelectorAll('.academy-status')].map(node => node.textContent);
  // Open courses come first and carry no label; only the ones in review do.
  assert.deepEqual(statuses, ['Under construction', 'Under construction', 'Under construction']);
  const actions = [...w.document.querySelectorAll('.academy-course-bottom a')].map(a =>
    a.textContent.replace(/\s*→\s*$/, '').trim()
  );
  assert.deepEqual(actions, [
    'Open MCAT',
    'Open DAT',
    'Explore clinical cases',
    'Explore neuroengineering',
    'Open the lab',
    'View course status',
    'View course status',
    'View course status',
  ]);
  for (const id of CLOSED)
    assert.equal(w.document.querySelector(`h2 a[data-course="${id}"]`).getAttribute('href'), '/' + id);
  dom.window.close();
});

test('localhost previews still open the closed courses for development', () => {
  const { w, dom } = harness(true);
  for (const id of CLOSED)
    assert.equal(w.CortexAcademy.status(w.CortexAcademy.tracks.find(t => t.id === id)), 'Local preview');
  w.CortexAcademy.renderCatalog();
  assert.equal(w.document.body.textContent.includes('View course status'), false);
  dom.window.close();
});

test('a reviewer grant opens only its course in the catalog, labelled Preview', () => {
  const { w, dom } = harness(false, ['socrates']);
  w.CortexAcademy.renderCatalog();
  const statuses = [...w.document.querySelectorAll('.academy-status')].map(node => node.textContent);
  assert.deepEqual(statuses, ['Preview', 'Under construction', 'Under construction']);
  const learn = w.document.querySelector('.academy-course-bottom a[data-course="socrates"]').textContent;
  assert.doesNotMatch(learn, /View course status/);
  assert.equal(
    w.document
      .querySelector('.academy-course-bottom a[data-course="anatomy"]')
      .textContent.includes('View course status'),
    true
  );
  dom.window.close();
});

test('the public offline download list skips closed courses but keeps open ones', () => {
  const source = fs.readFileSync('offline.js', 'utf8');
  const manifest = JSON.parse(fs.readFileSync('offline-manifest.json'));
  const closedCourse = source.match(/const closedCourse = [^;]+;/)?.[0];
  assert.ok(closedCourse, 'offline.js defines closedCourse');
  const evaluate = (local, tracks) => {
    const context = vm.createContext({ IS_LOCAL_PREVIEW: local, window: { CortexAcademy: { tracks } } });
    vm.runInContext(closedCourse + ' closedCourse;', context);
    return id => vm.runInContext(`closedCourse(${JSON.stringify(id)})`, context);
  };
  const catalog = harness(false).w.CortexAcademy.tracks;
  const publicCheck = evaluate(false, catalog);
  assert.deepEqual(
    manifest.packs.filter(pack => !publicCheck(pack.id)).map(pack => pack.id),
    OPEN_PACKS
  );
  const localCheck = evaluate(true, catalog);
  assert.deepEqual(
    manifest.packs.filter(pack => !localCheck(pack.id)).map(pack => pack.id),
    manifest.packs.map(pack => pack.id)
  );
  const live = evaluate(false, harness(false, null, []).w.CortexAcademy.tracks);
  assert.equal(
    manifest.packs.some(pack => live(pack.id)),
    false,
    'every pack is offered while every course is open'
  );
  const granted = vm.createContext({
    IS_LOCAL_PREVIEW: false,
    PREVIEW_COURSES: new Set(['socrates']),
    window: { CortexAcademy: { tracks: catalog } },
  });
  vm.runInContext(closedCourse + ' closedCourse;', granted);
  const grantedCheck = id => vm.runInContext(`closedCourse(${JSON.stringify(id)})`, granted);
  assert.deepEqual(
    manifest.packs.filter(pack => !grantedCheck(pack.id)).map(pack => pack.id),
    manifest.packs.map(pack => pack.id).filter(id => [...OPEN, 'socrates'].includes(id)),
    'a reviewer can download the granted course and no other closed one'
  );
  const noCatalog = vm.createContext({ IS_LOCAL_PREVIEW: false, window: {} });
  vm.runInContext(closedCourse + ' closedCourse;', noCatalog);
  assert.equal(vm.runInContext('closedCourse("neuro")', noCatalog), false);
});
