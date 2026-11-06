import test from 'node:test';
import assert from 'node:assert/strict';
import { inspectUnicode, segmentGraphemes, visibleText, previewCleanup, diffText, escapeHTML, createRTLFixture, createTextReport, DIRECTIONAL_CONTROLS } from '../src/index.js';

test('graphemes retain combining accents, emoji joins, modifiers, and flag pairs with UTF-16 offsets', () => {
  const pieces = ['ئ', 'e\u0301', '👋🏽', '👨‍👩‍👧‍👦', '🇺🇳', '1️⃣'];
  const text = pieces.join('');
  const result = segmentGraphemes(text);
  assert.equal(result.mode, 'grapheme');
  assert.deepEqual(result.segments.map((part) => part.segment), pieces);
  let offset = 0;
  for (const part of result.segments) {
    assert.equal(part.index, offset);
    assert.equal(text.slice(part.index, part.end), part.segment);
    offset = part.end;
  }
  assert.equal(offset, text.length);
});

test('inspector distinguishes code points, UTF-16 units, graphemes, and marks', () => {
  const text = 'ئe\u0301👋🏽\u200f\u200c';
  const result = inspectUnicode(text);
  assert.equal(result.counts.codePoints, 7);
  assert.equal(result.counts.utf16Units, 9);
  assert.equal(result.counts.graphemes, 5);
  assert.equal(result.counts.combiningMarks, 1);
  assert.equal(result.counts.directionalControls, 1);
  assert.equal(result.counts.joiningControls, 1);
  assert.equal(result.rows[3].codePoint, 'U+1F44B');
  assert.equal(result.rows[3].escape, '\\u{1F44B}');
  assert.equal(result.rows[5].directionalControl, 'RLM');
  assert.equal(result.rows[6].display, '[ZWNJ]');
});

test('row limits never reduce whole-input counts or offset accuracy', () => {
  const result = inspectUnicode('😀ئ\u2066ABC\u2069', { limit: 2 });
  assert.equal(result.rows.length, 2);
  assert.equal(result.rows[1].offset, 2);
  assert.equal(result.rows[1].end, 3);
  assert.equal(result.counts.codePoints, 7);
  assert.equal(result.counts.directionalControls, 2);
  assert.equal(result.truncated, true);
  assert.equal(result.graphemesTruncated, true);
});

test('all 12 Unicode bidi controls are named and explicit removal leaves joining controls and hamza', () => {
  const controls = Object.keys(DIRECTIONAL_CONTROLS).join('');
  const original = 'ئ\u0654\u200d\u200c' + controls;
  assert.equal(inspectUnicode(original).counts.directionalControls, 12);
  for (const control of controls) assert.match(control, /\p{Bidi_Control}/u);
  const cleanup = previewCleanup(original, { removeDirectionalControls: true });
  assert.equal(cleanup.text, 'ئ\u0654\u200d\u200c');
  assert.deepEqual(cleanup.changes, [{ operation: 'removeDirectionalControls', count: 12 }]);
});

test('visible display exposes spaces, default ignorables and control values without affecting source', () => {
  const text = 'ئ \u200b\u200d\u2067x\u2069\n\t\ufe0f\u0007';
  const shown = visibleText(text);
  assert.match(shown, /ئ\[SPACE\]\[ZWSP\]\[ZWJ\]\[RLI\]x\[PDI\]\[LF\]\n\[TAB\]/);
  assert.match(shown, /\[U\+FE0F\]\[U\+0007\]/);
  assert.equal(visibleText('a b', { showSpaces: false }), 'a b');
  assert.equal(text[2], '\u200b');
});

test('default cleanup is byte-for-byte no-op including Arabic letters/marks, joins, format controls and edges', () => {
  const text = '\ufeff \u00a0ئ\u0654\u200c👨‍👩‍👧‍👦\u200b\u2067e\u0301\u2069\u00ad\r\n ';
  const preview = previewCleanup(text);
  assert.equal(preview.text, text);
  assert.equal(preview.changed, false);
  assert.deepEqual(preview.changes, []);
  assert.equal(preview.options.removeJoiningControls, false);
  assert.equal(preview.options.normalization, 'none');
});

test('targeted cleanup removes only explicitly selected characters', () => {
  const text = '\ufeffئ\u200b\u00ad\u200c\u200d\u2060\u00a0';
  const options = { removeZeroWidthSpace: true, removeSoftHyphen: true, removeByteOrderMark: true };
  const result = previewCleanup(text, options);
  assert.equal(result.text, 'ئ\u200c\u200d\u2060\u00a0');
  assert.equal(previewCleanup(text, { removeJoiningControls: true }).text, '\ufeffئ\u200b\u00ad\u2060\u00a0');
  assert.deepEqual(options, { removeZeroWidthSpace: true, removeSoftHyphen: true, removeByteOrderMark: true });
});

test('NFC and NFKC are separate opt-ins and compatibility changes are reported', () => {
  const text = 'e\u0301 \ufefb ① Ａ ئ';
  const nfc = previewCleanup(text, { normalization: 'NFC' });
  const nfkc = previewCleanup(text, { normalization: 'NFKC' });
  assert.equal(nfc.text, 'é \ufefb ① Ａ ئ');
  assert.equal(nfkc.text, 'é لا 1 A ئ');
  assert.equal(nfkc.changes[0].operation, 'NFKC');
  assert.equal(inspectUnicode(nfc.text).normalized.NFC, true);
  assert.equal(inspectUnicode(nfc.text).normalized.NFKC, false);
});

test('line endings and trim are opt-in, with exact operation counts and documented edge NBSP/BOM behavior', () => {
  const result = previewCleanup('\ufeff\u00a0ئ\r\nب\r\n ', { lineEndings: 'lf', trim: true });
  assert.equal(result.text, 'ئ\nب');
  assert.deepEqual(result.changes, [{ operation: 'lineEndings', count: 2 }, { operation: 'trim', count: 4 }]);
});

test('diff boundaries preserve complete graphemes and reconstruct both strings', () => {
  for (const [before, after] of [['Ae\u0301Z', 'AéZ'], ['👨‍👩‍👧‍👦x', '👨x'], ['', 'ئ'], ['same', 'same'], ['abc', 'xbc']]) {
    const diff = diffText(before, after);
    assert.equal(diff.prefix + diff.removed + diff.suffix, before);
    assert.equal(diff.prefix + diff.added + diff.suffix, after);
  }
  assert.equal(diffText('Ae\u0301Z', 'AéZ').removed, 'e\u0301');
  assert.equal(diffText('👨‍👩‍👧‍👦x', '👨x').removed, '👨‍👩‍👧‍👦');
});

test('HTML escaping handles script-like input, quotes, ampersands and carriage returns', () => {
  assert.equal(escapeHTML('<img src=x onerror="alert(1)"> & \'\r'), '&lt;img src=x onerror=&quot;alert(1)&quot;&gt; &amp; &#39;&#13;');
  const text = '\n</div><script>alert("ئ")</script><style>body{display:none}</style>&';
  const fixture = createRTLFixture(text, { direction: 'ltr', title: '</title><script>bad()</script>' });
  assert.ok(fixture.html.includes('>\n&lt;/div&gt;'));
  assert.ok(fixture.html.includes('&lt;script&gt;'));
  assert.equal(fixture.document.includes('<script>'), false);
  assert.equal((fixture.document.match(/<style>/g) || []).length, 1);
  assert.match(fixture.html, /dir="ltr"/);
  assert.match(fixture.css, /unicode-bidi: isolate/);
  assert.match(fixture.html, /<bdi dir="ltr"><code>https:\/\/example\.com/);
});

test('fixtures embed no external resource by default; opt-in font has all formats and swap', () => {
  const fixture = createRTLFixture('سالام');
  assert.equal(fixture.document.includes('url('), false);
  const withFont = createRTLFixture('سالام', { includeFontFace: true });
  assert.match(withFont.css, /font-display: swap/);
  for (const extension of ['woff2', 'woff', 'ttf']) assert.ok(withFont.css.includes('3c16518f40da2fc2901f37666c0556a7.' + extension));
});

test('unpaired surrogate and NUL limitations are surfaced and JSON retains exact original', () => {
  const original = 'ئ\0\ud800😀';
  const inspection = inspectUnicode(original);
  assert.equal(inspection.counts.unpairedSurrogates, 1);
  assert.equal(createRTLFixture(original).warnings.length, 1);
  assert.ok(createRTLFixture(original).html.includes('ئ��😀'));
  const report = createTextReport(original);
  assert.equal(JSON.parse(JSON.stringify(report)).text, original);
});

test('reports preserve original separately from an unapplied cleanup and are deterministic', () => {
  const original = 'ئ\u200b';
  const options = { direction: 'auto', cleanup: { removeZeroWidthSpace: true }, limit: 1 };
  const report = createTextReport(original, options);
  assert.equal(report.schemaVersion, 1);
  assert.equal(report.text, original);
  assert.equal(report.cleanupPreview.text, 'ئ');
  assert.equal(report.inspection.counts.codePoints, 2);
  assert.equal(report.inspection.rows.length, 1);
  assert.deepEqual(report, createTextReport(original, options));
});

test('invalid inputs/options fail explicitly, including unknown flags and unsafe fixture attributes', () => {
  for (const fn of [segmentGraphemes, inspectUnicode, visibleText, previewCleanup, escapeHTML, createRTLFixture, createTextReport]) {
    assert.throws(() => fn(null), TypeError);
  }
  for (const limit of [0, -1, 1.5, 10001, '2']) assert.throws(() => inspectUnicode('ئ', { limit }), RangeError);
  assert.throws(() => segmentGraphemes('ئ', { locale: 'not_a_tag' }), RangeError);
  assert.throws(() => previewCleanup('ئ', { removeBidi: true }), /Unknown option/);
  assert.throws(() => previewCleanup('ئ', { removeJoiningControls: 'false' }), TypeError);
  assert.throws(() => previewCleanup('ئ', { normalization: 'NFD' }), TypeError);
  assert.throws(() => previewCleanup('ئ', { lineEndings: 'crlf' }), TypeError);
  assert.throws(() => visibleText('ئ', { showSpaces: 0 }), TypeError);
  assert.throws(() => createRTLFixture('ئ', { lang: 'ug" onload="bad' }), TypeError);
  assert.throws(() => createRTLFixture('ئ', { direction: 'rtl; color:red' }), TypeError);
  assert.throws(() => createTextReport('ئ', { direction: false }), TypeError);
  assert.throws(() => inspectUnicode('ئ', []), TypeError);
});

test('old runtimes explicitly report code-point fallback instead of claiming grapheme counts', () => {
  const Segmenter = Intl.Segmenter;
  try {
    Intl.Segmenter = undefined;
    const result = inspectUnicode('e\u0301😀');
    assert.equal(result.segmentation, 'code-point-fallback');
    assert.equal(result.counts.graphemes, null);
    assert.deepEqual(result.graphemes.map((part) => part.segment), ['e', '\u0301', '😀']);
    assert.equal(result.graphemes[2].end, 4);
  } finally { Intl.Segmenter = Segmenter; }
});

test('package self-reference loads in Node without DOM or side effects', async () => {
  const api = await import('@uyghurcommunity/text');
  assert.equal(api.inspectUnicode('ئ').counts.codePoints, 1);
  assert.equal(typeof api.createRTLFixture, 'function');
});
