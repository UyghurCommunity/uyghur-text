import { HAMZA, isMark, isVowel, readArabic, withCarrier } from '../shared.js';
import { ARABIC_TO_CYRILLIC, CYRILLIC_TO_ARABIC, CONTEXTUAL_TO_CYRILLIC, CONTEXTUAL_TO_ARABIC } from './mapping.js';

function fromArabic(source, index, character, context) {
  const carrier = readArabic(source, index, character, context, ({ vowel }) => (
    vowel ? { text: '' } : { candidates: ['', 'ъ'] }
  ));
  if (carrier) return carrier;
  const pair = CONTEXTUAL_TO_CYRILLIC[source.slice(index, index + 2)];
  if (pair && !isMark(source[index + 2])) return { text: pair, length: 2, vowel: true };
  const mapped = ARABIC_TO_CYRILLIC[character];
  if (mapped) return { text: mapped, vowel: isVowel(character) };
}

function fromCyrillic(source, index, character, context) {
  const lower = character.toLowerCase();
  const next = source[index + 1]?.toLowerCase() ?? '';
  if ((lower === 'е' && next === '\u0308') || (lower === 'и' && next === '\u0306')) {
    return { length: 2, unmapped: true };
  }
  if (lower === 'ъ' && context.inWord && isVowel(CYRILLIC_TO_ARABIC[next])) {
    return { candidates: [HAMZA, ''] };
  }
  const mapped = CONTEXTUAL_TO_ARABIC[lower] ?? CYRILLIC_TO_ARABIC[lower];
  if (mapped) return { text: withCarrier(mapped, context), vowel: isVowel(mapped.at(-1)) };
}

export const rules = { 'arabic:cyrillic': fromArabic, 'cyrillic:arabic': fromCyrillic };
