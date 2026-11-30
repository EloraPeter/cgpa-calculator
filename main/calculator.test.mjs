import assert from 'node:assert/strict';
import { getCumulativeStats, getGradePoint, getSemesterStats } from './calculator-core.js';

assert.equal(getGradePoint(5, 'A'), 5);
assert.equal(getGradePoint(4, 'F'), 0);
assert.equal(getGradePoint(4, 'E'), null);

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
