import { HAMZA, isMark, isVowel, readArabic, withCarrier } from '../shared.js';
import { ARABIC_TO_LATIN, DIGRAPHS, LATIN_TO_ARABIC } from './mapping.js';

const APOSTROPHES = new Set(["'", '’', 'ʼ']);

function fromArabic(source, index, character, context) {
  const carrier = readArabic(source, index, character, context, () => ({ text: "'" }));
  if (carrier) return carrier;
  const mapped = ARABIC_TO_LATIN[character];
  if (!mapped) return undefined;
  const separator = DIGRAPHS.has(context.spelling.slice(-1) + mapped[0]) ? "'" : '';
  return { text: separator + mapped, spelling: mapped, vowel: isVowel(character) };
}

function fromLatin(source, index, character, context) {
  const lower = character.toLowerCase();
  const next = source[index + 1]?.toLowerCase() ?? '';
  if (APOSTROPHES.has(character)) {
    if (!context.inWord) return undefined;
    if (isVowel(LATIN_TO_ARABIC[next])) return { text: HAMZA };
    if (!context.adjacent) return undefined;
    const previous = source[index - 1].toLowerCase();
    if (DIGRAPHS.has(previous + next) && LATIN_TO_ARABIC[next]) return { text: '' };
    return undefined;
  }

  if ((lower === 'e' || lower === 'o' || lower === 'u') && next === '\u0308') {
    return { length: 2, unmapped: true };
  }
  if (lower !== character && lower.toUpperCase() !== character) return undefined;
  // Explicit separators select n+gh or ng+h. A bare overlap has more than one parse.
  const pair = lower + next;
  const third = source[index + 2]?.toLowerCase() ?? '';
  if (pair === 'ng' && third === 'h' && !isMark(source[index + 3])) {
    return { length: 3, candidates: ['ڭھ', 'نغ', 'نگھ'] };
  }
  const digraph = DIGRAPHS.has(pair) && !isMark(third);
  const mapped = LATIN_TO_ARABIC[digraph ? pair : lower];
  if (!mapped) return undefined;
  return { text: withCarrier(mapped, context), length: digraph ? 2 : 1, vowel: isVowel(mapped) };
}

export const rules = { 'arabic:latin': fromArabic, 'latin:arabic': fromLatin };
