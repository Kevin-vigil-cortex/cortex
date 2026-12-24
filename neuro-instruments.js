/* Neuroengineering lab instruments.

   A lab in data/neuro.json can carry an `instrument`. Its plot then becomes adjustable: the reader
   moves a threshold, a margin, a gain or a boundary, and every number beside the plot is recomputed
   from the lab's own toy rule. The models come first and touch no DOM, so Node can prove that each
   lab's authored setting reproduces the numbers its text states (scripts/test-neuro-instruments.cjs).

   neuro.js reaches this file through neuroBenchValid, neuroBenchMarkup and neuroBenchMount, each
   behind a typeof check, so a lab falls back to its static plot when this file is missing.

   Names: functions are neuroBench…, markup hooks are data-bench-… and styles are .nx-live-…,
   because the .nx-bench class already means the workbench page layout. */

// The settings a reader last used in each lab, kept until the page reloads. Never saved.
const NEURO_BENCH_STATE = {};

const neuroBenchNum = value => String(Math.round(Number(value) * 1e5) / 1e5 + 0);
const neuroBenchPx = value => Math.round(value * 10) / 10;
const neuroBenchDigits = value => (String(value).split('.')[1] || '').length;
function neuroBenchSnap(value, control) {
  const stepped = control.min + Math.round((value - control.min) / control.step) * control.step;
  const digits = Math.max(neuroBenchDigits(control.step), neuroBenchDigits(control.min));
  return Number(Math.min(control.max, Math.max(control.min, stepped)).toFixed(digits));
}

/* ---------- Models ---------- */

// Samples at or above a threshold, the episodes they form, and where a detector acts when it waits
// for `confirm` consecutive windows. `event` is the labeled span the lab's text describes.
function neuroBenchDetect(values, threshold, confirm = 1, event = null) {
  const above = values.map(value => value >= threshold);
  const inEvent = i => !!event && i >= event.start && i <= event.end;
  const episodes = [];
  above.forEach((on, i) => {
    if (!on) return;
    if (i && above[i - 1]) episodes.at(-1).end = i;
    else episodes.push({ start: i, end: i });
  });
  for (const episode of episodes)
    episode.act = episode.end - episode.start + 1 >= confirm ? episode.start + confirm - 1 : null;
  const actions = episodes.filter(episode => episode.act != null).map(episode => episode.act);
  const onEvent = actions.filter(inEvent);
  return {
    above,
    episodes,
    actions,
    windows: above.filter(Boolean).length,
    inside: above.filter((on, i) => on && inEvent(i)).length,
    outside: above.filter((on, i) => on && !inEvent(i)).length,
    eventWindows: event ? event.end - event.start + 1 : 0,
    actionsOff: actions.length - onEvent.length,
    caught: onEvent.length > 0,
    delay: onEvent.length ? onEvent[0] - event.start : null,
  };
}

// A decoder that abstains while a score is within `margin` of its threshold. 1 acts above the
// threshold, -1 acts below it, 0 holds.
function neuroBenchBand(values, threshold, margin, rateHz) {
  const decisions = values.map(value => (Math.abs(value - threshold) <= margin ? 0 : value > threshold ? 1 : -1));
  let run = 0,
    longest = 0,
    last = 0,
    flips = 0;
  for (const decision of decisions) {
    run = decision ? 0 : run + 1;
    longest = Math.max(longest, run);
    if (!decision) continue;
    if (last && decision !== last) flips++;
    last = decision;
  }
  const held = decisions.filter(decision => !decision).length;
  return { decisions, held, acted: values.length - held, longestHold: longest / rateHz, flips };
}

// A toy cursor loop. Every `dt` it commands gain × (target − observed position), clips the command
// to the speed limit and moves by velocity × dt. `delaySteps` makes the observed position that many
// updates old. `settle` is the first update from which the cursor stays within `band` of the target.
function neuroBenchLoop({ gain, limit, delaySteps = 0, target = 1, dt = 0.1, steps = 20, start = 0, band = 0.05 }) {
  const total = steps + 60,
    all = [start],
    clippedAll = [];
  for (let n = 0; n < total; n++) {
    const seen = n - delaySteps >= 0 ? all[n - delaySteps] : start;
    const command = gain * (target - seen);
    clippedAll.push(Math.abs(command) > limit + 1e-9);
    all.push(all[n] + Math.max(-limit, Math.min(limit, command)) * dt);
  }
  let settle = null;
  for (let n = total; n >= 0 && Math.abs(all[n] - target) <= band + 1e-9; n--) settle = n;
  const positions = all.slice(0, steps + 1),
    clipped = clippedAll.slice(0, steps),
    peak = Math.max(...positions);
  return {
    positions,
    clipped,
    peak,
    overshoot: Math.max(0, peak - target),
    settle: settle != null && settle <= steps ? settle * dt : null,
    clippedCount: clipped.filter(Boolean).length,
    firstStep: positions[1] - positions[0],
  };
}

// A fixed linear decoder on labeled trials [f0, f1, label]. Class 1 only when the score is above 0.
function neuroBenchBoundary(trials, weights, bias) {
  const scores = trials.map(trial => weights[0] * trial[0] + weights[1] * trial[1] + bias);
  const decoded = scores.map(score => (score > 0 ? 1 : 0));
  const wrong = trials.flatMap((trial, i) => (decoded[i] === trial[2] ? [] : [i]));
  return { scores, decoded, wrong, correct: trials.length - wrong.length };
}

// A centered moving average. Full windows only, unless `pad` extends both ends with zeros.
function neuroBenchSmooth(values, width, pad) {
  const half = (width - 1) / 2,
    output = [];
  for (let center = pad ? 0 : half; center < values.length - (pad ? 0 : half); center++) {
    let sum = 0;
    for (let i = center - half; i <= center + half; i++) sum += values[i] ?? 0;
    output.push({ index: center, value: sum / width });
  }
  return output;
}

// What each recorded setting costs once errors are priced, and which settings are cheapest.
function neuroBenchCosts(settings, falseCost, missCost) {
  const costs = settings.map(setting => setting.falseActions * falseCost + setting.missed * missCost);
  const low = Math.min(...costs);
  return { costs, lowest: costs.flatMap((cost, i) => (cost === low ? [i] : [])) };
}

// A leaky integrate-and-fire neuron, stepped the way the course's exercise steps it:
// v += (rest - v + drive) * dt / tau. `kicks` are instant voltage jumps, one per input spike.
// Reaching the threshold is written down as a spike and the voltage restarts at the reset level.
function neuroBenchMembrane({ rest, threshold, reset, tau, dt, steps, drive = 0, hold = 0, kicks = [] }) {
  const volts = [rest],
    spikes = [];
  let quiet = 0;
  for (let n = 0; n < steps; n++) {
    let v = volts[n];
    if (quiet > 0) {
      quiet--;
      v = reset;
    } else v += ((rest - v + drive) * dt) / tau;
    for (const kick of kicks) if (kick.step === n + 1) v += kick.size;
    if (v >= threshold) {
      spikes.push(n + 1);
      quiet = hold;
      v = reset;
    }
    volts.push(v);
  }
  const gaps = spikes.slice(1).map((step, i) => (step - spikes[i]) * dt);
  return {
    volts,
    spikes,
    peak: Math.max(...volts),
    settle: rest + drive,
    gap: gaps.length ? gaps[gaps.length - 1] : null,
  };
}
// Toy extracellular recording: a cell's spike shrinks with its distance from the electrode tip,
// size = full / (1 + (distance / reach)^2). Cells sit at a depth and a sideways offset, in micrometers.
function neuroBenchHeard({ cells, full, reach, limit }, tip) {
  return cells.map(cell => {
    const distance = Math.hypot(cell.side, cell.depth - tip),
      size = full / (1 + (distance / reach) ** 2);
    return { distance, size, heard: size >= limit - 1e-9 };
  });
}
// Background noise that is the same on every device: a small integer generator, not Math.random.
function neuroBenchNoise(count, rms) {
  let seed = 20261224;
  const next = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32;
  return Array.from({ length: count }, () => (next() + next() - 1) * rms * Math.sqrt(6));
}
// A trace built from sine waves, and how strongly one test frequency is present in it: multiply the
// trace by a cosine and a sine of that frequency, average both products, and combine the two averages.
function neuroBenchWaves(parts, rateHz, seconds) {
  return Array.from({ length: Math.round(rateHz * seconds) }, (_, n) =>
    parts.reduce((sum, part) => sum + part.size * Math.sin(2 * Math.PI * (part.hz * (n / rateHz) + part.turn)), 0)
  );
}
function neuroBenchProbe(values, rateHz, hz) {
  let c = 0,
    s = 0;
  values.forEach((value, n) => {
    c += value * Math.cos((2 * Math.PI * hz * n) / rateHz);
    s += value * Math.sin((2 * Math.PI * hz * n) / rateHz);
  });
  return (2 / values.length) * Math.hypot(c, s);
}
// Cosine tuning: the rate is highest for one preferred direction and falls off with the angle from it.
const neuroBenchTuned = (cell, degrees) =>
  Math.max(0, cell.base + cell.depth * Math.cos(((degrees - cell.preferred) * Math.PI) / 180));
// Every direction on the slider's grid at which all the given cells fire as they do at `degrees`.
function neuroBenchSameRates(cells, degrees, step) {
  const found = [];
  for (let other = 0; other < 360; other += step)
    if (cells.every(cell => Math.abs(neuroBenchTuned(cell, other) - neuroBenchTuned(cell, degrees)) < 1e-6))
      found.push(other);
  return found;
}

/* ---------- Drawing helpers ---------- */

function neuroBenchTicks(min, max, want) {
  const span = max - min || 1,
    pow = 10 ** Math.floor(Math.log10(span / want));
  const step = [1, 2, 5, 10].map(m => m * pow).find(size => span / size <= want + 1);
  const ticks = [];
  for (let tick = Math.ceil(min / step - 1e-9) * step; tick <= max + step * 1e-9; tick += step)
    ticks.push(Number(neuroBenchNum(tick)));
  return ticks;
}
// Axes for a plot drawn at its real pixel size: `geom.W` is the width the plot has on screen.
function neuroBenchFrame(geom, { x, y, xLabel, yLabel, xTicks, below = 0, grip = false, tag = false }) {
  const narrow = geom.W < 440;
  const L = narrow ? 36 : 46,
    R = geom.W - (grip ? 36 : 14),
    T = tag ? 42 : 30,
    B = geom.H - 42 - below;
  const sx = value => L + ((value - x[0]) / (x[1] - x[0] || 1)) * (R - L);
  const sy = value => B - ((value - y[0]) / (y[1] - y[0] || 1)) * (B - T);
  const yTicks = neuroBenchTicks(y[0], y[1], narrow ? 3 : 4);
  const px = neuroBenchPx;
  const svg = `<path class="neuro-fig-grid" d="${yTicks.map(tick => `M${L} ${px(sy(tick))}H${R}`).join('')}" fill="none"/>
    <path class="neuro-fig-axis" d="M${L} ${T}V${B}H${R}" fill="none"/>
    <g class="neuro-fig-text nx-live-ticks">${yTicks.map(tick => `<text x="${L - 7}" y="${px(sy(tick) + 4)}" text-anchor="end">${neuroBenchNum(tick)}</text>`).join('')}${xTicks
      .map(
        ([value, label]) => `<text x="${px(sx(value))}" y="${B + below + 18}" text-anchor="middle">${esc(label)}</text>`
      )
      .join('')}
      <text class="nx-live-axis" x="${L}" y="${tag ? 13 : 15}">${esc(yLabel)}</text><text class="nx-live-axis" x="${R}" y="${geom.H - 6}" text-anchor="end">${esc(xLabel)}</text></g>`;
  return {
    L,
    R,
    T,
    B,
    x: sx,
    y: sy,
    yInv: py => y[0] + ((B - py) / (B - T)) * (y[1] - y[0]),
    svg,
    narrow,
  };
}
const neuroBenchLine = (frame, points, cls) =>
  `<polyline class="${cls}" points="${points.map(([x, y]) => `${neuroBenchPx(frame.x(x))},${neuroBenchPx(frame.y(y))}`).join(' ')}" fill="none"/>`;
// Time labels under a sampled series: first, last and, on a wide plot, the middle sample.
function neuroBenchTimeTicks(count, time, narrow) {
  const picks = count > 6 && !narrow ? [0, Math.round((count - 1) / 2), count - 1] : [0, count - 1];
  return [...new Set(picks)].map(i => [i, neuroBenchNum(time(i))]);
}
const neuroBenchRange = (key, label, control, text) => ({
  key,
  label,
  min: control.min,
  max: control.max,
  step: control.step,
  value: control.value,
  text,
});

/* ---------- Instruments ---------- */

// Threshold on a sampled series: count view (samples and episodes), event view (inside or outside a
// labeled span), confirm view (wait for several windows; optional cost table after the answer).
function neuroBenchDetector(spec, sim) {
  const series = sim.series,
    values = series.values,
    count = values.length,
    unit = series.unit,
    event = spec.event || null,
    windowMs = 1000 / series.sampleRateHz;
  const time = i => (series.xStart || 0) + i / series.sampleRateHz;
  const low = Math.min(...values, spec.threshold.min),
    high = Math.max(...values, spec.threshold.max),
    pad = (high - low || 1) * 0.08;
  const costs = spec.costs || null;
  const marks = { count: '', event: ', episode starts', confirm: ', acts' };
  const run = state => neuroBenchDetect(values, state.threshold, state.confirm || 1, event);
  const priced = state => neuroBenchCosts(costs.settings, state.falseCost, state.missCost);
  return {
    title: spec.title || series.title,
    controls: full => [
      neuroBenchRange('threshold', 'Threshold', spec.threshold, value => `${neuroBenchNum(value)} ${unit}`),
      ...(spec.confirm
        ? [
            neuroBenchRange(
              'confirm',
              'Windows in a row before acting',
              { min: 1, max: spec.confirm.max, step: 1, value: spec.confirm.value },
              value => (value === 1 ? '1 window' : `${value} windows`)
            ),
          ]
        : []),
      ...(costs && full
        ? [
            {
              ...neuroBenchRange(
                'falseCost',
                'Cost of one false action',
                { min: 1, max: 10, step: 1, value: costs.falseAction },
                String
              ),
              zone: 'Reprice the recorded day',
            },
            {
              ...neuroBenchRange(
                'missCost',
                'Cost of one missed event',
                { min: 1, max: 40, step: 1, value: costs.missedEvent },
                String
              ),
              zone: 'Reprice the recorded day',
            },
          ]
        : []),
    ],
    presets: (spec.presets || []).map(preset => ({
      label: preset.label.length > 2 ? preset.label : `Setting ${preset.label}`,
      set: { threshold: preset.threshold, confirm: preset.confirm },
    })),
    compute: run,
    facts(state, result) {
      const lowest = costs ? priced(state).lowest : [];
      return {
        threshold: state.threshold,
        confirm: state.confirm || 1,
        windows: result.windows,
        inside: result.inside,
        outside: result.outside,
        episodes: result.episodes.length,
        actions: result.actions.length,
        actionsOff: result.actionsOff,
        caught: result.caught ? 1 : 0,
        lowest: lowest.length === 1 ? costs.settings[lowest[0]].label : '',
      };
    },
    draw(state, result, geom) {
      const frame = neuroBenchFrame(geom, {
        x: [0, count - 1],
        y: [low - pad, high + pad],
        xLabel: series.xLabel || 'Time (s)',
        yLabel: `${series.yLabel || 'Amplitude'} (${unit})`,
        xTicks: neuroBenchTimeTicks(count, time, geom.W < 440),
        below: 20,
        grip: true,
        tag: !!event,
      });
      const px = neuroBenchPx,
        half = count > 1 ? (frame.x(1) - frame.x(0)) / 2 : 8,
        line = frame.y(state.threshold);
      const span = (from, to) => [Math.max(frame.L, frame.x(from) - half), Math.min(frame.R, frame.x(to) + half)];
      // A centered tag, kept inside the plot. Mono text at 11px is about 6.7px a character.
      const tag = (text, at, y, cls = '') => {
        const reach = text.length * 3.4 + 2,
          x = Math.min(frame.R - reach, Math.max(frame.L + reach, at));
        return `<text class="nx-live-tag${cls}" x="${px(x)}" y="${px(y)}" text-anchor="middle">${esc(text)}</text>`;
      };
      const eventBand = () => {
        const [from, to] = span(event.start, event.end);
        return `<rect class="nx-live-event" x="${px(from)}" y="${frame.T}" width="${px(to - from)}" height="${frame.B - frame.T}"/>${tag(event.label.toLowerCase(), (from + to) / 2, frame.T - 6)}`;
      };
      const artifact = spec.artifact
        ? tag(
            (spec.artifact.tag || spec.artifact.label).toLowerCase(),
            frame.x(spec.artifact.index),
            frame.y(values[spec.artifact.index]) - 12,
            ' is-quiet'
          )
        : '';
      const track = result.episodes
        .map(episode => {
          const from = frame.x(episode.start) - Math.min(half, 6),
            to = frame.x(episode.end) + Math.min(half, 6);
          return `<rect class="nx-live-run${episode.act == null ? ' is-short' : ''}" x="${px(from)}" y="${frame.B + 7}" width="${px(to - from)}" height="7" rx="3.5"/>`;
        })
        .join('');
      const svg = `${event ? eventBand() : ''}${frame.svg}${track}
        <path class="neuro-series-threshold" d="M${frame.L} ${px(line)}H${frame.R}" fill="none" stroke-width="2" stroke-dasharray="6 4"/>
        ${neuroBenchLine(
          frame,
          values.map((value, i) => [i, value]),
          'neuro-fig-line'
        )}
        ${values.map((value, i) => `<circle class="neuro-fig-dot${result.above[i] ? ' is-on' : ''}" cx="${px(frame.x(i))}" cy="${px(frame.y(value))}" r="${result.above[i] ? 4 : 3}"/>`).join('')}
        ${spec.view === 'count' ? '' : result.actions.map(i => `<circle class="neuro-series-marker" cx="${px(frame.x(i))}" cy="${px(frame.y(values[i]))}" r="8" fill="none" stroke-width="2.5"/>`).join('')}${artifact}`;
      return {
        svg,
        grip: { key: 'threshold', x: frame.R + 16, y: line, fromY: frame.yInv },
      };
    },
    key() {
      const acts =
        spec.view === 'count'
          ? ''
          : spec.confirm
            ? ' White rings: where the detector acts.'
            : ' White rings: where an episode starts.';
      return `Dashed amber line: the threshold. Larger dots are at or above it, and each bar under the plot is one unbroken stretch.${acts}${event ? ` Shaded: ${esc(event.label.toLowerCase())}.` : ''}`;
    },
    read(state, result) {
      if (spec.view === 'count')
        return [
          ['Qualifying samples', `${result.windows} of ${count}`],
          ['Episodes', String(result.episodes.length)],
        ];
      if (spec.view === 'confirm') {
        const onArtifact = spec.artifact && result.actions.includes(spec.artifact.index);
        return [
          ['Actions in this excerpt', String(result.actions.length)],
          ...(spec.artifact
            ? [[spec.artifact.label, onArtifact ? 'Acted on' : 'Ignored', onArtifact ? 'warn' : 'good']]
            : []),
          [
            event.label,
            !result.caught
              ? 'Missed'
              : result.delay
                ? `Acted on ${neuroBenchNum(result.delay * windowMs)} ms after it starts`
                : 'Acted on in its first window',
            result.caught ? 'good' : 'bad',
          ],
        ];
      }
      return [
        ['Windows that trigger', `${result.windows} of ${count}`],
        [
          `Inside the ${event.label.toLowerCase()}`,
          `${result.inside} of ${result.eventWindows}`,
          result.inside ? 'good' : 'bad',
        ],
        ['Outside it', String(result.outside), result.outside ? 'warn' : 'good'],
        ['Episodes that start', String(result.episodes.length)],
      ];
    },
    extra(state, result, full) {
      if (!costs || !full) return '';
      const { costs: totals, lowest } = priced(state),
        top = Math.max(...totals, 1);
      const named = costs.settings.some(setting => setting.label.length > 2);
      return `<div class="nx-live-costs${named ? ' has-names' : ''}"><ul>${costs.settings
        .map(
          (setting, i) =>
            `<li${lowest.includes(i) ? ' class="is-low"' : ''}><b>${esc(setting.label)}</b><span>${setting.falseActions} false, ${setting.missed} missed</span><i><i style="width:${neuroBenchPx((totals[i] / top) * 100)}%"></i></i><strong>${neuroBenchNum(totals[i])}</strong><em>${lowest.includes(i) ? 'lowest' : ''}</em></li>`
        )
        .join('')}</ul></div>`;
    },
    table(state, result) {
      return {
        head: ['Index', series.xLabel || 'Time (s)', `Value (${unit})`, 'At or above threshold'],
        rows: values.map((value, i) => [
          i,
          neuroBenchNum(time(i)),
          value,
          (result.above[i] ? 'yes' : 'no') + (result.actions.includes(i) ? marks[spec.view] : ''),
        ]),
      };
    },
  };
}

// Abstain margin around a decoder threshold.
function neuroBenchMargin(spec, sim) {
  const series = sim.series,
    values = series.values,
    count = values.length,
    names = spec.labels;
  const time = i => (series.xStart || 0) + i / series.sampleRateHz;
  const reach = Math.max(...values.map(value => Math.abs(value - spec.threshold)), spec.margin.max) * 1.12;
  const word = decision => (decision > 0 ? names[1] : decision < 0 ? names[0] : 'hold');
  return {
    title: spec.title || series.title,
    controls: () => [
      neuroBenchRange(
        'margin',
        'Abstain margin',
        spec.margin,
        value => `within ${neuroBenchNum(value)} of the threshold`
      ),
    ],
    presets: [],
    compute: state => neuroBenchBand(values, spec.threshold, state.margin, series.sampleRateHz),
    facts: (state, result) => ({
      margin: state.margin,
      acted: result.acted,
      held: result.held,
      flips: result.flips,
      longestHold: result.longestHold,
    }),
    draw(state, result, geom) {
      const frame = neuroBenchFrame(geom, {
        x: [0, count - 1],
        y: [spec.threshold - reach, spec.threshold + reach],
        xLabel: series.xLabel || 'Time (s)',
        yLabel: `${series.yLabel || 'Score'} (${series.unit})`,
        xTicks: neuroBenchTimeTicks(count, time, geom.W < 440),
        below: 22,
        grip: true,
      });
      const px = neuroBenchPx,
        top = frame.y(spec.threshold + state.margin),
        bottom = frame.y(spec.threshold - state.margin),
        base = frame.B + 12;
      const mark = (decision, i) => {
        const x = px(frame.x(i));
        if (!decision) return `<path class="nx-live-hold" d="M${x - 4} ${base}h8" fill="none"/>`;
        const tip = decision > 0 ? 5 : -5;
        return `<path class="nx-live-go${decision < 0 ? ' is-other' : ''}" d="M${x + tip} ${base}L${x - tip} ${base - 5}V${base + 5}Z"/>`;
      };
      const svg = `<rect class="nx-live-margin" x="${frame.L}" y="${px(top)}" width="${frame.R - frame.L}" height="${px(Math.max(0, bottom - top))}"/>${frame.svg}
        <path class="neuro-series-threshold" d="M${frame.L} ${px(frame.y(spec.threshold))}H${frame.R}" fill="none" stroke-width="2" stroke-dasharray="6 4"/>
        <path class="nx-live-edge" d="M${frame.L} ${px(top)}H${frame.R}M${frame.L} ${px(bottom)}H${frame.R}" fill="none"/>
        ${neuroBenchLine(
          frame,
          values.map((value, i) => [i, value]),
          'neuro-fig-line'
        )}
        ${values.map((value, i) => `<circle class="neuro-fig-dot${result.decisions[i] ? ' is-on' : ' is-held'}" cx="${px(frame.x(i))}" cy="${px(frame.y(value))}" r="${result.decisions[i] ? 4 : 3.5}"/>`).join('')}
        ${result.decisions.map(mark).join('')}`;
      return {
        svg,
        grip: { key: 'margin', x: frame.R + 16, y: top, fromY: py => frame.yInv(py) - spec.threshold },
      };
    },
    key: () =>
      `Dashed amber line: the threshold. Shaded: the abstain margin. Hollow dots are held. Under the plot, an arrow is a window the decoder acts on (pointing right for ${esc(names[1])}, left for ${esc(names[0])}) and a dash is a hold.`,
    read: (state, result) => [
      ['Windows acted on', `${result.acted} of ${count}`],
      ['Windows held', String(result.held)],
      // Some axes count tries or windows instead of seconds.
      /\(m?s\)/.test(series.xLabel || 'Time (s)')
        ? ['Longest hold', `${neuroBenchNum(result.longestHold)} s`]
        : ['Longest hold', `${neuroBenchNum(result.longestHold * series.sampleRateHz)} in a row`],
      ['Direction changes', String(result.flips), result.flips ? 'warn' : ''],
    ],
    table: (state, result) => ({
      head: ['Index', series.xLabel || 'Time (s)', `Score (${series.unit})`, 'Decision'],
      rows: values.map((value, i) => [i, neuroBenchNum(time(i)), value, word(result.decisions[i])]),
    }),
  };
}

// Toy cursor loop with an adjustable gain, speed limit or observation delay.
function neuroBenchCursor(spec) {
  const fixed = { target: spec.target, dt: spec.dt, steps: spec.steps };
  const adjustable = key => Number.isFinite(spec[key].min);
  const settings = state => ({ ...fixed, gain: state.gain, limit: state.limit, delaySteps: state.delay });
  const compare = spec.compare || null;
  const hidden = full => (full ? [] : spec.mask || []);
  const labels = {
    gain: ['Gain', value => neuroBenchNum(value)],
    limit: ['Speed limit', value => `${neuroBenchNum(value)} units/s`],
    delay: ['Observation delay', value => `${neuroBenchNum(value * spec.dt)} s`],
  };
  return {
    title: spec.title,
    hand: !!spec.hand,
    start: { gain: spec.gain.value, limit: spec.limit.value, delay: spec.delay.value },
    controls: () =>
      ['delay', 'limit', 'gain']
        .filter(adjustable)
        .map(key => neuroBenchRange(key, labels[key][0], spec[key], labels[key][1])),
    presets: [],
    compute(state) {
      const result = neuroBenchLoop(settings(state));
      if (compare) result.other = neuroBenchLoop({ ...settings(state), ...compare.set }).positions;
      return result;
    },
    facts: (state, result) => ({
      gain: state.gain,
      limit: state.limit,
      delay: state.delay,
      peak: result.peak,
      overshoot: result.overshoot,
      clipped: result.clippedCount,
      firstStep: result.firstStep,
      settled: result.settle == null ? 0 : 1,
    }),
    draw(state, result, geom, full) {
      const all = [...result.positions, ...(result.other || []), spec.target * 1.25, 0];
      const frame = neuroBenchFrame(geom, {
        x: [0, spec.steps],
        y: [Math.floor(Math.min(...all) * 2 + 1e-9) / 2, Math.ceil(Math.max(...all) * 2 - 1e-9) / 2],
        xLabel: 'Time (s)',
        yLabel: 'Cursor position',
        xTicks: [0, spec.steps / 2, spec.steps].map(step => [step, neuroBenchNum(step * spec.dt)]),
      });
      const px = neuroBenchPx,
        goal = px(frame.y(spec.target));
      const limited =
        hidden(full).includes('clipped') || !adjustable('limit')
          ? ''
          : result.clipped
              .map((on, n) =>
                on
                  ? `<path class="nx-live-clip" d="M${px(frame.x(n))} ${px(frame.y(result.positions[n]))}L${px(frame.x(n + 1))} ${px(frame.y(result.positions[n + 1]))}" fill="none"/>`
                  : ''
              )
              .join('');
      const svg = `${frame.svg}
        <path class="neuro-series-threshold" d="M${frame.L} ${goal}H${frame.R}" fill="none" stroke-width="2" stroke-dasharray="6 4"/>
        ${
          result.other
            ? neuroBenchLine(
                frame,
                result.other.map((value, n) => [n, value]),
                'neuro-fig-compare nx-live-other'
              )
            : ''
        }
        ${neuroBenchLine(
          frame,
          result.positions.map((value, n) => [n, value]),
          'neuro-fig-line'
        )}${limited}
        ${result.positions.map((value, n) => `<circle class="neuro-fig-dot" cx="${px(frame.x(n))}" cy="${px(frame.y(value))}" r="${frame.narrow ? 2 : 2.6}"/>`).join('')}`;
      return { svg, grip: null };
    },
    key(full) {
      const clip =
        adjustable('limit') && !hidden(full).includes('clipped')
          ? ' Amber stretches: updates where the speed limit clipped the command.'
          : '';
      return `Dashed amber line: the target. Dots are the positions the loop computes every ${neuroBenchNum(spec.dt)} s.${compare ? ` Dotted grey line: ${esc(compare.label.toLowerCase())}.` : ''}${clip}`;
    },
    read(state, result, full) {
      // Readouts round to three places. The exact values table keeps five.
      const window = `${neuroBenchNum(spec.steps * spec.dt)} s`,
        short = value => neuroBenchNum(Math.round(value * 1000) / 1000);
      const all = {
        firstStep: ['First step', short(result.firstStep)],
        peak: ['Highest position', short(result.peak)],
        overshoot: [
          'Past the target by',
          result.overshoot >= 0.0005 ? short(result.overshoot) : 'nothing',
          result.overshoot > 0.05 ? 'warn' : 'good',
        ],
        settle: [
          'Stays within 0.05 of the target from',
          result.settle == null ? `not within ${window}` : `${neuroBenchNum(result.settle)} s`,
          result.settle == null ? 'warn' : '',
        ],
        clipped: ['Updates the limit clipped', `${result.clippedCount} of ${spec.steps}`],
      };
      return spec.readouts.filter(key => !hidden(full).includes(key)).map(key => all[key]);
    },
    table(state, result, full) {
      const limited = adjustable('limit') && !hidden(full).includes('clipped');
      return {
        head: [
          'Update',
          'Time (s)',
          'Position',
          ...(result.other ? [compare.label] : []),
          ...(limited ? ['Clipped'] : []),
        ],
        rows: result.positions.map((value, n) => [
          n,
          neuroBenchNum(n * spec.dt),
          neuroBenchNum(value),
          ...(result.other ? [neuroBenchNum(result.other[n])] : []),
          ...(limited ? [n < spec.steps ? (result.clipped[n] ? 'yes' : 'no') : ''] : []),
        ]),
      };
    },
  };
}

// Fixed decoder weights with a boundary the reader slides by changing the bias.
function neuroBenchDecoder(spec, sim) {
  const box = `nx-live-box-${esc(sim.id)}`; // two decoders on one page must not share a clip shape
  const trials = spec.trials,
    [w0, w1] = spec.weights,
    names = spec.labels,
    [xName, yName] = spec.axes;
  const edge = (index, pick) => pick(...trials.map(trial => trial[index]));
  const x = [edge(0, Math.min) - 2, edge(0, Math.max) + 2],
    y = [edge(1, Math.min) - 2, edge(1, Math.max) + 2],
    // The handle keeps one place on the first axis: where the line starts out at half the height.
    middle = w0 ? -((w1 * (y[0] + y[1])) / 2 + spec.bias.value) / w0 : (x[0] + x[1]) / 2,
    hold = Math.min(x[1] - 1, Math.max(x[0] + 1, middle));
  // The boundary is where the score is 0: f1 = -(w0 × f0 + bias) / w1.
  const cut = (f0, bias) => -(w0 * f0 + bias) / w1;
  const name = i => `${i} s [${trials[i][0]}, ${trials[i][1]}]`;
  return {
    title: spec.title,
    controls: () => [neuroBenchRange('bias', 'Bias', spec.bias, value => neuroBenchNum(value))],
    presets: [],
    compute: state => neuroBenchBoundary(trials, spec.weights, state.bias),
    facts: (state, result) => ({ bias: state.bias, correct: result.correct }),
    draw(state, result, geom, full) {
      const frame = neuroBenchFrame(geom, {
        x,
        y,
        xLabel: xName,
        yLabel: yName,
        xTicks: neuroBenchTicks(x[0], x[1], geom.W < 440 ? 3 : 5).map(tick => [tick, neuroBenchNum(tick)]),
        grip: true,
      });
      const px = neuroBenchPx,
        from = [frame.L, frame.y(cut(x[0], state.bias))],
        to = [frame.R, frame.y(cut(x[1], state.bias))];
      // Class 1 lies on the side where the score is above 0.
      const upper = w1 > 0 ? frame.T - 400 : frame.B + 400;
      const point = (trial, i) => {
        const cx = px(frame.x(trial[0])),
          cy = px(frame.y(trial[1])),
          bad = full && result.wrong.includes(i);
        return `${trial[2] ? `<circle class="neuro-fig-pt-b" cx="${cx}" cy="${cy}" r="5.5"/>` : `<rect class="neuro-fig-pt-a" x="${cx - 5}" y="${cy - 5}" width="10" height="10" fill="none" stroke-width="2"/>`}
          ${bad ? `<circle class="nx-live-miss" cx="${cx}" cy="${cy}" r="11" fill="none"/>` : ''}<text class="nx-live-tag is-quiet" x="${cx + 9}" y="${cy + 15}">${i} s</text>`;
      };
      const svg = `<defs><clipPath id="${box}"><rect x="${frame.L}" y="${frame.T}" width="${frame.R - frame.L}" height="${frame.B - frame.T}"/></clipPath></defs>
        <g clip-path="url(#${box})"><path class="nx-live-side" d="M${px(from[0])} ${px(from[1])}L${px(to[0])} ${px(to[1])}V${upper}H${frame.L}Z"/></g>${frame.svg}
        <g clip-path="url(#${box})"><path class="nx-live-cut" d="M${px(from[0])} ${px(from[1])}L${px(to[0])} ${px(to[1])}" fill="none"/></g>
        ${trials.map(point).join('')}`;
      return {
        svg,
        grip: {
          key: 'bias',
          x: frame.x(hold),
          y: Math.min(frame.B, Math.max(frame.T, frame.y(cut(hold, state.bias)))),
          fromY: py => -(w0 * hold + w1 * frame.yInv(py)),
        },
      };
    },
    key: full =>
      `Filled circles are trials labeled ${esc(names[1])}; hollow squares are labeled ${esc(names[0])}. The tinted side of the line is where the score is above 0. Each point shows its trial time.${full ? ' Red rings: trials the rule labels wrongly.' : ''}`,
    read(state, result, full) {
      return [
        ['Scores, trials 0 s to ' + (trials.length - 1) + ' s', result.scores.map(neuroBenchNum).join(', ')],
        [`The rule says “${names[1]}”`, `${result.decoded.filter(Boolean).length} of ${trials.length}`],
        ...(full
          ? [
              ['Labeled correctly', `${result.correct} of ${trials.length}`, result.wrong.length ? 'warn' : 'good'],
              ['Labeled wrongly', result.wrong.length ? result.wrong.map(name).join('; ') : 'none'],
            ]
          : []),
      ];
    },
    table: (state, result, full) => ({
      head: ['Trial', xName, yName, 'Label', 'Score', ...(full ? ['Decoded'] : [])],
      rows: trials.map((trial, i) => [
        `${i} s`,
        trial[0],
        trial[1],
        names[trial[2]],
        neuroBenchNum(result.scores[i]),
        ...(full ? [names[result.decoded[i]] + (result.wrong.includes(i) ? ' (wrong)' : '')] : []),
      ]),
    }),
  };
}

// Centered moving average with an adjustable window width and edge rule.
function neuroBenchAverage(spec, sim) {
  const series = sim.series,
    values = series.values,
    count = values.length,
    top = Math.max(...values);
  const time = i => (series.xStart || 0) + i / series.sampleRateHz;
  const list = output => `[${output.map(item => neuroBenchNum(item.value)).join(', ')}]`;
  return {
    title: spec.title || series.title,
    controls: () => [
      neuroBenchRange('width', 'Window width', spec.width, value => (value === 1 ? '1 sample' : `${value} samples`)),
      { key: 'pad', label: 'Pad both ends with zeros', toggle: true, value: spec.pad.value ? 1 : 0 },
    ],
    presets: [],
    compute: state => neuroBenchSmooth(values, state.width, !!state.pad),
    facts: (state, result) => ({ width: state.width, pad: state.pad ? 1 : 0, outputs: result.length }),
    draw(state, result, geom) {
      const frame = neuroBenchFrame(geom, {
        x: [0, count - 1],
        y: [Math.min(0, ...values), top * 1.12 || 1],
        xLabel: 'Sample index',
        yLabel: `${series.yLabel || 'Amplitude'} (${series.unit})`,
        xTicks: (count * 22 > geom.W - 60 ? neuroBenchTicks(0, count - 1, 5) : values.map((_, i) => i)).map(i => [
          i,
          String(i),
        ]),
      });
      const px = neuroBenchPx;
      const svg = `${frame.svg}${neuroBenchLine(
        frame,
        values.map((value, i) => [i, value]),
        'neuro-fig-line nx-live-faint'
      )}
        ${values.map((value, i) => `<circle class="neuro-fig-dot nx-live-faint" cx="${px(frame.x(i))}" cy="${px(frame.y(value))}" r="3"/>`).join('')}
        ${neuroBenchLine(
          frame,
          result.map(item => [item.index, item.value]),
          'nx-live-out'
        )}
        ${result.map(item => `<rect class="nx-live-out-dot" x="${px(frame.x(item.index) - 4.5)}" y="${px(frame.y(item.value) - 4.5)}" width="9" height="9"/>`).join('')}`;
      return { svg, grip: null };
    },
    key: () =>
      'Faint line with dots: the input. Amber line with squares: the moving average, drawn at each window’s center sample.',
    read(state, result) {
      const peak = result.length ? Math.max(...result.map(item => item.value)) : 0;
      return [
        // A long list says nothing at a glance. Its values stand in the table.
        ...(count > 16 ? [] : [['Output', result.length ? list(result) : 'no full window fits']]),
        ['Output samples', `${result.length} of ${count}`],
        ['Highest value', `${neuroBenchNum(top)} in, ${neuroBenchNum(peak)} out`],
      ];
    },
    table: (state, result) => ({
      head: ['Index', 'Time (s)', `Input (${series.unit})`, 'Moving average'],
      rows: values.map((value, i) => {
        const out = result.find(item => item.index === i);
        return [i, neuroBenchNum(time(i)), value, out ? neuroBenchNum(out.value) : '—'];
      }),
    }),
  };
}

/* ---------- Steering by hand ---------- */

// What a controller sees when its view of the cursor is `delay` seconds old. `trail` lists
// [time, position] pairs, oldest first.
function neuroBenchSeen(trail, now, delay) {
  const at = now - delay;
  let i = trail.length - 1;
  while (i > 0 && trail[i][0] > at) i--;
  const from = trail[i],
    to = trail[i + 1];
  if (!to || at <= from[0]) return from[1];
  return from[1] + ((to[1] - from[1]) * (at - from[0])) / (to[0] - from[0] || 1);
}
const neuroBenchHandSpan = spec => [Math.min(0, spec.target) - 0.25, Math.max(0, spec.target) + 0.75];
function neuroBenchHandMarkup(spec) {
  const [low, high] = neuroBenchHandSpan(spec),
    at = value => neuroBenchPx(((value - low) / (high - low)) * 100);
  return `<div class="nx-live-hand" data-bench-hand>
    <p class="nx-live-sub">Your turn</p>
    <p class="nx-live-hand-note">You are the loop now. Hold a button, or an arrow key, to move the dot. Let go inside the target. <span data-hand-lag></span></p>
    <div class="nx-live-track"><i class="nx-live-zone" style="left:${at(spec.target - spec.hand.zone)}%;width:${at(low + 2 * spec.hand.zone)}%"></i><i class="nx-live-start" style="left:${at(0)}%"></i><i class="nx-live-dot" data-hand-dot style="left:${at(0)}%"></i></div>
    <div class="nx-live-scale" aria-hidden="true"><span style="left:${at(0)}%">0</span><span style="left:${at(spec.target)}%">target</span></div>
    <div class="nx-live-tools"><button type="button" class="nx-live-chip" data-hand-move="-1" aria-keyshortcuts="ArrowLeft">&larr; Hold left</button><button type="button" class="nx-live-chip" data-hand-move="1" aria-keyshortcuts="ArrowRight">Hold right &rarr;</button><button type="button" class="nx-live-chip is-reset" data-hand-reset>Start over</button></div>
    <p class="nx-live-hand-say" role="status" data-hand-say>The dot is at 0.</p>
  </div>`;
}
// The reader holds a button and the cursor moves at a fixed speed. The dot shows where the cursor
// was `delay` seconds ago, which is all a delayed loop ever sees.
function neuroBenchHandMount(host, spec, state) {
  const panel = host.querySelector('[data-bench-hand]');
  if (!panel || typeof requestAnimationFrame !== 'function') return null;
  const [low, high] = neuroBenchHandSpan(spec),
    { speed, zone } = spec.hand,
    dot = panel.querySelector('[data-hand-dot]'),
    say = panel.querySelector('[data-hand-say]');
  const delay = () => state.delay * spec.dt;
  let position = 0,
    direction = 0,
    clock = 0,
    last = null,
    frame = 0,
    moves = 0,
    trail = [[0, 0]];
  const place = seen => (dot.style.left = `${neuroBenchPx(((seen - low) / (high - low)) * 100)}%`);
  const report = () => {
    const off = position - spec.target,
      inside = Math.abs(off) <= zone + 1e-9,
      round = value => neuroBenchNum(Math.round(value * 100) / 100);
    panel.classList.toggle('is-in', !!moves && inside);
    say.textContent = moves
      ? `Stopped at ${round(position)}: ${inside ? 'inside the target' : `${round(Math.abs(off))} ${off > 0 ? 'past' : 'short of'} the target`}. Moves so far: ${moves}.`
      : 'The dot is at 0.';
  };
  const tick = now => {
    frame = 0;
    if (!panel.isConnected) return;
    // A long gap means the page was in the background, where a released key is never reported.
    if (last != null && now - last > 500) direction = 0;
    const elapsed = last == null ? 0 : Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    clock += elapsed;
    if (direction) position = Math.min(high, Math.max(low, position + direction * speed * elapsed));
    trail.push([clock, position]);
    while (trail.length > 2 && trail[1][0] < clock - delay() - 0.1) trail.shift();
    const seen = neuroBenchSeen(trail, clock, delay());
    place(seen);
    if (direction || Math.abs(seen - position) > 1e-4) frame = requestAnimationFrame(tick);
    else {
      last = null;
      report();
    }
  };
  const steer = next => {
    if (next === direction) return;
    if (next && !direction) {
      moves++;
      panel.classList.remove('is-in');
      say.textContent = 'Moving. Let go to stop.';
    }
    direction = next;
    if (!frame) frame = requestAnimationFrame(tick);
  };
  panel.querySelectorAll('[data-hand-move]').forEach(button => {
    const way = Number(button.dataset.handMove),
      stop = () => direction === way && steer(0),
      press = event => event.key === ' ' || event.key === 'Enter';
    button.addEventListener('pointerdown', event => {
      button.setPointerCapture?.(event.pointerId);
      steer(way);
    });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur'])
      button.addEventListener(type, stop);
    button.addEventListener('keydown', event => {
      if (!press(event)) return;
      event.preventDefault();
      if (!event.repeat) steer(way);
    });
    button.addEventListener('keyup', event => press(event) && stop());
    button.addEventListener('contextmenu', event => event.preventDefault());
  });
  const arrow = event => (event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0);
  panel.addEventListener('keydown', event => {
    const way = arrow(event);
    if (!way) return;
    event.preventDefault();
    if (!event.repeat) steer(way);
  });
  panel.addEventListener('keyup', event => arrow(event) === direction && steer(0));
  panel.querySelector('[data-hand-reset]').addEventListener('click', () => {
    direction = 0;
    position = 0;
    moves = 0;
    trail = [[clock, 0]];
    place(0);
    report();
  });
  const lag = panel.querySelector('[data-hand-lag]');
  return {
    sync() {
      lag.textContent = delay() ? `Your view of it is ${neuroBenchNum(delay())} s old.` : 'Your view of it is live.';
    },
  };
}

// One model neuron. In `drive` mode the reader sets a steady input; in `pair` mode two input spikes
// arrive and the reader sets the time between them.
function neuroBenchNeuron(spec) {
  const pair = spec.mode === 'pair',
    rule = { ...spec.cell, dt: spec.dt, steps: spec.steps },
    end = spec.steps * spec.dt,
    num = neuroBenchNum;
  return {
    title: spec.title,
    controls: () =>
      pair
        ? [neuroBenchRange('gap', 'Time between the two inputs', spec.gap, value => `${num(value)} ms`)]
        : [neuroBenchRange('drive', 'Input drive', spec.drive, value => `${num(value)} mV`)],
    presets: [],
    compute: state =>
      neuroBenchMembrane(
        pair
          ? {
              ...rule,
              kicks: [0, state.gap].map(late => ({ step: Math.round((spec.first + late) / spec.dt), size: spec.kick })),
            }
          : { ...rule, drive: state.drive }
      ),
    facts: (state, result) => ({ gap: state.gap ?? 0, drive: state.drive ?? 0, spikes: result.spikes.length }),
    draw(state, result, geom) {
      const { rest, threshold } = spec.cell,
        top = threshold + 15;
      const frame = neuroBenchFrame(geom, {
        x: [0, end],
        y: [Math.min(spec.cell.reset, rest) - 5, top],
        xLabel: 'Time (ms)',
        yLabel: 'Membrane voltage (mV)',
        xTicks: [0, end / 2, end].map(time => [time, num(time)]),
      });
      const px = neuroBenchPx,
        level = value => `M${frame.L} ${px(frame.y(value))}H${frame.R}`;
      // The model marks a spike as an instant. The stroke to the top edge only makes that instant visible.
      const trace = [];
      result.volts.forEach((volts, n) => {
        if (result.spikes.includes(n)) trace.push([n * spec.dt, threshold], [n * spec.dt, top]);
        trace.push([n * spec.dt, volts]);
      });
      const arrivals = pair ? [spec.first, spec.first + state.gap] : [];
      return {
        svg: `${frame.svg}
        <path class="nx-live-edge is-quiet" d="${level(rest)}" fill="none"/>
        <path class="neuro-series-threshold" d="${level(threshold)}" fill="none" stroke-width="2" stroke-dasharray="6 4"/>
        ${neuroBenchLine(frame, trace, 'neuro-fig-line')}
        ${arrivals.map(time => `<path class="nx-live-in" d="M${px(frame.x(time))} ${px(frame.B - 14)}V${px(frame.B - 2)}m-4 -5l4 5l4 -5" fill="none"/>`).join('')}`,
        grip: null,
      };
    },
    key: () =>
      `Dashed amber line: the threshold. Dotted grey line: the resting voltage. A stroke to the top edge marks a spike.${pair ? ' Arrows: the two input spikes.' : ''}`,
    read(state, result) {
      const fired = result.spikes.length;
      if (pair)
        return [
          ['Highest voltage', fired ? 'reached the threshold' : `${num(Math.round(result.peak * 10) / 10)} mV`],
          ['Output spikes', String(fired), fired ? 'good' : ''],
        ];
      return [
        ['Spikes in this window', String(fired), fired ? 'good' : ''],
        ['Settles at', fired ? 'does not settle' : `${num(result.settle)} mV`],
        ['First spike after', fired ? `${num(result.spikes[0] * spec.dt)} ms` : 'no spike'],
        ['Steady rate', result.gap ? `${num(Math.round(1000 / result.gap))} Hz` : 'none'],
      ];
    },
    table: (state, result) => ({
      head: ['Time (ms)', 'Voltage (mV)', 'Spike'],
      rows: result.volts.map((volts, n) => [
        num(n * spec.dt),
        num(Math.round(volts * 100) / 100),
        result.spikes.includes(n) ? 'yes' : '',
      ]),
    }),
  };
}

// Firing rate against movement direction for one or two cosine-tuned cells.
function neuroBenchTuning(spec) {
  const num = neuroBenchNum,
    [first, second] = spec.cells,
    step = spec.direction.step;
  const shown = state => (state.both ? [first, second] : [first]);
  return {
    title: spec.title,
    controls: () => [
      neuroBenchRange('direction', 'Movement direction', spec.direction, value => `${num(value)}°`),
      { key: 'both', label: `Also record ${second.name}`, toggle: true, value: 0 },
    ],
    presets: [],
    compute: state => ({
      rates: spec.cells.map(cell => neuroBenchTuned(cell, state.direction)),
      same: neuroBenchSameRates(shown(state), state.direction, step),
    }),
    facts: (state, result) => ({ direction: state.direction, both: state.both ? 1 : 0, same: result.same.length }),
    draw(state, result, geom) {
      const peak = Math.max(...spec.cells.map(cell => cell.base + cell.depth));
      const frame = neuroBenchFrame(geom, {
        x: [0, 360],
        y: [0, Math.ceil(peak / 10) * 10 + 5],
        xLabel: 'Movement direction (degrees)',
        yLabel: 'Firing rate (spikes/s)',
        xTicks: [0, 90, 180, 270, 360].map(angle => [angle, String(angle)]),
      });
      const px = neuroBenchPx,
        curve = cell => Array.from({ length: 73 }, (_, i) => [i * 5, neuroBenchTuned(cell, i * 5)]);
      const rate = result.rates[0],
        x = px(frame.x(state.direction));
      return {
        svg: `${frame.svg}
        <path class="nx-live-cut" d="M${x} ${frame.T}V${frame.B}" fill="none"/>
        <path class="nx-live-edge" d="M${frame.L} ${px(frame.y(rate))}H${frame.R}" fill="none"/>
        ${neuroBenchLine(frame, curve(first), 'neuro-fig-line')}
        ${state.both ? neuroBenchLine(frame, curve(second), 'neuro-fig-compare nx-live-other') : ''}
        ${result.same.map(angle => `<circle class="nx-live-out-dot" cx="${px(frame.x(angle))}" cy="${px(frame.y(rate))}" r="5"/>`).join('')}
        ${state.both ? `<circle class="neuro-fig-dot" cx="${x}" cy="${px(frame.y(result.rates[1]))}" r="4"/>` : ''}`,
        grip: null,
      };
    },
    key: () =>
      `Mint curve: ${esc(first.name)}. Amber dots: every direction that would give the rates you see now. With ${esc(second.name)} added (dotted curve), a direction has to match both cells.`,
    read: (state, result) => [
      [first.name, `${num(Math.round(result.rates[0] * 10) / 10)} spikes/s`],
      [second.name, state.both ? `${num(Math.round(result.rates[1] * 10) / 10)} spikes/s` : 'not recorded'],
      [
        'Directions that fit',
        result.same.map(angle => `${num(angle)}°`).join(' or '),
        result.same.length > 1 ? 'warn' : 'good',
      ],
    ],
    table: () => ({
      head: ['Direction', `${first.name} (spikes/s)`, `${second.name} (spikes/s)`],
      rows: Array.from({ length: Math.round(360 / step) }, (_, i) => [
        `${num(i * step)}°`,
        ...spec.cells.map(cell => num(Math.round(neuroBenchTuned(cell, i * step) * 100) / 100)),
      ]),
    }),
  };
}

// Sweep a test frequency across a trace. Every frequency passed so far leaves its bar, so the reader
// paints the spectrum from left to right.
function neuroBenchSweep(spec) {
  const values = neuroBenchWaves(spec.parts, spec.rateHz, spec.seconds),
    control = spec.frequency,
    grid = Array.from(
      { length: Math.round((control.max - control.min) / control.step) + 1 },
      (_, i) => control.min + i * control.step
    ),
    sizes = grid.map(hz => neuroBenchProbe(values, spec.rateHz, hz)),
    num = neuroBenchNum,
    short = value => num(Math.round(value * 10) / 10);
  const reach = Math.max(...values.map(Math.abs)),
    tallest = Math.max(...sizes);
  return {
    title: spec.title,
    height: width => (width < 440 ? 354 : 414),
    controls: () => [neuroBenchRange('hz', 'Test frequency', control, value => `${num(value)} Hz`)],
    presets: [],
    compute(state) {
      const seen = grid.filter(hz => hz <= state.hz + 1e-9).length,
        best = sizes.slice(0, seen).reduce((top, size, i, list) => (size > list[top] ? i : top), 0);
      return { size: sizes[seen - 1], seen, best: grid[best], top: sizes[best] };
    },
    facts: (state, result) => ({ hz: state.hz, best: result.best }),
    draw(state, result, geom) {
      const split = Math.round(geom.H * 0.52),
        px = neuroBenchPx;
      const trace = neuroBenchFrame(
        { W: geom.W, H: split },
        {
          x: [0, spec.seconds],
          y: [-Math.ceil(reach / 5) * 5, Math.ceil(reach / 5) * 5],
          xLabel: 'Time (s)',
          yLabel: `Trace (${spec.unit})`,
          xTicks: [0, spec.seconds / 2, spec.seconds].map(time => [time, num(time)]),
        }
      );
      const bars = neuroBenchFrame(
        { W: geom.W, H: geom.H - split },
        {
          x: [control.min - control.step, control.max + control.step],
          y: [0, Math.ceil(tallest * 1.15)],
          xLabel: 'Frequency (Hz)',
          yLabel: `Size (${spec.unit})`,
          xTicks: neuroBenchTicks(control.min, control.max, trace.narrow ? 4 : 6).map(hz => [hz, num(hz)]),
        }
      );
      const wave = Array.from({ length: values.length }, (_, n) => {
        const time = n / spec.rateHz;
        return [time, reach * 0.55 * Math.sin(2 * Math.PI * state.hz * time)];
      });
      const wide = Math.max(3, ((bars.R - bars.L) / (grid.length + 1)) * 0.6);
      return {
        svg: `${trace.svg}
        ${neuroBenchLine(trace, wave, 'nx-live-probe')}
        ${neuroBenchLine(
          trace,
          values.map((value, n) => [n / spec.rateHz, value]),
          'neuro-fig-line'
        )}
        <g transform="translate(0 ${split})">${bars.svg}
        ${grid
          .slice(0, result.seen)
          .map((hz, i) => {
            const y = bars.y(sizes[i]);
            return `<rect class="nx-live-bar${hz === state.hz ? ' is-now' : ''}" x="${px(bars.x(hz) - wide / 2)}" y="${px(Math.min(y, bars.B - 1))}" width="${px(wide)}" height="${px(Math.max(1, bars.B - y))}"/>`;
          })
          .join('')}</g>`,
        grip: null,
      };
    },
    key: () =>
      'Top: the trace (mint) and the test wave (amber). Bottom: one bar for every frequency tested so far. A tall bar means the trace keeps step with that wave.',
    read: (state, result) => [
      ['Size at this frequency', `${short(result.size)} ${spec.unit}`, result.size > tallest * 0.5 ? 'good' : ''],
      ['Largest so far', result.top < 0.05 ? 'nothing yet' : `${num(result.best)} Hz`],
    ],
    table: (state, result) => ({
      head: ['Frequency (Hz)', `Size (${spec.unit})`],
      rows: grid.slice(0, result.seen).map((hz, i) => [num(hz), num(Math.round(sizes[i] * 100) / 100)]),
    }),
  };
}

// Push an electrode tip through tissue with a few cells in it. Above: where the tip and the cells are.
// Below: the trace the tip records at that depth.
function neuroBenchElectrode(spec) {
  const num = neuroBenchNum,
    dt = 0.1,
    count = Math.round(spec.window / dt) + 1,
    noise = neuroBenchNoise(count, spec.noise);
  const edges = width => ({ L: width < 440 ? 36 : 46, R: width - 14 });
  // Radius, on screen, of the circle inside which a spike reaches the detection threshold.
  const ringAt = width =>
    (Math.sqrt(spec.full / spec.limit - 1) * spec.reach * (edges(width).R - edges(width).L)) / spec.tip.max;
  const pulse = time => 0.3 * Math.exp(-(((time - 0.5) / 0.25) ** 2)) - Math.exp(-((time / 0.15) ** 2));
  return {
    title: spec.title,
    height: width => Math.round(2 * ringAt(width) + (width < 440 ? 276 : 314)),
    controls: () => [neuroBenchRange('tip', 'Depth of the tip', spec.tip, value => `${num(value)} µm`)],
    presets: [],
    compute(state) {
      const cells = neuroBenchHeard(spec, state.tip);
      return { cells, heard: cells.filter(cell => cell.heard).length };
    },
    facts: (state, result) => ({ tip: state.tip, heard: result.heard }),
    draw(state, result, geom) {
      const px = neuroBenchPx,
        deep = spec.tip.max;
      const { L, R } = edges(geom.W),
        along = depth => L + (depth / deep) * (R - L),
        scale = (R - L) / deep,
        ring = ringAt(geom.W),
        line = px(ring + 22),
        split = Math.round(2 * ring + 40),
        tipX = px(along(state.tip));
      const cells = spec.cells
        .map((cell, i) => {
          const x = px(along(cell.depth)),
            y = px(line + cell.side * scale),
            on = result.cells[i].heard;
          return `<circle class="nx-live-cell${on ? ' is-on' : ''}" cx="${x}" cy="${y}" r="9"/><text class="nx-live-cellname${on ? ' is-on' : ''}" x="${x}" y="${px(y + 4)}" text-anchor="middle">${esc(cell.name)}</text>`;
        })
        .join('');
      const trace = neuroBenchFrame(
        { W: geom.W, H: geom.H - split },
        {
          x: [0, spec.window],
          y: [-spec.full - 10, Math.round(spec.full * 0.3) + 20],
          xLabel: 'Time (ms)',
          yLabel: 'Recorded voltage (µV)',
          xTicks: [0, spec.window / 2, spec.window].map(time => [time, num(time)]),
        }
      );
      const values = noise.map((value, n) =>
        spec.cells.reduce(
          (sum, cell, i) =>
            sum + result.cells[i].size * cell.spikes.reduce((all, time) => all + pulse(n * dt - time), 0),
          value
        )
      );
      const names = spec.cells
        .map((cell, i) =>
          result.cells[i].heard
            ? cell.spikes
                .map(
                  time =>
                    `<text class="nx-live-tag" x="${px(trace.x(time))}" y="${px(trace.y(-result.cells[i].size) + 22)}" text-anchor="middle">${esc(cell.name)}</text>`
                )
                .join('')
            : ''
        )
        .join('');
      return {
        svg: `<circle class="nx-live-event" cx="${tipX}" cy="${line}" r="${px(ring)}"/>
        <path class="neuro-fig-axis" d="M${L} 22V${split - 18}" fill="none"/><path class="nx-live-shank" d="M${L} ${line}H${tipX}" fill="none"/><circle class="nx-live-out-dot" cx="${tipX}" cy="${line}" r="4"/>${cells}
        <text class="nx-live-axis" x="${L}" y="14">Surface</text><text class="nx-live-axis" x="${R}" y="14" text-anchor="end">${num(deep)} µm deep</text>
        <g transform="translate(0 ${split})">${trace.svg}
        <path class="neuro-series-threshold" d="M${trace.L} ${px(trace.y(-spec.limit))}H${trace.R}" fill="none" stroke-width="2" stroke-dasharray="6 4"/>
        ${neuroBenchLine(
          trace,
          values.map((value, n) => [n * dt, value]),
          'neuro-fig-line is-thin'
        )}${names}</g>`,
        grip: null,
      };
    },
    key: () =>
      `Top: the electrode (amber tip) and the cells near its path. Inside the shaded circle a spike is large enough to cross the detection threshold. Bottom: what the tip records. Dashed amber line: the detection threshold, ${num(-spec.limit)} µV.`,
    read: (state, result) => [
      ...spec.cells.map((cell, i) => [
        `Cell ${cell.name}`,
        `${num(Math.round(result.cells[i].size))} µV from ${num(Math.round(result.cells[i].distance))} µm away`,
        result.cells[i].heard ? 'good' : '',
      ]),
      ['Cells above the threshold', `${result.heard} of ${spec.cells.length}`],
    ],
    table: (state, result) => ({
      head: ['Cell', 'Distance (µm)', 'Spike size (µV)', 'Above the threshold'],
      rows: spec.cells.map((cell, i) => [
        cell.name,
        num(Math.round(result.cells[i].distance * 10) / 10),
        num(Math.round(result.cells[i].size * 10) / 10),
        result.cells[i].heard ? 'yes' : 'no',
      ]),
    }),
  };
}

// Place an implant on a picture of the brain and read what the cells at that spot carry.
function neuroBenchMap(spec) {
  const spots = spec.spots,
    at = state => spots[state.spot - 1];
  return {
    title: spec.title,
    picture: true,
    height: width => Math.round((width - 28) / spec.ratio) + 28,
    controls: () => [
      neuroBenchRange('spot', 'Place of the array', spec.spot, value => `${neuroBenchNum(value)} of ${spots.length}`),
    ],
    presets: spots.map((spot, i) => ({ label: spot.name, set: { spot: i + 1 } })),
    compute: state => at(state),
    facts: state => ({ spot: state.spot }),
    draw(state, result, geom) {
      const px = neuroBenchPx,
        w = geom.W - 28,
        h = w / spec.ratio,
        dot = (spot, i) => {
          const x = px(14 + (spot.x / 100) * w),
            y = px(14 + (spot.y / 100) * h),
            on = i + 1 === state.spot;
          return on
            ? `<rect class="nx-live-array" x="${x - 11}" y="${y - 11}" width="22" height="22" rx="3"/><text class="nx-live-spot is-on" x="${x}" y="${y + 4}" text-anchor="middle">${i + 1}</text>`
            : `<circle class="nx-live-place" cx="${x}" cy="${y}" r="11"/><text class="nx-live-spot" x="${x}" y="${y + 4}" text-anchor="middle">${i + 1}</text>`;
        };
      return {
        svg: `<rect class="nx-live-paper" x="0" y="0" width="${geom.W}" height="${geom.H}"/><image href="${esc(spec.src)}" x="14" y="14" width="${px(w)}" height="${px(h)}"/><svg x="14" y="14" width="${px(w)}" height="${px(h)}" viewBox="0 0 100 100" preserveAspectRatio="none">${(spec.areas || []).map((d, i) => `<path class="nx-pic-area is-${i % 2 ? 'b' : 'a'}" d="${d}"/>`).join('')}</svg>${spots.map(dot).join('')}`,
        grip: null,
      };
    },
    key: () =>
      `Left side of the brain, front on the left. The numbered dots are places to choose from. The mint square is the array. Picture: ${esc(spec.credit)}`,
    read: (state, result) => [
      ['The cells here carry', result.carries, 'good'],
      ['Used for', result.used],
    ],
    table: () => ({
      head: ['Place', 'What the cells carry', 'Used for'],
      rows: spots.map((spot, i) => [`${i + 1}. ${spot.name}`, spot.carries, spot.used]),
    }),
  };
}

const NEURO_BENCH_KINDS = {
  detector: neuroBenchDetector,
  margin: neuroBenchMargin,
  cursor: neuroBenchCursor,
  decoder: neuroBenchDecoder,
  average: neuroBenchAverage,
  neuron: neuroBenchNeuron,
  tuning: neuroBenchTuning,
  sweep: neuroBenchSweep,
  electrode: neuroBenchElectrode,
  map: neuroBenchMap,
};
// Newer instruments bring their own check: kind -> (spec, is) => true when the settings are usable.
const NEURO_BENCH_CHECKS = {};

/* ---------- Validation ---------- */

function neuroBenchValid(spec, sim) {
  const finite = Number.isFinite,
    whole = Number.isInteger,
    text = value => typeof value === 'string' && !!value.trim();
  const control = c =>
    !!c &&
    [c.value, c.min, c.max, c.step].every(finite) &&
    c.step > 0 &&
    c.min < c.max &&
    c.value >= c.min &&
    c.value <= c.max;
  const sampled = () => {
    const series = sim?.series;
    return (
      !!series &&
      Array.isArray(series.values) &&
      series.values.length > 1 &&
      series.values.length <= 64 &&
      series.values.every(finite) &&
      finite(series.sampleRateHz) &&
      series.sampleRateHz > 0 &&
      text(series.title) &&
      typeof series.unit === 'string'
    );
  };
  const span = item =>
    !!item && whole(item.start) && whole(item.end) && item.start >= 0 && item.end >= item.start && text(item.label);
  if (!spec || typeof spec !== 'object' || !NEURO_BENCH_KINDS[spec.kind] || !['open', 'after'].includes(spec.gate))
    return false;
  if (!text(spec.task) || (spec.gate === 'open' && !text(spec.explore))) return false;
  if (
    spec.goal != null &&
    !(
      text(spec.done) &&
      Array.isArray(spec.goal) &&
      spec.goal.length > 0 &&
      spec.goal.every(
        rule =>
          Array.isArray(rule) && rule.length === 3 && text(rule[0]) && ['=', '>', '<', '>=', '<='].includes(rule[1])
      )
    )
  )
    return false;
  if (NEURO_BENCH_CHECKS[spec.kind])
    return text(spec.title) && NEURO_BENCH_CHECKS[spec.kind](spec, { text, finite, whole, control }) === true;
  if (spec.kind === 'detector') {
    const count = sim?.series?.values?.length || 0;
    const views = {
      count: () => true,
      event: () => span(spec.event),
      confirm: () => span(spec.event) && !!spec.confirm,
    };
    return (
      sampled() &&
      control(spec.threshold) &&
      !!views[spec.view]?.() &&
      (spec.event == null || (span(spec.event) && spec.event.end < count)) &&
      (spec.confirm == null ||
        (whole(spec.confirm.value) &&
          whole(spec.confirm.max) &&
          spec.confirm.value >= 1 &&
          spec.confirm.max > 1 &&
          spec.confirm.value <= spec.confirm.max)) &&
      (spec.artifact == null ||
        (whole(spec.artifact.index) &&
          spec.artifact.index >= 0 &&
          spec.artifact.index < count &&
          text(spec.artifact.label) &&
          (spec.artifact.tag == null || text(spec.artifact.tag)))) &&
      (spec.presets || []).every(
        preset =>
          text(preset.label) &&
          finite(preset.threshold) &&
          neuroBenchSnap(preset.threshold, spec.threshold) === preset.threshold &&
          whole(preset.confirm) &&
          preset.confirm >= 1 &&
          preset.confirm <= (spec.confirm?.max || 1)
      ) &&
      (spec.costs == null ||
        (whole(spec.costs.falseAction) &&
          whole(spec.costs.missedEvent) &&
          spec.costs.falseAction >= 1 &&
          spec.costs.falseAction <= 10 &&
          spec.costs.missedEvent >= 1 &&
          spec.costs.missedEvent <= 40 &&
          Array.isArray(spec.costs.settings) &&
          spec.costs.settings.length > 1 &&
          spec.costs.settings.every(item => text(item.label) && whole(item.falseActions) && whole(item.missed))))
    );
  }
  if (spec.kind === 'margin')
    return (
      sampled() &&
      finite(spec.threshold) &&
      control(spec.margin) &&
      spec.margin.min >= 0 &&
      Array.isArray(spec.labels) &&
      spec.labels.length === 2 &&
      spec.labels.every(text)
    );
  if (spec.kind === 'cursor') {
    const setting = c => !!c && finite(c.value) && (c.min == null || control(c));
    return (
      text(spec.title) &&
      [spec.target, spec.dt].every(finite) &&
      spec.dt > 0 &&
      whole(spec.steps) &&
      spec.steps >= 4 &&
      spec.steps <= 60 &&
      ['gain', 'limit', 'delay'].every(key => setting(spec[key])) &&
      ['gain', 'limit', 'delay'].some(key => spec[key].min != null) &&
      whole(spec.delay.value) &&
      (spec.delay.min == null || (whole(spec.delay.min) && whole(spec.delay.step))) &&
      spec.limit.value > 0 &&
      Array.isArray(spec.readouts) &&
      spec.readouts.length > 0 &&
      spec.readouts.every(key => ['firstStep', 'peak', 'overshoot', 'settle', 'clipped'].includes(key)) &&
      (spec.mask == null || Array.isArray(spec.mask)) &&
      (spec.compare == null ||
        (text(spec.compare.label) && !!spec.compare.set && typeof spec.compare.set === 'object')) &&
      (spec.hand == null ||
        (spec.delay.min != null && [spec.hand.speed, spec.hand.zone].every(value => finite(value) && value > 0)))
    );
  }
  if (spec.kind === 'neuron') {
    const cell = spec.cell;
    return (
      text(spec.title) &&
      !!cell &&
      [cell.rest, cell.threshold, cell.reset, cell.tau, spec.dt].every(finite) &&
      cell.rest < cell.threshold &&
      cell.reset < cell.threshold &&
      cell.tau > 0 &&
      spec.dt > 0 &&
      spec.dt < cell.tau &&
      (cell.hold == null || (whole(cell.hold) && cell.hold >= 0)) &&
      whole(spec.steps) &&
      spec.steps >= 10 &&
      spec.steps <= 200 &&
      (spec.mode === 'pair'
        ? control(spec.gap) && spec.gap.min >= 0 && [spec.first, spec.kick].every(value => finite(value) && value > 0)
        : spec.mode === 'drive' && control(spec.drive))
    );
  }
  if (spec.kind === 'map')
    return (
      [spec.title, spec.credit].every(text) &&
      /^assets\/[a-z0-9-]+\.(svg|png)$/.test(spec.src) &&
      finite(spec.ratio) &&
      spec.ratio > 0 &&
      (spec.areas == null ||
        (Array.isArray(spec.areas) &&
          spec.areas.every(area => typeof area === 'string' && /^[MLCHVZ\d .-]+$/i.test(area)))) &&
      Array.isArray(spec.spots) &&
      spec.spots.length > 1 &&
      spec.spots.length <= 8 &&
      control(spec.spot) &&
      spec.spot.min === 1 &&
      spec.spot.step === 1 &&
      spec.spot.max === spec.spots.length &&
      spec.spots.every(
        spot =>
          [spot?.name, spot?.carries, spot?.used].every(text) &&
          [spot.x, spot.y].every(value => finite(value) && value >= 0 && value <= 100)
      )
    );
  if (spec.kind === 'electrode')
    return (
      text(spec.title) &&
      control(spec.tip) &&
      spec.tip.min >= 0 &&
      [spec.full, spec.reach, spec.limit, spec.noise, spec.window].every(value => finite(value) && value > 0) &&
      spec.limit < spec.full &&
      spec.window <= 60 &&
      Array.isArray(spec.cells) &&
      spec.cells.length > 0 &&
      spec.cells.length <= 4 &&
      spec.cells.every(
        cell =>
          text(cell?.name) &&
          [cell.depth, cell.side].every(finite) &&
          cell.depth >= 0 &&
          cell.depth <= spec.tip.max &&
          Array.isArray(cell.spikes) &&
          cell.spikes.length > 0 &&
          cell.spikes.every(time => finite(time) && time >= 0 && time <= spec.window)
      )
    );
  if (spec.kind === 'sweep')
    return (
      text(spec.title) &&
      text(spec.unit) &&
      control(spec.frequency) &&
      [spec.rateHz, spec.seconds].every(value => finite(value) && value > 0) &&
      spec.rateHz * spec.seconds <= 600 &&
      spec.frequency.max < spec.rateHz / 2 &&
      Array.isArray(spec.parts) &&
      spec.parts.length > 0 &&
      spec.parts.length <= 16 &&
      spec.parts.every(part => [part?.hz, part?.size, part?.turn].every(finite) && part.hz > 0 && part.size >= 0)
    );
  if (spec.kind === 'tuning')
    return (
      text(spec.title) &&
      control(spec.direction) &&
      spec.direction.min >= 0 &&
      spec.direction.max < 360 &&
      360 % spec.direction.step === 0 &&
      Array.isArray(spec.cells) &&
      spec.cells.length === 2 &&
      spec.cells.every(
        cell =>
          text(cell?.name) && [cell.base, cell.depth, cell.preferred].every(finite) && cell.base >= 0 && cell.depth > 0
      )
    );
  if (spec.kind === 'decoder')
    return (
      text(spec.title) &&
      control(spec.bias) &&
      Array.isArray(spec.weights) &&
      spec.weights.length === 2 &&
      spec.weights.every(finite) &&
      spec.weights[1] !== 0 &&
      [spec.labels, spec.axes].every(pair => Array.isArray(pair) && pair.length === 2 && pair.every(text)) &&
      Array.isArray(spec.trials) &&
      spec.trials.length > 1 &&
      spec.trials.length <= 24 &&
      spec.trials.every(
        trial => Array.isArray(trial) && finite(trial[0]) && finite(trial[1]) && (trial[2] === 0 || trial[2] === 1)
      )
    );
  return (
    sampled() &&
    control(spec.width) &&
    whole(spec.width.min) &&
    spec.width.min % 2 === 1 &&
    spec.width.step === 2 &&
    spec.width.max <= sim.series.values.length &&
    !!spec.pad &&
    typeof spec.pad.value === 'boolean'
  );
}

/* ---------- Screen ---------- */

function neuroBenchTool(sim, spec) {
  if (!neuroBenchValid(spec, sim)) return null;
  const tool = NEURO_BENCH_KINDS[spec.kind](spec, sim);
  tool.spec = spec;
  return tool;
}
function neuroBenchState(sim, tool, full) {
  const state = (NEURO_BENCH_STATE[sim.id] ||= {});
  for (const control of tool.controls(full)) if (!(control.key in state)) state[control.key] = control.value;
  for (const [key, value] of Object.entries(tool.start || {})) if (!(key in state)) state[key] = value;
  return state;
}
const neuroBenchGeom = (width, tool) => {
  const W = Math.min(760, Math.max(240, Math.round(width)));
  return { W, H: tool.height ? tool.height(W) : W < 440 ? 236 : 276 };
};
function neuroBenchMet(facts, goal) {
  return goal.every(([key, op, want]) => {
    const have = facts[key];
    if (op === '=') return have === want;
    if (op === '>') return have > want;
    if (op === '<') return have < want;
    return op === '>=' ? have >= want : have <= want;
  });
}
// Everything on the instrument that depends on the current settings.
function neuroBenchView(tool, state, geom, full, moving = false) {
  const spec = tool.spec,
    result = tool.compute(state),
    controls = tool.controls(full),
    drawn = tool.draw(state, result, geom, full),
    read = tool.read(state, result, full),
    table = tool.table(state, result, full);
  // A slider that sweeps across the answer has not found it, so a task counts once the control rests.
  if (full && !moving && spec.goal && neuroBenchMet(tool.facts(state, result), spec.goal)) state.done = true;
  const done = full && !!spec.goal && !!state.done;
  return {
    grip: drawn.grip,
    svg: `<svg viewBox="0 0 ${geom.W} ${geom.H}" role="img" aria-label="${esc(tool.title)}: adjustable plot. The numbers under it and the exact values table describe the current setting.">${drawn.svg}</svg>`,
    read: read
      .map(
        ([label, value, tone]) =>
          `<div${tone ? ` class="is-${tone}"` : ''}><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`
      )
      .join(''),
    extra: tool.extra ? tool.extra(state, result, full) : '',
    task: full
      ? `<b>${done ? 'Done' : 'Try this'}</b><span>${esc(spec.task)}</span>`
      : `<b>Explore</b><span>${esc(spec.explore)}</span>`,
    done,
    won: done ? esc(spec.done) : '',
    table: `<table><thead><tr>${table.head.map(cell => `<th scope="col">${esc(cell)}</th>`).join('')}</tr></thead><tbody>${table.rows
      .map(
        row =>
          `<tr><th scope="row">${esc(row[0])}</th>${row
            .slice(1)
            .map(cell => `<td>${esc(cell)}</td>`)
            .join('')}</tr>`
      )
      .join('')}</tbody></table>`,
    say: `${controls
      .filter(control => !control.toggle)
      .map(control => `${control.label} ${control.text(state[control.key])}`)
      .join(', ')}. ${read.map(([label, value]) => `${label}: ${value}`).join('. ')}.`,
    atStart: controls.every(control => state[control.key] === control.value),
  };
}
const neuroBenchGripStyle = (grip, geom) =>
  `left:${neuroBenchPx((grip.x / geom.W) * 100)}%;top:${neuroBenchPx((grip.y / geom.H) * 100)}%`;
const neuroBenchFill = (control, value) =>
  `--nx-fill:${neuroBenchPx(((value - control.min) / (control.max - control.min)) * 100)}%`;

function neuroBenchMarkup(sim, spec, full) {
  const tool = neuroBenchTool(sim, spec);
  if (!tool) return '';
  const state = neuroBenchState(sim, tool, full),
    geom = neuroBenchGeom(560, tool),
    view = neuroBenchView(tool, state, geom, full),
    controls = tool.controls(full),
    later = controls.filter(item => item.zone);
  const control = item =>
    item.toggle
      ? `<label class="nx-live-check"><input type="checkbox" data-bench-control="${item.key}" ${state[item.key] ? 'checked' : ''}><span>${esc(item.label)}</span></label>`
      : `<div class="nx-live-ctl"><label for="nx-live-${esc(sim.id)}-${item.key}">${esc(item.label)}</label><span class="nx-live-val" data-bench-out="${item.key}">${esc(item.text(state[item.key]))}</span>
        <input type="range" id="nx-live-${esc(sim.id)}-${item.key}" data-bench-control="${item.key}" min="${item.min}" max="${item.max}" step="${item.step}" value="${state[item.key]}" aria-valuetext="${esc(item.text(state[item.key]))}" style="${neuroBenchFill(item, state[item.key])}"></div>`;
  return `<figure class="neuro-series nx-live" data-bench="${esc(sim.id)}" data-bench-mode="${full ? 'full' : 'explore'}">
    <figcaption><b>${esc(tool.title)}</b> <span>&middot; adjustable${tool.picture ? '' : ' &middot; synthetic data'}</span></figcaption>
    <p class="nx-live-task${view.done ? ' is-done' : ''}" data-bench-task>${view.task}</p>
    <div class="nx-live-stage"><div class="nx-live-plot" data-bench-plot>${view.svg}${view.grip ? `<span class="nx-live-grip" data-bench-grip aria-hidden="true" style="${neuroBenchGripStyle(view.grip, geom)}"><i></i></span>` : ''}</div></div>
    <p class="nx-live-key">${tool.key(full)}</p>
    <div class="nx-live-controls">${controls
      .filter(item => !item.zone)
      .map(control)
      .join('')}
      <div class="nx-live-tools">${tool.presets.map((preset, i) => `<button type="button" class="nx-live-chip" data-bench-preset="${i}">${esc(preset.label)}</button>`).join('')}<button type="button" class="nx-live-chip is-reset" data-bench-reset ${view.atStart ? 'disabled' : ''}>Back to the start</button></div></div>
    <dl class="nx-live-read" data-bench-read>${view.read}</dl>
    ${later.length ? `<div class="nx-live-controls is-later"><p class="nx-live-sub">${esc(later[0].zone)}</p>${later.map(control).join('')}</div>` : ''}
    <div data-bench-extra>${view.extra}</div>${tool.hand ? neuroBenchHandMarkup(spec) : ''}
    <p class="nx-live-won" data-bench-won ${view.won ? '' : 'hidden'}>${view.won}</p>
    <p class="nx-sr" role="status" data-bench-say></p>
    <details class="nx-live-values"><summary>Exact values</summary><div style="overflow-x:auto" data-bench-table>${view.table}</div></details>
  </figure>`;
}

function neuroBenchMount(root, sim, spec, full) {
  const host = root?.querySelector?.('[data-bench]'),
    tool = host && neuroBenchTool(sim, spec);
  if (!tool) return;
  const state = neuroBenchState(sim, tool, full),
    controls = tool.controls(full),
    find = selector => host.querySelector(selector),
    plot = find('[data-bench-plot]'),
    gripEl = find('[data-bench-grip]'),
    reset = find('[data-bench-reset]');
  const hand = tool.hand ? neuroBenchHandMount(host, spec, state) : null;
  let geom = neuroBenchGeom(560, tool),
    grip = null,
    timer = 0,
    news = '';
  const paint = (announce, moving = false) => {
    const view = neuroBenchView(tool, state, geom, full, moving);
    grip = view.grip;
    plot.querySelector('svg')?.remove();
    plot.insertAdjacentHTML('afterbegin', view.svg);
    if (gripEl && grip) gripEl.setAttribute('style', neuroBenchGripStyle(grip, geom));
    for (const control of controls) {
      const input = find(`[data-bench-control="${control.key}"]`);
      if (control.toggle) {
        input.checked = !!state[control.key];
        continue;
      }
      const text = control.text(state[control.key]);
      if (Number(input.value) !== state[control.key]) input.value = state[control.key];
      input.setAttribute('aria-valuetext', text);
      input.setAttribute('style', neuroBenchFill(control, state[control.key]));
      find(`[data-bench-out="${control.key}"]`).textContent = text;
    }
    host.querySelectorAll('[data-bench-preset]').forEach((button, i) => {
      const set = tool.presets[i].set;
      button.setAttribute('aria-pressed', String(Object.keys(set).every(key => state[key] === set[key])));
    });
    find('[data-bench-read]').innerHTML = view.read;
    find('[data-bench-extra]').innerHTML = view.extra;
    find('[data-bench-table]').innerHTML = view.table;
    const task = find('[data-bench-task]');
    if (view.done && !task.classList.contains('is-done')) news = ` Task done. ${spec.done}`;
    task.innerHTML = view.task;
    task.classList.toggle('is-done', view.done);
    const won = find('[data-bench-won]');
    won.hidden = !view.won;
    won.innerHTML = view.won;
    reset.disabled = view.atStart;
    hand?.sync();
    if (!announce) return view;
    clearTimeout(timer);
    // One sentence for screen readers once the reader pauses, with the task result when it is new.
    timer = setTimeout(() => {
      const { say } = moving ? paint(false) : view;
      find('[data-bench-say]').textContent = say + news;
      news = '';
    }, 600);
    return view;
  };
  const set = (key, value) => {
    const control = controls.find(item => item.key === key);
    const next = control.toggle ? (value ? 1 : 0) : neuroBenchSnap(Number(value), control);
    if (!Number.isFinite(next) || next === state[key]) return;
    state[key] = next;
    paint(true, !control.toggle);
  };
  for (const control of controls)
    find(`[data-bench-control="${control.key}"]`).addEventListener('input', event =>
      set(control.key, control.toggle ? event.target.checked : event.target.value)
    );
  host.querySelectorAll('[data-bench-preset]').forEach((button, i) =>
    button.addEventListener('click', () => {
      Object.assign(state, tool.presets[i].set);
      paint(true);
    })
  );
  reset.addEventListener('click', () => {
    for (const control of controls) state[control.key] = control.value;
    paint(true);
    find('[data-bench-control]').focus({ preventScroll: true });
  });
  if (gripEl) {
    // The grip is a shortcut for pointers. The slider under the plot is the control with a name,
    // a keyboard and a value for screen readers.
    let offset = null;
    const drag = event => {
      if (offset == null || !grip) return;
      const box = plot.getBoundingClientRect();
      if (!box.height) return;
      set(grip.key, grip.fromY(((event.clientY - offset - box.top) / box.height) * geom.H));
    };
    const release = () => {
      offset = null;
      gripEl.classList.remove('is-held');
    };
    gripEl.addEventListener('pointerdown', event => {
      if (!grip) return;
      const box = plot.getBoundingClientRect();
      offset = event.clientY - (box.top + (grip.y / geom.H) * box.height);
      gripEl.classList.add('is-held');
      gripEl.setPointerCapture?.(event.pointerId);
      event.preventDefault();
    });
    gripEl.addEventListener('pointermove', drag);
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) gripEl.addEventListener(type, release);
  }
  // Redraw at the plot's real width so labels and strokes keep their size on every screen.
  if (typeof ResizeObserver === 'function') {
    let shown = false;
    const watch = new ResizeObserver(() => {
      // Mounting happens before the lab is on the page, so only a plot that was shown and then
      // removed is finished with.
      if (!plot.isConnected) return shown ? watch.disconnect() : undefined;
      shown = true;
      const width = Math.round(plot.clientWidth);
      if (!width || neuroBenchGeom(width, tool).W === geom.W) return;
      geom = neuroBenchGeom(width, tool);
      paint(false);
    });
    watch.observe(plot);
  }
  paint(false);
}

/* ---------- Clean signals: converter, sampling, filter, threshold, sorting ---------- */

// 18000 becomes 18,000.
function neuroBenchCleanCount(value) {
  return String(Math.round(value)).replace(/\B(?=(\d{3})+$)/g, ',');
}
// Three figures are enough for a readout: 0.153, 2.44, 28.7, but 9,175.
function neuroBenchCleanShort(value) {
  return Math.abs(value) >= 1000 ? neuroBenchCleanCount(value) : neuroBenchNum(Number(value.toPrecision(3)));
}
// The number the task asks for, so that the colors of the readouts always agree with the goal.
function neuroBenchCleanWant(spec, fact, otherwise) {
  const rule = (spec.goal || []).find(([name]) => name === fact);
  return rule ? rule[2] : otherwise;
}
// A slider over a list of values that need not be evenly spaced. Its setting is the position in the
// list, starting at 0.
function neuroBenchCleanPick(key, label, pick, text) {
  const control = { min: 0, max: pick.values.length - 1, step: 1, value: pick.values.indexOf(pick.value) };
  return neuroBenchRange(key, label, control, at => text(pick.values[at]));
}
function neuroBenchCleanPickValid(pick, { finite }, low, high) {
  const list = pick?.values;
  return (
    Array.isArray(list) &&
    list.length > 1 &&
    list.length <= 24 &&
    list.every((value, i) => finite(value) && value >= low && value <= high && (!i || value > list[i - 1])) &&
    list.includes(pick.value)
  );
}
// A spike as an electrode outside the cell records it: a trough of depth 1, then a small and wider
// bump. `width` is the width of the trough at half its depth. Same shape as in the electrode lab.
function neuroBenchCleanPulse(ms, width = 0.245) {
  const at = (ms / width) * 0.245;
  if (Math.abs(at) > 2.5) return 0;
  return 1.0055 * (0.3 * Math.exp(-(((at - 0.5) / 0.25) ** 2)) - Math.exp(-((at / 0.15) ** 2)));
}
// Bell-shaped noise. neuroBenchNoise alone never goes beyond 2.45 times its own size, which would hide
// every rare large excursion, so each value here is the sum of 12 of its numbers. `seed` picks another
// stretch of the same endless list.
function neuroBenchCleanNoise(count, rms, seed) {
  const pushes = neuroBenchNoise((seed + 1) * count * 12, rms / Math.sqrt(12));
  return Array.from({ length: count }, (_, n) => {
    const from = (seed * count + n) * 12;
    return pushes.slice(from, from + 12).reduce((sum, push) => sum + push, 0);
  });
}
// Which 128 samples to draw of a long trace. First, in each of 40 equal parts, the two samples farthest
// above and below the straight line through that part, so that noise looks the same everywhere, also on a
// slope. Then, again and again, the sample that lies farthest from the line drawn so far, so that spikes
// and jumps keep their shape.
function neuroBenchCleanThin(values) {
  const end = values.length - 1,
    kept = new Set([0, end]);
  for (let part = 0; part < 40; part++) {
    const from = Math.floor((part * end) / 40),
      to = Math.floor(((part + 1) * end) / 40),
      slope = (values[to] - values[from]) / (to - from || 1);
    let low = from,
      high = from,
      least = 0,
      most = 0;
    for (let n = from; n <= to; n++) {
      const off = values[n] - values[from] - slope * (n - from);
      if (off < least) [low, least] = [n, off];
      if (off > most) [high, most] = [n, off];
    }
    kept.add(low).add(high);
  }
  const gap = (from, to) => {
    const slope = (values[to] - values[from]) / (to - from);
    let at = from,
      miss = 0;
    for (let n = from + 1; n < to; n++) {
      const off = Math.abs(values[n] - values[from] - slope * (n - from));
      if (off > miss) [at, miss] = [n, off];
    }
    return { from, to, at, miss };
  };
  const order = () => [...kept].sort((a, b) => a - b),
    gaps = order().flatMap((to, i, list) => (i ? [gap(list[i - 1], to)] : []));
  while (kept.size < 128) {
    const worst = gaps.reduce((most, item, i) => (item.miss > gaps[most].miss ? i : most), 0),
      { from, to, at, miss } = gaps[worst];
    if (!miss) break;
    gaps.splice(worst, 1, gap(from, at), gap(at, to));
    kept.add(at);
  }
  return order();
}

// An amplifier and a converter. The input range is cut into 2 ** bits equal steps, every sample is
// rounded to the nearest step, and a voltage beyond half the range on either side cannot be stored.
function neuroBenchAdc(spec) {
  const num = neuroBenchNum,
    px = neuroBenchPx,
    short = neuroBenchCleanShort,
    count = neuroBenchCleanCount,
    rate = spec.rateHz,
    shown = spec.spikes[spec.look];
  // The true voltage in µV: a slow wave, a jump that fades away, and the spikes.
  const slow = time =>
    1000 *
    (spec.wave.size * Math.sin(2 * Math.PI * (spec.wave.hz * time + spec.wave.turn)) +
      (spec.jump && time >= spec.jump.at ? spec.jump.size * Math.exp((spec.jump.at - time) / spec.jump.fade) : 0));
  const truth = time =>
    spec.spikes.reduce((sum, spike) => sum + spike.size * neuroBenchCleanPulse((time - spike.at) * 1000), slow(time));
  const trace = Array.from({ length: Math.round(spec.seconds * rate) }, (_, n) => truth(n / rate)),
    kept = neuroBenchCleanThin(trace),
    first = Math.round((shown.at - 0.0007) * rate),
    near = trace.slice(first, first + Math.floor(rate * 0.002) + 1),
    level = slow(shown.at);
  const lowest = Math.min(...kept.map(n => trace[n])),
    highest = Math.max(...kept.map(n => trace[n]));
  // What each input range cuts off: every run of samples beyond its limits.
  const ranges = spec.range.values.map(range => {
    const limit = range * 500,
      cuts = [];
    trace.forEach((value, n) => {
      if (Math.abs(value) <= limit) return;
      const last = cuts[cuts.length - 1],
        up = value > 0;
      if (last && last.to === n - 1 && last.up === up) last.to = n;
      else cuts.push({ from: n, to: n, up });
    });
    return {
      range,
      limit,
      cuts,
      clipped: cuts.reduce((sum, cut) => sum + cut.to - cut.from + 1, 0),
      lost: spec.spikes.filter(spike => Math.abs(truth(spike.at)) > limit).length,
    };
  });
  const enough = neuroBenchCleanWant(spec, 'stepsPerSpike', 20),
    most = neuroBenchCleanWant(spec, 'rate', Infinity),
    data = bits => (spec.channels * rate * bits) / 8e6,
    step = (range, bits) => (range * 1000) / 2 ** bits,
    steps = (range, bits) => Math.round((10 * shown.size) / step(range, bits)) / 10;
  return {
    title: spec.title,
    height: width => (width < 440 ? 364 : 412),
    controls: () => [
      neuroBenchRange('bits', 'Bits', spec.bits, value => `${value} (${count(2 ** value)} steps)`),
      neuroBenchCleanPick(
        'range',
        'Input range',
        spec.range,
        value => `${num(value)} mV: ${num(-value / 2)} to ${num(value / 2)}`
      ),
    ],
    presets: [],
    compute({ bits, range }) {
      const result = ranges[range];
      return { ...result, step: step(result.range, bits), steps: steps(result.range, bits), data: data(bits) };
    },
    facts: (state, result) => ({
      bits: state.bits,
      range: result.range,
      step: result.step,
      stepsPerSpike: result.steps,
      clipped: result.clipped,
      rate: result.data,
    }),
    draw(state, result, geom) {
      const { limit } = result,
        split = Math.round(geom.H * 0.52),
        inside = (value, low, high) => Math.min(high, Math.max(low, value));
      const top = neuroBenchFrame(
        { W: geom.W, H: split },
        {
          x: [0, spec.seconds],
          y: [(Math.min(-limit, lowest) * 1.06) / 1000, (Math.max(limit, highest) * 1.06) / 1000],
          xLabel: 'Time (s)',
          yLabel: 'Whole stretch (mV)',
          xTicks: [0, spec.seconds / 2, spec.seconds].map(time => [time, num(time)]),
          below: 14,
        }
      );
      const floor = level - 1.7 * shown.size,
        ceiling = level + 0.9 * shown.size;
      const close = neuroBenchFrame(
        { W: geom.W, H: geom.H - split },
        {
          x: [0, 2],
          y: [floor, ceiling],
          xLabel: 'Time (ms)',
          yLabel: 'One spike, close up (µV)',
          xTicks: [0, 1, 2].map(time => [time, num(time)]),
        }
      );
      const codes = 2 ** (state.bits - 1),
        stored = value => result.step * inside(Math.round(value / result.step), -codes, codes - 1),
        kinds = near.map(value => (stored(value) > ceiling ? 1 : stored(value) < floor ? -1 : 0)),
        ms = n => inside((n / rate) * 1000, 0, 2),
        edge = up => px(top.y((up ? limit : -limit) / 1000));
      return {
        svg: `${top.svg}
        ${result.cuts
          .map(cut =>
            neuroBenchLine(
              top,
              [cut.from, ...kept.filter(n => n > cut.from && n < cut.to), cut.to].map(n => [n / rate, trace[n] / 1000]),
              'neuro-fig-compare nx-live-other'
            )
          )
          .join('')}
        ${neuroBenchLine(
          top,
          kept.map(n => [n / rate, inside(trace[n], -limit, limit) / 1000]),
          'neuro-fig-line is-thin'
        )}
        <path class="neuro-series-threshold" d="M${top.L} ${edge(true)}H${top.R}M${top.L} ${edge(false)}H${top.R}" fill="none" stroke-width="2" stroke-dasharray="6 4"/>
        ${result.cuts.map(cut => `<path class="nx-live-clip" d="M${px(top.x(cut.from / rate))} ${edge(cut.up)}H${px(top.x(cut.to / rate))}" fill="none"/>`).join('')}
        <path class="nx-live-in" d="${spec.spikes.map(spike => `M${px(top.x(spike.at))} ${top.B + (spike === shown ? 15 : 9)}V${top.B + 4}`).join('')}" fill="none"/>
        <g transform="translate(0 ${split})">${close.svg}
        ${neuroBenchLine(
          close,
          near.map((value, n) => [ms(n), inside(value, floor, ceiling)]),
          'neuro-fig-compare nx-live-other'
        )}
        ${neuroBenchLine(
          close,
          near.flatMap((value, n) => [ms(n - 0.5), ms(n + 0.5)].map(x => [x, inside(stored(value), floor, ceiling)])),
          'neuro-fig-line'
        )}
        ${kinds.every(kind => kind && kind === kinds[0]) ? `<g class="neuro-fig-text"><text class="nx-live-tag" x="${close.L + 8}" y="${kinds[0] > 0 ? close.T + 17 : close.B - 8}">stored: flat at ${num(Math.round(stored(level)))} µV</text></g>` : ''}</g>`,
        grip: null,
      };
    },
    key: () =>
      'Top: the whole stretch as it is stored, with the limits of the input range (dashed amber), what they cut off (dotted) and the spikes (white marks). Bottom: the spike at the long mark, its true shape dotted and the stored steps in mint.',
    read: (state, result) => [
      ['One step', `${short(result.step)} µV`],
      [
        'Steps per spike',
        `${short(result.steps)} (spike of ${num(shown.size)} µV)`,
        result.steps >= enough ? 'good' : 'warn',
      ],
      [
        'Clipped samples',
        result.clipped
          ? `${count(result.clipped)} of ${count(trace.length)}${result.lost ? `, ${result.lost} ${result.lost === 1 ? 'spike' : 'spikes'} lost` : ''}`
          : 'none',
        result.clipped ? 'bad' : 'good',
      ],
      [
        'Data per second',
        `${short(result.data)} MB from ${count(spec.channels)} channels`,
        most === Infinity ? '' : result.data <= most ? 'good' : 'warn',
      ],
    ],
    table: state => ({
      head: ['Input range (mV)', 'Highest value (mV)', 'One step (µV)', 'Steps per spike', 'Clipped samples'],
      rows: ranges.map(({ range, clipped }) => [
        num(range),
        num(range / 2),
        num(step(range, state.bits)),
        short(steps(range, state.bits)),
        count(clipped),
      ]),
    }),
  };
}
NEURO_BENCH_KINDS.adc = neuroBenchAdc;
NEURO_BENCH_CHECKS.adc = (spec, is) => {
  const { finite, whole, control } = is,
    within = (value, low, high) => finite(value) && value >= low && value <= high;
  return (
    control(spec.bits) &&
    [spec.bits.min, spec.bits.max, spec.bits.step, spec.bits.value].every(whole) &&
    spec.bits.min >= 4 &&
    spec.bits.max <= 18 &&
    neuroBenchCleanPickValid(spec.range, is, 0.1, 100) &&
    within(spec.seconds, 0.05, 2) &&
    within(spec.rateHz, 5000, 32000) &&
    spec.seconds * spec.rateHz <= 30000 &&
    within(spec.wave?.size, 0, 10) &&
    within(spec.wave.hz, 0.1, 100) &&
    finite(spec.wave.turn) &&
    (spec.jump == null ||
      (within(spec.jump.at, 0, spec.seconds) &&
        within(spec.jump.size, -50, 50) &&
        within(spec.jump.fade, 0.001, 10))) &&
    Array.isArray(spec.spikes) &&
    spec.spikes.length > 0 &&
    spec.spikes.length <= 4 &&
    spec.spikes.every(spike => within(spike?.at, 0.001, spec.seconds - 0.002) && within(spike.size, 5, 1000)) &&
    whole(spec.look) &&
    !!spec.spikes[spec.look] &&
    whole(spec.channels) &&
    within(spec.channels, 1, 100000)
  );
};

// A wave of `hz` cycles per second, looked at `rate` times per second. Every wave whose frequency differs
// by a multiple of the rate gives the same samples, and the computer names the slowest of them:
// min(hz % rate, rate - hz % rate). With exactly two samples per cycle the speed is right, but the size
// depends on where in the cycle the samples happen to fall.
function neuroBenchAlias(spec) {
  const num = neuroBenchNum,
    px = neuroBenchPx,
    end = spec.seconds,
    at = (wave, time) => wave.size * Math.sin(2 * Math.PI * (wave.hz * time + wave.turn));
  // A wave as one smooth path: six pieces per cycle, each with the right height and slope at both ends.
  const curve = (frame, wave, cls) => {
    const count = Math.ceil(6 * wave.hz * end) || 1,
      part = end / count,
      point = (time, value) => `${px(frame.x(time * 1000))} ${px(frame.y(value))}`,
      rise = time => ((2 * Math.PI * wave.hz * part) / 3) * at({ ...wave, turn: wave.turn + 0.25 }, time);
    const pieces = Array.from({ length: count }, (_, i) => {
      const to = (i + 1) * part;
      return `${point(to - part / 3, at(wave, to) - rise(to))} ${point(to, at(wave, to))}`;
    });
    return `<path class="${cls}" d="M${point(0, at(wave, 0))}C${point(part / 3, at(wave, 0) + rise(0))} ${pieces.join('S')}" fill="none"/>`;
  };
  return {
    title: spec.title,
    height: width => (width < 440 ? 330 : 372),
    controls: () => [
      neuroBenchRange('hz', 'The real wave', spec.hz, value => `${num(value)} Hz`),
      neuroBenchRange('rate', 'Samples per second', spec.rate, neuroBenchCleanCount),
    ],
    presets: [],
    compute({ hz, rate }) {
      const rest = hz % rate,
        { size, turn } = spec;
      return {
        real: { hz, size, turn },
        seen:
          rest === rate - rest
            ? { hz: rest, size: size * Math.sin(2 * Math.PI * turn), turn: 0.25 }
            : rest > rate - rest
              ? { hz: rate - rest, size, turn: 0.5 - turn }
              : { hz: rest, size, turn },
        fooled: rate <= 2 * hz,
        times: Array.from({ length: Math.floor(end * rate + 1e-9) + 1 }, (_, n) => n / rate),
      };
    },
    facts: (state, result) => ({
      hz: state.hz,
      rate: state.rate,
      apparent: result.seen.hz,
      fooled: result.fooled ? 1 : 0,
    }),
    draw(state, result, geom) {
      const frame = neuroBenchFrame(
        { W: geom.W, H: geom.H - 98 },
        {
          x: [0, end * 1000],
          y: [-1.2 * spec.size, 1.2 * spec.size],
          xLabel: 'Time (ms)',
          yLabel: `Voltage (${spec.unit})`,
          xTicks: [0, end * 500, end * 1000].map(time => [time, num(time)]),
        }
      );
      // A line of frequencies: what this recording speed can show, the real wave and the one that is seen.
      const { L, R, narrow } = frame,
        most = spec.hz.max,
        base = geom.H - 34,
        x = hz => px(L + (hz / most) * (R - L)),
        mark = (hz, cls) => `<rect class="${cls}" x="${px(x(hz) - 3)}" y="${base - 22}" width="6" height="22"/>`;
      const tag = (text, hz, y, cls) => {
        const half = text.length * 3.5 + 2;
        return `<text class="nx-live-tag${cls}" x="${px(Math.min(R - half, Math.max(L + half, x(hz))))}" y="${y}" text-anchor="middle">${text}</text>`;
      };
      return {
        svg: `${frame.svg}
        ${curve(frame, result.real, 'nx-live-probe')}
        ${curve(frame, result.seen, 'neuro-fig-line')}
        ${result.times.map(time => `<circle class="neuro-fig-dot is-on" cx="${px(frame.x(time * 1000))}" cy="${px(frame.y(at(result.real, time)))}" r="${narrow ? 3 : 3.5}"/>`).join('')}
        <rect class="nx-live-event" x="${L}" y="${base - 22}" width="${px(x(Math.min(most, state.rate / 2)) - L)}" height="22"/>
        <path class="neuro-fig-axis" d="M${L} ${base}H${R}" fill="none"/>
        ${mark(result.seen.hz, 'neuro-fig-bar')}${mark(state.hz, 'nx-live-run is-short')}
        ${tag(`real ${num(state.hz)}`, state.hz, base - 42, ' is-quiet')}${tag(`seen ${num(result.seen.hz)}`, result.seen.hz, base - 28, '')}
        <g class="neuro-fig-text nx-live-ticks">${neuroBenchTicks(0, most, narrow ? 3 : 6)
          .map(hz => `<text x="${x(hz)}" y="${base + 14}" text-anchor="middle">${num(hz)}</text>`)
          .join('')}<text class="nx-live-axis" x="${R}" y="${geom.H - 4}" text-anchor="end">Frequency (Hz)</text></g>`,
        grip: null,
      };
    },
    key: () =>
      'Thin amber line: the real wave, with a white dot at every moment the recorder looks. Mint line: the slowest wave through all the dots, the one the computer believes in; shaded below is what this recording speed can show.',
    read(state, { seen, fooled }) {
      const { hz, rate } = state,
        size = `${neuroBenchCleanShort(Math.abs(seen.size))} ${spec.unit}`;
      return [
        ['Samples per cycle', neuroBenchCleanShort(rate / hz), fooled ? 'warn' : 'good'],
        ['It can show waves', `below ${num(rate / 2)} Hz`],
        ['The computer believes', seen.hz ? `${num(seen.hz)} Hz` : 'no wave at all', fooled ? 'bad' : 'good'],
        [
          'Verdict',
          !fooled
            ? 'what you see is real'
            : !seen.hz
              ? `${num(hz)} Hz, always caught at the same point`
              : rate === 2 * hz
                ? `right speed, but ${size} instead of ${num(spec.size)} ${spec.unit}`
                : `${num(hz)} Hz in disguise`,
        ],
      ];
    },
    table: (state, result) => ({
      head: ['Sample', 'Time (ms)', `Real wave (${spec.unit})`, `Slowest wave (${spec.unit})`],
      rows: result.times.map((time, n) => [
        n,
        ...[time * 1000, at(result.real, time), at(result.seen, time)].map(value => num(Math.round(value * 100) / 100)),
      ]),
    }),
  };
}
NEURO_BENCH_KINDS.alias = neuroBenchAlias;
NEURO_BENCH_CHECKS.alias = (spec, { text, finite, whole, control }) =>
  [spec.hz, spec.rate].every(c => control(c) && [c.min, c.max, c.step, c.value].every(whole) && c.min >= 1) &&
  finite(spec.seconds) &&
  spec.seconds > 0 &&
  spec.hz.max * spec.seconds <= 10 &&
  spec.rate.max * spec.seconds <= 59 &&
  finite(spec.size) &&
  spec.size > 0 &&
  finite(spec.turn) &&
  text(spec.unit);

// The leaky filter from the unit on filters: at every sample y += a * (x - y) with
// a = 1 - exp(-2 * pi * edge / rate), starting at the first sample. The low edge subtracts that slow
// average, the high edge keeps it, and each of them works twice. An edge at 0 or at half the sampling
// rate is switched off.
function neuroBenchCleanBand(values, low, high, rateHz) {
  const share = edge => 1 - Math.exp((-2 * Math.PI * edge) / rateHz),
    a = low > 0 ? share(low) : 0,
    b = high < rateHz / 2 ? share(high) : 1;
  let slow1 = low > 0 ? values[0] : 0,
    slow2 = 0,
    keep1 = low > 0 ? 0 : values[0],
    keep2 = keep1;
  return values.map(value => {
    slow1 += a * (value - slow1);
    const once = value - slow1;
    slow2 += a * (once - slow2);
    keep1 += b * (once - slow2 - keep1);
    return (keep2 += b * (keep1 - keep2));
  });
}
// The shape of one event: its deepest point, read between the samples with a parabola through three of
// them, and the highest points before and after it.
function neuroBenchCleanShape(values) {
  let n = 1,
    before = 0,
    after = 0;
  for (let i = 1; i < values.length - 1; i++) if (values[i] < values[n]) n = i;
  for (let i = 0; i < n; i++) if (values[i] > before) before = values[i];
  for (let i = n; i < values.length; i++) if (values[i] > after) after = values[i];
  const bend = values[n - 1] - 2 * values[n] + values[n + 1];
  return { depth: -values[n], at: n + (bend > 0 ? (values[n - 1] - values[n + 1]) / (2 * bend) : 0), before, after };
}

// A band-pass filter on a trace with four known parts: the event to keep, mains hum, slow drift and fast
// noise. The filter treats every part by itself, so what is left of each one is measured on that part.
// `future` runs the filter forward and then backward, which cancels the delay and needs later samples.
function neuroBenchFilter(spec) {
  const num = neuroBenchNum,
    px = neuroBenchPx,
    rate = spec.rateHz,
    { event, hum, drift } = spec,
    count = Math.round((spec.ms * rate) / 1000);
  // Room before and after the plot: 12 time constants of the slowest edge. What the start of the filter
  // left behind is then far below the last digit of the readouts.
  const slowest = Math.min(spec.high.values[0], ...spec.low.values.filter(edge => edge > 0)),
    lead = Math.ceil((12 * rate) / (2 * Math.PI * slowest)),
    make = part => Float64Array.from({ length: count + 2 * lead }, (_, n) => part(((n - lead) * 1000) / rate));
  const parts = {
    one: make(ms => event.size * neuroBenchCleanPulse(ms - event.at[0], event.width)),
    event: make(ms => event.at.reduce((sum, at) => sum + event.size * neuroBenchCleanPulse(ms - at, event.width), 0)),
    hum: make(ms => hum.size * Math.sin((2 * Math.PI * hum.hz * ms) / 1000)),
    drift: make(ms => drift.size * Math.sin(2 * Math.PI * ((drift.hz * ms) / 1000 + 0.1))),
    noise: Float64Array.from(neuroBenchNoise(count + 2 * lead, spec.noise)),
  };
  const mix = ({ event, hum, drift, noise }) =>
    Array.from({ length: count }, (_, i) => event[i + lead] + hum[i + lead] + drift[i + lead] + noise[i + lead]);
  const size = values => {
    let sum = 0;
    for (let n = lead; n < lead + count; n++) sum += values[n] * values[n];
    return Math.sqrt(sum / count);
  };
  const rest = ['hum', 'drift', 'noise'],
    sizes = list => Object.fromEntries(rest.map(name => [name, size(list[name])])),
    clear = (depth, left) => depth / Math.hypot(...rest.map(name => left[name]));
  const before = sizes(parts),
    whole = neuroBenchCleanShape(parts.one),
    raw = mix(parts),
    rawKept = neuroBenchCleanThin(raw),
    low = Math.min(...raw),
    high = Math.max(...raw),
    pad = (high - low) * 0.06;
  const digits = event.width < 5 ? 10 : 1,
    percent = share => (share < 0.0995 ? Math.round(share * 1000) / 10 : Math.round(share * 100)),
    clock = ms => (ms >= 1000 ? neuroBenchCleanCount(ms) : num(ms)),
    edge = off => value => (value === off ? 'off' : `${neuroBenchCleanCount(value)} Hz`);
  const plan = W => {
    const wide = W >= 520,
      plot = wide ? 96 : 66,
      second = plot + 40;
    return { wide, plot, second, left: wide ? Math.round(W * 0.65) : W, H: second + plot + (wide ? 72 : 232) };
  };
  return {
    title: spec.title,
    height: width => plan(width).H,
    controls: () => [
      neuroBenchCleanPick('low', 'Low edge', spec.low, edge(0)),
      neuroBenchCleanPick('high', 'High edge', spec.high, edge(rate / 2)),
      { key: 'future', label: 'May look at later samples', toggle: true, value: spec.future.value ? 1 : 0 },
    ],
    presets: [],
    compute(state) {
      const band = values =>
          neuroBenchCleanBand(values, spec.low.values[state.low], spec.high.values[state.high], rate),
        run = values => (state.future ? band(band(values).reverse()).reverse() : band(values));
      const after = Object.fromEntries(Object.entries(parts).map(([name, values]) => [name, run(values)])),
        left = sizes(after),
        shape = neuroBenchCleanShape(after.one);
      return { after, left, shape, delay: Math.round((((shape.at - whole.at) * 1000) / rate) * digits) / digits + 0 };
    },
    facts: (state, { left, shape, delay }) => ({
      low: spec.low.values[state.low],
      high: spec.high.values[state.high],
      future: state.future ? 1 : 0,
      spike: percent(shape.depth / whole.depth),
      ...Object.fromEntries(rest.map(name => [name, percent(left[name] / before[name])])),
      delay,
      clear: clear(shape.depth, left),
    }),
    draw(state, result, geom) {
      const { wide, plot, second, left, H } = plan(geom.W),
        done = mix(result.after),
        half = event.width / 2;
      const panel = (label, last) =>
        neuroBenchFrame(
          { W: left, H: plot + 72 },
          {
            x: [0, spec.ms],
            y: [low - pad, high + pad],
            xLabel: last ? 'Time (ms)' : '',
            yLabel: label,
            xTicks: last ? [0, spec.ms / 2, spec.ms].map(time => [time, clock(time)]) : [],
          }
        );
      const line = (frame, values, kept) =>
        neuroBenchLine(
          frame,
          kept.map(n => [(n * 1000) / rate, values[n]]),
          'neuro-fig-line is-thin'
        );
      const top = panel('Raw (µV)', false),
        bottom = panel('Filtered (µV)', true);
      // The first event alone, before and after the filter.
      const deep = -1.12 * event.size,
        tall = 0.5 * event.size;
      const zoom = neuroBenchFrame(wide ? { W: geom.W - left, H } : { W: geom.W, H: 160 }, {
        x: [-6 * half, 10 * half],
        y: [deep, tall],
        xLabel: 'Time (ms)',
        yLabel: 'Close up (µV)',
        xTicks: [-4, 0, 4, 8].map(at => [at * half, clock(at * half)]),
      });
      const from = lead + Math.ceil(((event.at[0] - 6 * half) * rate) / 1000 - 1e-6),
        to = lead + Math.floor(((event.at[0] + 10 * half) * rate) / 1000 + 1e-6),
        stride = Math.ceil((to - from + 1) / 128);
      const alone = (values, cls) =>
        neuroBenchLine(
          zoom,
          Array.from({ length: Math.floor((to - from) / stride) + 1 }, (_, i) => {
            const n = from + i * stride;
            return [((n - lead) * 1000) / rate - event.at[0], Math.max(deep, Math.min(tall, values[n]))];
          }),
          cls
        );
      return {
        svg: `${top.svg}${line(top, raw, rawKept)}
        <path class="nx-live-in" d="${event.at.map(at => `M${px(top.x(at))} ${top.B + 4}v5`).join('')}" fill="none"/>
        <g transform="translate(0 ${second})">${bottom.svg}${line(bottom, done, neuroBenchCleanThin(done))}</g>
        <g transform="translate(${wide ? left : 0} ${wide ? 0 : H - 160})">${zoom.svg}
        ${alone(parts.one, 'neuro-fig-compare nx-live-other')}${alone(result.after.one, 'neuro-fig-line')}</g>`,
        grip: null,
      };
    },
    key: () =>
      `The same ${clock(spec.ms)} ms before and after the filter, on one scale, with white marks where the ${event.name.toLowerCase()} really is. Close up: the first one alone, before (dotted) and after (mint).`,
    read(state, { left, shape, delay }) {
      const kept = percent(shape.depth / whole.depth),
        hummed = percent(left.hum / before.hum),
        late = delay ? `${num(Math.abs(delay))} ms ${delay > 0 ? 'late' : 'early'}` : '';
      return [
        [
          `${event.name} left`,
          `${num(kept)}% of its height`,
          kept >= neuroBenchCleanWant(spec, 'spike', 70) ? 'good' : 'warn',
        ],
        ['Hum left', `${num(hummed)}%`, hummed <= neuroBenchCleanWant(spec, 'hum', 10) ? 'good' : 'warn'],
        [
          'Delay of the peak',
          state.future ? `${late || 'none'}, but it cannot run live` : late || `less than ${num(1 / digits)} ms`,
          state.future ? 'warn' : '',
        ],
        [
          `${event.name} against the rest`,
          `${neuroBenchCleanShort(clear(shape.depth, left))} to 1 (raw ${neuroBenchCleanShort(clear(whole.depth, before))} to 1)`,
        ],
      ];
    },
    table(state, { left, shape }) {
      const one = value => num(Math.round(value * 10) / 10),
        row = (name, was, is) => [
          name,
          one(was),
          one(is),
          was ? `${num(percent(is / was))}%` : is >= 0.05 ? 'made by the filter' : '',
        ];
      return {
        head: ['Part of the trace', 'Before (µV)', 'After (µV)', 'Left'],
        rows: [
          row(`${event.name}, depth`, whole.depth, shape.depth),
          row('Bump after it', whole.after, shape.after),
          row('Bump before it', whole.before, shape.before),
          row(`Hum at ${num(hum.hz)} Hz, RMS`, before.hum, left.hum),
          row('Slow drift, RMS', before.drift, left.drift),
          row('Fast noise, RMS', before.noise, left.noise),
        ],
      };
    },
  };
}
NEURO_BENCH_KINDS.filter = neuroBenchFilter;
NEURO_BENCH_CHECKS.filter = (spec, is) => {
  const { text, finite } = is,
    within = (value, low, high) => finite(value) && value >= low && value <= high;
  return (
    within(spec.rateHz, 200, 30000) &&
    within(spec.ms, 10, 5000) &&
    (spec.ms * spec.rateHz) / 1000 >= 200 &&
    (spec.ms * spec.rateHz) / 1000 <= 3000 &&
    neuroBenchCleanPickValid(spec.low, is, 0, spec.rateHz / 2) &&
    neuroBenchCleanPickValid(spec.high, is, 0, spec.rateHz / 2) &&
    spec.high.values[0] > 0 &&
    // The slowest edge decides how long the filter needs to settle.
    Math.min(spec.high.values[0], ...spec.low.values.filter(edge => edge > 0)) >= spec.rateHz / 2500 &&
    text(spec.event?.name) &&
    within(spec.event.size, 1, 1000) &&
    within(spec.event.width, 2000 / spec.rateHz, spec.ms / 5) &&
    Array.isArray(spec.event.at) &&
    spec.event.at.length > 0 &&
    spec.event.at.length <= 8 &&
    spec.event.at.every(at => within(at, 0, spec.ms)) &&
    within(spec.hum?.hz, 1, spec.rateHz / 4) &&
    within(spec.hum.size, 1, 5000) &&
    within(spec.drift?.hz, 0.01, 50) &&
    within(spec.drift.size, 1, 5000) &&
    within(spec.noise, 0.1, 500) &&
    typeof spec.future?.value === 'boolean'
  );
};

// Downward crossings of a threshold. After each one the detector is blind for 1 ms. A crossing whose
// lowest point lies within half a millisecond of a true spike finds it. Any other one is a false alarm.
function neuroBenchCleanDetect(values, threshold, rateHz, truth) {
  const dead = Math.round(rateHz / 1000),
    found = new Set(),
    wrong = [];
  let free = 0;
  for (let n = 0; n < values.length; n++) {
    if (n < free || values[n] > threshold || (n && values[n - 1] <= threshold)) continue;
    free = n + dead;
    let low = n;
    for (let i = n; i < free && i < values.length; i++) if (values[i] < values[low]) low = i;
    const hit = truth.findIndex(time => Math.abs((low * 1000) / rateHz - time) <= 0.5 + 1e-9);
    if (hit < 0) wrong.push(low);
    else found.add(hit);
  }
  return { found, wrong };
}

// A threshold set as a multiple of the noise, with two ways to measure the noise: the standard
// deviation of all samples, or the median of their absolute values divided by 0.6745. The second one
// hardly notices spikes, because they fill only a small share of the samples.
function neuroBenchRobust(spec) {
  const num = neuroBenchNum,
    px = neuroBenchPx,
    rate = spec.rateHz,
    count = Math.round((spec.ms * rate) / 1000),
    noise = neuroBenchCleanNoise(count, spec.noise, spec.seed);
  const recording = cells => {
    const values = noise.map((value, n) =>
        cells.reduce(
          (sum, cell) =>
            sum + cell.size * cell.at.reduce((all, at) => all + neuroBenchCleanPulse((n * 1000) / rate - at), 0),
          value
        )
      ),
      mean = values.reduce((sum, value) => sum + value, 0) / count,
      sorted = values.map(Math.abs).sort((a, b) => a - b);
    return {
      values,
      kept: neuroBenchCleanThin(values),
      truth: cells.flatMap(cell => cell.at).sort((a, b) => a - b),
      spread: Math.sqrt(values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / count),
      median: (sorted[Math.floor((count - 1) / 2)] + sorted[Math.floor(count / 2)]) / 2 / 0.6745,
    };
  };
  const calm = recording([spec.spikes]),
    busy = spec.loud ? recording([spec.spikes, spec.loud]) : calm,
    all = [calm, busy];
  const deepest = Math.max(
      ...all.map(item => Math.max(item.spread, item.median)).map(sigma => sigma * spec.k.max),
      ...all.map(item => -Math.min(...item.values))
    ),
    highest = Math.max(...all.map(item => Math.max(...item.values)));
  const run = (state, k = state.k) => {
    const data = state.busy ? busy : calm,
      sigma = state.median ? data.median : data.spread,
      result = neuroBenchCleanDetect(data.values, -k * sigma, rate, data.truth);
    return { data, sigma, threshold: -k * sigma, ...result };
  };
  return {
    title: spec.title,
    height: width => (width < 440 ? 276 : 316),
    controls: () => [
      neuroBenchRange('k', 'Threshold', spec.k, value => `${num(value)} × the noise`),
      ...(spec.median
        ? [
            {
              key: 'median',
              label: 'Measure the noise with the median',
              toggle: true,
              value: spec.median.value ? 1 : 0,
            },
          ]
        : []),
      ...(spec.loud ? [{ key: 'busy', label: spec.loud.label, toggle: true, value: spec.loud.value ? 1 : 0 }] : []),
    ],
    presets: [],
    compute: state => run(state),
    facts: (state, result) => ({
      k: state.k,
      median: state.median ? 1 : 0,
      busy: state.busy ? 1 : 0,
      sigma: result.sigma,
      threshold: result.threshold,
      found: result.found.size,
      missed: result.data.truth.length - result.found.size,
      falseAlarms: result.wrong.length,
    }),
    draw(state, result, geom) {
      const { data, sigma, threshold } = result;
      const frame = neuroBenchFrame(geom, {
        x: [0, spec.ms],
        y: [-deepest * 1.05, highest * 1.1],
        xLabel: 'Time (ms)',
        yLabel: 'Voltage (µV)',
        xTicks: [0, spec.ms / 2, spec.ms].map(time => [time, num(time)]),
        below: 32,
        grip: true,
      });
      const line = frame.y(threshold);
      return {
        svg: `<rect class="nx-live-margin" x="${frame.L}" y="${px(frame.y(sigma))}" width="${frame.R - frame.L}" height="${px(frame.y(-sigma) - frame.y(sigma))}"/>${frame.svg}
        ${neuroBenchLine(
          frame,
          data.kept.map(n => [(n * 1000) / rate, data.values[n]]),
          'neuro-fig-line is-thin'
        )}
        <path class="neuro-series-threshold" d="M${frame.L} ${px(line)}H${frame.R}" fill="none" stroke-width="2" stroke-dasharray="6 4"/>
        ${data.truth.map((time, i) => (result.found.has(i) ? `<circle class="neuro-fig-dot" cx="${px(frame.x(time))}" cy="${frame.B + 12}" r="4.5"/>` : `<circle class="nx-live-miss" cx="${px(frame.x(time))}" cy="${frame.B + 12}" r="5" fill="none"/>`)).join('')}
        <path class="nx-live-in" d="${result.wrong.map(n => `M${px(frame.x((n * 1000) / rate) - 3)} ${frame.B + 23}l6 6m0 -6l-6 6`).join('')}" fill="none"/>`,
        grip: {
          key: 'k',
          x: frame.R + 16,
          y: line,
          fromY: py => -frame.yInv(py) / sigma,
        },
      };
    },
    key: () =>
      'Dashed amber line: the threshold, with the estimated size of the noise shaded around zero. Under the plot a filled dot is a spike that was found, a dashed ring one that was missed and a cross a false alarm.',
    read: (state, result) => [
      [
        'Noise estimate',
        `${num(Math.round(result.sigma * 10) / 10)} µV (true: ${num(spec.noise)} µV)`,
        result.sigma > 1.5 * spec.noise ? 'bad' : 'good',
      ],
      ['Threshold', `${num(Math.round(result.threshold * 10) / 10)} µV`],
      [
        'Spikes found',
        `${result.found.size} of ${result.data.truth.length}`,
        result.found.size === result.data.truth.length ? 'good' : 'bad',
      ],
      ['False alarms', String(result.wrong.length), result.wrong.length ? 'warn' : 'good'],
    ],
    table: state => ({
      head: ['Times the noise', 'Threshold (µV)', 'Found', 'Missed', 'False alarms'],
      rows: Array.from({ length: Math.round((spec.k.max - spec.k.min) / spec.k.step) + 1 }, (_, i) => {
        const k = spec.k.min + i * spec.k.step,
          line = run(state, k);
        return [
          num(k),
          num(Math.round(line.threshold * 10) / 10),
          line.found.size,
          line.data.truth.length - line.found.size,
          line.wrong.length,
        ];
      }),
    }),
  };
}
NEURO_BENCH_KINDS.robust = neuroBenchRobust;
NEURO_BENCH_CHECKS.robust = (spec, { text, finite, whole, control }) => {
  const within = (value, low, high) => finite(value) && value >= low && value <= high,
    cell = c =>
      within(c?.size, 1, 1000) &&
      Array.isArray(c.at) &&
      c.at.length > 0 &&
      c.at.length <= 12 &&
      c.at.every(at => within(at, 0.5, spec.ms - 0.5));
  return (
    within(spec.rateHz, 2000, 30000) &&
    within(spec.ms, 20, 500) &&
    (spec.ms * spec.rateHz) / 1000 <= 2000 &&
    within(spec.noise, 0.5, 100) &&
    whole(spec.seed) &&
    within(spec.seed, 0, 20) &&
    control(spec.k) &&
    spec.k.min >= 1 &&
    spec.k.max <= 12 &&
    (spec.k.max - spec.k.min) / spec.k.step <= 60 &&
    (spec.median == null || typeof spec.median.value === 'boolean') &&
    cell(spec.spikes) &&
    (spec.loud == null || (cell(spec.loud) && text(spec.loud.label) && typeof spec.loud.value === 'boolean')) &&
    // Two true spikes closer than 2 ms could not be told apart by the detector.
    [...spec.spikes.at, ...(spec.loud?.at || [])]
      .sort((a, b) => a - b)
      .every((at, i, list) => !i || at - list[i - 1] >= 2)
  );
};

// The spikes of two neurons in one recording. A neuron's spikes grow and shrink on both electrodes
// together (`spread`), noise moves each number by itself (`jitter`), and the same neuron waits at least
// 3 ms before it fires again. Two spikes closer than 0.6 ms would melt into one, so the second neuron
// steps aside then.
function neuroBenchCleanSpikes({ cells, seconds, spread, jitter, seed }) {
  const total = cells[0].spikes + cells[1].spikes,
    bell = neuroBenchCleanNoise(3 * total, 1, seed),
    waits = neuroBenchNoise((seed + 1) * (total + 2), 1 / Math.sqrt(6))
      .slice(seed * (total + 2))
      .map(value => -Math.log(value < 0 ? (1 + value) ** 2 / 2 : 1 - (1 - value) ** 2 / 2));
  const spikes = [];
  cells.forEach((cell, who) => {
    const mine = waits.splice(0, cell.spikes + 1),
      free = (seconds * 1000 - 3 * cell.spikes) / mine.reduce((sum, wait) => sum + wait, 0),
      others = spikes.map(spike => spike.time);
    let time = 0;
    for (let i = 0; i < cell.spikes; i++) {
      time += (i ? 3 : 0) + mine[i] * free;
      for (const other of others) if (Math.abs(time - other) < 0.6) time = other + 0.6;
      const [together, x, y] = bell.splice(0, 3),
        size = 1 + spread * together;
      spikes.push({ who, time, x: size * cell.x + jitter * x, y: size * cell.y + jitter * y });
    }
  });
  return spikes.sort((a, b) => a.time - b.time);
}

// Spike sorting by hand. A straight line divides the spikes into two groups. One neuron cannot fire
// twice within 2 ms, so two neighbors in the same group that are closer than that prove a mix.
function neuroBenchClouds(spec) {
  const num = neuroBenchNum,
    px = neuroBenchPx,
    spikes = neuroBenchCleanSpikes(spec);
  const span = key => {
    const list = spikes.map(spike => spike[key]);
    return [Math.floor(Math.min(...list) / 10 - 0.6) * 10, Math.ceil(Math.max(...list) / 10 + 0.6) * 10];
  };
  const [x0, x1] = span('x'),
    [y0, y1] = span('y'),
    middle = (y0 + y1) / 2;
  // How far right of the line a point lies. A tilt of 45 degrees runs from corner to corner.
  const beyond = ({ split, tilt = 0 }, x, y) =>
    x - split - Math.tan((tilt * Math.PI) / 180) * (y - middle) * ((x1 - x0) / (y1 - y0));
  return {
    title: spec.title,
    height: width => (width < 440 ? 300 : 360),
    controls: () => [
      neuroBenchRange('split', 'Place of the line', spec.split, value => `${num(value)} µV`),
      ...(spec.tilt
        ? [
            neuroBenchRange('tilt', 'Tilt of the line', spec.tilt, value =>
              value ? `${num(Math.abs(value))}° to the ${value > 0 ? 'right' : 'left'}` : 'upright'
            ),
          ]
        : []),
    ],
    presets: [],
    compute(state) {
      const side = spikes.map(spike => (beyond(state, spike.x, spike.y) > 0 ? 1 : 0)),
        groups = [0, 1].map(group => spikes.filter((_, i) => side[i] === group)),
        short = groups.map(group =>
          group.slice(1).flatMap((spike, i) => (spike.time - group[i].time < 2 ? [[group[i], spike]] : []))
        ),
        wrong = spikes.filter((spike, i) => spike.who !== side[i]).length;
      return { side, groups, short, mixed: Math.min(wrong, spikes.length - wrong) };
    },
    facts: (state, result) => ({
      split: state.split,
      tilt: state.tilt || 0,
      countA: result.groups[0].length,
      countB: result.groups[1].length,
      shortA: result.short[0].length,
      shortB: result.short[1].length,
      mixed: result.mixed,
    }),
    draw(state, result, geom) {
      const frame = neuroBenchFrame(geom, {
        x: [x0, x1],
        y: [y0, y1],
        xLabel: spec.axes[0],
        yLabel: spec.axes[1],
        xTicks: neuroBenchTicks(x0, x1, geom.W < 440 ? 3 : 5).map(tick => [tick, num(tick)]),
        tag: true,
      });
      const point = (x, y) => `${px(frame.x(x))} ${px(frame.y(y))}`;
      // The corner points of group B's side, and the two places where the line leaves the plot.
      const corners = [
          [x0, y0],
          [x1, y0],
          [x1, y1],
          [x0, y1],
        ],
        area = [],
        ends = [];
      corners.forEach((corner, i) => {
        const next = corners[(i + 1) % 4],
          here = beyond(state, ...corner),
          there = beyond(state, ...next);
        if (here > 0) area.push(point(...corner));
        if (here > 0 === there > 0) return;
        const share = here / (here - there),
          cross = point(corner[0] + share * (next[0] - corner[0]), corner[1] + share * (next[1] - corner[1]));
        area.push(cross);
        ends.push(cross);
      });
      return {
        svg: `${area.length ? `<path class="nx-live-side" d="M${area.join('L')}Z"/>` : ''}${frame.svg}
        ${result.short
          .flat()
          .map(([a, b]) => `<path class="nx-live-miss" d="M${point(a.x, a.y)}L${point(b.x, b.y)}" fill="none"/>`)
          .join('')}
        ${spikes
          .map((spike, i) => {
            const x = px(frame.x(spike.x)),
              y = px(frame.y(spike.y));
            return result.side[i]
              ? `<circle class="neuro-fig-pt-b" cx="${x}" cy="${y}" r="4"/>`
              : `<rect class="neuro-fig-pt-a" x="${px(x - 3.5)}" y="${px(y - 3.5)}" width="7" height="7" fill="none" stroke-width="1.8"/>`;
          })
          .join('')}
        ${ends.length ? `<path class="nx-live-cut" d="M${ends.join('L')}" fill="none"/>` : ''}
        <text class="nx-live-tag is-quiet" x="${frame.L + 2}" y="${frame.T - 8}">group A</text><text class="nx-live-tag" x="${frame.R}" y="${frame.T - 8}" text-anchor="end">group B</text>`,
        grip: null,
      };
    },
    key: () =>
      'Each mark is one spike: hollow squares are in group A, filled dots in group B. A dashed red line joins two spikes of the same group that came less than 2 ms apart.',
    read(state, result, full) {
      const some = (count, one) => `${count} ${one}${count === 1 ? '' : 's'}`,
        group = i => `${some(result.groups[i].length, 'spike')}, ${some(result.short[i].length, 'short interval')}`;
      return [
        ['Group A', group(0), result.short[0].length ? 'bad' : 'good'],
        ['Group B', group(1), result.short[1].length ? 'bad' : 'good'],
        ...(full
          ? [['In the wrong group', `${result.mixed} of ${spikes.length}. Only a toy model can tell you this.`]]
          : []),
      ];
    },
    table: (state, result) => ({
      head: ['Time (ms)', spec.axes[0], spec.axes[1], 'Group', 'Since the last one in the group (ms)'],
      rows: spikes.map((spike, i) => {
        const group = result.groups[result.side[i]],
          at = group.indexOf(spike),
          one = value => num(Math.round(value * 10) / 10);
        return [
          one(spike.time),
          one(spike.x),
          one(spike.y),
          result.side[i] ? 'B' : 'A',
          at ? one(spike.time - group[at - 1].time) : '',
        ];
      }),
    }),
  };
}
NEURO_BENCH_KINDS.clouds = neuroBenchClouds;
NEURO_BENCH_CHECKS.clouds = (spec, { text, finite, whole, control }) => {
  const within = (value, low, high) => finite(value) && value >= low && value <= high;
  return (
    Array.isArray(spec.cells) &&
    spec.cells.length === 2 &&
    spec.cells.every(
      cell => within(cell?.x, 10, 1000) && within(cell.y, 10, 1000) && whole(cell.spikes) && within(cell.spikes, 5, 40)
    ) &&
    spec.cells[0].spikes + spec.cells[1].spikes <= 60 &&
    within(spec.seconds, 0.25, 60) &&
    within(spec.spread, 0, 0.3) &&
    within(spec.jitter, 0, 50) &&
    whole(spec.seed) &&
    within(spec.seed, 0, 200) &&
    Array.isArray(spec.axes) &&
    spec.axes.length === 2 &&
    spec.axes.every(text) &&
    control(spec.split) &&
    (spec.tilt == null || (control(spec.tilt) && spec.tilt.min >= -75 && spec.tilt.max <= 75))
  );
};

/* ---------- Trained decoders: fit, ridge, chance, kalman, sentence ---------- */

// Text for a readout: at most `digits` decimals, thousands separated.
function neuroBenchTrainNum(value, digits = 1) {
  const [whole, part] = neuroBenchNum(Number(value).toFixed(digits)).split('.');
  return whole.replace(/\B(?=(\d{3})+$)/g, ',') + (part ? `.${part}` : '');
}
// `count` numbers with mean 0 and standard deviation 1 from the fixed noise list. Every `seed` starts
// at another place in that list, so another seed is another toy recording.
function neuroBenchTrainNoise(seed, count) {
  return neuroBenchNoise(seed * 900 + count, 1).slice(seed * 900);
}
// Puts tags into one row. Each stays as close to the spot it names (`at`) as its neighbors and the
// edges allow. Mono text of 11px is about 6.8px wide per character.
function neuroBenchTrainRow(tags, left, right) {
  const row = tags.map(tag => ({ ...tag, half: tag.text.length * 3.4 + 6 })).sort((a, b) => a.at - b.at);
  row.forEach((tag, i) => {
    tag.x = Math.max(tag.at, i ? row[i - 1].x + row[i - 1].half + tag.half : left + tag.half);
  });
  for (let i = row.length - 1; i >= 0; i--) {
    const next = row[i + 1];
    row[i].x = Math.min(row[i].x, next ? next.x - next.half - row[i].half : right - row[i].half);
  }
  return row;
}
function neuroBenchTrainTag(text, x, y, { anchor = 'middle', quiet = false } = {}) {
  return `<text class="nx-live-tag${quiet ? ' is-quiet' : ''}" x="${neuroBenchPx(x)}" y="${neuroBenchPx(y)}" text-anchor="${anchor}">${esc(text)}</text>`;
}
// A slider the checks accept: valid, starting on one of its own steps, at most 61 positions.
function neuroBenchTrainSlider(control, is) {
  return (
    is.control(control) &&
    neuroBenchSnap(control.value, control) === control.value &&
    (control.max - control.min) / control.step < 60.5
  );
}
// The same for whole numbers from `low` to `high`: places in a list, trials, decoders.
function neuroBenchTrainWholes(control, is, low, high) {
  return (
    neuroBenchTrainSlider(control, is) &&
    [control.value, control.min, control.max, control.step].every(is.whole) &&
    control.min >= low &&
    control.max <= high
  );
}
// A goal may only ask for facts the instrument reports. A typing error would be a task nobody can finish.
function neuroBenchTrainGoal(spec, facts) {
  return spec.goal == null || spec.goal.every(rule => facts.includes(rule[0]) && Number.isFinite(rule[2]));
}

// What a line leaves over at every point (point minus line), the mean of the squares, the plain mean.
function neuroBenchFitLeft(points, line) {
  const left = points.map(([x, y]) => y - (line.slope * x + line.intercept)),
    mean = list => list.reduce((sum, value) => sum + value, 0) / list.length;
  return { left, error: mean(left.map(value => value * value)), shift: mean(left) };
}
// The line with the smallest mean squared error, by the closed form of least squares:
// slope = sum((x - mean x) * (y - mean y)) / sum((x - mean x) ** 2), through the point of both means.
function neuroBenchFitBest(points) {
  const mean = i => points.reduce((sum, point) => sum + point[i], 0) / points.length,
    [x, y] = [mean(0), mean(1)],
    slope =
      points.reduce((sum, point) => sum + (point[0] - x) * (point[1] - y), 0) /
      points.reduce((sum, point) => sum + (point[0] - x) ** 2, 0),
    line = { slope, intercept: y - slope * x };
  return { ...line, error: neuroBenchFitLeft(points, line).error };
}
// Fit a line by hand. A stick joins every point to the line. The error is the mean of the squared
// sticks, compared with the smallest error any line can reach on the same points.
function neuroBenchFit(spec) {
  const num = neuroBenchTrainNum,
    [xUnit, yUnit, tilt] = spec.units,
    size = value => `${num(value, value < 100 ? 2 : 0)} (${yUnit})²`,
    sets = [spec.points, spec.outlier ? [...spec.points, spec.outlier] : spec.points],
    bests = sets.map(neuroBenchFitBest),
    level = (line, at) => line.slope * at + line.intercept;
  // The plot holds the range of the intercept slider and both best lines, so every line starts inside it.
  const x = [0, Math.max(...sets[1].map(point => point[0])) * 1.05],
    heights = [...sets[1].map(point => point[1]), ...bests.map(best => level(best, x[1]))],
    floor = Math.min(0, spec.intercept.min, ...heights),
    roof = Math.max(spec.intercept.max, ...heights),
    pad = (roof - floor) * 0.05,
    y = [floor - pad, roof + pad],
    keep = value => Math.min(y[1], Math.max(y[0], value));
  const ends = line => {
    const edge = line.slope > 0 ? y[1] : y[0],
      stop = line.slope ? Math.min(x[1], (edge - line.intercept) / line.slope) : x[1];
    return [0, stop].map(at => [at, level(line, at)]);
  };
  return {
    title: spec.title,
    height: width => (width < 440 ? 280 : 340),
    controls: () => [
      neuroBenchRange('slope', 'Slope', spec.slope, value => `${num(value, 3)} ${tilt}`),
      neuroBenchRange('intercept', 'Intercept', spec.intercept, value => `${num(value, 2)} ${yUnit}`),
      ...(spec.outlier ? [{ key: 'outlier', label: 'Add the broken trial', toggle: true, value: 0 }] : []),
    ],
    presets: [],
    compute(state) {
      const which = state.outlier ? 1 : 0,
        points = sets[which],
        result = neuroBenchFitLeft(points, state),
        total = result.error * points.length;
      return {
        ...result,
        points,
        best: bests[which].error,
        share: which && total ? (100 * result.left.at(-1) ** 2) / total : 0,
      };
    },
    facts: (state, result) => ({
      slope: state.slope,
      intercept: state.intercept,
      outlier: state.outlier ? 1 : 0,
      error: result.error,
      best: result.best,
      ratio: result.error / result.best,
      shift: result.shift,
      share: result.share,
    }),
    draw(state, result, geom) {
      const px = neuroBenchPx,
        frame = neuroBenchFrame(geom, {
          x,
          y,
          xLabel: `${spec.axes[0]} (${xUnit})`,
          yLabel: `${spec.axes[1]} (${yUnit})`,
          xTicks: neuroBenchTicks(x[0], x[1], geom.W < 440 ? 4 : 6).map(tick => [tick, num(tick)]),
          grip: true,
        }),
        stick = ([at, value]) => `M${px(frame.x(at))} ${px(frame.y(value))}V${px(frame.y(keep(level(state, at))))}`;
      let broken = '';
      if (state.outlier) {
        const [at, value] = spec.outlier,
          [ox, oy] = [px(frame.x(at)), px(frame.y(value))],
          right = ox > (frame.L + frame.R) / 2,
          low = value < level(bests[0], at);
        broken = `${neuroBenchLine(frame, ends(bests[0]), 'neuro-fig-compare nx-live-other')}<path class="nx-live-in" d="${stick(spec.outlier)}" fill="none"/>
        <rect class="nx-live-go is-other" x="${px(ox - 5)}" y="${px(oy - 5)}" width="10" height="10"/>
        <g class="neuro-fig-text">${neuroBenchTrainTag(`${num(result.share, 0)} % of the error`, ox + (right ? 5 : -5), oy + (low ? 18 : -10), { anchor: right ? 'end' : 'start', quiet: true })}</g>`;
      }
      return {
        svg: `${frame.svg}
        <path class="neuro-fig-compare" d="${spec.points.map(stick).join('')}" fill="none" stroke-width="1.5"/>
        ${neuroBenchLine(frame, ends(state), 'nx-live-cut')}${broken}
        ${spec.points.map(([at, value]) => `<circle class="neuro-fig-dot" cx="${px(frame.x(at))}" cy="${px(frame.y(value))}" r="4"/>`).join('')}`,
        grip: {
          key: 'slope',
          x: frame.R + 18,
          y: frame.y(keep(level(state, x[1]))),
          fromY: py => (frame.yInv(py) - state.intercept) / x[1],
        },
      };
    },
    key: () =>
      `Every stick shows what your amber line leaves over at one trial, and the handle on the right tilts the line.${spec.outlier ? ' Once added, the broken trial is a white square, and the dotted line is the best one without it.' : ''}`,
    read(state, result) {
      const above = (result.error / result.best - 1) * 100,
        shift = Math.abs(result.shift);
      return [
        ['Mean squared error', size(result.error)],
        ['Best possible', size(result.best)],
        ['Above the best', `${num(above, above < 10 ? 1 : 0)} %`, above <= 5 ? 'good' : above > 50 ? 'warn' : ''],
        [
          'On average the line is',
          shift < 0.05 ? 'at the right height' : `${num(shift)} ${yUnit} too ${result.shift > 0 ? 'low' : 'high'}`,
        ],
      ];
    },
    table: (state, result) => ({
      head: [
        'Trial',
        `${spec.axes[0]} (${xUnit})`,
        `${spec.axes[1]} (${yUnit})`,
        `The line says (${yUnit})`,
        `Left over (${yUnit})`,
        `Squared, (${yUnit})²`,
      ],
      rows: result.points.map(([at, value], i) => [
        i < spec.points.length ? i + 1 : 'broken',
        num(at, 2),
        num(value, 2),
        num(level(state, at), 2),
        num(result.left[i], 2),
        num(result.left[i] ** 2, 2),
      ]),
    }),
  };
}

// A toy recording for `ridge`. The intended speed wanders: every value keeps 0.7 of the one before.
// Cells listed in `knows` follow it (correlation `follow`), all others are noise. Rates are in units of
// their own spread. One input is one cell in one time bin: now, one bin earlier, and so on.
function neuroBenchRidgeData(spec) {
  const { cells, bins, knows, follow, train, held, speed, seed } = spec,
    count = bins - 1 + train + bins + held,
    noise = neuroBenchTrainNoise(seed, count * (cells + 1)),
    wander = [noise[0]];
  for (let t = 1; t < count; t++) wander.push(0.7 * wander[t - 1] + Math.sqrt(1 - 0.7 ** 2) * noise[t]);
  const rates = Array.from({ length: cells }, (_, cell) => {
    const part = knows.includes(cell + 1) ? follow : 0;
    return wander.map((value, t) => part * value + Math.sqrt(1 - part ** 2) * noise[count * (cell + 1) + t]);
  });
  const moments = wander.slice(bins - 1).map((value, i) => ({
    inputs: rates.flatMap(rate => rate.slice(i, i + bins).reverse()),
    speed: speed * value,
  }));
  // The moments between the two parts are dropped, so no rate is used in both.
  return { train: moments.slice(0, train), held: moments.slice(train + bins) };
}
// Ridge regression, solved exactly for every penalty: the weights with the smallest value of
// (sum of squared errors + penalty * sum of squared weights) on the training moments. The constant is
// not punished, so inputs and speeds are centered first. Gaussian elimination needs no row swaps here,
// because the matrix is symmetric and positive definite.
function neuroBenchRidgeFits(data, penalties) {
  const size = data.train[0].inputs.length,
    each = Array.from({ length: size }, (_, i) => i),
    mean = pick => data.train.reduce((sum, moment) => sum + pick(moment), 0) / data.train.length,
    center = each.map(i => mean(moment => moment.inputs[i])),
    base = mean(moment => moment.speed),
    rows = data.train.map(moment => [...moment.inputs.map((value, i) => value - center[i]), moment.speed - base]),
    products = each.map(i => rows[0].map((_, j) => rows.reduce((sum, row) => sum + row[i] * row[j], 0)));
  return penalties.map(penalty => {
    const m = products.map((row, i) => row.map((value, j) => (i === j ? value + penalty : value)));
    for (const i of each)
      for (let k = i + 1; k < size; k++) {
        const factor = m[k][i] / m[i][i];
        for (let j = i; j <= size; j++) m[k][j] -= factor * m[i][j];
      }
    const weights = Array(size).fill(0);
    for (let i = size - 1; i >= 0; i--)
      weights[i] = each.slice(i + 1).reduce((sum, j) => sum - m[i][j] * weights[j], m[i][size]) / m[i][i];
    const error = part =>
      part.reduce((sum, moment) => {
        const guess = weights.reduce((total, weight, i) => total + weight * (moment.inputs[i] - center[i]), base);
        return sum + (moment.speed - guess) ** 2;
      }, 0) / part.length;
    return { weights, largest: Math.max(...weights.map(Math.abs)), train: error(data.train), held: error(data.held) };
  });
}
// How strictly should weights be kept small? The slider walks through penalties on a logarithmic scale.
// Above: the error on the moments used for training and on held-out moments, for every penalty tried so
// far. Below: the weights at the present penalty.
function neuroBenchRidge(spec) {
  const num = neuroBenchTrainNum,
    { min, max } = spec.penalty,
    penalties = Array.from({ length: max }, (_, i) => spec.from * 10 ** (i / spec.perDecade)),
    fits = neuroBenchRidgeFits(neuroBenchRidgeData(spec), penalties),
    held = fits.map(fit => fit.held),
    lowest = Math.min(...held.slice(min - 1)),
    name = position => num(Number(penalties[position - 1].toPrecision(2)), 3),
    square = `(${spec.unit})²`;
  return {
    title: spec.title,
    height: width => (width < 440 ? 400 : 460),
    controls: () => [neuroBenchRange('penalty', 'Penalty on large weights', spec.penalty, name)],
    presets: [],
    compute(state) {
      // The stretch of the scale the reader has visited stays drawn while the page is open.
      state.near = Math.min(state.near ?? max, state.penalty);
      state.far = Math.max(state.far ?? min, state.penalty);
      const seen = Array.from({ length: state.far - state.near + 1 }, (_, i) => state.near + i);
      return {
        ...fits[state.penalty - 1],
        seen,
        found: seen.reduce((best, position) => (held[position - 1] < held[best - 1] ? position : best)),
      };
    },
    facts: (state, result) => ({
      position: state.penalty,
      strength: penalties[state.penalty - 1],
      train: result.train,
      held: result.held,
      gap: result.held / lowest - 1,
      largest: result.largest,
    }),
    draw(state, result, geom) {
      const px = neuroBenchPx,
        split = Math.round(geom.H * 0.57),
        shown = fits.slice(min - 1),
        reach = Math.max(...shown.map(fit => fit.largest)) * 1.05,
        decades = penalties.map((_, i) => i + 1).filter(i => i >= min && (i - 1) % spec.perDecade === 0);
      const top = neuroBenchFrame(
        { W: geom.W, H: split },
        {
          x: [min - 0.5, max + 0.5],
          y: [0, Math.max(...shown.flatMap(fit => [fit.train, fit.held])) * 1.05],
          xLabel: 'Penalty',
          yLabel: `Mean squared error, ${square}`,
          xTicks: decades.filter((_, i) => geom.W >= 440 || i % 2 === 0).map(i => [i, name(i)]),
          tag: true,
        }
      );
      const bars = neuroBenchFrame(
        { W: geom.W, H: geom.H - split },
        {
          x: [0, spec.cells],
          y: [-reach, reach],
          xLabel: 'Cell',
          yLabel: 'Weight',
          xTicks: Array.from({ length: spec.cells }, (_, i) => [i + 0.5, String(i + 1)]),
        }
      );
      const curve = (key, cls) =>
        neuroBenchLine(
          top,
          result.seen.map(position => [position, fits[position - 1][key]]),
          cls
        );
      const now = px(top.x(state.penalty)),
        next = top.L + 90,
        cell = bars.x(1) - bars.x(0),
        wide = (cell * 0.64) / spec.bins,
        zero = bars.y(0);
      return {
        svg: `${top.svg}
        <path class="neuro-fig-line" d="M${top.L} 26h18" fill="none"/><path class="neuro-fig-compare nx-live-other" d="M${next} 26h18" fill="none"/>
        <g class="neuro-fig-text">${neuroBenchTrainTag('held out', top.L + 23, 30, { anchor: 'start' })}${neuroBenchTrainTag('training', next + 23, 30, { anchor: 'start', quiet: true })}</g>
        <path class="nx-live-edge" d="M${now} ${top.T}V${top.B}" fill="none"/>
        ${curve('train', 'neuro-fig-compare nx-live-other')}${curve('held', 'neuro-fig-line')}
        <circle class="neuro-fig-compare-dot" cx="${now}" cy="${px(top.y(result.train))}" r="4.5"/><circle class="neuro-fig-dot" cx="${now}" cy="${px(top.y(result.held))}" r="4.5"/>
        <g transform="translate(0 ${split})">${spec.knows.map(which => `<rect class="nx-live-event" x="${px(bars.x(which - 1))}" y="${bars.T}" width="${px(cell)}" height="${bars.B - bars.T}"/>`).join('')}${bars.svg}
        <path class="neuro-fig-axis" d="M${bars.L} ${px(zero)}H${bars.R}" fill="none"/>
        ${result.weights
          .map((weight, i) => {
            const which = Math.floor(i / spec.bins),
              x = bars.x(which + 0.1 + (0.8 * ((i % spec.bins) + 0.5)) / spec.bins),
              y = bars.y(weight);
            return `<rect class="${spec.knows.includes(which + 1) ? 'neuro-fig-bar' : 'nx-live-bar'}" x="${px(x - wide / 2)}" y="${px(Math.min(y, zero))}" width="${px(wide)}" height="${px(Math.max(0.5, Math.abs(y - zero)))}"/>`;
          })
          .join('')}</g>`,
        grip: null,
      };
    },
    key: () =>
      `Top: the two errors for every penalty you have tried. Bottom: the ${spec.cells * spec.bins} weights${spec.bins > 1 ? `, ${spec.bins} for each cell (now and ${spec.bins > 2 ? `${spec.bins - 1} bins` : 'one bin'} before)` : ''}, and only the shaded cells really follow the speed.`,
    read: (state, result) => [
      ['Error on training moments', `${num(result.train, 2)} ${square}`],
      [
        'Error on held-out moments',
        `${num(result.held, 2)} ${square}`,
        result.held <= lowest * 1.02 ? 'good' : result.held > lowest * 1.5 ? 'warn' : '',
      ],
      ['Largest weight', num(result.largest, 2)],
      ['Lowest held-out error so far', `${num(held[result.found - 1], 2)} at penalty\u00a0${name(result.found)}`],
    ],
    table: (state, result) => ({
      head: ['Penalty', `Training error, ${square}`, `Held-out error, ${square}`, 'Largest weight'],
      rows: result.seen.map(position => {
        const fit = fits[position - 1];
        return [name(position), num(fit.train, 3), num(fit.held, 3), num(fit.largest, 3)];
      }),
    }),
  };
}

// The exact binomial distribution of somebody who guesses: the chance of exactly k right answers in
// `trials` trials when one of `ways` answers is right each time. Every entry follows from the one before.
function neuroBenchGuesser(trials, ways) {
  const share = [(1 - 1 / ways) ** trials];
  for (let k = 0; k < trials; k++) share.push((share[k] * (trials - k)) / ((k + 1) * (ways - 1)));
  return share;
}
// Could guessing do that? The bars are the exact scores of a guesser. The decoder's result is set as a
// share of right answers, so the score stays the same while the number of trials changes.
function neuroBenchChance(spec) {
  const num = neuroBenchTrainNum;
  let trials = spec.trials.value;
  const hitsAt = share => Math.round((share * trials) / 100);
  // A chance as something to count and as a number with two digits that matter: 4 times in 100, p = 0.040.
  const often = p => {
    const base = p >= 0.01 ? 100 : 10000,
      times = num(p * base, p * base < 10 ? 1 : 0);
    if (p < 0.0001) return 'less than once in 10,000, p below 0.0001';
    return `${times} ${times === '1' ? 'time' : 'times'} in\u00a0${num(base)}, p\u00a0=\u00a0${p.toPrecision(2)}`;
  };
  return {
    title: spec.title,
    height: width => (width < 440 ? 256 : 300),
    controls: () => [
      neuroBenchRange('trials', 'Test trials', spec.trials, value => num(value)),
      neuroBenchRange('share', 'Right answers', spec.share, value => `${hitsAt(value)} of ${num(trials)}`),
      ...(spec.decoders ? [neuroBenchRange('decoders', 'Decoders tried', spec.decoders, value => num(value))] : []),
    ],
    presets: [],
    compute(state) {
      trials = state.trials;
      const share = neuroBenchGuesser(trials, spec.ways),
        atLeast = hits =>
          Math.min(
            1,
            share.slice(Math.max(0, hits)).reduceRight((sum, value) => sum + value, 0)
          ),
        hits = hitsAt(state.share),
        p = atLeast(hits),
        decoders = state.decoders ?? 1;
      return { share, atLeast, hits, p, decoders, luck: -Math.expm1(decoders * Math.log1p(-p)) };
    },
    facts: (state, result) => ({
      trials: state.trials,
      hits: result.hits,
      accuracy: (100 * result.hits) / state.trials,
      p: result.p,
      first: result.atLeast(result.hits - 1) >= 0.05 ? 1 : 0,
      decoders: result.decoders,
      luck: result.luck,
    }),
    draw(state, result, geom) {
      const px = neuroBenchPx,
        narrow = geom.W < 440,
        chance = 100 / spec.ways,
        frame = neuroBenchFrame(geom, {
          x: [-5, 105],
          y: [0, Math.max(...result.share) * 106],
          xLabel: 'Right answers (%)',
          yLabel: 'Share of guessers (%)',
          xTicks: (narrow ? [0, 50, 100] : [0, 25, 50, 75, 100]).map(tick => [tick, String(tick)]),
          tag: true,
        }),
        at = hits => frame.x((100 * hits) / state.trials),
        wide = Math.max(1, (at(1) - at(0)) * 0.8),
        mark = px(at(result.hits));
      // Bars too low to see are left out, so a long test does not draw 200 of them.
      const bars = (from, to) =>
        result.share
          .slice(from, to)
          .map((value, i) => {
            const height = frame.B - frame.y(100 * value);
            return height < 0.3
              ? ''
              : `M${px(at(from + i) - wide / 2)} ${frame.B}v${px(-height)}h${px(wide)}V${frame.B}Z`;
          })
          .join('');
      const tags = neuroBenchTrainRow(
        [
          { at: frame.x(chance), text: narrow ? 'guessing' : `guessing: ${num(chance)} %`, quiet: true },
          { at: at(result.hits), text: `${result.hits} of ${num(state.trials)}` },
        ],
        frame.L,
        frame.R
      );
      return {
        svg: `${frame.svg}
        <path class="nx-live-edge is-quiet" d="M${px(frame.x(chance))} 36V${frame.B}" fill="none"/>
        <path class="nx-live-bar" d="${bars(0, result.hits)}"/><path class="nx-live-bar is-now" d="${bars(result.hits, state.trials + 1)}"/>
        <path class="nx-live-in" d="M${mark} 37V${px(Math.min(frame.y(100 * result.share[result.hits]), frame.B - 1))}" fill="none"/>
        <g class="neuro-fig-text">${tags.map(tag => neuroBenchTrainTag(tag.text, tag.x, 30, { quiet: tag.quiet })).join('')}</g>`,
        grip: null,
      };
    },
    key: () =>
      `Each bar shows how often somebody who guesses among ${spec.ways} answers gets that score. Amber: as good as your decoder (white line) or better.`,
    read: (state, result) => [
      ['Score', `${result.hits} of ${num(state.trials)} = ${num((100 * result.hits) / state.trials)}\u00a0%`],
      ['Average guesser', `${num(state.trials / spec.ways)} of ${num(state.trials)}`],
      ['A guesser does at least this well', often(result.p), result.p < 0.05 ? 'good' : 'warn'],
      ...(spec.decoders
        ? [
            [
              `Best of ${result.decoders} decoder${result.decoders === 1 ? '' : 's'}, by luck alone`,
              often(result.luck),
              result.luck < 0.05 ? 'good' : 'warn',
            ],
          ]
        : []),
    ],
    table(state, result) {
      const from = Math.max(0, result.hits - 6),
        percent = p => (p > 0 && p < 1e-6 ? 'below 0.0001' : num(100 * p, 4));
      return {
        head: ['Right answers', 'A guesser gets exactly this many (%)', 'At least this many (%)'],
        rows: result.share
          .slice(from, result.hits + 7)
          .map((value, i) => [
            `${from + i} of ${num(state.trials)}`,
            percent(value),
            percent(result.atLeast(from + i)),
          ]),
      };
    },
  };
}

// One-dimensional Kalman filter for a position that may wander. For every reading the variance grows by
// q, the gain is variance / (variance + r), the estimate moves that share of the way to the reading, and
// its variance shrinks.
function neuroBenchKalmanRun(readings, start, r, q) {
  let { at, variance } = start;
  return readings.map(reading => {
    const model = { at, variance: variance + q },
      gain = model.variance / (model.variance + r);
    at += gain * (reading - at);
    variance = (1 - gain) * model.variance;
    return { model, gain, both: { at, variance } };
  });
}
// The real position in the toy track: rests and smooth moves between the knots [step, position].
function neuroBenchKalmanPath(knots) {
  return Array.from({ length: knots.at(-1)[0] + 1 }, (_, step) => {
    const i = Math.max(
        1,
        knots.findIndex(knot => knot[0] >= step)
      ),
      [[from, low], [to, high]] = [knots[i - 1], knots[i]];
    return low + ((high - low) * (1 - Math.cos((Math.PI * (step - from)) / (to - from)))) / 2;
  });
}
// How an estimate follows the real track: `late` is the shift, in steps, at which the two agree best,
// `way` the distance the estimate travels compared with the real one.
function neuroBenchKalmanFollow(estimate, real) {
  const miss = Array.from({ length: Math.min(11, real.length) }, (_, shift) => {
    const pairs = real.slice(0, real.length - shift);
    return pairs.reduce((sum, value, t) => sum + Math.abs(estimate[t + shift] - value), 0) / pairs.length;
  });
  const way = list => list.slice(1).reduce((sum, value, i) => sum + Math.abs(value - list[i]), 0);
  return { late: miss.indexOf(Math.min(...miss)), way: way(estimate) / way(real) };
}
// Trust the model or the reading? Two sliders say how noisy the reading is (r) and how much the position
// may change per step (q), both as variances from one list. Above: what the model expects, what the
// reading says and both combined, at one moment. Below, when the settings bring a `path`: a whole track
// with the real position, its noisy readings and the estimate.
function neuroBenchKalman(spec) {
  const num = neuroBenchTrainNum,
    { unit, variances, path } = spec,
    real = path ? neuroBenchKalmanPath(path) : [],
    noise = path ? neuroBenchTrainNoise(spec.seed, real.length) : [],
    readings = path ? real.map((value, i) => value + spec.noise * noise[i]) : [spec.before[0], spec.reading],
    look = path ? spec.look : 1;
  const run = (r, q) => {
    const start = path ? { at: readings[0], variance: r } : { at: spec.before[0], variance: spec.before[1] };
    return [{ both: start }, ...neuroBenchKalmanRun(readings.slice(1), start, r, q)];
  };
  const miss = list => list.reduce((sum, value, i) => sum + Math.abs(value - real[i]), 0) / list.length,
    track = steps => steps.map(step => step.both.at),
    listed = control => variances.slice(control.min - 1, control.max);
  // The best that any setting of the two sliders can reach.
  const raw = path ? miss(readings) : 0,
    best = path ? Math.min(...listed(spec.r).flatMap(r => listed(spec.q).map(q => miss(track(run(r, q)))))) : 0;
  const low = Math.min(...readings, ...real),
    high = Math.max(...readings, ...real),
    around = part => [low - (high - low) * part, high + (high - low) * part],
    [range, field] = [around(path ? 0.22 : 1.1), around(0.08)],
    spread = value => num(Number(Math.sqrt(value).toPrecision(2)), 2),
    size = position => `${num(variances[position - 1], 2)} ${unit}² (±${spread(variances[position - 1])} ${unit})`;
  return {
    title: spec.title,
    height: width => (path ? (width < 440 ? 404 : 474) : width < 440 ? 236 : 276),
    controls: () => [
      neuroBenchRange('r', 'Noise of a reading', spec.r, size),
      neuroBenchRange('q', 'Change per step', spec.q, size),
    ],
    presets: [],
    compute(state) {
      const steps = run(variances[state.r - 1], variances[state.q - 1]),
        result = { ...steps[look], steps, reading: { at: readings[look], variance: variances[state.r - 1] } };
      return path ? { ...result, error: miss(track(steps)), ...neuroBenchKalmanFollow(track(steps), real) } : result;
    },
    facts: (state, result) => ({
      gain: result.gain,
      estimate: result.both.at,
      variance: result.both.variance,
      ...(path
        ? { error: result.error, raw, best, ratio: result.error / best, late: result.late, way: result.way }
        : {}),
    }),
    draw(state, result, geom) {
      const px = neuroBenchPx,
        narrow = geom.W < 440,
        split = path ? (narrow ? 178 : 204) : geom.H;
      const top = neuroBenchFrame({ W: geom.W, H: split }, { x: range, y: [0, 1], xTicks: [], tag: true });
      const ticks = neuroBenchTicks(range[0], range[1], narrow ? 4 : 6)
        .map(
          tick =>
            `<text x="${px(top.x(tick))}" y="${top.B + 18}" text-anchor="middle">${esc(neuroBenchNum(tick))}</text>`
        )
        .join('');
      // Every bell holds the same area, so a sure one is narrow and tall. The combined one is always tallest.
      const tall = ({ variance }) => Math.sqrt(result.both.variance / variance);
      const bell = (guess, cls) => {
        const reach = 4 * Math.sqrt(guess.variance),
          from = Math.max(range[0], guess.at - reach),
          to = Math.min(range[1], guess.at + reach);
        return neuroBenchLine(
          top,
          Array.from({ length: 81 }, (_, i) => {
            const at = from + ((to - from) * i) / 80;
            return [at, tall(guess) * Math.exp(-((at - guess.at) ** 2) / (2 * guess.variance))];
          }),
          cls
        );
      };
      const tags = neuroBenchTrainRow(
        [
          { text: 'model', guess: result.model, quiet: true },
          { text: 'reading', guess: result.reading, quiet: true },
          { text: 'both', guess: result.both },
        ].map(tag => ({ ...tag, at: top.x(tag.guess.at) })),
        top.L,
        top.R
      );
      const bells = `<path class="neuro-fig-axis" d="M${top.L} ${top.B}H${top.R}" fill="none"/>
        <g class="neuro-fig-text nx-live-ticks">${ticks}<text class="nx-live-axis" x="${top.L}" y="13">How likely</text><text class="nx-live-axis" x="${top.R}" y="${split - 6}" text-anchor="end">Position (${esc(unit)})</text></g>
        <path class="nx-live-edge is-quiet" d="${tags.map(tag => `M${px(tag.x)} 35L${px(tag.at)} ${px(top.y(tall(tag.guess)))}`).join('')}" fill="none"/>
        ${bell(result.model, 'neuro-fig-compare nx-live-other')}${bell(result.reading, 'nx-live-out')}${bell(result.both, 'neuro-fig-line')}
        <g class="neuro-fig-text">${tags.map(tag => neuroBenchTrainTag(tag.text, tag.x, 30, { quiet: tag.quiet })).join('')}</g>`;
      if (!path) return { svg: bells, grip: null };
      const last = real.length - 1;
      const plot = neuroBenchFrame(
        { W: geom.W, H: geom.H - split },
        {
          x: [0, last],
          y: field,
          xLabel: 'Step',
          yLabel: `Position (${unit})`,
          xTicks: neuroBenchTicks(0, last, narrow ? 4 : 6).map(step => [step, String(step)]),
        }
      );
      const line = (list, cls) =>
        neuroBenchLine(
          plot,
          list.map((value, step) => [step, value]),
          cls
        );
      const now = px(plot.x(look));
      return {
        svg: `${bells}<g transform="translate(0 ${split})">${plot.svg}
        <path class="nx-live-edge is-quiet" d="M${now} ${plot.T}V${plot.B}" fill="none"/>
        ${line(real, 'nx-live-in')}
        ${readings.map((value, step) => `<circle class="nx-live-out-dot" cx="${px(plot.x(step))}" cy="${px(plot.y(value))}" r="${step === look ? 4.5 : 2.5}"/>`).join('')}
        ${line(track(result.steps), 'neuro-fig-line')}<circle class="neuro-fig-dot" cx="${now}" cy="${px(plot.y(result.both.at))}" r="4.5"/></g>`,
        grip: null,
      };
    },
    key: () =>
      path
        ? `Top: two guesses at step ${look} (dotted line below) and what both give together, where a narrow curve means a sure guess. Bottom: the real position (white), the readings (amber dots) and the estimate (mint).`
        : 'Grey is what the model expects, amber the reading, mint what both give together. The narrower a curve, the surer the guess.',
    read(state, result) {
      const gain = ['Gain', `${num(result.gain, 2)}: go ${num(result.gain * 100, 0)}\u00a0% of the way to the reading`],
        guess = ({ at, variance }) => `${num(at, 2)} ${unit}, variance\u00a0${num(variance, 2)}`;
      if (!path)
        return [
          gain,
          ['The model expects', guess(result.model)],
          ['The reading says', guess(result.reading)],
          ['Both together', guess(result.both), 'good'],
        ];
      const ratio = result.error / best;
      return [
        gain,
        ['The readings miss by', `${num(raw, 2)} ${unit} on average`],
        [
          'The estimate misses by',
          `${num(result.error, 2)} ${unit} on average`,
          ratio <= 1.05 ? 'good' : result.error >= raw * 0.95 ? 'warn' : '',
        ],
        [
          'How it follows',
          `${result.late ? `${result.late} step${result.late === 1 ? '' : 's'} late` : 'on time'}, travels ${num(result.way)} times the real distance`,
        ],
      ];
    },
    table: (state, result) =>
      path
        ? {
            head: ['Step', `Real (${unit})`, `Reading (${unit})`, `Estimate (${unit})`, 'Gain', 'Variance'],
            rows: result.steps.map((step, i) => [
              i,
              num(real[i], 2),
              num(readings[i], 2),
              num(step.both.at, 2),
              i ? num(step.gain, 3) : 'start',
              num(step.both.variance, 3),
            ]),
          }
        : {
            head: ['Guess', `Position (${unit})`, `Variance (${unit}²)`],
            rows: [
              ['Last estimate', { at: spec.before[0], variance: spec.before[1] }],
              ['The model now', result.model],
              ['The reading', result.reading],
              ['Both together', result.both],
            ].map(([label, guess]) => [label, num(guess.at, 3), num(guess.variance, 3)]),
          },
  };
}

// The fewest changed, missing or added words between the sentence that was meant and the one shown.
function neuroBenchWordErrors(meant, shown) {
  const [from, to] = [meant, shown].map(text => text.toLowerCase().split(/\s+/));
  let row = [0, ...to.map((_, j) => j + 1)];
  from.forEach((word, i) => {
    const next = [i + 1];
    to.forEach((other, j) => next.push(Math.min(row[j + 1] + 1, next[j] + 1, row[j] + (word === other ? 0 : 1))));
    row = next;
  });
  return { wrong: row[to.length], words: from.length };
}
// The brain signal says one thing, the language another. Every candidate sentence has a probability from
// the signal and one from a language model. Points against it: -log10(signal) - weight * log10(language),
// so ten times less likely costs one point. The candidate with the fewest points is shown.
function neuroBenchSentence(spec) {
  const num = neuroBenchTrainNum,
    points = share => -Math.log10(share) + 0,
    items = spec.items.map(item => ({
      right: item.right - 1,
      options: item.options.map(option => ({
        ...option,
        against: [points(option.signal), points(option.language)],
        ...neuroBenchWordErrors(item.options[item.right - 1].text, option.text),
      })),
    })),
    most = Math.max(
      ...items.flatMap(item => item.options.map(({ against }) => against[0] + spec.weight.max * against[1]))
    );
  // On a wide plot the sentence stands beside its bar, on a narrow one above it.
  const plan = width => (width >= 520 ? { row: 25, bar: 190, wide: true } : { row: 33, bar: 14, wide: false });
  return {
    title: spec.title,
    height: width => 66 + items.reduce((sum, item) => sum + 32 + item.options.length * plan(width).row, 0),
    controls: () => [neuroBenchRange('weight', 'Loudness of the language model', spec.weight, value => num(value, 2))],
    presets: [],
    compute(state) {
      const picks = items.map(({ options, right }) => {
        const totals = options.map(({ against }) => against[0] + state.weight * against[1]),
          pick = totals.indexOf(Math.min(...totals));
        return { ...options[pick], totals, pick, right: pick === right };
      });
      const sum = key => picks.reduce((total, pick) => total + pick[key], 0);
      return { picks, wrong: sum('wrong'), words: items.reduce((total, item) => total + item.options[0].words, 0) };
    },
    facts: (state, result) => ({
      weight: state.weight,
      right: result.picks.filter(pick => pick.right).length,
      wrong: result.wrong,
      wer: (100 * result.wrong) / result.words,
    }),
    draw(state, result, geom) {
      const px = neuroBenchPx,
        { row, bar, wide } = plan(geom.W),
        [L, R] = [14, geom.W - 14],
        scale = (R - bar - 84) / most;
      let y = 30;
      const rows = items.map((item, i) => {
        const pick = result.picks[i],
          head = neuroBenchTrainTag(`Meant: ${item.options[item.right].text}`, L, y + 17, { anchor: 'start' });
        y += 24;
        const lines = item.options.map((option, j) => {
          const top = y,
            chosen = pick.pick === j,
            at = wide ? top + 6 : top + 18,
            parts = [option.against[0], state.weight * option.against[1]].map(value => value * scale),
            end = bar + parts[0] + parts[1];
          y += row;
          return `${chosen ? `<rect class="${pick.right ? 'nx-live-event' : 'nx-live-margin'}" x="${L - 6}" y="${top}" width="${R - L + 12}" height="${row - 2}"/>` : ''}
          <g class="neuro-fig-text nx-live-ticks"><text x="${L}" y="${top + (wide ? 16 : 13)}">${esc(option.text)}</text></g>
          <rect class="neuro-fig-bar" x="${bar}" y="${at}" width="${px(parts[0])}" height="${wide ? 11 : 8}"/>${parts[1] > 1 ? `<rect class="nx-live-bar is-now" x="${px(bar + parts[0] + 1)}" y="${at}" width="${px(parts[1] - 1)}" height="${wide ? 11 : 8}"/>` : ''}
          <g class="neuro-fig-text">${neuroBenchTrainTag(`${pick.totals[j].toFixed(2)}${chosen ? (pick.right ? ' shown' : ' wrong') : ''}`, end + 7, at + (wide ? 10 : 8), { anchor: 'start', quiet: !chosen || !pick.right })}</g>`;
        });
        y += 8;
        return head + lines.join('');
      });
      const floor = y + 2,
        next = wide ? 110 : 64;
      return {
        svg: `<rect class="neuro-fig-bar" x="${L}" y="6" width="10" height="10"/><rect class="nx-live-bar is-now" x="${L + next}" y="6" width="10" height="10"/>
        <g class="neuro-fig-text">${neuroBenchTrainTag(wide ? 'brain signal' : 'signal', L + 15, 15, { anchor: 'start', quiet: true })}${neuroBenchTrainTag(wide ? 'language model' : 'language', L + next + 15, 15, { anchor: 'start', quiet: true })}</g>
        ${rows.join('')}<path class="neuro-fig-axis" d="M${bar} ${floor}H${px(bar + most * scale)}" fill="none"/>
        <g class="neuro-fig-text nx-live-ticks">${neuroBenchTicks(0, most, 3)
          .map(
            tick =>
              `<text x="${px(bar + tick * scale)}" y="${floor + 16}" text-anchor="${tick ? 'middle' : 'start'}">${neuroBenchNum(tick)}</text>`
          )
          .join('')}<text class="nx-live-axis" x="${R}" y="${geom.H - 4}" text-anchor="end">Points against</text></g>`,
        grip: null,
      };
    },
    key: () =>
      'Each bar adds up the points against a sentence, first from the brain signal, then from the language model: ten times less likely costs one more point. The shortest bar goes to the screen.',
    read: (state, result) => [
      ...result.picks.map((pick, i) => [
        `Sentence ${i + 1}`,
        pick.right ? pick.text : `${pick.text} (wrong)`,
        pick.right ? 'good' : 'bad',
      ]),
      [
        'Wrong words',
        `${result.wrong} of ${result.words} = ${num((100 * result.wrong) / result.words, 0)}\u00a0%`,
        result.wrong ? '' : 'good',
      ],
    ],
    table: (state, result) => ({
      head: [
        'Sentence',
        'Signal alone (%)',
        'Language alone (%)',
        'Points, signal',
        'Points, language',
        'Points together',
      ],
      rows: items.flatMap((item, i) =>
        item.options.map((option, j) => [
          `${option.text}${j === item.right ? ' (meant)' : ''}`,
          num(100 * option.signal, 2),
          num(100 * option.language, 2),
          num(option.against[0], 3),
          num(state.weight * option.against[1], 3),
          `${num(result.picks[i].totals[j], 3)}${result.picks[i].pick === j ? ' (shown)' : ''}`,
        ])
      ),
    }),
  };
}

NEURO_BENCH_KINDS.fit = neuroBenchFit;
NEURO_BENCH_CHECKS.fit = (spec, is) => {
  const trial = point => Array.isArray(point) && point.length === 2 && point.every(is.finite) && point[0] >= 0,
    names = (list, count) => Array.isArray(list) && list.length === count && list.every(is.text),
    holds = (control, value) => value >= control.min && value <= control.max;
  if (
    !Array.isArray(spec.points) ||
    spec.points.length < 4 ||
    spec.points.length > 40 ||
    !spec.points.every(trial) ||
    (spec.outlier != null && !trial(spec.outlier)) ||
    !names(spec.axes, 2) ||
    !names(spec.units, 3) ||
    ![spec.slope, spec.intercept].every(control => neuroBenchTrainSlider(control, is))
  )
    return false;
  // Every best line has to lie inside the sliders and leave an error to compare with.
  return (
    [spec.points, ...(spec.outlier ? [[...spec.points, spec.outlier]] : [])]
      .map(neuroBenchFitBest)
      .every(best => best.error > 1e-6 && holds(spec.slope, best.slope) && holds(spec.intercept, best.intercept)) &&
    neuroBenchTrainGoal(spec, ['slope', 'intercept', 'outlier', 'error', 'best', 'ratio', 'shift', 'share'])
  );
};

NEURO_BENCH_KINDS.ridge = neuroBenchRidge;
NEURO_BENCH_CHECKS.ridge = (spec, is) => {
  const whole = (value, low, high) => is.whole(value) && value >= low && value <= high;
  return (
    is.text(spec.unit) &&
    whole(spec.cells, 2, 10) &&
    whole(spec.bins, 1, 6) &&
    spec.cells * spec.bins <= 30 &&
    [spec.train, spec.held].every(count => whole(count, 10, 60)) &&
    (spec.cells + 1) * (spec.bins * 2 - 1 + spec.train + spec.held) <= 900 &&
    Array.isArray(spec.knows) &&
    spec.knows.length > 0 &&
    new Set(spec.knows).size === spec.knows.length &&
    spec.knows.every(cell => whole(cell, 1, spec.cells)) &&
    [spec.follow, spec.speed, spec.from].every(value => is.finite(value) && value > 0) &&
    spec.follow < 1 &&
    whole(spec.seed, 0, 60) &&
    whole(spec.perDecade, 1, 12) &&
    neuroBenchTrainWholes(spec.penalty, is, 1, 61) &&
    spec.penalty.step === 1 &&
    neuroBenchTrainGoal(spec, ['position', 'strength', 'train', 'held', 'gap', 'largest'])
  );
};

NEURO_BENCH_KINDS.chance = neuroBenchChance;
NEURO_BENCH_CHECKS.chance = (spec, is) =>
  is.whole(spec.ways) &&
  spec.ways >= 2 &&
  spec.ways <= 40 &&
  neuroBenchTrainWholes(spec.trials, is, 4, 400) &&
  neuroBenchTrainSlider(spec.share, is) &&
  spec.share.min >= 0 &&
  spec.share.max <= 100 &&
  (spec.decoders == null || neuroBenchTrainWholes(spec.decoders, is, 1, 100)) &&
  neuroBenchTrainGoal(spec, ['trials', 'hits', 'accuracy', 'p', 'first', 'decoders', 'luck']);

NEURO_BENCH_KINDS.kalman = neuroBenchKalman;
NEURO_BENCH_CHECKS.kalman = (spec, is) => {
  const list = spec.variances,
    pair = value => Array.isArray(value) && value.length === 2 && value.every(is.finite);
  if (
    !is.text(spec.unit) ||
    !Array.isArray(list) ||
    list.length < 2 ||
    !list.every((value, i) => is.finite(value) && value > (i ? list[i - 1] : 0)) ||
    ![spec.r, spec.q].every(control => neuroBenchTrainWholes(control, is, 1, list.length) && control.step === 1)
  )
    return false;
  const facts = ['gain', 'estimate', 'variance'];
  if (spec.path == null)
    return (
      pair(spec.before) &&
      spec.before[1] > 0 &&
      is.finite(spec.reading) &&
      spec.reading !== spec.before[0] &&
      neuroBenchTrainGoal(spec, facts)
    );
  const last = Array.isArray(spec.path) && spec.path.every(pair) ? spec.path.at(-1)?.[0] : 0;
  return (
    last >= 10 &&
    last < 60 &&
    spec.path[0][0] === 0 &&
    spec.path.every(([step], i) => is.whole(step) && (!i || step > spec.path[i - 1][0])) &&
    spec.path.some(knot => knot[1] !== spec.path[0][1]) &&
    is.finite(spec.noise) &&
    spec.noise > 0 &&
    is.whole(spec.seed) &&
    spec.seed >= 0 &&
    spec.seed <= 100 &&
    is.whole(spec.look) &&
    spec.look >= 1 &&
    spec.look <= last &&
    neuroBenchTrainGoal(spec, [...facts, 'error', 'raw', 'best', 'ratio', 'late', 'way'])
  );
};

NEURO_BENCH_KINDS.sentence = neuroBenchSentence;
NEURO_BENCH_CHECKS.sentence = (spec, is) =>
  neuroBenchTrainSlider(spec.weight, is) &&
  spec.weight.min >= 0 &&
  spec.weight.max <= 5 &&
  Array.isArray(spec.items) &&
  spec.items.length > 0 &&
  spec.items.length <= 3 &&
  spec.items.every(item => {
    const options = item?.options;
    return (
      Array.isArray(options) &&
      options.length >= 2 &&
      options.length <= 4 &&
      is.whole(item.right) &&
      item.right >= 1 &&
      item.right <= options.length &&
      // Longer sentences do not fit beside "Meant:" on a phone.
      options.every(
        option => is.text(option?.text) && option.text.trim() === option.text && option.text.length <= 24
      ) &&
      new Set(options.map(option => option.text.toLowerCase())).size === options.length &&
      ['signal', 'language'].every(
        key =>
          options.every(option => is.finite(option[key]) && option[key] > 0 && option[key] < 1) &&
          options.reduce((sum, option) => sum + option[key], 0) <= 1 + 1e-9
      )
    );
  }) &&
  neuroBenchTrainGoal(spec, ['weight', 'right', 'wrong', 'wer']);
