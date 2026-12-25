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
// Common Python messages and what they mean for the line in front of you: the message, the sentence and,
// where the message alone does not tell two mistakes apart, a look at the student's own line. The first
// match counts. $1 stands for a part of the message, @1 for a part of the line.
const NEURO_PY_WORDS_AT_START =
  /^(?!(?:False|None|True|and|as|assert|async|await|break|class|continue|def|del|elif|else|except|finally|for|from|global|if|import|in|is|lambda|nonlocal|not|or|pass|raise|return|try|while|with|yield)\b)([A-Za-z_]\w*)\s+[\w("'[]/;
const NEURO_PY_PLAIN = [
  // A line Python cannot read
  [/^SyntaxError: Missing parentheses/, 'print is a function. What it shows stands in round brackets: print(value).'],
  [
    /^SyntaxError: invalid character '[“”„‘’‚«»]'/,
    'Curly quotation marks often come in with copied text. Python needs the straight ones: " or \'.',
  ],
  [/^SyntaxError: invalid character '[−–—]'/, 'This is a printed dash. Type it again with the minus key.'],
  [/^SyntaxError: invalid character '[≥≤≠]'/, 'Python writes these signs with two keys: >=, <= and !=.'],
  [/^SyntaxError: invalid character '[×·÷]'/, 'Python writes * for times and / for divided by.'],
  [/^SyntaxError: invalid character '[²³]'/, 'Python writes a power with two stars: x ** 2.'],
  [
    /^SyntaxError: invalid character '(.+?)'/,
    'Python does not know the sign $1. It may have come in with copied text: type it again on your keyboard.',
  ],
  [
    /^SyntaxError: invalid non-printable character/,
    'An invisible sign came in with copied text. Delete the spaces in this line and type them again.',
  ],
  [/^SyntaxError/, 'else stands alone, followed by a colon. For a second test write elif.', /^else\s+[^:#\s]/],
  [
    /^SyntaxError/,
    'elif needs a test before the colon. For everything that is left over, write else and a colon.',
    /^elif\s*:/,
  ],
  [/^SyntaxError/, 'Python stops a function with raise: raise ValueError("your text").', /^throw\b/],
  [
    /^SyntaxError/,
    'The kind of error is one word, and your text follows in round brackets: raise ValueError("your text").',
    /^raise\s+\w+\s+["'\w]/,
  ],
  [/^SyntaxError/, 'Python writes these as words, in small letters: and, or, not.', /&&|\|\||\b(?:AND|OR|NOT)\b/],
  [
    /^SyntaxError/,
    'The signs for a comparison are ==, !=, <, >, <= and >=. The = always comes last.',
    /=>|=<|=!|<>|\bnot\s*=/,
  ],
  [
    /^SyntaxError/,
    'On both sides of @1 stands a complete comparison, each with its own name: size >= 40 and size <= 300.',
    /\b(and|or)\s*(?:[<>]|[=!]=)/,
  ],
  [/^SyntaxError/, 'Python has no word then. The colon takes its place.', /^(?:if|elif)\b.*\bthen\b/],
  [
    /^SyntaxError/,
    'A colon opens a block, and the lines in it are indented four spaces. Python uses no curly brackets for that.',
    /^(?:def|if|elif|else|for|while)\b.*\{$/,
  ],
  [
    /^SyntaxError: invalid syntax/,
    'Python needs no word in front of a new name. Write @1 = and the value.',
    /^(?:int|float|str|bool|var|let|const|double)\s+(\w+)\s*=/,
  ],
  [
    /^SyntaxError: invalid syntax/,
    '@1 is a function. Its input stands in round brackets: @1(…).',
    /\b(print|len|range|round|sum|min|max|abs|int|float|str|sorted|enumerate|zip)\s+(?!(?:in|is|and|or|not|if|else|for)\b)[\w"'[]/,
  ],
  [
    /^SyntaxError: invalid syntax/,
    'A for line has this shape: for value in values:',
    /^for\s*(?:\(|(?!.*\bin\b)|\w+\s+\w+\s+in\b)/,
  ],
  [/^SyntaxError/, '@1 does not exist in Python. Write += 1 or -= 1.', /(\+\+|--)$/],
  [/^SyntaxError/, '@1= is a single sign. Write it without a space.', /([+\-*/])\s+=/],
  [
    /^SyntaxError: (?:expected ':'|invalid syntax)/,
    'A line that starts with def, if, elif, else, for or while ends with a colon. What belongs to it goes on the next lines.',
    /^(?:def|if|elif|else|for|while)\b.*[^:]$|^else$/,
  ],
  [
    /^SyntaxError: expected '\('/,
    'After def comes one name and then, in round brackets, the inputs: def rate(count, seconds):',
  ],
  [
    /^SyntaxError: expected 'else' after 'if' expression/,
    'On a single line, if needs both answers: "up" if score > 0 else "down".',
  ],
  [/^SyntaxError: .*forgot a comma/, 'A comma may be missing between two values here.'],
  [
    /^SyntaxError: ':' expected after dictionary key/,
    'In a dictionary a colon stands between the key and its value: "rate": 5.',
  ],
  [
    /^SyntaxError: cannot assign/,
    'In a dictionary a colon stands between the key and its value: "rate": 5.',
    /\{[^}]*["']\s*=[^=]/,
  ],
  [
    /^SyntaxError: invalid decimal literal/,
    'A number runs straight into letters here. Leave the unit out, and start a name with a letter.',
  ],
  [
    /^SyntaxError: closing parenthesis '(.)' does not match opening parenthesis '(.)'/,
    'The bracket $2 is closed with $1. Each kind of bracket needs its own closing one.',
  ],
  [/^SyntaxError: '(.)' was never closed/, 'The bracket $1 is opened here and never closed.'],
  [/^SyntaxError: unmatched '(.)'/, 'There is a closing $1 without an opening one.'],
  [
    /^SyntaxError: .*instead of '='/,
    'One = gives a name a value. Two == compare.',
    /^(?:if|elif|while|return|assert)\b/,
  ],
  [
    /^SyntaxError: cannot assign to/,
    'On the left of = stands one name, on the right the calculation. A name has no minus sign and no space in it: spike_size.',
  ],
  [/^SyntaxError: .*instead of '='/, 'One = gives a name a value. Two == compare.'],
  [/^SyntaxError: unterminated .*string/, 'A text needs the same quotation mark at both ends.'],
  [
    /^SyntaxError: 'return' outside function/,
    'return only works inside a function. Indent this line four spaces, so that it belongs to the def above it.',
  ],
  [/^SyntaxError: '(break|continue)'/, '$1 only works inside a loop.'],
  [
    /^SyntaxError: invalid syntax/,
    'A return line hands back a value and has no = in it. Calculate on the line above, or write the calculation itself after return.',
    /^return\b[^=!<>"']*=[^=]/,
  ],
  [
    /^SyntaxError: invalid syntax/,
    'A name has no space in it. Join its words with an underscore: @1_@2.',
    /^(\w+)\s+(\w+)\s*=[^=]/,
  ],
  [
    /^SyntaxError: invalid syntax/,
    'Python does not know the word @1 at the start of a line. Its own words are written in small letters: def, return, if, elif, else, for, while, import.',
    NEURO_PY_WORDS_AT_START,
  ],
  [
    /^SyntaxError: invalid syntax/,
    '@1 belongs to an if above it and starts in the same column as that if.',
    /^(else|elif)\b/,
  ],
  [
    /^SyntaxError/,
    'Python cannot read this line. Look at its colons, commas, brackets and quotation marks, and for a sign missing between two names.',
  ],
  // Indentation
  [
    /^IndentationError: expected an indented block/,
    'A colon opens a block. At least one line of code has to follow, four spaces further in. A comment alone does not count.',
  ],
  [
    /^IndentationError: unexpected indent/,
    'This line starts too far in. The lines of one block all start in the same column.',
  ],
  [
    /^IndentationError: unindent does not match/,
    'This line starts at a column that no line above uses. Line it up, four spaces per level.',
  ],
  [/^TabError/, 'Tabs and spaces are mixed here. Use four spaces.'],
  // Names
  [/^NameError: name '(math|random|statistics|json)'/, 'Write import $1 on the first line.'],
  [/^NameError: name 'np'/, 'Write import numpy as np on the first line.'],
  [/^NameError: name 'numpy'/, 'In this course NumPy goes by its short name: np.'],
  [
    /^NameError: name '(sqrt|sin|cos|tan|pi|exp|log|log2|log10|floor|ceil)'/,
    '$1 belongs to math. Write import math on the first line, and math.$1 here.',
  ],
  [
    /^NameError: name '\w*error'/i,
    'Kinds of error are written as one word with two capital letters, for example ValueError.',
  ],
  [/^NameError: name 'append'/, 'append belongs to a list, so the name of the list stands in front: values.append(x).'],
  [
    /^NameError: name '([^']+)' is not defined/,
    '$1 is meant as text here, so it needs quotation marks: "$1".',
    // Many dictionary keys are variable names as well. Then only a line that uses the name as a key counts.
    (line, [, name], model) =>
      /^\w+$/.test(name) &&
      (new RegExp(`(?:return|else|=|append\\()\\s*(["'])${name}\\1`).test(model) ||
        (new RegExp(`(["'])${name}\\1`).test(model) &&
          new RegExp(`\\[\\s*${name}\\s*\\]|(?:^|[{,])\\s*${name}\\s*:`).test(line))),
  ],
  [
    /^NameError: name '([^']+)' is not defined/,
    'Two == only compare. To give the name $1 a value, write one =.',
    (line, [, name]) => line.startsWith(name) && /^\s*==/.test(line.slice(name.length)),
  ],
  [
    /^NameError: name '([^']+)' is not defined/,
    'Python does not know a function called $1 at this point. Check the spelling, capital letters included. A function of your own has to stand above this line.',
    (line, [, name]) => line.includes(name + '('),
  ],
  [
    /^NameError: name '([^']+)' is not defined/,
    'Python does not know the name $1 at this point. Check the spelling, capital letters included, and give it a value on an earlier line.',
  ],
  // spikes = record[spikes]: the key has the name of the value that gets it.
  [
    /^UnboundLocalError: .*variable '([^']+)'/,
    '$1 is meant as text here, so it needs quotation marks: "$1".',
    (line, [, name], model) =>
      /^\w+$/.test(name) &&
      new RegExp(`(["'])${name}\\1`).test(model) &&
      new RegExp(`\\[\\s*${name}\\s*\\]`).test(line),
  ],
  // rms = rms(samples): the value takes the name of the student's own function.
  [
    /^UnboundLocalError: .*variable '([^']+)'/,
    'Inside this function $1 is now the name of a value, so Python cannot find your function $1. Give the value another name.',
    (line, [, name]) => new RegExp(`^${name}\\s*=[^=].*\\b${name}\\(`).test(line),
  ],
  [
    /^UnboundLocalError: .*variable '([^']+)'/,
    '$1 is used before it has a value. Give it one inside the function, on an earlier line, above the loop or the if.',
  ],
  // Positions, keys and division
  [
    /^(?:IndexError: only integers|TypeError: \w+ indices must be integers or slices, not float)/,
    'A position has to be a whole number. / always gives a decimal number, // gives a whole one.',
  ],
  [
    /^IndexError: too many indices/,
    'These values stand in one single row, so one number in the square brackets is enough.',
  ],
  [
    /^IndexError: list assignment/,
    'A position has to exist before it can get a new value. append(value) adds one at the end.',
  ],
  [/^IndexError: pop from empty/, 'The list is empty, so there is nothing to take out.'],
  [
    /^IndexError: invalid index to scalar/,
    'This is one single number, and square brackets need a list. Look at what the return line hands back.',
  ],
  [
    /^IndexError: index -\d+ is out of bounds/,
    'The position is below 0 and lies before the first value. Test it before you use it.',
  ],
  [/^IndexError/, 'The list is shorter than the position you asked for. Its last position is len(list) - 1.'],
  [
    /^TypeError: \w+ indices must be integers or slices, not (\w+)/,
    'A position in square brackets has to be a whole number, and this is a $1. for i in range(len(values)): counts through the positions.',
  ],
  [/^KeyError: (.+)/, 'The dictionary has no entry called $1.'],
  [/^ZeroDivisionError/, 'Something was divided by 0. What should happen when the list is empty or the length is 0?'],
  // Kinds of values that do not go together
  [/^TypeError: unsupported operand type\(s\) for \^/, '^ is not a power in Python. Write ** 2.'],
  [
    /^TypeError: .*'?NoneType'?/,
    'One value here is None, which means nothing. append() and a function without return hand back None.',
  ],
  [
    /^TypeError: (?:unsupported operand type\(s\) for .*'list'|can't multiply sequence|bad operand type for .*'list')/,
    'Python cannot calculate with a whole list at once. Go through it with a loop and take one value at a time.',
  ],
  [
    /^TypeError: unsupported operand type\(s\) for (\S+).*: '([\w.]+)' and '([\w.]+)'/,
    'Python cannot put $1 between these two kinds of value: $2 and $3.',
  ],
  [
    /^TypeError: '(\S+)' not supported between instances of .*'list'/,
    'Python cannot compare a whole list with one value. Go through the list with a loop and compare one value at a time.',
  ],
  [
    /^TypeError: '(\S+)' not supported between instances of '([\w.]+)' and '([\w.]+)'/,
    'Python cannot compare these two kinds of value: $2 and $3. A number in quotation marks is text (str).',
  ],
  [
    /^TypeError: can only concatenate str/,
    'A text can only be joined with another text. In print, put a comma between the two: print("length:", length).',
  ],
  [
    /^TypeError: can only concatenate list/,
    'A list can only be joined with another list. Put square brackets around the single value: [value].',
  ],
  [
    /^TypeError: 'float' object cannot be interpreted as an integer/,
    'A whole number is needed here. / always gives a decimal number, // gives a whole one.',
  ],
  [
    /^TypeError: 'list' object cannot be interpreted as an integer/,
    'range() needs a number, not a list: range(len(values)).',
  ],
  [
    /^TypeError: object of type '(\w+)' has no len\(\)/,
    'len() counts the entries of a list, and this is a single value.',
  ],
  [
    /^TypeError: \w+\(\) takes \d+ positional arguments? but \d+/,
    'A comma always separates two inputs. Write large numbers without one: 60000.',
    /\d,\d{3}\b/,
  ],
  [
    /^TypeError: (\w+)\(\) takes (\d+) positional arguments? but (\d+)/,
    'The function $1 was called with $3 inputs, but its first line names $2.',
  ],
  [
    /^TypeError: ([\w.]+)\(\) takes exactly one argument \((\d+) given\)/,
    '$1() takes exactly one value, and it got $2.',
  ],
  [/^TypeError: (\w+)\(\) missing/, 'The function $1 names more inputs in its first line than it was given.'],
  [
    /^TypeError: cannot unpack non-iterable/,
    'Two names in front of in need two values in every round. enumerate(values) gives the position and the value.',
  ],
  [
    /^ValueError: (?:too many|not enough) values to unpack/,
    'The number of names on the left does not fit the number of values on the right.',
  ],
  [
    /^TypeError: '(\w+)' object is not callable/,
    'Round brackets after a name call a function, and this name holds something else. A position in a list and a key of a dictionary stand in square brackets.',
  ],
  [
    /^TypeError: '\w+' object is not iterable/,
    '+= joins two lists. A single value is added with append(value).',
    /\+=/,
  ],
  [
    /^TypeError: '\w+' object is not iterable/,
    'len() is one single number. To count through the positions write range(len(values)).',
    /\bin\s+len\(/,
  ],
  [/^TypeError: '\w+' object is not iterable/, 'A list is needed here, and this is a single value.'],
  [
    /^TypeError: 'builtin_function_or_method' object is not subscriptable/,
    'A function takes its input in round brackets: len(values), values.append(x).',
  ],
  [
    /^TypeError: '(\w+)' object is not subscriptable/,
    'Square brackets need a list or a dictionary, and this is neither.',
  ],
  [
    /^(?:TypeError: exceptions must derive|RuntimeError: No active exception)/,
    'After raise comes the kind of error, with your text in round brackets: raise ValueError("your text").',
  ],
  // Arrays
  [
    /^ValueError: The truth value of an array/,
    'An array holds many True and False values at once. Use & for and, | for or, and put each comparison in round brackets.',
  ],
  [
    /^ValueError: (?:operands could not be broadcast|shapes .* not aligned|matmul: )/,
    'The two arrays do not have matching lengths, so their entries cannot be paired. Print the .shape of both.',
  ],
  [
    /LinAlgError: Singular/,
    'The columns repeat each other, so there is no single best set of weights. A ridge term on the diagonal prevents that.',
  ],
  [
    /^ValueError: .*(?:iterable argument is empty|zero-size array)/,
    'There are no values here, so there is no smallest or largest one.',
  ],
  [/^ValueError: math domain error/, 'math.sqrt() needs 0 or more, and math.log() needs more than 0.'],
  // What stands after a point
  [
    /^AttributeError: 'NoneType' object has no attribute 'append'/,
    'append changes the list itself and hands back nothing. Give it a line of its own, without a name and = in front: values.append(x).',
  ],
  [
    /^AttributeError: 'numpy\.ndarray' object has no attribute 'append'/,
    'An array keeps its length. np.concatenate joins two arrays into a new one.',
  ],
  [
    /^AttributeError: '(?:dict|tuple)' object has no attribute 'append'/,
    'Only a list can grow with append, and a list is written with square brackets: values = [].',
  ],
  [
    /^AttributeError: 'list' object has no attribute '(?:len|length|size|count_\w*)'/,
    'The length of a list comes from a function: len(values).',
  ],
  [
    /^AttributeError: 'list' object has no attribute '(min|max|sum|sorted|round|abs)'/,
    '$1 is a function of its own, and the list goes into its brackets: $1(values).',
  ],
  [/^AttributeError: 'list' object has no attribute '(?:add|push)'/, 'A list grows with append: values.append(x).'],
  [/^AttributeError: 'list' object has no attribute 'last'/, 'The last entry of a list is values[-1].'],
  [
    /^AttributeError: 'dict' object has no attribute '(\w+)'/,
    'An entry of a dictionary is read with its key in square brackets: record["$1"].',
  ],
  [/^AttributeError: module '([\w.]+)' has no attribute '(\w+)'/, '$1 has nothing called $2. Check the spelling.'],
  [
    /^AttributeError: '([\w.]+)' object has no attribute '(\w+)'/,
    'A value of the kind $1 has nothing called $2. Check the spelling and the name in front of the point.',
  ],
  // The program as a whole
  [
    /^(?:OSError: \[Errno 29\]|EOFError)/,
    'This page cannot ask for typed answers. Give the name its value in the code: samples = 60000.',
    /\binput\(/,
  ],
  [
    /^(?:OSError: \[Errno 29\]|ValueError: Output limit reached)/,
    'The program printed more than this page can show. Print less, or look for a loop that never ends: the value in its condition has to change in every round.',
  ],
  [
    /^ValueError: Define the function (\w+)/,
    'The check calls a function named $1, and your code has none at the end. Keep that name in the def line, and use it for nothing else.',
  ],
  [
    /^ModuleNotFoundError: No module named '([\w.]+)'/,
    'The package $1 is not available in this exercise. Everything you need is built into Python or loaded for you.',
  ],
  [/^RecursionError/, 'The function keeps calling itself without stopping.'],
];
function neuroPythonPlain(message, line = '', model = '') {
  for (const [pattern, text, place] of NEURO_PY_PLAIN) {
    const match = pattern.exec(message);
    if (!match) continue;
    const own = !place ? [] : typeof place === 'function' ? place(line, match, model) : place.exec(line);
    if (own) return text.replace(/([$@])(\d)/g, (_, from, n) => (from === '$' ? match : own)[n]);
  }
  return '';
}
// Python's own report starts with the files that run it. A student needs their own line and the
// message. In a check the student's code is the part called <string>, in a plain run it is <exec>.
function neuroPythonReport(stderr, draft, own = 'exec', model = '') {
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
    neuroPythonPlain(message, source, model),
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
// A computer rounds far behind the decimal point: 5.000000000000001 next to 5 looks like a mistake and is
// none. The check itself allows for that, and the page shows nine digits. More would only confuse.
function neuroPyNeat(text) {
  return String(text ?? '').replace(/(^|[^\w.])(-?\d+\.\d{7,}(?:e[-+]\d+)?)(?![\w.])/g, (all, before, digits) => {
    const value = Math.abs(digits) < 1e-12 ? 0 : Number(Number(digits).toPrecision(9));
    return before + (Number.isInteger(value) ? value.toFixed(1) : String(value));
  });
}
function neuroCaseCall(lesson, index) {
  const args = (lesson.checks?.cases?.[index]?.args || []).map(neuroPyRepr).join(', '),
    text = `${lesson.checks?.function}(${args})`;
  return text.length > 240 ? `${text.slice(0, 220)} …)` : text;
}
// The lines of a program with their number, how far they are indented and the blocks they stand in, the
// innermost first. Lines inside open brackets continue the one above and are left out.
function neuroCodeRows(code) {
  const rows = [];
  let open = 0;
  String(code)
    .split('\n')
    .forEach((raw, i) => {
      const text = raw.replace(/#.*$/, '').trim(),
        inside = open > 0;
      open += (text.match(/[([{]/g) || []).length - (text.match(/[)\]}]/g) || []).length;
      if (!text || inside) return;
      const depth = raw.search(/\S/),
        blocks = [];
      let edge = depth;
      for (const row of [...rows].reverse())
        if (row.depth < edge) {
          blocks.push(row.text);
          edge = row.depth;
        }
      rows.push({ line: i + 1, depth, text, blocks });
    });
  return rows;
}
// Slips that Python accepts without a word and that make the result wrong. Where the same thing can be
// right, it only counts when the model solution does not do it.
function neuroSilentSlip(code, model) {
  const rows = neuroCodeRows(code),
    ours = neuroCodeRows(model),
    first = test => rows.find(test) || null,
    loop = text => /^(?:for|while)\b/.test(text),
    early = row => /^return\b/.test(row.text) && row.blocks.some(loop),
    start = row => /^(\w+)\s*=\s*(?:\[\]|0|0\.0|""|'')$/.exec(row.text),
    reset = (row, all) =>
      !!start(row) && loop(row.blocks[0] || '') && all.some(other => other.text === `return ${start(row)[1]}`);
  let row;
  if ((row = first(({ text }) => /^\w+\s*=\+\s*\w/.test(text))))
    return `Line ${row.line}: =+ puts the new value in place of the old one. To add to it, write +=.`;
  if ((row = first(({ text }) => /^\w+\s*==[^=]/.test(text))))
    return `Line ${row.line}: two == only compare, and nothing is stored. To give a name a value, write one =.`;
  if ((row = first(({ text }) => /^(?!return\b)\w+\s*[-+*/]\s*\w+$/.test(text))))
    return `Line ${row.line} calculates something, and the result is lost. Give it a name with =.`;
  if (!model.includes('^') && (row = first(({ text }) => text.includes('^'))))
    return `Line ${row.line}: ^ is not a power in Python. Write ** 2.`;
  if (!model.includes('&') && (row = first(({ text }) => /[^&]&[^&]/.test(text))))
    return `Line ${row.line}: between two comparisons write and. The sign & does something else with single numbers.`;
  if (!model.includes('//') && (row = first(({ text }) => text.includes('//'))))
    return `Line ${row.line}: // rounds down to a whole number. / keeps the decimals.`;
  // Only the model's own line with and turned into or counts: the same signs and numbers in the same order.
  // Any other or can be right, such as a reversed test or i == 0 or ….
  const signs = text => (text.match(/\bnot\b|\band\b|==|[<>!]|\b\d+\b/g) || []).join(' '),
    test = /^(?:if|elif|while|return)\b/,
    both = ours.filter(({ text }) => test.test(text) && /\band\b/.test(text)).map(({ text }) => signs(text));
  if (
    !/\bor\b/.test(model) &&
    (row = first(
      ({ text }) => test.test(text) && /\bor\b/.test(text) && both.includes(signs(text.replace(/\bor\b/, 'and')))
    ))
  )
    return `Line ${row.line}: with or it is enough that one of the two is true. If both have to be true, write and.`;
  if ((row = first(({ text }) => /\*\*\s*1\s*\/\s*2\b/.test(text))))
    return `Line ${row.line}: ** comes before /, so this halves the number. For the square root write ** 0.5.`;
  if (!ours.some(early) && (row = first(early)))
    return `Line ${row.line}: this return stands inside the loop, so the function ends in the first round that reaches it. Does it belong below the loop?`;
  if (!ours.some(item => reset(item, ours)) && (row = first(item => reset(item, rows))))
    return `Line ${row.line} sets ${start(row)[1]} back to its start in every round. Move it above the loop.`;
  return '';
}
// The entries of the outermost list or dictionary as Python prints it, or null when it was shortened.
function neuroPyParts(text) {
  if (text.includes('(truncated;')) return null;
  const parts = [''];
  let depth = 0;
  for (const [piece] of text.slice(1, -1).matchAll(/'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|[^]/g)) {
    if ('([{'.includes(piece)) depth++;
    else if (')]}'.includes(piece)) depth--;
    if (piece === ',' && !depth) parts.push('');
    else parts[parts.length - 1] += piece;
  }
  return parts.map(part => part.trim()).filter(Boolean);
}
// What usually lies behind a wrong result, in one or two sentences. An empty text means: no safe guess.
function neuroCaseAdvice(item, draft = '', lesson = null, index = 0) {
  if (!item || item.passed) return '';
  const got = String(item.actual),
    want = String(item.expected),
    code = String(draft),
    model = String(lesson?.solution || ''),
    line = item.line ? (code.split('\n')[item.line - 1] || '').trim() : '',
    failure = /^(\w*(?:Error|Exception)): ?/.exec(got),
    kind = text => ({ '[': 'list', '{': 'dictionary', '(': 'tuple' })[text[0]] || '',
    isText = text => /^['"]/.test(text),
    isTruth = text => /^(?:True|False)$/.test(text),
    isNumber = text => /^-?\d+(?:\.\d+)?(?:e[-+]?\d+)?$/.test(text),
    same = (a, b) =>
      a === b ||
      (isNumber(a) && isNumber(b) && Math.abs(a - b) <= 1e-7 * Math.max(Math.abs(a), Math.abs(b), 0.01)) ||
      (kind(a) === 'list' && kind(b) === 'list' && alike(neuroPyParts(a), neuroPyParts(b))),
    // A row that shows 4.0 where the case says 4 is the same row.
    alike = (x, y) => !!x && !!y && x.length === y.length && x.every((part, i) => same(part, y[i]));
  if (/^[A-Z]\w*(?:Error|Exception)$/.test(want)) {
    if (!failure)
      return got.includes(want)
        ? `The function handed back the word ${want}. To stop with an error, write raise ${want}("…") without return.`
        : `This input is not valid, so the function should stop with raise ${want}("…") before it calculates anything.`;
    if (failure[1] !== want) {
      if (/^(?:TypeError: exceptions must|RuntimeError: No active|NameError)/.test(got) && line.startsWith('raise'))
        return `Your test caught this input, but the raise line does not work yet. ${neuroPythonPlain(got, line, model)}`;
      if (line.startsWith('raise'))
        return `This input should stop the function with ${want}, and your raise line names ${failure[1]}.`;
      return `This input should stop the function with ${want}, and it stopped with ${failure[1]}${item.line ? ` in line ${item.line}` : ''} instead. Test the input above that line.`;
    }
  }
  if (item.argsPreserved === false) {
    const arrays = lesson?.checks?.arrays,
      inputs = (lesson?.checks?.cases?.[index]?.args || [])
        .filter(value => value && typeof value === 'object')
        .map(value => (!Array.isArray(value) ? 'dictionary' : arrays ? 'array' : 'list')),
      given = new Set(inputs).size === 1 ? inputs[0] : 'input';
    return `${got === want ? 'The result is right, but your' : 'Your'} code changed the ${given} it was given${got === 'None' ? ' and handed back nothing' : ''}. ${kind(want) ? `Leave that one as it is, build a new ${arrays ? 'array' : kind(want)} and return it.` : `Only read from it: pop(), sort() and a new value for one of its entries all change the ${given}.`}`;
  }
  if (failure)
    return line.startsWith('raise')
      ? `This input is valid, but the raise in line ${item.line} stopped it. Check the test above that line.`
      : neuroPythonPlain(got, line, model);
  if (got === 'None') {
    if (/\breturn[ \t]+print[ \t]*\(/.test(code))
      return 'print only shows a value on the screen and hands back nothing. Take it out of the return line.';
    if (/\breturn[ \t]+[\w.]+\.(?:append|sort|reverse|extend|insert)\(/.test(code))
      return 'append and its relatives change a list and hand back nothing. Give them a line of their own and return the list below it.';
    if (/^[ \t]*return[ \t]+\S/m.test(code))
      return 'For this input no return line was reached, so the function handed back nothing. Follow this input through your code.';
    return 'The function handed back nothing. return gives a result to whoever called the function; print only shows it on the screen.';
  }
  if (isText(got) && !isText(want))
    return kind(want)
      ? `A ${kind(want)} was expected, and your function handed back text.`
      : 'Your function handed back text. Return the value itself, without quotation marks, without str() and without a unit.';
  if (isText(want) && isText(got) && got.toLowerCase() === want.toLowerCase())
    return 'Only capital and small letters differ. A text has to match exactly.';
  if (isText(want) && isTruth(got))
    return 'A comparison alone gives True or False. Put it in an if line and return the text below it.';
  if (isTruth(want) && isNumber(got)) return 'True or False was expected. A comparison already gives one of the two.';
  if (isNumber(want) && isTruth(got)) return 'A number was expected, and your function handed back True or False.';
  if (kind(got) === 'tuple' && !kind(want))
    return 'The function handed back several values, because there is a comma in the return line. A decimal number is written with a point: 2.5.';
  if (kind(got) === 'tuple')
    return `A ${kind(want)} was expected. Values with only commas between them make a tuple: put them in ${kind(want) === 'list' ? 'square' : 'curly'} brackets.`;
  if (kind(want) !== kind(got))
    return kind(want)
      ? `A ${kind(want)} was expected, and your function returned a ${kind(got) || 'single value'}.`
      : `A single value was expected, and your function returned a whole ${kind(got)}.`;
  if (/\b(?:inf|nan)\b/.test(got) && !/\b(?:inf|nan)\b/.test(want))
    return 'inf and nan appear when something was divided by 0. Look at what you divide by.';
  const slip = neuroSilentSlip(code, model);
  if (slip) return slip;
  if (kind(want) === 'list') {
    if (got.startsWith('[[') && want !== '[]' && !want.startsWith('[['))
      return 'There is a list inside your list. + joins two lists, and append adds a single value.';
    const have = neuroPyParts(got),
      need = neuroPyParts(want);
    if (have && need && have.length !== need.length)
      return `Your list has ${have.length} ${have.length === 1 ? 'entry' : 'entries'}, and it should have ${need.length}. Look at what decides whether a value goes in.`;
    const at = have && need ? have.findIndex((part, i) => !same(part, need[i])) : -1;
    if (at >= 0)
      return `The first entry that differs is at position ${at}, counted from 0: your list has ${have[at]} there, and it should be ${need[at]}.`;
  }
  if (kind(want) === 'dictionary') {
    const keys = text => [...text.matchAll(/'([^']+)':/g)].map(match => match[1]),
      missing = keys(want).filter(key => !keys(got).includes(key));
    if (got !== '{}' && !keys(got).length)
      return 'Curly brackets around single values make a set. A dictionary pairs each key with a value: "rate": 5.';
    if (missing.length)
      return `The dictionary needs ${missing.length === 1 ? 'the key' : 'the keys'} ${missing.map(key => `"${key}"`).join(' and ')}, spelled exactly like this.`;
    const have = neuroPyParts(got),
      need = neuroPyParts(want),
      entry = part => /^'([^']+)':\s*([^]*)$/.exec(part) || [part, '', ''],
      wrong = (have && need ? need : []).filter(part => {
        const [, key, value] = entry(part);
        return !have.some(other => entry(other)[1] === key && same(entry(other)[2], value));
      });
    const extra = keys(got).filter(key => !keys(want).includes(key));
    if (extra.length)
      return `For this input the result should not have the entry "${extra[0]}". Look at the line that adds it.`;
    if (wrong.length)
      return `${wrong.length === 1 ? 'This entry is' : 'These entries are'} not right yet: ${wrong.map(part => `"${entry(part)[1]}"`).join(', ')}.`;
  }
  if (isNumber(want) && isNumber(got) && Number(want) && Number(got) === -Number(want))
    return 'Only the sign is wrong. Look at the order of the subtraction, or at the line that should turn the sign around.';
  if (isNumber(want) && isNumber(got) && /\bround\s*\(/.test(model + code)) {
    const places = text => (text.split('.')[1] || '').length,
      rounds = (long, short) => Number(Number(long).toFixed(places(short))) === Number(short);
    if (places(want) < places(got) && /\bround\s*\(/.test(model) && rounds(got, want))
      return `The number is right but not rounded. The task asks for ${places(want)} decimal ${places(want) === 1 ? 'place' : 'places'}.`;
    if (places(got) < places(want) && /\bround\s*\(/.test(code) && rounds(want, got))
      return 'The number is right but rounded too far.';
  }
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
    # The page takes 32768 characters from one run, and everything travels in this one line. What the
    # student printed gives way first, then the values for the pictures.
    report = {'cases': results, 'stdout': output.getvalue()}
    def too_long():
        return len(json.dumps(report)) > 32000
    while too_long() and len(report['stdout']) > 100:
        report['stdout'] = report['stdout'][:len(report['stdout']) // 2] + '… (cut here)'
    for item in reversed(results):
        if too_long():
            item.pop('value', None)
    print(${JSON.stringify(marker)} + json.dumps(report))
_cortex_check()
`;
}
// Reasons why Python never got to the student's code. They say nothing about it, so they are no attempt.
const NEURO_PY_NOT_STARTED = ['runtime', 'load-timeout', 'unsupported', 'busy'];
const NEURO_PY_NOT_LOADED = 'Python could not load. Check your connection and try again. Your code is saved.';
// Pyodide drops the indentation that all lines share before a run, and the check has to do the same.
// Blank lines at the top stay, so that the numbers in a message are the numbers in the editor.
function neuroDraftForPython(code) {
  const lines = String(code || '')
      .trimEnd()
      .split('\n'),
    shared = Math.min(...lines.filter(line => line.trim()).map(line => line.search(/\S/)));
  return shared > 0 && shared < Infinity ? lines.map(line => line.slice(shared)).join('\n') : lines.join('\n');
}
async function neuroCodeEvaluateOJT(code, lesson, onStatus, options = {}) {
  const draft = neuroDraftForPython(code),
    guidance = neuroCodeGuidance(lesson);
  if (!draft.trim())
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
          : ['runtime', 'load-timeout'].includes(run.reason)
            ? NEURO_PY_NOT_LOADED
            : run.reason === 'unsupported'
              ? 'This browser cannot run Python. You can trace the exercise by hand, or download your code.'
              : run.reason === 'timeout'
                ? 'Python was stopped after 10 seconds, so the check has no result. The output shows what to look for.'
                : 'Python stopped before the check could begin. The output shows where.';
      return {
        passed: false,
        mode: 'function',
        reason: run.reason,
        stdout: String(run.stdout || '').split(marker)[0],
        stderr: neuroPythonReport(run.stderr, options.source ?? draft, 'string', lesson.solution),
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
