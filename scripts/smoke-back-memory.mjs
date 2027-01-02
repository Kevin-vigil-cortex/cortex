// Back and Forward often return to a page that the browser kept in memory, exactly as it was left.
// Study pages then have to show the newest saved work and keep saving, instead of taking the newer
// records for a conflict. Real conflicts still have to warn, and unsaved work must stay on its page.
//
//   CORTEX_URL=http://127.0.0.1:8765/ node scripts/smoke-back-memory.mjs
import { chromium } from 'playwright';
import assert from 'node:assert/strict';

const base = process.env.CORTEX_URL || 'http://127.0.0.1:8765/';
if (!/^http:\/\/(127\.0\.0\.1|localhost):/.test(base))
  throw Error('Use an isolated local preview for synthetic accounts');
const LESSON = 'mcat?view=course&gates=prod&unit=protein-structure';
const RECORD = 'cs-mcat-course-v1';
// Minimal stand-in for the Supabase SDK: a stored session signs in, and no row exists anywhere.
const sdk = `window.supabase={createClient(){return {auth:{onAuthStateChange(fn){setTimeout(()=>fn('INITIAL_SESSION',JSON.parse(localStorage.getItem('test-account')||'null')),0);return {data:{subscription:{unsubscribe(){}}}};}},from(){const q={select:()=>q,eq:()=>q,async maybeSingle(){return {data:null,error:null};}};return q;}};}};`;

// Playwright switches this page memory off, and only the full Chromium build has it.
const browser = await chromium.launch({
  channel: 'chromium',
  ignoreDefaultArgs: ['--disable-back-forward-cache'],
  args: ['--enable-features=BackForwardCache'],
});
let checks = 0;

async function visitor(run) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const errors = [];
  await ctx.addInitScript(() => {
    // One letter per arrival in this tab: K for a page kept in memory, N for a newly loaded one.
    addEventListener(
      'pageshow',
      e => (sessionStorage.arrivals = (sessionStorage.arrivals || '') + (e.persisted ? 'K' : 'N')),
      true
    );
  });
  await ctx.route('**/assets/supabase.js*', r => r.fulfill({ contentType: 'application/javascript', body: sdk }));
  await ctx.route('**/*.supabase.co/**', r => r.abort());
  await ctx.route('**/api/**', r => r.fulfill({ contentType: 'application/json', body: '{"value":0}' }));
  const tab = async path => {
    const page = await ctx.newPage();
    page.on('pageerror', e => errors.push(e.message));
    page.on('dialog', dialog => dialog.accept());
    await page.goto(base + path);
    return page;
  };
  await run(tab, ctx);
  assert.deepEqual(errors, []);
  await ctx.close();
  checks++;
}
// Chromium may drop a page from memory when a text field still has the focus as the page goes away; a
// blank page with one textarea does it too. That is a race in the browser, so leave the field first.
async function leave(page, path) {
  await page.evaluate(() => document.activeElement?.blur());
  await page.goto(base + path);
}
async function back(page, arrivals) {
  await page.evaluate(() => void setTimeout(() => history.back()));
  await page.waitForTimeout(1500);
  const seen = await page.evaluate(() => sessionStorage.arrivals);
  assert.equal(seen.slice(-arrivals.length), arrivals, 'K: the browser kept the page; N: it was loaded again');
}
const write = async (page, text) => {
  await page.waitForSelector('#course-notes');
  await page.fill('#course-notes', text);
};
const shown = page => page.inputValue('#course-notes');
const saved = page =>
  page.evaluate(key => JSON.parse(localStorage.getItem(key)).units['protein-structure'].notes, RECORD);
const warning = async page => {
  await page.waitForTimeout(300);
  return page.evaluate(() => document.querySelector('#study-conflict-title')?.textContent || '');
};

try {
  // Newer work from a later page: the lesson opens with it and saves again.
  await visitor(async tab => {
    const page = await tab(LESSON);
    await write(page, 'first');
    await leave(page, LESSON + '&later=1');
    await write(page, 'second');
    await back(page, 'KN');
    await page.waitForSelector('#course-notes');
    assert.equal(await warning(page), '');
    assert.equal(await shown(page), 'second');
    await write(page, 'third');
    assert.equal(await warning(page), '');
    assert.equal(await saved(page), 'third');
  });

  // The home page holds copies of the shared records, such as the streak, before any course has opened.
  await visitor(async tab => {
    const page = await tab('?gates=prod');
    await leave(page, LESSON);
    await page.waitForSelector('#course-notes');
    await page.evaluate(() => bumpStreak());
    await back(page, 'KN');
    await page.evaluate(() => navigateSection('mcat'));
    await page.waitForSelector('.course-nav');
    assert.equal(await warning(page), '');
  });

  // Signing in on a later page: the lesson opens for that account.
  await visitor(async tab => {
    const page = await tab(LESSON);
    await page.waitForSelector('#course-notes');
    await leave(page, 'privacy?gates=prod');
    await page.evaluate(() =>
      localStorage.setItem('test-account', JSON.stringify({ user: { id: 'back', email: 'back@example.test' } }))
    );
    await page.reload();
    await page.waitForFunction(() => localStorage.getItem('cortex-progress-owner-v1')?.includes('"back"'));
    await page.waitForTimeout(1000);
    await back(page, 'KN');
    await page.waitForSelector('#course-notes');
    assert.equal(await warning(page), '');
    await write(page, 'signed in');
    assert.equal(await saved(page), 'signed in');
  });

  // The time of a drill ran out behind a later page. Its old copy must not end the run in the moment
  // before the newer one is there, which would save every open question as wrong.
  await visitor(async (tab, ctx) => {
    await ctx.addInitScript(() => {
      const now = Date.now;
      Date.now = () => now() + Number(localStorage.getItem('test-clock') || 0);
    });
    const page = await tab('dat?gates=prod&view=drill&section=bio&n=15&mode=exam');
    await page.click('.dat-opt');
    await page.click('#dat-next');
    const record = () =>
      page.evaluate(() => [
        JSON.parse(localStorage.getItem('cs-dat-log')).length,
        JSON.parse(localStorage.getItem('cs-dat-r-drill'))?.results.filter(Boolean).length,
      ]);
    assert.deepEqual(await record(), [1, 1]);
    await leave(page, 'privacy?gates=prod');
    await page.evaluate(() => {
      localStorage.setItem('test-clock', String(20 * 60000));
      localStorage.setItem('cs-streak', '{"current":1,"longest":1,"lastDate":"2026-01-01"}');
    });
    await ctx.route(/\/dat\?/, async route => {
      await new Promise(done => setTimeout(done, 900));
      await route.continue();
    });
    await back(page, 'KN');
    await page.waitForSelector('.dat-opt');
    assert.deepEqual(await record(), [1, 1]);
    assert.equal(await warning(page), '');
  });

  // The focus timer keeps its own list. The page from memory shows what a later page added to it.
  await visitor(async tab => {
    const page = await tab('focus?gates=prod');
    const add = async text => {
      await page.fill('#pomo-add-input', text);
      await page.click('#pomo-add-btn');
    };
    const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('cs-pomo')).tasks.map(task => task.text));
    await add('Biochemistry');
    await leave(page, 'focus?gates=prod&later=1');
    await add('Physics');
    await back(page, 'NK');
    assert.deepEqual(await page.locator('.pt-text').allTextContents(), ['Biochemistry', 'Physics']);
    await add('Psychology');
    assert.deepEqual(await saved(), ['Biochemistry', 'Physics', 'Psychology']);
  });

  // Nothing changed: the page returns as it was left.
  await visitor(async tab => {
    const page = await tab(LESSON);
    await write(page, 'only this');
    await page.evaluate(() => (window.sameDocument = true));
    await leave(page, 'privacy?gates=prod');
    await back(page, 'NK');
    assert.equal(await page.evaluate(() => window.sameDocument), true);
    await write(page, 'and more');
    assert.equal(await saved(page), 'and more');
    assert.equal(await warning(page), '');
  });

  // Work that could not be saved stays on its page, with its warning, and never replaces newer work.
  await visitor(async tab => {
    const page = await tab(LESSON);
    await write(page, 'first');
    await page.evaluate(key => {
      const set = Storage.prototype.setItem;
      Storage.prototype.setItem = function (name, value) {
        if (name === key) throw new DOMException('Full', 'QuotaExceededError');
        return set.call(this, name, value);
      };
    }, RECORD);
    await write(page, 'not saved');
    assert.notEqual(await warning(page), '');
    await leave(page, LESSON + '&later=1');
    await write(page, 'second');
    await back(page, 'NK');
    assert.equal(await shown(page), 'not saved');
    assert.notEqual(await warning(page), '');
    assert.equal(await saved(page), 'second');
  });

  // Two open tabs are a real conflict. The dialog offers the two actions that apply and nothing hidden.
  await visitor(async tab => {
    const older = await tab(LESSON);
    await older.waitForSelector('#course-notes');
    const newer = await tab(LESSON);
    await write(newer, 'from the newer tab');
    assert.equal(await warning(older), 'Newer study work was saved.');
    const visible = await older.$$eval('#study-save-conflict [id]', nodes =>
      nodes.filter(node => node.hidden && node.getClientRects().length).map(node => node.id)
    );
    assert.deepEqual(visible, [], 'marked as hidden, yet on screen');
    assert.equal(await older.locator('#study-save-conflict button:visible').count(), 2);
  });
  console.log(`${checks} checks of pages kept in memory passed.`);
} finally {
  await browser.close();
}
