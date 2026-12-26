import test from 'node:test';
import assert from 'node:assert/strict';
import { holidayName } from '../js/holidays.js';
import {
  countWorkdays, formatChange, formatLong, formatShort, fromSerial, monthWeeks, toSerial, weekNumber,
} from '../js/calendar.js';

const days = (weeks) =>
  weeks.map((week) => week.map((serial) => (serial === null ? 0 : fromSerial(serial).day)));

test('grudzień 2026 zaczyna się we wtorek', () => {
  const weeks = days(monthWeeks(2026, 11, 1));
  assert.deepEqual(weeks[0], [0, 1, 2, 3, 4, 5, 6]);
  assert.deepEqual(weeks.at(-1), [28, 29, 30, 31, 0, 0, 0]);
});

test('miesiąc 12 to styczeń następnego roku', () => {
  const weeks = monthWeeks(2026, 12, 1);
  assert.deepEqual(weeks, monthWeeks(2027, 0, 1));
  assert.deepEqual(days(weeks)[0], [0, 0, 0, 0, 1, 2, 3]);
});

test('luty ma 29 dni tylko w roku przestępnym', () => {
  const count = (year) => days(monthWeeks(year, 1, 1)).flat().filter(Boolean).length;
  assert.equal(count(2028), 29);
  assert.equal(count(2027), 28);
});

test('tydzień może zaczynać się w niedzielę', () => {
  assert.deepEqual(days(monthWeeks(2026, 11, 0))[0], [0, 0, 1, 2, 3, 4, 5]);
});

test('numery dni są ciągłe przy zmianie czasu', () => {
  assert.equal(toSerial(2026, 2, 30) - toSerial(2026, 2, 29), 1);
});

test('formatowanie długości i zmiany', () => {
  const minute = 60_000;
  assert.equal(formatShort(485 * minute), '8:05');
  assert.equal(formatShort(479.6 * minute), '8:00');
  assert.equal(formatLong(474 * minute), '7 h 54 min');
  assert.equal(formatChange(98_000), '+1 min 38 s');
  assert.equal(formatChange(-38_000), '−38 s');
  assert.equal(formatChange(0), '0 s');
});

test('numery tygodni ISO na przełomie lat', () => {
  const numbers = (year, month, start = 1) => monthWeeks(year, month, start).map(weekNumber);
  assert.deepEqual(numbers(2026, 11), [49, 50, 51, 52, 53]);
  assert.deepEqual(numbers(2027, 0), [53, 1, 2, 3, 4]);
  assert.deepEqual(numbers(2024, 11), [48, 49, 50, 51, 52, 1]);
  assert.deepEqual(numbers(2023, 0), [52, 1, 2, 3, 4, 5]);
  assert.deepEqual(numbers(2026, 11, 0), [49, 50, 51, 52, 53]);
});

test('dni robocze bez weekendów i świąt', () => {
  const count = (year, month) =>
    countWorkdays(monthWeeks(year, month, 1), (serial) => holidayName(fromSerial(serial)));
  assert.equal(count(2026, 11), 21); // 23 dni pon.-pt. bez 24 i 25 grudnia
  assert.equal(count(2027, 0), 19); // 21 dni pon.-pt. bez 1 i 6 stycznia
  assert.equal(count(2027, 4), 19); // 21 dni pon.-pt. bez 3 maja i Bożego Ciała
  assert.equal(countWorkdays(monthWeeks(2026, 11, 1), () => false), 23);
});
