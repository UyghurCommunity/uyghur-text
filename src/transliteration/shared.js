import { UYGHUR_HAMZA, isUyghurVowel } from '../alphabet.js';

export const HAMZA = UYGHUR_HAMZA;
export const isVowel = (character) => character !== undefined && isUyghurVowel(character);
export const isMark = (character) => /\p{M}/u.test(character ?? '');

export function reverseMapping(mapping) {
  return Object.fromEntries(Object.entries(mapping).map(([source, target]) => [target, source]));
}

export function withCarrier(letters, { inWord, vowel }) {
  return isVowel(letters[0]) && (!inWord || vowel) ? HAMZA + letters : letters;
}

export function readArabic(source, index, character, context, medialCarrier) {
  if (character !== HAMZA) return undefined;
  if (!isVowel(source[index + 1])) return { unmapped: true };
  if (!context.inWord) return { text: '' };
  return medialCarrier(context);
}
