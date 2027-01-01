// Trailing-slash section URLs used to boot a blank page: relative script/CSS
// hrefs resolved under /mcat/, Netlify's SPA fallback served HTML as JavaScript,
// and #app never mounted. Root-relative assets fix that. A /mcat/ → /mcat 301
// cannot live here: Netlify treats those paths as one rule and /mcat 301s to itself.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

const SECTIONS = [
  'mcat',
  'dat',
  'learn',
  'practice',
  'anatomy',
  'medicine',
  'neuro',
  'lab',
  'academy',
  'stats',
  'utsa',
  'focus',
  'updates',
  'privacy',
];

test('index.html loads every stylesheet and boot script from the site root', () => {
  const html = fs.readFileSync('index.html', 'utf8');
  const hrefs = [...html.matchAll(/<(?:link|script)\b[^>]*(?:href|src)="([^"]+)"/g)].map(m => m[1]);
  const assets = hrefs.filter(u => /\.(?:css|js)(\?|$)/.test(u));
  assert.ok(assets.length >= 10, 'boot assets are listed');
  for (const url of assets) {
    assert.ok(url.startsWith('/') || /^https?:\/\//.test(url), url + ' must not be path-relative');
    assert.doesNotMatch(url, /^[a-z]/, url + ' would resolve under /mcat/');
  }
});

test('_redirects does not 301 a section onto itself (Netlify slash-collapses the match)', () => {
  const text = fs.readFileSync('_redirects', 'utf8');
  const lines = text
    .split('\n')
    .map(l => l.split('#', 1)[0].trim())
    .filter(Boolean);
  assert.ok(
    lines.some(l => l.startsWith('/*')),
    'SPA fallback exists'
  );
  for (const name of SECTIONS) {
    const loop = lines.find(l => new RegExp(`^/${name}/?\\s+/${name}/?\\s+301$`).test(l));
    assert.equal(loop, undefined, `/${name}/ must not 301 to /${name}`);
  }
});

test('loadScript prefixes relative module URLs so lazy sections survive a slashed path', () => {
  const app = fs.readFileSync('app.js', 'utf8');
  assert.match(app, /src\.startsWith\('\/'\)/);
  assert.match(app, /'\/' \+ src/);
});

test('a section address with a trailing slash or extra segments is corrected before any data is requested', () => {
  // The course files are fetched by relative address, so /practice/ used to ask for
  // /practice/data/…, receive the app page, and show "The patient could not open."
  const app = fs.readFileSync('app.js', 'utf8');
  const source = name => app.match(new RegExp(`(?:async )?function ${name}\\(\\) \\{[\\s\\S]*?\\n\\}`))[0];
  const boot = source('boot');
  assert.ok(boot.indexOf('canonicalizePath()') < boot.indexOf('loadCaseCounts()'), 'corrected before the first fetch');
  assert.match(source('routeFromUrl'), /canonicalizePath\(\)/, 'and again on Back and Forward');

  const visit = address => {
    const location = new URL(address, 'https://cortexmedical.academy');
    const history = {
      state: null,
      replaceState(state, title, url) {
        const next = new URL(url, location);
        location.pathname = next.pathname;
        location.search = next.search;
        location.hash = next.hash;
      },
    };
    const SEC_PATHS = { practice: 'practice', reference: 'medicine', academy: 'academy' };
    const PATH_SEC = { practice: 'practice', medicine: 'reference', academy: 'academy' };
    new Function(
      'location',
      'history',
      'SEC_PATHS',
      'PATH_SEC',
      'RETIRED_PATHS',
      `${source('sectionFromPath')}\n${source('canonicalizePath')}\ncanonicalizePath();`
    )(location, history, SEC_PATHS, PATH_SEC, new Set(['ccma']));
    return location.pathname + location.search + location.hash;
  };
  assert.equal(visit('/practice'), '/practice');
  assert.equal(visit('/practice/'), '/practice');
  assert.equal(visit('/practice/anything/else'), '/practice');
  assert.equal(visit('/Practice/?view=shift&run=1#case-a'), '/practice?view=shift&run=1#case-a');
  assert.equal(visit('/medicine/?tool=ecg'), '/medicine?tool=ecg');
  assert.equal(visit('/nowhere/deep'), '/');
  assert.equal(visit('/#access_token=x'), '/#access_token=x', 'a sign-in return is left alone');
});
test('leaving a case that was opened from another page goes to the rotations at their own address', () => {
  const app = fs.readFileSync('app.js', 'utf8'),
    source = app.match(/\nfunction renderHome\(\) \{[\s\S]*?\n\}/)[0];
  const leave = pathname => {
    const calls = [];
    new Function('location', 'navigateSection', 'ensureSection', 'stopTimer', `let session; ${source}\nrenderHome();`)(
      { pathname },
      key => calls.push('address ' + key),
      key => (calls.push('rotations ' + key), { then: () => ({ catch() {} }) }),
      () => {}
    );
    return calls;
  };
  assert.deepEqual(leave('/practice'), ['rotations practice']);
  assert.deepEqual(leave('/practice/'), ['rotations practice']);
  for (const other of ['/mcat', '/stats', '/', '/academy']) assert.deepEqual(leave(other), ['address practice']);
});
test('Back from an open case ends it, so its clock and Escape do not reach the next page', async () => {
  const app = fs.readFileSync('app.js', 'utf8'),
    source = app.match(/\nfunction initRouter\(\) \{[\s\S]*?\n\}/)[0];
  const calls = [];
  let back;
  const openCase = new Function(
    'window',
    'stopTimer',
    'routeFromUrl',
    `let _routerReady = false, session = {}; ${source}\ninitRouter(); return () => session;`
  )(
    { addEventListener: (type, handler) => (back = handler) },
    () => calls.push('clock stopped'),
    async () => calls.push('next page')
  );
  await back();
  assert.deepEqual(calls, ['clock stopped', 'next page']);
  assert.equal(openCase(), null);
});
