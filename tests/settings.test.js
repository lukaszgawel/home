import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULTS, buildConfig } from '../js/config.js';
import {
  buildOverrides, moveLink, normalizeUrl, parseImport,
} from '../js/settings.js';

const changed = () => {
  const config = structuredClone(DEFAULTS);
  config.clock.showSeconds = true;
  config.links.items = [{ name: 'A', url: 'https://a.pl', icon: '🐙' }];
  return config;
};

test('zapisywane są tylko zmienione sekcje', () => {
  assert.deepEqual(buildOverrides(DEFAULTS, structuredClone(DEFAULTS)), {});
  assert.deepEqual(Object.keys(buildOverrides(DEFAULTS, changed())), ['clock', 'links']);
});

test('zapis i ponowne wczytanie dają ten sam stan', () => {
  const data = JSON.parse(JSON.stringify(buildOverrides(DEFAULTS, changed())));
  assert.deepEqual(buildConfig([{ label: 'x', data }]), { config: changed(), problems: [] });
});

test('eksport i import dają ten sam stan', () => {
  const text = JSON.stringify({ version: 1, ...changed() });
  assert.deepEqual(parseImport(text, DEFAULTS), { config: changed(), problems: [] });
});

test('import części ustawień zachowuje pozostałe', () => {
  const { config } = parseImport('{"general":{"title":"Nowy"}}', changed());
  assert.equal(config.general.title, 'Nowy');
  assert.deepEqual(config.links, changed().links);
});

test('błędny import jest odrzucany w całości', () => {
  for (const text of [
    '{ zepsuty', '[]', 'null', '{}', '{"version":2,"clock":{}}',
    '{"general":{"title":"OK"},"links":{"items":[{"name":"x","url":"javascript:1"}]}}',
  ]) {
    const { config, problems } = parseImport(text, DEFAULTS);
    assert.equal(config, undefined, text);
    assert.ok(problems.length > 0, text);
  }
});

test('adres skrótowy dostaje protokół', () => {
  assert.equal(normalizeUrl(' github.com/x '), 'https://github.com/x');
  assert.equal(normalizeUrl('localhost:3000'), 'http://localhost:3000');
  assert.equal(normalizeUrl('żółw.pl:8080'), 'https://żółw.pl:8080');
  for (const url of ['http://a.pl', 'javascript:alert(1)', 'abc', '']) assert.equal(normalizeUrl(url), url);
});

test('zmiana kolejności linków', () => {
  const items = ['a', 'b', 'c'];
  assert.equal(moveLink(items, 0, 1), 1);
  assert.deepEqual(items, ['b', 'a', 'c']);
  assert.equal(moveLink(items, 2, -1), 1);
  assert.deepEqual(items, ['b', 'c', 'a']);
  assert.equal(moveLink(items, 0, -1), null);
  assert.equal(moveLink(items, 2, 1), null);
});
