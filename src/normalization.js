import { requireText, readOptions } from './internal.js';
import { DIRECTIONAL_CONTROLS, diffText } from './unicode.js';

const CLEANUP_DEFAULTS = Object.freeze({
  normalization: 'none', removeDirectionalControls: false, removeZeroWidthSpace: false,
  removeByteOrderMark: false, removeSoftHyphen: false, removeJoiningControls: false,
  trim: false, lineEndings: 'preserve',
});

function cleanupOptions(value) {
  const requested = readOptions(value, Object.keys(CLEANUP_DEFAULTS));
  const options = { ...CLEANUP_DEFAULTS, ...requested };
  if (!['none', 'NFC', 'NFKC'].includes(options.normalization)) throw new TypeError('normalization must be none, NFC, or NFKC');
  if (!['preserve', 'lf'].includes(options.lineEndings)) throw new TypeError('lineEndings must be preserve or lf');
  for (const key of Object.keys(CLEANUP_DEFAULTS).filter((key) => !['normalization', 'lineEndings'].includes(key))) {
    if (typeof options[key] !== 'boolean') throw new TypeError(`${key} must be a boolean`);
  }
  return options;
}

function applyCleanup(text, options, changes) {
  let result = text;
  const removals = [
    ['removeDirectionalControls', (char) => Boolean(DIRECTIONAL_CONTROLS[char])],
    ['removeZeroWidthSpace', (char) => char === '\u200b'],
    ['removeByteOrderMark', (char) => char === '\ufeff'],
    ['removeSoftHyphen', (char) => char === '\u00ad'],
    ['removeJoiningControls', (char) => char === '\u200c' || char === '\u200d'],
  ];
  for (const [operation, matches] of removals) {
    if (!options[operation]) continue;
    let count = 0;
    result = Array.from(result, (char) => { if (matches(char)) { count++; return ''; } return char; }).join('');
    if (count) changes.push({ operation, count });
  }
  if (options.lineEndings === 'lf') {
    const matches = result.match(/\r\n|\r/g);
    if (matches) { result = result.replace(/\r\n|\r/g, '\n'); changes.push({ operation: 'lineEndings', count: matches.length }); }
  }
  if (options.trim) {
    // String.trim also removes BOM and NBSP at the edges; this is explicit and documented.
    const trimmed = result.trim();
    if (trimmed !== result) {
      changes.push({ operation: 'trim', count: Array.from(result).length - Array.from(trimmed).length });
      result = trimmed;
    }
  }
  if (options.normalization !== 'none') {
    const normalized = result.normalize(options.normalization);
    if (normalized !== result) changes.push({ operation: options.normalization, count: null });
    result = normalized;
  }
  return result;
}

function makePreview(original, text, options, changes) {
  return { original, text, changed: original !== text, options, changes, diff: diffText(original, text) };
}

export function previewCleanup(text, requestedOptions) {
  requireText(text);
  const options = cleanupOptions(requestedOptions);
  const changes = [];
  return makePreview(text, applyCleanup(text, options, changes), options, changes);
}

function replaceRuns(text, pattern, replacement, operation, changes) {
  let count = 0;
  const result = text.replace(pattern, (value) => {
    if (value !== replacement) count++;
    return replacement;
  });
  if (count) changes.push({ operation, count });
  return result;
}

export function normalizeWhitespace(text) {
  requireText(text);
  return replaceRuns(text, /[\t\p{Zs}]+/gu, ' ', 'whitespace', []);
}

const PUNCTUATION = Object.freeze({
  ascii: Object.freeze({ '،': ',', '؛': ';', '؟': '?' }),
  arabic: Object.freeze({ ',': '،', ';': '؛', '?': '؟' }),
});

function readPunctuation(style) {
  if (!['preserve', 'ascii', 'arabic'].includes(style)) throw new TypeError('punctuation must be preserve, ascii, or arabic');
  return style;
}

function applyPunctuation(text, style, changes) {
  if (style === 'preserve') return text;
  let count = 0;
  const result = text.replace(style === 'ascii' ? /[،؛؟]/g : /[,;?]/g, (character) => {
    count++;
    return PUNCTUATION[style][character];
  });
  if (count) changes.push({ operation: 'punctuation', count });
  return result;
}

export function normalizePunctuation(text, style = 'preserve') {
  requireText(text);
  return applyPunctuation(text, readPunctuation(style), []);
}

export function normalizeUyghur(text, requestedOptions) {
  requireText(text);
  const { whitespace = 'preserve', punctuation = 'preserve', ...legacy } = readOptions(
    requestedOptions, [...Object.keys(CLEANUP_DEFAULTS), 'whitespace', 'punctuation'],
  );
  if (!['preserve', 'collapse-horizontal'].includes(whitespace)) {
    throw new TypeError('whitespace must be preserve or collapse-horizontal');
  }
  const cleanup = Object.fromEntries(Object.entries(legacy).filter(([, value]) => value !== undefined));
  const options = { ...cleanupOptions(cleanup), whitespace, punctuation: readPunctuation(punctuation) };
  const changes = [];
  let result = applyCleanup(text, options, changes);
  if (whitespace === 'collapse-horizontal') result = replaceRuns(result, /[\t\p{Zs}]+/gu, ' ', 'whitespace', changes);
  result = applyPunctuation(result, punctuation, changes);
  return makePreview(text, result, options, changes);
}

export function createSearchKey(text, options) {
  requireText(text);
  const { normalization = 'NFC', lowercase = false, punctuation = 'preserve', whitespace = 'horizontal' } = readOptions(
    options, ['normalization', 'lowercase', 'punctuation', 'whitespace'],
  );
  if (!['NFC', 'NFKC'].includes(normalization)) throw new TypeError('normalization must be NFC or NFKC');
  if (typeof lowercase !== 'boolean') throw new TypeError('lowercase must be a boolean');
  if (!['horizontal', 'all'].includes(whitespace)) throw new TypeError('whitespace must be horizontal or all');
  const normalized = text.normalize(normalization);
  let key = whitespace === 'all'
    ? normalized.replace(/\p{White_Space}+/gu, ' ')
    : normalizeWhitespace(normalized.replace(/\r\n?/g, '\n'));
  // Unicode White_Space excludes FEFF. Retain BOM and all other ignorables in search keys.
  key = key.replace(/^\p{White_Space}+/u, '').replace(/(\P{White_Space})\p{White_Space}+$/u, '$1');
  key = normalizePunctuation(key, punctuation);
  return lowercase ? key.toLowerCase().normalize(normalization) : key;
}
