export type Direction = 'auto' | 'rtl' | 'ltr';
export type Normalization = 'none' | 'NFC' | 'NFKC';
export interface Grapheme { segment: string; index: number; end: number }
export interface Segmentation { mode: 'grapheme' | 'code-point-fallback'; segments: Grapheme[] }
export interface UnicodeRow {
  index: number; offset: number; end: number; character: string; codePoint: string; escape: string;
  category: string; label: string | null; display: string; invisible: boolean;
  directionalControl: string | null; joiningControl: boolean; defaultIgnorable: boolean;
  combiningMark: boolean; unpairedSurrogate: boolean;
}
export interface UnicodeCounts {
  utf16Units: number; codePoints: number; graphemes: number | null; invisible: number;
  directionalControls: number; joiningControls: number; defaultIgnorables: number;
  combiningMarks: number; unpairedSurrogates: number;
}
export interface Inspection {
  counts: UnicodeCounts; rows: UnicodeRow[]; truncated: boolean; limit: number;
  segmentation: Segmentation['mode']; graphemes: Grapheme[]; graphemesTruncated: boolean;
  normalized: { NFC: boolean; NFKC: boolean };
}
export interface CleanupOptions {
  normalization?: Normalization;
  removeDirectionalControls?: boolean;
  removeZeroWidthSpace?: boolean;
  removeByteOrderMark?: boolean;
  removeSoftHyphen?: boolean;
  /** Changes Arabic shaping and can break emoji sequences. Off by default. */
  removeJoiningControls?: boolean;
  /** ECMAScript trim; includes edge NBSP and BOM, as well as spaces. */
  trim?: boolean;
  lineEndings?: 'preserve' | 'lf';
}
export interface TextDiff { changed: boolean; prefix: string; removed: string; added: string; suffix: string }
export interface CleanupPreview {
  original: string; text: string; changed: boolean; options: Required<CleanupOptions>;
  changes: { operation: keyof CleanupOptions | 'NFC' | 'NFKC'; count: number | null }[];
  diff: TextDiff;
}
export interface FixtureOptions {
  direction?: Direction; lang?: string; title?: string;
  /** Links a third-party font; font binaries are not included. Defaults to false. */
  includeFontFace?: boolean;
}
export interface RTLFixture {
  direction: Direction; lang: string; html: string; css: string; document: string; warnings: string[];
}
export interface TextReport {
  schemaVersion: 1;
  generator: { name: '@uyghurcommunity/text'; version: '0.3.1' };
  direction: Direction; text: string; inspection: Inspection; cleanupPreview: CleanupPreview;
}
export const DIRECTIONAL_CONTROLS: Readonly<Record<string, string>>;
export const INVISIBLE_CHARACTERS: Readonly<Record<string, string>>;
export const FONT_FACE_CSS: string;
export function segmentGraphemes(text: string, options?: { locale?: string }): Segmentation;
export function inspectUnicode(text: string, options?: { limit?: number; locale?: string }): Inspection;
export function visibleText(text: string, options?: { showSpaces?: boolean }): string;
export function diffText(before: string, after: string): TextDiff;
export function previewCleanup(text: string, options?: CleanupOptions): CleanupPreview;
export function escapeHTML(text: string): string;
export function createRTLFixture(text: string, options?: FixtureOptions): RTLFixture;
export function createTextReport(text: string, options?: { direction?: Direction; cleanup?: CleanupOptions; limit?: number }): TextReport;

export type AlphabetKind = 'vowel' | 'consonant' | 'hamza';
export interface AlphabetEntry {
  readonly character: string;
  readonly kind: AlphabetKind;
  readonly standalone: string;
}
export interface CharacterFrequency { character: string; count: number }
export interface CharacterAnalysis {
  counts: {
    codePoints: number; uyghurLetters: number; vowels: number; consonants: number;
    hamzaCarriers: number; arabicScript: number; otherArabicLetters: number; arabicMarks: number;
  };
  frequency: CharacterFrequency[];
}
export const UYGHUR_ALPHABET: Readonly<Partial<Record<string, AlphabetEntry>>>;
export const UYGHUR_HAMZA: 'ئ';
export const UYGHUR_VOWELS: readonly string[];
export const UYGHUR_CONSONANTS: readonly string[];
export function isUyghurLetter(character: string): boolean;
export function isUyghurVowel(character: string): boolean;
export function isUyghurConsonant(character: string): boolean;
export function analyzeCharacters(text: string): CharacterAnalysis;

export type Script = 'arabic' | 'latin' | 'cyrillic' | 'other';
export type ScriptCategory = Script | 'number' | 'punctuation' | 'neutral';
export type DetectedScript = Script | 'neutral' | 'mixed';
export interface ScriptAnalysis {
  script: DetectedScript; scripts: Script[]; mixed: boolean; total: number;
  counts: Record<ScriptCategory, number>;
  /** Fractions of all code points from 0 to 1. Empty input yields zeros. */
  distribution: Record<ScriptCategory, number>;
}
export function analyzeScripts(text: string): ScriptAnalysis;
export function detectScript(text: string): DetectedScript;
export function isMixedScript(text: string): boolean;

export type TokenizationMode = 'intl' | 'fallback';
export type WordKind = 'word' | 'number' | 'punctuation' | 'whitespace' | 'other';
export interface WordToken extends Grapheme { kind: WordKind }
export interface Tokenization<T> { mode: TokenizationMode; tokens: T[] }
export interface TokenizationOptions { locale?: string }
export interface WordFrequency { word: string; count: number }
export function tokenizeWords(text: string, options?: TokenizationOptions): Tokenization<WordToken>;
export function tokenizeSentences(text: string, options?: TokenizationOptions): Tokenization<Grapheme>;
export function countWords(text: string, options?: TokenizationOptions): number;
export function wordFrequency(text: string, options?: TokenizationOptions): WordFrequency[];

export type PunctuationStyle = 'preserve' | 'ascii' | 'arabic';
export interface NormalizeOptions extends CleanupOptions {
  whitespace?: 'preserve' | 'collapse-horizontal';
  punctuation?: PunctuationStyle;
}
export interface NormalizationPreview extends Omit<CleanupPreview, 'options' | 'changes'> {
  options: Required<NormalizeOptions>;
  changes: { operation: keyof NormalizeOptions | 'NFC' | 'NFKC'; count: number | null }[];
}
export interface SearchKeyOptions {
  normalization?: 'NFC' | 'NFKC';
  lowercase?: boolean;
  punctuation?: PunctuationStyle;
}
export function normalizeUyghur(text: string, options?: NormalizeOptions): NormalizationPreview;
export function normalizeWhitespace(text: string): string;
export function normalizePunctuation(text: string, style?: PunctuationStyle): string;
export function createSearchKey(text: string, options?: SearchKeyOptions): string;

export type DiagnosticCode = 'INVALID_UTF16' | 'UNEXPECTED_CONTROL' | 'INVISIBLE_CHARACTER'
  | 'MIXED_SCRIPT' | 'UNEXPECTED_SCRIPT' | 'SUSPICIOUS_WHITESPACE' | 'OUTSIDE_ALPHABET' | 'NORMALIZATION_DIFFERENCE';
export interface Diagnostic {
  code: DiagnosticCode; severity: 'error' | 'warning' | 'info'; message: string;
  /** UTF-16 start and exclusive end in the original input. */
  index: number; end: number; suggestedAction?: string;
}
export interface DiagnosticOptions {
  alphabet?: string | null;
  expectedScripts?: readonly Script[];
  normalization?: Normalization;
}
export function getTextDiagnostics(text: string, options?: DiagnosticOptions): Diagnostic[];
export function validateUyghur(text: string, options?: DiagnosticOptions): Diagnostic[];

export interface TextStatistics {
  characterCount: number; codePointCount: number; utf16Count: number; graphemeCount: number | null;
  wordCount: number; sentenceCount: number; uniqueWordCount: number;
  segmentation: { graphemes: Segmentation['mode']; words: TokenizationMode; sentences: TokenizationMode };
  characterFrequency: CharacterFrequency[];
  wordFrequency: WordFrequency[];
  scripts: ScriptAnalysis;
}
export function analyzeText(text: string, options?: TokenizationOptions): TextStatistics;

export type WritingSystem = 'arabic' | 'latin' | 'cyrillic';
export interface TransliterationOptions {
  from: WritingSystem;
  to: WritingSystem;
  profile: string;
  onAmbiguity?: 'preserve' | 'error';
}
export interface TransliterationIssue {
  code: 'AMBIGUOUS_SEQUENCE' | 'UNMAPPED_TEXT';
  index: number;
  end: number;
  source: string;
  candidates?: string[];
}
export interface TransliterationPreview {
  original: string;
  text: string;
  issues: TransliterationIssue[];
}
/** With onAmbiguity 'error', throws a TransliterationError with an issues array. */
export function previewTransliteration(text: string, options: TransliterationOptions): TransliterationPreview;
