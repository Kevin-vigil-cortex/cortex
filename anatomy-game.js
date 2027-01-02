/* Anatomy — "Click the body": a mixed game over the atlas pictures.
   Three kinds of question share one round of twelve:
     find  "Click the left ventricle."        name a part, the learner clicks it
     name  "What's this?"                     a part lights up, the learner names it
     job   "Click the chamber that pumps…"    a physiology clue, the learner clicks the part
   A wrong first answer names what was clicked and allows one more try for half the points.
   Uses VIEWS, VIEW_BONES, BONE_META, figEl and friends from anatomy.js, which loads first. */
const AnatomyGame = (() => {
  'use strict';
  const KEY = 'cs-anat-game-v1';
  const ROUND = 12,
    PER_PICTURE = 3,
    FULL = 100,
    SECOND_TRY = 50,
    STREAK_BONUS = 10,
    STREAK_CAP = 5,
    MISSED_LIMIT = 300;
  const KINDS = {
    find: { label: 'Click it' },
    name: { label: 'What’s this?' },
    job: { label: 'What does it do?' },
  };
  const SCOPES = {
    mix: { label: 'Whole body', desc: 'Bones, muscles and organs, mixed.', views: () => Object.keys(VIEWS) },
    organs: { label: 'Organs', desc: 'Heart, brain, lungs, kidney, eye, ear and neuron.', system: 'organs' },
    skeletal: { label: 'Bones', desc: 'The skeleton, skull, spine, hand and foot.', system: 'skeletal' },
    muscular: { label: 'Muscles', desc: 'The muscles under the skin, front and back.', system: 'muscular' },
  };
  const isObject = value => value && typeof value === 'object' && !Array.isArray(value);
  const count = value => Number.isInteger(value) && value >= 0;
  const SAVED = StudyStorage.read(KEY, { best: {}, played: 0, missed: {} });
  const validSaved = value =>
    isObject(value) &&
    isObject(value.best) &&
    isObject(value.missed) &&
    count(value.played) &&
    Object.values(value.best).every(b => isObject(b) && count(b.points) && count(b.right) && count(b.total)) &&
    Object.values(value.missed).every(count);
  if (!validSaved(SAVED)) StudyStorage.sessionFailed();
  StudyStorage.watch(KEY, () => SAVED);

  let clues = null,
    game = null;

  const scopeViews = scope => {
    if (Object.hasOwn(VIEWS, scope)) return [scope];
    const entry = Object.hasOwn(SCOPES, scope) ? SCOPES[scope] : null;
    return entry ? (entry.views ? entry.views() : SYSTEMS[entry.system].regions) : [];
  };
  const scopeLabel = scope => SCOPES[scope]?.label || VIEWS[scope]?.label || '';
  const stars = (right, total) => (right >= total * 0.9 ? 3 : right >= total * 0.7 ? 2 : right >= total * 0.5 ? 1 : 0);
  const starText = n => '★'.repeat(n) + '☆'.repeat(3 - n);
  const metaFor = ({ view, id }) => BONE_VIEW_META[view]?.[id] || BONE_META[id];
  const missedKey = q => `${q.view}:${q.id}`;

  async function load() {
    await loadBones();
    if (clues) return;
    const response = await fetch('data/anatomy-game.json?v=1');
    if (!response.ok) throw new Error('The game clues did not download');
    const data = await response.json();
    if (!isObject(data?.clues)) throw new Error('The game clues are invalid');
    clues = data.clues;
  }

  /* ---------- building a round ---------- */
  function kindFor(view, id, turn) {
    const kinds = clues?.[view]?.[id] ? ['find', 'name', 'job'] : ['find', 'name'];
    return kinds[turn % kinds.length];
  }
  function question(view, id, kind) {
    const q = { view, id, kind };
    if (kind === 'name') q.options = options(view, id);
    return q;
  }
  // A structure the highlighted part also belongs to is a true name for it, so it is never a wrong option.
  function options(view, id) {
    const also = VIEWS[view].hotspots.filter(h => h.id === id).flatMap(h => (h.also || '').split(' '));
    const others = VIEW_BONES[view].filter(x => x !== id && !also.includes(x) && BONE_META[x]);
    return shuffle([id, ...shuffle(others).slice(0, 3)]);
  }
  function round(scope, only) {
    if (only?.length) return only.map(q => question(q.view, q.id, q.kind));
    const views = shuffle(scopeViews(scope));
    const pool = Object.fromEntries(views.map(view => [view, shuffle(VIEW_BONES[view].filter(id => BONE_META[id]))]));
    // Structures missed before come up first in their own picture.
    for (const view of views)
      pool[view].sort((a, b) => (SAVED.missed[`${view}:${b}`] ? 1 : 0) - (SAVED.missed[`${view}:${a}`] ? 1 : 0));
    const picked = [];
    while (picked.length < ROUND && views.some(view => pool[view].length))
      for (const view of views) {
        const group = pool[view].splice(0, Math.min(PER_PICTURE, ROUND - picked.length));
        group.forEach(id => picked.push(question(view, id, kindFor(view, id, picked.length))));
      }
    return picked;
  }

  /* ---------- judging (no DOM) ---------- */
  const isHit = (q, id, also) => id === q.id || (also || '').split(' ').includes(q.id);
  function award(state, hit) {
    const firstTry = state.tries === 0;
    if (!hit) {
      state.streak = 0;
      return 0;
    }
    if (!firstTry) return SECOND_TRY;
    state.streak++;
    state.bestStreak = Math.max(state.bestStreak, state.streak);
    return FULL + STREAK_BONUS * Math.min(state.streak - 1, STREAK_CAP);
  }
  function remember(q, firstTry) {
    const key = missedKey(q);
    if (!firstTry) {
      if (key in SAVED.missed || Object.keys(SAVED.missed).length < MISSED_LIMIT)
        SAVED.missed[key] = (SAVED.missed[key] || 0) + 1;
    } else if (SAVED.missed[key] > 1) SAVED.missed[key]--;
    else delete SAVED.missed[key];
  }

  /* ---------- playing ---------- */
  function url(scope) {
    const next = new URL(sectionUrl('anatomy'), location.origin);
    next.searchParams.set('game', scope);
    if (next.pathname + next.search !== location.pathname + location.search)
      history.pushState({}, '', next.pathname + next.search);
  }
  function start(scope, only) {
    if (StudyStorage.paused || !scopeViews(scope).length) return false;
    // figEl and the atlas helpers read `anat`; a game never shows hover names, which would give answers away.
    anat = { mode: 'game', view: null, queue: [] };
    game = {
      scope,
      questions: round(scope, only),
      index: 0,
      tries: 0,
      points: 0,
      streak: 0,
      bestStreak: 0,
      results: [],
      replay: !!only?.length,
    };
    url(scope);
    show();
    return true;
  }
  const current = () => game.questions[game.index];
  function promptText(q) {
    const name = metaFor(q).name;
    if (q.kind === 'find') return `Click here: <b>${esc(name)}</b>`;
    if (q.kind === 'job') return esc(clues[q.view][q.id]);
    return 'What’s this?';
  }
  function show() {
    const q = current(),
      view = VIEWS[q.view];
    anat.view = q.view;
    game.tries = 0;
    const root = el(`<div>
      <header class="topbar">
        <div class="side"><button class="backbtn" id="back">&larr; Back</button></div>
        <div class="center"><span class="topstat">${esc(scopeLabel(game.scope)).toUpperCase()} &middot; ${game.index + 1}/${game.questions.length}</span></div>
        <div class="side right"><span class="topstat" id="ag-points">${game.points} PTS</span></div>
      </header>
      <main class="anat-stage ag-stage">
        <div class="ag-progress" aria-hidden="true">${game.questions
          .map((_, i) => {
            const r = game.results[i];
            return `<i class="${r ? (r.first ? 'good' : r.hit ? 'half' : 'bad') : i === game.index ? 'now' : ''}"></i>`;
          })
          .join('')}</div>
        <div class="anat-prompt" id="prompt" tabindex="-1">
          <span class="anat-sub">${esc(KINDS[q.kind].label)} &middot; ${esc(view.label)}<span id="ag-streak">${streakText()}</span></span>
          <span class="anat-q">${promptText(q)}</span>
        </div>
        <p class="ag-status" id="ag-status" role="status"></p>
        <div class="anat-figure is-image">${figEl(view, true)}</div>
        <div class="anat-foot" id="foot"></div>
        <p class="anat-modehint">${esc(view.note)}<span class="anat-pinch"> Pinch to zoom in on small parts.</span></p>
        <p class="anat-credit">${creditEl(view)}</p>
      </main>
    </div>`);
    root.querySelector('#back').addEventListener('click', anatHome);
    root.querySelectorAll('#fig .bone').forEach((shape, i) => {
      shape.setAttribute('aria-label', `Region ${i + 1}`);
      if (q.kind === 'name') {
        if (shape.dataset.bone === q.id) shape.classList.add('target');
        else shape.classList.add('dim');
        return;
      }
      shape.setAttribute('tabindex', '0');
      shape.setAttribute('role', 'button');
      const pick = () => answer(shape.dataset.bone, shape.dataset.also);
      shape.addEventListener('click', pick);
      shape.addEventListener('keydown', event => {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        pick();
      });
    });
    if (q.kind === 'name') {
      const foot = root.querySelector('#foot');
      foot.innerHTML = `<div class="anat-opts">${q.options
        .map(
          (id, i) =>
            `<button class="opt" data-pick="${esc(id)}"><span class="key">${'ABCD'[i]}</span><span>${esc(metaFor({ view: q.view, id }).name)}</span></button>`
        )
        .join('')}</div>`;
      foot
        .querySelectorAll('.opt')
        .forEach(button => button.addEventListener('click', () => answer(button.dataset.pick)));
    }
    setView(root);
    document.getElementById('prompt').focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: 'instant' });
  }
  const streakText = () => (game.streak > 1 ? ` · ${game.streak} in a row` : '');

  function answer(id, also) {
    if (!game || StudyStorage.paused || !id || game.results[game.index]) return;
    const q = current(),
      hit = isHit(q, id, also);
    const earned = award(game, hit);
    if (!hit && game.tries === 0) {
      game.tries = 1;
      markWrong(id);
      document.getElementById('ag-streak').textContent = '';
      document.getElementById('ag-status').textContent =
        q.kind === 'name'
          ? `Not the ${metaFor({ view: q.view, id }).name}. Try once more.`
          : `That is the ${metaFor({ view: q.view, id }).name}. Try once more.`;
      return;
    }
    const first = hit && game.tries === 0;
    game.points += earned;
    game.results[game.index] = { hit, first };
    remember(q, first);
    if (!StudyStorage.write(KEY, SAVED)) return;
    settle(q, hit, first, earned, hit ? null : id);
  }
  function markWrong(id) {
    if (current().kind === 'name') {
      const button = [...document.querySelectorAll('#foot .opt')].find(b => b.dataset.pick === id);
      if (button) {
        button.disabled = true;
        button.classList.add('wrong');
      }
    } else boneEls(id).forEach(shape => shape.classList.add('wrong'));
  }
  function settle(q, hit, first, earned, wrongId) {
    if (wrongId) markWrong(wrongId);
    document.querySelectorAll('#fig .bone').forEach(shape => shape.classList.remove('dim', 'target'));
    boneEls(q.id).forEach(shape => {
      shape.classList.remove('wrong');
      shape.classList.add('correct');
    });
    document.querySelectorAll('#foot .opt').forEach(button => {
      button.disabled = true;
      if (button.dataset.pick === q.id) button.classList.add('correct');
    });
    const meta = metaFor(q),
      last = game.index + 1 >= game.questions.length;
    document.getElementById('ag-points').textContent = `${game.points} PTS`;
    document.getElementById('ag-streak').textContent = streakText();
    document.getElementById('ag-status').textContent = '';
    document.getElementById('foot').insertAdjacentHTML(
      'beforeend',
      `<div class="anat-verdict ${hit ? 'good' : 'bad'}">
        <span class="v-tag">${hit ? (first ? `CORRECT +${earned}` : `GOT IT +${earned}`) : 'HERE IT IS'}</span>
        <span class="v-name">${esc(meta.name)}</span>
        <span class="v-pearl">${esc(meta.blurb || '')}</span>
        <button class="btn btn-solid" id="anext">${last ? 'See your score' : 'Next'} &rarr;</button>
      </div>`
    );
    const next = document.getElementById('anext');
    next.addEventListener('click', advance);
    next.focus({ preventScroll: true });
    next.scrollIntoView({ block: 'nearest' });
  }
  function advance() {
    if (!game || !game.results[game.index]) return;
    if (game.index + 1 < game.questions.length) {
      game.index++;
      show();
    } else finish();
  }
  function finish() {
    if (StudyStorage.paused) return;
    const total = game.questions.length,
      right = game.results.filter(r => r.first).length,
      missed = game.questions.filter((_, i) => !game.results[i].first),
      previous = SAVED.best[game.scope];
    let record = false;
    // Replaying only the missed parts is practice; it is not comparable with a full round.
    if (!game.replay) {
      SAVED.played++;
      if (!previous || game.points > previous.points) {
        record = !!previous;
        SAVED.best[game.scope] = { points: game.points, right, total, at: Date.now() };
      }
      if (!StudyStorage.write(KEY, SAVED)) return;
    }
    const earned = stars(right, total);
    const root = el('<div></div>');
    root.appendChild(topbar('anatomy'));
    const main = el(`<main class="anat-stage ag-stage">
      <div class="anat-results">
        <span class="label">${esc(scopeLabel(game.scope))}${game.replay ? ' · missed parts' : ''}</span>
        <h1 class="ag-stars" aria-label="${earned} of 3 stars">${starText(earned)}</h1>
        <div class="score">${game.points}<span class="of"> points</span></div>
        <div class="anat-pct">${right} of ${total} right on the first try &middot; best run ${game.bestStreak} in a row${record ? ' · new best' : ''}</div>
        <div class="endbtns">
          ${missed.length ? `<button class="btn btn-solid" id="ag-missed">Practice the ${missed.length} you missed</button>` : ''}
          <button class="btn${missed.length ? '' : ' btn-solid'}" id="ag-again">Play again</button>
          <button class="btn" id="ag-home">All of Anatomy &amp; Physiology</button>
        </div>
      </div>
      ${
        missed.length
          ? `<section class="ag-review"><h2>Look again at these</h2><ul>${missed
              .map(
                q =>
                  `<li><b>${esc(metaFor(q).name)}</b><span>${esc(VIEWS[q.view].label)}</span><p>${esc(metaFor(q).blurb || '')}</p></li>`
              )
              .join('')}</ul></section>`
          : ''
      }
    </main>`);
    main.querySelector('#ag-missed')?.addEventListener('click', () => start(game.scope, missed));
    main.querySelector('#ag-again').addEventListener('click', () => start(game.scope));
    main.querySelector('#ag-home').addEventListener('click', anatHome);
    root.appendChild(main);
    setView(root);
  }

  /* ---------- the card on the Anatomy page ---------- */
  function home(disabled) {
    const card = el(`<section class="ag-home" aria-labelledby="ag-title">
      <div class="ag-home-copy"><span class="label">Game</span><h2 id="ag-title">Click the body.</h2>
        <p>Click here. What’s this? What does it do? Twelve quick questions on real pictures, with a second try when you miss. Parts you missed before come back first.</p></div>
      <div class="ag-scopes">${Object.entries(SCOPES)
        .map(([id, scope]) => {
          const best = SAVED.best?.[id];
          return `<button class="ag-scope" data-game="${id}" ${disabled ? 'disabled' : ''}><strong>${esc(scope.label)}</strong><span>${esc(scope.desc)}</span><small>${best ? `${starText(stars(best.right, best.total))} Best ${best.points}` : 'Play'}</small></button>`;
        })
        .join('')}</div>
    </section>`);
    card.querySelectorAll('[data-game]').forEach(button =>
      button.addEventListener('click', async () => {
        const visit = window.startVisit?.();
        button.disabled = true;
        try {
          await load();
        } catch {
          button.disabled = false;
          button.querySelector('small').textContent = 'Did not download. Try again';
          return;
        }
        if (!visit?.left()) start(button.dataset.game);
      })
    );
    return card;
  }
  async function fromUrl() {
    const scope = new URLSearchParams(location.search).get('game');
    if (!scope || !scopeViews(scope).length) return false;
    const requested = location.pathname + location.search;
    await load();
    if (location.pathname + location.search !== requested) return true;
    return start(scope);
  }
  return Object.freeze({
    home,
    fromUrl,
    load,
    start,
    round,
    options,
    isHit,
    award,
    stars,
    scopeViews,
    KINDS,
    SCOPES,
    KEY,
  });
})();
