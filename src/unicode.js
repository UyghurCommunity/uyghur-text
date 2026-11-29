import { requireText, readOptions, readLocale, codePointLabel, isUnpairedSurrogate, intlSegments } from './internal.js';

/** Unicode labels here describe code points, not resolved Unicode bidi levels. */
export const DIRECTIONAL_CONTROLS = Object.freeze({
  '\u061c': 'ALM', '\u200e': 'LRM', '\u200f': 'RLM', '\u202a': 'LRE', '\u202b': 'RLE',
  '\u202c': 'PDF', '\u202d': 'LRO', '\u202e': 'RLO', '\u2066': 'LRI', '\u2067': 'RLI',
  '\u2068': 'FSI', '\u2069': 'PDI',
});

export const INVISIBLE_CHARACTERS = Object.freeze({
  '\u0000': 'NUL', '\t': 'TAB', '\n': 'LF', '\r': 'CR', ' ': 'SPACE', '\u00a0': 'NBSP',
  '\u00ad': 'SOFT HYPHEN', '\u034f': 'CGJ', '\u180e': 'MVS', '\u200b': 'ZWSP',
  '\u200c': 'ZWNJ', '\u200d': 'ZWJ', '\u2028': 'LINE SEPARATOR', '\u2029': 'PARAGRAPH SEPARATOR',
  '\u202f': 'NARROW NBSP', '\u2060': 'WORD JOINER', '\ufeff': 'BOM / ZWNBSP',
  ...DIRECTIONAL_CONTROLS,
});

function readLimit(limit = 400) {
  if (!Number.isInteger(limit) || limit < 1 || limit > 10000) throw new RangeError('limit must be an integer from 1 to 10000');
  return limit;
}

function* codePointParts(text) {
  let index = 0;
  for (const segment of text) {
    yield { segment, index };
    index += segment.length;
  }
}

export function graphemeParts(text, locale) {
  const language = readLocale(locale);
  if (typeof Intl.Segmenter === 'function') {
    const segmenter = new Intl.Segmenter(language, { granularity: 'grapheme' });
    return { mode: 'grapheme', parts: intlSegments(segmenter, text) };
  }
  return { mode: 'code-point-fallback', parts: codePointParts(text) };
}

/** UTF-16 indices match textarea selection offsets. */
export function segmentGraphemes(text, options) {
  requireText(text);
  const { locale } = readOptions(options, ['locale']);
  const { mode, parts } = graphemeParts(text, locale);
  const segments = Array.from(parts, ({ segment, index }) => ({ segment, index, end: index + segment.length }));
  return { mode, segments };
}

function describeCharacter(character, index, offset) {
  const directionalControl = DIRECTIONAL_CONTROLS[character] || null;
  const joiningControl = character === '\u200c' || character === '\u200d';
  const defaultIgnorable = /\p{Default_Ignorable_Code_Point}/u.test(character);
  const whitespace = /\p{White_Space}/u.test(character);
  const control = /\p{Cc}/u.test(character);
  const combiningMark = /\p{Mark}/u.test(character);
  const unpairedSurrogate = isUnpairedSurrogate(character);
  const invisible = defaultIgnorable || whitespace || control;
  const category = unpairedSurrogate ? 'Unpaired surrogate' : directionalControl ? 'Directional control'
    : joiningControl ? 'Joining control' : control ? 'Control character' : whitespace ? 'Whitespace'
    : defaultIgnorable ? 'Default ignorable' : combiningMark ? 'Combining mark'
    : /\p{Script=Arabic}/u.test(character) ? 'Arabic script' : /\p{Script=Latin}/u.test(character) ? 'Latin script'
    : /\p{Number}/u.test(character) ? 'Number' : /\p{Punctuation}/u.test(character) ? 'Punctuation' : 'Symbol / other';
  const label = INVISIBLE_CHARACTERS[character] || (unpairedSurrogate ? 'UNPAIRED SURROGATE' : invisible ? codePointLabel(character) : null);
  return {
    index, offset, end: offset + character.length, character,
    codePoint: codePointLabel(character), escape: character.length === 2
      ? `\\u{${character.codePointAt(0).toString(16).toUpperCase()}}`
      : `\\u${character.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0')}`,
    category, label, display: label ? `[${label}]` : character,
    invisible, directionalControl, joiningControl, defaultIgnorable, combiningMark, unpairedSurrogate,
  };
}

export function inspectUnicode(text, options) {
  requireText(text);
  const { limit: requestedLimit, locale } = readOptions(options, ['limit', 'locale']);
  const limit = readLimit(requestedLimit);
  const { mode, parts } = graphemeParts(text, locale);
  const graphemes = [];
  let segmentCount = 0;
  for (const { segment, index } of parts) {
    if (segmentCount < limit) graphemes.push({ segment, index, end: index + segment.length });
    segmentCount++;
  }
  const counts = { utf16Units: text.length, codePoints: 0, graphemes: mode === 'grapheme' ? segmentCount : null,
    invisible: 0, directionalControls: 0, joiningControls: 0, defaultIgnorables: 0, combiningMarks: 0, unpairedSurrogates: 0 };
  const rows = [];
  let offset = 0;
  for (const character of text) {
    const row = describeCharacter(character, counts.codePoints, offset);
    if (rows.length < limit) rows.push(row);
    counts.codePoints++;
    counts.invisible += Number(row.invisible);
    counts.directionalControls += Number(Boolean(row.directionalControl));
    counts.joiningControls += Number(row.joiningControl);
    counts.defaultIgnorables += Number(row.defaultIgnorable);
    counts.combiningMarks += Number(row.combiningMark);
    counts.unpairedSurrogates += Number(row.unpairedSurrogate);
    offset = row.end;
  }
  return {
    counts, rows, truncated: counts.codePoints > limit, limit,
    segmentation: mode, graphemes, graphemesTruncated: segmentCount > limit,
    normalized: { NFC: text === text.normalize('NFC'), NFKC: text === text.normalize('NFKC') },
  };
}

/** Make invisible code points explicit; this output is a display aid, not a round-trip encoding. */
export function visibleText(text, options) {
  requireText(text);
  const { showSpaces = true } = readOptions(options, ['showSpaces']);
  if (typeof showSpaces !== 'boolean') throw new TypeError('showSpaces must be a boolean');
  return Array.from(text, (character) => {
    if (character === ' ' && !showSpaces) return ' ';
    const row = describeCharacter(character, 0, 0);
    if (!row.invisible && !row.unpairedSurrogate) return character;
    return row.display + (character === '\n' || character === '\r' || character === '\u2028' || character === '\u2029' ? '\n' : '');
  }).join('');
}

/** A compact contiguous replacement with boundaries at graphemes (code points on fallback). */
export function diffText(before, after) {
  requireText(before, 'before'); requireText(after, 'after');
  if (before === after) return { changed: false, prefix: before, removed: '', added: '', suffix: '' };
  const a = Array.from(graphemeParts(before).parts, ({ segment }) => segment);
  const b = Array.from(graphemeParts(after).parts, ({ segment }) => segment);
  let prefixLength = 0;
  while (prefixLength < a.length && prefixLength < b.length && a[prefixLength] === b[prefixLength]) prefixLength++;
  let suffixLength = 0;
  while (suffixLength < a.length - prefixLength && suffixLength < b.length - prefixLength
    && a[a.length - 1 - suffixLength] === b[b.length - 1 - suffixLength]) suffixLength++;
  return { changed: before !== after, prefix: a.slice(0, prefixLength).join(''),
    removed: a.slice(prefixLength, a.length - suffixLength).join(''),
    added: b.slice(prefixLength, b.length - suffixLength).join(''),
    suffix: suffixLength ? a.slice(a.length - suffixLength).join('') : '' };
}
