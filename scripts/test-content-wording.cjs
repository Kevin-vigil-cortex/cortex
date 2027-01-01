'use strict';
// Corrections that apply across the content files: terms for people that the clinical cases no longer use,
// and source links that stopped opening.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

const read = name => fs.readFileSync('data/' + name, 'utf8');
const files = fs.readdirSync('data').filter(name => name.endsWith('.json'));
const banks = new Set(JSON.parse(read('index.json')).map(row => row.key + '.json'));

test('the corrected terms for people stay out of the clinical cases', () => {
  const people =
    '(?:(?:wo)?m[ae]n|boy|girl|child(?:ren)?|teen(?:ager)?|adolescent|adult|patient|person|male|female)s?|people';
  const terms = [
    /faggot/i,
    /\b(?:IV|intravenous|injection)[ -]drug (?:ab)?users?\b/i,
    /\bcocaine (?:ab)?users?\b/i,
    new RegExp(`\\balcoholics\\b|\\balcoholic (?:${people})\\b`, 'i'),
    /\bwho (?:is|are) alcoholic\b|\ban? (?:[\w-]+ )?alcoholic(?: is| with| who|[.,;])/i,
    /\bcrippl(?:ed|ing)\b/i,
    /\bcaucasian\b/i,
    /\bfemale, forty\b/i,
  ];
  assert.equal(banks.size, 26);
  const found = [];
  for (const name of ['index.json', ...banks])
    for (const term of terms) {
      const at = read(name).search(term);
      if (at >= 0) found.push(name + ': ' + read(name).slice(Math.max(0, at - 40), at + 60));
    }
  // An exam may call the abdomen or the body habitus obese, but not the person.
  for (const name of ['index.json', ...banks])
    for (const part of read(name).split(/[.;"]/))
      if (/\bobese\b/i.test(part) && !/abdomen|body habitus/i.test(part)) found.push(name + ': ' + part.trim());
  // Headlines name the person instead of the condition.
  for (const { id, title, diagnosis } of JSON.parse(read('index.json')))
    for (const text of [title, diagnosis])
      if (/\b(?:diabetic|cirrhotic|drinker)(?=$| (?:with|suddenly)\b)/i.test(text)) found.push(id + ': ' + text);
  assert.deepEqual(found, []);
});

test('source links that no longer open stay replaced', () => {
  const gone = [
    'openstax.org/books/college-algebra-2e/pages/9-1-systems-of-linear-equations-two-variables',
    'openstax.org/books/organic-chemistry/pages/6-3-radical-reactions',
    'openstax.org/books/organic-chemistry/pages/6-6-using-curved-arrows-in-polar-reaction-mechanisms',
    'openstax.org/books/prealgebra-2e/pages/3-5-solve-uniform-motion-applications',
    'openstax.org/books/prealgebra-2e/pages/5-4-decimals-and-fractions',
    'prd1.mayocliniclabs.com',
    'www.amstat.org/asa/files/pdfs/p-valuestatement.pdf',
    'www.cdc.gov/infectioncontrol/guidelines/index.html',
  ];
  for (const name of files)
    assert.deepEqual(
      gone.filter(link => read(name).includes(link)),
      [],
      name
    );
});

test('MCAT practice is described as exam-style, not as the test maker’s own', () => {
  // The changelog keeps the wording of its day.
  for (const name of fs.readdirSync('.').filter(name => /\.(html|js)$/.test(name) && name !== 'changelog.js'))
    assert.doesNotMatch(fs.readFileSync(name, 'utf8'), /AAMC[- ]style/i, name);
});

test('the footer on every page asks readers to use their own discretion', () => {
  const app = fs.readFileSync('app.js', 'utf8'),
    notice = app.match(/<p class="sf-discretion">([^<]+)<\/p>/)?.[1] || '';
  assert.match(notice, /your own discretion/);
  assert.match(notice, /not yet been reviewed by independent clinicians/);
  assert.match(notice, /Nothing here is medical advice/);
});
