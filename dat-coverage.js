/* DAT coverage map (DAT-12), /dat?view=coverage: every outline category with its lessons,
   practice and missing topics. The counting is McatCoverage.rows, unchanged; this file only
   feeds it DAT banks and draws the page. Reads the outline and banks, writes nothing. */
(function () {
  'use strict';
  function rows() {
    const { outline, course, questions, cards, rc } = window.DAT;
    // Reading questions carry a skill (rc-1); the outline category is the same id in capitals.
    const reading = (rc?.passages || []).flatMap(p =>
      (p.questions || []).map(q => ({ ...q, category: q.skill.toUpperCase() }))
    );
    return window.McatCoverage.rows(outline, course, {
      questions: [...questions, ...reading],
      sci: [],
      cars: [],
      cards,
    });
  }
  function practiceText(row) {
    if (row.section === 'pat') return 'Unlimited generated figures';
    return `${row.practiceCount} ${row.practiceCount === 1 ? 'question' : 'questions'}`;
  }
  function lessonText(row) {
    return row.lessons.length
      ? `${row.lessons.length} ${row.lessons.length === 1 ? 'lesson' : 'lessons'}`
      : 'No lesson yet';
  }
  function area(row) {
    const params = window.DatCourse.practiceParams(row.id);
    return `<details class="coverage-area" data-dat-category="${esc(row.id)}"><summary><span><b>${esc(row.id)}</b> ${esc(row.title)}</span><small>${lessonText(row)} · ${practiceText(row)}</small></summary>
      <div class="coverage-area-body">
        <h3>Lessons</h3>${row.lessons.length ? `<ul class="coverage-objectives">${row.lessons.map(u => `<li><a data-dat-go href="${esc(datUrl({ view: 'course', unit: u.id }))}">${esc(u.title)}</a><p>${esc(u.subtitle)}</p></li>`).join('')}</ul>` : '<p>Not written yet. Practice is still open below.</p>'}
        <h3>Topics without a lesson</h3><p>${row.missingTopics.length ? esc(row.missingTopics.join(' · ')) : 'Every topic group listed here has an introduction.'}</p>
        <p class="course-caption">${practiceText(row)} · ${row.cardCount} quick ${row.cardCount === 1 ? 'card' : 'cards'}</p>
        <a class="btn" data-dat-go href="${esc(datUrl(params))}">Practice this area</a>
      </div></details>`;
  }
  function render() {
    const { outline, course } = window.DAT;
    if (!outline || !course) return window.renderDatCourseHome();
    const data = rows(),
      params = new URLSearchParams(location.search),
      asked = params.get('section');
    const main = el(`<main class="course-page course-workspace coverage-page dat-coverage">
      <header class="course-progress-heading"><span class="course-eyebrow">DAT / COVERAGE</span><h1>What is here, and what is missing.</h1><p>Every area of the DAT outline, with the lessons and practice Cortex has for it today. Your own results are in Progress.</p></header>
      <div class="course-coverage"><span><b>${course.units.length}</b> lessons</span><span><b>${data.filter(row => row.lessons.length).length}/${data.length}</b> areas with a lesson</span><span><b>${data.reduce((n, row) => n + row.practiceCount, 0)}</b> practice questions, plus generated figures</span></div>
      <form class="coverage-filters" aria-label="Filter the coverage map">
        <label>Find a topic<input type="search" name="query" value="${esc(params.get('q') || '')}" placeholder="Mitosis, kinetics, folding…"></label>
        <label>Section<select name="section"><option value="all">All sections</option>${Object.entries(outline.sections)
          .map(([key, s]) => `<option value="${key}"${key === asked ? ' selected' : ''}>${esc(s.name)}</option>`)
          .join('')}</select></label>
        <label class="coverage-gap"><input type="checkbox" name="gaps"${params.get('gaps') === '1' ? ' checked' : ''}>Only areas with no lesson</label>
      </form>
      <p class="course-caption" role="status" id="dat-coverage-count"></p><div id="dat-coverage-results">${data.map(area).join('')}</div>
      <p class="course-notice" id="dat-coverage-empty" hidden>No matching areas. Try a broader topic or clear the filters.</p>
      <p class="course-caption" id="dat-coverage-ochem">${esc(outline.ochemGoLive)}</p>
      <p class="course-caption">${esc(outline.scope)} Counts describe the material, not complete exam coverage. <a href="${esc(outline.sourceUrl)}" target="_blank" rel="noopener">Official ADA page ↗</a></p>
      <a class="btn" data-dat-go href="${esc(datUrl({ view: 'course' }))}">Open lessons</a>
    </main>`);
    const form = main.querySelector('form'),
      areas = [...main.querySelectorAll('[data-dat-category]')];
    // Areas are drawn once and hidden by filter, so an open area and its links stay as they were.
    function update() {
      const query = form.elements.query.value.trim(),
        section = form.elements.section.value,
        gaps = form.elements.gaps.checked;
      let shown = 0;
      data.forEach((row, i) => {
        const text = [row.id, row.title, ...row.topics, ...row.lessons.flatMap(u => [u.title, u.subtitle])];
        const match =
          (section === 'all' || section === row.section) &&
          (!gaps || !row.lessons.length) &&
          text.join(' ').toLowerCase().includes(query.toLowerCase());
        areas[i].hidden = !match;
        if (match) shown++;
      });
      main.querySelector('#dat-coverage-count').textContent = `${shown} of ${data.length} areas shown.`;
      main.querySelector('#dat-coverage-empty').hidden = shown > 0;
      main.querySelector('#dat-coverage-ochem').hidden = section !== 'all' && section !== 'ochem';
      history.replaceState(
        history.state,
        '',
        datUrl({
          view: 'coverage',
          q: query || null,
          section: section === 'all' ? null : section,
          gaps: gaps ? 1 : null,
        })
      );
    }
    form.addEventListener('submit', event => event.preventDefault());
    form.addEventListener('input', update);
    datDataNotice(main);
    datView(main);
    update();
  }
  window.DatCoverage = { render, rows };
})();
