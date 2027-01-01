/* Practitioner projects: a task, an editor with a small example, a check, a memo, and two files to show. */
let neuroProjectCatalog = null,
  neuroProjectLoading = null,
  neuroProjectGeneration = 0,
  neuroProjectJob = null;
const projectCore = () => NeuroProjectCore;
const projectIds = [
  'neural-signal-viewer',
  'spike-detector',
  'noise-smoother',
  'leftright-decoder',
  'cursor-simulator',
  'closed-loop-capstone',
];
const projectLabels = {
  result: 'What did you find?',
  limitation: 'What can this result not tell you?',
  next: 'What would you test next?',
};
// The same three answers in the report, which the student shows to other people.
const projectReportLabels = {
  result: 'What I found',
  limitation: 'What this result cannot tell',
  next: 'What I would test next',
};
const projectId = prefix => `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
function neuroMilestonePassed(id) {
  return projectCore().completed(NEURO_PROG.projects?.[id]);
}
// A project needs certain units, named by id, so new units can join the course without locking it.
const neuroProjectUnit = ids => Math.max(...ids.map(id => neuroUnitNumber({ id })));
const neuroUnitsDone = ids => ids.every(id => NEURO_PROG.pathDone.includes(id));
function neuroMilestoneRequirement(ms) {
  if (!neuroUnitsDone(ms.requires)) return `Unlocks after Unit ${neuroProjectUnit(ms.requires)}`;
  const prior = projectIds[projectIds.indexOf(ms.id) - 1];
  if (prior && !neuroMilestonePassed(prior) && !NEURO_PROG.milestones?.[prior]?.passed) {
    const title = NEURO.milestones?.milestones.find(item => item.id === prior)?.title;
    return title ? `Unlocks after ${title}` : 'Unlocks after the preceding project';
  }
  return 'In development';
}
function neuroMilestoneUnlocked(ms) {
  if (NEURO_PROG.projects?.[ms.id]?.current || NEURO_PROG.milestones?.[ms.id]?.passed) return true;
  const prior = projectIds[projectIds.indexOf(ms.id) - 1];
  return (
    ms.status === 'live' &&
    neuroUnitsDone(ms.requires) &&
    (!prior || neuroMilestonePassed(prior) || NEURO_PROG.milestones?.[prior]?.passed)
  );
}
function neuroProjectRoute(id, runId) {
  const url = new URL(sectionUrl('neuro'), location.origin);
  url.searchParams.set('project', id);
  if (runId) url.searchParams.set('run', runId);
  if (url.pathname + url.search === location.pathname + location.search) return;
  // Only the run changed (Start, history, popstate re-route): replace so Back still leaves the project.
  const sameProject = new URLSearchParams(location.search).get('project') === id;
  history[sameProject ? 'replaceState' : 'pushState']({}, '', url.pathname + url.search);
}
async function loadNeuroProjects() {
  if (neuroProjectCatalog) return neuroProjectCatalog;
  if (!neuroProjectLoading)
    neuroProjectLoading = fetch('data/neuro-projects.json?v=5')
      .then(async response => {
        if (!response.ok) throw Error('The project collection did not download.');
        const data = await response.json();
        if (
          data.version !== 1 ||
          !Array.isArray(data.projects) ||
          new Set(data.projects.map(p => p.id)).size !== data.projects.length
        )
          throw Error('The project collection is invalid.');
        data.projects.forEach(projectCore().validateProject);
        for (const project of data.projects)
          if (!(await projectCore().verifyInputs(project)))
            throw Error('The project inputs do not match their recorded version.');
        neuroProjectCatalog = data;
        return data;
      })
      .finally(() => {
        neuroProjectLoading = null;
      });
  return neuroProjectLoading;
}
const projectRuns = group =>
  [group?.current, ...(group?.history || []), ...(group?.earlier || [])].filter(work => work?.runId);
const projectNumber = id => `Project ${projectIds.indexOf(id) + 1} of ${projectIds.length}`;
function projectFrame(body) {
  const root = el('<div></div>');
  root.appendChild(topbar('neuro'));
  root.appendChild(
    el(
      `<main class="neuro-page neuro-inner nx-bench nx-codepage" id="main"><section class="neuro-body nx-project"><button class="backbtn topback" id="project-back">&larr; Neuroengineering</button>${body}</section></main>`
    )
  );
  root.querySelector('#project-back').onclick = () => renderNeuroEngineering();
  setView(root);
  return root;
}
const projectNotice = (title, text) =>
  projectFrame(
    `<h1 class="neuro-h1">${esc(title)}</h1><p class="neuro-unit-sub" id="project-status" role="status">${esc(text)}</p>`
  );
async function renderNeuroMilestone(id) {
  const token = ++neuroProjectGeneration;
  neuroProjectJob?.abort();
  const params = new URLSearchParams(location.search),
    requested = params.get('project') === id ? params.get('run') : null;
  neuroProjectRoute(id, requested);
  const group = NEURO_PROG.projects?.[id];
  const saved = requested ? projectRuns(group).find(work => work.runId === requested) : group?.current;
  if (saved) {
    try {
      if (!(await projectCore().verifyInputs(saved.content))) throw Error('Input mismatch');
    } catch {
      StudyStorage.sessionFailed();
      projectNotice(
        'The saved project inputs could not be verified.',
        'The original saved record has been kept for recovery.'
      );
      return;
    }
    if (token !== neuroProjectGeneration || new URLSearchParams(location.search).get('project') !== id) return;
    if (projectCore().interrupt(saved) && !saveNeuroProg()) return;
    neuroProjectRoute(id, saved.runId);
    renderNeuroProjectWork(saved, group.current === saved);
    return;
  }
  if (requested) {
    projectNotice(
      'This saved project is not in this workspace.',
      'Your other work has been kept. Go back and open the project from the course page.'
    );
    return;
  }
  const loading = projectNotice('Opening project…', 'Loading the task and its inputs.');
  let data;
  try {
    [, data] = await Promise.all([loadNeuro(), loadNeuroProjects()]);
    await loadNeuroMilestones();
  } catch (error) {
    if (token === neuroProjectGeneration && loading.isConnected) {
      loading.querySelector('h1').textContent = 'The project could not open.';
      loading.querySelector('#project-status').textContent = error.message;
      const button = el('<button class="btn btn-solid" id="project-retry">Try again</button>');
      button.onclick = () => renderNeuroMilestone(id);
      loading.querySelector('.nx-project').appendChild(button);
    }
    return;
  }
  if (token !== neuroProjectGeneration || !loading.isConnected) return;
  const project = data.projects.find(p => p.id === id),
    ms = NEURO.milestones?.milestones?.find(m => m.id === id);
  if (!project || !ms) {
    projectNotice('This project is unavailable.', 'No saved work has been changed.');
    return;
  }
  const unlocked = neuroMilestoneUnlocked(ms),
    cases = project.checks.cases.length;
  const root = projectFrame(
    `<span class="neuro-eyebrow">${projectNumber(id)}</span><h1 class="neuro-h1">${esc(project.title)}</h1>
    <p class="neuro-unit-sub">${esc(project.objective)}</p>
    <div class="nx-ex nx-project-start">
      <div class="nx-ex-brief">
        <div class="neuro-block nx-task"><span class="label">The question</span><p class="neuro-prose">${esc(project.question)}</p></div>
        <div class="neuro-block"><span class="label">How it goes</span><ol class="nx-steps">
          <li>Write the function. A starter with numbered steps stands ready.</li>
          <li>Try it on a small example with Run.</li>
          <li>Write down what you expect, then check your function on ${cases} cases.</li>
          <li>Answer three short questions about your result.</li>
          <li>Download your code and a report that you can show to others.</li></ol></div>
        <p class="nx-fine">Plan ${project.previousProject === projectIds[4] ? 'one to two hours' : '30 to 60 minutes'}. You can stop at any time, because your work is saved as you type. Python runs in your browser, with NumPy if you want it.</p>
        <div class="nx-stage-foot"><button class="btn btn-solid" id="project-start" ${unlocked ? '' : 'disabled'}>Start the project</button>${unlocked ? '' : `<p class="nx-stage-next">${esc(neuroMilestoneRequirement(ms))}</p>`}</div>
      </div>
      <div class="nx-project-look">${projectPreview(project)}${projectSources(project)}</div>
    </div>`
  );
  root.querySelector('#project-start').onclick = () => {
    if (StudyStorage.paused || !unlocked) return;
    NEURO_PROG.projects ||= {};
    const work = projectCore().create(project, projectId('project'));
    NEURO_PROG.projects[id] = { ...group, current: work, history: group?.history || [] };
    if (saveNeuroProg()) {
      neuroProjectRoute(id, work.runId);
      renderNeuroProjectWork(work, true);
    }
  };
}

/* ---------- values in words: one line per value, one sentence per mistake ---------- */
const projectRound = value =>
  typeof value === 'number'
    ? Number(neuroNumber(value))
    : Array.isArray(value)
      ? value.map(projectRound)
      : value && typeof value === 'object'
        ? Object.fromEntries(Object.entries(value).map(([key, item]) => [key, projectRound(item)]))
        : value;
// Short values stand in full. Long lists show how they start and how long they are.
function projectShort(value, room = 64) {
  const whole = neuroPyRepr(projectRound(value));
  if (whole.length <= room) return whole;
  if (Array.isArray(value)) {
    const shape = [];
    let inner = value;
    for (let at = value; Array.isArray(at); at = at[0]) {
      shape.push(at.length);
      inner = at;
    }
    if (inner[0] && typeof inner[0] === 'object')
      return `[${projectShort(inner[0], room)}, …] (${value.length} entries)`;
    return `${'['.repeat(shape.length)}${inner.slice(0, 5).map(projectRound).join(', ')}, …${']'.repeat(shape.length)} (${shape.join(' × ')} values)`;
  }
  if (value && typeof value === 'object')
    return `{${Object.entries(value)
      .map(([key, item]) => `'${key}': ${projectShort(item, 24)}`)
      .join(', ')}}`;
  return `${whole.slice(0, room)}…`;
}
// The names of the inputs, as the starter's first line gives them.
const projectParameters = p =>
  (/def \w+\(([^)]*)\)/.exec(p.starter)?.[1] || '')
    .split(',')
    .map(name => name.trim())
    .filter(Boolean);
// The inputs of one case as lines of Python, shortened to read.
function projectInputLines(p, args) {
  const names = projectParameters(p);
  return args.flatMap((value, i) => {
    const name = names[i] || `input_${i + 1}`;
    return value && typeof value === 'object' && !Array.isArray(value)
      ? Object.entries(value).map(([key, item]) => `${name}["${key}"] = ${projectShort(item)}`)
      : `${name} = ${projectShort(value)}`;
  });
}
// The same inputs in full, with the call below them: ready to paste under a function and press Run.
function projectInputCode(p, args) {
  const names = args.map((_, i) => projectParameters(p)[i] || `input_${i + 1}`);
  return `${names.map((name, i) => `${name} = ${neuroPyRepr(args[i])}`).join('\n')}\nprint(${p.checks.function}(${names.join(', ')}))\n`;
}
const projectCall = (p, args) => `${p.checks.function}(${args.map(value => projectShort(value, 48)).join(', ')})`;
const projectKind = value =>
  value === null || value === undefined
    ? 'nothing (None)'
    : Array.isArray(value)
      ? 'a list'
      : typeof value === 'object'
        ? 'a dictionary'
        : { string: 'a text', boolean: 'True or False' }[typeof value] || 'a number';
const projectQuoted = keys =>
  keys
    .map(key => `"${key}"`)
    .join(', ')
    .replace(/, ([^,]*)$/, ' and $1');
// Two spellings of one key: other capitals or underscores, a missing ending, one or two wrong letters.
function projectLooksLike(a, b) {
  const [x, y] = [a, b].map(key => key.toLowerCase().replace(/[^a-z0-9]/g, ''));
  if (!x || !y) return false;
  if (x === y || (Math.min(x.length, y.length) >= 3 && (x.startsWith(y) || y.startsWith(x)))) return true;
  let row = Array.from({ length: y.length + 1 }, (_, i) => i);
  for (let i = 1; i <= x.length; i++)
    row = row.reduce((next, up, j) => {
      next.push(j ? Math.min(up + 1, next[j - 1] + 1, row[j - 1] + (x[i - 1] !== y[j - 1])) : i);
      return next;
    }, []);
  return row.at(-1) <= 2 && row.at(-1) < x.length / 2;
}
function projectKeySay(want, got, place) {
  const missing = Object.keys(want).filter(key => !Object.hasOwn(got, key)),
    extra = Object.keys(got).filter(key => !Object.hasOwn(want, key)),
    dictionary = place ? `The dictionary ${place}` : 'Your dictionary';
  if (!missing.length)
    return extra.length ? `${dictionary} has a key that nobody asked for: ${projectQuoted(extra)}.` : '';
  const twin = missing.length <= 2 && extra.find(key => projectLooksLike(key, missing[0]));
  return `${dictionary} has no key ${projectQuoted(missing)}.${
    twin ? ` You wrote "${twin}" instead. The spelling has to match exactly.` : ''
  }`;
}
const projectSame = (a, b) => Math.abs(a - b) <= Math.max(1e-9, 1e-7 * Math.max(Math.abs(a), Math.abs(b)));
// The first place where a result differs from the expected one, as one plain sentence. Empty: no difference.
function projectDifference(want, got, place = '') {
  if (projectKind(want) !== projectKind(got))
    return place
      ? `${place} should be ${projectKind(want)}, and your function returned ${projectKind(got)}.`
      : `Your function returned ${projectKind(got)}, and the task asks for ${projectKind(want)}${
          projectKind(want) === 'a dictionary' ? ` with the keys ${projectQuoted(Object.keys(want))}` : ''
        }.`;
  if (Array.isArray(want)) {
    if (want.length !== got.length)
      return `${place || 'The list'} has ${got.length} ${got.length === 1 ? 'entry' : 'entries'}, and ${want.length} ${want.length === 1 ? 'is' : 'are'} expected.`;
    for (let i = 0; i < want.length; i++) {
      const text = projectDifference(want[i], got[i], `${place}[${i}]`);
      if (text) return text;
    }
    return '';
  }
  if (want && typeof want === 'object') {
    const keys = projectKeySay(want, got, place);
    if (keys) return keys;
    for (const key of Object.keys(want)) {
      const text = projectDifference(want[key], got[key], place ? `${place}["${key}"]` : key);
      if (text) return text;
    }
    return '';
  }
  if (typeof want === 'number' ? projectSame(want, got) : want === got) return '';
  const close = typeof want === 'number' && neuroNumber(want) === neuroNumber(got),
    show = value => (close ? String(value) : projectShort(value));
  return `${place || 'The result'} is ${show(got)}, and ${show(want)} is expected.`;
}
// What went wrong in one case, in one sentence, with the line of the student's code if Python named one.
function projectCaseSay(p, spec, item, draft) {
  const failed = /^[A-Za-z_]\w*(?:Error|Exception)\b/.test(item.actual),
    source = item.line && draft.split('\n')[item.line - 1]?.trim(),
    where = source ? ` It happened in line ${item.line}: ${source}` : '',
    lesson = { solution: p.solution, checks: { cases: [spec] } };
  if (/Output limit reached/.test(item.actual))
    return 'Your code prints more than the output can hold. Print fewer lines, or take the print lines out, and check again.';
  if (spec.raises) return neuroCaseAdvice(item, draft, lesson);
  if (failed)
    return (neuroPythonPlain(item.actual, source || '', p.solution) || 'Python stopped inside your function.') + where;
  if (item.actual === 'None' || item.argsPreserved === false) return neuroCaseAdvice(item, draft, lesson);
  const text = Object.hasOwn(item, 'value')
    ? projectDifference(spec.expected, item.value)
    : neuroCaseAdvice(item, draft, lesson);
  if (text) return text;
  if (/\bnan\b/.test(item.actual))
    return 'Your result contains nan, which means "not a number". NumPy gives it when there is nothing to average.';
  return /\(/.test(item.actual)
    ? 'The numbers are right, but they stand in round brackets. That is a tuple. The task asks for a list, so use square brackets.'
    : 'Compare the two results below and find the first place where they differ.';
}

/* ---------- pictures and tables of a result ---------- */
const projectCell = value => (Number.isFinite(value) ? neuroNumber(value) : '?');
const projectSeriesOf = (value, length) =>
  Array.isArray(value) && value.length === length && value.every(Number.isFinite);
// The course's comparison table, with the rows that are wrong marked. Their text says so too.
function projectTable(label, head, rows, off = []) {
  return `<div class="nx-table" role="region" tabindex="0" aria-label="${esc(label)}"><table><thead><tr>${head.map(cell => `<th scope="col">${esc(cell)}</th>`).join('')}</tr></thead><tbody>${rows
    .map(
      (row, i) =>
        `<tr${off.includes(i) ? ' class="is-off"' : ''}><th scope="row">${esc(row[0])}</th>${row
          .slice(1)
          .map((cell, j) => `<td data-label="${esc(head[j + 1])}">${esc(cell)}</td>`)
          .join('')}</tr>`
    )
    .join('')}</tbody></table></div>`;
}
// Several runs in one picture with one scale. Every line has its own stroke, not only its own color.
function projectLines({ title, description, source, lines, xLabel, yLabel, step, ticks, spans = [] }) {
  const all = lines.flatMap(line => line.values),
    low = Math.min(...all),
    high = Math.max(...all),
    pad = (high - low || 2) * 0.08,
    count = Math.max(...lines.map(line => line.values.length)),
    y = value => 190 - ((value - low + pad) / (high - low + 2 * pad)) * 158;
  const draw = ({ W, L, R, tick, name }) => {
    const x = i => L + (i / (count - 1 || 1)) * (R - 10 - L);
    return `<svg viewBox="0 0 ${W} 245" role="img" aria-label="${esc(title)}: ${esc(xLabel)} and ${esc(yLabel)}">
      <title>${esc(title)}</title><desc>${esc(description)} Exact values follow in a table.</desc>
      ${spans.map(span => `<rect class="neuro-fig-band" x="${x(span.start)}" y="30" width="${x(span.end) - x(span.start)}" height="160"><title>${esc(span.label)}</title></rect>`).join('')}
      <path class="neuro-fig-grid" d="${ticks.map(value => `M${L} ${y(value)}H${R}`).join('')}" fill="none"/>
      <path class="neuro-fig-axis" d="M${L} 30V190H${R}" fill="none"/>
      <g class="neuro-fig-text" font-size="13">${ticks.map(value => `<text x="${tick}" y="${y(value) + 4}" text-anchor="end">${Number(value.toPrecision(3))}</text>`).join('')}
        <text x="${L - 3}" y="210">0</text><text x="${R - 10}" y="210" text-anchor="end">${neuroNumber((count - 1) * step)}</text>
        <text x="${(L + R - 10) / 2}" y="237" text-anchor="middle">${esc(xLabel)}</text>${neuroYLabel({ name }, 115, yLabel)}</g>
      ${lines.map(line => `<polyline class="nx-run is-${line.kind}" points="${line.values.map((value, i) => `${x(i).toFixed(1)},${y(value).toFixed(1)}`).join(' ')}"/>`).join('')}</svg>`;
  };
  const key = `<ul class="nx-key">${lines.map(line => `<li><svg viewBox="0 0 34 10" aria-hidden="true"><path class="nx-run is-${line.kind}" d="M1 5H33"/></svg>${esc(line.label)}</li>`).join('')}</ul>`;
  return neuroFigureFrame(
    { title, description, source },
    draw,
    key,
    neuroFigureTable(
      [xLabel, ...lines.map(line => line.label)],
      Array.from({ length: count }, (_, i) => [
        neuroNumber(i * step),
        ...lines.map(line => (i < line.values.length ? neuroNumber(line.values[i]) : '')),
      ])
    )
  );
}
// Training and held-out points, the student's line between the two sides, and a ring around every wrong one.
function projectPoints({ title, description, source, points, weights, bias, margin = 0, xLabel, yLabel }) {
  const range = key => {
      const values = points.map(point => point[key]);
      return [Math.floor(Math.min(...values) - 0.5), Math.ceil(Math.max(...values) + 0.5)];
    },
    [x0, x1] = range('x'),
    [y0, y1] = range('y'),
    y = value => 190 - ((value - y0) / (y1 - y0)) * 160;
  const [a, b] = weights,
    size = a * a + b * b;
  // The point of the line that lies nearest to the middle of the picture, and the direction the line runs in.
  const mid = [(x0 + x1) / 2, (y0 + y1) / 2],
    off = size ? (a * mid[0] + b * mid[1] + bias) / size : 0,
    foot = [mid[0] - a * off, mid[1] - b * off],
    far = (100 * (x1 - x0 + y1 - y0)) / (Math.sqrt(size) || 1),
    wide = size ? margin / size : 0;
  // The strip in which the score stays inside the margin runs along the line on both sides.
  const strip = [
    [1, 1],
    [1, -1],
    [-1, -1],
    [-1, 1],
  ].map(([side, end]) => [foot[0] + side * a * wide - end * b * far, foot[1] + side * b * wide + end * a * far]);
  const draw = ({ W, L, R, tick, name }) => {
    const x = value => L + ((value - x0) / (x1 - x0)) * (R - 10 - L),
      clip = `neuro-fig-clip-${++neuroFigureCount}`,
      seen = {};
    const spots = points.map(point => {
      const at = `${point.x},${point.y}`;
      // Points in the same place are drawn side by side.
      seen[at] = (seen[at] ?? -1) + 1;
      return [x(point.x) + 17 * seen[at], y(point.y), point.wrong ? 12 : 6];
    });
    // The name of a point stands above it, or on another side if a point is in the way there.
    const nameAt = ([cx, cy, reach]) => {
      const sides = [
        [cx, cy - reach - 10],
        [cx + reach + 9, cy],
        [cx - reach - 9, cy],
        [cx, cy + reach + 10],
      ];
      return (
        sides.find(([nx, ny]) =>
          spots.every(([ox, oy, r]) => Math.abs(ox - nx) >= r + 5 || Math.abs(oy - ny) >= r + 6)
        ) || sides[0]
      );
    };
    const marks = points.map((point, i) => {
      const [cx, cy] = spots[i],
        [nx, ny] = nameAt(spots[i]),
        shape = point.held
          ? `<rect x="${cx - 5.5}" y="${cy - 5.5}" width="11" height="11"`
          : `<circle cx="${cx}" cy="${cy}" r="6"`;
      return `<g class="nx-point is-${point.label > 0 ? 'plus' : 'minus'}${point.wrong ? ' is-wrong' : ''}">${point.wrong ? `<circle class="nx-point-ring" cx="${cx}" cy="${cy}" r="12"/>` : ''}${shape}/><title>${esc(`${point.held ? 'Held-out' : 'Training'} point ${point.name || ''} (${neuroNumber(point.x)}, ${neuroNumber(point.y)}), label ${point.label > 0 ? '+1' : '-1'}${point.wrong ? ', predicted wrongly' : point.unsure ? ', unsure' : ''}`)}</title>${point.name ? `<text class="neuro-fig-text" font-size="13" x="${nx}" y="${ny + 5}" text-anchor="middle">${esc(point.name)}</text>` : ''}</g>`;
    });
    return `<svg viewBox="0 0 ${W} 245" role="img" aria-label="${esc(title)}: ${esc(xLabel)} against ${esc(yLabel)}">
      <title>${esc(title)}</title><desc>${esc(description)}</desc>
      <defs><clipPath id="${clip}"><rect x="${L}" y="30" width="${R - 10 - L}" height="160"/></clipPath></defs>
      <path class="neuro-fig-axis" d="M${L} 30V190H${R}" fill="none"/>
      <g class="neuro-fig-text" font-size="13"><text x="${L}" y="210">${x0}</text><text x="${R - 10}" y="210" text-anchor="end">${x1}</text>
        <text x="${tick}" y="194" text-anchor="end">${y0}</text><text x="${tick}" y="38" text-anchor="end">${y1}</text>
        <text x="${(L + R - 10) / 2}" y="237" text-anchor="middle">${esc(xLabel)}</text>${neuroYLabel({ name }, 110, yLabel)}</g>
      ${size ? `<g clip-path="url(#${clip})">${wide ? `<polygon class="neuro-fig-band" points="${strip.map(([px, py]) => `${x(px)},${y(py)}`).join(' ')}"/>` : ''}<line class="neuro-series-threshold" x1="${x(foot[0] - b * far)}" y1="${y(foot[1] + a * far)}" x2="${x(foot[0] + b * far)}" y2="${y(foot[1] - a * far)}" stroke-width="2" stroke-dasharray="6 4"/></g>` : ''}
      ${marks.join('')}</svg>`;
  };
  const wrong = points.some(point => point.wrong);
  return neuroFigureFrame(
    { title, description, source },
    draw,
    `<p>Circles: training points. Squares: held-out points. Filled: label +1. Hollow: label -1.${size ? ' Dashed amber line: your decoder, where the score is 0.' : ''}${wide ? ' Shaded strip: the margin, where the answer is unsure.' : ''}${wrong ? ' Red ring: your prediction is wrong there.' : ''}</p>`,
    ''
  );
}
// How far one jump shoots past its target, and when the cursor stays within 5% of the jump for good.
function projectJump(positions, from, to, start, target, dt) {
  const part = positions.slice(from, to + 1),
    size = Math.abs(target - start),
    past = target > start ? Math.max(...part) - target : target - Math.min(...part);
  let settled = part.length;
  while (settled && Math.abs(part[settled - 1] - target) <= 0.05 * size) settled--;
  return { past: Math.max(0, past) / size, settled: settled < part.length ? settled * dt : null };
}
const projectPercent = share => `${Math.round(100 * share)}%`;
const projectSigned = value => (value > 0 ? '+1' : value < 0 ? '-1' : value === 0 ? '0' : '?');
function projectDecoded(points, value) {
  const score = point => value.weights[0] * point.x + value.weights[1] * point.y + value.bias;
  return points.map(point => ({
    ...point,
    score: score(point),
    unsure: point.called === 0,
    wrong: point.called !== 0 && point.called !== point.label,
  }));
}
const projectVerdict = point =>
  `${point.unsure ? 'unsure' : point.wrong ? 'wrong' : 'right'}${projectSame(point.score, 0) ? ', exactly on the line' : ''}`;
/* What a result shows: parts with a title, a picture, a sentence and a table. The page draws them. The
   report prints them without the picture for other people, so the words never say "you". A result of the
   wrong shape has nothing to show and gives an empty list. */
const PROJECT_FINDINGS = {
  signal(p, runs) {
    const value = runs[0]?.value,
      { samples, sampleRateHz: rate, units } = p.preview,
      picture = extra => neuroSeriesMarkup({ values: samples, sampleRateHz: rate, unit: units, ...extra }, 512);
    if (!value) return [];
    if (Array.isArray(value.above_indices) && Number.isFinite(value.mean)) {
      const threshold = runs[0].args[1];
      return [
        {
          title: 'The recording in numbers',
          figure: picture({
            title: 'The recording and what you counted',
            source: 'your result',
            description: 'Every dot is one sample.',
            threshold,
            thresholdLabel: 'Threshold',
            markerIndices: value.above_indices,
            markerLabel: 'the samples your function found',
          }),
          head: ['Result', 'Value'],
          rows: [
            ['Mean', `${projectCell(value.mean)} ${units}`],
            ['Smallest sample', `${projectCell(value.minimum)} ${units}`],
            ['Largest sample', `${projectCell(value.maximum)} ${units}`],
            ['Duration', `${projectCell(value.duration_s)} s`],
            [`Samples at or above ${neuroNumber(threshold)} ${units}`, `${value.sample_count} of ${samples.length}`],
            ['Their positions', value.above_indices.join(', ') || 'none'],
          ],
        },
      ];
    }
    if (Array.isArray(value.events) && Number.isFinite(value.threshold))
      return [
        {
          title: 'The events in the recording',
          lead: `The threshold is ${neuroNumber(value.threshold)} ${units}. Events below it: ${value.events.length}.`,
          figure: picture({
            title: 'The recording and your events',
            source: 'your result',
            description: 'Each white circle marks the lowest sample of one event.',
            threshold: value.threshold,
            thresholdLabel: 'Threshold',
            markerIndices: value.events.map(event => event?.index),
            markerLabel: 'the events your function found',
          }),
          head: ['Event', 'Position', 'Time', 'Amplitude', 'Width'],
          rows: value.events.map((event, i) => [
            `Event ${i + 1}`,
            projectCell(event?.index),
            `${projectCell((1000 * event?.index) / rate)} ms`,
            `${projectCell(event?.amplitude)} ${units}`,
            `${projectCell(event?.width_samples)} ${event?.width_samples === 1 ? 'sample' : 'samples'}, ${projectCell(event?.width_ms)} ms`,
          ]),
        },
      ];
    // The drift remover: every window that was checked on the signal of the first case.
    const same = runs
      .filter(
        run =>
          projectSeriesOf(run.value?.residual, samples.length) &&
          JSON.stringify(run.args[0]) === JSON.stringify(samples)
      )
      .sort((a, b) => a.args[1] - b.args[1]);
    if (!same.length) return [];
    const mean = values => values.reduce((sum, v) => sum + v, 0) / values.length,
      dip = samples.indexOf(Math.min(...samples.slice(0, 20))),
      kinds = same.length === 1 ? ['b'] : ['a', 'b', 'c'];
    return [
      {
        title: same.length > 1 ? 'One signal, three windows' : 'What is left of the signal',
        lead: p.preview.note,
        figure: projectLines({
          title: 'What is left after your baseline is gone',
          source: 'your result',
          description: 'The residual for every window, on one scale. A flat line at 0 means that nothing is left.',
          lines: same.map((run, i) => ({
            label: `Window ${run.args[1]}`,
            kind: kinds[i % 3],
            values: run.value.residual,
          })),
          xLabel: 'Time (ms)',
          yLabel: `Residual (${units})`,
          step: 1000 / rate,
          ticks: [
            Math.min(...same.flatMap(run => run.value.residual)),
            0,
            Math.max(...same.flatMap(run => run.value.residual)),
          ].filter((v, i, all) => all.indexOf(v) === i),
        }),
        head: ['Window', 'Depth of the first pulse', 'False bump after it', 'Drift left at the end'],
        rows: same.map(({ args, value: { residual } }) => [
          `Window ${args[1]}`,
          `${neuroNumber((-Math.min(...residual.slice(0, 20))).toFixed(1))} ${units}`,
          `${neuroNumber(Math.max(...residual.slice(dip + 1, dip + 17)).toFixed(1))} ${units}`,
          `${neuroNumber(mean(residual.slice(-10)).toFixed(1))} ${units}`,
        ]),
      },
    ];
  },
  decoder(p, runs) {
    const value = runs[0]?.value,
      { train, trainLabels, test, testLabels } = p.preview;
    if (
      !projectSeriesOf(value?.weights, 2) ||
      !Number.isFinite(value.bias) ||
      !projectSeriesOf(value.train_predictions, train.length) ||
      !projectSeriesOf(value.test_predictions, test.length)
    )
      return [];
    const points = (rows, labels, called, held) =>
        rows.map(([x, y], i) => ({ x, y, label: labels[i], called: called[i], held, name: held ? 'ABCDEFGH'[i] : '' })),
      seen = projectDecoded(points(train, trainLabels, value.train_predictions, false), value),
      held = projectDecoded(points(test, testLabels, value.test_predictions, true), value),
      right = list => `${list.filter(point => point.called === point.label).length} of ${list.length}`;
    return [
      {
        title: 'The line and the new points',
        lead: `Training points right: ${right(seen)}. Held-out points right: ${right(held)}. Weights: ${value.weights.map(neuroNumber).join(' and ')}. Bias: ${neuroNumber(value.bias)}.`,
        figure: projectPoints({
          title: 'Points, labels and your line',
          source: 'your result',
          description: 'The line was fitted to the circles. The squares were never shown to it.',
          points: [...seen, ...held],
          weights: value.weights,
          bias: value.bias,
          xLabel: 'Feature 1',
          yLabel: 'Feature 2',
        }),
        head: ['Point', 'Features', 'Score', 'Prediction', 'Label', 'Result'],
        rows: held.map(point => [
          `Point ${point.name}`,
          `(${point.x}, ${point.y})`,
          neuroNumber(point.score.toFixed(2)),
          projectSigned(point.called),
          projectSigned(point.label),
          projectVerdict(point),
        ]),
        off: held.flatMap((point, i) => (point.wrong ? [i] : [])),
      },
    ];
  },
  cursor(p, runs) {
    const { targets, dt } = p.preview,
      same = runs
        .filter(
          run =>
            projectSeriesOf(run.value?.positions, targets.length + 1) &&
            JSON.stringify(run.args[0]) === JSON.stringify(targets)
        )
        .sort((a, b) => a.args[2] - b.args[2]);
    if (!same.length) return [];
    const jumps = targets.flatMap((target, t) => (t && target !== targets[t - 1] ? [t] : [])),
      name = run => (run.args[2] ? `${neuroNumber(1000 * run.args[2] * dt)} ms delay` : 'No delay'),
      order = ['First', 'Second', 'Third'];
    return [
      {
        title: 'One target, three delays',
        lead: 'Overshoot is how far the cursor goes past the target, in percent of the jump. The settling time runs from the jump until the cursor stays close to the target for good. Close means within 5% of the jump.',
        figure: projectLines({
          title: 'Target and cursor for every delay',
          source: 'your result',
          description: 'All runs share one scale. Only the delay differs between them.',
          lines: [
            { label: 'Target', kind: 'target', values: targets },
            ...same.map((run, i) => ({ label: name(run), kind: ['a', 'b', 'c'][i % 3], values: run.value.positions })),
          ],
          xLabel: 'Time (s)',
          yLabel: `Position (${p.preview.units})`,
          step: dt,
          ticks: [...new Set(targets)],
        }),
        head: ['Delay', ...jumps.flatMap((_, i) => [`${order[i]} jump: overshoot`, `${order[i]} jump: settling time`])],
        rows: same.map(run => [
          name(run),
          ...jumps.flatMap((t, i) => {
            const end = jumps[i + 1] ?? targets.length,
              move = projectJump(run.value.positions, t, end, targets[t - 1], targets[t], dt);
            return [
              projectPercent(move.past),
              move.settled === null
                ? `not before the ${jumps[i + 1] ? 'next jump' : 'end'}`
                : `${neuroNumber(move.settled.toFixed(2))} s`,
            ];
          }),
        ]),
      },
    ];
  },
  pipeline(p, runs) {
    const labels = p.preview.testLabels,
      train = p.preview.example.train_labels,
      whole = ({ value, args: [data] }) => {
        const trials = data.test_trials.length;
        return (
          projectSeriesOf(value?.weights, 2) &&
          Number.isFinite(value.bias) &&
          projectSeriesOf(value.predictions, trials) &&
          [value.train_features, value.test_features].every(
            rows => Array.isArray(rows) && rows.every(row => projectSeriesOf(row, 2))
          ) &&
          value.train_features.length === data.train_trials.length &&
          value.test_features.length === trials &&
          projectSeriesOf(value.positions, trials * data.hold_steps + 1) &&
          projectSeriesOf(value.targets, trials * data.hold_steps)
        );
      },
      sessions = runs.filter(run => !run.raises && whole(run));
    if (!sessions.length || sessions[0] !== runs[0]) return [];
    const { value, args } = sessions[0],
      { hold_steps: hold, dt, margin = 0 } = args[0],
      points = (rows, truth, called, held) =>
        rows.map(([x, y], i) => ({ x, y, label: truth[i], called: called[i], held, name: held ? String(i + 1) : '' })),
      held = projectDecoded(points(value.test_features, labels, value.predictions, true), value),
      wrong = held.flatMap((point, i) => (point.wrong ? [i] : [])),
      unsure = held.flatMap((point, i) => (point.unsure ? [i] : [])),
      noted = [
        ...wrong.map(i => [i, 'wrong prediction']),
        ...unsure.map(i => [i, 'unsure, so the old target stays']),
      ].sort(([i], [j]) => i - j);
    return [
      {
        title: 'Session 1: from events to decisions',
        lead: `Test trials right: ${held.length - noted.length} of ${held.length}.${unsure.length ? ` Unsure: ${unsure.length}.` : ''} Weights: ${value.weights.map(neuroNumber).join(' and ')}. Bias: ${neuroNumber(value.bias)}.`,
        figure: projectPoints({
          title: 'Event counts and your line',
          source: 'your result',
          description: 'Every trial became two event counts. Points in the same place are drawn side by side.',
          points: [...points(value.train_features, train, train, false), ...held],
          weights: value.weights,
          bias: value.bias,
          margin,
          xLabel: 'Events on channel 1',
          yLabel: 'Events on channel 2',
        }),
        head: ['Test trial', 'Events on channel 1 and 2', 'Score', 'Prediction', 'Label', 'Result'],
        rows: held.map(point => [
          `Trial ${point.name}`,
          `${point.x} and ${point.y}`,
          neuroNumber(point.score.toFixed(2)),
          projectSigned(point.called),
          projectSigned(point.label),
          projectVerdict(point),
        ]),
        off: wrong,
      },
      {
        title: 'All sessions: what the cursor did',
        lead: `The cursor follows the predictions, right or wrong.${margin ? ' A prediction of 0 means unsure: the old target stays.' : ''}`,
        figure: projectLines({
          title: 'Session 1: target and cursor',
          source: 'your result',
          description: `Each trial holds its target for ${neuroNumber(hold * dt)} s.${noted.length ? ` Shaded: ${noted.map(([i, text]) => `trial ${i + 1} (${text})`).join(', ')}.` : ''}`,
          lines: [
            { label: 'Target from your decoder', kind: 'target', values: value.targets },
            { label: 'Cursor', kind: 'b', values: value.positions },
          ],
          xLabel: 'Time (s)',
          yLabel: 'Position (cursor units)',
          step: dt,
          ticks: [-1, 0, 1],
          spans: noted.map(([i, text]) => ({
            start: i * hold,
            end: (i + 1) * hold,
            label: `Trial ${i + 1}: ${text}`,
          })),
        }),
        head: ['Session', 'Events on channel 1/2, trial by trial', 'Predictions'],
        rows: sessions.map(run => [
          run.label,
          run.value.test_features.map(row => row.join('/')).join(', '),
          run.value.predictions.map(projectSigned).join(', '),
        ]),
      },
    ];
  },
};
function projectFindings(p, result) {
  const runs = p.checks.cases.map((item, i) => ({ ...item, value: result?.cases?.[i]?.value }));
  return PROJECT_FINDINGS[p.preview.kind](p, runs);
}
function projectPreview(p) {
  const { kind, units } = p.preview;
  if (kind === 'signal')
    return neuroSeriesMarkup(
      {
        title: 'The recording',
        values: p.preview.samples,
        sampleRateHz: p.preview.sampleRateHz,
        unit: units,
        description: p.preview.note,
      },
      512
    );
  if (kind === 'cursor')
    return neuroSeriesMarkup(
      {
        title: 'The target',
        values: p.preview.targets,
        sampleRateHz: 1 / p.preview.dt,
        unit: units,
        yLabel: 'Position',
        description: 'The cursor starts at 0 and has to follow this line.',
      },
      512
    );
  if (kind === 'decoder') {
    const point = (labels, held) => (row, i) => ({
      x: row[0],
      y: row[1],
      label: labels[i],
      held,
      name: held ? 'ABCDEFGH'[i] : '',
    });
    return projectPoints({
      title: 'The points',
      description: 'Your function gets the labels of the circles only.',
      points: [
        ...p.preview.train.map(point(p.preview.trainLabels, false)),
        ...p.preview.test.map(point(p.preview.testLabels, true)),
      ],
      weights: [0, 0],
      bias: 0,
      xLabel: 'Feature 1',
      yLabel: 'Feature 2',
    });
  }
  const { train_trials: train, test_trials: test, dt } = p.preview.example;
  return (
    neuroSeriesMarkup(
      {
        title: 'Training trial 1, channel 1',
        values: train[0][0],
        sampleRateHz: p.preview.example.sample_rate_hz,
        unit: 'µV',
        description: `One of ${2 * (train.length + test.length)} short recordings: ${train.length} training and ${test.length} test trials with two channels each.`,
      },
      512
    ) + `<p class="nx-fine">The cursor moves in steps of ${neuroNumber(1000 * dt)} ms.</p>`
  );
}

/* ---------- the student's own functions from earlier exercises and projects ---------- */
// The top-level statements of a program, each with the comment lines directly above it.
function projectStatements(code) {
  // Comments and strings are blanked out first, so a bracket or a def inside them does not count.
  // A long string leaves a backslash at the start of every further line, and that line starts nothing new.
  const bare = code
    .replace(
      /"""[\s\S]*?(?:"""|$)|'''[\s\S]*?(?:'''|$)|"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?|#[^\n]*/g,
      hit => (hit[0] === '#' ? ' ' : 's') + hit.slice(1).replace(/[^\n]/g, ' ').replace(/\n/g, '\n\\')
    )
    .split('\n');
  const lines = code.split('\n'),
    found = [];
  let depth = 0,
    note = -1;
  bare.forEach((line, i) => {
    const last = found.at(-1);
    if (!line.trim()) {
      // A comment waits for the statement below it. An empty line lets go of it.
      note = /^#/.test(lines[i]) && depth === 0 ? (note < 0 ? i : note) : -1;
      return;
    }
    const goesOn = /^(?:[\s)\]}\\]|(?:else|elif|except|finally)\b)/.test(line) || /\\$/.test(bare[i - 1] || '');
    if (depth === 0 && !goesOn) {
      if (last && /^@/.test(last.head)) last.head = line;
      else found.push({ from: note < 0 ? i : note, head: line });
    }
    if (found.length) found.at(-1).to = i;
    note = -1;
    depth = Math.max(0, depth + (line.match(/[([{]/g) || []).length - (line.match(/[)\]}]/g) || []).length);
  });
  return found.map(({ from, to, head }) => {
    const name = /^(?:async\s+def|def|class)\s+(\w+)/.exec(head)?.[1],
      value = /^([A-Za-z_]\w*)\s*(?::[^=]*)?=(?!=)/.exec(head)?.[1];
    return {
      from,
      to,
      text: lines.slice(from, to + 1).join('\n'),
      kind: name ? 'def' : /^(?:import|from)\b/.test(head) ? 'import' : value ? 'value' : 'other',
      name: name || value || '',
      prints: /^(?:print|for|while|if|with)\b/.test(head) && /\bprint\s*\(/.test(bare.slice(from, to + 1).join('\n')),
    };
  });
}
// The names a statement takes from outside. The parameters and variables of a function are its own.
function projectOutside(text) {
  const names = part => part.match(/[A-Za-z_]\w*/g) || [],
    needs = new Set(names(text)),
    head = /^(?:async +)?def +\w+\(([^)]*)\)/m.exec(text);
  if (!head) return needs;
  const lists = [...text.matchAll(/\bfor +([\w ,]{1,80}?) in\b/g)];
  // With a function inside the function, a variable may belong to only one of them. Then it counts as needed.
  if (!/^[ \t]+(?:async +)?def\b/m.test(text)) lists.push(...text.matchAll(/^[ \t]([\w \t,]+)=(?!=)/gm));
  const own = head[1]
    .split(',')
    .map(names)
    .filter(([name, ...rest]) => !rest.includes(name))
    .map(([name]) => name)
    .concat(lists.flatMap(([, list]) => names(list)));
  const shared = [...text.matchAll(/^[ \t]+global\b(.*)$/gm)].flatMap(([, list]) => names(list));
  for (const name of own) if (!shared.includes(name)) needs.delete(name);
  return needs;
}
// The statements that make up a program, and the values they use. What is left over are trial lines.
function projectKept(parts, wanted) {
  const keep = new Set(parts.filter(wanted));
  // The set grows while it is walked, so a value that another value needs comes along too.
  for (const part of keep) {
    const needs = projectOutside(part.text);
    for (const value of parts) if (value.kind === 'value' && needs.has(value.name)) keep.add(value);
  }
  return keep;
}
// The newest code of the student that passed a given exercise or project.
function projectOwnCode(id) {
  const works = projectIds.includes(id)
    ? projectRuns(NEURO_PROG.projects?.[id])
    : [
        NEURO_PROG.code?.[id]?.current,
        NEURO_PROG.code?.[id]?.before,
        ...Object.values(NEURO_PROG.units || {}).flatMap(unit => [unit.codeWork, unit.before?.codeWork]),
      ];
  return works
    .filter(work => work?.content?.id === id && work.content.checks?.function)
    .flatMap(work =>
      (work.attempts || [])
        .filter(attempt => attempt.passed || attempt.result?.passed)
        .map(attempt => ({
          name: work.content.checks.function,
          code: attempt.draft,
          at: attempt.at || attempt.startedAt,
        }))
    )
    .sort((a, b) => b.at - a.at)[0];
}
/* Puts the functions of one program above the project's own function. Trial lines such as print(...)
   stay behind; imports and the values the functions use come along. A name that is already there is
   left alone, and reported when its code is a different one. */
function projectInsert(draft, code, target) {
  const parts = projectStatements(code),
    have = projectStatements(draft),
    keep = projectKept(parts, part => part.kind === 'def' || part.kind === 'import');
  const same = part => have.some(other => other.text.trim() === part.text.trim()),
    taken = part => part.name && have.find(other => other.name === part.name),
    fresh = parts.filter(part => keep.has(part) && !same(part)),
    added = fresh.filter(part => !taken(part)),
    imports = added.filter(part => part.kind === 'import').map(part => part.text),
    rest = added.filter(part => part.kind !== 'import').map(part => part.text),
    lines = draft.split('\n'),
    at = have.find(part => part.name === target)?.from ?? 0;
  if (rest.length) lines.splice(at, 0, ...rest.join('\n\n\n').split('\n'), '', '');
  if (imports.length) {
    const last = have.filter(part => part.kind === 'import' && part.to < at).at(-1);
    lines.splice(last ? last.to + 1 : 0, 0, ...imports, ...(last ? [] : ['', '']));
  }
  return {
    draft: lines.join('\n'),
    added: added.filter(part => part.kind === 'def').map(part => part.name),
    clash: fresh.filter(taken).map(part => part.name),
  };
}

/* ---------- running Python ---------- */
const projectNumpy = code => /^\s*(?:from\s+numpy\b|import\s[^\n#]*\bnumpy\b)/m.test(code);
/* The student's code is compiled as its own file, so Python names its real line numbers. The project's
   function is then wrapped: NumPy numbers and arrays in its result become plain ones. */
function projectScript(code, name) {
  const wrap = `
def _cortex_plain(value):
    if hasattr(value, 'tolist'):
        return value.tolist()
    if isinstance(value, dict):
        return {_cortex_plain(key): _cortex_plain(item) for key, item in value.items()}
    if type(value) in (list, tuple):
        return type(value)(_cortex_plain(item) for item in value)
    return value
def _cortex_wrap(function):
    return lambda *args: _cortex_plain(function(*args))
if callable(globals().get('${name}')):
    ${name} = _cortex_wrap(${name})
`;
  return `exec(compile(${JSON.stringify(code)}, '<string>', 'exec'), globals()); exec(compile(${JSON.stringify(wrap)}, '<check>', 'exec'), globals())`;
}
// The small example of a project. Runs saved before it existed use their shortest ordinary case.
function projectExample(p) {
  if (p.example) return p.example;
  const size = item => JSON.stringify(item.args).length;
  return p.checks.cases.filter(item => !item.raises).sort((a, b) => size(a) - size(b))[0];
}
async function projectEvaluate(p, code, check, options) {
  const cases = check ? p.checks.cases : [{ label: 'Small example', ...projectExample(p) }],
    lesson = { ...p, checks: { ...p.checks, cases, captureResultIndices: cases.map((_, i) => i) } };
  const result = await neuroCodeEvaluateOJT(projectScript(code, p.checks.function), lesson, options.onStatus, {
    signal: options.signal,
    packages: projectNumpy(code) ? ['numpy'] : [],
    source: code,
  });
  if (result.cases) {
    // A saved check keeps the results its pictures need and the one that failed first.
    const failed = result.cases.findIndex(item => !item.passed);
    result.cases.forEach((item, i) => {
      if (check && i !== failed && !p.checks.captureResultIndices.includes(i)) delete item.value;
    });
  }
  delete result.explanation;
  return result;
}
// Python that never started says nothing about the code, so it does not count as a check.
const projectNoPython = result => NEURO_PY_NOT_STARTED.includes(result.reason);
// Why there are no case results, as a headline and one sentence.
function projectStopSay(result, p) {
  const text = String(result.stderr || '');
  if (projectNoPython(result))
    return [
      'Python could not start',
      result.reason === 'busy'
        ? 'Another Python run is still active. Wait a moment and try again.'
        : result.reason === 'unsupported'
          ? 'This browser cannot run Python. You can still write your code here and run it on a computer.'
          : NEURO_PY_NOT_LOADED,
    ];
  if (result.reason === 'stopped') return ['Stopped', 'You stopped this run. Your code is saved.'];
  if (result.reason === 'timeout')
    return [
      'Python ran for 10 seconds without an end',
      'Look for a loop that never stops. In a while loop, the value in its condition has to change every time.',
    ];
  if (/Define the function/.test(text))
    return [
      `There is no function called ${p.checks.function}`,
      `The check looks for this exact name. Keep the first line of the starter: ${/def [^\n]+/.exec(p.starter)?.[0] || ''}`,
    ];
  if (/Output limit reached/.test(text))
    return ['Too much was printed', 'Print fewer lines, or take the print lines out, and try again.'];
  return ['Python stopped before it reached your function', ''];
}

/* ---------- what the student takes along ---------- */
const projectFile = p =>
  p.title
    .split(' + ')[0]
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
function projectWrap(text, width, indent = '') {
  const lines = [''];
  for (const word of text.split(/\s+/)) {
    if (lines.at(-1) && indent.length + lines.at(-1).length + word.length + 1 > width) lines.push('');
    lines[lines.length - 1] += (lines.at(-1) ? ' ' : '') + word;
  }
  return lines.map(line => indent + line).join('\n');
}
const projectPyNumber = value => (Math.abs(value) < 1e-12 ? '0' : String(Number(value.toPrecision(10))));
/* A value as Python source. It stays on one line if it fits. Long lists of numbers are wrapped, and
   repeats are written the short way: [0] * 5 + [1] * 55. */
function projectPy(value, indent = 0, used = 0) {
  if (typeof value === 'number') return projectPyNumber(value);
  if (typeof value === 'string') return JSON.stringify(value);
  if (!value || typeof value !== 'object') return neuroPyRepr(value);
  const list = Array.isArray(value),
    [open, close] = list ? '[]' : '{}',
    pad = ' '.repeat(indent + 4),
    entries = list ? value.map(item => ['', item]) : Object.entries(value).map(([key, item]) => [`"${key}": `, item]);
  if (list && value.length > 20 && value.every(item => typeof item === 'number')) {
    const runs = [];
    for (const item of value)
      if (runs.length && runs.at(-1)[0] === item) runs.at(-1)[1]++;
      else runs.push([item, 1]);
    if (runs.length <= 6) return runs.map(([item, times]) => `[${projectPyNumber(item)}] * ${times}`).join(' + ');
    const rows = projectWrap(value.map(item => projectPyNumber(item) + ',').join(' '), 100, pad);
    return `[\n${rows}\n${' '.repeat(indent)}]`;
  }
  const parts = entries.map(([key, item]) => key + projectPy(item, indent + 4, key.length)),
    flat = open + parts.join(', ') + close;
  return flat.length + indent + used <= 98 && !flat.includes('\n')
    ? flat
    : `${open}\n${parts.map(part => `${pad}${part},\n`).join('')}${' '.repeat(indent)}${close}`;
}
const PROJECT_RUNNER = `def check_plain(value):
    """NumPy numbers and arrays become plain ones. Lists and dictionaries become fresh copies."""
    if hasattr(value, "tolist"):
        value = value.tolist()
    if isinstance(value, dict):
        return {key: check_plain(item) for key, item in value.items()}
    if isinstance(value, list):
        return [check_plain(item) for item in value]
    return value


def check_same(got, wanted):
    """Compare two results. Numbers may differ in their last digits."""
    if isinstance(wanted, dict):
        same_keys = isinstance(got, dict) and got.keys() == wanted.keys()
        return same_keys and all(check_same(got[key], wanted[key]) for key in wanted)
    if isinstance(wanted, list):
        same_length = isinstance(got, list) and len(got) == len(wanted)
        return same_length and all(map(check_same, got, wanted))
    if isinstance(wanted, (int, float)) and isinstance(got, (int, float)):
        return abs(got - wanted) <= max(1e-9, 1e-7 * max(abs(got), abs(wanted)))
    return got == wanted


def check_text(value):
    """A result as short text: numbers rounded, long lists cut."""
    if isinstance(value, float):
        return f"{value + 0:.5g}"
    if isinstance(value, dict):
        return "{" + ", ".join(f"{key} {check_text(item)}" for key, item in value.items()) + "}"
    if isinstance(value, list):
        shown = ", ".join(check_text(item) for item in value[:6])
        return f"[{shown}]" if len(value) <= 6 else f"[{shown}, ...] ({len(value)} values)"
    return str(value)


def check_all():
    """Call the function with every listed input and print a short report."""
    print(TITLE)
    print()
    passed, first = 0, None
    for number, case in enumerate(CASES, start=1):
        inputs = check_plain(case["inputs"])
        try:
            got = check_plain(FUNCTION(*inputs.values()))
            right = "raises" not in case and check_same(got, case["expected"])
            if inputs != case["inputs"]:
                right, got = False, "the input list was changed"
        except Exception as error:
            got = f"{type(error).__name__}: {error}"
            right = case.get("raises") == type(error).__name__
        print("  PASS" if right else "  FAIL", f"{number}. {case['name']}")
        if not right:
            print("       returned", check_text(got))
            print("       expected", case.get("raises") or check_text(case["expected"]))
        passed += right
        first = got if number == 1 else first
    print()
    print(f"{passed} of {len(CASES)} cases passed.")
    if isinstance(first, dict):
        print()
        print(f"Result of case 1, {CASES[0]['name']}:")
        for key, value in first.items():
            print(f"  {key}: {check_text(value)}")
    return passed == len(CASES)
`;
/* The project as one Python file: the student's code, a small test runner, and the inputs as data. */
function projectExportPython(work) {
  const p = work.content,
    name = p.checks.function,
    names = projectParameters(p),
    numpy = projectNumpy(work.draft),
    helped = work.modelViewedAt ? ' The course solution was opened while I worked on it.' : '';
  // Trial lines would print into the report. They stay behind, with the inputs that were pasted for them.
  const lines = work.draft.split('\n'),
    parts = projectStatements(work.draft),
    keep = projectKept(parts, part => part.kind !== 'value' && !part.prints);
  for (const part of parts) if (!keep.has(part)) lines.fill(null, part.from, part.to + 1);
  const code = lines
    .filter(line => line !== null)
    .join('\n')
    .replace(/\n{4,}/g, '\n\n\n')
    .trim();
  // A long input is written once, under a name, and every case that needs it refers to that name.
  const known = new Map(),
    data = [];
  const refer = (key, value, indent) => {
    const json = JSON.stringify(value);
    if (json.length < 160) return projectPy(value, indent, key.length + 4);
    if (!known.has(json)) {
      const base = key.toUpperCase(),
        count = [...known.values()].filter(label => label.replace(/_\d+$/, '') === base).length;
      known.set(json, count ? `${base}_${count + 1}` : base);
      data.push(`${known.get(json)} = ${projectPy(value)}`);
    }
    return known.get(json);
  };
  const cases = p.checks.cases.map(item => {
    const inputs = item.args.map((value, i) => {
      const key = names[i] || `input_${i + 1}`;
      if (!value || typeof value !== 'object' || Array.isArray(value)) return `"${key}": ${refer(key, value, 12)}`;
      const entries = Object.entries(value).map(
        ([part, inner]) => `                "${part}": ${refer(part, inner, 16)},\n`
      );
      return `"${key}": {\n${entries.join('')}            }`;
    });
    const short = `"inputs": {${inputs.join(', ')}},`,
      given =
        short.length <= 90 && !short.includes('\n')
          ? short
          : `"inputs": {\n${inputs.map(line => `            ${line},\n`).join('')}        },`;
    const wanted = item.raises ? `"raises": "${item.raises}",` : `"expected": ${projectPy(item.expected, 8, 12)},`;
    return `    {\n        "name": ${JSON.stringify(item.label)},\n        ${given}\n        ${wanted}\n    },\n`;
  });
  return `"""${p.title}

${projectWrap(p.objective, 92)}

Run it with Python 3:  python3 ${projectFile(p)}.py
${projectWrap(
  `It calls ${name} with the inputs at the end of this file and compares every result with the expected one.${numpy ? ' It needs NumPy (python3 -m pip install numpy).' : ' Nothing else has to be installed.'}`,
  92
)}

${projectWrap(`A course project: the task and the inputs were given, the code is mine.${helped} ${p.provenance}`, 92)}
"""

${code}


# ---------------------------------------------------------------------------
# The test runner
# ---------------------------------------------------------------------------

${PROJECT_RUNNER.replace(/TITLE|FUNCTION/g, word => (word === 'TITLE' ? JSON.stringify(p.title) : name))}

# ---------------------------------------------------------------------------
# The inputs and the expected results
# ---------------------------------------------------------------------------

${data.map(line => `${line}\n\n`).join('')}CASES = [
${cases.join('')}]


if __name__ == "__main__":
    raise SystemExit(0 if check_all() else 1)
`;
}
const projectDay = time =>
  new Date(time).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
/* The project as a report in Markdown. It holds the student's words and results and a date, and nothing
   about the account, the device or the saved run. */
function projectExportReport(work) {
  const p = work.content,
    last = work.attempts.at(-1),
    done = last?.status === 'done' && last.draft === work.draft ? last.result : null,
    passed = done?.cases?.filter(item => item.passed).length || 0,
    cell = text => String(text).replace(/\|/g, '\\|'),
    row = cells => `| ${cells.map(cell).join(' | ')} |`,
    said = text => String(text || '').trim() || '(not written yet)';
  const findings = projectFindings(p, done).map(
    part =>
      `### ${part.title}\n\n${part.lead ? `${part.lead}\n\n` : ''}${[row(part.head), row(part.head.map(() => '---')), ...part.rows.map(row)].join('\n')}`
  );
  const limits = p.notShown || [p.provenance, 'These are teaching inputs. They say nothing about a real recording.'];
  return `# ${p.title}

${p.objective}

## Question

${p.question || p.objective}

## Method

I wrote the Python function \`${p.checks.function}(${projectParameters(p).join(', ')})\`.${p.steps ? ' It works in these steps:' : ''}

${(p.steps || p.method).map((text, i) => `${i + 1}. ${text}`).join('\n')}

**What I expected before the first check:** ${said(work.firstPrediction?.text || work.prediction)}

## Results

${findings.length ? `${findings.join('\n\n')}\n\n` : ''}${
    done?.cases
      ? `The function gave the expected result in ${passed} of ${done.cases.length} listed cases.`
      : 'The current code has not been checked yet.'
  }

## What I make of it

${projectCore()
  .MEMO.map(key => `**${projectReportLabels[key]}**\n\n${said(work.memo[key])}`)
  .join('\n\n')}

## What this does not show

${limits.map(text => `- ${text}`).join('\n')}
${p.sources.length ? `\n## Sources\n\n${p.sources.map(source => `- [${source.title}](${source.url})`).join('\n')}\n` : ''}
---

${projectDay(work.completedAt || Date.now())}. A course project: the task and the inputs were given, the code and the text are mine.${work.modelViewedAt ? ' The course solution was opened while I worked on it.' : ''} The code is in \`${projectFile(p)}.py\`.
`;
}
function projectRecordExport(work, legacy) {
  const record = {
    format: 'cortex-neuro-project',
    version: 1,
    exportedAt: new Date().toISOString(),
    canonicalInputSha256: projectCore().portableInputHash(work.content),
    legacy: legacy || null,
    work,
  };
  if (!work.modelViewedAt) {
    // The reference stays out of the export until it has been opened in-app, so the assisted flag remains meaningful.
    record.work = { ...work, content: { ...work.content } };
    delete record.work.content.solution;
    delete record.work.content.modelMemo;
    record.omitted =
      'content.solution and content.modelMemo are excluded until the reference implementation is opened in-app.';
  }
  return record;
}
function projectDownload(name, content, type) {
  const url = URL.createObjectURL(new Blob([content], { type })),
    link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
async function projectCopy(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Older browsers and pages without https copy what is selected.
    const area = el('<textarea class="nx-sr" readonly aria-hidden="true"></textarea>');
    area.value = text;
    document.body.appendChild(area);
    area.select();
    const copied = !!document.execCommand?.('copy');
    area.remove();
    return copied;
  }
}

/* ---------- the parts of the page ---------- */
function projectSources(p) {
  return `<details class="nx-sources"><summary>Sources and where the inputs come from</summary><p>${esc(p.provenance)}</p>${
    p.sources.length
      ? `<ul>${p.sources.map(s => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.title)}</a></li>`).join('')}</ul>`
      : ''
  }<p>${p.review.status === 'reviewed' ? `Reviewed by ${esc(p.review.reviewer)}.` : 'No engineer outside this course has reviewed this project yet.'}</p></details>`;
}
function projectInputs(p) {
  return `<details class="nx-inputs"><summary>All ${p.checks.cases.length} input cases</summary>
    <p>Your function is checked with these. Copy gives you a case in full, ready to paste below your function. Run then prints its result.</p>
    <ol>${p.checks.cases
      .map(
        (item, i) =>
          `<li><b>${esc(item.label)}</b><pre class="neuro-code">${esc(projectInputLines(p, item.args).join('\n'))}</pre>${item.raises ? `<span class="nx-fine">Has to stop with ${esc(item.raises)}.</span>` : ''}<button type="button" class="btn nx-copy" data-project-copy="${i}" aria-label="Copy the inputs of case ${i + 1}">Copy</button></li>`
      )
      .join('')}</ol></details>`;
}
function projectBrief(work, isCurrent) {
  const p = work.content,
    legacy = NEURO_PROG.milestones?.[p.id]?.passed,
    live = NEURO.milestones?.milestones?.find(m => m.id === p.id),
    newer = isCurrent && (!p.steps || live?.revision > p.revision);
  return `<div class="nx-ex-brief">
    <span class="neuro-eyebrow">${projectNumber(p.id)}</span>
    <h1 class="neuro-h1">${esc(p.title)}</h1>
    ${newer ? `<p class="nx-stage-note">This project has been rewritten since you started it. <button type="button" class="nx-rail-lesson" id="project-renew">Start the new version</button> ${work.completedAt === null ? 'Your code, your prediction and your memo come along.' : ''} This run stays saved.</p>` : ''}
    ${isCurrent ? '' : `<p class="nx-stage-note">You are looking at a run from ${projectDay(work.startedAt)}. It can no longer be changed.${NEURO_PROG.projects[p.id].current ? ' <button type="button" class="nx-rail-lesson" id="project-current">Back to your current run</button>' : ''}</p>`}
    ${legacy ? '<p class="nx-fine">You finished an earlier form of this project, which only compared an output. That stays on your record.</p>' : ''}
    <p class="neuro-prose">${esc(p.objective)}</p>
    <div class="neuro-block nx-task"><span class="label">Your task</span><p class="neuro-prose">${esc(p.prompt)}</p></div>
    <p class="nx-to-editor"><button type="button" class="nx-rail-lesson" data-project-editor>Go to the editor</button></p>
    ${p.steps ? `<div class="neuro-block"><span class="label">Step by step</span><ol class="nx-steps">${p.steps.map(text => `<li>${esc(text)}</li>`).join('')}</ol></div>` : ''}
    ${p.returns ? `<div class="neuro-block"><span class="label">What it returns</span><dl class="nx-terms nx-returns">${p.returns.map(([key, text]) => `<dt>${esc(key)}</dt><dd>${esc(text)}</dd>`).join('')}</dl></div>` : ''}
    <div class="neuro-block"><span class="label">Good to know</span><ul class="nx-rules">${p.method.map(text => `<li>${esc(text)}</li>`).join('')}</ul></div>
    ${neuroNewPython(p.newPython)}
    ${projectPreview(p)}
    <div class="nx-folds">${projectInputs(p)}<details><summary>How results are compared</summary><p>${esc(p.inputContract)}</p></details>${projectSources(p)}</div>
  </div>`;
}
function projectWorkspace(work, editable) {
  const p = work.content,
    own = editable
      ? (p.buildsOn || []).map(id => ({ id, own: projectOwnCode(id) })).filter(item => item.own?.name !== undefined)
      : [],
    from = own.some(item => projectIds.includes(item.id)) ? 'projects' : 'exercises';
  return `<div class="neuro-sandbox nx-work">
    <div class="nx-win nx-editor-win" tabindex="-1">
      <div class="nx-win-bar"><i></i><i></i><i></i><span class="nx-win-tab">${esc(projectFile(p))}.py</span>${editable ? '<span class="neuro-editor-hint mono">Tab indents &middot; Esc then Tab leaves</span>' : ''}</div>
      ${own.length ? `<div class="nx-own" role="group" aria-label="Your own functions"><span>From your ${from}</span>${own.length > 1 ? '<button type="button" class="btn" data-project-insert="">Insert all</button>' : ''}${own.map(item => `<button type="button" class="btn" data-project-insert="${esc(item.id)}">Insert my ${esc(item.own.name)}</button>`).join('')}</div>` : ''}
      <label class="nx-sr" for="project-code">Your Python code</label>
      <div class="nx-edit" data-editor><pre class="nx-edit-hl" data-highlight aria-hidden="true"></pre><textarea id="project-code" class="neuro-code-draft" rows="18" maxlength="40000" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" ${editable ? '' : 'readonly'}></textarea></div>
      <div class="nx-field nx-field-ask nx-predict"><label for="project-prediction">${work.firstPrediction ? 'What you expected before the first check' : 'Before the first check: what do you expect?'}</label>
        ${work.firstPrediction || !p.question ? '' : `<p class="nx-fine" id="project-ask">${esc(p.question)}</p>`}
        <textarea id="project-prediction" class="neuro-input" rows="2" maxlength="6000" ${work.firstPrediction || !p.question ? '' : 'aria-describedby="project-ask"'} ${work.firstPrediction || !editable ? 'readonly' : ''}></textarea></div>
      <div class="neuro-sandbox-actions nx-win-foot">${
        editable
          ? `<button class="btn btn-solid" id="project-run" data-run-code title="Run the small example (Ctrl+Enter)" aria-keyshortcuts="Control+Enter Meta+Enter">Run</button><button class="btn" id="project-stop" hidden>Stop Python</button><button class="btn" id="project-check">Check</button>
        <details class="neuro-sandbox-more"><summary class="btn">More</summary><div class="neuro-sandbox-more-inner">
          <button class="btn" id="project-hint">Hint</button><button class="btn" id="project-reference">Solution</button><button class="btn" id="project-reset">Restore the starter</button>
        </div></details>`
          : ''
      }<p class="nx-status" id="project-status" role="status"></p></div>
    </div>
    <div id="project-help"></div>
    <section id="project-result" class="nx-result" aria-label="Result"></section>
  </div>`;
}
const projectOutput = result =>
  result.stdout?.trim()
    ? `<div class="nx-win nx-out-win"><div class="nx-win-bar"><span class="nx-win-tab">what your code printed</span></div><pre class="neuro-code" id="project-output" tabindex="0">${esc(result.stdout.trimEnd())}</pre></div>`
    : '';
// One case, opened: the call, a sentence on what went wrong, and both results next to each other.
function projectCaseMarkup(p, spec, item, draft, title) {
  const has = Object.hasOwn(item, 'value'),
    // Equal values that still do not pass: round brackets or a changed input. Only Python's own text shows that.
    same = has && !item.passed && !projectDifference(spec.expected, item.value),
    both = has && !same && [item.value, spec.expected].every(value => projectKind(value) === 'a dictionary'),
    cell = (from, key, none) => (Object.hasOwn(from, key) ? projectShort(from[key], 40) : none);
  let table;
  if (both) {
    // The keys that differ come first.
    const keys = [...new Set([...Object.keys(spec.expected), ...Object.keys(item.value)])],
      right = keys.filter(
        key =>
          Object.hasOwn(spec.expected, key) &&
          Object.hasOwn(item.value, key) &&
          !projectDifference(spec.expected[key], item.value[key])
      ),
      off = keys.filter(key => !right.includes(key));
    table = projectTable(
      title,
      ['Key', 'Your function returned', 'Expected', 'Result'],
      [...off, ...right].map(key => [
        key,
        cell(item.value, key, 'missing'),
        cell(spec.expected, key, 'nobody asked for it'),
        off.includes(key) ? 'different' : 'right',
      ]),
      off.map((_, i) => i)
    );
  } else
    table = `<dl class="nx-terms nx-returns"><dt>Your function returned</dt><dd>${esc(has && !same ? projectShort(item.value, 200) : item.actual.slice(0, 300))}</dd><dt>Expected</dt><dd>${esc(spec.raises ? `raise ${spec.raises}("…")` : projectShort(spec.expected, 200))}</dd></dl>`;
  return `<div class="nx-case-help${item.passed ? ' is-right' : ''}"><b>${esc(title)}</b>${item.passed ? '' : `<p>${esc(projectCaseSay(p, spec, item, draft))}</p>`}
    <pre class="nx-call">${esc(projectCall(p, spec.args))}</pre>${table}</div>`;
}
function projectStopMarkup(result, p) {
  const [title, text] = projectStopSay(result, p),
    report = projectNoPython(result) || result.reason === 'stopped' ? '' : result.stderr;
  return `<h2 tabindex="-1">${esc(title)}</h2>${text ? `<p>${esc(text)}</p>` : report ? `<pre class="nx-call">${esc(report)}</pre>` : ''}${projectOutput(result)}`;
}
function projectRunMarkup(p, result, draft) {
  if (!result.cases) return projectStopMarkup(result, p);
  const [item] = result.cases;
  return `<h2 tabindex="-1">${item.passed ? 'The small example is right' : 'The small example is not right yet'}</h2>
    ${projectCaseMarkup(p, projectExample(p), item, draft, 'Small example')}${projectOutput(result)}
    ${item.passed ? `<p>Next: write down what you expect, then press Check. It calls your function with all ${p.checks.cases.length} cases.</p>` : ''}`;
}
function projectCheckMarkup(work, attempt) {
  const p = work.content,
    { result, draft } = attempt;
  if (!result.cases) return projectStopMarkup(result, p);
  const count = result.cases.length,
    right = result.cases.filter(item => item.passed).length,
    failed = result.cases.findIndex(item => !item.passed),
    findings = projectFindings(p, result);
  const list = `<ol class="nx-cases">${result.cases
    .map((item, i) => {
      const spec = p.checks.cases[i];
      return `<li class="${item.passed ? 'ok' : 'no'}"><b>Case ${i + 1}: ${esc(spec.label)}</b><span>${item.passed ? 'passed' : i === failed ? 'shown above' : `not passed. ${esc(projectCaseSay(p, spec, item, draft))}`}</span></li>`;
    })
    .join('')}</ol>`;
  return `<h2 tabindex="-1">${result.passed ? `All ${count} cases passed` : `${right} of ${count} cases passed`}</h2>
    ${failed < 0 ? '' : `${projectCaseMarkup(p, p.checks.cases[failed], result.cases[failed], draft, `Start with case ${failed + 1}: ${p.checks.cases[failed].label}`)}`}
    ${failed < 0 ? '' : '<div class="nx-result-go"><button type="button" class="btn" data-project-hint>Show a hint</button></div>'}
    ${findings.map(part => `<section class="nx-finding"><h3>${esc(part.title)}</h3>${part.lead ? `<p>${esc(part.lead)}</p>` : ''}${part.figure}${projectTable(part.title, part.head, part.rows, part.off)}</section>`).join('')}
    ${result.passed && p.look ? `<details class="nx-think"><summary><b>Look closer</b><span>${esc(p.look.question)}</span></summary><p>${esc(p.look.answer)}</p></details>` : ''}
    ${result.passed && p.extension ? `<div class="nx-further"><h3>If you want to go further</h3><p>${esc(p.extension)}</p></div>` : ''}
    ${projectOutput(result)}
    <div class="nx-folds"><details><summary>All ${count} cases</summary>${list}</details>
    ${result.cases.some(item => item.value) ? `<details><summary>The full results as raw data</summary>${result.cases.map((item, i) => (item.value ? `<p>Case ${i + 1}: ${esc(p.checks.cases[i].label)}</p><pre class="neuro-code nx-raw" tabindex="0">${esc(neuroPyRepr(item.value))}</pre>` : '')).join('')}</details>` : ''}</div>
    ${result.passed && work.completedAt === null ? '<div class="nx-result-go"><button type="button" class="btn btn-solid" data-project-write>Write your memo</button></div>' : ''}`;
}
function projectMemoPart(work, editable) {
  const Core = projectCore();
  return `<section class="nx-project-part" id="project-memo"><h2>Your memo</h2>
    <p class="nx-part-lead">${editable ? `Three answers in your own words, each with at least ${Core.MEMO_WORDS} words. Nobody grades them. They go into your report, where they show that you understand your own result.` : 'Your answers, as they stand in the report.'}</p>
    <div class="nx-memo">${Core.MEMO.map(
      key => `<div class="nx-field nx-field-ask"><label for="project-memo-${key}">${esc(projectLabels[key])}</label>
      <textarea class="neuro-input" id="project-memo-${key}" data-project-memo="${key}" rows="6" maxlength="6000" ${editable ? `aria-describedby="project-count-${key}"` : 'readonly'}></textarea>${editable ? `<p class="nx-fine" id="project-count-${key}"></p>` : ''}</div>`
    ).join('')}</div>
    <div id="project-model"></div>
    ${editable ? '<div class="nx-stage-foot"><button class="btn btn-solid" id="project-finish" aria-describedby="project-gate" disabled>Finish the project</button><p class="nx-fine" id="project-gate"></p></div>' : ''}</section>`;
}
function projectTakePart(work, isCurrent) {
  const p = work.content,
    complete = work.completedAt !== null,
    nextId = complete && isCurrent && projectIds[projectIds.indexOf(p.id) + 1],
    // A run opened from storage comes without the course data. The next project then names itself and its lock.
    next = nextId && NEURO.milestones?.milestones.find(m => m.id === nextId),
    locked = next && !neuroMilestoneUnlocked(next);
  return `<section class="nx-project-part${complete ? ' is-done' : ''}" id="project-take"><h2 tabindex="-1">${complete ? 'Finished. This is yours to show' : 'Take it with you'}</h2>
    <p class="nx-part-lead">The Python file holds your code, all inputs and a small test runner. It works with plain Python 3, and it needs NumPy only if your code does. The report tells the story: question, method, results, your memo and the limits.${complete ? '' : ' It is worth showing once all cases pass and your memo is written.'}</p>
    <div class="nx-take"><button class="btn${complete ? ' btn-solid' : ''}" id="project-python">Download ${esc(projectFile(p))}.py</button><button class="btn${complete ? ' btn-solid' : ''}" id="project-report">Download the report</button></div>
    ${complete ? `<p class="nx-fine">Finished on ${projectDay(work.completedAt)}. ${work.completion.assisted ? 'You had opened the solution, and the report says so.' : 'You did not open the solution.'} All listed cases pass. That is not an independent review of your work.</p>` : ''}
    <p class="nx-fine">For your own archive: <button type="button" class="nx-rail-lesson" id="project-record">the saved run as JSON</button></p>
    ${complete && isCurrent ? `<div class="nx-stage-foot">${nextId ? `<button class="btn" id="project-after" ${locked ? 'disabled' : ''}>Next project${next ? `: ${esc(next.title)}` : ''}</button>` : ''}<button class="btn" id="project-new">Start another run</button>${locked ? `<p class="nx-stage-next">${esc(neuroMilestoneRequirement(next))}</p>` : ''}</div>` : ''}</section>`;
}
function projectRunsPart(work) {
  const group = NEURO_PROG.projects[work.content.id],
    others = projectRuns(group).filter(run => run !== work && run !== group.current),
    checks = work.attempts.filter(attempt => attempt.status !== 'running');
  if (!others.length && !checks.length) return '';
  const say = attempt => (attempt.status === 'done' ? attempt.result.message : 'Interrupted. No result was given.');
  return `<section class="nx-project-part" id="project-runs"><div class="nx-folds">${
    checks.length
      ? `<details><summary>Your checks in this run (${checks.length})</summary><ol class="nx-checks">${checks.map(attempt => `<li><b>${esc(new Date(attempt.startedAt).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }))}</b> ${esc(say(attempt))}${attempt.assisted ? ' The solution was open.' : ''}<details><summary>The code of this check</summary><pre class="neuro-code" tabindex="0">${esc(attempt.draft)}</pre></details></li>`).join('')}</ol></details>`
      : ''
  }${
    others.length
      ? `<details open><summary>Earlier runs (${others.length})</summary><div class="nx-take">${others.map(run => `<button class="btn" data-project-history="${esc(run.runId)}">${projectDay(run.startedAt)}, ${run.completedAt === null ? 'not finished' : 'finished'}</button>`).join('')}</div></details>`
      : ''
  }</div></section>`;
}

/* ---------- the page itself ---------- */
// Starts a fresh run of today's version. The run that was open is kept: a finished one as history, an
// unfinished one beside it, with its code, prediction and memo carried over.
function neuroProjectRestart(work, project) {
  const Core = projectCore(),
    group = NEURO_PROG.projects[work.content.id],
    fresh = Core.create(project, projectId('project'));
  if (work.completedAt !== null) group.history.push(Core.clone(work));
  else {
    if (work.attempts.length) (group.earlier ||= []).push(Core.clone(work));
    if (work.draft.trim() && work.draft !== work.content.starter) fresh.draft = work.draft;
    fresh.prediction = work.firstPrediction?.text || work.prediction;
    fresh.memo = Core.clone(work.memo);
  }
  group.current = fresh;
  if (!saveNeuroProg()) return;
  neuroProjectRoute(project.id, fresh.runId);
  renderNeuroProjectWork(fresh, true);
}
// Moves the page only as far as needed to show where a part begins. The distances are in the style sheet.
function projectShow(node, block = 'nearest') {
  node.focus({ preventScroll: true });
  node.scrollIntoView({ behavior: 'auto', block });
}
function renderNeuroProjectWork(work, isCurrent) {
  const Core = projectCore(),
    p = work.content,
    name = p.checks.function,
    group = NEURO_PROG.projects[p.id],
    legacy = NEURO_PROG.milestones?.[p.id],
    editable = isCurrent && work.completedAt === null;
  const root = projectFrame(
    `<div class="nx-ex">${projectBrief(work, isCurrent)}${projectWorkspace(work, editable)}</div>${projectMemoPart(work, editable)}${projectTakePart(work, isCurrent)}<div data-runs>${projectRunsPart(work)}</div>`
  );
  const find = selector => root.querySelector(selector),
    area = find('#project-code'),
    prediction = find('#project-prediction'),
    help = find('#project-help'),
    result = find('#project-result'),
    more = find('.neuro-sandbox-more');
  // The status line is read aloud. "Saved." once is enough, not after every key.
  const say = text => {
    const line = find('#project-status');
    if (line.textContent !== text) line.textContent = text;
  };
  const free = () => editable && !StudyStorage.paused && !neuroProjectJob;
  area.value = work.draft;
  prediction.value = work.firstPrediction?.text || work.prediction;
  root.querySelectorAll('[data-project-memo]').forEach(input => (input.value = work.memo[input.dataset.projectMemo]));
  const paint = neuroEditorRich(find('[data-editor]'), area);

  // The memo: a word count under every answer, and one line that says what is still missing.
  const gate = () => {
    const button = find('#project-finish');
    if (!button) return;
    const missing = [],
      open = [],
      last = work.attempts.at(-1);
    if (last?.status !== 'done' || !last.result.passed) missing.push('a check with all cases passed');
    else if (last.draft !== work.draft) missing.push('a new check, because you changed the code');
    for (const key of Core.MEMO) {
      const { words, number, done } = Core.memoState(key, work.memo[key]);
      find(`#project-count-${key}`).textContent = done
        ? `${words} words. That is enough.`
        : `${words}${words < Core.MEMO_WORDS ? ` of ${Core.MEMO_WORDS}` : ''} words${number ? '' : ', and a number from your result is missing'}`;
      if (!done) open.push(`“${projectLabels[key]}”`);
    }
    if (open.length)
      missing.push(open.length === Core.MEMO.length ? 'your three answers' : `your answer to ${open.join(' and ')}`);
    button.disabled = !Core.ready(work) || StudyStorage.paused;
    find('#project-gate').textContent = missing.length
      ? `Still missing: ${missing.join(', and ')}.`
      : 'Everything is there.';
  };
  const save = text => {
    const ok = saveNeuroProg();
    if (ok) {
      if (text) say(text);
      gate();
    }
    return ok;
  };
  const write = (key, value, note) => !StudyStorage.paused && Core.edit(work, key, value) && save(note);
  const setDraft = (text, note) => {
    const before = work.draft;
    if (!Core.edit(work, 'draft', text)) return say('That is more than the editor can hold. Nothing was changed.');
    work.previousDraft = before;
    area.value = text;
    paint();
    save(note);
  };
  area.addEventListener('input', () => {
    paint();
    write('draft', area.value, 'Saved.');
  });
  prediction.addEventListener('input', () => {
    prediction.removeAttribute('aria-invalid');
    write('prediction', prediction.value, 'Saved.');
  });
  root
    .querySelectorAll('[data-project-memo]')
    .forEach(input => input.addEventListener('input', () => write(input.dataset.projectMemo, input.value)));

  // Hints open one by one. The solution opens after a question, and marks the run as assisted.
  const showHelp = (hints = p.hints || []) => {
    const shown = Math.min(work.hintsShown || 0, hints.length);
    help.innerHTML = `${hints
      .slice(0, shown)
      .map(
        (text, i) =>
          `<p class="sochint" tabindex="-1">${hints.length > 1 ? `${i + 1} of ${hints.length}. ` : ''}${esc(text)}</p>`
      )
      .join(
        ''
      )}${editable && shown && shown < hints.length ? '<button type="button" class="btn" data-project-hint>Show the next hint</button>' : ''}${
      work.modelViewedAt
        ? `<details class="nx-solution" open><summary>The solution</summary><p>This run is marked as assisted. Read the solution, close it, and write your own version from memory.</p><pre class="neuro-code" tabindex="0">${esc(p.solution)}</pre></details>`
        : ''
    }`;
    find('#project-model').innerHTML =
      work.modelViewedAt || work.completedAt !== null
        ? `<div class="nx-folds"><details><summary>How the author answered</summary>${Core.MEMO.map(key => `<p><b>${esc(projectLabels[key])}</b> ${esc(p.modelMemo[key])}</p>`).join('')}</details></div>`
        : '';
  };
  // A run saved before hints existed borrows them from today's version of the project.
  const hintsNow = async () => {
    if (p.hints) return p.hints;
    try {
      return (await loadNeuroProjects()).projects.find(item => item.id === p.id)?.hints || [];
    } catch {
      return [];
    }
  };
  const hint = async () => {
    if (!free()) return;
    const hints = await hintsNow();
    if (!root.isConnected) return;
    if (!hints.length) return say('No hint could be loaded. Try again when you are online.');
    work.hintsShown = Math.min((work.hintsShown || 0) + 1, hints.length);
    if (!save()) return;
    showHelp(hints);
    projectShow([...help.querySelectorAll('.sochint')].at(-1));
  };
  const askSolution = async () => {
    if (!free()) return;
    if (work.modelViewedAt) return projectShow(help.querySelector('.nx-solution summary'));
    const left = (await hintsNow()).length > (work.hintsShown || 0);
    if (!root.isConnected) return;
    help.querySelector('.nx-ask')?.remove();
    const ask =
      el(`<div class="nx-ask" role="group" aria-labelledby="project-asked"><p id="project-asked" tabindex="-1"><b>Open the solution?</b> This marks the run as assisted.${left ? ' Try the hint first?' : ''}</p>
      <div class="nx-take">${left ? '<button type="button" class="btn btn-solid" data-project-hint>Show the hint</button>' : ''}<button type="button" class="btn" id="project-reference-open">Open the solution</button><button type="button" class="btn" id="project-reference-close">Not now</button></div></div>`);
    help.prepend(ask);
    ask.querySelector('#project-reference-close').onclick = () => {
      ask.remove();
      find('#project-check').focus({ preventScroll: true });
    };
    ask.querySelector('#project-reference-open').onclick = () => {
      if (!free()) return;
      work.modelViewedAt = Date.now();
      if (!save('The solution is open. This run counts as assisted.')) return;
      showHelp();
      projectShow(help.querySelector('.nx-solution summary'));
    };
    projectShow(ask.querySelector('p'));
  };

  const lock = on => {
    area.readOnly = on || !editable;
    prediction.readOnly = on || !editable || !!work.firstPrediction;
    root
      .querySelectorAll('.nx-win-foot button, .nx-own button, #project-help button, #project-result button')
      .forEach(button => (button.disabled = on));
    find('#project-stop').hidden = !on;
    find('#project-stop').disabled = !on;
  };
  const execute = async check => {
    if (!free()) return;
    if (!work.draft.trim()) return say('The editor is empty. More, Restore the starter brings the first lines back.');
    let attempt = null;
    if (check) {
      if (!work.firstPrediction && !work.prediction.trim()) {
        prediction.setAttribute('aria-invalid', 'true');
        say('First write down what you expect. One sentence is enough.');
        return projectShow(prediction);
      }
      try {
        attempt = Core.begin(work, projectId('check'));
      } catch (error) {
        return say(error.message);
      }
      if (!saveNeuroProg()) return;
    }
    const code = work.draft,
      controller = new AbortController(),
      leaving = new MutationObserver(() => {
        if (!root.isConnected) controller.abort();
      });
    neuroProjectJob = controller;
    leaving.observe(document.body, { childList: true, subtree: true });
    lock(true);
    // An open solution would push the result far away from the button.
    const solution = help.querySelector('.nx-solution');
    if (solution) solution.open = false;
    say(check ? 'Checking…' : 'Running the small example…');
    let outcome;
    try {
      outcome = await projectEvaluate(p, code, check, {
        signal: controller.signal,
        onStatus: text => {
          if (root.isConnected) say(text);
        },
      });
    } catch (error) {
      outcome = { passed: false, message: 'The check could not finish.', stderr: error.message || String(error) };
    }
    leaving.disconnect();
    if (neuroProjectJob === controller) neuroProjectJob = null;
    if (attempt) {
      if (projectNoPython(outcome)) Core.interrupt(work);
      else Core.finish(work, attempt.id, outcome);
      if (!saveNeuroProg()) return;
    }
    if (!root.isConnected) return;
    lock(false);
    result.innerHTML =
      attempt && !projectNoPython(outcome) ? projectCheckMarkup(work, attempt) : projectRunMarkup(p, outcome, code);
    const [headline] = result.querySelectorAll('h2');
    say(`${headline.textContent}.`);
    if (attempt) {
      find('.nx-predict label').textContent = 'What you expected before the first check';
      find('#project-ask')?.remove();
      find('[data-runs]').innerHTML = projectRunsPart(work);
      gate();
      projectShow(headline);
    } else {
      // Run is pressed again and again, so the keyboard stays where it was.
      if (!document.activeElement || document.activeElement === document.body)
        find('#project-run').focus({ preventScroll: true });
      headline.scrollIntoView({ behavior: 'auto', block: 'nearest' });
    }
  };

  const insert = only => {
    if (!free()) return;
    let draft = area.value;
    const added = [],
      clash = [];
    for (const id of only ? [only] : p.buildsOn) {
      const own = projectOwnCode(id);
      if (!own) continue;
      const next = projectInsert(draft, own.code, name);
      draft = next.draft;
      added.push(...next.added);
      clash.push(...next.clash);
    }
    const twice = clash.length
      ? ` Your code already has ${clash.join(', ')} with other lines, and that one was kept.`
      : '';
    if (draft === area.value) say(twice.trim() || 'Your function is already in the editor.');
    else setDraft(draft, `Inserted ${added.join(', ')} above ${name}.${twice}`);
  };
  const again = async () => {
    if (StudyStorage.paused || neuroProjectJob) return;
    // Today's version if it can be had, otherwise the one that is saved with this run.
    let data = neuroProjectCatalog;
    if (!data) {
      try {
        data = await loadNeuroProjects();
      } catch {}
      if (!root.isConnected || StudyStorage.paused) return;
    }
    neuroProjectRestart(work, data?.projects.find(item => item.id === p.id) || p);
  };
  const finish = () => {
    if (!free() || !Core.complete(work) || !saveNeuroProg()) return;
    renderNeuroProjectWork(work, true);
    projectShow(document.querySelector('#project-take h2'));
  };
  const actions = {
    'project-run': () => execute(false),
    'project-check': () => execute(true),
    'project-stop': () => neuroProjectJob?.abort(),
    'project-hint': hint,
    'project-reference': askSolution,
    'project-reset': () => {
      if (free() && confirm('Put the starter back? Your current code stays in the saved run as the previous draft.'))
        setDraft(p.starter, 'The starter is back. Your earlier code is kept in the saved run.');
    },
    'project-finish': finish,
    'project-new': again,
    'project-renew': again,
    'project-after': () => renderNeuroMilestone(projectIds[projectIds.indexOf(p.id) + 1]),
    'project-current': () => {
      neuroProjectRoute(p.id, group.current.runId);
      renderNeuroMilestone(p.id);
    },
    'project-python': () => projectDownload(`${projectFile(p)}.py`, projectExportPython(work), 'text/x-python'),
    'project-report': () => projectDownload(`${projectFile(p)}_report.md`, projectExportReport(work), 'text/markdown'),
    'project-record': () =>
      projectDownload(
        `${p.id}-record.json`,
        JSON.stringify(projectRecordExport(work, legacy), null, 2),
        'application/json'
      ),
  };
  root.addEventListener('click', async event => {
    const button = event.target.closest?.('button');
    if (!button || button.disabled) return;
    if (more?.open && more.contains(button)) more.open = false;
    if (Object.hasOwn(actions, button.id)) return actions[button.id]();
    const { projectHint, projectInsert: id, projectCopy: copy, projectHistory: run } = button.dataset,
      { projectWrite, projectEditor } = button.dataset;
    if (projectHint !== undefined) return hint();
    if (projectWrite !== undefined) return projectShow(find('[data-project-memo]'));
    if (projectEditor !== undefined) return projectShow(find('.nx-editor-win'), 'start');
    if (id !== undefined) return insert(id);
    if (run) {
      neuroProjectRoute(p.id, run);
      return renderNeuroMilestone(p.id);
    }
    if (copy) {
      const copied = await projectCopy(projectInputCode(p, p.checks.cases[copy].args));
      button.textContent = copied ? 'Copied' : 'Copying is blocked here';
      setTimeout(() => (button.textContent = 'Copy'), 2000);
    }
  });
  if (editable) neuroEditorKeys(area, () => execute(false));
  more?.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !more.open) return;
    more.open = false;
    more.querySelector('summary').focus();
  });
  // Safari gives a clicked button no focus. So the menu closes when another control gets the focus, or
  // when something outside is pressed, and never because the focus just went away.
  more?.addEventListener('focusout', event => {
    const to = event.relatedTarget;
    if (to && !more.contains(to) && !to.contains(more)) more.open = false;
  });
  root.addEventListener('pointerdown', event => {
    if (more?.open && !more.contains(event.target)) more.open = false;
  });
  const last = work.attempts.filter(attempt => attempt.status === 'done').at(-1);
  if (last) result.innerHTML = projectCheckMarkup(work, last);
  say(
    last
      ? `${result.querySelector('h2').textContent}.${editable && last.draft !== work.draft ? ' The code has changed since then.' : ''}`
      : editable
        ? 'Your code is saved as you type.'
        : ''
  );
  showHelp();
  gate();
}
