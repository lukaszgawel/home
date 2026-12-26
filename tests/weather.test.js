import test from 'node:test';
import assert from 'node:assert/strict';
import { buildConfig } from '../js/config.js';
import { describeWeather, forecastUrl } from '../js/weather.js';

test('kody pogody', () => {
  assert.equal(describeWeather(0).icon, '☀️');
  assert.equal(describeWeather(0, false).icon, '🌙');
  assert.equal(describeWeather(45).text, 'mgła');
  assert.equal(describeWeather(61).text, 'deszcz');
  assert.equal(describeWeather(75).text, 'śnieg');
  assert.equal(describeWeather(80).text, 'przelotny deszcz');
  assert.equal(describeWeather(95).text, 'burza');
  assert.equal(describeWeather(undefined).text, 'brak opisu');
});

test('adres prognozy zawiera lokalizację i liczbę dni', () => {
  const url = new URL(forecastUrl({ latitude: 51.11, longitude: 17.03, timeZone: 'Europe/Warsaw' }, 3));
  assert.equal(url.searchParams.get('latitude'), '51.11');
  assert.equal(url.searchParams.get('timezone'), 'Europe/Warsaw');
  assert.equal(url.searchParams.get('forecast_days'), '3');
});

test('błędna liczba dni prognozy jest zgłaszana', () => {
  const data = { weather: { forecastDays: 0 } };
  assert.equal(buildConfig([{ label: 'x', data }]).problems.length, 1);
});
