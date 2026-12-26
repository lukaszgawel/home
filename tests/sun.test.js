import test from 'node:test';
import assert from 'node:assert/strict';
import { sunDay } from '../js/sun.js';

const WROCLAW = { latitude: 51.11, longitude: 17.03 };
const TROMSO = { latitude: 69.65, longitude: 18.96 };
const HOUR = 3_600_000;

// Wartości odniesienia (UTC) z niezależnej biblioteki astronomicznej PyEphem.
const REFERENCE = [
  ['2026-03-20', '04:54:54', '17:04:44'], // równonoc
  ['2026-03-29', '04:34:38', '17:19:39'], // zmiana czasu
  ['2026-06-21', '02:36:39', '19:10:42'], // przesilenie
  ['2026-09-23', '04:39:26', '16:48:07'], // równonoc
  ['2026-10-25', '05:32:04', '15:39:04'], // zmiana czasu
  ['2026-12-21', '06:53:05', '14:46:44'], // przesilenie
  ['2028-02-29', '05:37:48', '16:31:37'], // rok przestępny
];

test('Wrocław zgadza się z wartościami odniesienia do 1 minuty', () => {
  for (const [date, rise, set] of REFERENCE) {
    const [year, month, day] = date.split('-').map(Number);
    const result = sunDay({ year, month: month - 1, day }, WROCLAW);
    const sunrise = new Date(`${date}T${rise}Z`);
    const sunset = new Date(`${date}T${set}Z`);
    assert.ok(Math.abs(result.sunrise - sunrise) < 60_000, `wschód ${date}`);
    assert.ok(Math.abs(result.sunset - sunset) < 60_000, `zachód ${date}`);
    assert.ok(Math.abs(result.dayLength - (sunset - sunrise)) < 60_000, `długość ${date}`);
  }
});

test('dzień i noc polarna', () => {
  assert.deepEqual(sunDay({ year: 2026, month: 5, day: 21 }, TROMSO), {
    sunrise: null, sunset: null, dayLength: 24 * HOUR,
  });
  assert.deepEqual(sunDay({ year: 2026, month: 11, day: 21 }, TROMSO), {
    sunrise: null, sunset: null, dayLength: 0,
  });
});
