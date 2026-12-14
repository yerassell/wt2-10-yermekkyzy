import test from 'node:test';
import assert from 'node:assert/strict';
import {calculateGPA, gradeFor} from '../lib/calculator.js';

test('two courses: letters and credit-weighted GPA', () => {
    const result = calculateGPA([
        {credits: 2, percentage: 88},
        {credits: 5, percentage: 92},
    ]);
    assert.equal(result.courses[0].letter, 'B+');
    assert.equal(result.courses[0].gpaPoints, 3.33);
    assert.equal(result.courses[1].letter, 'A-');
    assert.equal(result.courses[1].gpaPoints, 3.67);
    assert.equal(result.gpa, 3.57);
    assert.equal(result.totalCredits, 7);
});

test('one course: GPA equals its own points', () => {
    const result = calculateGPA([{credits: 5, percentage: 75}]);
    assert.equal(result.courses[0].letter, 'B-');
    assert.equal(result.courses[0].gpaPoints, 2.67);
    assert.equal(result.gpa, 2.67);
    assert.equal(result.totalCredits, 5);
});

test('every lower boundary maps to the correct letter', () => {
    const cases = [
        [100, 'A', 4.0], [95, 'A', 4.0], [94.99, 'A-', 3.67],
    [90, 'A-', 3.67], [89.99, 'B+', 3.33], [85, 'B+', 3.33],
    [84.99, 'B', 3.0], [80, 'B', 3.0], [75, 'B-', 2.67],
    [70, 'C+', 2.33], [65, 'C', 2.0], [60, 'C-', 1.67],
    [55, 'D+', 1.33], [50, 'D', 1.0], [49.99, 'FX', 0],
    [25, 'FX', 0], [24.99, 'F', 0], [0, 'F', 0],
    ];
    for (const [percentage, letter, points] of cases) {
        const grade = gradeFor(percentage);
        assert.equal(grade.letter, letter, `percentage ${percentage}`);
        assert.equal(grade.gpaPoints, points, `percentage ${percentage}`);
    }
});

test('one course for every letter category', () => {
  const percentages = [97, 92, 87, 82, 77, 72, 67, 62, 57, 52, 30, 10];
  const result = calculateGPA(percentages.map((percentage) => ({credits: 1, percentage})));
  assert.deepEqual(
    result.courses.map((course) => course.letter),
    ['A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'C-', 'D+', 'D', 'FX', 'F'],
  );
  assert.equal(result.gpa, 2.08);
  assert.equal(result.totalCredits, 12);
});

test('credits weight the GPA', () => {
  const result = calculateGPA([
    {credits: 5, percentage: 100}, 
    {credits: 2, percentage: 50}, 
  ]);
  assert.equal(result.gpa, 3.14);
});

test('GPA is rounded to two decimals only at the end', () => {
  const result = calculateGPA([
    {credits: 5, percentage: 92}, 
    {credits: 5, percentage: 88}, 
  ]);
  assert.equal(result.gpa, 3.5);
});

test('invalid input is rejected with clear errors', () => {
  assert.throws(() => calculateGPA([]), TypeError);
  assert.throws(() => calculateGPA([{credits: 0, percentage: 50}]), TypeError);
  assert.throws(() => calculateGPA([{credits: 1, percentage: 101}]), RangeError);
  assert.throws(() => calculateGPA([{credits: 1, percentage: -1}]), RangeError);
  assert.throws(() => gradeFor('90'), TypeError);
  assert.throws(() => gradeFor(Number.NaN), TypeError);
});