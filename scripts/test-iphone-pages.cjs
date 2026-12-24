// The App Store listing links to these two addresses. If a file were renamed or missing, the
// catch-all in _redirects would answer with the homepage instead, and nothing would look broken.
// The iPhone app carries the same two files (Notices/ in its project): change both together.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

const PAGES = { 'iphone-support.html': 'iPhone support', 'iphone-privacy.html': 'Privacy policy' };
const read = file => fs.readFileSync(file, 'utf8');

test('the two iPhone pages are files of their own, and no redirect takes their addresses', () => {
  for (const [file, heading] of Object.entries(PAGES))
    assert.ok(read(file).includes(`<h1>${heading}</h1>`), `${file} has its own heading`);
  assert.doesNotMatch(read('_redirects'), /^\/iphone-/m);
});

test('the iPhone pages link to each other and give the contact address the website uses', () => {
  const email = read('app.js').match(/const SUPPORT_EMAIL = '([^']+)'/)[1];
  for (const file of Object.keys(PAGES)) {
    const html = read(file);
    for (const page of Object.keys(PAGES)) assert.ok(html.includes(`href="${page}"`), `${file} links to ${page}`);
    assert.ok(html.includes(`href="mailto:${email}"`), `${file} gives the contact address`);
  }
});
