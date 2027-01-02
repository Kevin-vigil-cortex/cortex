// Public gate smoke. Every course is open on the live site, so this run first checks that, then closes three
// courses on purpose (fixtures/close-courses.cjs): with production gating forced (`?gates=prod`), they
// (Learn to Learn, Anatomy & Physiology, Medicine) show their Under construction page from the
// navigation, the Academy catalog and direct deep links; MCAT, DAT, Clinical Scenarios, the Alzheimer's
// Histology Lab (open since 2.36.0) and Neuroengineering (open since 2.36.5) stay open; none of the closed courses' modules are downloaded; Academy Today and the offline
// download list reflect the same catalog. Runs at desktop and phone widths.
//
//   CORTEX_URL=http://127.0.0.1:8807/ node scripts/smoke-public-gates.mjs
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import closedCourses from './fixtures/close-courses.cjs';

const APP_VERSION =
  (readFileSync(new URL('../app.js', import.meta.url), 'utf8').match(/APP_VERSION\s*=\s*'([^']+)'/) || [])[1] || '';
const base = new URL(process.env.CORTEX_URL || 'http://localhost:8765/');
const viewports = [
  { name: 'desktop', width: 1280, height: 900 },
  { name: 'mobile', width: 390, height: 844 },
];
// `label` is the gate-chip half and must be byte-identical to SECTION_INFO[key].label in app.js.
const CLOSED = {
  socrates: { path: 'learn', label: 'Learn to Learn', deep: 'track=general&lesson=remember' },
  anatomy: { path: 'anatomy', label: 'Anatomy & Physiology', deep: 'lesson=arm' },
  reference: { path: 'medicine', label: 'Medicine', deep: 'lesson=med-flow-resistance&step=4' },
};
// The tracks that are open to the public; everything else renders the Under construction page.
const OPEN = ['mcat', 'dat', 'practice', 'neuro', 'lab'];
// Scripts and data banks that only a closed course loads. (The lab and Neuroengineering are open, so their files are not listed.)
const CLOSED_ASSETS =
  /\/(dat(?:-[a-z-]+)?|socrates|anatomy|reference|ekg|ecg-engine|performance-drugs)\.js(?:\?|$)|\/data\/(dat-[a-z0-9-]+|learn-to-learn)\.json/;
// Every file that only a closed course's offline pack ships (data banks, figures, workers) is a
// leak too; derive the list from the manifest so new content is covered automatically.
const manifest = JSON.parse(readFileSync(new URL('../offline-manifest.json', import.meta.url), 'utf8'));
const openFiles = new Set(manifest.packs.filter(p => !(p.id in CLOSED)).flatMap(p => p.files.map(f => f.url)));
const closedOnlyFiles = new Set(
  manifest.packs
    .filter(p => p.id in CLOSED)
    .flatMap(p => p.files.map(f => f.url))
    .filter(url => !openFiles.has(url))
);
const isClosedAsset = url => {
  const path = new URL(url).pathname;
  return CLOSED_ASSETS.test(url) || closedOnlyFiles.has(path);
};

const catalogSource = readFileSync(new URL('../academy.js', import.meta.url), 'utf8');
const prod = path => new URL(path + (path.includes('?') ? '&' : '?') + 'gates=prod', base).href;
const browser = await chromium.launch({ headless: true });
const results = [];
const fail = (label, detail) => {
  throw new Error(`${label}: ${JSON.stringify(detail)}`);
};

for (const viewport of viewports) {
  const context = await browser.newContext({ viewport });
  // As shipped: each course in CLOSED opens under production gating, with no status label.
  const live = await context.newPage();
  const liveErrors = [];
  live.on('pageerror', error => liveErrors.push(error.message));
  await live.addInitScript(version => localStorage.setItem('cs-seen-ver', version), APP_VERSION);
  for (const [key, selector] of Object.entries({
    socrates: 'main.ltl-shell',
    anatomy: '.ag-home',
    reference: 'main.med-hub',
  })) {
    await live.goto(prod('/' + CLOSED[key].path), { waitUntil: 'networkidle' });
    await live.waitForSelector(selector, { timeout: 15000 });
    if (await live.locator('.comingsoon, .nav-availability').count()) fail(`${key} shows a gate`, viewport.name);
    const over = await live.evaluate(() => Math.max(0, document.documentElement.scrollWidth - innerWidth));
    if (over > 1) fail(`${viewport.name} ${key} horizontal overflow`, over);
  }
  if (liveErrors.length) fail(`${viewport.name} open course errors`, liveErrors);
  await live.close();

  await closedCourses.routeClosedCourses(context, catalogSource);
  const page = await context.newPage();
  const errors = [],
    closedAssets = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => {
    if (isClosedAsset(request.url())) closedAssets.push(request.url());
  });
  await page.addInitScript(version => localStorage.setItem('cs-seen-ver', version), APP_VERSION);
  const noOverflow = async label => {
    const overflow = await page.evaluate(() => Math.max(0, document.documentElement.scrollWidth - innerWidth));
    if (overflow > 1) fail(`${viewport.name} ${label} horizontal overflow`, overflow);
  };
  const gateLabel = async label => {
    await page.waitForSelector('.comingsoon .cs-box .label');
    const text = (await page.locator('.cs-box .label').textContent())?.trim();
    if (text !== `${label} · Under construction`) fail(`${label} gate label`, text);
    await noOverflow(`${label} gate`);
    return text;
  };
  const record = { viewport: viewport.name };

  // Navigation pills and Explore menu tags.
  await page.goto(prod('/'), { waitUntil: 'networkidle' });
  record.learnPill = (
    await page.locator('.topbar.mainbar .nav > [data-go="socrates"] .nav-availability').textContent()
  )?.trim();
  record.learnAria = await page.locator('.topbar.mainbar .nav > [data-go="socrates"]').getAttribute('aria-description');
  record.neuroPills = await page.locator('[data-go="neuro"] .nav-availability').count();
  if (record.learnPill !== 'In review' || record.learnAria !== 'Under construction' || record.neuroPills !== 0)
    fail('navigation availability pills', record);
  await page.click('[data-menu="explore"]');
  record.exploreTags = await page.locator('#explore-panel .menuitem .mi-soon').allTextContents();
  if (
    JSON.stringify(record.exploreTags.map(t => t.trim())) !==
    JSON.stringify(['Under construction', 'Under construction'])
  )
    fail('Explore menu tags', record.exploreTags);
  await page.keyboard.press('Escape');

  // Closed courses from the navigation.
  await page.click('.topbar.mainbar .nav > [data-go="socrates"]');
  await page.waitForURL(url => url.pathname === '/learn');
  record.learnFromNav = await gateLabel('Learn to Learn');
  await page.goto(prod('/'), { waitUntil: 'networkidle' });
  for (const key of ['anatomy', 'reference']) {
    await page.goto(prod('/'), { waitUntil: 'networkidle' });
    await page.click('[data-menu="explore"]');
    await page.click(`#explore-panel [data-go="${key}"]`);
    record[key + 'FromMenu'] = await gateLabel(CLOSED[key].label);
  }
  // The lab is open: Explore opens its home, never a gate.
  await page.goto(prod('/'), { waitUntil: 'networkidle' });
  await page.click('[data-menu="explore"]');
  await page.click('#explore-panel [data-go="lab"]');
  await page.waitForURL(url => url.pathname === '/lab');
  await page.waitForSelector('.cps-routes [data-route="I"]');
  await page.waitForSelector('.cps-routes [data-route="II"]');
  if (await page.locator('main.comingsoon').count()) fail('lab shows a gate', 'comingsoon');
  record.labOpen = true;
  // Neuroengineering is open: the navigation opens its home, never a gate.
  await page.goto(prod('/'), { waitUntil: 'networkidle' });
  await page.evaluate(() => document.querySelector('[data-go="neuro"]')?.click());
  await page.waitForURL(url => url.pathname === '/neuro');
  await page.waitForTimeout(500);
  if (await page.locator('main.comingsoon').count()) fail('neuro shows a gate', 'comingsoon');
  record.neuroOpen = true;

  // Closed courses from direct and deep links.
  record.deepLinks = {};
  for (const [key, course] of Object.entries(CLOSED)) {
    await page.goto(prod('/' + course.path), { waitUntil: 'networkidle' });
    await gateLabel(course.label);
    await page.goto(prod('/' + course.path + '?' + course.deep), { waitUntil: 'networkidle' });
    record.deepLinks[key] = await gateLabel(course.label);
    const buttons = await page.locator('.cs-box .endbtns button').allTextContents();
    if (buttons.length !== 2) fail(`${course.label} gate exits`, buttons);
    // A deep link carries a lesson/unit context; the gate must not grow a related-lessons aside.
    const asides = await page.locator('main.comingsoon .connect-context').count();
    if (asides !== 0) fail(`${course.label} gate shows related-lesson discovery`, asides);
    // Signed out, the gate offers an invited reviewer a way to sign in (supabase/README.md).
    const reviewer = (await page.locator('[data-preview-note]:not([hidden]) button').allTextContents()).join('');
    if (!reviewer.includes(`Reviewing ${course.label}? Sign in with your invited email.`))
      fail(`${course.label} gate reviewer sign-in`, reviewer);
  }
  await page.click('#cs-prac');
  await page.waitForURL(url => url.pathname === '/practice');
  await page.waitForSelector('.cshift-hub', { timeout: 15000 });
  record.gateClinicalExit = (await page.locator('.cshift-hub h1').textContent())?.trim();
  if (!record.gateClinicalExit) fail('gate Clinical scenarios exit', record.gateClinicalExit);

  // Academy catalog, Today, lesson discovery and offline downloads.
  await page.goto(prod('/academy'), { waitUntil: 'networkidle' });
  await page.waitForSelector('.academy-catalog');
  record.catalogStatuses = (await page.locator('.academy-catalog .academy-status').allTextContents()).map(t =>
    t.trim()
  );
  record.catalogActions = (await page.locator('.academy-course-bottom a').allTextContents()).map(t =>
    t.replace(/\s*→\s*$/, '').trim()
  );
  if (
    JSON.stringify(record.catalogStatuses) !==
      JSON.stringify(['Under construction', 'Under construction', 'Under construction']) ||
    record.catalogActions.filter(t => t === 'View course status').length !== 3
  )
    fail('Academy catalog', { statuses: record.catalogStatuses, actions: record.catalogActions });
  await noOverflow('Academy catalog');
  await page.click('.academy-catalog h2 a[data-course="anatomy"]');
  record.anatomyFromCatalog = await gateLabel('Anatomy & Physiology');

  await page.goto(prod('/academy?view=today'), { waitUntil: 'networkidle' });
  await page.waitForSelector('.academy-priorities');
  record.todayDisabled = await page
    .locator('.academy-priorities input[data-track]:disabled')
    .evaluateAll(nodes => nodes.map(n => n.dataset.track));
  record.todayEnabled = await page
    .locator('.academy-priorities input[data-track]:not(:disabled)')
    .evaluateAll(nodes => nodes.map(n => n.dataset.track));
  if (
    JSON.stringify([...record.todayDisabled].sort()) !== JSON.stringify(Object.keys(CLOSED).sort()) ||
    JSON.stringify([...record.todayEnabled].sort()) !== JSON.stringify([...OPEN].sort())
  )
    fail('Academy Today priorities', { disabled: record.todayDisabled, enabled: record.todayEnabled });
  record.todayClosedResumeLinks = await page
    .locator('#academy-recorded ~ details a[data-resume]')
    .evaluateAll(nodes => nodes.map(n => n.dataset.resume).filter(id => !OPEN.includes(id)));
  if (record.todayClosedResumeLinks.length)
    fail('Academy Today resume links into closed courses', record.todayClosedResumeLinks);
  await noOverflow('Academy Today');

  // Lesson discovery lists only open courses: a closed course is neither a result, a link nor a filter.
  await page.goto(prod('/academy?view=curriculum&scope=drafts'), { waitUntil: 'networkidle' });
  await page.waitForSelector('#connect-track');
  record.discoveryCourses = await page
    .locator('[data-connect-course]')
    .evaluateAll(nodes => [...new Set(nodes.map(n => n.dataset.connectCourse))].sort());
  record.discoveryFilters = await page
    .locator('#connect-track option[value]:not([value=""])')
    .evaluateAll(nodes => nodes.map(n => n.value).sort());
  if (
    !record.discoveryCourses.length ||
    record.discoveryCourses.some(id => !OPEN.includes(id)) ||
    JSON.stringify(record.discoveryFilters) !== JSON.stringify([...OPEN].sort())
  )
    fail('lesson discovery lists closed courses', {
      courses: record.discoveryCourses,
      filters: record.discoveryFilters,
    });
  await page.goto(prod('/academy?view=curriculum&track=anatomy&scope=drafts'), { waitUntil: 'networkidle' });
  await page.waitForSelector('#connect-track');
  record.discoveryClosedDirect = await page.locator('.academy-course').count();
  if (record.discoveryClosedDirect !== 0) fail('lesson discovery by closed course', record.discoveryClosedDirect);

  await page.goto(prod('/academy?view=storage'), { waitUntil: 'networkidle' });
  await page.waitForSelector('#offline-catalog .offline-course h3, #offline-catalog p', { timeout: 15000 });
  record.downloads = (await page.locator('#offline-catalog .offline-course h3').allTextContents()).map(t => t.trim());
  if (
    JSON.stringify(record.downloads) !==
    JSON.stringify(['MCAT preparation', 'DAT preparation', 'Clinical Scenarios', 'Neuroengineering'])
  )
    fail('offline download catalog', record.downloads);
  await noOverflow('Study backups & offline downloads');

  // Open courses stay open; the version badge shows the local build. The homepage's clinical
  // button must change the URL to /practice before Clinical Shift renders (it bails otherwise).
  await page.goto(prod('/'), { waitUntil: 'networkidle' });
  await page.click('#m-cases');
  await page.waitForURL(url => url.pathname === '/practice');
  await page.waitForSelector('.cshift-hub', { timeout: 15000 });
  record.homeClinicalButton = (await page.locator('.cshift-hub h1').textContent())?.trim();
  if (!record.homeClinicalButton) fail('homepage clinical button', record.homeClinicalButton);
  await page.goto(prod('/practice'), { waitUntil: 'networkidle' });
  await page.waitForSelector('.cshift-hub');
  record.clinicalHeading = (await page.locator('.cshift-hub h1').textContent())?.trim();
  await page.goto(prod('/practice?view=content'), { waitUntil: 'networkidle' });
  await page.waitForSelector('.cshift-content-register');
  record.clinicalMedicineLinks = await page.locator('.cshift-content-register a[href^="/medicine"]').count();
  if (record.clinicalMedicineLinks !== 0)
    fail('Clinical content register links into Medicine', record.clinicalMedicineLinks);
  await page.goto(prod('/mcat'), { waitUntil: 'networkidle' });
  await page.waitForSelector('main');
  record.mcatGated = await page.locator('.comingsoon').count();
  record.mcatHeading = (await page.locator('main h1').first().textContent())?.trim();
  record.version = (await page.locator('button.ver').first().textContent())?.trim();
  if (!record.clinicalHeading || record.mcatGated !== 0 || !record.mcatHeading || record.version !== `v${APP_VERSION}`)
    fail('open courses', record);

  // Everything above ran under production gating: no closed-course module may have loaded.
  const leaked = [...closedAssets];
  if (leaked.length) fail(`${viewport.name} closed-course assets were requested`, leaked);

  // Localhost without the flag still previews a closed course for development.
  if (/^(localhost|127\.0\.0\.1|\[::1\])$/.test(base.hostname)) {
    await page.goto(new URL('/anatomy', base).href, { waitUntil: 'networkidle' });
    await page.waitForSelector('main');
    record.localPreviewGated = await page.locator('.comingsoon').count();
    if (record.localPreviewGated !== 0) fail('localhost development preview', record.localPreviewGated);
  }
  if (errors.length) fail(`${viewport.name} page errors`, errors);
  results.push(record);
  await context.close();
}

await browser.close();
console.log(JSON.stringify(results, null, 2));
