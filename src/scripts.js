import { requireText } from './internal.js';

export function scriptCategory(character) {
  if (/\p{Number}/u.test(character)) return 'number';
  if (/\p{Punctuation}/u.test(character)) return 'punctuation';
  if (/\p{Bidi_Control}/u.test(character)) return 'neutral';
  if (/\p{Script=Arabic}/u.test(character)) return 'arabic';
  if (/\p{Script=Latin}/u.test(character)) return 'latin';
  if (/\p{Script=Cyrillic}/u.test(character)) return 'cyrillic';
  if (/[\p{Script=Common}\p{Script=Inherited}\p{Script=Unknown}]/u.test(character)) return 'neutral';
  return 'other';
}

export function analyzeScripts(text) {
  requireText(text);
  const counts = { arabic: 0, latin: 0, cyrillic: 0, other: 0, number: 0, punctuation: 0, neutral: 0 };
  let total = 0;
  for (const character of text) {
    counts[scriptCategory(character)]++;
    total++;
  }
  const scripts = ['arabic', 'latin', 'cyrillic', 'other'].filter((script) => counts[script] > 0);
  const mixed = scripts.length > 1;
  return {
    script: mixed ? 'mixed' : (scripts[0] ?? 'neutral'),
    scripts, mixed, total, counts,
    distribution: Object.fromEntries(Object.entries(counts).map(([category, count]) => [category, total ? count / total : 0])),
  };
}

export function detectScript(text) {
  return analyzeScripts(text).script;
}

export function isMixedScript(text) {
  return analyzeScripts(text).mixed;
}
