/* What a beginner reads after a mistake. Every program below is a typical slip. It runs in real Python,
 * once with Run and once with Check, and the page has to point at the thing that is wrong.
 * python3 needs NumPy for the last group (pip install numpy). */
const test = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const vm = require('node:vm');

// Runs one program after another, with the same limits and file names as the worker on the page.
const DRIVER = `
import sys, json, io, traceback, contextlib, builtins, textwrap
def closed(*a): raise OSError(29, 'I/O error')
builtins.input = closed
class Limited(io.StringIO):
    def write(self, value):
        if self.tell() + len(value) > 32768: closed()
        return super().write(value)
page = sys.stdout
for line in sys.stdin:
    out, err = Limited(), ''
    try:
        with contextlib.redirect_stdout(out):
            exec(compile(textwrap.dedent(json.loads(line)), '<exec>', 'exec'), {'__name__': '__main__'})
    except BaseException:
        err = traceback.format_exc()
    print(json.dumps({'ok': not err, 'reason': 'execution' if err else None, 'stdout': out.getvalue(), 'stderr': err}), file=page, flush=True)
`;
const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'cortex-mistakes-'));
fs.writeFileSync(path.join(folder, 'driver.py'), DRIVER);
const python = spawn('python3', ['-I', '-W', 'ignore', path.join(folder, 'driver.py')]),
  waiting = [];
let rest = '';
python.stdout.setEncoding('utf8');
python.stdout.on('data', text => {
  rest += text;
  for (let at; (at = rest.indexOf('\n')) >= 0; rest = rest.slice(at + 1))
    waiting.shift()(JSON.parse(rest.slice(0, at)));
});
test.after(() => {
  python.stdin.end();
  fs.rmSync(folder, { recursive: true });
});
const runPythonCode = code =>
  new Promise(done => {
    waiting.push(done);
    python.stdin.write(JSON.stringify(code) + '\n');
  });
const page = vm.createContext({ runPythonCode });
vm.runInContext(fs.readFileSync('code-evaluator.js', 'utf8'), page);
Object.assign(page, { args: null });
const call = (name, ...args) => {
  page.args = args;
  return vm.runInContext(`${name}(...args)`, page);
};

const lesson = (solution, name, cases, more = {}) => ({
  solution,
  checks: { function: name, cases: cases.map(([args, expected]) => ({ args, expected })), ...more },
});
const RATE = lesson('def rate(count, seconds):\n    return count / seconds', 'rate', [
  [[30, 10], 3],
  [[5, 10], 0.5],
]);
const TOTAL = lesson(
  'def total(counts):\n    result = 0\n    for count in counts:\n        result = result + count\n    return result',
  'total',
  [[[[3, 0, 5]], 8]]
);
const CENTER = lesson(
  'def center(samples, base):\n    moved = []\n    for sample in samples:\n        moved.append(sample - base)\n    return moved',
  'center',
  [
    [
      [[22, 19, 80], 20],
      [2, -1, 60],
    ],
  ],
  { preserveArgs: true }
);
const SIDE = lesson(
  'def side(score):\n    if score > 0:\n        return "right"\n    else:\n        return "left"',
  'side',
  [
    [[2], 'right'],
    [[-2], 'left'],
  ]
);
const BOTH = lesson(
  'def count(sizes):\n    n = 0\n    for size in sizes:\n        if size >= 40 and size <= 300:\n            n = n + 1\n    return n',
  'count',
  [[[[60, 12, 900]], 1]]
);
const RECORD = lesson(
  'def entry(record):\n    return {"channel": record["channel"], "rate": record["spikes"] / 2}',
  'entry',
  [[[{ channel: 7, spikes: 40 }], { channel: 7, rate: 20 }]],
  { preserveArgs: true }
);
const RMS = lesson(
  'import math\n\ndef rms(samples):\n    return round(math.sqrt(sum(x * x for x in samples) / len(samples)), 1)',
  'rms',
  [[[[6, -8]], 7.1]]
);
const STEP = {
  solution:
    'def step(samples):\n    if len(samples) < 2:\n        raise ValueError("two")\n    return samples[1] - samples[0]',
  checks: {
    function: 'step',
    cases: [
      { args: [[5, 3]], expected: -2 },
      { args: [[4]], raises: 'ValueError' },
    ],
  },
};
const ARRAY = lesson(
  'import numpy as np\n\ndef above(samples, line):\n    return int(np.sum(samples > line))',
  'above',
  [[[[1, 5, 9], 4], 2]],
  { arrays: true }
);

// Reads what stands on the page after Run and after Check: Python's message with its sentence, or the
// help beside the first case that failed.
async function reads(exercise, code) {
  const run = await runPythonCode(code),
    check = await call('neuroCodeEvaluateOJT', code, exercise, () => {}, {}),
    failed = (check.cases || []).findIndex(item => !item.passed);
  return {
    run: call('neuroPythonReport', run.stderr, code, 'exec', exercise.solution),
    check: check.stderr || '',
    help:
      failed < 0
        ? ''
        : call('neuroCaseAdvice', check.cases[failed], call('neuroDraftForPython', code), exercise, failed),
    passed: check.passed,
  };
}

const def = (body, name = 'rate(count, seconds)') => `def ${name}:\n    ${body}\n`;
const STOPS = [
  // [exercise, program, what the message has to say]
  [RATE, 'def rate(count, seconds)\n    return count / seconds', /^Line 1: .*[^]*ends with a colon/],
  [RATE, 'def rate(count, seconds):\nreturn count / seconds', /four spaces further in/],
  [RATE, 'def rate(count, seconds):\n    x = 1\n     return x', /same column/],
  [RATE, 'def rate(count, seconds):\n    x = 1\n   return x', /four spaces per level/],
  [RATE, 'def rate(count, seconds):\n    x = 1\n\treturn x', /Tabs and spaces/],
  [RATE, 'def rate(count, seconds):\n    x = 1\nreturn x', /only works inside a function/],
  [RATE, def('Return count / seconds'), /does not know the word Return .*small letters/],
  [RATE, def('retrun count / seconds'), /does not know the word retrun/],
  [RATE, 'function rate(count, seconds):\n    return 1', /does not know the word function/],
  [RATE, 'def rate count, seconds:\n    return 1', /After def comes one name/],
  [RATE, def('int x = 5'), /Write x = and the value/],
  [RATE, def('firing rate = count / seconds'), /firing_rate/],
  [RATE, def('count / seconds = x'), /On the left of = stands one name/],
  [RATE, def('return x = count / seconds'), /has no = in it/],
  [RATE, def('return (count / seconds'), /\( is opened here and never closed/],
  [RATE, def('return count / seconds)'), /closing \) without an opening/],
  [RATE, def('return [count / seconds)'), /\[ is closed with \)/],
  [RATE, def('return count seconds'), /sign missing between two names/],
  [RATE, def('return count − seconds'), /printed dash/],
  [RATE, def('return count × seconds'), /writes \* for times/],
  [RATE, 'def rate(count, seconds):\n\u00a0\u00a0\u00a0\u00a0return 1', /invisible sign/],
  [RATE, def('return count / seconds') + 'print rate(3, 1)', /round brackets: print\(value\)/],
  [RATE, def('return count / seconds') + 'print(rate(30 10))', /comma may be missing/],
  [RATE, def('return count / seconds') + 'print(rate(60,000, 10))', /large numbers without one/],
  [RATE, def('return count / seconds') + 'print(rate(30))', /names more inputs in its first line/],
  [RATE, def('return count / seconds') + 'print(rate(30ms, 10))', /Leave the unit out/],
  [RATE, def('return count / seconds') + 'print("rate " + rate(30, 10))', /put a comma between the two/],
  [RATE, def('return count / second') + 'rate(3, 1)', /does not know the name second .*capital letters/],
  [RATE, def('x == count / seconds') + 'rate(3, 1)', /To give the name x a value, write one =/],
  [RATE, 'print(rate(3, 1))\n' + def('return count / seconds'), /has to stand above this line/],
  [RATE, 'print(höhe)', /does not know the name höhe/],
  [RATE, def('return x') + 'x = 1\nrate(3, 1)\nx = input("x? ")', /cannot ask for typed answers/],
  [RATE, 'while True:\n    print("still here")', /look for a loop that never ends/],
  [TOTAL, 'result = 0\nfor each count in [1]:\n    pass', /for value in values:/],
  [TOTAL, 'for (i = 0; i < 3; i++):\n    pass', /for value in values:/],
  [TOTAL, 'result = 0\nfor count in [1]:\n    result++', /\+\+ does not exist/],
  [TOTAL, 'result = 0\nresult + = 1', /\+= is a single sign/],
  [TOTAL, 'for i in len([1, 2]):\n    pass', /range\(len\(values\)\)/],
  [TOTAL, 'for i in range([1, 2]):\n    pass', /needs a number, not a list/],
  [TOTAL, 'x = [1, 2]\nprint(x[len(x)])', /len\(list\) - 1/],
  [TOTAL, 'x = [1, 2]\nprint(x[len(x) / 2])', /\/\/ gives a whole one/],
  [TOTAL, 'x = [1, 2]\nprint(x["0"])', /has to be a whole number, and this is a str/],
  [TOTAL, 'def total(counts):\n    result = result + 1\ntotal([1])', /used before it has a value/],
  [CENTER, 'x = []\nx = x.append(1)\nx.append(2)', /hands back nothing/],
  [CENTER, 'x = [1]\nprint(x - 1)', /whole list at once/],
  [CENTER, 'x = []\nx[0] = 1', /append\(value\) adds one at the end/],
  [CENTER, 'x = []\nx += 3', /single value is added with append/],
  [CENTER, 'x = []\nx.append[3]', /input in round brackets/],
  [CENTER, 'x = [3]\nprint(x.min())', /min\(values\)/],
  [CENTER, 'for i, x in [1, 2]:\n    pass', /enumerate\(values\)/],
  [SIDE, 'score = 1\nif score = 0:\n    pass', /Two == compare/],
  [SIDE, 'score = 1\nif score => 0:\n    pass', /The = always comes last/],
  [SIDE, 'score = 1\nif score > 0:\n    pass\nelse if score < 0:\n    pass', /write elif/],
  [SIDE, 'score = 1\nif score > 0:\n    pass\n    else:\n    pass', /same column as that if/],
  [SIDE, 'score = 1\nif score > 0 {\n', /no curly brackets/],
  [SIDE, 'print(“right”)', /straight ones/],
  [SIDE, 'print("right\')', /same quotation mark at both ends/],
  [SIDE, 'def side(score):\n    return right\nside(1)', /needs quotation marks: "right"/],
  [SIDE, 'if 1 > "0":\n    pass', /quotation marks is text/],
  [BOTH, 'size = 1\nif size >= 40 and <= 300:\n    pass', /On both sides of and/],
  [BOTH, 'size = 1\nif size >= 40 && size <= 300:\n    pass', /as words, in small letters/],
  [RECORD, 'record = {"channel": 7}\nprint(record.channel)', /record\["channel"\]/],
  [RECORD, 'record = {"channel": 7}\nprint(record["Channel"])', /no entry called 'Channel'/],
  [RECORD, 'record = {"channel" = 7}', /colon stands between the key and its value/],
  [RECORD, 'record = {"channel": 7}\nprint(record[channel])', /needs quotation marks: "channel"/],
  [RECORD, 'print({channel: 7})', /needs quotation marks: "channel"/],
  [
    RECORD,
    'def entry(record):\n    channel = record[channel]\n    return channel\nentry({"channel": 7})',
    /needs quotation marks: "channel"/,
  ],
  [RECORD, 'rate = spikes / 2', /does not know the name spikes at this point/],
  [RMS, 'print(math.sqrt(4))', /import math on the first line/],
  [RMS, 'print(sqrt(4))', /math\.sqrt here/],
  [RMS, 'import math\nprint(math.sqrt(-4))', /needs 0 or more/],
  [ARRAY, 'import numpy as np\nif np.array([1, 2]) > 1:\n    pass', /Use & for and/],
  [ARRAY, 'import numpy as np\nprint(np.array([1, 2]) + np.array([1, 2, 3]))', /matching lengths/],
  [ARRAY, 'import numpy as np\nnp.array([1]).append(2)', /np\.concatenate/],
  [ARRAY, 'import numpy as np\nprint(np.array([3, 1]).argmin()[0])', /one single number, and square brackets need/],
  [ARRAY, 'import numpy as np\nprint(np.array([3, 1])[-3])', /The position is below 0/],
];
const FAILS = [
  // [exercise, program, what the help beside the first failed case has to say]
  [RATE, def('return seconds / count'), /^$/],
  [RATE, def('return count // seconds'), /Line 2: \/\/ rounds down/],
  [RATE, def('print(count / seconds)'), /print only shows it/],
  [RATE, def('return print(count / seconds)'), /Take it out of the return line/],
  [RATE, def('return') + '\nprint(rate(3, 1))', /return gives a result to whoever called/],
  [RATE, def('return "count / seconds"'), /handed back text/],
  [RATE, def('return 3,5'), /written with a point: 2\.5/],
  [RATE, '\n\n' + def('return cout / seconds'), /does not know the name cout/],
  [
    TOTAL,
    'def total(counts):\n    r = 0\n    for c in counts:\n        r = r + c\n        return r',
    /Line 5: .*inside the loop/,
  ],
  [
    TOTAL,
    'def total(counts):\n    r = 0\n    for c in counts:\n        r =+ c\n    return r',
    /Line 4: =\+ .*write \+=/,
  ],
  [
    TOTAL,
    'def total(counts):\n    r = 0\n    for c in counts:\n        r + c\n    return r',
    /Line 4 calculates something, and the result is lost/,
  ],
  [
    TOTAL,
    'def total(counts):\n    r = 0\n    for c in counts:\n        r == r + c\n    return r',
    /Line 4: two == only compare/,
  ],
  [
    TOTAL,
    'def total(counts):\n    for c in counts:\n        r = 0\n        r = r + c\n    return r',
    /Line 3 sets r back .*above the loop/,
  ],
  [
    CENTER,
    'def center(samples, base):\n    samples.append(1)\n    return samples',
    /changed the list it was given\. .*build a new list/,
  ],
  [
    CENTER,
    'def center(samples, base):\n    for i in range(3):\n        samples[i] = samples[i] - base\n    return samples',
    /^The result is right, but/,
  ],
  [
    CENTER,
    'def center(samples, base):\n    return [s - base for s in samples[1:]]',
    /has 2 entries, and it should have 3/,
  ],
  [
    CENTER,
    'def center(samples, base):\n    return [2, 1, 60]',
    /position 1, counted from 0: your list has 1 there, and it should be -1/,
  ],
  [CENTER, 'def center(samples, base):\n    return [[2, -1, 60]]', /list inside your list/],
  [CENTER, 'def center(samples, base):\n    return 2', /A list was expected/],
  [SIDE, 'def side(score):\n    return "Right"', /Only capital and small letters differ/],
  [SIDE, 'def side(score):\n    return score > 0', /Put it in an if line/],
  [SIDE, 'def side(score):\n    if score > 0:\n        return "right"', /no return line was reached/],
  [BOTH, BOTH.solution.replace(' and ', ' or '), /with or it is enough/],
  [RECORD, 'def entry(record):\n    record["rate"] = 20\n    return record', /changed the dictionary it was given/],
  [RECORD, 'def entry(record):\n    return {"channel": 7, "Rate": 20}', /needs the key "rate"/],
  [RECORD, 'def entry(record):\n    return {"channel": 7, "rate": 40}', /not right yet: "rate"/],
  [RECORD, 'def entry(record):\n    return {7, 20}', /make a set/],
  [
    RMS,
    'def rms(samples):\n    return (sum(x * x for x in samples) / len(samples)) ** 0.5',
    /not rounded\. .*1 decimal place\./,
  ],
  [RMS, 'def rms(samples):\n    return round((sum(x * x for x in samples) / len(samples)) ** 0.5)', /rounded too far/],
  [
    RMS,
    'def rms(samples):\n    return round((sum(x * x for x in samples) / len(samples)) ** 1/2, 1)',
    /For the square root write \*\* 0\.5/,
  ],
  [STEP, 'def step(samples):\n    return samples[1] - samples[0]', /stopped with IndexError in line 2 instead/],
  [
    STEP,
    'def step(samples):\n    if len(samples) < 2:\n        raise "two"\n    return samples[1] - samples[0]',
    /After raise comes the kind of error/,
  ],
  [
    STEP,
    'def step(samples):\n    if len(samples) < 2:\n        return "ValueError"\n    return samples[1] - samples[0]',
    /write raise ValueError/,
  ],
  [
    STEP,
    'def step(samples):\n    if len(samples) <= 2:\n        raise ValueError("two")\n    return samples[1] - samples[0]',
    /This input is valid, but the raise in line 3/,
  ],
  [ARRAY, 'def above(samples, line):\n    return samples > line', /returned a whole list/],
];

test('a program that stops: the line, Python’s message and a sentence that fits the mistake', async () => {
  for (const [exercise, code, expected] of STOPS) {
    const { run } = await reads(exercise, code);
    assert.match(run, expected, `${code}\n--- reads ---\n${run}`);
  }
});

test('a wrong result: the help names the slip, and stays silent where it could only guess', async () => {
  for (const [exercise, code, expected] of FAILS) {
    const { help, passed, check } = await reads(exercise, code);
    assert.equal(passed, false, code);
    assert.match(help, expected, `${code}\n--- reads ---\n${help || check}`);
  }
});

test('a right line with or is not blamed for a slip somewhere else', () => {
  for (const line of [
    'size > 40 and (size == 60 or size < 300)',
    'not (size < 40 or size > 300)',
    'not(size < 40 or size > 300)',
    'size <= 40 or size >= 300',
    'i == 0 or size > 40',
    '(i == 0) or (size > 40)',
    'size > 40 or i == 0',
  ]) {
    const code = `def count(sizes):\n    n = 1\n    for i, size in enumerate(sizes):\n        if ${line}:\n            n += 1\n    return n`;
    assert.equal(call('neuroSilentSlip', code, BOTH.solution), '', line);
  }
  const text =
    'def count(sizes):\n    n = 1\n    if not sizes:\n        raise ValueError("empty or missing")\n    return n';
  assert.equal(call('neuroSilentSlip', text, BOTH.solution), '', 'the word or in a text');
});

test('a right solution that prints a lot still passes, and its result fits into one run', async () => {
  for (const project of JSON.parse(fs.readFileSync('data/neuro-projects.json')).projects) {
    const all = project.checks.cases.map((_, i) => i),
      exercise = { ...project, checks: { ...project.checks, captureResultIndices: all } },
      code = `${project.solution}\nprint('"\\n' * 7900)\n`;
    const check = await call('neuroCodeEvaluateOJT', code, exercise, () => {}, {});
    assert.equal(check.passed, true, `${project.id}: ${check.message} ${check.stderr}`);
    assert.match(check.stdout, /^"\n/);
    for (const i of project.checks.captureResultIndices)
      assert.ok(
        'value' in check.cases[i] || project.checks.cases[i].raises,
        `${project.id}: case ${i} has its picture`
      );
  }
});

test('no hint against a model solution, and every model solution passes its own check', async () => {
  for (const exercise of [RATE, TOTAL, CENTER, SIDE, BOTH, RECORD, RMS, STEP, ARRAY]) {
    assert.equal(call('neuroSilentSlip', exercise.solution, exercise.solution), '', exercise.solution);
    assert.equal((await reads(exercise, exercise.solution)).passed, true, exercise.solution);
  }
  for (const item of JSON.parse(fs.readFileSync('data/neuro.json')).neuroCodeLessons)
    assert.equal(call('neuroSilentSlip', item.solution, item.solution), '', item.id);
  const flip = 'def flip(speed):\n    return -speed';
  assert.equal(call('neuroSilentSlip', flip, flip), '', 'A minus after return is a sign, not a lost calculation');
});

test('blank lines at the top and a shared indentation change neither the result nor the line numbers', async () => {
  const code = '\n\n    def rate(count, seconds):\n        return cout / seconds\n';
  const stopped = await reads(RATE, code + '    rate(1, 1)\n');
  assert.match(stopped.run, /^Line 4: {2}return cout \/ seconds/);
  assert.equal(stopped.check, stopped.run, 'Run and Check say the same');
  assert.match((await reads(RATE, code)).help, /does not know the name cout/);
  assert.equal((await reads(RATE, code.replace('cout', 'count'))).passed, true);
  const colon = await reads(RATE, '\n\ndef rate(count, seconds)\n    return 1');
  assert.match(colon.run, /^Line 3: /);
  assert.equal(colon.check, colon.run);
});

test('a function that is missing or was overwritten is asked for by name', async () => {
  for (const code of ['def ratio(count, seconds):\n    return 1', 'rate = 3', '# later'])
    assert.match((await reads(RATE, code)).check, /calls a function named rate, and your code has none/);
});
