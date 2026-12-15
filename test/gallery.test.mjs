import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const gallery = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'skills', 'vitrina', 'gallery');
const read = (file) => readFileSync(path.join(gallery, file), 'utf8');
// The gallery's scripts are browser modules in .js files; Node loads them from a data: URL as ES modules.
const { MESSAGES, pickLanguage, translator } = await import(`data:text/javascript,${encodeURIComponent(read('i18n.js'))}`);

describe('gallery language', () => {
  it('has every message in English and in Spanish, with the same slots', () => {
    assert.deepEqual(Object.keys(MESSAGES.es).sort(), Object.keys(MESSAGES.en).sort());
    const slots = (m) => (typeof m === 'string' ? [...m.matchAll(/\{(\w+)\}/g)].map((x) => x[1]).sort() : 'function');
    for (const key of Object.keys(MESSAGES.en)) assert.deepEqual(slots(MESSAGES.es[key]), slots(MESSAGES.en[key]), key);
  });

  it('knows every key the page and the script ask for', () => {
    const html = read('index.html');
    const keys = [...html.matchAll(/data-i18n(?:-[a-z-]+)?="([^"]+)"/g)].map((m) => m[1]);
    const script = read('gallery.js');
    keys.push(...[...script.matchAll(/\bt\('([^']+)'/g)].map((m) => m[1]));
    for (const m of script.matchAll(/\bt\(\w+ \? '([^']+)' : '([^']+)'/g)) keys.push(m[1], m[2]);
    assert.ok(keys.length > 40, `only ${keys.length} keys found`);
    for (const key of keys) assert.ok(key in MESSAGES.en, `missing message ${key}`);
    for (const variation of ['subtle', 'medium', 'bold']) assert.ok(`variation.${variation}` in MESSAGES.en);
  });

  it('leaves no English chrome written in the script', () => {
    const script = read('gallery.js');
    const literal = /(?:text|'aria-label'|placeholder|title):\s*'[A-Z][a-z]+[ a-z]*'|empty\('[A-Z]|toast\(`[A-Z]/;
    assert.doesNotMatch(script, literal);
  });

  it('picks the first language it speaks and fills the slots', () => {
    assert.equal(pickLanguage([null, 'es-MX', 'en-US']), 'es');
    assert.equal(pickLanguage(['fr-FR', 'de']), 'en');
    const t = translator('es');
    assert.equal(t('submitChoose', { letter: 'B' }), 'Elegir B');
    assert.equal(t('runOption', { id: '002-explore', parent: '001-explore', count: 1, picked: false }), '002-explore (de 001-explore) · 1 dirección');
    assert.equal(translator('en')('runOption', { id: '001-explore', count: 3, picked: true }), '001-explore · 3 directions · picked');
    assert.equal(t('not-a-key'), 'not-a-key');
  });
});
