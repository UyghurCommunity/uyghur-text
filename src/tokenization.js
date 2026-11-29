import { requireText, readOptions, readLocale, intlSegments } from './internal.js';

function segmenterFor(text, options, granularity) {
  requireText(text);
  const { locale } = readOptions(options, ['locale']);
  const language = readLocale(locale);
  return typeof Intl.Segmenter === 'function' ? new Intl.Segmenter(language, { granularity }) : null;
}

function wordKind(segment, wordLike) {
  if (wordLike) return /^(?:\p{Number}|\p{Punctuation}|\p{Mark}|\p{Format})+$/u.test(segment) &&
    /\p{Number}/u.test(segment) ? 'number' : 'word';
  if (/^\p{White_Space}+$/u.test(segment)) return 'whitespace';
  if (/^\p{Punctuation}+$/u.test(segment)) return 'punctuation';
  return 'other';
}

function* wordParts(text, segmenter) {
  if (segmenter) {
    for (const { segment, index, isWordLike } of intlSegments(segmenter, text)) {
      yield { segment, index, end: index + segment.length, kind: wordKind(segment, isWordLike) };
    }
    return;
  }
  // Attach marks and joiners to a preceding letter/number run. Other values round-trip as tokens.
  const pattern = /[\p{Letter}\p{Number}][\p{Letter}\p{Number}\p{Mark}\u200c\u200d]*|\p{White_Space}+|[\s\S]/gu;
  for (const match of text.matchAll(pattern)) {
    const segment = match[0];
    const index = match.index;
    yield { segment, index, end: index + segment.length, kind: wordKind(segment, /^[\p{Letter}\p{Number}]/u.test(segment)) };
  }
}

export function tokenizeWords(text, options) {
  const segmenter = segmenterFor(text, options, 'word');
  return { mode: segmenter ? 'intl' : 'fallback', tokens: [...wordParts(text, segmenter)] };
}

function* sentenceParts(text, segmenter) {
  if (segmenter) {
    for (const { segment, index } of intlSegments(segmenter, text)) {
      if (!/^\p{White_Space}+$/u.test(segment)) yield { segment, index, end: index + segment.length };
    }
    return;
  }
  const separators = /[.!?؟。！？…]+[\p{Pe}\p{Pf}"']*[\t\p{Zs}]*|\r\n|[\r\n\v\f\u0085\u2028\u2029]/gu;
  let index = 0;
  for (const match of text.matchAll(separators)) {
    const end = match.index + match[0].length;
    const segment = text.slice(index, end);
    if (!/^\p{White_Space}+$/u.test(segment)) yield { segment, index, end };
    index = end;
  }
  if (index < text.length && !/^\p{White_Space}+$/u.test(text.slice(index))) {
    yield { segment: text.slice(index), index, end: text.length };
  }
}

export function tokenizeSentences(text, options) {
  const segmenter = segmenterFor(text, options, 'sentence');
  return { mode: segmenter ? 'intl' : 'fallback', tokens: [...sentenceParts(text, segmenter)] };
}

function* words(text, segmenter) {
  for (const token of wordParts(text, segmenter)) {
    if (token.kind === 'word' || token.kind === 'number') yield token.segment;
  }
}

export function countWords(text, options) {
  const segmenter = segmenterFor(text, options, 'word');
  let count = 0;
  for (const word of words(text, segmenter)) count++;
  return count;
}

export function wordFrequency(text, options) {
  const segmenter = segmenterFor(text, options, 'word');
  const counts = new Map();
  for (const word of words(text, segmenter)) counts.set(word, (counts.get(word) || 0) + 1);
  return Array.from(counts, ([word, count]) => ({ word, count })).sort((a, b) => b.count - a.count);
}

export function countSentences(text, options) {
  const segmenter = segmenterFor(text, options, 'sentence');
  let count = 0;
  for (const sentence of sentenceParts(text, segmenter)) count++;
  return count;
}
