import { requireText, readOptions, readDirection } from './internal.js';
import { inspectUnicode } from './unicode.js';
import { previewCleanup } from './normalization.js';

export { DIRECTIONAL_CONTROLS, INVISIBLE_CHARACTERS, segmentGraphemes, inspectUnicode, visibleText, diffText } from './unicode.js';
export { FONT_FACE_CSS, escapeHTML, createRTLFixture } from './rtl.js';
export { previewCleanup, normalizeUyghur, normalizeWhitespace, normalizePunctuation, createSearchKey } from './normalization.js';
export {
  UYGHUR_ALPHABET, UYGHUR_VOWELS, UYGHUR_CONSONANTS, UYGHUR_HAMZA,
  isUyghurLetter, isUyghurVowel, isUyghurConsonant, analyzeCharacters,
} from './alphabet.js';
export { detectScript, analyzeScripts, isMixedScript } from './scripts.js';
export { tokenizeWords, tokenizeSentences, countWords, wordFrequency } from './tokenization.js';
export { validateUyghur, getTextDiagnostics } from './validation.js';
export { analyzeText } from './statistics.js';
export { previewTransliteration } from './transliteration/index.js';

/** A deterministic report with the original and an unapplied cleanup preview. */
export function createTextReport(text, options) {
  requireText(text);
  const { direction: requestedDirection, cleanup, limit } = readOptions(options, ['direction', 'cleanup', 'limit']);
  return {
    schemaVersion: 1,
    generator: { name: '@uyghurcommunity/text', version: '0.3.1' },
    direction: readDirection(requestedDirection),
    text,
    inspection: inspectUnicode(text, { limit }),
    cleanupPreview: previewCleanup(text, cleanup),
  };
}
