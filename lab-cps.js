// Guided copper–peroxide–silver tutorials. Keep the older lab's records in their own store.
// The section router calls renderLabEntry for direct visits and browser Back/Forward.
(() => {
  const KEY = 'cs-lab-cps-v1';
  const routes = ['I', 'II'];
  const source = 'Manuel E. Velasco · Modern Pathology 5(4), 455–463 (1992)';
  const caption = 'Simulated fields based on Manuel E. Velasco (1992), Figs. 2, 4 and 5.';
  const icons = {
    next: 'M4 12h16m-7-7 7 7-7 7',
    back: 'M20 12H4m7-7-7 7 7 7',
    note: 'M6 3h13v18H6zM3 7h5M3 12h5M3 17h5M11 8h5m-5 4h5',
    atlas: 'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16M15 5v16',
    clock: 'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18m0 4v5l3 2',
    ok: 'M4 12l5 5L20 6',
    x: 'M6 6l12 12M6 18 18 6',
    guide: 'M12 21a9 9 0 1 1 0-18 9 9 0 0 1 0 18M12 11v5M12 7v.4',
    reset: 'M4 11a8 8 0 1 1 2 7M4 5v6h6',
    view: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zm13 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
    slide: 'M5 3h14v18H5zM5 8h14m-4 6a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
    prize: 'M7 3h10v7a5 5 0 0 1-10 0zM7 5H3c0 4 1 6 4 6m10-6h4c0 4-1 6-4 6m-5 4v5m-4 1h8',
    download: 'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
  };
  const icon = k =>
    `<svg class="cps-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[k]}"/></svg>`;
  const pad = n => String(n).padStart(2, '0');
  const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const whole = (v, cap) => (Number.isInteger(v) && v >= 0 && v <= cap ? v : 0);
  const saved = StudyStorage.read(KEY, {});
  const state = {};
  for (const route of routes) {
    const r = saved?.[route] || {};
    const stage = whole(r.stage, 10);
    const s = cpsSteps(route)[stage];
    state[route] = {
      stage,
      action: whole(r.action, Math.max(0, (s?.items.length || 1) - 1)),
      checked: !!s?.question && r.checked === true,
      development: stage === 7 && r.checked && Number.isInteger(r.development) ? whole(r.development, 100) : null,
      finds: stage === 9 ? whole(r.finds, 3) : 0,
      notes: typeof r.notes === 'string' ? r.notes.slice(0, 8000) : '',
      started: r.started === true || stage > 0,
      completed: stage === 10 || r.completed === true,
    };
  }
  StudyStorage.watch(KEY, () => state);
  let savedOK = true;
  let active = null;
  const url = route => {
    const addr = new URL(sectionUrl('lab'), location.origin);
    if (route) addr.searchParams.set('view', 'cps-' + route.toLowerCase());
    return addr.pathname + addr.search;
  };
  const go = route => {
    const href = url(route);
    if (href !== location.pathname + location.search) history.pushState({ sec: 'lab' }, '', href);
    return window.renderLabEntry();
  };
  function save() {
    savedOK = StudyStorage.write(KEY, state);
    const status = document.querySelector('[data-cps-storage]');
    if (status) status.hidden = savedOK;
  }
  const progressText = r =>
    r.stage === 10
      ? 'View results'
      : r.stage === 9
        ? 'Read the slide'
        : r.started
          ? 'Resume step ' + (r.stage + 1)
          : 'Start tutorial';
  const changeTable = () =>
    `<div class="cps-table"><table><caption>Three changes between methods</caption><thead><tr><th>Step</th><th>CPS I</th><th>CPS II</th></tr></thead><tbody>${[3, 6, 7].map(i => `<tr><th scope="row">${i + 1} · ${cpsSteps('I')[i].short}</th>${routes.map(r => `<td>${cpsSteps(r)[i].options[r === 'II' ? 1 : 0]}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  function landing() {
    return `<div class="cps-wrap cps-landing">
      <div class="cps-intro">
        <p class="cps-kicker"><span></span> Copper–peroxide–silver <span></span></p>
        <h1>Alzheimer’s <em>Histology Lab</em></h1>
        <p>Stain a virtual section of cortex in nine steps. Then find a plaque, a tangle and a neuropil thread under the microscope.</p>
      </div>
      <div class="cps-routes">${routes
        .map((route, i) => {
          const r = state[route];
          return `<a href="${url(route)}" data-route="${route}" class="cps-route">
          <div class="cps-route-text">
            <span class="cps-kicker">${r.completed ? icon('ok') + ' Completed' : r.started ? 'In progress' : 'Tutorial ' + pad(i + 1)}</span>
            <h2>CPS ${route}</h2>
            <h3>${i ? 'Reveal the neurite crown' : 'See the whole plaque'}</h3>
            <p>${i ? 'Reduce amyloid staining to see the dark, swollen neurites around a pale center.' : 'Look for dark amyloid deposits, tangled fibers inside cells and threads between them.'}</p>
          </div>
          <div class="cps-optic"><div><canvas data-thumb="${route}" aria-hidden="true"></canvas></div></div>
          <div class="cps-route-foot"><strong>${progressText(r)} ${icon('next')}</strong><span>${Math.min(r.stage, 9)} / 9 steps</span></div>
        </a>`;
        })
        .join('')}</div>
      <div class="cps-links"><button data-go-cps="atlas">${icon('atlas')} Explore the illustrated atlas</button>
      <button data-go-cps="guide">${icon('guide')} Compare the methods</button></div>
      <div class="cps-fine"><p>${caption}</p><p>Virtual lab only. Timings are compressed. Follow your instructor’s approved protocol in a physical lab.</p></div>
    </div>`;
  }

  function mount(route, main) {
    const r = state[route],
      plan = r ? cpsSteps(route) : [];
    const isII = route === 'II';
    const find = s => main.querySelector(s);
    const body = find('[data-cps-body]');
    const dialog = find('dialog');
    const note = find('[data-cps-live]');
    let live = true,
      bench = null,
      hunt = null,
      draw = null,
      observer = null,
      atlas = null,
      busy = false;
    let tick = 0,
      level = r?.development ?? 0,
      moving = false,
      applied = r?.development != null,
      zoom = 1;
    let mode = 'loading',
      generation = 0;
    let board = null;
    const seen = msg => {
      note.textContent = msg;
    };
    const focus = sel => find(sel)?.focus({ preventScroll: true });
    const stopClock = () => {
      clearInterval(tick);
      tick = 0;
      moving = false;
    };
    // Keep the endpoint control beside the field on small screens. The same live
    // controls move on rotation, preserving the slide and the student's contrast.
    const compact = window.matchMedia('(max-width:760px)');
    function placeEndpoint() {
      const stop = find('[data-go-cps="stop"]');
      if (!stop) return;
      const slot = find(compact.matches ? '.cps-controls' : '.cps-moves');
      const response = find('[data-response]');
      if (slot && response) slot.append(stop, response);
    }
    compact.addEventListener('change', placeEndpoint);
    const headerSize = new ResizeObserver(([entry]) =>
      main.style.setProperty('--cps-nav-height', entry.target.offsetHeight + 'px')
    );
    headerSize.observe(main.parentElement.querySelector('header'));
    function rememberDevelopment() {
      if (!live || !applied || r?.stage !== 7 || r.development === level) return;
      r.development = level;
      save();
    }
    function pause() {
      rememberDevelopment();
      compact.removeEventListener('change', placeEndpoint);
      headerSize.disconnect();
      live = false;
      generation++;
      stopClock();
      if (dialog.open) dialog.close();
      atlas?.destroy?.();
      atlas = null;
      observer?.disconnect();
      hunt?.destroy();
      hunt = null;
      bench?.destroy();
      bench = null;
    }
    function modal(name, at, landmark) {
      if (moving) toggleClock();
      const heading = {
        notes: 'My field notes',
        atlas: 'Illustrated CPS atlas',
        restart: 'Restart CPS ' + route + '?',
        guide: 'About the two methods',
        map: 'Procedure guide',
      }[name];
      let html;
      if (name === 'notes') {
        html = `<p>Your observations for CPS ${route} stay with this tutorial.</p><label class="cps-notes">What do you see in this field?<textarea maxlength="8000" rows="8" placeholder="Describe the plaque center, nearby fibers and background…"></textarea></label>
          <div class="cps-between"><small id="cps-notes-save">${savedOK ? 'Saved in this browser' : 'Local save unavailable'}</small><button class="cps-btn" data-go-cps="download">${icon('download')} Save notes as text</button></div>`;
      } else if (name === 'atlas') {
        html = '<div data-atlas-root></div>';
      } else if (name === 'restart') {
        html = `<p>Return to step 1 of this route. Your notes and any completed tutorial badges will be kept.</p><div class="cps-between"><button class="cps-outline" data-go-cps="close">Cancel</button><button class="cps-btn" data-go-cps="confirm-restart">Restart CPS ${route}</button></div>`;
      } else if (name === 'map') {
        html = `<p>This is your CPS ${route} route. Open a step to review its purpose. The practical exercise always runs in order.</p>
          <ol class="cps-map">${plan.map((s, i) => `<li><details ${i === at ? 'open' : ''}><summary><span>${i < r.stage ? icon('ok') : pad(i + 1)}</span>${s.title}</summary><strong>${s.spec}</strong><p>${s.brief} ${s.why}</p></details></li>`).join('')}</ol><button class="cps-outline" data-go-cps="restart">${icon('reset')} Restart this tutorial</button>`;
      } else {
        html = `<p>Velasco’s copper–peroxide–silver stains reveal different parts of a plaque. With CPS I, dense silver deposits can hide the neurites. With CPS II, reduced staining of amyloid makes the ring of neurites easier to distinguish. Both show tangles and threads.</p>
        ${changeTable()}<p><strong>Look at the same field twice.</strong> In Figure 5, Velasco photographed a section after CPS I, removed the stain and photographed the same area after CPS II. The tissue remained the same.</p>
        <button class="cps-btn" data-go-cps="atlas">Study Figure 5 ${icon('next')}</button>
        <p class="cps-ref">${source}. The procedure follows the course outline of the CPS I and CPS II methods on printed page 456. The simulated images illustrate the reported appearances and cannot measure disease or predict a real stain.</p>`;
      }
      atlas?.destroy?.();
      atlas = null;
      dialog.dataset.kind = name;
      dialog.innerHTML = `<div class="cps-dialog-head"><h2 id="cps-dialog-title">${heading}</h2><button aria-label="Close" data-go-cps="close">${icon('x')}</button></div><div class="cps-dialog-content">${html}</div>`;
      if (!dialog.open) dialog.showModal();
      dialog.scrollTop = 0;
      if (name === 'atlas') {
        atlas = window.mountCpsAtlas(find('[data-atlas-root]'), at || 5);
        if (Number.isInteger(landmark)) find('[data-target="' + landmark + '"]')?.click();
      }
      if (name === 'notes') {
        const input = find('textarea');
        input.value = r.notes;
        input.addEventListener('input', () => {
          r.notes = input.value;
          save();
          find('#cps-notes-save').textContent = savedOK ? 'Saved in this browser' : 'Local save unavailable';
        });
        input.focus();
      } else if (name === 'map' && at > 1) {
        const current = find('.cps-map details[open]');
        if (current) current.scrollIntoView({ block: 'nearest' });
      } else focus('dialog [data-go-cps="close"]');
    }
    function download() {
      const lines = [
        'Cortex Medical Academy',
        'CPS ' + route + ' · Histology Lab',
        Math.min(r.stage, 9) + ' of 9 steps complete · ' + (r.stage === 10 ? 3 : r.finds) + ' of 3 structures found',
        '',
        ...plan.slice(0, r.stage).map((s, i) => i + 1 + '. ' + s.title + ' — ' + s.spec),
        '',
        'Observations',
        r.notes,
        '',
        caption,
        source,
      ];
      const link = document.createElement('a');
      link.href = URL.createObjectURL(new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' }));
      link.download = 'CPS-' + route + '-notes.txt';
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 1500);
    }
    function shell() {
      body.innerHTML = `<div class="cps-wrap cps-room">
        <div class="cps-toolbar">
          <a href="${url()}" data-route="" class="cps-return">${icon('back')} Tutorials</a>
          <span class="cps-mode">CPS ${route}</span>
          <div class="cps-tools">
            <button data-go-cps="map">${icon('slide')}<span>Guide</span></button>
            <button data-go-cps="atlas">${icon('atlas')}<span>Atlas</span></button>
            <button data-go-cps="notes">${icon('note')}<span>Notes</span></button>
          </div>
        </div>
        <div data-rail></div><section data-workspace></section>
        <div class="cps-bottom"><span>Virtual slide · Tutorial time is compressed</span><button data-go-cps="guide">${icon('guide')} Methods and source</button></div>
      </div>`;
    }
    function rail() {
      find('[data-rail]').innerHTML =
        `<nav class="cps-rail" aria-label="CPS ${route} guide">${plan.map((s, i) => `<button data-map="${i}" class="${i < r.stage ? 'is-done' : i === r.stage ? 'is-now' : ''}" ${i === r.stage ? 'aria-current="step"' : ''} aria-label="Review step ${i + 1}, ${s.short}${i < r.stage ? ', complete' : ''}"><b>${i < r.stage ? icon('ok') : i + 1}</b><span>${s.short}</span></button>`).join('')}</nav>`;
    }
    function header(s) {
      return `<div class="cps-step-head"><p class="cps-kicker">Step ${pad(r.stage + 1)} / 09 ${s.question ? '<span>Method change</span>' : ''}</p><h1 tabindex="-1">${s.title}</h1></div>`;
    }
    function lesson(s) {
      return `<p class="cps-brief">${s.brief}</p>
      <p class="cps-spec">${icon('slide')}<strong>${s.spec}</strong></p>`;
    }
    function why(s) {
      return `<details class="cps-why"><summary>${icon('guide')} Why this step?</summary><p>${s.why}</p></details>`;
    }
    function showNotice(message, isError = false) {
      const target = find('[data-response]');
      if (!target) return;
      target.textContent = message;
      target.classList.toggle('cps-miss', isError);
    }
    function isQuestion() {
      return !!plan[r.stage]?.question && !r.checked;
    }
    function question(s) {
      return `<div class="cps-check"><span class="cps-kicker">Quick check</span><h2>${s.question}</h2>
        <p>Choose for <strong>CPS ${route}</strong>. You can try again.</p>
        ${s.options.map((label, i) => `<button data-answer="${i}" class="cps-choice"><b>${String.fromCharCode(i + 65)}</b>${label}</button>`).join('')}
        <p class="cps-response" data-response role="status"></p>
      </div>`;
    }
    function paintBench() {
      const s = plan[r.stage];
      if (!board || !s?.items.length) return;
      if (bench) {
        bench.update({
          route,
          step: r.stage + 1,
          items: s.items,
          active: r.action,
          completed: false,
          reduced: reduced(),
        });
      } else if (mode === 'flat') {
        board.innerHTML = `<div class="cps-flat">${s.items
          .map(
            (
              item,
              i
            ) => `<button data-pick="${i}" class="${i === r.action ? 'is-next' : i < r.action ? 'is-used' : ''}">
        <span class="cps-glass" data-kind="${item.kind}" style="--bath:${item.color}"><b>${i < r.action ? icon('ok') : i + 1}</b></span>
        <span>${item.label}</span></button>`
          )
          .join('')}</div>`;
      }
      find('[data-tip]').textContent = isQuestion()
        ? 'Answer the quick check to unlock this station.'
        : mode === 'flat'
          ? 'Tap the highlighted station or use the action list.'
          : 'Tap the glowing station or drag the slide onto it.';
    }
    function switchFlat() {
      if (!live || !board) return;
      mode = 'flat';
      bench = null;
      paintBench();
    }
    async function beginBench() {
      if (mode === 'flat') return switchFlat();
      const node = board;
      try {
        const mod = await import('./lab-3d/cps-bench.js?v=1');
        if (!live || !node?.isConnected) return;
        bench = mod.mountCpsBench(node, { onPick: pick, onFallback: switchFlat });
        if (!bench) return switchFlat();
        mode = '3d';
        paintBench();
      } catch {
        if (live && node?.isConnected) switchFlat();
      }
    }
    function benchPage(s, result) {
      if (!board) {
        find('[data-workspace]').innerHTML = `<div class="cps-work"><div class="cps-stage">
        <div class="cps-stage-head"><span>${icon('slide')} Virtual bench</span><span class="cps-tag">CPS ${route}</span></div>
        <div class="cps-board" data-board></div>
        <div class="cps-tip"><i></i><span data-tip></span></div></div><article class="cps-coach"></article></div>`;
        board = find('[data-board]');
        beginBench();
      }
      const quiz = isQuestion();
      find('.cps-coach').innerHTML =
        header(s) +
        lesson(s) +
        (quiz
          ? question(s)
          : `<div class="cps-moves"><span class="cps-kicker">Your move</span>
      ${s.items
        .map(
          (
            item,
            i
          ) => `<button data-pick="${i}" class="cps-action ${i === r.action ? 'is-next' : i < r.action ? 'is-used' : ''}" ${i < r.action ? 'disabled' : ''}>
      <b>${i < r.action ? icon('ok') : i + 1}</b><span>${item.action}</span>${i === r.action ? icon('next') : ''}</button>`
        )
        .join('')}
      <p class="cps-response" data-response role="status">${result || ''}</p></div>`) +
        why(s);
      paintBench();
    }
    async function pick(i) {
      if (!live || busy || r.stage >= 9 || r.stage === 7 || dialog.open) return;
      const s = plan[r.stage];
      if (isQuestion()) {
        showNotice('Choose the matching method in the quick check first.', true);
        return;
      }
      if (i !== r.action) {
        showNotice((i < r.action ? 'Already done. ' : 'One step first. ') + s.items[r.action].action + '.', true);
        return;
      }
      const key = ++generation;
      busy = true;
      const act = () => (bench ? bench.play(i) : new Promise(done => setTimeout(done, reduced() ? 0 : 360)));
      const button = find('.cps-moves .is-next');
      button?.classList.add('cps-running');
      board.classList.add('cps-busy');
      if (i === 0 && s.minutes) {
        const timer = el('<div class="cps-clock">' + icon('clock') + s.minutes + ' min · simulated</div>');
        board.append(timer);
      }
      try {
        await act();
      } catch {
        switchFlat();
      }
      if (!live || key !== generation) return;
      board.querySelector('.cps-clock')?.remove();
      board.classList.remove('cps-busy');
      busy = false;
      if (++r.action === s.items.length) advance();
      else {
        const feedback =
          s.items[i].label + ' complete' + (i === 0 && s.minutes ? ' · ' + s.minutes + ' min' : '') + '.';
        save();
        benchPage(s, feedback);
        seen(feedback + ' Next, ' + s.items[r.action].action + '.');
        if (!dialog.open) focus('.cps-moves .is-next');
      }
    }
    function renderField() {
      if (!draw) return;
      for (const canvas of main.querySelectorAll('[data-thumb]'))
        draw(canvas, { route: canvas.dataset.thumb, development: 0.7, zoom: 1.55 });
      const field = find('[data-scope]');
      if (field) {
        draw(field, { route, development: level / 100, zoom });
        field.setAttribute(
          'aria-label',
          'Simulated ' +
            (level < 55
              ? 'faint stain'
              : level <= 78
                ? 'clear lesion detail against a light field'
                : 'dark background obscuring fine detail')
        );
      }
    }
    function watchFields() {
      observer?.disconnect();
      if (window.ResizeObserver) {
        observer = new ResizeObserver(renderField);
        main.querySelectorAll('[data-thumb],[data-scope]').forEach(c => observer.observe(c));
      }
      renderField();
    }
    function contrast() {
      if (level < 55) return 'Faint · Keep developing';
      if (level <= 78) return 'Clear · Fine threads are visible';
      return 'Too dark · Background obscures detail';
    }
    function updateScope() {
      renderField();
      const slider = find('[data-contrast]');
      if (!slider) return;
      const label = contrast();
      slider.value = level;
      slider.setAttribute('aria-valuetext', label);
      const out = find('[data-quality]');
      if (out.textContent !== label) out.textContent = label;
      out.classList.toggle('is-clear', level >= 55 && level <= 78);
      find('[data-go-cps="play"]').textContent = moving ? 'Pause' : level >= 100 ? 'Replay' : 'Play';
    }
    function toggleClock() {
      if (moving) {
        stopClock();
        rememberDevelopment();
      } else {
        if (level >= 100) level = 0;
        moving = true;
        tick = setInterval(() => {
          level++;
          if (level >= 100) {
            stopClock();
            rememberDevelopment();
          }
          updateScope();
        }, 125);
      }
      updateScope();
    }
    function development(s, result) {
      const quiz = isQuestion();
      find('[data-workspace]').innerHTML = `<div class="cps-work">
        <div class="cps-stage">
          <div class="cps-stage-head"><span>${icon('view')} Microscope</span><span class="cps-tag">Simulated</span></div>
          <div class="cps-field"><canvas data-scope role="img"></canvas>${!applied ? '<span>Waiting for developer</span>' : ''}</div>
          ${
            applied
              ? `<div class="cps-controls">
            <div class="cps-between"><label for="cps-contrast">Development</label><output for="cps-contrast" data-quality></output></div>
            <div class="cps-scrub"><button class="cps-outline" data-go-cps="play">Play</button>
            <input id="cps-contrast" data-contrast type="range" min="0" max="100" value="${level}" step="1" aria-describedby="cps-endpoint">
            <button class="cps-outline" data-go-cps="zoom" aria-label="Change magnification">${zoom}×</button></div>
          </div>`
              : ''
          }
          <div class="cps-credit">After Manuel E. Velasco (1992), Fig. 5 · Simulated contrast</div>
        </div>
        <article class="cps-coach">${header(s)}${lesson(s)}
          ${
            quiz
              ? question(s)
              : `<div class="cps-moves">
          ${
            applied
              ? `<p class="cps-brief" id="cps-endpoint">Press Play or move the slider. Watch the fine lines between the darker structures, then stop while the background is still light.</p>
          <button class="cps-btn" data-go-cps="stop">Stop development ${icon('ok')}</button>`
              : `<button class="cps-btn" data-go-cps="apply">Apply fresh ASD ${icon('next')}</button>`
          }
          <p class="cps-response" data-response role="status">${result || ''}</p></div>`
          }
          ${why(s)}
        </article></div>`;
      placeEndpoint();
      watchFields();
      updateScope();
    }
    function endBench() {
      bench?.destroy();
      bench = null;
      board = null;
      mode = 'loading';
    }
    function advance() {
      const prev = plan[r.stage];
      Object.assign(r, { stage: r.stage + 1, action: 0, checked: false, development: null });
      save();
      const feedback = prev.short + ' complete' + (prev.minutes ? ' · ' + prev.minutes + ' min' : '') + '.';
      show(feedback);
      seen(feedback + ' ' + (r.stage === 9 ? 'Read the slide.' : 'Step ' + (r.stage + 1) + '. ' + plan[r.stage].title));
      if (!dialog.open) focus('h1');
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
    function answer(idx, button) {
      const s = plan[r.stage];
      if (!s || !isQuestion() || busy) return;
      if (idx !== Number(isII)) {
        button.classList.add('is-miss');
        showNotice(
          'That is the CPS ' +
            (isII ? 'I' : 'II') +
            ' choice. For CPS ' +
            route +
            ', choose “' +
            s.options[Number(isII)] +
            '”.',
          true
        );
        return;
      }
      r.checked = true;
      save();
      show('Correct for CPS ' + route + '.');
      seen('Correct. Continue with ' + s.options[idx] + '.');
      focus(r.stage === 7 ? '[data-go-cps="apply"]' : '.cps-moves .is-next');
    }
    function finish() {
      r.stage = 10;
      r.completed = true;
      r.finds = 3;
      save();
      show();
      focus('h1');
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
    function results() {
      const other = isII ? 'I' : 'II';
      const both = state[other].completed;
      find('[data-workspace]').innerHTML = `<section class="cps-award">
        <div class="cps-award-text">
        <span class="cps-kicker">${icon('prize')} ${both ? 'Both tutorials complete' : 'Tutorial complete'}</span>
        <h1 tabindex="-1">CPS ${route} complete</h1>
        <p>9 steps complete · 3 structures identified</p>
        <p>${isII ? 'A pale center with a dark ring of neurites is the key clue. The lighter center reflects reduced amyloid staining. It does not establish that amyloid is absent.' : 'The dense amyloid deposit can hide the surrounding neurites. Tangles and fine threads stand out against the light background.'}</p>
        <div class="cps-end-buttons">
          <a class="cps-btn" href="${url(other)}" data-route="${other}">${progressText(state[other]) === 'Start tutorial' ? 'Start' : state[other].stage === 10 ? 'See' : 'Continue'} CPS ${other} ${icon('next')}</a>
          <button class="cps-outline" data-go-cps="review">Review the field</button>
          <button class="cps-outline" data-go-cps="restart">${icon('reset')} Replay</button>
        </div></div>
        <div class="cps-result-pic"><canvas data-thumb="${route}" role="img" aria-label="Simulated CPS ${route} field"></canvas><div class="cps-credit">${caption}</div></div>
        </section>${changeTable()}`;
      watchFields();
    }
    function show(result = '') {
      if (!live) return;
      rail();
      observer?.disconnect();
      stopClock();
      if (r.stage === 7 || r.stage >= 9) endBench();
      hunt?.destroy();
      hunt = null;
      const workspace = find('[data-workspace]');
      workspace.dataset.stage = String(r.stage + 1);
      if (r.stage === 10) return results();
      if (r.stage === 9) {
        workspace.innerHTML = `<div class="cps-read"><p class="cps-kicker">Microscope challenge</p><h1 tabindex="-1">Read the slide</h1></div><div data-hunt-root></div>`;
        hunt = window.mountCpsHunt(find('[data-hunt-root]'), {
          route,
          draw,
          progress: r.finds,
          onAtlas: (n, landmark) => modal('atlas', n, landmark),
          onProgress: n => {
            if (live) {
              r.finds = whole(n, 3);
              save();
            }
          },
          onFinish: finish,
        });
        return;
      }
      const s = plan[r.stage];
      if (r.stage === 7) development(s, result);
      else benchPage(s, result);
    }
    main.addEventListener('input', e => {
      if (!e.target.matches('[data-contrast]')) return;
      stopClock();
      level = Number(e.target.value);
      updateScope();
      showNotice('');
    });
    main.addEventListener('change', e => {
      if (e.target.matches('[data-contrast]')) rememberDevelopment();
    });
    dialog.addEventListener('close', () => {
      if (dialog.open) return;
      atlas?.destroy?.();
      atlas = null;
      dialog.replaceChildren();
    });
    main.addEventListener('click', e => {
      const b = e.target.closest(
        'a[data-route],button[data-go-cps],button[data-answer],button[data-map],button[data-pick]'
      );
      if (!b || !live) return;
      if (b.hasAttribute('data-route')) {
        if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.button !== 0) return;
        e.preventDefault();
        go(b.dataset.route);
        return;
      }
      if (b.hasAttribute('data-map')) return modal('map', +b.dataset.map);
      if (b.hasAttribute('data-answer')) return answer(+b.dataset.answer, b);
      if (b.hasAttribute('data-pick')) return pick(+b.dataset.pick);
      const cmd = b.dataset.goCps;
      switch (cmd) {
        case 'close':
          dialog.close();
          break;
        case 'download':
          download();
          break;
        case 'confirm-restart': {
          dialog.close();
          Object.assign(r, { stage: 0, action: 0, checked: false, finds: 0, started: true, development: null });
          save();
          window.renderLabEntry();
          break;
        }
        case 'review':
          r.stage = 9;
          r.finds = 0;
          save();
          show();
          focus('h1');
          break;
        case 'apply':
          applied = true;
          level = 16;
          rememberDevelopment();
          development(plan[7]);
          if (compact.matches) find('.cps-stage').scrollIntoView({ block: 'start', behavior: 'instant' });
          focus('[data-contrast]');
          break;
        case 'play':
          toggleClock();
          showNotice('');
          break;
        case 'zoom':
          zoom = zoom === 1 ? 1.5 : zoom === 1.5 ? 2 : 1;
          b.textContent = zoom + '×';
          renderField();
          break;
        case 'stop':
          stopClock();
          updateScope();
          rememberDevelopment();
          if (level < 55) showNotice('Too faint. Increase development until the threads stand out.', true);
          else if (level > 78)
            showNotice('The background is masking the threads. Rewind the simulation to a clearer view.', true);
          else advance();
          break;
        case 'map':
          modal(cmd, Math.min(r.stage, 8));
          break;
        case 'atlas':
          modal(cmd, 5);
          break;
        default:
          modal(cmd);
      }
    });
    async function start() {
      if (route) shell();
      else body.innerHTML = landing();
      try {
        const mod = await import('./lab-3d/cps-field.js?v=1');
        if (!live) return;
        draw = mod.drawCpsField;
      } catch {
        if (!live) return;
        body.innerHTML =
          '<div class="cps-wrap cps-loading" role="alert"><h1>Microscope unavailable</h1><p>Reconnect to reload the illustrated slides. Your saved progress is unchanged.</p><button class="cps-btn" data-go-cps="reload">Retry</button></div>';
        find('[data-go-cps="reload"]').onclick = e => {
          e.stopPropagation();
          location.reload();
        };
        return;
      }
      if (route) {
        if (!r.started) {
          r.started = true;
          save();
        }
        show();
        focus('h1');
      } else {
        watchFields();
        const params = new URLSearchParams(location.search);
        if (params.get('view') === 'atlas') {
          modal('atlas', Number(params.get('figure')) || 5);
          dialog.addEventListener(
            'close',
            () => {
              if (!live || new URLSearchParams(location.search).get('view') !== 'atlas') return;
              history.replaceState({ sec: 'lab' }, '', url());
              focus('[data-go-cps="atlas"]');
            },
            { once: true }
          );
        }
      }
    }
    return { pause, start };
  }
  window.pauseLabTools = () => {
    active?.pause();
    active = null;
  };
  window.renderLabEntry = async () => {
    window.pauseLabTools();
    if (typeof stopTimer === 'function') stopTimer();
    if (typeof session !== 'undefined') session = null;
    const view = new URLSearchParams(location.search).get('view');
    const route = routes.find(k => view === 'cps-' + k.toLowerCase()) || null;
    const root = el('<div></div>');
    root.appendChild(topbar('lab'));
    const main = el(`<main class="cps-page ${route ? 'cps-practical' : 'cps-home'}">
      <div data-cps-live class="cps-sr" role="status" aria-live="polite"></div>
      <div data-cps-storage role="alert" ${savedOK ? 'hidden' : ''}>Progress could not be saved in this browser. Download your notes before leaving.</div>
      <div data-cps-body></div>
      <dialog aria-labelledby="cps-dialog-title" class="cps-dialog"></dialog></main>`);
    root.appendChild(main);
    active = mount(route, main);
    const ready = active.start();
    setView(root);
    document.title = (route ? 'CPS ' + route + ' · ' : '') + 'Alzheimer’s Histology Lab | Cortex Medical Academy';
    await ready;
  };
})();
