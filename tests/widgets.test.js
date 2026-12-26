import test from 'node:test';
import assert from 'node:assert/strict';
import { msToNextTick } from '../js/clock.js';
import { buildConfig } from '../js/config.js';
import { resolveIcon } from '../js/links.js';
import { buildSearchUrl } from '../js/search.js';

test('zapytanie jest kodowane i wstawiane dosłownie', () => {
  const template = 'https://example.com/?q={query}';
  assert.equal(buildSearchUrl(template, ' żółw & c# '), 'https://example.com/?q=%C5%BC%C3%B3%C5%82w%20%26%20c%23');
  assert.equal(buildSearchUrl(template, "$'"), "https://example.com/?q=%24'");
  assert.equal(buildSearchUrl(template, '   '), null);
});

test('ikona: plik, emoji albo pierwsza litera nazwy', () => {
  assert.deepEqual(resolveIcon({ name: 'A', icon: 'icons/a.SVG' }), { type: 'image', value: 'icons/a.SVG' });
  assert.deepEqual(resolveIcon({ name: 'A', icon: '🐙' }), { type: 'text', value: '🐙' });
  assert.deepEqual(resolveIcon({ name: ' świat' }), { type: 'letter', value: 'Ś' });
  assert.deepEqual(resolveIcon({ name: 'x', icon: '' }), { type: 'letter', value: 'X' });
});

test('ikony z zewnętrznych adresów są odrzucane', () => {
  const problems = (icon) => buildConfig([{
    label: 'test',
    data: { links: { items: [{ name: 'x', url: 'https://a.pl', icon }] } },
  }]).problems.length;
  for (const icon of ['https://a.pl/x.png', '//a.pl/x.png', 'data:image/png,x']) assert.equal(problems(icon), 1);
  for (const icon of ['icons/x.png', '🐙', '']) assert.equal(problems(icon), 0);
});

test('zegar odświeża się na granicy minuty lub sekundy', () => {
  assert.equal(msToNextTick(60_000 + 15_250, false), 44_750);
  assert.equal(msToNextTick(60_000 + 15_250, true), 750);
  assert.equal(msToNextTick(120_000, false), 60_000);
});
