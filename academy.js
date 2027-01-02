/* Academy catalog: one inventory for course discovery and section URLs. */
(() => {
  'use strict';

  const tracks = [
    {
      id: 'mcat',
      path: 'mcat',
      name: 'MCAT preparation',
      available: true,
      description: 'Learn the foundations, reason through passages, and build a study week you can return to.',
      audience: 'Students preparing for the MCAT.',
      prerequisites: 'Introductory science. Each lesson names its own foundations.',
      scope:
        '45 foundation lessons, a coverage map, passage coaching, math practice, investigations, and a weekly planner.',
      time: 'Start with 15 minutes',
      action: 'Open MCAT',
      kind: 'Exam preparation',
    },
    {
      id: 'dat',
      path: 'dat',
      name: 'DAT preparation',
      available: true,
      description:
        'Drill the sciences on the clock, train perceptual ability against generated figures, and work timed reading and quantitative sets.',
      audience: 'Students preparing for the U.S. Dental Admission Test.',
      prerequisites: 'One year of biology, general chemistry and organic chemistry.',
      scope:
        '57 lessons covering all 37 areas of the exam outline; 550 original questions across biology, both chemistries and quantitative reasoning; six perceptual-ability generators that draw unlimited new figures; three reading-comprehension passages with 50 questions; the exam\u2019s on-screen calculator. A study schedule and score estimates are open; full-length tests are still being built.',
      time: 'Start with a 15-minute drill',
      action: 'Open DAT',
      kind: 'Exam preparation',
    },
    {
      id: 'socrates',
      path: 'learn',
      name: 'Learn to Learn',
      available: true,
      description: 'Turn memory, explanation, practice, and feedback into a useful learning routine.',
      audience: 'Learners studying independently, at work, or in healthcare.',
      prerequisites: 'No prior course required.',
      scope: 'General and Business courses with 8 lessons each; a Medical course with 10 lessons.',
      time: '12–20 minutes per lesson',
      action: 'Explore learning methods',
      kind: 'Learning methods',
    },
    {
      id: 'practice',
      path: 'practice',
      name: 'Clinical Scenarios',
      available: true,
      description: 'Meet a patient, ask and examine, make each call with one tap, and see how it held up.',
      audience: 'Learners with introductory clinical knowledge.',
      prerequisites: 'Basic physiology and medical terminology.',
      scope: '87 Clinical Shift patients across 26 rotations, plus the separately labeled classic case bank.',
      time: 'One simulated encounter at a time',
      action: 'Explore clinical cases',
      kind: 'Clinical reasoning',
    },
    {
      id: 'anatomy',
      path: 'anatomy',
      name: 'Anatomy & Physiology',
      available: true,
      description: 'Play a click-the-body game, explore 16 pictures, and learn where each part is and how it works.',
      audience: 'Students beginning human anatomy and physiology.',
      prerequisites: 'No earlier Cortex course required.',
      scope:
        'A game with three kinds of question, a picture atlas of bones, muscles and organs, and 25 lessons: 12 on location and regions, 13 on physiology. Not yet independently reviewed.',
      time: 'One quick round, or one lesson at a time',
      action: 'Open Anatomy & Physiology',
      kind: 'Foundational science',
    },
    {
      id: 'reference',
      path: 'medicine',
      name: 'Medicine',
      available: true,
      description:
        'Mechanisms, organ systems, drugs, microbes, labs and ECGs, taught the way you need them on the wards.',
      audience: 'Medical students, from the preclinical years into clerkships.',
      prerequisites: 'Introductory biology, chemistry, and physiology.',
      scope:
        '40 lessons from physiology through organ systems to clinical reasoning, 20 ECG patterns, and an 81-step path through 600+ drug, microbe and lab cards. Not yet independently reviewed.',
      time: 'One topic or pathway step at a time',
      action: 'Explore medicine',
      kind: 'Medical school',
    },
    {
      id: 'neuro',
      path: 'neuro',
      name: 'Neuroengineering',
      available: true,
      description:
        'Learn how brain-computer interfaces work, from one neuron to a decoder you build and test yourself.',
      audience: 'Learners exploring neuroscience and engineering.',
      prerequisites: 'None. The brain science and the Python both start from zero.',
      scope:
        '7 modules with 35 units, from a map of the brain to a toy BCI that runs from end to end; 65 checked coding exercises, 45 decision labs and 6 projects. Not yet independently reviewed.',
      time: 'Start with the brain, or with Python from zero',
      action: 'Explore neuroengineering',
      kind: 'Engineering',
    },
    {
      id: 'lab',
      path: 'lab',
      name: "Alzheimer's Histology Lab",
      available: true,
      description:
        'Try the CPS I and CPS II silver stains in guided tutorials. Compare plaques, tangles and threads under a virtual microscope.',
      audience: 'Students learning Alzheimer’s disease histology.',
      prerequisites: 'No prior lab experience required.',
      scope:
        'Move a virtual slide through each bath and use contrast to decide when to stop development. The simulated slides illustrate Velasco’s findings (1992). Independent review is pending.',
      time: 'Two tutorials, nine steps each',
      action: 'Open the lab',
      kind: 'Laboratory methods',
    },
  ].map(Object.freeze);

  // A reviewer grant (app.js PREVIEW_COURSES) opens a closed course for one signed-in account.
  const granted = id => typeof PREVIEW_COURSES !== 'undefined' && PREVIEW_COURSES.has(id);
  // An open course needs no label; '' means the pages show none.
  function status(track) {
    if (!track) return 'Archived';
    if (track.available) return '';
    if (IS_LOCAL_PREVIEW) return 'Local preview';
    return granted(track.id) ? 'Preview' : 'Under construction';
  }

  function renderCatalog() {
    window.pauseMcatTools?.();
    window.pauseDatTools?.();
    if (typeof stopTimer === 'function') stopTimer();
    const root = el('<div></div>');
    root.appendChild(topbar('academy'));
    const view = name => `${esc(sectionUrl('academy'))}${sectionUrl('academy').includes('?') ? '&' : '?'}view=${name}`;
    // Open courses first, then the ones in review, each group in catalog order.
    const ordered = [...tracks.filter(track => track.available), ...tracks.filter(track => !track.available)];
    const firstClosed = ordered.findIndex(track => !track.available);
    const numerals = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];
    const main = el(`<main class="academy-shell academy-catalog-page">
      <section class="academy-band">
        <div class="mn-wrap academy-intro">
          <span class="label">Your Academy</span>
          <h1>Choose what you want <em>to learn.</em></h1>
          <p>Find a path that fits your goal. Start with one useful session, and return to the work you save.</p>
          <div class="academy-band-actions">
            <a class="academy-primary" href="${view('today')}" id="academy-open-today">Plan my study day <span aria-hidden="true">→</span></a>
            <a class="academy-primary academy-primary--ghost" href="${esc(sectionUrl('mcat'))}" data-course="mcat">Start MCAT preparation <span aria-hidden="true">→</span></a>
          </div>
        </div>
      </section>
      <div class="mn-wrap academy-body">
        <nav class="academy-tools" aria-label="Study tools">
          <a href="${view('storage')}" data-academy-view>Study backups &amp; offline downloads</a>
          <a href="${view('portfolio')}" data-academy-view>My private portfolio</a>
          <a href="${view('curriculum')}" data-academy-view>Find lessons and connections across the Academy</a>
          <a href="${view('queue')}" data-academy-view>Optional retrieval practice</a>
        </nav>
        <div class="academy-catalog" aria-label="Learning paths">
          ${ordered
            .map(
              (
                track,
                i
              ) => `${i === 0 ? '<p class="academy-group">Open now</p>' : i === firstClosed ? '<p class="academy-group">In review</p>' : ''}<article class="academy-course${track.available ? '' : ' academy-course--closed'}">
            <span class="academy-course-num" aria-hidden="true">${track.available ? numerals[i] : ''}</span>
            <div class="academy-course-head">
              <h2><a href="${esc(sectionUrl(track.id))}" data-course="${track.id}">${esc(track.name)}</a></h2>
              <div class="academy-course-top"><span>${esc(track.kind)}</span>${status(track) ? `<span class="academy-status">${status(track)}</span>` : ''}</div>
            </div>
            <div class="academy-course-copy">
              <p>${esc(track.description)}</p>
              <dl><div><dt>For</dt><dd>${esc(track.audience)}</dd></div></dl>
              <details class="academy-course-more">
                <summary>Before you start, and what is inside</summary>
                <dl>
                  <div><dt>Before you start</dt><dd>${esc(track.prerequisites)}</dd></div>
                  <div><dt>Inside</dt><dd>${esc(track.scope)}</dd></div>
                </dl>
              </details>
            </div>
            <div class="academy-course-bottom"><span>${esc(track.time)}</span>
              <a href="${esc(sectionUrl(track.id))}" data-course="${track.id}">${track.available || IS_LOCAL_PREVIEW || granted(track.id) ? esc(track.action) : 'View course status'} <span aria-hidden="true">→</span></a>
            </div>
          </article>`
            )
            .join('')}
        </div>
        <details class="academy-review-note">
          <summary>About course status and review</summary>
          <p>Course material is not yet independently reviewed. A course's presence here describes its available material, not a qualification or a guarantee of learning outcomes.</p>
          <p>MCAT preparation is free forever. Your work stays on this device unless you choose to use an account or share it.</p>
        </details>
      </div>
    </main>`);
    main.querySelectorAll('[data-course]').forEach(link => {
      link.addEventListener('click', event => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        navigateSection(link.dataset.course);
      });
    });
    main.querySelectorAll('#academy-open-today, [data-academy-view]').forEach(
      link =>
        (link.onclick = event => {
          if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
          event.preventDefault();
          history.pushState({}, '', event.currentTarget.getAttribute('href'));
          openSection('academy');
        })
    );
    root.appendChild(main);
    setView(root);
  }

  window.CortexAcademy = Object.freeze({ tracks: Object.freeze(tracks), status, renderCatalog });
})();
