import { readOptions, requireText } from '../internal.js';
import { isMark } from './shared.js';
import { rules as uly } from './uey-uly-v1/rules.js';
import { rules as usy } from './uey-usy-v1/rules.js';

const profiles = new Map([['uey-uly-v1', uly], ['uey-usy-v1', usy]]);
const sourceScripts = {
  arabic: /\p{Script=Arabic}/u,
  latin: /\p{Script=Latin}/u,
  cyrillic: /\p{Script=Cyrillic}/u,
};
const isLetter = (character) => /\p{L}/u.test(character);

/** Preview an explicitly selected transliteration direction. */
export function previewTransliteration(text, options) {
  requireText(text);
  const { from, to, profile, onAmbiguity = 'preserve' } = readOptions(options, ['from', 'to', 'profile', 'onAmbiguity']);
  if (typeof from !== 'string' || typeof to !== 'string' || !Object.hasOwn(sourceScripts, from) || !Object.hasOwn(sourceScripts, to)) {
    throw new TypeError('from and to must be arabic, latin, or cyrillic');
  }
  const rules = profiles.get(profile);
  if (!rules) throw new TypeError('profile must identify a supported versioned transliteration profile');
  const read = rules[from + ':' + to];
  if (!read) throw new TypeError(`Profile ${profile} does not support ${from} to ${to}`);
  if (onAmbiguity !== 'preserve' && onAmbiguity !== 'error') {
    throw new TypeError('onAmbiguity must be preserve or error');
  }

  const issues = [];
  const output = [];
  const context = { inWord: false, adjacent: false, vowel: false, spelling: '' };
  let hasAmbiguity = false;
  for (let index = 0; index < text.length;) {
    const character = String.fromCodePoint(text.codePointAt(index));
    const matchingLetter = isLetter(character) && sourceScripts[from].test(character);
    const result = read(text, index, character, context);
    const end = index + (result?.length ?? character.length);
    const source = text.slice(index, end);
    if (result?.candidates) {
      issues.push({ code: 'AMBIGUOUS_SEQUENCE', index, end, source, candidates: result.candidates });
      hasAmbiguity = true;
    } else if (result?.unmapped || (!result && matchingLetter)) {
      issues.push({ code: 'UNMAPPED_TEXT', index, end, source });
    }
    output.push(result?.text ?? source);
    if (result || matchingLetter) {
      context.inWord = true;
      context.adjacent = matchingLetter && result?.text !== undefined;
      context.vowel = result?.vowel ?? false;
      context.spelling = result?.spelling ?? '';
    } else {
      const transparent = isMark(character) || character === '\u200C' || character === '\u200D';
      context.inWord = transparent && context.inWord;
      context.vowel = transparent && context.vowel;
      context.adjacent = false;
      context.spelling = '';
    }
    index = end;
  }

  if (onAmbiguity === 'error' && hasAmbiguity) {
    throw Object.assign(new Error('Transliteration contains ambiguous sequences'), {
      name: 'TransliterationError',
      issues,
    });
  }
  return { original: text, text: output.join(''), issues };
}
