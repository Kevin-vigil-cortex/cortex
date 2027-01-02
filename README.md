# Cortex Medical Academy

Free, browser-based study tracks for pre-meds, medical students and people learning
neuroengineering. Live at **https://cortexmedical.academy**.

MCAT preparation is free with no account. Progress is saved in the browser; an optional
account (email with a password, or Google once it is switched on) syncs it across devices. Availability is not an
accreditation, a clinical qualification or a demonstrated learning outcome: independent
subject review and learner pilots are still pending, and the content is not a substitute
for official AAMC materials or clinical judgment.

## Study paths

| Path | Route | Scope |
| --- | --- | --- |
| MCAT | `/mcat` | 45 lessons across 15 chapters, coverage mapping, passage coaching, quantitative practice, weekly planning, concept repair, a 230-question rehearsal |
| DAT | `/dat` | Timed science drills (216 items), six perceptual-ability generators, three reading-comprehension passages (50 questions), quantitative reasoning with the exam calculator, the first 21 lessons (all of Biology, one for each other section) and a coverage map of the 37 outline areas |
| Learn to Learn | `/learn` | General, Business and Medical learning-method courses |
| Clinical Scenarios | `/practice` | 87 Clinical Shift patients across 26 rotations, three longitudinal patient timelines, and a separately labeled classic bank of 2,600 cases in 26 specialties |
| Anatomy & Physiology | `/anatomy` | A click-the-body game, a 16-picture atlas and 25 lessons (12 on location and regions, 13 on physiology) |
| Medicine | `/medicine` | For medical students: 40 lessons, 20 synthetic ECG patterns, an 81-step path through drug, microbe and lab cards |
| Neuroengineering | `/neuro` | 35 units in 7 modules, 65 checked coding exercises (12 for people new to Python, 14 in NumPy), 45 decision labs, 6 projects |
| Alzheimer's Histology Lab | `/lab` | Two guided CPS I and CPS II silver stain tutorials, a virtual microscope and six illustrated comparisons based on Velasco (1992) |

Every track is open on the public site. Setting `available: false` in `academy.js` closes one: its
route then shows an Under construction page in production and opens only on localhost for development.
Course copies downloaded for offline study before a course closed keep working; the public download
list simply stops offering closed courses. An invited reviewer can open a closed course on the live
site by signing in with an email Kevin has granted in Supabase (`preview_access`, see
`supabase/README.md`); the course's files are public either way, so this controls what the site
shows, not what is published. Tests close courses on purpose to keep this working
(`scripts/fixtures/close-courses.cjs`).

The Academy catalog at `/academy` describes audiences, prerequisites and review status,
and connects the tracks through Academy Today, lesson discovery and a private portfolio.
Retired class-specific courses (UTSA Genetics, CCMA, Cognitive Psychology) redirect to the
catalog; their saved learner records stay readable and exportable.

## How it is built

Plain HTML, CSS, JavaScript and JSON. There is no framework, bundler or build step:
`index.html` loads classic `<script>` files that share one global scope, and each study
track is lazy-loaded on first visit through the `SECTION_SCRIPTS` table in `app.js`.

```
index.html            entry; loads the shell scripts below with ?v= cache-busting
app.js                shell: routing, navigation, storage helpers, section loader
changelog.js          release notes shown in "What's New"
auth.js, auth-progress.js, study-storage.js, study-backup.js
                      optional accounts, guest/account workspaces, cloud sync, backups
academy*.js           catalog, Today planner, curriculum links, portfolio, storage view
mcat*.js              MCAT course, coaching, rehearsal, repair and item-quality tools
clinical-*.js         Clinical Shift and longitudinal patient timelines
anatomy.js, anatomy-game.js, reference.js, ekg.js, ecg-engine.js, performance-drugs.js
                      Anatomy and Medicine tracks
neuro*.js, code-evaluator.js, python-runtime*.js
                      Neuroengineering track (Python runs in a Pyodide worker)
socrates.js           Learn to Learn
lab-cps*.js, lab-3d/cps-*.js, assets/lab/cps-atlas/
                      Alzheimer's Histology Lab (guided steps, 3D bench and 2D alternative,
                      illustrated atlas, microscope challenges and field notes)
offline*.js           service worker and downloadable course packs (offline-manifest.json)
styles.css + *.css    styling; one stylesheet per feature area
data/                 all course content and question banks (JSON; stable item ids)
content/              authoring contracts, review queues and correction records
assets/               figures, media, vendored supabase-js (credits in assets/CREDITS.md)
netlify/, _redirects, _headers
                      hosting rules: SPA fallback, retired-route redirects, cache policy,
                      per-path share pages
og/                   share cards, one per main area (scripts/generate-social-cards.mjs)
iphone-support.html, iphone-privacy.html
                      help and privacy pages of the iPhone app; the App Store listing links to
                      them, and the app carries the same two files
scripts/              tests, content checks, generators and dev tooling (scripts/README.md)
supabase/             database schema and sync notes
```

`*-engine.js` and `*-core.js` files are pure logic with a UMD wrapper so the unit tests can
`require` them; the matching UI modules only run in the browser. Saved work lives in
`localStorage` under `cs-*` keys, guarded by `study-storage.js` (stale-write refusal, draft
retention, recovery downloads).

### Alzheimer's Histology Lab

The lab at `/lab` offers two guided copper–peroxide–silver tutorials, CPS I and CPS II.
The route names are `/lab?view=cps-i` and `/lab?view=cps-ii`. Older lab addresses show the
tutorial selector. The two nine-step sequences in `lab-cps-steps.js` follow the course outline
and Velasco (1992), p. 456. The shell in `lab-cps.js` stores separate progress and field notes
under `cs-lab-cps-v1`. The earlier silver simulator was removed in December 2026 (its code is
in git history); saved `cs-lab-state-v1` records are kept, and stay in study backups, but nothing reads
them. `data/lab/` and `assets/lab/reference/` hold its written content and tissue photographs, which no
page loads at present.

The optional 3D scene in `lab-3d/cps-bench.js` uses the vendored Three.js import map. An
interactive 2D view and keyboard controls cover every placement. `lab-3d/cps-field.js`
draws illustrative fields for the development exercise and `lab-cps-hunt.js`. Contrast settings
are teaching cues on a simulated slide. `lab-cps-atlas.js` shows six original Cortex teaching
illustrations based on Velasco’s findings, with interactive markers and a stain switch for
the matched views in Figure 5. Rebuild the pairs with `node scripts/cps-plates/render.mjs`.
See [artwork and citation notes](assets/lab/cps-atlas/ATTRIBUTION.md). Run `node scripts/run-browser-tests.mjs smoke-lab`
to exercise the guided lab. The lab has no offline pack.

## Development

Requirements: Node 20+, Python 3.11+. Optional: `shapely` for `build-hand-hotspots.py`,
`npx playwright install chromium` for the browser suites and the share cards.

```sh
npm ci                 # jsdom, Playwright, ESLint, Prettier
npm run serve          # http://127.0.0.1:8765 with production routing (or double-click start.command)
npm test               # unit and integration suites (node --test)
npm run check          # generated files are current; content banks are consistent
npm run lint           # ESLint
npm run format         # Prettier (JavaScript only; CSS and content are hand-formatted)
npm run test:browser   # Playwright journeys against a throwaway local server
npm run verify         # lint + format check + test + check
```

After editing any runtime file, bump its cache-bust number and rebuild the offline
inventory, then commit both:

```sh
python3 scripts/bump-cache.py app.js styles.css
python3 scripts/build-offline-manifest.py
```

Hosting must serve `index.html` for application routes; `_redirects` defines the Netlify
fallback and `scripts/serve.py` mirrors it locally.

## Content

Course JSON, correction records and review queues keep stable item and revision ids so
learner records survive content updates. Authoring contracts live in `content/`; image
sources and licenses in `assets/CREDITS.md`. Draft material does not inherit sign-off from
a release.

Study backups and downloaded course packs are managed at `/academy?view=storage`. The
Python runtime for Neuroengineering exercises is an external dependency. Browser storage
is not an encrypted vault: anyone with access to the browser profile can read its work.

## Accounts and database

Supabase is optional. `supabase/schema.sql` is the entire schema: one `progress` row per
user, protected by row-level security. `auth-progress.js` keeps guest and account
workspaces separate, journals every workspace switch, and uses the observed cloud revision
for conditional updates, so conflicting edits pause for a choice instead of overwriting.
See `supabase/README.md` for setup and checks.

## Deployment

Netlify deploys `main` to https://cortexmedical.academy. Pushing to `main` ships.
`netlify.toml` pins the configuration: the repository root is the publish directory, there
is no build step, and the dependency install is a no-op (the root package.json is developer
tooling only). `_headers` sets long-lived caching for `?v=`-busted scripts and
`netlify/edge-functions/practice-og.js` rewrites social-card metadata for `/practice`.
Every other main area has a share page (`mcat.html`, `neuro.html`, …) that `_redirects`
serves at its path, so a shared link previews that area's own card from `og/`.

### Safeguards

The sign-in session is kept in browser storage, so the rule is that nothing but our own
script files ever runs on a page.

- `_headers` sends a Content-Security-Policy on every path: no inline or evaluated scripts,
  no outside hosts except the Supabase project and the pinned Pyodide folder. If the import
  map in `index.html`, the Supabase project in `auth.js` or the Pyodide version in
  `python-runtime-worker.js` changes, the policy line has to change with it.
- Nothing from another host is served under this site's address. The visitor counter goes
  through `netlify/edge-functions/visit-counter.js`, which returns only a checked number.
  Do not add a `_redirects` rule that proxies to another host.
- `scripts/test-security.cjs` (part of `npm test`) fails when any of the above drifts, when
  a database policy opens to signed-out visitors, or when something shaped like a secret key
  is committed. `scripts/serve.py` sends the same headers, so the browser suites run under
  the policy.
- Use `addEventListener`, never `onclick="…"` in markup: the policy blocks inline handlers.
- `/.well-known/security.txt` tells people where to report a problem. Renew its `Expires`
  date once a year.

No test here can see settings that live in dashboards. `main` ships to every learner, so
whoever can push to it, or sign in to the hosting, database or domain accounts, can change
what their browsers run:

- Two-step sign-in on every account that can reach the site: both GitHub accounts, Netlify,
  Supabase, the domain registrar and the support mailbox.
- A GitHub ruleset on `main` ("Protect main") that blocks force pushes and deletion. Changes
  still go through a pull request and its Netlify preview; that part is practice, not
  something the ruleset enforces.
- GitHub secret scanning with push protection, so a pasted key is refused before it is public.
- DNS that lets only Google Workspace send email for the domain (SPF
  `include:_spf.google.com`, a DKIM record at `google._domainkey`, and DMARC `p=reject`). Read "Email sender" in `supabase/README.md` before changing how the site
  sends mail.
- The Supabase sign-in and database settings listed in `supabase/README.md`.

## Release recovery

Keep the exact source and reviewed study backups. Do not downgrade a workspace containing
newer NeuroCode records to unmodified 2.0.0-beta.2 (its old Check handler could replace
saved code with a pass flag); use a compatible candidate or a forward repair. Before
restoring data, retain both the incident copy and the reviewed replacement, and never
clear storage as a rollback shortcut.

Contact: kevin@cortexmedical.academy
