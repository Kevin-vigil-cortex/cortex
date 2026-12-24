/* NeuroCode: bounded Python checks. Reflection is explicitly self-reviewed. */
const _solutionOutCache = new Map();
function neuroCodeGuidance(lesson) {
  return {
    codingGoal: lesson.codingConcept || 'Complete the authored exercise',
    neuroengineeringGoal: lesson.neuroengineeringConcept || 'Interpret a synthetic example',
    exerciseType: lesson.checks ? 'Function practice' : 'Example practice',
    expectedOutput: lesson.expectedOutput,
    successExplanation: lesson.checks
      ? 'The submitted function passed the listed input cases. This is exercise evidence, not a general proficiency score.'
      : 'Only the example output was compared; this does not establish correctness on other inputs.',
    retryExplanation: 'Read the prompt and failed case, edit the function, then check again.',
  };
}
function neuroCodeIsRunnablePython(code) {
  return /print\s*\(|def\s+\w|for\s+\w|if\s+.+:|=\s*[[\-0-9"']|import\s+\w/.test(String(code || '').trim());
}
function neuroCodeNormalizeOutput(text) {
  return String(text || '')
    .replace(/\r\n/g, '\n')
    .trim()
    .split('\n')
    .map(line => line.trim())
    .filter(Boolean)
    .join('\n');
}
function neuroCodeOutputsMatch(actual, expected) {
  const a = neuroCodeNormalizeOutput(actual),
    e = neuroCodeNormalizeOutput(expected);
  return !!e && a === e;
}
// Common Python messages and what they mean for the line in front of you. The first match counts.
const NEURO_PY_PLAIN = [
  [/^SyntaxError: expected ':'/, 'A line that opens a block (def, if, else, for, while) has to end with a colon.'],
  [/^IndentationError: expected an indented block/, 'The line after a colon has to start four spaces further in.'],
  [/^IndentationError: unexpected indent/, 'This line starts too far in. Only the lines after a colon are indented.'],
  [
    /^IndentationError: unindent does not match/,
    'This line starts at a column that no line above uses. Line it up, four spaces per level.',
  ],
  [/^TabError/, 'Tabs and spaces are mixed here. Use four spaces.'],
  [/^SyntaxError: '(.)' was never closed/, 'The bracket $1 is opened here and never closed.'],
  [/^SyntaxError: unmatched '(.)'/, 'There is a closing $1 without an opening one.'],
  [/^SyntaxError: .*'==' (?:or ':=' )?instead of '='/, 'One = gives a name a value. Two == compare.'],
  [/^SyntaxError: unterminated string/, 'A text needs a quotation mark at both ends.'],
  [/^SyntaxError/, 'Python cannot read this line. Look at its colons, brackets and quotation marks.'],
  [
    /^NameError: name '(\w+)' is not defined/,
    'Python does not know the name $1 at this point. Check the spelling, and give it a value on an earlier line.',
  ],
  [
    /^UnboundLocalError: .*variable '(\w+)'/,
    '$1 is used before it has a value. Give it a starting value above the loop or the if.',
  ],
  [/^IndexError/, 'The list is shorter than the position you asked for. Its last position is len(list) - 1.'],
  [/^KeyError: (.+)/, 'The dictionary has no entry called $1.'],
  [/^ZeroDivisionError/, 'Something was divided by 0. What should happen when the list is empty or the length is 0?'],
  [
    /^TypeError: unsupported operand type\(s\) for (\S+): '(\w+)' and '(\w+)'/,
    'Python cannot put $1 between these two kinds of value: $2 and $3.',
  ],
  [
    /^TypeError: can only concatenate list/,
    'A list can only be joined with another list. Put square brackets around the single value: [value].',
  ],
  [
    /^TypeError: (\w+)\(\) takes (\d+) positional arguments? but (\d+)/,
    'The function $1 was called with $3 inputs, but its first line names $2.',
  ],
  [/^TypeError: (\w+)\(\) missing/, 'The function $1 names more inputs in its first line than it was given.'],
  [
    /^TypeError: '(\w+)' object is not callable/,
    'Round brackets after a name call a function, and this name holds something else. For a list position use square brackets.',
  ],
  [
    /^TypeError: '(\w+)' object is not iterable/,
    'A for loop needs a list to walk through, and this is a single value.',
  ],
  [
    /^TypeError: '(\w+)' object is not subscriptable/,
    'Square brackets need a list or a dictionary, and this is neither.',
  ],
  [
    /^ValueError: The truth value of an array/,
    'An array holds many True and False values at once. Use & for and, | for or, and put each comparison in round brackets.',
  ],
  [/^AttributeError: .* has no attribute '(\w+)'/, 'This kind of value has nothing called $1. Check the spelling.'],
  [
    /^ModuleNotFoundError: No module named '([\w.]+)'/,
    'The package $1 is not available in this exercise. Everything you need is built into Python or loaded for you.',
  ],
  [/^RecursionError/, 'The function keeps calling itself without stopping.'],
];
function neuroPythonPlain(message) {
  for (const [pattern, text] of NEURO_PY_PLAIN) {
    const match = pattern.exec(message);
    if (match) return text.replace(/\$(\d)/g, (_, n) => match[n]);
  }
  return '';
}
// Python's own report starts with the files that run it. A student needs their own line and the
// message. In a check the student's code is the part called <string>, in a plain run it is <exec>.
function neuroPythonReport(stderr, draft, own = 'exec') {
  const raw = String(stderr || '').trimEnd(),
    lines = raw.split('\n'),
    end = lines.findLastIndex(text => /^[A-Za-z_][\w.]*(?:Error|Exception|Iteration|Exit|Interrupt)\b/.test(text));
  if (end < 0 || !lines.some(text => text.startsWith('Traceback'))) return raw;
  const place = lines
      .slice(0, end)
      .map(text => new RegExp(`^ *File "<${own}>", line (\\d+)`).exec(text))
      .filter(Boolean)
      .at(-1),
    number = place ? Number(place[1]) : 0,
    source = number
      ? (
          String(draft || '')
            .split('\n')
            .at(number - 1) || ''
        ).trim()
      : '',
    message = lines[end];
  return [
    lines
      .slice(
        0,
        lines.findIndex(text => text.startsWith('Traceback'))
      )
      .join('\n'),
    `${number ? `Line ${number}${source ? `:  ${source}` : ''}\n` : ''}${message}`,
    neuroPythonPlain(message),
  ]
    .filter(Boolean)
    .join('\n\n');
}
// A value written the way Python shows it, shortened for display.
function neuroPyRepr(value) {
  if (value === null || value === undefined) return 'None';
  if (typeof value === 'boolean') return value ? 'True' : 'False';
  if (typeof value === 'string') return `'${value.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
  if (Array.isArray(value)) return `[${value.map(neuroPyRepr).join(', ')}]`;
  if (typeof value === 'object')
    return `{${Object.entries(value)
      .map(([key, item]) => `${neuroPyRepr(key)}: ${neuroPyRepr(item)}`)
      .join(', ')}}`;
  return String(value);
}
function neuroCaseCall(lesson, index) {
  const args = (lesson.checks?.cases?.[index]?.args || []).map(neuroPyRepr).join(', '),
    text = `${lesson.checks?.function}(${args})`;
  return text.length > 240 ? `${text.slice(0, 220)} …)` : text;
}
// What usually lies behind a wrong result, in one sentence. An empty text means: no safe guess.
function neuroCaseAdvice(item) {
  if (!item || item.passed) return '';
  const got = String(item.actual),
    want = String(item.expected),
    failure = /^([A-Za-z_]\w*(?:Error|Exception)): ?/.exec(got),
    kind = text => (/^\[/.test(text) ? 'list' : /^\{/.test(text) ? 'dictionary' : /^\(/.test(text) ? 'tuple' : '');
  if (/^[A-Z]\w*(?:Error|Exception)$/.test(want))
    return failure
      ? `This input should stop the function with ${want}, and it stopped with ${failure[1]} instead.`
      : got.includes(want)
        ? `The function handed back the word ${want}. To stop with an error, write raise ${want}("…") without return.`
        : `This input is not valid, so the function should stop with raise ${want}("…") before it calculates anything.`;
  if (failure) return neuroPythonPlain(got);
  if (item.argsPreserved === false)
    return 'The result may be right, but your code changed the list it was given. Build a new list instead, for example samples + [value].';
  if (got === 'None')
    return 'The function handed back nothing. return gives a result to whoever called the function; print only shows it on the screen.';
  if (/^['"]/.test(got) && !/^['"]/.test(want))
    return 'The result is text, because it stands in quotation marks. Leave them out.';
  if (kind(want) && kind(got) !== kind(want))
    return `A ${kind(want)} was expected${kind(got) ? `, and your function returned a ${kind(got)}` : ''}.`;
  return '';
}
function neuroCodeCheckScript(code, lesson, marker) {
  const spec = JSON.stringify(lesson.checks);
  return `
def _cortex_check():
    import json, math, copy, io, contextlib
    spec = json.loads(${JSON.stringify(spec)})
    arrays = bool(spec.get('arrays'))
    if arrays:
        import numpy as np
    scope = {'__name__': '__cortex_exercise__'}
    class LimitedOutput(io.StringIO):
        def write(self, value):
            if self.tell() + len(value) > 16000:
                raise ValueError('Output limit reached; print a smaller sample')
            return super().write(value)
    output = LimitedOutput()
    with contextlib.redirect_stdout(output):
        exec(${JSON.stringify(code)}, scope)
    function = scope.get(spec['function'])
    if not callable(function):
        raise ValueError('Define the function ' + spec['function'])
    def equal(actual, expected):
        if isinstance(expected, bool):
            return isinstance(actual, bool) and actual == expected
        if isinstance(expected, (int, float)):
            return isinstance(actual, (int, float)) and not isinstance(actual, bool) and math.isclose(actual, expected, rel_tol=1e-7, abs_tol=1e-9)
        if isinstance(expected, list):
            return isinstance(actual, list) and len(actual) == len(expected) and all(equal(a, e) for a, e in zip(actual, expected))
        if isinstance(expected, dict):
            return isinstance(actual, dict) and actual.keys() == expected.keys() and all(equal(actual[k], expected[k]) for k in expected)
        return type(actual) == type(expected) and actual == expected
    # Array exercises: list arguments arrive as NumPy arrays, and arrays or NumPy numbers in the
    # result are compared as the plain lists and numbers they hold.
    def give(case_args):
        args = copy.deepcopy(case_args)
        return [np.array(item) if isinstance(item, list) else item for item in args] if arrays else args
    def kept(args, case_args):
        if not arrays:
            return args == case_args
        return all(np.array_equal(a, np.array(c)) if isinstance(c, list) else a == c for a, c in zip(args, case_args))
    def plain(value):
        if not arrays:
            return value
        if isinstance(value, (np.ndarray, np.generic)):
            return value.tolist()
        if isinstance(value, (list, tuple)):
            return [plain(item) for item in value]
        if isinstance(value, dict):
            return {key: plain(item) for key, item in value.items()}
        return value
    def clip(value):
        return value if len(value) <= 2000 else value[:2000] + '… (truncated; full length ' + str(len(value)) + ' characters)'
    results = []
    for index, case in enumerate(spec['cases']):
        args = give(case['args'])
        expected_label = case.get('raises') or repr(case['expected'])
        try:
            with contextlib.redirect_stdout(output):
                actual = plain(function(*args))
            unchanged = not spec.get('preserveArgs') or kept(args, case['args'])
            item = {'passed': not case.get('raises') and equal(actual, case.get('expected')) and unchanged, 'actual': clip(repr(actual)), 'expected': clip(expected_label), 'argsPreserved': unchanged}
            if spec.get('captureExampleResult') and index in spec.get('captureResultIndices', [0]):
                try:
                    encoded = json.dumps(actual, allow_nan=False)
                    if len(encoded) <= 16000:
                        item['value'] = json.loads(encoded)
                except (TypeError, ValueError, OverflowError):
                    pass
            results.append(item)
        except Exception as error:
            unchanged = not spec.get('preserveArgs') or kept(args, case['args'])
            line, trace = None, error.__traceback__
            while trace:
                if trace.tb_frame.f_code.co_filename == '<string>':
                    line = trace.tb_lineno
                trace = trace.tb_next
            results.append({'line': line, 'passed': case.get('raises') == type(error).__name__ and unchanged, 'actual': clip(type(error).__name__ + ': ' + str(error)), 'expected': clip(expected_label), 'argsPreserved': unchanged})
    print(${JSON.stringify(marker)} + json.dumps({'cases': results, 'stdout': output.getvalue()}))
_cortex_check()
`;
}
async function neuroCodeEvaluateOJT(code, lesson, onStatus, options = {}) {
  const draft = String(code || '').trim(),
    guidance = neuroCodeGuidance(lesson);
  if (!draft)
    return { passed: false, message: 'Write a response before checking.', explanation: guidance.retryExplanation };
  if (!lesson.checks && !neuroCodeIsRunnablePython(lesson.solution))
    return {
      passed: false,
      mode: 'self-review',
      needsSelfReview: true,
      message: 'Compare your explanation with the authored model.',
      explanation: 'Written explanations are saved without automatic grading.',
      model: lesson.solution,
    };
  if (lesson.checks) {
    const marker = `CORTEX_CHECK_${Date.now()}_${Math.random().toString(36).slice(2)}:`;
    // The line with the case results is for this function, not for the student's output window.
    const run = await runPythonCode(neuroCodeCheckScript(draft, lesson, marker), {
      ...options,
      onStatus,
      onOutput: output => options?.onOutput?.({ ...output, stdout: String(output.stdout || '').split(marker)[0] }),
    });
    const line = run.stdout?.split('\n').find(line => line.startsWith(marker));
    let result;
    try {
      if (line) result = JSON.parse(line.slice(marker.length));
    } catch {}
    if (!run.ok || !result || !Array.isArray(result.cases) || result.cases.length !== lesson.checks.cases.length) {
      const message =
        run.reason === 'stopped'
          ? 'Check stopped. No pass assigned.'
          : ['runtime', 'load-timeout', 'unsupported'].includes(run.reason)
            ? 'Python is unavailable. Retry the check or download your code to run it elsewhere. No pass assigned.'
            : run.reason === 'timeout'
              ? 'Python reached the execution time limit. Check loops or reduce the workload, then retry. No pass assigned.'
              : 'Python stopped before the check could begin. The output shows where.';
      return {
        passed: false,
        mode: 'function',
        reason: run.reason,
        stdout: String(run.stdout || '').split(marker)[0],
        stderr: neuroPythonReport(run.stderr, draft, 'string'),
        message,
        explanation: '',
      };
    }
    const passed = result.cases.every(item => item.passed === true),
      count = result.cases.filter(item => item.passed).length;
    return {
      passed,
      mode: 'function',
      cases: result.cases,
      stdout: result.stdout,
      stderr: run.stderr,
      message: `${count}/${result.cases.length} input cases passed.`,
      explanation: passed ? guidance.successExplanation : guidance.retryExplanation,
    };
  }
  const key = lesson.id + ':' + lesson.solution;
  let reference = _solutionOutCache.get(key);
  if (!reference) {
    reference = await runPythonCode(lesson.solution.trim(), { ...options, onStatus });
    if (reference.ok) _solutionOutCache.set(key, reference);
  }
  if (!reference.ok)
    return {
      passed: false,
      mode: 'example',
      message: 'The reference example could not run. Retry when Python is available.',
      stderr: reference.stderr,
    };
  const run = await runPythonCode(draft, { ...options, onStatus });
  const passed = run.ok && neuroCodeOutputsMatch(run.stdout, reference.stdout);
  return {
    passed,
    mode: 'example',
    stdout: run.stdout,
    stderr: run.stderr,
    targetOutput: reference.stdout,
    message: passed ? 'Example output matches.' : 'The example output does not match.',
    explanation: guidance.successExplanation,
  };
}
function neuroCodeEvaluate() {
  return {
    passed: false,
    output: '',
    message: 'Python execution is unavailable.',
    explanation: 'Your draft is retained. Retry the runtime to check it; no result has been assigned.',
  };
}
