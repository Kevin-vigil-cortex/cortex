// The Alzheimer's Histology Lab's own look stays on lab pages. Its share page and card are
// covered with every other area's in scripts/test-social-cards.cjs.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

const read = file => fs.readFileSync(file, 'utf8');

test('the lab stylesheets, loaded on every page, never repaint the rest of the site', () => {
  for (const file of ['lab-cps.css', 'lab-cps-atlas.css', 'lab-cps-hunt.css']) {
    const css = read(file).replace(/\/\*[\s\S]*?\*\//g, '');
    assert.doesNotMatch(css, /(?:^|[},])\s*(?::root|html|body)\s*[{,]/, `${file}: styles the whole site`);
  }
  assert.match(read('lab-cps.css'), /\.cps-page \{[^}]*--ink:/, 'the lab colours are set on the lab page only');
});
