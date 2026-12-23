// Guided visual exercise. Only the three lettered examples are graded. The field
// contains many other lesions, so an unmarked part of the slide is never a miss.
window.mountCpsHunt = function mountCpsHunt(host, { route, draw, progress = 0, onProgress, onAtlas, onFinish }) {
  const second = route === 'II';
  const method = second ? 'II' : 'I';
  const targets = {
    plaque: {
      title: 'Neuritic plaque',
      short: 'plaque',
      clue: second
        ? 'Look for a pale center surrounded by a broken crown of dark, twisted neurites. These are damaged nerve cell processes.'
        : 'Look for a broad, round cluster with a dense black center. The dark amyloid deposit can hide the damaged neurites around it.',
      contrast: second
        ? 'CPS II suppresses the staining of amyloid. A pale center does not mean the amyloid is gone.'
        : 'In CPS I, silver stains amyloid strongly. Check the center of the cluster as well as its rim.',
      shape: second ? 'a pale center with a ragged dark rim' : 'a large round deposit with a dark core',
      hint: second
        ? 'Look left of center for a dark crown around a light opening.'
        : 'Look left of center for the widest, darkest cluster.',
      radius: 82,
      span: 211,
    },
    tangle: {
      title: 'Neurofibrillary tangle',
      short: 'tangle',
      clue: 'Follow several dark fibers as they twist into a compact bundle inside a neuron. This example has a broad base and a tip like a flame.',
      contrast: 'Both stains reveal tangles. Look for fibers bundled together in the shape of a cell.',
      shape: 'a tapered bundle of black fibers',
      hint: 'Look above and to the right of center. Find the bundle that narrows at one end.',
      radius: 39,
      span: 127,
    },
    thread: {
      title: 'Neuropil thread',
      short: 'neuropil thread',
      clue: 'Trace a thin, winding black line through the space between cell bodies. A thread follows a single path through the mesh of nerve cell processes called the neuropil.',
      contrast: 'Threads stand out in both stains. The thin line can bend or change thickness along its length.',
      shape: 'a single dark winding line',
      hint: 'Look below and to the right of center. Follow one narrow line through the background.',
      radius: 34,
      span: 121,
    },
  };
  const order = Object.keys(targets);
  const choices = second ? ['thread', 'plaque', 'tangle'] : ['tangle', 'thread', 'plaque'];
  let count = Number.isInteger(progress) ? Math.max(0, Math.min(3, progress)) : 0;
  let phase = count === 3 ? 'compare' : 'study';
  const matchingPanel = second ? 'B' : 'A';
  let matched = false;
  let highContrast = false;
  let disposed = false;
  const root = document.createElement('section');
  root.className = 'cps-hunt';
  root.setAttribute('aria-label', 'Microscope challenge');
  host.replaceChildren(root);
  const get = selector => root.querySelector(selector);
  const action = (id, label, style = 'plain') =>
    `<button type="button" class="cps-hunt-${style}" data-hunt-action="${id}">${label}</button>`;
  const letter = index => 'ABC'[index];
  const picked = () => order[phase === 'found' ? count - 1 : count];
  const title = () => {
    if (phase === 'compare') return 'One plaque, two stains';
    if (phase === 'transfer')
      return matched ? 'Panel ' + matchingPanel + ' shows CPS ' + method : 'Which panel shows CPS ' + method + '?';
    const item = targets[picked()];
    if (phase === 'study') return item.title;
    if (phase === 'find') return 'Find the ' + item.short;
    return 'You found the ' + item.short;
  };
  const arrows =
    '<svg width="19" height="19" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10h14m-6-6 6 6-6 6"/></svg>';
  const primary = (id, text) => action(id, text + arrows, 'primary');
  const legend = () =>
    `<div class="cps-hunt-tally"><span>${count} of 3 found</span><div aria-hidden="true">${order.map((_, i) => `<i class="${i < count ? 'done' : ''}"></i>`).join('')}</div></div>`;
  function transferLesson() {
    if (matched)
      return `
      <p>${second ? 'The light center reveals a crown of dark, twisted neurites. CPS II suppressed the amyloid staining in this plaque.' : 'The dense black center and rim show strong amyloid staining. The deposit obscures some of the surrounding neurites in CPS I.'}</p>
      <p class="cps-hunt-note">Velasco stained the same section twice. The plaque stayed in place as its appearance changed.</p>
      ${primary('finish', 'Finish tutorial')}`;
    return `
      <p>These drawings show one plaque under both stains. Compare its center with the ring of fibers around it.</p>
      <div class="cps-hunt-choices" role="group" aria-label="Choose a panel in Figure 5">
        <button type="button" data-hunt-panel="A">A · Left</button>
        <button type="button" data-hunt-panel="B">B · Right</button>
      </div>
      <div class="cps-hunt-feedback" role="status" aria-live="polite" aria-atomic="true"></div>`;
  }
  function lesson() {
    if (phase === 'transfer') return transferLesson();
    if (phase === 'compare')
      return `
      <p>You spotted the thread. Like tangles, these thin lines stay dark with both stains. Now compare the plaque centers.</p>
      <dl class="cps-hunt-pair">
        <dt>CPS I</dt><dd>Dense black amyloid can obscure the neurites at the edge of the plaque.</dd>
        <dt>CPS II</dt><dd>Suppressed amyloid staining reveals a crown of dystrophic neurites. A pale center alone cannot tell you whether amyloid is present.</dd>
      </dl>
      ${primary('transfer', 'Try the Figure 5 challenge')}`;
    const item = targets[picked()];
    if (phase === 'study')
      return `<p>${item.clue}</p><p class="cps-hunt-note">${item.contrast}</p>${primary('find', 'Find it on the slide')}`;
    if (phase === 'found')
      return `<p>You identified ${item.shape}.</p><p class="cps-hunt-note">${item.contrast}</p>${primary('next', 'Study the ' + targets[order[count]].short)}`;
    return `<p>Choose the circle around ${item.shape}. Tap a marker or select its letter below.</p>
      <div class="cps-hunt-choices" role="group" aria-label="Choose a marked structure">
        ${choices.map((key, i) => `<button type="button" data-hunt-target="${key}" aria-label="${letter(i)}, ${targets[key].shape}">${letter(i)}</button>`).join('')}
      </div>
      <div class="cps-hunt-feedback" role="status" aria-live="polite" aria-atomic="true"></div>
      <div class="cps-hunt-options">${action('hint', 'Show hint')}${action('review', 'Review detail')}</div>`;
  }

  function picture() {
    if (phase === 'compare')
      return ['I', 'II']
        .map(
          m =>
            `<div class="cps-hunt-half"><canvas role="img" aria-label="CPS ${m}, ${m === 'I' ? 'dense dark plaque' : 'pale plaque core and dark neuritic crown'}" data-hunt-view="${m}"></canvas><span>CPS ${m}</span></div>`
        )
        .join('');
    const pins =
      phase === 'find'
        ? choices
            .map(
              (key, i) =>
                `<button type="button" class="cps-hunt-pin" data-hunt-pin="${key}" aria-label="Marker ${letter(i)}, ${targets[key].shape}"><span>${letter(i)}</span></button>`
            )
            .join('')
        : '';
    const alt =
      phase === 'find'
        ? 'Full field with three lettered targets'
        : targets[picked()].title + ' shows ' + targets[picked()].shape;
    return `<canvas role="img" aria-label="CPS ${method}. ${alt}" data-hunt-view="${method}"></canvas>${pins}`;
  }
  // Take a learner from a drawn example to its counterpart in the original paper.
  function reference() {
    if (phase === 'compare' || phase === 'transfer') return [5];
    const key = picked();
    if (key === 'plaque' && second) return [4, 2];
    if (key === 'thread' && second) return [5, 2];
    return [2, order.indexOf(key)];
  }
  function render(focus = false) {
    if (disposed) return;
    root.dataset.phase = phase;
    const scope =
      phase === 'compare' ? 'Matched fields' : `CPS ${method} · ${phase === 'study' ? 'Close-up' : 'Full field'}`;
    // Test recognition on the same paired illustration used in the atlas.
    const frame =
      phase === 'transfer'
        ? `<figure class="cps-hunt-frame">
      <div class="cps-hunt-toolbar"><strong>Figure 5 · A and B</strong>${action('atlas', 'Enlarge figure', 'enlarge')}</div>
      <img class="cps-hunt-plate" src="/assets/lab/cps-atlas/plate-5.webp?v=1" width="3000" height="1800" alt="Two illustrations of the same plaque. Panel A on the left shows a black center and dense rim. Panel B on the right shows a pale center with a crown of dark, irregular fibers.">
      <figcaption>Cortex teaching illustration based on Manuel E. Velasco, <em>Modern Pathology</em> 5(4), 455–463 (1992), Fig. 5, p. 462 (source magnification ×600).</figcaption>
    </figure>`
        : `<figure class="cps-hunt-frame">
      <div class="cps-hunt-toolbar"><strong>${scope}</strong>
      <button type="button" data-hunt-action="contrast" aria-pressed="${highContrast}"><span aria-hidden="true">◐</span> High contrast</button></div>
      <div class="cps-hunt-optics">${picture()}<canvas class="cps-hunt-source" aria-hidden="true"></canvas></div>
      <figcaption>Illustrative reconstruction based on Manuel E. Velasco, <em>Modern Pathology</em> (1992), Figs. 2, 4–5. ${action('atlas', 'View Figure ' + reference()[0])}</figcaption>
      </figure>`;
    root.innerHTML = `${frame}
      <div class="cps-hunt-lesson">
        ${legend()}
        <div class="cps-hunt-stage">${{ study: 'Study the shape', find: 'Your turn', found: 'Correct', compare: 'All three identified', transfer: matched ? 'Correct' : 'Figure challenge' }[phase]}</div>
        <h2 tabindex="-1">${title()}</h2>
        ${lesson()}
      </div>`;
    paint();
    if (focus) {
      const heading = get('h2');
      heading.focus({ preventScroll: true });
      // Keep both the directions and the markers within reach on a phone.
      const rect = root.getBoundingClientRect();
      const visibleTop = parseFloat(getComputedStyle(root).getPropertyValue('--cps-nav-height')) || 72;
      if (rect.top < visibleTop - 10 || heading.getBoundingClientRect().bottom > window.innerHeight)
        root.scrollIntoView?.({ block: 'start', behavior: 'instant' });
    }
  }
  // The hidden source has a fixed CSS size so that a phone can still show individual
  // fibers at high resolution. Both comparison views use the very same crop.
  function detail(canvas, key, stain) {
    const source = get('.cps-hunt-source');
    const center = draw(source, { route: stain, development: 0.7, zoom: 1, highContrast })[key];
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = (canvas.width = Math.round(canvas.clientWidth * dpr));
    const height = (canvas.height = Math.round(canvas.clientHeight * dpr));
    if (!width || !height) return;
    const scale = source.width / 700;
    const crop = Math.min(
      (targets[key].span * scale) / Math.min(width, height),
      (0.98 * source.width) / width,
      (0.98 * source.height) / height
    );
    const sw = width * crop,
      sh = height * crop;
    const x = Math.max(0, Math.min(center.x * source.width - sw / 2, source.width - sw));
    const y = Math.max(0, Math.min(center.y * source.height - sh / 2, source.height - sh));
    ctx.drawImage(source, x, y, sw, sh, 0, 0, width, height);
    if (phase === 'compare') return;
    ctx.beginPath();
    ctx.arc(
      (center.x * source.width - x) / crop,
      (center.y * source.height - y) / crop,
      (targets[key].radius * scale) / crop,
      0,
      Math.PI * 2
    );
    ctx.lineWidth = 4 * dpr;
    ctx.strokeStyle = '#ffffffeb';
    ctx.stroke();
    ctx.strokeStyle = highContrast ? '#000' : '#074e4a';
    ctx.lineWidth = 2 * dpr;
    ctx.stroke();
  }
  function paint() {
    if (disposed || !root.isConnected || !get('.cps-hunt-optics')?.clientWidth) return;
    for (const canvas of root.querySelectorAll('[data-hunt-view]')) {
      if (phase === 'compare' || phase === 'study') {
        detail(canvas, phase === 'compare' ? 'plaque' : picked(), canvas.dataset.huntView);
        continue;
      }
      const points = draw(canvas, {
        route: method,
        development: 0.7,
        zoom: 1,
        focus: phase === 'found' ? picked() : null,
        highContrast,
      });
      const scale = Math.min(canvas.clientWidth / 700, canvas.clientHeight / 430);
      for (const pin of root.querySelectorAll('[data-hunt-pin]')) {
        const key = pin.dataset.huntPin;
        const { x, y } = points[key];
        pin.style.left = `${100 * x}%`;
        pin.style.top = `${100 * y}%`;
        pin.style.setProperty('--cps-hunt-diameter', Math.max(34, targets[key].radius * 2 * scale) + 'px');
      }
    }
  }
  function feedback(message, wrong = false) {
    const panel = get('.cps-hunt-feedback');
    panel.textContent = message;
    panel.dataset.wrong = String(wrong);
    if (panel.getBoundingClientRect().bottom > window.innerHeight) {
      panel.scrollIntoView?.({ block: 'nearest', behavior: 'instant' });
    }
  }
  function choose(key) {
    if (phase !== 'find' || !order.includes(key)) return;
    if (key !== picked()) {
      const choice = letter(choices.indexOf(key));
      for (const button of root.querySelectorAll('[data-hunt-pin],[data-hunt-target]'))
        button.classList.toggle('cps-hunt-retry', button.dataset.huntPin === key || button.dataset.huntTarget === key);
      feedback(`${choice} marks the ${targets[key].short}. Look for ${targets[picked()].shape} and try again.`, true);
      return;
    }
    count++;
    phase = count === 3 ? 'compare' : 'found';
    render(true);
    onProgress(count);
  }
  function click(event) {
    const button = event.target.closest('button');
    if (!button || disposed) return;
    const cmd = button.dataset.huntAction;
    if (cmd === 'atlas') return onAtlas(...reference());
    if (cmd === 'finish' && matched) return onFinish();
    if (cmd === 'transfer') {
      phase = 'transfer';
      render(true);
      return;
    }
    if (phase === 'transfer' && button.dataset.huntPanel) {
      if (button.dataset.huntPanel !== matchingPanel) {
        button.classList.add('cps-hunt-retry');
        feedback(
          second
            ? 'Panel A has a dark center. In CPS II, look for the pale opening where a crown of neurites stands out. Try again.'
            : 'Panel B has a pale center. Look for the dense black amyloid staining typical of CPS I. Try again.',
          true
        );
        return;
      }
      matched = true;
      render(true);
      return;
    }
    if (cmd === 'contrast') {
      highContrast = !highContrast;
      button.setAttribute('aria-pressed', String(highContrast));
      paint();
      return;
    }
    if (cmd === 'hint') return feedback(targets[picked()].hint);
    if (cmd === 'find') phase = 'find';
    else if (cmd === 'next' || cmd === 'review') phase = 'study';
    else return choose(button.dataset.huntPin || button.dataset.huntTarget);
    render(true);
  }
  root.addEventListener('click', click);
  render();
  const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(paint) : null;
  if (observer) observer.observe(root);
  else window.addEventListener('resize', paint);
  return {
    destroy() {
      disposed = true;
      observer?.disconnect();
      window.removeEventListener('resize', paint);
      root.removeEventListener('click', click);
      root.remove();
    },
  };
};
