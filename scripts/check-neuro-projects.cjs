/* Derive an exact content review queue; this records structure, not reviewer approval. */
const fs = require('node:fs'),
  crypto = require('node:crypto'),
  assert = require('node:assert/strict');
const Core = require('../neuro-project-engine.js');
const read = name => JSON.parse(fs.readFileSync('data/' + name));
const data = read('neuro-projects.json'),
  milestones = read('neuro-milestones.json').milestones;
const course = read('neuro.json'),
  units = course.learningPaths[0].steps.map(step => step.id),
  exercises = new Set(course.neuroCodeLessons.map(lesson => lesson.id));
assert.equal(data.version, 1);
assert.equal(data.projects.length, milestones.length);
assert.equal(new Set(data.projects.map(p => p.id)).size, data.projects.length);
const sha = value => crypto.createHash('sha256').update(value).digest('hex');
const projects = data.projects.map((project, index) => {
  Core.validateProject(project);
  const milestone = milestones[index];
  assert.equal(project.id, milestone.id);
  assert.equal(project.title, milestone.title);
  assert.equal(project.revision, milestone.revision);
  // Old saved runs may lack the teaching parts. A project offered today may not, except for the extension.
  for (const key of Core.TEACHING)
    assert.ok(key === 'extension' || Object.hasOwn(project, key), project.id + ' has no ' + key);
  assert.ok(
    !project.returns.some(([key]) => !project.starter.includes('"' + key + '"')),
    project.id + ': starter keys'
  );
  assert.equal((project.starter.match(/^ {4}# \d\. /gm) || []).length, project.steps.length, project.id + ': steps');
  assert.ok(Math.max(...project.starter.split('\n').map(line => line.length)) <= 62, project.id + ': starter width');
  for (const key of Core.MEMO) assert.ok(Core.memoState(key, project.modelMemo[key]).done, project.id + ' ' + key);
  for (const source of project.buildsOn)
    assert.ok(exercises.has(source) || data.projects.slice(0, index).some(p => p.id === source), source);
  assert.deepEqual(project.prerequisites, milestone.requires);
  assert.ok(milestone.requires.every(id => units.includes(id)));
  assert.equal(project.previousProject, index ? data.projects[index - 1].id : null);
  assert.equal(sha(Core.canonicalInputs(project.checks.cases[0].args)), project.inputSha256);
  return {
    id: project.id,
    revision: project.revision,
    sha256: sha(JSON.stringify(project)),
    inputSha256: project.inputSha256,
    review: project.review,
    provenance: project.provenance,
    sources: project.sources,
    prerequisites: project.prerequisites,
    previousProject: project.previousProject,
    method: project.method,
    rubric: project.rubric,
    function: project.checks.function,
    checks: project.checks.cases.map((c, index) => ({
      index,
      label: c.label,
      outcome: c.raises || 'documented return value',
    })),
    reviewQuestions: [
      'Do the inputs, units, reference method and outputs agree?',
      'Do failure cases expose meaningful mistakes and preserve arguments?',
      'Are biological, statistical and control-system limitations explicit?',
      'Does the written rubric avoid implying professional competence?',
    ],
  };
});
const report = {
  scope:
    'Content structure and exact revisions; independent engineering review and browser acceptance remain separate.',
  counts: { projects: projects.length, behaviorCases: projects.reduce((sum, p) => sum + p.checks.length, 0) },
  projects,
};
console.log(
  JSON.stringify(
    process.argv.includes('--json')
      ? report
      : {
          ...report.counts,
          independentReview: projects.every(p => p.review.status === 'reviewed') ? 'recorded' : 'pending',
        },
    null,
    2
  )
);
