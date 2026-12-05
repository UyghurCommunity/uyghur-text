import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { previewTransliteration } from '../src/index.js';

const latin = { from: 'latin', to: 'arabic', profile: 'uey-uly-v1' };
const cyrillic = { from: 'cyrillic', to: 'arabic', profile: 'uey-usy-v1' };

for (const { profile } of [latin, cyrillic]) {
  const fixtures = JSON.parse(readFileSync(new URL(`../src/transliteration/${profile}/fixtures.json`, import.meta.url), 'utf8'));
  for (const { name, direction, input, output, issues, review } of fixtures) {
    test(`${profile} ${direction} — ${name}`, () => {
      const [from, to] = direction.split(':');
      const options = { from, to, profile };
      const result = previewTransliteration(input, options);
      assert.equal(review, 'needs native-speaker review');
      assert.deepEqual(result, { original: input, text: output, issues });
      for (const { index, end, source } of issues) assert.equal(input.slice(index, end), source);
      if (issues.some(({ code }) => code === 'AMBIGUOUS_SEQUENCE')) {
        assert.throws(() => previewTransliteration(input, { ...options, onAmbiguity: 'error' }), (error) => {
          assert.equal(error.name, 'TransliterationError');
          assert.equal(Object.hasOwn(error, 'text'), false);
          assert.deepEqual(error.issues, issues);
          return true;
        });
      } else {
        assert.deepEqual(previewTransliteration(input, { ...options, onAmbiguity: 'error' }), result);
      }
    });
  }
}

test('requires a supported profile, direction and ambiguity policy', () => {
  for (const options of [undefined, [], {}, { ...latin, profile: 'unknown' }, { ...latin, to: 'cyrillic' },
    { ...latin, from: 'arabic' }, { ...latin, onAmbiguity: null }, { ...latin, strict: true },
    { ...latin, from: 'constructor' }, { ...latin, profile: 'uey-usy-v1' }]) {
    assert.throws(() => previewTransliteration('', options), TypeError);
  }
  assert.throws(() => previewTransliteration(null, latin), TypeError);
  assert.deepEqual(previewTransliteration('', latin), { original: '', text: '', issues: [] });
});

test('retains exact neutral text, supplementary characters and malformed UTF-16', () => {
  const input = '\ufeff👩🏽\u200d💻\ud800 \r\n!؟\u200c\u2067\u2069漢';
  for (const options of [latin, cyrillic, { ...latin, from: 'arabic', to: 'latin' }]) {
    assert.deepEqual(previewTransliteration(input, options), { original: input, text: input, issues: [] });
  }
});

test('strict failure reports every issue in original source order', () => {
  const input = 'é ngh 🙂 ngh';
  const expected = previewTransliteration(input, latin);
  assert.deepEqual(expected.issues.map(({ code, index, end }) => [code, index, end]), [
    ['UNMAPPED_TEXT', 0, 1],
    ['AMBIGUOUS_SEQUENCE', 2, 5],
    ['AMBIGUOUS_SEQUENCE', 9, 12],
  ]);
  assert.throws(() => previewTransliteration(input, { ...latin, onAmbiguity: 'error' }), (error) => {
    assert.deepEqual(error.issues, expected.issues);
    return true;
  });
});
