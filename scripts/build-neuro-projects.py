"""Reproduce original synthetic project inputs, reference results and learning contracts."""
import copy
import hashlib
import inspect
import json
import math
import struct
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]


def _number(value):
    return type(value) in (int, float) and math.isfinite(value)


def _values(samples, allow_empty=False):
    if not isinstance(samples, list) or (not allow_empty and not samples) or not all(_number(x) for x in samples):
        raise ValueError('Expected a list of finite numbers')


def analyze_signal(samples, threshold, sample_rate_hz):
    _values(samples)
    if not _number(threshold) or not _number(sample_rate_hz) or sample_rate_hz <= 0:
        raise ValueError('Use a finite threshold and positive sample rate')
    indices = [i for i, x in enumerate(samples) if x >= threshold]
    return dict(mean=sum(samples) / len(samples), minimum=min(samples), maximum=max(samples),
                duration_s=len(samples) / sample_rate_hz, above_indices=indices, sample_count=len(indices))


def detect_runs(samples, multiplier, sample_rate_hz):
    _values(samples)
    if not _number(multiplier) or multiplier <= 0 or not _number(sample_rate_hz) or sample_rate_hz <= 0:
        raise ValueError('Multiplier and sample rate must be positive')
    mean = sum(samples) / len(samples)
    std = (sum((x - mean) ** 2 for x in samples) / len(samples)) ** 0.5
    threshold = mean - multiplier * std
    events = []
    i = 0
    while i < len(samples):
        if samples[i] >= threshold:
            i += 1
            continue
        start = i
        while i < len(samples) and samples[i] < threshold:
            i += 1
        trough = min(range(start, i), key=lambda j: samples[j])
        events.append(dict(index=trough, amplitude=samples[trough], width_samples=i - start,
                           width_ms=1000 * (i - start) / sample_rate_hz))
    return dict(threshold=threshold, events=events)


def remove_baseline(samples, window):
    _values(samples)
    if type(window) is not int or window < 1:
        raise ValueError('Window must be a positive integer')
    baseline = []
    for i in range(len(samples)):
        available = samples[max(0, i - window + 1):i + 1]
        baseline.append(sum(available) / len(available))
    return dict(baseline=baseline, residual=[x - b for x, b in zip(samples, baseline)])


def fit_decoder(train_x, train_y, test_x):
    if not isinstance(train_x, list) or not train_x or not isinstance(test_x, list):
        raise ValueError('Training and test inputs must be lists')
    _values(train_x[0])
    dimensions = len(train_x[0])
    for row in train_x + test_x:
        _values(row)
        if len(row) != dimensions:
            raise ValueError('Feature dimensions must agree')
    if not isinstance(train_y, list) or len(train_y) != len(train_x) or any(type(y) is not int or y not in (-1, 1) for y in train_y) or set(train_y) != {-1, 1}:
        raise ValueError('Training labels must include both -1 and +1')
    means = {}
    for label in (-1, 1):
        rows = [row for row, y in zip(train_x, train_y) if y == label]
        means[label] = [sum(row[j] for row in rows) / len(rows) for j in range(dimensions)]
    weights = [p - n for p, n in zip(means[1], means[-1])]
    bias = -0.5 * (sum(x * x for x in means[1]) - sum(x * x for x in means[-1]))
    def predict(rows):
        return [1 if sum(w * x for w, x in zip(weights, row)) + bias > 0 else -1 for row in rows]
    return dict(weights=weights, bias=bias, train_predictions=predict(train_x), test_predictions=predict(test_x))


def control_cursor(targets, gain, delay_steps, max_speed, dt):
    _values(targets, allow_empty=True)
    if not _number(gain) or gain < 0 or type(delay_steps) is not int or delay_steps < 0 or not _number(max_speed) or max_speed <= 0 or not _number(dt) or dt <= 0:
        raise ValueError('Invalid controller parameters')
    positions = [0.0]
    commands = []
    for t, target in enumerate(targets):
        observed = positions[max(0, t - delay_steps)]
        command = max(-max_speed, min(max_speed, gain * (target - observed)))
        commands.append(command)
        positions.append(positions[-1] + command * dt)
    return dict(positions=positions, commands=commands)


def run_pipeline(data):
    required = {'train_trials', 'train_labels', 'test_trials', 'window', 'multiplier', 'sample_rate_hz', 'margin', 'hold_steps', 'gain', 'delay_steps', 'max_speed', 'dt'}
    if not isinstance(data, dict) or not required.issubset(data) or type(data.get('hold_steps')) is not int or data['hold_steps'] < 1:
        raise ValueError('A positive integer hold_steps is required')
    if not _number(data['margin']) or data['margin'] < 0:
        raise ValueError('The margin must be 0 or more')
    def features(trials):
        if not isinstance(trials, list):
            raise ValueError('Trials must be a list')
        result = []
        for trial in trials:
            if not isinstance(trial, list) or len(trial) != 2:
                raise ValueError('Each trial must contain exactly two channels')
            row = []
            for channel in trial:
                residual = remove_baseline(channel, data['window'])['residual']
                row.append(len(detect_runs(residual, data['multiplier'], data['sample_rate_hz'])['events']))
            result.append(row)
        return result
    train = features(data['train_trials'])
    test = features(data['test_trials'])
    decoder = fit_decoder(train, data['train_labels'], test)
    predictions, targets, target = [], [], 0.0
    for row, prediction in zip(test, decoder['test_predictions']):
        score = sum(w * x for w, x in zip(decoder['weights'], row)) + decoder['bias']
        if abs(score) <= data['margin']:
            prediction = 0  # unsure: the old target stays
        else:
            target = float(prediction)
        predictions.append(prediction)
        targets += [target] * data['hold_steps']
    cursor = control_cursor(targets, data['gain'], data['delay_steps'], data['max_speed'], data['dt'])
    return dict(train_features=train, test_features=test, weights=decoder['weights'], bias=decoder['bias'],
                predictions=predictions, targets=targets, positions=cursor['positions'], commands=cursor['commands'])


FUNCTIONS = [analyze_signal, detect_runs, remove_baseline, fit_decoder, control_cursor, run_pipeline]
HELPERS = 'import math\n\n' + inspect.getsource(_number) + '\n' + inspect.getsource(_values) + '\n'


def reference(function):
    dependencies = FUNCTIONS[1:] if function is run_pipeline else [function]
    return HELPERS + '\n\n'.join(inspect.getsource(fn) for fn in dependencies)


def check(function, label, args, raises=None):
    result = dict(label=label, args=args)
    if raises:
        try:
            function(*copy.deepcopy(args))
        except ValueError:
            result['raises'] = 'ValueError'
        else:
            raise AssertionError('Invalid-input reference did not reject: ' + label)
    else:
        result['expected'] = function(*copy.deepcopy(args))
    return result


def signal(pulse_count, offset=0, drift=0.08, phase=0):
    # 64 samples at 1 kHz. Exact arithmetic formula and pulse additions are the source.
    values = [round(offset + drift * i + 0.35 * math.sin((i + phase) * 0.7), 5) for i in range(64)]
    for at in [10, 28, 46][:pulse_count]:
        for j, value in enumerate([-12, -18, -6]):
            values[at + j] = round(values[at + j] + value, 5)
    return values


def pipeline_input(drift=0.08, delay=4, weak_test=False):
    patterns = [(3, 1), (3, 1), (1, 3), (1, 3)]
    test_patterns = [(3, 1), (1, 3), (2, 2), (1, 3)]
    train = [[signal(a, offset=i, drift=drift, phase=i), signal(b, offset=-i, drift=drift, phase=i + 2)] for i, (a, b) in enumerate(patterns)]
    test = [[signal(a, offset=5 + i, drift=drift * 2, phase=i + 5), signal(b, offset=-3 - i, drift=drift * 2, phase=i + 7)] for i, (a, b) in enumerate(test_patterns)]
    if weak_test:
        test = [[signal(0, drift=0, phase=i), signal(0, drift=0, phase=i + 3)] for i in range(4)]
    return dict(train_trials=train, train_labels=[-1, -1, 1, 1], test_trials=test, window=5,
                multiplier=1.5, sample_rate_hz=1000, margin=1, hold_steps=30, gain=8, delay_steps=delay, max_speed=4, dt=0.02)


def small_trial(counts):
    """One trial that can be followed by hand: twelve samples per channel, with no, one or two dips."""
    dips = [[], [4], [2, 7]]
    return [[-9 if i in dips[n] else 0 for i in range(12)] for n in counts]


def small_session(counts, margin=0.5, **changes):
    data = dict(train_trials=[small_trial((2, 1)), small_trial((1, 2))], train_labels=[-1, 1], test_trials=[small_trial(pair) for pair in counts],
                window=4, multiplier=1, sample_rate_hz=1000, margin=margin, hold_steps=2, gain=5, delay_steps=1, max_speed=4, dt=0.1)
    return {**data, **changes}


INPUT_CONTRACT = ('Inputs are plain numbers, lists and dictionaries. Do not change the lists you are given. Return exactly '
                  'the keys in the table. Results may differ from the expected ones in the last digits (relative tolerance '
                  '1e-7). NumPy is allowed. Its numbers and arrays are turned into plain ones before the comparison.')
RUBRIC = ['Every listed case gives the expected result.',
          'You wrote down what you expect before the first check.',
          'Your memo names a number, a limit and the next test. Nobody grades the text. It is for you and for your readers.']


def build():
    m1 = json.loads((ROOT / 'data/labs/m1-recording.json').read_text())
    m2 = json.loads((ROOT / 'data/labs/m2-recording.json').read_text())
    required = {m['id']: m['requires'] for m in json.loads((ROOT / 'data/neuro-milestones.json').read_text())['milestones']}
    pubmed = 'https://pubmed.ncbi.nlm.nih.gov/'
    stats_source = dict(title='Python: arithmetic mean and population standard deviation', url='https://docs.python.org/3/library/statistics.html')
    filter_source = dict(title='NumPy: convolution and boundary effects', url='https://numpy.org/doc/stable/reference/generated/numpy.convolve.html')
    decoder_source = dict(title='scikit-learn: nearest-centroid classification', url='https://scikit-learn.org/stable/modules/generated/sklearn.neighbors.NearestCentroid.html')
    split_source = dict(title='scikit-learn: keeping training and test information separate', url='https://scikit-learn.org/stable/common_pitfalls.html#data-leakage')
    median_sources = [dict(title='Quiroga et al. (2004): spike detection with a threshold from the median', url=pubmed + '15228749/'),
                      dict(title='Quiroga (2007): spike sorting, an overview in Scholarpedia', url='https://doi.org/10.4249/scholarpedia.3583')]
    delay_sources = [dict(title='Marathe and Taylor (2015): processing delays and speed scaling in cursor control', url=pubmed + '26170261/'),
                     dict(title='Miall and Jackson (2006): five days of practice with a picture that comes 300 ms late', url=pubmed + '16424978/'),
                     dict(title='Cunningham et al. (2011): a closed-loop simulator with people in the loop', url=pubmed + '20943945/'),
                     dict(title='Willett et al. (2017): how people with a BCI steer and avoid overshooting', url=pubmed + '27900953/')]
    drift_source = dict(title='Kappenman and Luck (2010): slow voltage drifts in EEG, and what filtering them out costs', url=pubmed + '20374541/')
    projects = []

    def add(key, title, function, objective, question, prompt, steps, returns, starter, example, tests, method, hints, new_python,
            builds_on, look, not_shown, memo, sources, provenance, preview, previous=None, extension=None):
        project = dict(id=key, revision=2, title=title, prerequisites=required[key],
            previousProject=previous, objective=objective, question=question, prompt=prompt, steps=steps, returns=returns, method=method,
            inputContract=INPUT_CONTRACT, rubric=RUBRIC, newPython=new_python, hints=hints, buildsOn=builds_on,
            starter=f'def {function.__name__}{inspect.signature(function)}:\n' + starter, solution=reference(function),
            example=dict(args=example, expected=function(*copy.deepcopy(example))),
            checks=dict(function=function.__name__, preserveArgs=True, captureExampleResult=True,
                        captureResultIndices=[0, 1, 2, 3, 4, 5] if function is run_pipeline else [0, 1, 2] if function in (remove_baseline, control_cursor) else [0], cases=tests),
            look=look, notShown=not_shown, modelMemo=memo, sources=sources, provenance=provenance, preview=preview,
            review=dict(status='pending', reviewer=None, reviewedOn=None, authorCheckedOn='2026-12-24'))
        if extension:
            project['extension'] = extension
        projects.append(project)

    add('neural-signal-viewer', 'Neural Signal Viewer', analyze_signal,
        'Turn a list of voltages into the six numbers and positions that describe it.',
        'How large is this signal, how long does it last, and which of its samples reach -50 mV?',
        'You get a recording as a list of samples, a threshold and the sample rate. Write analyze_signal(samples, threshold, sample_rate_hz). '
        'It returns a dictionary with six entries: the mean, the smallest and the largest value, the duration, the positions of the samples '
        'that reach the threshold, and how many these are. Careful with the last one. sample_count counts the samples that reached the '
        'threshold, not all samples of the recording.',
        ['Refuse a recording that cannot be described: an empty list, or a sample rate of 0 or less.',
         'Work out the mean, the smallest and the largest value.',
         'Work out the duration: the number of samples divided by the sample rate.',
         'Collect the position of every sample at or above the threshold.',
         'Put the six results into the dictionary.'],
        [['mean', 'average of all samples, in the unit of the recording'],
         ['minimum', 'the smallest sample'],
         ['maximum', 'the largest sample'],
         ['duration_s', 'number of samples divided by the sample rate, in seconds'],
         ['above_indices', 'list of the positions whose sample is at or above the threshold. The first sample has position 0'],
         ['sample_count', 'how many samples reached the threshold. This is the length of above_indices, not of the recording']],
        '    # 1. No samples, or a sample rate of 0 or less:\n'
        '    #    raise ValueError("...")\n'
        '    # 2. Mean, smallest and largest value.\n'
        '    # 3. Duration = number of samples / sample rate.\n'
        '    # 4. Positions of the samples at or above threshold.\n'
        '    # 5. Replace the empty values below by your results.\n'
        '    return {\n'
        '        "mean": 0.0,\n'
        '        "minimum": 0.0,\n'
        '        "maximum": 0.0,\n'
        '        "duration_s": 0.0,\n'
        '        "above_indices": [],\n'
        '        "sample_count": 0,\n'
        '    }\n',
        [[-70, -50, -40, -60], -50, 100],
        [check(analyze_signal, 'The 24-sample recording', [m1['samples'], -50, 1000]),
         check(analyze_signal, 'A sample exactly at the threshold counts', [[-51, -50, -49, -50], -50, 1000]),
         check(analyze_signal, 'No sample reaches the threshold', [[-4, -3, -2], 0, 10]),
         check(analyze_signal, 'Another sample rate, positive samples', [[5, 3, 1], 3, 20]),
         check(analyze_signal, 'An empty list is not a recording', [[], 0, 10], True),
         check(analyze_signal, 'A sample rate of 0', [[1], 0, 0], True),
         check(analyze_signal, 'A negative sample rate', [[1, 2], 0, -10], True)],
        ['A sample exactly at the threshold counts as reached.',
         'Count positions from 0 and keep the order of the recording.',
         'Two neighbors above the threshold are two samples. Do not merge them.',
         'The duration is the number of samples divided by the rate. The last sample is taken a little earlier, at (number of samples - 1) divided by the rate.',
         'An empty list, or a sample rate of 0 or less, must raise ValueError.'],
        ['Do the small example by hand first: four samples, threshold -50. The positions 1 and 2 reach it, so sample_count is 2.',
         'The mean is sum(samples) / len(samples). min(samples) and max(samples) give the smallest and the largest value.',
         'Write above_indices = [] before a loop over range(0, len(samples)). Inside the loop append i whenever samples[i] >= threshold. After the loop, sample_count is len(above_indices).'],
        [dict(code='result = {"mean": 2.5, "count": 3}\nprint(result["mean"])',
              text='A dictionary keeps values under names, called keys. Curly brackets build it. Square brackets with a key read one value.'),
         dict(code='print(min([4, -2, 7]), max([4, -2, 7]))',
              text='min and max give the smallest and the largest value of a list.')],
        ['code-if-threshold'],
        dict(question='Eight samples reached the threshold. How many separate bumps is that?',
             answer='Six. Positions 5 and 6 are neighbors, and so are 9 and 10, so each pair is one bump. Counting samples is not the same as counting events. In the next project you group neighbors into events.'),
        ['The 24 samples are made up for teaching. Nobody was recorded.',
         'A sample above a threshold is not yet a spike. Eight samples are neither eight spikes nor eight neurons.'],
        dict(result='The recording lasts 0.024 s and has a mean of -60.2 mV. 8 of its 24 samples reach -50 mV. Some of them are neighbors, so 8 is a number of samples and not a number of events.',
             limitation='Twenty-four samples are very few, and I was given the threshold of -50 mV without a reason. The function cannot say what made a sample large.',
             next='Raise the threshold from -50 to -45 mV and compare sample_count with the number of separate bumps. Then change only the sample rate and see which results move.'),
        [stats_source],
        'A teaching sequence of 24 samples written for this course. No person, animal or device was recorded.',
        dict(kind='signal', samples=m1['samples'], sampleRateHz=1000, units='mV', note='24 made-up samples, one every millisecond.'))

    add('spike-detector', 'Spike Detector + Feature Vector', detect_runs,
        'Group the samples below a threshold into events, and describe each event with four numbers.',
        'How many spikes does a threshold of mean minus 3.5 standard deviations find in this recording, and does it miss any?',
        'Recorded from outside a cell, a spike is usually a short dip. Write detect_runs(samples, multiplier, sample_rate_hz). First let the recording '
        'set its own threshold: the mean of all samples minus multiplier times their standard deviation. The standard deviation is their spread: the RMS of their distances from the mean. Then walk through the samples. '
        'Neighbors below the threshold belong to one event. Return the threshold and a list of events. Every event is a dictionary with '
        'four entries that describe it, and together they are its feature vector.',
        ['Refuse an empty list, and a multiplier or sample rate of 0 or less.',
         'Work out the mean and the standard deviation of all samples.',
         'Set the threshold: mean minus multiplier times standard deviation.',
         'Walk through the samples and group neighbors below the threshold.',
         'Describe every group with index, amplitude, width_samples and width_ms.'],
        [['threshold', 'mean minus multiplier times standard deviation, in the unit of the recording'],
         ['events', 'list with one dictionary per event, in the order of the recording. Each one has these four keys:'],
         ['index', 'position of the lowest sample of the event'],
         ['amplitude', 'value of that lowest sample'],
         ['width_samples', 'how many neighbors lie below the threshold'],
         ['width_ms', 'the same width in milliseconds: 1000 * width_samples / sample_rate_hz']],
        '    # 1. No samples, or multiplier or rate of 0 or less:\n'
        '    #    raise ValueError("...")\n'
        '    # 2. Mean and standard deviation of all samples.\n'
        '    # 3. threshold = mean - multiplier * deviation\n'
        '    # 4. Walk through the samples. Neighbors below the\n'
        '    #    threshold belong to one event.\n'
        '    # 5. For every event:\n'
        '    #    events.append({"index": ..., "amplitude": ...,\n'
        '    #        "width_samples": ..., "width_ms": ...})\n'
        '    threshold = 0.0\n'
        '    events = []\n'
        '    return {"threshold": threshold, "events": events}\n',
        [[0, 0, 0, -10, -10, 0, 0, 0, 0, 0, -10, 0, 0, 0, 0], 1, 1000],
        [check(detect_runs, 'The 240-sample recording', [m2['samples'], 3.5, 2000]),
         check(detect_runs, 'A dip of two equal samples, and one at the very end', [[0, 0, -8, -8, 0, 0, -9], 0.5, 1000]),
         check(detect_runs, 'A flat signal has no events', [[2, 2, 2], 1, 500]),
         check(detect_runs, 'The same dips on a signal shifted up by 10', [[10, 10, 2, 2, 10, 10, 1], 0.5, 1000]),
         check(detect_runs, 'An empty list is not a recording', [[], 1, 1000], True),
         check(detect_runs, 'Equal dips, also at the first and the last sample', [[-9, 0, 0, -9, 0, -9], 0.5, 1000]),
         check(detect_runs, 'A multiplier of 0', [[0, -1], 0, 1000], True),
         check(detect_runs, 'A negative multiplier', [[0, -8, 0], -1, 1000], True),
         check(detect_runs, 'A sample rate of 0', [[0, -8, 0], 0.5, 0], True)],
        ['For the standard deviation divide by the number of samples, not by one less.',
         'Below means strictly below. The units also count a sample exactly at the line. Here a flat signal would then be one long event, because its threshold is its own value.',
         'If two samples of an event are equally low, index is the earlier one.',
         'An event that is still running at the last sample counts too.',
         'An empty list, or a multiplier or sample rate of 0 or less, must raise ValueError.'],
        ['Do the small example by hand: 12 samples of 0 and three of -10. The mean is -2, the standard deviation is 4, and the threshold is -6.',
         'Standard deviation: subtract the mean from every sample, square the differences, average the squares, then take ** 0.5.',
         'Collect the positions of the current dip in a list called run. When the signal comes back up and run is not empty, the event is complete: append it to events and start again with run = []. Do the same once more after the loop.'],
        [dict(code='events = []\nevents.append({"index": 4, "amplitude": -9.5})\nprint(events[0]["amplitude"])',
              text='A list can hold dictionaries. events[0] is the first one, and the key in square brackets reads one of its entries.'),
         dict(code='dip = [-7, -12, -12, -5]\nprint(min(dip), dip.index(min(dip)))',
              text='.index gives the first position of a value in a list. The lowest value here is -12, and it first stands at position 1 of dip. Add the position where the dip starts, and you have its place in the recording.')],
        ['code-loops-spike-counting', 'code-feature-extraction'],
        dict(question='Your detector found four events, but the trace shows five dips. Why does the one at 58.5 ms slip through?',
             answer='It reaches -62.0 µV, and the threshold lies at -63.8 µV. The spikes themselves push it down there. They are so large that they raise the standard deviation to 17.0 µV. Without the samples of the five dips it would be about 6 µV. So the larger the spikes, the lower the threshold sinks, and a smaller spike stays above it.'),
        ['The recording is made up. No electrode was in a brain.',
         'An event is a group of samples below a line. That does not prove a spike, and it does not say which neuron it came from.',
         'At 2,000 samples per second the events are only 1 or 2 samples wide. Spike recordings often use about 30,000 samples per second, so these widths say little about the shape of a spike.'],
        dict(result='The threshold came out at -63.8 µV and the function found 4 events, each 1 or 2 samples wide. The trace shows 5 dips, so one was missed. It reaches -62.0 µV.',
             limitation='The threshold depends on the very spikes it should find, because they raise the standard deviation. And an event is only a dip below a line. It does not say which cell fired.',
             next='Estimate the noise from the median instead and compare the two lists of events. Then halve all dips and look which events disappear first.'),
        [stats_source, *median_sources],
        'A teaching sequence of 240 samples written for this course. No person, animal or device was recorded.',
        dict(kind='signal', samples=m2['samples'], sampleRateHz=2000, units='µV', note='240 made-up samples at 2,000 samples per second. Your detector will mark the events.'),
        'neural-signal-viewer',
        'Estimate the noise with a median. Drop the minus signs first: take abs(x) of every sample. Then find the median of these values, the one in the middle when they are sorted. After import statistics, statistics.median(values) gives it. Divide it by 0.6745, which turns it into a standard deviation if the noise is bell-shaped. A few large spikes hardly move a median, so the noise comes out at 6.2 µV. Set the threshold at -3.5 times this noise, counted from 0 and not from the mean. That is -21.8 µV, and all five spikes are found. Quiroga and colleagues proposed this kind of threshold in 2004. To try it, copy the inputs of case 1 into the editor, write a second function below the first one, and print its result with Run.')

    ramp = signal(2, offset=4, drift=0.16)
    add('noise-smoother', 'Drift Remover', remove_baseline,
        'Estimate the slow drift under a signal with a moving average, and subtract it.',
        'How wide should the averaging window be if the drift has to go but the pulses should stay?',
        'Many recordings slowly rise or sink while the interesting signal rides on top. One fixed threshold then fits the start but not the end. '
        'Write remove_baseline(samples, window). For every position, average the current sample and up to window - 1 samples before it. '
        'This average is the baseline. The residual is what remains: the sample minus its baseline. Never use a later sample, because a '
        'device that works live has not measured it yet.',
        ['Refuse an empty list, and a window that is not a whole number of 1 or more.',
         'For every position take the current sample and up to window - 1 samples before it.',
         'Average them. That is the baseline at this position.',
         'Subtract the baseline from the sample. That is the residual.'],
        [['baseline', 'list with one average per sample'],
         ['residual', 'list of the same length: sample minus baseline']],
        '    # 1. No samples, or a window that is no whole number\n'
        '    #    of 1 or more: raise ValueError("...")\n'
        '    # 2. For every position take the current sample and up\n'
        '    #    to window - 1 samples before it.\n'
        '    # 3. Their average is the baseline at this position.\n'
        '    # 4. residual = sample - baseline\n'
        '    baseline = []\n'
        '    residual = []\n'
        '    return {"baseline": baseline, "residual": residual}\n',
        [[1, 2, 3, 10, 5], 3],
        [check(remove_baseline, 'Drift and two pulses, window 5', [ramp, 5]),
         check(remove_baseline, 'The same signal, window 1', [ramp, 1]),
         check(remove_baseline, 'The same signal, window 15', [ramp, 15]),
         check(remove_baseline, 'The first sample has nothing before it', [[2, 4, 6], 2]),
         check(remove_baseline, 'A window longer than the recording', [[2, 4, 6], 10]),
         check(remove_baseline, 'A later sample must not change earlier results', [[2, 4, 600], 2]),
         check(remove_baseline, 'A window of 0', [[2, 4], 0], True),
         check(remove_baseline, 'True is not a window', [[2, 4], True], True),
         check(remove_baseline, 'A negative window', [[2, 4], -1], True),
         check(remove_baseline, 'A window of two and a half samples', [[2, 4, 6], 2.5], True),
         check(remove_baseline, 'An empty list is not a recording', [[], 3], True)],
        ['At the start fewer samples are available. Average only those, and do not fill up with zeros.',
         'The current sample is part of its own average. So a pulse pulls the baseline along and comes out smaller.',
         'Fast noise stays. The function is made for slow changes.',
         'An empty list must raise ValueError. So must a window that is not a whole number of 1 or more. In Python True counts as 1, and type(window) is int tells the two apart.'],
        ['Do the small example by hand: [1, 2, 3, 10, 5] with window 3. At position 3 the average of 2, 3 and 10 is 5, so 5 remains of the 10.',
         'The samples for position i are samples[max(0, i - window + 1):i + 1]. max(0, ...) keeps the start from slipping below the first sample.',
         'Inside the loop: take this slice, divide its sum by its length, append the result to baseline, and append samples[i] minus the result to residual.'],
        [dict(code='samples = [7, 4, 9, 2, 6]\nprint(samples[1:4])',
              text='samples[1:4] is a slice: a new list with the positions 1, 2 and 3. The end position itself is left out.')],
        ['code-noise-smoothing'],
        dict(question='Compare the three windows in the table. Why does the widest one keep the pulses best, and what does that cost?',
             answer='Every pulse was drawn 18 µV deep. In a wide window one pulse is a small part of the average, so the baseline follows it less. About 14 µV of the pulse remain with window 15, but only about 11 µV with window 5. The cost is lag. A wide average trails the drift by several samples, so 1.1 µV of drift are left at the end instead of 0.3 µV. Window 1 is no choice at all. Every sample is its own average, and nothing remains.'),
        ['The signal is made up: a straight slope, a small wave and two pulses.',
         'Real drift is rarely a straight line. A window that fits here can fail on a real recording.',
         'Subtracting a baseline does not remove fast noise, and it does not prove that the rest is a neural signal.'],
        dict(result='With window 5 only 0.3 µV of drift remain at the end. But the pulses shrink from 18 to about 11 µV, and a false bump of 7.4 µV follows each of them.',
             limitation='The moving average cannot tell drift from signal, so it takes away a part of every pulse. With window 1 nothing is left at all. A small residual is therefore not a sign of a good result.',
             next='Compare the windows 5, 15 and 30 on the same signal. For each, note the depth of the pulses and the drift that is left. Choose one, then test it on a signal with a steeper slope.'),
        [filter_source, drift_source],
        'Computed for this course from a formula: a straight slope, a small sine wave and two pulses. No person, animal or device was recorded.',
        dict(kind='signal', samples=ramp, sampleRateHz=1000, units='µV', note='64 made-up samples. The signal climbs by 0.16 µV per sample, and two pulses of 18 µV point down.'), 'spike-detector')

    train = [[4, 1], [3, 1], [5, 2], [1, 4], [1, 3], [2, 5]]
    labels = [-1, -1, -1, 1, 1, 1]
    heldout = [[4, 2], [2, 4], [3, 3], [5, 1]]
    add('leftright-decoder', 'Weighted Linear Decoder', fit_decoder,
        'Fit a straight-line decoder to labeled examples, then test it on points it has not seen.',
        'Can a line fitted to six labeled points sort four new points correctly?',
        'Every row holds the features of one trial, for example the spike counts of two channels. The label says which direction the trial '
        'belongs to. Here the labels are the numbers -1 and +1, where the units say left and right. Write fit_decoder(train_x, train_y, test_x). '
        'Average the training rows of each label. These two averages are called centroids, the middle of each group. The weights point from the '
        '-1 centroid to the +1 centroid, and the bias puts the line halfway between them. Then give every row a score and a prediction.',
        ['Refuse training data with only one of the two labels, and rows of different length.',
         'Average the +1 rows and the -1 rows, feature by feature. These are the two centroids.',
         'Weights: +1 centroid minus -1 centroid. The bias follows from the sums of squares of both.',
         'Score every row: weights times features, added up, plus bias.',
         'Predict +1 if the score is above 0, otherwise -1.'],
        [['weights', 'one number per feature: +1 centroid minus -1 centroid'],
         ['bias', '-0.5 * (sum of squares of the +1 centroid - sum of squares of the -1 centroid)'],
         ['train_predictions', '-1 or +1 for every training row'],
         ['test_predictions', '-1 or +1 for every held-out row']],
        '    # 1. Only one label, or rows of different length:\n'
        '    #    raise ValueError("...")\n'
        '    # 2. Average the +1 rows and the -1 rows, feature by\n'
        '    #    feature. These are the two centroids.\n'
        '    # 3. weights = centroid(+1) - centroid(-1)\n'
        '    #    bias = -0.5 * (sum of squares of centroid(+1)\n'
        '    #                   - sum of squares of centroid(-1))\n'
        '    # 4. score = sum of weight * feature, plus bias\n'
        '    # 5. +1 if the score is above 0, otherwise -1.\n'
        '    return {\n'
        '        "weights": [],\n'
        '        "bias": 0.0,\n'
        '        "train_predictions": [],\n'
        '        "test_predictions": [],\n'
        '    }\n',
        [[[4, 1], [2, 1], [1, 3], [1, 5]], [-1, -1, 1, 1], [[3, 2], [1, 2]]],
        [check(fit_decoder, 'Six training points, four held-out points', [train, labels, heldout]),
         check(fit_decoder, 'One feature: only the bias puts the line in the right place', [[[11], [13]], [-1, 1], [[10], [12], [14]]]),
         check(fit_decoder, 'Two rows of one label, one of the other', [[[0, 0], [2, 0], [10, 0]], [-1, -1, 1], [[5, 0], [6, 0]]]),
         check(fit_decoder, 'Three features, labels the other way round', [[[0, 0, 0], [2, 2, 2]], [1, -1], [[1, 1, 1], [2, 2, 2]]]),
         check(fit_decoder, 'No held-out rows', [[[0], [2]], [-1, 1], []]),
         check(fit_decoder, 'Only one label in training', [[[0], [2]], [1, 1], [[1]]], True),
         check(fit_decoder, 'Only the label -1 in training', [[[0], [2]], [-1, -1], [[1]]], True),
         check(fit_decoder, 'A held-out row with one feature too many', [[[0], [2]], [-1, 1], [[1, 2]]], True),
         check(fit_decoder, 'A training row with one feature too few', [[[0, 1], [2]], [-1, 1], []], True)],
        ['The rule for ties is the one from the units. Only a score above 0 gives +1, so a score of exactly 0 gives -1.',
         'Multiplying weights and features pair by pair and adding everything up is called a dot product.',
         'The function never sees the labels of the held-out rows. The page compares them after the check.',
         'Rows can have one, two or more features, but all rows equally many. test_x may be empty.',
         'If one of the two labels is missing in training, or a row has a different length, raise ValueError.'],
        ['In the small example the -1 rows are [4, 1] and [2, 1]. Their average is [3, 1]. The +1 rows average to [1, 4]. So the weights are [1 - 3, 4 - 1], which is [-2, 3].',
         'Write a helper centroid(rows) first. For every feature j it adds up row[j] over all rows and divides by the number of rows.',
         'Write a second helper predict(row, weights, bias). It goes through zip(weights, row), adds up w * x, adds the bias, and returns 1 if the score is above 0, otherwise -1. Call it for every row of train_x and test_x.'],
        [dict(code='rows = [[4, 1], [2, 1]]\nprint([row[0] for row in rows])',
              text='A list built in one line: take row[0] from every row in rows. Here that gives the first feature of every trial.')],
        ['code-simple-bci-decoder', 'code-weighted-linear-decoder'],
        dict(question='All four held-out points come out right. Look at the score of point C. How much is this 4 of 4 worth?',
             answer='Not much. Point C at (3, 3) lies exactly on the line, so its score is 0. The rule for ties sends it to -1, and -1 happens to be its label. With the opposite rule it would be 3 of 4. And even a clean 4 of 4 fits a decoder that is right only 40% of the time. Four points are too few to judge a decoder.'),
        ['The points are made up. They are not measurements from a brain.',
         '4 of 4 is no accuracy to expect from a real decoder. Four points are far too few, and one of them lies exactly on the line.',
         'The rule looks only at the two averages, not at the spread of each feature. A feature with large numbers can drown out a better one.',
         'Whoever changes the decoder after seeing these four labels needs new held-out points.'],
        dict(result='The weights are -2.67 and 2.67 and the bias is 0, so the line runs where both features are equal. All 6 training points and all 4 held-out points are right.',
             limitation='The point (3, 3) lies exactly on the line, so only the rule for ties makes it right. Four of four still fits a decoder that is right only 40% of the time.',
             next='Collect many more held-out points and look at their labels only once. Count the errors for each label separately, and count points on the line as a group of their own.'),
        [decoder_source, split_source],
        'Six training points and four held-out points written for this course. No person, animal or device was recorded.',
        dict(kind='decoder', train=train, trainLabels=labels, test=heldout, testLabels=[-1, 1, -1, -1], units='synthetic feature counts'), 'noise-smoother')

    targets = [0.0] * 5 + [1.0] * 55 + [-0.5] * 50
    add('cursor-simulator', 'Cursor Simulator + Latency', control_cursor,
        'Simulate a cursor that steers by an old picture of itself, and measure what the delay does.',
        'What do 80 or 150 ms of delay do to a cursor that steers by what it sees?',
        'A cursor should follow a target that jumps from 0 to 1 and later to -0.5. At every step the controller looks at the cursor, but the '
        'picture it gets is a few steps old. Write control_cursor(targets, gain, delay_steps, max_speed, dt). The cursor starts at 0. '
        'At step t, take the position from delay_steps steps earlier, or the first one if there is none that old. The velocity is gain times '
        'the distance from this old position to targets[t], limited to max_speed in both directions. Then move the cursor by velocity times dt.',
        ['Refuse a negative gain or delay, and a max_speed or dt of 0 or less.',
         'At every step t, look up the old position from delay_steps steps earlier.',
         'Velocity: gain times the distance from the old position to the target, limited to max_speed in both directions.',
         'Store the velocity in commands, and the new position in positions: last position plus velocity times dt.'],
        [['positions', 'the start 0.0 and the position after every step, so one value more than targets'],
         ['commands', 'the limited velocity of every step']],
        '    # 1. A negative gain or delay, or max_speed or dt of\n'
        '    #    0 or less: raise ValueError("...")\n'
        '    # 2. For every step t look up the old position:\n'
        '    #    positions[max(0, t - delay_steps)]\n'
        '    # 3. velocity = gain * (targets[t] - old position),\n'
        '    #    limited to the range -max_speed to max_speed.\n'
        '    # 4. Append the velocity to commands, and the last\n'
        '    #    position + velocity * dt to positions.\n'
        '    positions = [0.0]\n'
        '    commands = []\n'
        '    return {"positions": positions, "commands": commands}\n',
        [[1, 1, 1, 1], 5, 1, 4, 0.1],
        [check(control_cursor, '80 ms delay', [targets, 8, 8, 4, 0.01]),
         check(control_cursor, 'No delay', [targets, 8, 0, 4, 0.01]),
         check(control_cursor, '150 ms delay', [targets, 8, 15, 4, 0.01]),
         check(control_cursor, 'The speed limit holds in both directions', [[2, -2, 2], 10, 0, 1, 0.1]),
         check(control_cursor, 'With gain 0 the cursor stays at 0', [[1, 1], 0, 0, 4, 0.01]),
         check(control_cursor, 'No targets', [[], 8, 0, 4, 0.01]),
         check(control_cursor, 'A negative delay', [[1], 8, -1, 4, 0.01], True),
         check(control_cursor, 'A negative gain', [[1], -1, 0, 4, 0.01], True),
         check(control_cursor, 'A speed limit of 0', [[1], 8, 0, 0, 0.01], True),
         check(control_cursor, 'A time step of 0', [[1], 8, 0, 4, 0], True)],
        ['With dt = 0.01 s, a delay of 8 steps is 80 ms and 15 steps are 150 ms.',
         'Compare the target with the old position, but move on from the newest one.',
         'Positions are in cursor units, velocities in cursor units per second.',
         'With an empty list of targets, positions is [0.0] and commands is empty.',
         'A negative gain or delay, or a max_speed or dt of 0 or less, must raise ValueError.'],
        ['Do the small example by hand: gain 5, one step of delay, at most 4 units per second, dt 0.1. The first two velocities are both 4, because at step 1 the controller still sees the cursor at 0.',
         'velocity = max(-max_speed, min(max_speed, gain * (targets[t] - old))) limits it in both directions.',
         'Loop over range(len(targets)). Inside: look up old, work out the velocity, append it to commands, then append positions[-1] + velocity * dt to positions.'],
        [dict(code='positions = [0.0, 0.4, 0.8]\nprint(positions[-1])',
              text='The index -1 reads the last entry of a list, however long the list is.')],
        ['code-cursor-step'],
        dict(question='Gain, speed limit and target are the same in all three runs. Why do only the two delayed cursors shoot past the target?',
             answer='They steer by where they were, not by where they are. When a delayed cursor reaches the target, the picture still shows it 80 or 150 ms further back, so it keeps pushing. With 80 ms it goes 9% too far at the first jump, with 150 ms 37%. A lower gain helps: with gain 4 instead of 8 the 150 ms cursor overshoots by 13%. Marathe and Taylor tested this in 2015 with people who steered a disturbed cursor. A delay often cost them about ten times its own length, and a slower cursor could reach the target sooner.'),
        ['No person steered this cursor, and no brain signal was involved. The controller is one line of arithmetic.',
         'People can learn to steer with a delay, at least in part. This model cannot.',
         'The delays of 80 and 150 ms are teaching values, not limits for safe use.'],
        dict(result='At the first jump the cursor goes 9% too far with 80 ms of delay and 37% with 150 ms. Without a delay it does not overshoot. With 150 ms it has not settled when the target jumps again.',
             limitation='The controller always reacts in the same way. A person can notice the delay, slow down and look ahead. The model also has no noise and no inertia.',
             next='Keep the delay of 150 ms and lower the gain from 8 to 4. If the overshoot drops a lot while the cursor still arrives in time, the gain has to be chosen to fit the delay.'),
        delay_sources,
        'Computed for this course with the rule in the task. The target sequence and the delays are teaching values.',
        dict(kind='cursor', targets=targets, dt=0.01, units='cursor units'), 'leftright-decoder')

    pipeline = pipeline_input()
    add('closed-loop-capstone', 'Closed-Loop BCI Capstone', run_pipeline,
        'Connect four functions into one pipeline, from raw channels to a cursor that gets no new target when the decoder is not sure.',
        'What should the cursor do when a trial gives no clear answer?',
        'Now your pieces work together. Write run_pipeline(data). data is a dictionary with training trials, their labels, test trials and all '
        'settings. Every trial has two channels. For each channel, remove the drift and then detect the dips. The number of events is one '
        'feature, so a trial becomes two numbers. Fit the decoder to the training trials only and let it predict the test trials.\n\n'
        'Then add the third answer you know from the capstone unit. Work out the score of every test trial. If it lies inside the margin or '
        'exactly on its edge, the evidence is too weak, and the prediction becomes 0. A prediction of -1 or +1 is the new target of the '
        'cursor for hold_steps steps. After a 0 the old target stays for hold_steps steps. The cursor may finish its old move, but it does not start a new one. '
        '(In the capstone unit it stood still at once. For a cursor both are safe. A wheelchair would have to stop.) '
        'Let the cursor follow, and return every result on the way.',
        ['Refuse a hold_steps below 1, and trials that do not have two channels.',
         'Turn every trial into two event counts: remove the drift, then detect the dips.',
         'Fit the decoder to the training trials and predict the test trials.',
         'Work out the score of every test trial. Inside the margin or on its edge, the prediction becomes 0.',
         'Every -1 or +1 is the new target for hold_steps steps. After a 0 the old target stays. Let the cursor follow.'],
        [['train_features', 'two event counts for every training trial'],
         ['test_features', 'two event counts for every test trial'],
         ['weights', 'from fit_decoder'],
         ['bias', 'from fit_decoder'],
         ['predictions', '-1, 0 or +1 for every test trial. 0 means unsure'],
         ['targets', 'the target of every step. It is 0 until the first -1 or +1'],
         ['positions', 'from control_cursor'],
         ['commands', 'from control_cursor']],
        '    # 1. hold_steps below 1, or a trial without exactly\n'
        '    #    two channels: raise ValueError("...")\n'
        '    # 2. Features: for every channel call remove_baseline,\n'
        '    #    then detect_runs on the residual. Count the events.\n'
        '    # 3. fit_decoder with the training features and labels\n'
        '    #    gives the predictions for the test trials.\n'
        '    # 4. score = sum of weight * feature, plus bias.\n'
        '    #    abs(score) <= data["margin"]: the prediction is 0.\n'
        '    # 5. A new target for every -1 or +1. After a 0 the\n'
        '    #    old one stays. control_cursor follows the targets.\n'
        '    return {\n'
        '        "train_features": [],\n'
        '        "test_features": [],\n'
        '        "weights": [],\n'
        '        "bias": 0.0,\n'
        '        "predictions": [],\n'
        '        "targets": [],\n'
        '        "positions": [0.0],\n'
        '        "commands": [],\n'
        '    }\n',
        [small_session([(1, 2), (2, 2), (2, 1)])],
        [check(run_pipeline, 'Session 1: 80 ms delay', [pipeline]),
         check(run_pipeline, 'Session 2: three times the drift, no delay', [pipeline_input(drift=0.25, delay=0)]),
         check(run_pipeline, 'Session 3: no spikes in any test trial', [pipeline_input(weak_test=True)]),
         check(run_pipeline, 'Small session: scores on the edge of the margin', [small_session([(2, 0), (2, 1), (1, 2), (0, 2)], margin=1)]),
         check(run_pipeline, 'Small session: the bias is not 0', [small_session([(0, 1), (1, 0), (2, 0)], train_trials=[small_trial((0, 0)), small_trial((2, 1))])]),
         check(run_pipeline, 'Small session: the first channel is dead', [small_session([(0, 1), (0, 2), (0, 1)])]),
         check(run_pipeline, 'Only one label in training', [small_session([(1, 2)], train_labels=[1, 1])], True),
         check(run_pipeline, 'A test trial with only one channel', [small_session([(1,)])], True),
         check(run_pipeline, 'Every trial has three channels', [small_session([(1, 2, 0)], train_trials=[small_trial((1, 2, 0)), small_trial((2, 1, 0))])], True),
         check(run_pipeline, 'A hold_steps of 0', [small_session([(1, 2)], hold_steps=0)], True),
         check(run_pipeline, 'A negative hold_steps', [small_session([(1, 2)], hold_steps=-1)], True)],
        ['The trials are in data under train_trials, train_labels and test_trials. The settings are window, multiplier, sample_rate_hz, margin, hold_steps, gain, delay_steps, max_speed and dt.',
         'A score is weights times features, added up, plus the bias. fit_decoder gives you the weights and the bias, but not the scores.',
         'The cursor starts at 0. If the very first trial is unsure, 0 is also the target.',
         'The labels of the test trials are not in data. So the function cannot use them, not even by accident.',
         'Use the four functions exactly as in their own projects. The buttons above the editor insert your versions.',
         'If hold_steps is below 1, or a trial does not have two channels, raise ValueError. fit_decoder already refuses a missing label.'],
        ['Insert your four functions first. run_pipeline then only has to call them one after the other.',
         'Write a helper features(trials, data). For every channel of every trial: residual = remove_baseline(channel, data["window"])["residual"], and the count is len(detect_runs(residual, data["multiplier"], data["sample_rate_hz"])["events"]).',
         'Start with target = 0.0 and go through zip(test_features, test_predictions). Work out the score of the row. If abs(score) <= data["margin"], the prediction is 0 and target stays as it is. Otherwise target = float(prediction). In both cases add [target] * data["hold_steps"] to the targets. [1.0] * 3 is [1.0, 1.0, 1.0].'],
        [dict(code='data = {"window": 5, "gain": 8}\nprint(data["window"] + 1)',
              text='All settings arrive in one dictionary. data["window"] reads one of them.')],
        ['noise-smoother', 'spike-detector', 'leftright-decoder', 'cursor-simulator'],
        dict(question='In session 3 no test trial has a spike. In the last small session the first channel is dead. The margin catches only one of these two faults. Which one, and why?',
             answer='It catches session 3. Without spikes only the bias is left of a score. Here the bias is 0, and 0 always lies inside the margin. So the cursor never leaves the middle. With only two answers, the rule for ties would have sent it to -1, although nobody asked for that. The dead channel is worse. Its count is always 0, so every score leans to +1 and lies outside the margin. The chain is sure, and it says +1 every time. A margin protects against weak evidence, not against false evidence. A dead channel needs a check of its own.'),
        ['All trials are made up, and a smooth wave stands in for the noise. With the multiplier of 1.5 used here, real noise would cross the line again and again. A silent channel would then report events, and the cursor would move in session 3.',
         'The trials were fixed before the cursor moved. Nobody saw it and steered against it, so the loop through a person’s eyes is still open.',
         'Four test trials cannot show how well a decoder works.',
         'The margin was given and never tested. How wide it should be depends on what a wrong move costs.',
         'The threshold uses a whole trial at once. So only the cursor part runs step by step, and the detection could not run live like this.',
         'This is a learning exercise, not a medical device.'],
        dict(result='In session 1 the chain gets 3 of 4 test trials right and is unsure once. Trial 3 has two events on each channel, so its score is 0 and the old target stays.',
             limitation='The margin catches weak evidence, not false evidence. With a dead channel the chain said +1 three times out of three. There are only four full test trials, and they come from a formula.',
             next='Add a check that stops the chain when a channel stays flat. Then test it on new sessions with weaker pulses, and count wrong moves and unsure trials separately.'),
        [stats_source, filter_source, decoder_source, split_source, delay_sources[0]],
        'Computed for this course from a formula: slope, small sine wave and pulses for every channel. No person, animal or device was recorded.',
        dict(kind='pipeline', example=pipeline, testLabels=[-1, 1, -1, 1], units='µV samples → event counts → cursor units'), 'cursor-simulator')

    for project in projects:
        if project['id'] == 'spike-detector':
            project['revision'] = 3
        value = canonical_inputs(project['checks']['cases'][0]['args'])
        project['inputSha256'] = hashlib.sha256(value.encode()).hexdigest()
    return dict(version=1, status='Written and checked by the author; independent engineering review pending', projects=projects)


def canonical_inputs(value):
    """Stable across numeric spelling and JSON's normalization of signed zero."""
    if value is None:
        return 'null'
    if type(value) is bool:
        return 'true' if value else 'false'
    if type(value) in (int, float):
        return 'n' + struct.pack('>d', 0.0 if value == 0 else float(value)).hex()
    if isinstance(value, list):
        return '[' + ','.join(canonical_inputs(v) for v in value) + ']'
    if isinstance(value, dict):
        return '{' + ','.join(json.dumps(k, ensure_ascii=False) + ':' + canonical_inputs(value[k]) for k in sorted(value)) + '}'
    return json.dumps(value, ensure_ascii=False)


def equivalent(a, b):
    """Exact structure and values, allowing last-digit float differences from Python's summation implementation."""
    if type(a) is not type(b):
        return False
    if isinstance(a, float):
        return math.isclose(a, b, rel_tol=1e-9, abs_tol=1e-12)
    if isinstance(a, list):
        return len(a) == len(b) and all(equivalent(x, y) for x, y in zip(a, b))
    if isinstance(a, dict):
        return a.keys() == b.keys() and all(equivalent(a[k], b[k]) for k in a)
    return a == b


if __name__ == '__main__':
    result = json.dumps(build(), ensure_ascii=False, indent=2) + '\n'
    target = ROOT / 'data/neuro-projects.json'
    if '--check' in sys.argv:
        current = target.read_text() if target.exists() else ''
        if current != result and not equivalent(json.loads(current or 'null'), json.loads(result)):
            sys.exit('Project collection is stale; run python3 scripts/build-neuro-projects.py')
    else:
        target.write_text(result)
    data = json.loads(result)
    print('Neuro projects:', len(data['projects']), 'projects,', sum(len(p['checks']['cases']) for p in data['projects']), 'behavior cases; engineering review pending.')
