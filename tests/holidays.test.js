import test from 'node:test';
import assert from 'node:assert/strict';
import { easter, holidayName } from '../js/holidays.js';

const name = (text) => {
  const [year, month, day] = text.split('-').map(Number);
  return holidayName({ year, month: month - 1, day });
};

test('data Wielkanocy', () => {
  const dates = ['2024-03-31', '2025-04-20', '2026-04-05', '2027-03-28', '2028-04-16', '2038-04-25'];
  for (const date of dates) {
    assert.equal(new Date(easter(Number(date.slice(0, 4)))).toISOString().slice(0, 10), date);
  }
});

test('święta stałe i ruchome', () => {
  assert.equal(name('2027-01-06'), 'Święto Trzech Króli');
  assert.equal(name('2026-12-24'), 'Wigilia Bożego Narodzenia');
  assert.equal(name('2027-03-28'), 'Wielkanoc');
  assert.equal(name('2027-03-29'), 'Poniedziałek Wielkanocny');
  assert.equal(name('2027-05-16'), 'Zielone Świątki');
  assert.equal(name('2027-05-27'), 'Boże Ciało');
  assert.equal(name('2027-05-02'), undefined);
  assert.equal(name('2026-12-31'), undefined);
});

test('rok ma 14 dni świątecznych', () => {
  let count = 0;
  for (let ms = Date.UTC(2027, 0, 1); ms < Date.UTC(2028, 0, 1); ms += 86_400_000) {
    if (name(new Date(ms).toISOString().slice(0, 10))) count++;
  }
  assert.equal(count, 14);
});
