import { requireText, readOptions, codePointLabel, isUnpairedSurrogate } from './internal.js';
import { DIRECTIONAL_CONTROLS, INVISIBLE_CHARACTERS, diffText } from './unicode.js';
import { UYGHUR_ALPHABET } from './alphabet.js';
import { scriptCategory } from './scripts.js';

const SCRIPT_NAMES = ['arabic', 'latin', 'cyrillic', 'other'];
const HORIZONTAL_SPACE = /\p{Zs}/u;

export function getTextDiagnostics(text, options) {
  requireText(text);
  const { alphabet = null, expectedScripts, normalization = 'NFC' } = readOptions(
    options, ['alphabet', 'expectedScripts', 'normalization'],
  );
  if (alphabet !== null) requireText(alphabet, 'alphabet');
  if (expectedScripts !== undefined && (!Array.isArray(expectedScripts) ||
    Array.from(expectedScripts).some((script) => !SCRIPT_NAMES.includes(script)))) {
    throw new TypeError('expectedScripts must be an array of arabic, latin, cyrillic, or other');
  }
  if (!['none', 'NFC', 'NFKC'].includes(normalization)) throw new TypeError('normalization must be none, NFC, or NFKC');

  const allowedLetters = alphabet === null ? null : new Set(alphabet);
  const allowedScripts = expectedScripts === undefined ? null : new Set(expectedScripts);
  const diagnostics = [];
  const seenScripts = new Set();
  let index = 0;
  for (const character of text) {
    const end = index + character.length;
    const point = codePointLabel(character);
    const report = (code, severity, message, suggestedAction) => {
      diagnostics.push({ code, severity, message, index, end, suggestedAction });
    };
    if (isUnpairedSurrogate(character)) {
      report('INVALID_UTF16', 'error', `Unpaired surrogate ${point}.`, 'Check the source encoding or replace the damaged code unit.');
    } else if (/\p{Cc}/u.test(character) && !/[\t\r\n]/u.test(character)) {
      report('UNEXPECTED_CONTROL', 'warning', `Unexpected control ${point}.`, 'Check whether this control belongs in the text.');
    } else if (/\p{Default_Ignorable_Code_Point}/u.test(character)) {
      const label = INVISIBLE_CHARACTERS[character] ?? point;
      report('INVISIBLE_CHARACTER', DIRECTIONAL_CONTROLS[character] ? 'warning' : 'info',
        `Invisible character ${label}.`, 'Check its effect on joining, display, or direction before editing.');
    }

    if ((character !== ' ' && HORIZONTAL_SPACE.test(character)) ||
      /[\u2028\u2029]/u.test(character) || (character === ' ' && text[index - 1] === ' ' && text[index - 2] !== ' ')) {
      report('SUSPICIOUS_WHITESPACE', 'info', character === ' ' ? 'Consecutive ASCII spaces.' : `Nonstandard whitespace ${point}.`,
        'Check whether the spacing or break is intentional.');
    }

    const script = scriptCategory(character);
    if (SCRIPT_NAMES.includes(script) && !seenScripts.has(script)) {
      if (allowedScripts && !allowedScripts.has(script)) {
        report('UNEXPECTED_SCRIPT', 'warning', `Found ${script} script outside the configured scripts.`, 'Check the script or update the expected scripts.');
      } else if (!allowedScripts && seenScripts.size) {
        report('MIXED_SCRIPT', 'warning', `Found ${script} script alongside ${[...seenScripts].join(', ')}.`, 'Check whether the mixture is intentional.');
      }
      seenScripts.add(script);
    }
    if (allowedLetters && /\p{Letter}/u.test(character) && !allowedLetters.has(character)) {
      report('OUTSIDE_ALPHABET', 'info', `Letter ${point} is outside the configured alphabet.`, 'Check the code point against the configured repertoire.');
    }
    index = end;
  }

  if (normalization !== 'none') {
    const normalized = text.normalize(normalization);
    if (normalized !== text) {
      const { prefix, removed } = diffText(text, normalized);
      diagnostics.push({
        code: 'NORMALIZATION_DIFFERENCE', severity: 'info', index: prefix.length, end: prefix.length + removed.length,
        message: `The text changes under ${normalization}.`, suggestedAction: `Preview ${normalization} before applying it.`,
      });
    }
  }
  return diagnostics.sort((a, b) => a.index - b.index);
}

const UYGHUR_REPERTOIRE = Object.keys(UYGHUR_ALPHABET).join('');

export function validateUyghur(text, options) {
  const { alphabet = UYGHUR_REPERTOIRE, expectedScripts, normalization } = readOptions(
    options, ['alphabet', 'expectedScripts', 'normalization'],
  );
  return getTextDiagnostics(text, { alphabet, expectedScripts, normalization });
}
