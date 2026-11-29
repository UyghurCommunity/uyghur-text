export function requireText(text, name = 'text') {
  if (typeof text !== 'string') throw new TypeError(`${name} must be a string`);
}
export function readOptions(value, keys) {
  if (value === undefined) return {};
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new TypeError('options must be an object');
  for (const key of Object.keys(value)) if (!keys.includes(key)) throw new TypeError(`Unknown option: ${key}`);
  return value;
}
export function readLocale(locale = 'ug') {
  if (typeof locale !== 'string' || !locale) throw new TypeError('locale must be a nonempty BCP 47 language tag');
  // Canonicalization also validates the tag even when Segmenter is unavailable.
  return Intl.getCanonicalLocales(locale)[0];
}
export function codePointLabel(character) {
  return 'U+' + character.codePointAt(0).toString(16).toUpperCase().padStart(4, '0');
}
export function isUnpairedSurrogate(character) {
  const value = character.codePointAt(0);
  return value >= 0xd800 && value <= 0xdfff;
}

export function readDirection(direction = 'auto') {
  if (!['auto', 'rtl', 'ltr'].includes(direction)) throw new TypeError('direction must be auto, rtl, or ltr');
  return direction;
}

/** Iterate shorter runs across hard LF boundaries to avoid repeated full-input copies on older engines. */
export function* intlSegments(segmenter, text) {
  const minimumChunkSize = 8_192;
  let start = 0;
  while (start < text.length) {
    // A break after LF is valid for graphemes, words and sentences, including CRLF.
    const nextLF = text.indexOf('\n', start + minimumChunkSize - 1);
    const end = nextLF === -1 ? text.length : nextLF + 1;
    for (const { segment, index, isWordLike } of segmenter.segment(text.slice(start, end))) {
      yield { segment, index: start + index, isWordLike };
    }
    start = end;
  }
}
