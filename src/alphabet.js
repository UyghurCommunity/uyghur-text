import { requireText } from './internal.js';

export const UYGHUR_HAMZA = 'ئ';
export const UYGHUR_VOWELS = Object.freeze([...'اەوۇۆۈېى']);
const LETTER_ORDER = 'اەبپتجچخدرزژسشغفقكگڭلمنھئوۇۆۈۋېىي';

// The modern Arabic-script repertoire, with a separate entry for the hamza carrier.
// Sources and encoding conventions are documented in docs/api.md.
const entries = Array.from(LETTER_ORDER, (character) => {
  const kind = character === UYGHUR_HAMZA ? 'hamza'
    : UYGHUR_VOWELS.includes(character) ? 'vowel' : 'consonant';
  return [character, Object.freeze({
    character, kind, standalone: kind === 'vowel' ? UYGHUR_HAMZA + character : character,
  })];
});
export const UYGHUR_ALPHABET = Object.freeze(Object.setPrototypeOf(Object.fromEntries(entries), null));
export const UYGHUR_CONSONANTS = Object.freeze(
  Object.values(UYGHUR_ALPHABET).filter(({ kind }) => kind === 'consonant').map(({ character }) => character),
);

export function isUyghurLetter(character) {
  requireText(character, 'character');
  return Object.hasOwn(UYGHUR_ALPHABET, character);
}

export function isUyghurVowel(character) {
  requireText(character, 'character');
  return UYGHUR_ALPHABET[character]?.kind === 'vowel';
}

export function isUyghurConsonant(character) {
  requireText(character, 'character');
  return UYGHUR_ALPHABET[character]?.kind === 'consonant';
}

export function analyzeCharacters(text) {
  requireText(text);
  const counts = {
    codePoints: 0, uyghurLetters: 0, vowels: 0, consonants: 0, hamzaCarriers: 0,
    arabicScript: 0, otherArabicLetters: 0, arabicMarks: 0,
  };
  const frequency = new Map();
  for (const character of text) {
    counts.codePoints++;
    frequency.set(character, (frequency.get(character) || 0) + 1);
    const kind = UYGHUR_ALPHABET[character]?.kind;
    if (kind) counts.uyghurLetters++;
    if (kind === 'vowel') counts.vowels++;
    if (kind === 'consonant') counts.consonants++;
    if (kind === 'hamza') counts.hamzaCarriers++;
    if (/\p{Script=Arabic}/u.test(character)) counts.arabicScript++;
    if (!kind && /\p{Script_Extensions=Arabic}/u.test(character) && /\p{Letter}/u.test(character)) counts.otherArabicLetters++;
    if (/\p{Script_Extensions=Arabic}/u.test(character) && /\p{Mark}/u.test(character)) counts.arabicMarks++;
  }
  return {
    counts,
    frequency: Array.from(frequency, ([character, count]) => ({ character, count }))
      .sort((a, b) => b.count - a.count),
  };
}
