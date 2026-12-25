// Header fit: the main bar's right cluster (Neuroengineering, Sign in / Account, version chip)
// must never push the page wider than a phone. Checked at 320, 360 and 390 px, signed out and
// signed in (the Account button is wider), with the real APP_VERSION and a long stubbed one.
// Below 380 px the chip drops its pre-release suffix; the full version stays in its text.
// The header of a running MCAT activity is measured at the same widths, and at 260 px, which is a
// 390 px phone zoomed to 150%.
//
//   CORTEX_URL=http://127.0.0.1:8765/ node scripts/smoke-header-fit.mjs
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const base = process.env.CORTEX_URL || 'http://127.0.0.1:8765/';
const REAL = readFileSync(new URL('../app.js', import.meta.url), 'utf8').match(/APP_VERSION = '([^']+)'/)[1];
const LONG = '2.35.10-local.12';
// Minimal stand-in for the Supabase SDK: a stored session signs in, and no row exists anywhere.
const sdk = `window.supabase={createClient(){return {auth:{onAuthStateChange(fn){setTimeout(()=>fn('INITIAL_SESSION',JSON.parse(localStorage.getItem('test-account')||'null')),0);return {data:{subscription:{unsubscribe(){}}}};}},from(){const q={select:()=>q,eq:()=>q,async maybeSingle(){return {data:null,error:null};}};return q;}};}};`;

const browser = await chromium.launch({ headless: true });
let checks = 0;
try {
  for (const version of [REAL, LONG])
    for (const user of [null, 'fit'])
      for (const width of [320, 360, 390]) {
        const ctx = await browser.newContext({ viewport: { width, height: 720 } });
        await ctx.addInitScript(
          ({ user, version }) => {
            if (sessionStorage.getItem('fit-seeded')) return;
            sessionStorage.setItem('fit-seeded', '1');
            localStorage.setItem('cs-seen-ver', version);
            if (user) {
              localStorage.setItem(
                'test-account',
                JSON.stringify({ user: { id: user, email: user + '@example.test' } })
              );
              localStorage.setItem('cortex-progress-owner-v1', JSON.stringify({ id: user, token: 'fit' }));
            }
          },
          { user, version }
        );
        await ctx.route('**/assets/supabase.js*', r => r.fulfill({ contentType: 'application/javascript', body: sdk }));
        await ctx.route('**/*.supabase.co/**', r => r.abort());
        await ctx.route('**/api/**', r => r.fulfill({ contentType: 'application/json', body: '{"value":0}' }));
        await ctx.route(/\/app\.js(\?|$)/, async r => {
          const res = await r.fetch();
          const body = (await res.text()).replace(/const APP_VERSION = '[^']*';/, `const APP_VERSION = '${version}';`);
          await r.fulfill({ response: res, body });
        });
        const page = await ctx.newPage();
        const errors = [];
        page.on('pageerror', e => errors.push(e.message));
        await page.goto(base + 'learn?gates=prod', { waitUntil: 'networkidle' });
        await page.waitForSelector('.acctbtn:not([hidden])');
        const m = await page.evaluate(() => {
          const bar = document.querySelector('.topbar.mainbar');
          const pad = parseFloat(getComputedStyle(bar).paddingRight);
          return {
            sw: document.documentElement.scrollWidth,
            iw: innerWidth,
            right: document.querySelector('.bar-right').getBoundingClientRect().right,
            limit: bar.getBoundingClientRect().right - pad,
            acct: document.querySelector('.acctbtn').innerText.trim(),
            shown: document.querySelector('button.ver').innerText.trim(),
            full: document.querySelector('button.ver').textContent.trim(),
          };
        });
        const label = `${width}px ${user ? 'signed in' : 'signed out'} v${version}`;
        assert.equal(m.acct.toUpperCase(), user ? 'ACCOUNT' : 'SIGN IN', label);
        assert.ok(m.sw <= m.iw, `${label}: page is ${m.sw}px wide`);
        assert.ok(
          m.right <= m.limit + 0.5,
          `${label}: right cluster ends at ${m.right}, bar content ends at ${m.limit}`
        );
        assert.equal(m.full, 'v' + version, `${label}: the chip keeps the full version in its text`);
        assert.equal(m.shown, width < 380 ? 'v' + version.split('-')[0] : 'v' + version, label);
        assert.deepEqual(errors, [], label);
        checks++;
        await ctx.close();
      }
  // The header of a running activity: exit, timer and counter each stay on one line beside a long topic.
  // Zoomed in they may break, so that the question number stays whole.
  const topic = 'Structure and function of proteins and their constituent amino acids';
  const clock = '<span class="timer">95:00</span>';
  const count = text => `<span class="topstat">${text}</span>`;
  const activities = {
    flashcards: [['Flashcards', 'B/B ' + topic], count('20 / 20')],
    drill: [['Drill', 'B/B', topic], count('Q 20/20')],
    cars: [['CARS', 'Humanities'], clock + count('Q 6/6')],
    passage: [['B/B Passage'], '<button class="bookmark">PT</button>' + clock + count('Q 5/5')],
    section: [['C/P', 'Sec 4/4', 'Q 40/40'], '<button class="bookmark">PT</button>' + clock, '&larr; Quit'],
    rehearsal: [['Bio/Biochem', 'Q 59/59'], clock, 'Save & leave'],
  };
  for (const width of [260, 320, 360, 390]) {
    const page = await browser.newPage({ viewport: { width, height: 720 } });
    await page.goto(base + 'mcat?view=course&gates=prod');
    await page.waitForSelector('.course-nav');
    const problems = await page.evaluate(activities => {
      const lines = node => {
        const range = document.createRange();
        range.selectNodeContents(node);
        return new Set([...range.getClientRects()].filter(r => r.width > 1).map(r => Math.round(r.bottom / 8))).size;
      };
      return Object.entries(activities).flatMap(([name, args]) => {
        const bar = el(mcatTaskHeader(...args));
        document.querySelector('#app').replaceChildren(bar);
        const parts = [...bar.querySelectorAll('.side > *')],
          crumb = bar.querySelector('.run-crumb').getBoundingClientRect(),
          last = bar.querySelector('.crumb-seg:last-child'),
          [left, right] = [...bar.querySelectorAll('.side')].map(side => side.getBoundingClientRect());
        return [
          ...parts.filter(part => lines(part) > 1).map(part => `${name}: "${part.textContent}" breaks into lines`),
          ...(right.right > innerWidth || crumb.left - left.right < 8 || right.left - crumb.right < 8
            ? [name + ': no room']
            : []),
          ...(/^Q /.test(last.textContent) &&
          (last.scrollWidth > last.clientWidth + 1 || last.getBoundingClientRect().right > crumb.right + 1)
            ? [name + ': question number cut off']
            : []),
          ...([...bar.querySelectorAll('.crumb-sep')].filter(dot => dot.getClientRects().length).length > 1
            ? [name + ': two separators in a row']
            : []),
        ].filter(problem => innerWidth > 300 || problem.includes('question number'));
      });
    }, activities);
    assert.deepEqual(problems, [], width + 'px');
    checks++;
    await page.close();
  }
  console.log(
    `${checks} header fit checks passed (320/360/390 px; signed out and in, real and long versions; running activities, also zoomed in).`
  );
} finally {
  await browser.close();
}
