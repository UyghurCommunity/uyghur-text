import { readOptions, requireText } from './internal.js';
import { analyzeCharacters } from './alphabet.js';
import { analyzeScripts } from './scripts.js';
import { countSentences, wordFrequency } from './tokenization.js';
import { graphemeParts } from './unicode.js';

export function analyzeText(text, options) {
  requireText(text);
  const { locale } = readOptions(options, ['locale']);
  const { mode, parts } = graphemeParts(text, locale);
  let graphemeCount = null;
  if (mode === 'grapheme') {
    graphemeCount = 0;
    for (const part of parts) graphemeCount++;
  }
  const characters = analyzeCharacters(text);
  const words = wordFrequency(text, { locale });
  return {
    characterCount: characters.counts.codePoints,
    codePointCount: characters.counts.codePoints,
    utf16Count: text.length,
    graphemeCount,
    wordCount: words.reduce((total, { count }) => total + count, 0),
    sentenceCount: countSentences(text, { locale }),
    uniqueWordCount: words.length,
    segmentation: {
      graphemes: mode,
      words: mode === 'grapheme' ? 'intl' : 'fallback',
      sentences: mode === 'grapheme' ? 'intl' : 'fallback',
    },
    characterFrequency: characters.frequency,
    wordFrequency: words,
    scripts: analyzeScripts(text),
  };
}
