import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { getAcademicYearTerm, getCumulativeStats, getGradePoint, getSemesterStats } from './calculator-core.js';

const appSource = readFileSync(new URL('./app.js', import.meta.url), 'utf8');

assert.equal(getGradePoint(5, 'A'), 5);
assert.equal(getGradePoint(4, 'F'), 0);
assert.equal(getGradePoint(4, 'E'), null);
assert.deepEqual(getAcademicYearTerm(0, 2), { year: 1, semester: 1 });
assert.deepEqual(getAcademicYearTerm(2, 2), { year: 2, semester: 1 });
assert.deepEqual(getAcademicYearTerm(5, 3), { year: 2, semester: 3 });
assert.deepEqual(getAcademicYearTerm(3, 4), { year: 1, semester: 4 });
assert.ok(appSource.includes('data-year="${escapeHtml(semester.year)}"'), 'semester cards preserve the academic year when reading the form');
assert.ok(appSource.includes('data-term="${escapeHtml(semester.number)}"'), 'semester cards preserve their term number when reading the form');
assert.ok(appSource.includes('year: Number(card.dataset.year),'), 'form state reads the semester year from its rendered card');
assert.ok(appSource.includes('number: Number(card.dataset.term),'), 'form state reads the term number from its rendered card');

const weighted = getSemesterStats([
    { credits: 3, grade: 'A' },
    { credits: 1, grade: 'F' },
    { credits: 40, grade: 'A' },
    { credits: 3, grade: '' }
], 5);
assert.equal(weighted.gpa, 3.75);

const cumulative = getCumulativeStats([
    { courses: [{ credits: 3, grade: 'A' }, { credits: 1, grade: 'F' }] },
    { courses: [{ credits: 2, grade: 'A' }] }
], 5);
assert.equal(cumulative.cgpa, 4.166666666666667);
assert.equal(cumulative.credits, 6);

console.log('CGPA calculation checks passed.');
