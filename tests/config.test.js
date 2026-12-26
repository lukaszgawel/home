import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DEFAULTS, buildConfig, isHttpUrl } from '../js/config.js';

const layer = (data, label = 'test') => ({ label, data });

test('config.json z repozytorium jest poprawny', () => {
  const data = JSON.parse(readFileSync(new URL('../config.json', import.meta.url), 'utf8'));
  const { config, problems } = buildConfig([layer(data)]);
  assert.deepEqual(problems, []);
  assert.equal(config.location.name, 'Wrocław');
  assert.equal(config.links.openInNewTab, true);
});

test('brak warstw daje wartości wbudowane', () => {
  assert.deepEqual(buildConfig([layer(undefined)]), { config: DEFAULTS, problems: [] });
});

test('sekcja lokalna zastępuje w całości sekcję z pliku', () => {
  const { config } = buildConfig([
    layer({ clock: { enabled: false, showSeconds: true }, general: { title: 'Plik' } }),
    layer({ clock: { enabled: true } }),
  ]);
  assert.deepEqual(config.clock, { enabled: true, showSeconds: false });
  assert.equal(config.general.title, 'Plik');
});

test('błędna sekcja jest pomijana i zgłaszana, reszta działa', () => {
  const { config, problems } = buildConfig([
    layer({ location: { latitude: 200, timeZone: 'Brak/Strefy' }, general: { title: 'OK' } }),
  ]);
  assert.deepEqual(config.location, DEFAULTS.location);
  assert.equal(config.general.title, 'OK');
  assert.equal(problems.length, 1);
  assert.match(problems[0], /location\.latitude, location\.timeZone/);
});

test('warstwa niebędąca obiektem jest zgłaszana', () => {
  for (const data of [null, [], 'x']) {
    assert.equal(buildConfig([layer(data)]).problems.length, 1);
  }
});

test('dozwolone są tylko adresy http i https', () => {
  assert.ok(isHttpUrl('https://github.com'));
  for (const url of ['javascript:alert(1)', 'data:text/html,x', 'github.com', null]) {
    assert.equal(isHttpUrl(url), false);
  }
  const links = { items: [{ name: 'x', url: 'javascript:alert(1)' }] };
  assert.equal(buildConfig([layer({ links })]).problems.length, 1);
});

test('linki zapisane w dawnych grupach trafiają na jedną listę', () => {
  const link = (name) => ({ name, url: 'https://example.com' });
  const links = {
    openInNewTab: false,
    groups: [{ name: 'A', items: [link('1'), link('2')] }, { name: 'B', items: [link('3')] }],
  };
  const { config, problems } = buildConfig([layer({ links })]);
  assert.deepEqual(problems, []);
  assert.deepEqual(config.links, { openInNewTab: false, items: [link('1'), link('2'), link('3')] });
  assert.equal(buildConfig([layer({ links: { groups: [{ items: 'x' }] } })]).problems.length, 1);
});
