// Exercise the active guided lab through the same router, 3D gestures and controls as a student.
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';

const base = new URL(process.env.CORTEX_URL || 'http://127.0.0.1:8805/');
const folder = process.env.CPS_SHOTS;
if (folder) mkdirSync(folder, { recursive: true });
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });

async function journey(width, height, method, flat = false) {
  const mobile = width < 600;
  const route = method === 'I' ? 0 : 1;
  const page = await browser.newPage({
    viewport: { width, height },
    isMobile: mobile,
    hasTouch: mobile,
    reducedMotion: mobile ? 'reduce' : 'no-preference',
  });
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));
  page.setDefaultTimeout(10000);
  if (flat)
    await page.addInitScript(() => {
      const get = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
        return kind === 'webgl2' ? null : get.call(this, kind, ...args);
      };
    });
  const q = s => page.locator(s);
  const click = selector => q(selector).click();
  const command = name => click(`[data-go-cps="${name}"]`);
  const hunt = name => click(`[data-hunt-action="${name}"]`);
  const stage = n => q(`[data-stage="${n}"]`).waitFor();
  const check = async name => {
    await page.mouse.move(1, 2);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0, name + ' overflow');
    assert.equal(await q('main h1').count(), 1, name + ' heading');
    assert.doesNotMatch(await page.innerText('main'), /free bench|run all steps|design an experiment/i);
    if (folder) {
      await page.waitForTimeout(130);
      await page.screenshot({ path: `${folder}/${width}-${name}.png` });
    }
  };
  try {
    await page.goto(new URL('/lab?view=bench&mode=free', base).href);
    await q('.cps-routes canvas').first().waitFor();
    assert.equal(await q('.cps-routes a').count(), 2);
    await page.waitForTimeout(450);
    await check('home');
    await page.evaluate(() => localStorage.setItem('cs-lab-state-v1', '{"notepad":"preserved"}'));
    await command('atlas');
    for (let i = 1; i <= 6; i++) {
      await click(`[data-figure="${i}"]`);
      await q('.cps-atlas img').evaluate(img => img.decode());
      assert.match(await page.innerText('.cps-atlas-credit'), /teaching illustration.*Manuel E. Velasco/i);
      assert.equal(await q('.cps-atlas img').getAttribute('src'), `/assets/lab/cps-atlas/plate-${i}.webp?v=1`);
      assert.deepEqual(await q('.cps-atlas img').evaluate(img => [img.naturalWidth, img.naturalHeight]), [
        3000,
        i === 5 ? 1800 : 2100,
      ]);
      assert.equal(await q('[data-target]').count(), [2, 3, 5, 3, 4, 2][i - 1]);
      for (const target of await q('[data-target]').all()) {
        await target.click();
        assert.ok(await q('.cps-atlas-mark').isVisible());
        assert.equal(await target.getAttribute('aria-pressed'), 'true');
        if (i === 5) {
          const panel = await target.getAttribute('data-side');
          const crop = () => q('.cps-atlas img').evaluate(img => img.getBoundingClientRect().toJSON());
          const start = await crop();
          await click(`[data-panel="${panel === 'A' ? 'B' : 'A'}"]`);
          const end = await crop();
          assert.ok(Math.abs(Math.abs(start.x - end.x) - start.width / 2) < 0.1);
          assert.ok(Math.abs(start.y - end.y) < 0.1);
          assert.equal(start.width, end.width);
        }
      }
      await click('[data-fit]');
      await click('.cps-atlas-guide summary');
      assert.equal(await q('dialog').evaluate(d => d.scrollWidth - d.clientWidth), 0, 'atlas overflow');
      if (i === 5) await check('atlas');
    }
    await page.keyboard.press('Escape');
    await click(`[data-route="${method}"]`);
    await stage(1);
    await q(flat ? '.cps-flat' : '[data-board] canvas').waitFor();
    await check('bench');
    await command('notes');
    const text = 'My field · <thread> & plaque';
    await q('textarea').fill(text);
    await command('close');
    await click('.cps-moves [data-pick="2"]');
    assert.equal(await q('.cps-moves .is-next').getAttribute('data-pick'), '0');
    if (flat) await click('.cps-flat .is-next');
    else {
      // Choosing the last action can scroll the 3D bench above a phone's viewport.
      const canvas = q('[data-board] canvas');
      await canvas.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
      const box = await canvas.boundingBox();
      assert.ok(box.y >= 0 && box.y + box.height <= height, 'bench is on screen');
      const x = box.x + box.width * 0.36,
        y = box.y + box.height * 0.5;
      if (mobile) await page.touchscreen.tap(x, y);
      else {
        await page.mouse.move(box.x + box.width * 0.14, y);
        await page.mouse.down();
        await page.mouse.move(x, y, { steps: 6 });
        await page.mouse.up();
      }
    }
    await q('.cps-moves [data-pick="1"].is-next').waitFor();
    await page.reload();
    await q('.cps-moves [data-pick="1"].is-next').waitFor();
    await command('notes');
    assert.equal(await q('textarea').inputValue(), text);
    await command('close');
    await click('[data-map="6"]');
    assert.match(await page.innerText('.cps-map [open]'), method === 'I' ? /AS-20/ : /AS-5/);
    await command('close');
    for (let n = 1; n <= 9; n++) {
      await stage(n);
      if ([4, 7, 8].includes(n)) {
        await click(`[data-answer="${1 - route}"]`);
        assert.ok(await q('.cps-choice.is-miss').isVisible());
        assert.equal(await q('.cps-moves').count(), 0);
        if (n === 4) await check('checkpoint');
        await click(`[data-answer="${route}"]`);
      }
      if (n === 8) {
        await command('apply');
        await command('stop');
        assert.match(await page.innerText('[data-response]'), /faint/);
        await command('play');
        await page.waitForTimeout(360);
        await command('play');
        await q('[data-contrast]').press('End');
        await command('stop');
        assert.match(await page.innerText('[data-response]'), /background/);
        await q('[data-contrast]').press('Home');
        for (let i = 0; i < 7; i++) await q('[data-contrast]').press('PageUp');
        await q('[data-quality].is-clear').waitFor();
        await check('development');
        if (mobile) {
          const frame = await q('[data-scope]').boundingBox();
          const stop = await q('[data-go-cps="stop"]').boundingBox();
          const bar = await q('header.topbar').boundingBox();
          assert.ok(frame.y >= bar.height - 1, 'the header clears the field');
          assert.ok(stop.y + stop.height <= height, 'the microscope and stop button fit together');
        }
        await page.reload();
        await q('[data-quality].is-clear').waitFor();
        assert.equal(await q('[data-contrast]').inputValue(), '70');
        await command('stop');
      } else {
        const count = [3, 1, 1, route ? 1 : 3, 1, 2, 2, 0, 4][n - 1];
        assert.equal(await q('.cps-moves [data-pick]').count(), count);
        if ([3, 4, 5, 7, 9].includes(n)) await check('step' + n);
        for (let j = n === 1 ? 1 : 0; j < count; j++) {
          const button = q(`.cps-moves [data-pick="${j}"].is-next`);
          await button.waitFor();
          if (n === 2) await button.press('Enter');
          else await button.click();
        }
      }
      await stage(n + 1);
    }
    await check('lesson');
    for (const [i, k] of ['plaque', 'tangle', 'thread'].entries()) {
      if (i) await hunt('next');
      await hunt('atlas');
      const pair = route
        ? [
            [4, 2],
            [2, 1],
            [5, 2],
          ][i]
        : [2, i];
      assert.equal(await q('[data-figure][aria-pressed="true"]').getAttribute('data-figure'), String(pair[0]));
      assert.equal(await q('[data-target][aria-pressed="true"]').getAttribute('data-target'), String(pair[1]));
      await command('close');
      await hunt('find');
      if (!i) {
        await click('[data-hunt-target="tangle"]');
        await hunt('hint');
        assert.match(await page.innerText('.cps-hunt-feedback'), /center/);
        await hunt('review');
        await hunt('find');
        await check('find');
      }
      if (mobile) await q(`[data-hunt-pin="${k}"]`).tap();
      else await q(`[data-hunt-target="${k}"]`).press('Enter');
    }
    await q('[data-phase="compare"]').waitFor();
    await check('compare');
    await hunt('atlas');
    assert.equal(await q('[data-figure="5"]').getAttribute('aria-pressed'), 'true');
    await command('close');
    await hunt('transfer');
    await q('.cps-hunt img').evaluate(img => img.decode());
    assert.match(await q('.cps-hunt img').getAttribute('src'), /cps-atlas\/plate-5\.webp/);
    assert.match(await page.innerText('.cps-hunt figcaption'), /teaching illustration.*Manuel E. Velasco/i);
    await check('transfer');
    await click(`[data-hunt-panel="${route ? 'A' : 'B'}"]`);
    assert.equal(await q('[data-hunt-action="finish"]').count(), 0);
    await click(`[data-hunt-panel="${route ? 'B' : 'A'}"]`);
    await hunt('finish');
    await stage(11);
    await check('result');
    await page.reload();
    await stage(11);
    assert.equal(await page.evaluate(() => localStorage.getItem('cs-lab-state-v1')), '{"notepad":"preserved"}');
    await click('.cps-award [data-route]');
    await stage(1);
    assert.equal(await q('.cps-mode').innerText(), route ? 'CPS I' : 'CPS II');
    await page.goBack();
    await stage(11);
    await command('restart');
    await command('confirm-restart');
    await stage(1);
    await command('notes');
    assert.equal(await q('textarea').inputValue(), text);
    assert.deepEqual(errors, []);
    console.log(width + 'px CPS ' + method + (flat ? ' (2D)' : ' (3D)') + ' passed');
  } catch (error) {
    if (folder) await page.screenshot({ path: folder + '/failure-' + width + '.png' });
    console.error(width, errors);
    throw error;
  } finally {
    await page.close();
  }
}
try {
  await journey(1440, 900, 'I');
  await journey(390, 844, 'II');
  await journey(320, 690, 'I', true);
} finally {
  await browser.close();
}
