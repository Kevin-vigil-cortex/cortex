// The atlas pictures: every listed structure can be tapped, outlines fit the picture, and every picture is credited.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function load(saved = {}) {
  const store = new Map(Object.entries(saved).map(([key, value]) => [key, JSON.stringify(value)]));
  const state = { invalid: 0 };
  const context = vm.createContext({
    console,
    URL,
    URLSearchParams,
    location: { origin: 'http://localhost', pathname: '/anatomy', search: '' },
    history: { pushState() {} },
    sectionUrl: () => '/anatomy',
    esc: value => String(value).replaceAll('&', '&amp;').replaceAll('"', '&quot;'),
    window: { addEventListener() {} },
    StudyStorage: {
      paused: false,
      read: (key, fallback) => (store.has(key) ? JSON.parse(store.get(key)) : fallback),
      watch() {},
      sessionFailed: () => state.invalid++,
      write(key, value) {
        store.set(key, JSON.stringify(value));
        return true;
      },
    },
  });
  vm.runInContext(fs.readFileSync('anatomy.js', 'utf8') + '\nrenderAnatView = () => {};', context);
  const run = code => vm.runInContext(code, context);
  return { run, json: code => JSON.parse(run(`JSON.stringify(${code})`)), state };
}

function pictureSize(file) {
  const data = fs.readFileSync(file);
  if (file.endsWith('.png')) return [data.readUInt32BE(16), data.readUInt32BE(20)];
  const tag = data.toString('utf8').match(/<svg\b[^>]*>/)[0];
  return tag
    .match(/viewBox="([^"]+)"/)[1]
    .trim()
    .split(/[\s,]+/)
    .slice(2)
    .map(Number);
}

const page = load();
const views = page.json('VIEWS');
const targets = page.json('VIEW_BONES');
const described = new Set([
  ...page.json('Object.keys(BONE_META)'),
  ...['bones', 'muscles', 'organs'].flatMap(name =>
    JSON.parse(fs.readFileSync(`data/${name}.json`, 'utf8')).map(row => row.id)
  ),
]);

test('every listed structure has one outline, and every outline is a listed structure', () => {
  for (const [view, { hotspots }] of Object.entries(views)) {
    const outlined = hotspots.filter(shape => shape.id).map(shape => shape.id);
    assert.deepEqual([...new Set(outlined)].sort(), [...targets[view]].sort(), view);
    for (const id of targets[view]) assert.ok(described.has(id), `${view}: ${id} has no description`);
  }
  assert.deepEqual(
    page.json('Object.values(SYSTEMS).flatMap(system => system.regions)').sort(),
    Object.keys(views).sort()
  );
});

test('outlines stay on a picture that is shown at its own proportions', () => {
  for (const [view, { hotspots, img, ratio }] of Object.entries(views)) {
    const [width, height] = pictureSize(img);
    assert.ok(Math.abs(width / height / ratio - 1) < 0.01, `${view}: ratio ${ratio}, picture ${width / height}`);
    for (const { id, d, points } of hotspots) {
      const numbers = points ? points.flat() : d.match(/-?\d+(\.\d+)?/g).map(Number);
      assert.ok(numbers.length >= 6, `${view}: ${id} is not an area`);
      assert.ok(
        numbers.every(n => n >= 0 && n <= 100),
        `${view}: ${id} leaves the picture`
      );
    }
  }
});

test('a tap on a part is also right for the larger structure it belongs to', () => {
  const quiz = load();
  quiz.run(
    'let judged; boneEls = () => []; lockAndAdvance = (hit, id, keep, selected) => (judged = { hit, id, selected })'
  );
  const judge = (view, target, { id, also }) => {
    quiz.run(`anat = { view: ${JSON.stringify(view)}, mode: 'find', queue: [${JSON.stringify(target)}], idx: 0, answers: [] };
      onBoneClick({ dataset: ${JSON.stringify({ bone: id, also })} })`);
    return quiz.json('judged');
  };
  let parts = 0;
  for (const [view, { hotspots }] of Object.entries(views)) {
    hotspots.forEach((shape, index) => {
      const wholes = shape.also?.split(' ') ?? [];
      parts += wholes.length;
      for (const whole of wholes) {
        const below = hotspots.findIndex(other => other.id === whole);
        assert.ok(below >= 0 && below < index, `${view}: ${shape.id} must be drawn on top of ${whole}`);
        // The saved answer names the structure that was asked for, so a saved run stays valid.
        assert.deepEqual(judge(view, whole, shape), { hit: true, id: whole, selected: whole });
      }
      assert.deepEqual(judge(view, shape.id, shape), { hit: true, id: shape.id, selected: shape.id });
      const other = targets[view].find(id => id !== shape.id && !wholes.includes(id));
      assert.deepEqual(judge(view, other, shape), { hit: false, id: other, selected: shape.id });
    });
  }
  assert.ok(parts >= 12, `only ${parts} parts belong to a larger structure`);
  page.run("anat = { mode: 'find' }");
  assert.match(page.run('figEl(VIEWS.heart, true)'), /data-bone="apex" data-also="left-ventricle"/);
});

test('the Name quiz never offers a second true name as a wrong answer', () => {
  for (const [view, { hotspots }] of Object.entries(views)) {
    page.run(`anat = { view: ${JSON.stringify(view)}, queue: VIEW_BONES[${JSON.stringify(view)}] }`);
    for (const id of targets[view]) {
      const alsoRight = hotspots.filter(shape => shape.id === id).flatMap(shape => shape.also?.split(' ') ?? []);
      for (let round = 0; round < 25; round++) {
        const choices = page.json(`nameChoices(${JSON.stringify(id)})`);
        assert.equal(new Set(choices).size, 4, `${view}: ${id}`);
        assert.ok(choices.includes(id), `${view}: ${id} is missing from its own choices`);
        for (const name of alsoRight) assert.ok(!choices.includes(name), `${view}: ${name} is also right for ${id}`);
      }
    }
  }
});

test('every picture says which way it faces and who made it', () => {
  const credits = fs.readFileSync('assets/CREDITS.md', 'utf8');
  for (const [view, { note, credit, img }] of Object.entries(views)) {
    assert.ok(note?.length > 10, `${view} has no orientation note`);
    const row = credits.split('\n').find(line => line.startsWith('|') && line.includes(img.replace('assets/', '')));
    assert.ok(row, `${img} is missing from CREDITS.md`);
    const shown = page.run(`creditEl(VIEWS[${JSON.stringify(view)}])`);
    if (!credit) {
      assert.match(shown, /drawn for Cortex/);
      assert.match(row, /Our own work/);
      continue;
    }
    const [license, url] = page.json(`PICTURE_LICENSES[${JSON.stringify(credit.license)}]`);
    assert.ok(row.includes(license) && shown.includes(license), `${view}: license`);
    if (license !== 'Public domain') assert.ok(shown.includes(`href="${url}"`), `${view}: license link`);
    for (const file of credit.files) {
      const link = `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(file.replaceAll(' ', '_'))}`;
      assert.ok(shown.includes(link), `${view}: source link`);
      assert.ok(row.includes(decodeURIComponent(link)), `${view}: CREDITS.md source`);
    }
  }
});

test('quiz pictures do not name their structures', () => {
  page.run("anat = { mode: 'find' }");
  assert.doesNotMatch(page.run('figEl(VIEWS.skull, true)'), /<title>/);
  page.run("anat = { mode: 'explore' }");
  assert.match(page.run('figEl(VIEWS.skull, true)'), /<title>/);
});

test('saved runs with a structure that was taken off a picture stay readable', () => {
  const retired = page.json('RETIRED_TARGETS');
  for (const [view, ids] of Object.entries(retired)) {
    for (const id of ids) assert.ok(!targets[view].includes(id), `${view}: ${id} is still listed`);
    const queue = [...targets[view], ...ids];
    const base = { view, mode: 'find', queue, orders: [], startedAt: 1 };
    const metadata = Object.fromEntries(queue.map(id => [id, { name: id }]));
    const answers = queue.map(target => ({ target, selected: target, correct: true, at: 1 }));
    const finished = {
      ...base,
      metadata,
      answers,
      idx: queue.length,
      correct: queue.length,
      done: true,
      completedAt: 2,
    };
    const started = { ...base, metadata, answers: [], idx: 0, correct: 0, done: false };
    const old = load({
      'cs-anat': { [view]: { find: queue.length } },
      'cs-anat-runs-v1': { sessions: { [`${view}:find`]: started }, history: [finished] },
    });
    assert.equal(old.state.invalid, 0, `${view}: an old run was refused`);
    assert.equal(old.run(`bestFor(${JSON.stringify(view)}, 'find')`), targets[view].length);
    old.run(`Object.assign(BONE_META, ${JSON.stringify(metadata)}); startAnat(${JSON.stringify(view)}, 'find')`);
    assert.deepEqual(old.json('anat.queue').sort(), [...targets[view]].sort());
    assert.equal(old.run('ANAT_RUNS.history.length'), 2);
  }
});

test('an unfinished run from before the corrected pictures and texts starts again', () => {
  const queue = [...targets.heart];
  const metadata = Object.fromEntries(queue.map(id => [id, { name: id, blurb: 'Old text' }]));
  const run = {
    view: 'heart',
    mode: 'find',
    queue,
    orders: [],
    metadata,
    answers: [],
    idx: 0,
    correct: 0,
    done: false,
  };
  for (const [startedAt, kept] of [
    [Date.UTC(2026, 8, 10), false],
    [Date.UTC(2026, 11, 25), true],
  ]) {
    const saved = load({ 'cs-anat-runs-v1': { sessions: { 'heart:find': { ...run, startedAt } }, history: [] } });
    assert.equal(saved.state.invalid, 0);
    saved.run(`Object.assign(BONE_META, ${JSON.stringify(metadata)}); startAnat('heart', 'find')`);
    assert.equal(saved.run('anat.startedAt') === startedAt, kept);
    assert.equal(saved.run('ANAT_RUNS.history.length'), kept ? 0 : 1);
  }
});
