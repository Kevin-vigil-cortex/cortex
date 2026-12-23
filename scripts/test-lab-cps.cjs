// Nine course steps grouping Velasco (1992), printed p. 456, Staining Procedure (a)–(k).
// Keep the expected actions independent of the labels generated for the tutorial recap.
const test = require('node:test');
const assert = require('node:assert/strict');
const cpsSteps = require('../lab-cps-steps.js');

const routes = [
  { id: 'I', column: 0, wash: ['Water 1', 'Water 2', 'Water 3'], silver: 'AS-20', stock: '1:100' },
  { id: 'II', column: 1, wash: ['Acetate'], silver: 'AS-5', stock: '1:200' },
];
const labels = step => step.items.map(item => item.label);

test('CPS I and II differ only at the wash, silver and developer checkpoints', () => {
  const first = cpsSteps('I');
  const second = cpsSteps('II');
  assert.equal(first.length, 9);
  assert.equal(second.length, 9);
  const differences = [];
  for (const [i, step] of first.entries()) {
    const other = second[i];
    if ([4, 7, 8].includes(i + 1)) {
      assert.notEqual(step.spec, other.spec);
      assert.deepEqual(step.options, other.options);
      differences.push(i + 1);
    } else {
      assert.deepEqual(step.items, other.items);
      assert.equal(step.spec, other.spec);
    }
  }
  for (const plan of [first, second]) {
    assert.deepEqual(
      plan.flatMap((step, i) => (step.question ? [i + 1] : [])),
      differences
    );
    assert.deepEqual(
      plan.flatMap((step, i) => (step.options ? [i + 1] : [])),
      differences
    );
  }
});

for (const { id, column, wash, silver, stock } of routes) {
  const plan = cpsSteps(id);
  const [, acid, copper, rinse, peroxide, acetate, bath, developer, finish] = plan;

  test('CPS ' + id + ' has the full station order and a microscope-only development step', () => {
    assert.deepEqual(plan.map(labels), [
      ['Xylene', 'Alcohols', 'Water'],
      ['Acetic acid'],
      ['Copper'],
      wash,
      ['Peroxide'],
      ['Acetate', 'Water'],
      [silver, 'Water'],
      [],
      ['Water', 'Air dry', 'Xylene', 'Coverslip'],
    ]);
    assert.match(plan[0].spec, /xylene.*descending alcohols.*distilled water/i);
    assert.deepEqual(
      finish.items.map(item => item.kind),
      ['jar', 'dry', 'jar', 'cover']
    );
    assert.match(finish.spec, /2[–-]3 water dips/i);
    assert.equal(finish.items[0].detail, '2 dips');
    for (const step of plan) {
      for (const item of step.items) assert.ok(item.action.trim(), item.label + ' needs a guided action');
    }
  });

  test('CPS ' + id + ' keeps the timed baths separate, with matching action durations', () => {
    assert.match(acid.spec, /0\.2 M acetic acid/i);
    assert.match(copper.spec, /10 mM copper sulfate/i);
    assert.match(peroxide.spec, /3% H₂O₂ in 0\.2 M sodium acetate/i);
    assert.doesNotMatch(peroxide.spec, /copper/i);
    assert.doesNotMatch(copper.spec, /H₂O₂|peroxide/i);
    assert.match(acetate.spec, /0\.2 M sodium acetate.*1 water dip/i);
    assert.equal(acetate.items[0].detail, '2 min');
    assert.match(acetate.items[1].action, /once.*distilled water/i);
    const timed = [
      [acid, 2],
      [copper, 15],
      [peroxide, 15],
      [acetate, 2],
      [bath, 20],
    ];
    if (id === 'II') timed.push([rinse, 5]);
    for (const [step, minutes] of timed) {
      assert.equal(step.minutes, minutes, step.short + ' simulated clock');
      const duration = /(\d+)\s+min(?:utes?)?\b/i;
      assert.equal(Number(step.spec.match(duration)?.[1]), minutes, step.short + ' duration');
      assert.equal(Number(step.items[0].action.match(duration)?.[1]), minutes, step.short + ' action');
    }
  });

  test('CPS ' + id + ' answers select the same wash, heated silver and ASD dilution as the active route', () => {
    for (const step of [rinse, bath, developer]) {
      assert.equal(step.options.length, 2);
      assert.equal(new Set(step.options).size, 2);
    }
    if (id === 'I') {
      assert.match(rinse.options[column], /(three|3) changes of distilled water/i);
      assert.match(rinse.spec, /distilled water.*3 changes/i);
      assert.ok(rinse.items.every(item => item.detail === 'Distilled'));
    } else {
      assert.match(rinse.options[column], /0\.2 M sodium acetate.*5 min/i);
      assert.match(rinse.spec, /0\.2 M sodium acetate.*5 min/i);
      assert.equal(rinse.items[0].detail, '5 min');
    }
    assert.equal(bath.options[column], silver);
    assert.equal(bath.items[0].kind, 'heat');
    assert.match(bath.items[0].detail, /50\s*°C/);
    assert.match(bath.items[1].action, /hold.*distilled water/i);
    assert.ok(bath.spec.startsWith(silver + ' '));
    assert.match(bath.spec, /50\s*°C.*distilled water/i);
    assert.equal(developer.options[column], stock);
    assert.match(developer.spec, /fresh ASD/i);
    assert.equal(developer.spec.match(/1:\d+/)?.[0], stock);
    assert.match(developer.spec, /1[–-]3\s+min/);
    assert.match(developer.why, /contrast/i);
  });
}
