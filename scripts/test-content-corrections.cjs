/* Keeps the recorded content corrections in step with the live banks. It does not validate clinical judgment. */
const assert = require('node:assert/strict'),
  fs = require('node:fs'),
  path = require('node:path'),
  test = require('node:test');
const root = path.resolve(__dirname, '..'),
  read = p => JSON.parse(fs.readFileSync(path.join(root, p), 'utf8'));
const record = read('content/content-corrections-2027-01-01.json');

test('every recorded correction matches the live bank and names a source', () => {
  assert.equal(record.independentReview, 'pending');
  const banks = new Map(),
    last = new Map();
  for (const change of record.changes) last.set(change.id + change.path, change);
  for (const change of last.values()) {
    if (!banks.has(change.file)) banks.set(change.file, read(change.file));
    const bank = banks.get(change.file),
      item = (bank.cases || bank).find(x => x.id === change.id);
    const value = change.path
      .slice(1)
      .split('/')
      .reduce((node, key) => node[key], item);
    assert.equal(value, change.after, change.id + change.path);
    assert.ok(change.sources.length, change.id + change.path);
  }
});

test('case explanations do not cite option numbers, which shuffling makes wrong', () => {
  for (const key of Object.keys(read('data/manifest.json')))
    for (const c of read('data/' + key + '.json').cases)
      for (const stage of c.stages)
        assert.doesNotMatch(stage.explanation || '', /\bchoices? \d/i, c.id + ' ' + stage.label);
});

test('case explanations do not cite bare option letters, which the site cannot remap', () => {
  for (const key of Object.keys(read('data/manifest.json')))
    for (const c of read('data/' + key + '.json').cases)
      for (const stage of c.stages)
        assert.doesNotMatch(
          stage.explanation || '',
          /\([A-F] (?:wrong|is false)|(?<!option )\b[A-F] is wrong:|\(correct answer/i,
          c.id + ' ' + stage.label
        );
});
