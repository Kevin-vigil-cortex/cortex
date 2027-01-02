// The Anatomy & Physiology game: every clue points at a real, clickable part, rounds are fair, and scoring holds.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const read = path => JSON.parse(fs.readFileSync(path, 'utf8'));
const clueFile = read('data/anatomy-game.json');

function harness(saved = null) {
  const store = new Map(saved ? [['cs-anat-game-v1', saved]] : []);
  let failed = 0;
  const context = vm.createContext({
    console,
    URL,
    URLSearchParams,
    location: { pathname: '/anatomy', search: '', origin: 'https://cortex.example' },
    document: { addEventListener() {}, querySelectorAll: () => [] },
    addEventListener() {},
    StudyStorage: {
      read: (key, fallback) => JSON.parse(store.get(key) || JSON.stringify(fallback)),
      watch() {},
      write: () => true,
      sessionFailed: () => failed++,
    },
    AcademyLessons: {},
    esc: String,
    fetch: async path => ({ ok: true, json: async () => read(path.split('?')[0]) }),
  });
  context.window = context;
  vm.runInContext(
    fs.readFileSync('anatomy.js', 'utf8') +
      '\n' +
      fs.readFileSync('anatomy-game.js', 'utf8') +
      '\nglobalThis.out = { game: AnatomyGame, VIEWS, VIEW_BONES, BONE_META };',
    context
  );
  return { ...context.out, failed: () => failed };
}

test('every clue belongs to a part that can be clicked in its picture, and never says the answer', async () => {
  const h = harness();
  await h.game.load();
  let count = 0;
  for (const [view, clues] of Object.entries(clueFile.clues)) {
    assert.ok(h.VIEWS[view], view);
    for (const [id, clue] of Object.entries(clues)) {
      count++;
      assert.ok(h.VIEW_BONES[view].includes(id), `${view}:${id} is clickable`);
      assert.ok(clue.length > 15, `${view}:${id}`);
      const name = h.BONE_META[id].name.toLowerCase();
      assert.ok(!clue.toLowerCase().includes(name), `${view}:${id} gives away its name`);
    }
  }
  assert.ok(count >= 40, `${count} clues`);
});

test('a round has twelve different questions, mixes the kinds, and keeps true names out of the wrong options', async () => {
  const h = harness();
  await h.game.load();
  for (const scope of Object.keys(h.game.SCOPES)) {
    const round = h.game.round(scope);
    assert.equal(round.length, 12, scope);
    assert.equal(new Set(round.map(q => `${q.view}:${q.id}`)).size, 12, scope);
    const views = new Set(h.game.scopeViews(scope));
    for (const q of round) {
      assert.ok(views.has(q.view));
      assert.ok(Object.hasOwn(h.game.KINDS, q.kind));
      if (q.kind === 'job') assert.ok(clueFile.clues[q.view][q.id]);
      if (q.kind !== 'name') continue;
      assert.equal(new Set(q.options).size, q.options.length);
      assert.ok(q.options.includes(q.id) && q.options.length >= 2);
      const also = h.VIEWS[q.view].hotspots.filter(s => s.id === q.id).flatMap(s => (s.also || '').split(' '));
      assert.ok(!q.options.some(id => also.includes(id)));
    }
  }
  assert.deepEqual(Array.from(h.game.scopeViews('constructor')), []);
});

test('parts missed before come first', async () => {
  const first = harness();
  await first.game.load();
  const id = first.VIEW_BONES.heart.at(-1);
  const h = harness(JSON.stringify({ best: {}, played: 1, missed: { [`heart:${id}`]: 2 } }));
  await h.game.load();
  assert.equal(h.game.round('heart')[0].id, id);
});

test('first tries build a capped streak, second tries earn half, and a miss ends the streak', () => {
  const { game } = harness();
  const state = { tries: 0, streak: 0, bestStreak: 0 };
  const points = Array.from({ length: 8 }, () => game.award(state, true));
  assert.deepEqual(points, [100, 110, 120, 130, 140, 150, 150, 150]);
  assert.equal(game.award(state, false), 0);
  assert.equal(state.streak, 0);
  assert.equal(state.bestStreak, 8);
  state.tries = 1;
  assert.equal(game.award(state, true), 50);
  assert.deepEqual(
    [12, 11, 9, 6, 5].map(right => game.stars(right, 12)),
    [3, 3, 2, 1, 0]
  );
  assert.equal(game.isHit({ id: 'a' }, 'b', 'x a'), true);
  assert.equal(game.isHit({ id: 'a' }, 'b', ''), false);
});

test('damaged saved scores pause saving instead of being overwritten', () => {
  assert.equal(harness().failed(), 0);
  for (const bad of ['[]', '{"best":[],"played":0,"missed":{}}', '{"best":{},"played":-1,"missed":{}}'])
    assert.equal(harness(bad).failed(), 1, bad);
});

test('scores travel with study backups', () => {
  assert.match(fs.readFileSync('study-backup.js', 'utf8'), /'cs-anat-game-v1'/);
});
