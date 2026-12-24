# Neuroengineering projects

Six projects share one page. The student reads the task, writes down a prediction, completes a Python function, checks it against known cases, looks at the result and writes a short memo. Nothing here uses a recording of a person: every signal is invented for teaching or computed from a formula. No outside engineer has reviewed the projects yet, and the page says so.

`scripts/build-neuro-projects.py` is the only place where projects are written. It produces `data/neuro-projects.json`, and `--check` reports a difference. When the task, the cases or the method of a project change, raise its `revision` there and in `data/neuro-milestones.json`. `scripts/check-neuro-projects.cjs --json` lists every project, case and rubric for a reviewer.

## What each project does, and where it stops

1. **Neural Signal Viewer** counts samples at or above a threshold. Samples are not spikes, and spikes are not neurons. The duration is N / rate, the time of the last sample is (N - 1) / rate.
2. **Spike Detector + Feature Vector** groups neighboring samples below one line: the mean minus a multiple of the standard deviation over the whole trace. It finds candidate events. It does not sort neurons and does not follow a drift.
3. **Drift Remover** subtracts a running mean of the current and earlier samples. It cannot see the future. It also shrinks pulses and leaves fast noise alone.
4. **Weighted Linear Decoder** draws the line halfway between the means of two groups of training points. Only a score above 0 gives +1, the same rule for ties as in the units. The labels of the held-out points never reach the function. Four points cannot show how good a decoder is.
5. **Cursor Simulator + Latency** steers toward the position from `delay_steps` steps ago, with a speed limit. The delay is steps × dt, not a measured delay of a browser, a device or a person.
6. **Closed-Loop BCI Capstone** connects the four functions. A trial whose score lies inside the margin, or on its edge, gives 0 (unsure), and the old target stays. The margin catches weak evidence. It does not catch a dead channel that makes the chain sure of the wrong answer, and one case shows this. The threshold uses a whole trial at once, so the detection is not live.

## Saving and finishing

Runs live in `cs-neuro.projects[id]`, with the current run and the finished ones. A run keeps its own copy of the project, so a later revision never changes or reopens it. It keeps the first check, the first pass and the last ten checks. Old `cs-neuro.milestones` flags stay as they are and still open the next project.

A project is finished when the current code passes all cases and the memo has three answers. Each needs 12 words, and the first one a number. Nobody grades what the words say, and the page says that too. Opening the solution is recorded. A missing record proves nothing, because help can come from elsewhere.

The run is saved before Python starts. If saving fails, the page stops there and keeps the text. Stopping, leaving or reloading ends a running check without a pass.

The student can take along one Python file (their function, all inputs and a small test runner, works with plain Python) and one report in Markdown. The complete saved run is available as JSON.

## Checks

- `scripts/test-neuro-projects.cjs`: the six solutions pass all 42 cases in CPython, typical wrong versions fail, and an independent calculation agrees with the expected values. NumPy versions are accepted.
- `scripts/test-neuro-project-ui.cjs`: the page from the first prediction to the finished memo, with failed checks, old runs, failed saves, interrupted checks and both exports.

Both run without a browser. Pyodide, layout and downloads need a real one. Safari, Firefox and screen readers have not been tested for this page.
