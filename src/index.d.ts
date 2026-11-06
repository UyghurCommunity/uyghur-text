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
  generator: { name: '@uyghurcommunity/text'; version: '0.1.0' };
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
