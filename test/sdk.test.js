import test from 'node:test';
import assert from 'node:assert/strict';
import {
  UYGHUR_ALPHABET, UYGHUR_VOWELS, UYGHUR_CONSONANTS, UYGHUR_HAMZA,
  isUyghurLetter, isUyghurVowel, isUyghurConsonant, analyzeCharacters,
  detectScript, analyzeScripts, isMixedScript, tokenizeWords, tokenizeSentences, countWords, wordFrequency,
  normalizeUyghur, normalizeWhitespace, normalizePunctuation, createSearchKey, getTextDiagnostics, validateUyghur,
  analyzeText, createTextReport, DIRECTIONAL_CONTROLS, segmentGraphemes, previewCleanup,
} from '@uyghurcommunity/text';

function assertOffsets(text, tokens) {
  let previousEnd = 0;
  for (const { segment, index, end } of tokens) {
    assert.ok(index >= previousEnd);
    assert.ok(end > index);
    assert.equal(text.slice(index, end), segment);
    previousEnd = end;
  }
}

test('the Uyghur Arabic alphabet contains 32 base letters and a separate hamza carrier', () => {
  const expected = [
    0x627, 0x6d5, 0x628, 0x67e, 0x62a, 0x62c, 0x686, 0x62e, 0x62f, 0x631, 0x632,
    0x698, 0x633, 0x634, 0x63a, 0x641, 0x642, 0x643, 0x6af, 0x6ad, 0x644, 0x645,
    0x646, 0x6be, 0x626, 0x648, 0x6c7, 0x6c6, 0x6c8, 0x6cb, 0x6d0, 0x649, 0x64a,
  ];
  assert.deepEqual(Object.keys(UYGHUR_ALPHABET).map((char) => char.codePointAt(0)), expected);
  assert.ok(Object.isFrozen(UYGHUR_ALPHABET));
  assert.equal(UYGHUR_VOWELS.length, 8);
  assert.equal(UYGHUR_CONSONANTS.length, 24);
  for (const vowel of UYGHUR_VOWELS) {
    assert.equal(isUyghurVowel(vowel), true);
    assert.equal(isUyghurConsonant(vowel), false);
    assert.equal(UYGHUR_ALPHABET[vowel].standalone, 'ئ' + vowel);
    assert.ok(Object.isFrozen(UYGHUR_ALPHABET[vowel]));
  }
  for (const consonant of UYGHUR_CONSONANTS) {
    assert.equal(isUyghurConsonant(consonant), true);
    assert.equal(isUyghurVowel(consonant), false);
  }
  assert.equal(UYGHUR_HAMZA, 'ئ');
  assert.equal(isUyghurLetter(UYGHUR_HAMZA), true);
  assert.equal(isUyghurVowel(UYGHUR_HAMZA), false);
  assert.equal(isUyghurConsonant(UYGHUR_HAMZA), false);
  for (const c of ['', 'ء', 'ة', 'ذ', 'ی', 'ک', 'ﻻ', 'ئا', 'toString', 'constructor', '__proto__']) {
    assert.equal(UYGHUR_ALPHABET[c], undefined);
    assert.equal(isUyghurLetter(c), false);
  }
  // Unicode compatibility decompositions corroborate the nominal encoded vowel bases.
  assert.equal(UYGHUR_ALPHABET['ە'].standalone, '\uFBEC'.normalize('NFKC'));
  assert.equal(UYGHUR_ALPHABET['ى'].standalone, '\uFBF9'.normalize('NFKC'));
});

test('alphabet analysis distinguishes repertoire, Arabic letters, and Arabic marks', () => {
  const { counts, frequency } = analyzeCharacters('ئۆبب ذ\u0654 ﻻ😀');
  assert.deepEqual(counts, {
    codePoints: 10, uyghurLetters: 4, vowels: 1, consonants: 2, hamzaCarriers: 1,
    arabicScript: 6, otherArabicLetters: 2, arabicMarks: 1,
  });
  assert.deepEqual(frequency.slice(0, 3), [{ character: 'ب', count: 2 }, { character: ' ', count: 2 }, { character: 'ئ', count: 1 }]);
  assert.equal(frequency.at(-1).character, '😀');
});

test('script distribution uses disjoint code point buckets and ignores punctuation and numbers for mixing', () => {
  const result = analyzeScripts('ئAБ中١9،?😀\u0301\u200c');
  assert.deepEqual(result.counts, { arabic: 1, latin: 1, cyrillic: 1, other: 1, number: 2, punctuation: 2, neutral: 3 });
  assert.equal(result.total, 11);
  assert.deepEqual(result.scripts, ['arabic', 'latin', 'cyrillic', 'other']);
  assert.equal(result.distribution.neutral, 3 / 11);
  assert.equal(result.script, 'mixed');
  assert.equal(detectScript('العربية'), 'arabic');
  assert.equal(detectScript('Привет'), 'cyrillic');
  assert.equal(detectScript('Salam, ١٢!'), 'latin');
  assert.equal(detectScript('١٢، 123? 👋🏽'), 'neutral');
  assert.equal(isMixedScript('ئۇيغۇر، 123!'), false);
  assert.equal(isMixedScript('ئۇيغۇر · Uyghur'), true);
});

test('bidi controls are neutral script evidence and still retain their diagnostic', () => {
  const controls = Object.keys(DIRECTIONAL_CONTROLS).join('');
  assert.equal(analyzeScripts(controls).counts.neutral, controls.length);
  assert.equal(detectScript('\u061CABC'), 'latin');
  assert.deepEqual(getTextDiagnostics('A\u061C', { expectedScripts: ['latin'] }).map(({ code, index }) => [code, index]), [
    ['INVISIBLE_CHARACTER', 1],
  ]);
  assert.equal(normalizeUyghur(controls).text, controls);
});

test('word tokens preserve the full input, classification, punctuation, and UTF-16 ranges', () => {
  const text = '👩🏽‍💻 سالام، سالام! ١٢٣ e\u0301';
  const { mode, tokens } = tokenizeWords(text);
  assert.equal(mode, 'intl');
  assertOffsets(text, tokens);
  assert.equal(tokens.map(({ segment }) => segment).join(''), text);
  assert.deepEqual(tokens.filter(({ kind }) => kind === 'punctuation').map(({ segment }) => segment), ['،', '!']);
  assert.equal(tokens[0].segment, '👩🏽‍💻');
  assert.equal(tokens[0].end, 7);
  assert.equal(tokens.find(({ kind }) => kind === 'number').segment, '١٢٣');
  assert.equal(countWords(text), 4);
  assert.deepEqual(wordFrequency(text), [
    { word: 'سالام', count: 2 }, { word: '١٢٣', count: 1 }, { word: 'e\u0301', count: 1 },
  ]);
  assert.deepEqual(wordFrequency('é e\u0301 A a').map(({ word }) => word), ['é', 'e\u0301', 'A', 'a']);
});

test('sentence tokens include end punctuation and retain original UTF-16 coordinates', () => {
  const text = 'سالام، دۇنيا! بۇ ئۇيغۇرچە تېكىست.\nبۈگۈن ھاۋا قانداق؟';
  const { mode, tokens } = tokenizeSentences(text);
  assert.equal(mode, 'intl');
  assert.equal(tokens.length, 3);
  assertOffsets(text, tokens);
  assert.deepEqual(tokens.map(({ segment }) => segment.trimEnd()), [
    'سالام، دۇنيا!', 'بۇ ئۇيغۇرچە تېكىست.', 'بۈگۈن ھاۋا قانداق؟',
  ]);
});

test('long multiline segmentation matches whole-input Intl boundaries and offsets', () => {
  const text = 'Dr. ئ\u200cا 1.23 ❤️‍🔥 e\u0301🇺🇳\r\n ສະບາຍດີ 日本語。\n\n'.repeat(400) + '\ud800';
  const locale = 'en-u-ss-standard';
  const stripKind = ({ segment, index, end }) => ({ segment, index, end });
  const tokenize = [
    ['grapheme', (input) => segmentGraphemes(input, { locale }).segments],
    ['word', (input) => tokenizeWords(input, { locale }).tokens.map(stripKind)],
    ['sentence', (input) => tokenizeSentences(input, { locale }).tokens],
  ];
  for (const [granularity, tokens] of tokenize) {
    const expected = Array.from(new Intl.Segmenter(locale, { granularity }).segment(text), ({ segment, index }) => ({
      segment, index, end: index + segment.length,
    }));
    const filtered = granularity === 'sentence' ? expected.filter(({ segment }) => !/^\p{White_Space}+$/u.test(segment)) : expected;
    assert.deepEqual(tokens(text), filtered, granularity);
  }
  const preview = normalizeUyghur(text, { normalization: 'NFC' });
  assert.equal(preview.diff.prefix + preview.diff.removed + preview.diff.suffix, text);
  assert.equal(preview.diff.prefix + preview.diff.added + preview.diff.suffix, text.normalize('NFC'));
});

test('fallback exposes lower fidelity word, sentence, and grapheme segmentation', () => {
  const segmenter = Intl.Segmenter;
  try {
    Intl.Segmenter = undefined;
    const text = '😀 ئ\u200cا؟ e\u0301\r\nDone!\ud800';
    const words = tokenizeWords(text);
    assert.equal(words.mode, 'fallback');
    assert.equal(words.tokens.map(({ segment }) => segment).join(''), text);
    assertOffsets(text, words.tokens);
    assert.deepEqual(words.tokens.filter(({ kind }) => kind === 'word').map(({ segment }) => segment), ['ئ\u200cا', 'e\u0301', 'Done']);
    const sentences = tokenizeSentences(text);
    assert.equal(sentences.mode, 'fallback');
    assertOffsets(text, sentences.tokens);
    assert.deepEqual(sentences.tokens.map(({ segment }) => segment), ['😀 ئ\u200cا؟ ', 'e\u0301\r\n', 'Done!', '\ud800']);
    const lines = 'ئا\vب\fت\u0085ج';
    assert.deepEqual(tokenizeSentences(lines).tokens.map(({ segment }) => segment), ['ئا\v', 'ب\f', 'ت\u0085', 'ج']);
    assertOffsets(lines, tokenizeSentences(lines).tokens);
    assert.equal(countWords(text), 3);
    const stats = analyzeText(text);
    assert.equal(stats.graphemeCount, null);
    assert.equal(stats.sentenceCount, 4);
    assert.deepEqual(stats.segmentation, { graphemes: 'code-point-fallback', words: 'fallback', sentences: 'fallback' });
  } finally {
    Intl.Segmenter = segmenter;
  }
});

test('normalization preserves source, hamza, marks, and joining controls unless an explicit option changes them', () => {
  const text = '\ufeff\u200bئ\u0654ب\u064e\u200c👩‍💻\r\n\t\u00a0  سالام،  ﻻ ① e\u0301';
  const noOp = normalizeUyghur(text);
  assert.equal(noOp.text, text);
  assert.equal(noOp.changed, false);
  assert.deepEqual(noOp.changes, []);
  const options = Object.freeze({ normalization: 'NFC', whitespace: 'collapse-horizontal', punctuation: 'ascii', lineEndings: 'lf' });
  const preview = normalizeUyghur(text, options);
  assert.equal(preview.original, text);
  assert.equal(preview.text, '\ufeff\u200bئ\u0654ب\u064e\u200c👩‍💻\n سالام, ﻻ ① é');
  assert.deepEqual(preview.changes, [
    { operation: 'lineEndings', count: 1 }, { operation: 'NFC', count: null },
    { operation: 'whitespace', count: 2 }, { operation: 'punctuation', count: 1 },
  ]);
  assert.equal(preview.diff.prefix + preview.diff.removed + preview.diff.suffix, text);
  assert.equal(preview.diff.prefix + preview.diff.added + preview.diff.suffix, preview.text);
  assert.equal(normalizeUyghur('ﯪ ﻻ ①', { normalization: 'NFKC' }).text, 'ئا لا 1');
  assert.equal(normalizeUyghur('ئ\u0654\u200b\u200c\u200d', { removeZeroWidthSpace: true, removeJoiningControls: true }).text, 'ئ\u0654');
});

test('optional normalization options accept undefined without changing legacy cleanup validation', () => {
  const text = 'ئ\u200b\u200c  e\u0301';
  assert.deepEqual(normalizeUyghur(text, {
    normalization: undefined, lineEndings: undefined, removeZeroWidthSpace: undefined,
    removeJoiningControls: undefined, whitespace: undefined, punctuation: undefined,
  }), normalizeUyghur(text));
  assert.throws(() => previewCleanup(text, { removeJoiningControls: undefined }), TypeError);
});

test('whitespace, punctuation and search keys have explicit narrow transformations', () => {
  assert.equal(normalizeWhitespace(' \t\u202fئ\r\n  ب\u2029\ufeff'), ' ئ\r\n ب\u2029\ufeff');
  assert.equal(normalizePunctuation('،؛؟'), '،؛؟');
  assert.equal(normalizePunctuation('،؛؟ «.»', 'ascii'), ',;? «.»');
  assert.equal(normalizePunctuation(',;? «.»', 'arabic'), '،؛؟ «.»');
  const original = ' \r\n\tﻻ  Ａe\u0301، ئ\u0654\u200c👩‍💻\u200b\ufeff  ';
  assert.equal(createSearchKey(original), 'ﻻ Ａé، ئ\u0654\u200c👩‍💻\u200b\ufeff');
  assert.equal(createSearchKey(original, { lowercase: true, normalization: 'NFKC', punctuation: 'ascii' }), 'لا aé, ئ\u0654\u200c👩‍💻\u200b\ufeff');
  const key = createSearchKey('  Foo\r\n  Bar\r\n\n', { lowercase: true });
  assert.equal(key, 'foo\n bar');
  assert.equal(createSearchKey(key, { lowercase: true }), key);
  assert.equal(createSearchKey('a' + '\n'.repeat(30_000) + 'b').length, 30_002);
});

test('phrase search can span Unicode line breaks without changing the default or dropping controls', () => {
  const source = ' \tسالام\r\n\tدۇنيا\u2028ئ\u200c\u2029\ufeff   x\u0085y  ';
  const options = { whitespace: 'all' };
  const key = 'سالام دۇنيا ئ\u200c \ufeff x y';
  assert.equal(createSearchKey(source, options), key);
  assert.equal(createSearchKey(key, options), key);
  assert.ok(createSearchKey(source).includes('\n'));
  assert.equal(createSearchKey('\r\n\t\u2029\u0085', options), '');
  assert.equal(createSearchKey('a' + '\n'.repeat(30_000) + 'b', options), 'a b');
  assert.throws(() => createSearchKey(source, { whitespace: 'unknown' }), TypeError);
});

test('diagnostics locate malformed UTF-16, controls, whitespace, mixing, and other letters', () => {
  const text = '😀ئ\ud800\0\u200c\u200d\u200b\u202e\u00a0  ةAБ\udfff';
  const result = validateUyghur(text);
  const withCode = (code) => result.filter((entry) => entry.code === code);
  assert.deepEqual(withCode('INVALID_UTF16').map(({ index, end }) => [index, end]), [[3, 4], [15, 16]]);
  assert.deepEqual(withCode('UNEXPECTED_CONTROL').map(({ index }) => index), [4]);
  assert.deepEqual(withCode('INVISIBLE_CHARACTER').map(({ index, severity }) => [index, severity]), [
    [5, 'info'], [6, 'info'], [7, 'info'], [8, 'warning'],
  ]);
  assert.deepEqual(withCode('SUSPICIOUS_WHITESPACE').map(({ index }) => index), [9, 11]);
  assert.deepEqual(withCode('OUTSIDE_ALPHABET').map(({ index }) => index), [12, 13, 14]);
  assert.deepEqual(withCode('MIXED_SCRIPT').map(({ index }) => index), [13, 14]);
  for (const entry of result) {
    assert.ok(entry.message.length > 0);
    assert.ok(entry.end > entry.index);
  }
  const bidi = getTextDiagnostics(Object.keys(DIRECTIONAL_CONTROLS).join(''));
  assert.equal(bidi.length, 12);
  assert.ok(bidi.every(({ code, severity }) => code === 'INVISIBLE_CHARACTER' && severity === 'warning'));
});

test('diagnostic configuration controls allowed scripts, alphabet checks and normalization ranges', () => {
  const text = '🙂ئAА A';
  assert.deepEqual(getTextDiagnostics(text, { expectedScripts: ['arabic'], alphabet: 'ئA' }).map(({ code, index }) => [code, index]), [
    ['UNEXPECTED_SCRIPT', 3], ['UNEXPECTED_SCRIPT', 4], ['OUTSIDE_ALPHABET', 4],
  ]);
  assert.deepEqual(getTextDiagnostics(text, { expectedScripts: ['arabic', 'latin', 'cyrillic'] }), []);
  assert.deepEqual(validateUyghur('ذ', { alphabet: null }), []);
  assert.equal(validateUyghur('ذ', { alphabet: undefined })[0].code, 'OUTSIDE_ALPHABET');
  assert.deepEqual(validateUyghur('ئۇيغۇرچە تېكىست، 123!\t\n'), []);
  assert.deepEqual(getTextDiagnostics('😀e\u0301ئ', { normalization: 'NFC', expectedScripts: ['arabic', 'latin'] }).map(({ code, index, end }) => [code, index, end]), [
    ['NORMALIZATION_DIFFERENCE', 2, 4],
  ]);
  assert.deepEqual(getTextDiagnostics('ㅤ①', { normalization: 'none' }).map(({ code }) => code), ['INVISIBLE_CHARACTER']);
  assert.deepEqual(getTextDiagnostics('😀ﻻ', { normalization: 'NFKC' }).map(({ index, end }) => [index, end]), [[2, 3]]);
});

test('statistics report count units, exact frequencies and large input without truncation', () => {
  const text = 'سالام، سالام! 😀 e\u0301';
  const stats = analyzeText(text);
  assert.equal(stats.characterCount, [...text].length);
  assert.equal(stats.codePointCount, stats.characterCount);
  assert.equal(stats.utf16Count, text.length);
  assert.equal(stats.graphemeCount, stats.codePointCount - 1);
  assert.equal(stats.wordCount, 3);
  assert.equal(stats.sentenceCount, 2);
  assert.equal(stats.uniqueWordCount, 2);
  assert.deepEqual(stats.characterFrequency[0], { character: 'ا', count: 4 });
  assert.deepEqual(stats.wordFrequency, [{ word: 'سالام', count: 2 }, { word: 'e\u0301', count: 1 }]);
  assert.equal(stats.scripts.total, stats.codePointCount);
  const large = analyzeText('ئۇيغۇر! '.repeat(3000));
  assert.equal(large.wordCount, 3000);
  assert.equal(large.sentenceCount, 3000);
  assert.equal(large.codePointCount, 24000);
  assert.equal(large.uniqueWordCount, 1);
});

test('all new APIs accept empty input and reject invalid types and options', () => {
  for (const fn of [
    isUyghurLetter, isUyghurVowel, isUyghurConsonant, analyzeCharacters, detectScript, analyzeScripts, isMixedScript,
    tokenizeWords, tokenizeSentences, countWords, wordFrequency, normalizeUyghur, normalizeWhitespace, normalizePunctuation,
    createSearchKey, validateUyghur, getTextDiagnostics, analyzeText,
  ]) assert.throws(() => fn(null), TypeError, fn.name);
  assert.equal(detectScript(''), 'neutral');
  assert.ok(Object.values(analyzeScripts('').distribution).every((value) => value === 0));
  assert.equal(analyzeText('').sentenceCount, 0);
  assert.equal(analyzeText('').graphemeCount, 0);
  assert.deepEqual(tokenizeWords('').tokens, []);
  assert.deepEqual(tokenizeSentences(' \n\t').tokens, []);
  assert.deepEqual(validateUyghur(''), []);
  assert.equal(createSearchKey(''), '');
  assert.throws(() => analyzeText('', { locale: 'not_a_tag' }), RangeError);
  assert.throws(() => tokenizeWords('', { locale: 0 }), TypeError);
  assert.throws(() => tokenizeSentences('', []), TypeError);
  assert.throws(() => countWords('', { language: 'ug' }), /Unknown option/);
  assert.throws(() => normalizeUyghur('', { whitespace: true }), TypeError);
  assert.throws(() => normalizePunctuation('', 'NFC'), TypeError);
  assert.throws(() => createSearchKey('', { lowercase: 'true' }), TypeError);
  assert.throws(() => normalizeUyghur('', { removeJoiningControls: 1 }), TypeError);
  assert.throws(() => getTextDiagnostics('', { alphabet: ['ب'] }), TypeError);
  assert.throws(() => validateUyghur('', { expectedScripts: ['neutral'] }), TypeError);
  assert.throws(() => validateUyghur('', { expectedScripts: Array(1) }), TypeError);
  assert.deepEqual(createTextReport('').generator, { name: '@uyghurcommunity/text', version: '0.2.0' });
});
