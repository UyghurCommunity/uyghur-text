# API reference

Import these functions and constants from `@uyghurcommunity/text`, or serve `src/index.js` and import it by URL. The package has one ESM entry point and ships TypeScript declarations.

Text and character arguments are strings. Invalid option types, values and unknown option names throw. Locale options use a BCP 47 tag and default to `ug`. All ranges use JavaScript UTF-16 code units and an exclusive end, so `text.slice(index, end)` works even after supplementary-plane characters. The legacy inspector's rows use `offset` for the UTF-16 start and `index` for the code-point ordinal.

## Alphabet

| Export | Contract |
| --- | --- |
| `UYGHUR_ALPHABET` | Frozen map from a base code point to a frozen `{ character, kind, standalone }` entry. The repertoire has 8 vowel bases, 24 consonants and the hamza carrier. A vowel's standalone form is the carrier followed by the vowel base. Missing keys return `undefined`. |
| `UYGHUR_VOWELS`, `UYGHUR_CONSONANTS`, `UYGHUR_HAMZA` | Frozen arrays of base vowels and consonants, and the hamza carrier string `ئ` (U+0626). |
| `isUyghurLetter(character)` | Tests exact membership in the map, including the carrier. Empty strings, multicode-point strings and presentation forms return false. |
| `isUyghurVowel(character)`, `isUyghurConsonant(character)` | Test exact membership in the corresponding class. The carrier has its own class. |
| `analyzeCharacters(text)` | Returns `{ counts, frequency }`. Frequency rows are `{ character, count }` in descending frequency, with ties in first-occurrence order. |

Counts include `codePoints`, `uyghurLetters`, `vowels`, `consonants`, `hamzaCarriers`, `arabicScript`, `otherArabicLetters`, and `arabicMarks`. `arabicScript` uses the primary Unicode Script property. `otherArabicLetters` counts letters outside the repertoire with Arabic in Script_Extensions. `arabicMarks` uses Script_Extensions to include shared combining marks. These classifications overlap, and letters in the Uyghur repertoire can also occur in other languages.

The base repertoire uses the modern Arabic-script alphabet charted by BGN/PCGN and Unicode CLDR. The vowel sequences use yeh with hamza above followed by the intended base, as documented in the WG2 proposal, including `ئە` (U+0626 U+06D5) and `ئى` (U+0626 U+0649). The source tables disagree on the numeric codes for these bases. The implementation uses the nominal Unicode sequences corroborated by the compatibility decompositions of U+FBEC and U+FBF9. The WG2 proposal describes the orthography independently of the status of its proposed named sequences. [BGN/PCGN agreement](https://assets.publishing.service.gov.uk/media/65f317e99d99de001d03df0c/Uyghur_romanization.pdf) · [Unicode CLDR Uyghur exemplars](https://unicode.org/cldr/charts/42/summary/ug.html) · [ISO/IEC WG2 N4218](https://www.unicode.org/wg2/docs/n4218.pdf)

## Scripts

| Export | Contract |
| --- | --- |
| `detectScript(text)` | Returns `arabic`, `latin`, `cyrillic`, `other`, `neutral` or `mixed`. |
| `analyzeScripts(text)` | Returns `{ script, scripts, mixed, total, counts, distribution }`. `scripts` lists the represented script buckets in Arabic, Latin, Cyrillic, other order. |
| `isMixedScript(text)` | True when at least two script buckets are represented. |

Every code point is counted once. Unicode General_Category numbers and punctuation take precedence, then the primary Script property determines Arabic, Latin, Cyrillic, other or neutral. Bidi controls, including Arabic Letter Mark, are neutral for detection. Common, Inherited and Unknown also fall into neutral, including most emoji, spaces and orphan combining marks. Mixing is computed across the four named buckets, so two scripts within `other` are grouped. `distribution` divides each bucket by all code points and uses fractions between 0 and 1, with zeros for empty text. Arabic script detection does not identify Uyghur as a language.

## Tokenization and statistics

| Export | Contract |
| --- | --- |
| `tokenizeWords(text, { locale? })` | Returns `{ mode, tokens }`. Each token has `segment`, `index`, `end` and a `kind` of `word`, `number`, `punctuation`, `whitespace` or `other`. Joining all segments reconstructs the input. |
| `tokenizeSentences(text, { locale? })` | Returns `{ mode, tokens }` with `segment`, `index` and `end`. Sentence segments retain punctuation and any attached whitespace. Whitespace-only segments are omitted. |
| `segmentGraphemes(text, { locale? })` | Returns `{ mode, segments }`. Each segment has `segment`, `index` and `end`. Modes are `grapheme` and `code-point-fallback`. |
| `countWords(text, { locale? })` | Counts `word` and `number` tokens. |
| `wordFrequency(text, { locale? })` | Counts exact, case-sensitive token strings for the same two kinds. Returns `{ word, count }` rows, descending by count, with ties in first-occurrence order. |
| `analyzeText(text, { locale? })` | Returns character, code point, UTF-16, grapheme, word, sentence and unique-word counts, character and word frequencies, script analysis, and segmentation modes. |

`characterCount` and `codePointCount` both count JavaScript string iteration values, including each unpaired surrogate. `utf16Count` is `text.length`. `graphemeCount` counts extended grapheme clusters when available, or is `null` in the fallback. Character frequency counts code points. Unique words use the same exact comparisons as word frequency.

`Intl.Segmenter` provides boundaries based on the runtime's ICU and Unicode data. Word-like tokens consisting of numbers with optional punctuation, marks or formats are classified as `number`. Some numeric-looking strings, such as emoji keycaps, can be classified differently by the engine. For long multiline input, segmentation runs across chunks ending at hard LF boundaries and returns whole-input offsets. Long uninterrupted lines still depend on engine performance. The SDK provides Unicode segmentation without morphological analysis or Uyghur-specific sentence parsing. [UAX #29](https://www.unicode.org/reports/tr29/)

When `Intl.Segmenter` is unavailable, word and sentence mode is `fallback`. The word fallback groups letter and number runs with following marks and joining controls, groups Unicode whitespace, and emits remaining code points separately. The sentence fallback splits on runs of `.`, `!`, `?`, `؟`, `。`, `！`, `？` or `…` with attached closing punctuation and horizontal space, plus CRLF, CR, LF, line tabulation, form feed, next line, line separator and paragraph separator. Abbreviations, decimals, mixed-script transitions and emoji can yield different boundaries. The grapheme fallback emits one string-iteration value per segment.

## Normalization

| Export | Contract |
| --- | --- |
| `previewCleanup(text, options?)` | Legacy preview. Returns `{ original, text, changed, options, changes, diff }`. Defaults to a no-op. |
| `normalizeUyghur(text, options?)` | Same preview structure with two additional options, `whitespace: 'preserve' \| 'collapse-horizontal'` and `punctuation: 'preserve' \| 'ascii' \| 'arabic'`. Both default to preserve. An explicit `undefined` selects the default for an optional property. |
| `normalizeWhitespace(text)` | Replaces each run of tabs or Unicode space separators with one ASCII space. Retains line breaks, BOM and other format controls. |
| `normalizePunctuation(text, style?)` | Converts only comma, semicolon and question mark between their ASCII and Arabic forms. Defaults to `preserve`. |
| `createSearchKey(text, options?)` | Defaults to NFC, CR/CRLF → LF, horizontal whitespace collapse and Unicode White_Space trimming at the edges. Optional `normalization: 'NFKC'`, `lowercase: true` and `punctuation` alter the key. |

The legacy pipeline runs selected removals, optional line-ending conversion, optional ECMAScript trim and then NFC or NFKC. `normalizeUyghur` appends horizontal whitespace collapse and punctuation mapping in that order. See the [legacy cleanup option table](../README.md#cleanup-is-opt-in) for each control removal. `changes` records the number of modified runs for horizontal whitespace, replacements for punctuation, and `null` for NFC/NFKC. `diff` describes one contiguous changed range at grapheme boundaries when available.

NFC preserves canonical equivalence while allowing the original code-point sequence to change. NFKC also folds compatibility forms such as Arabic presentation ligatures, fullwidth characters, certain spaces and circled digits. Punctuation replacement is context-free and can affect numbers, code or URLs. Whitespace collapse can change layout and break opportunities. The preview retains the original string for inspection or restoration. [UAX #15](https://www.unicode.org/reports/tr15/)

Default previews preserve all code points. The search key retains BOM, script controls and joining controls. Neither API strips Arabic letters, hamza or combining marks as a class. Unicode normalization can compose or decompose them. Search keys are derived values for indexing. Case conversion uses JavaScript's default Unicode lowercasing.

## Validation

`getTextDiagnostics(text, options?)` reports text properties. `validateUyghur(text, options?)` uses the same engine with the Uyghur Arabic-script repertoire enabled by default. Each item has `code`, `severity`, `message`, `index`, `end` and an optional `suggestedAction`. Results are ordered by UTF-16 start. A pristine result is an empty array.

| Option | Behavior |
| --- | --- |
| `expectedScripts?: readonly Script[]` | Omit to flag each additional script bucket at first occurrence. Pass a list drawn from `arabic`, `latin`, `cyrillic` and `other` to allow mixtures within that list and flag each unlisted bucket once. An empty list permits neutral, punctuation and numbers only. |
| `alphabet?: string \| null` | A string of allowed code points. Every Unicode letter outside it is reported. Use `null` to disable the alphabet check, which is the default for `getTextDiagnostics`. |
| `normalization?: 'none' \| 'NFC' \| 'NFKC'` | Default NFC. A single diagnostic covers the contiguous original range that differs. |

| Code | Trigger |
| --- | --- |
| `INVALID_UTF16` | Unpaired surrogate, severity error. |
| `UNEXPECTED_CONTROL` | C0/C1 control other than tab, CR or LF, severity warning. |
| `INVISIBLE_CHARACTER` | Unicode default-ignorable code point, severity info or warning for a bidi control. Valid joins and variation selectors may be reported. |
| `MIXED_SCRIPT` / `UNEXPECTED_SCRIPT` | Additional or unlisted script bucket, severity warning. |
| `SUSPICIOUS_WHITESPACE` | Non-ASCII space separator, Unicode line or paragraph separator, or the second ASCII space of a repeated run, severity info. |
| `OUTSIDE_ALPHABET` | Letter outside the configured repertoire, severity info. |
| `NORMALIZATION_DIFFERENCE` | Result differs under the requested normalization form, severity info. |

These checks describe Unicode text properties. They do not evaluate grammar or spelling, resolve bidi embedding levels, or certify safe identifiers. [UAX #9](https://www.unicode.org/reports/tr9/)

## Transliteration

`previewTransliteration(text, { from, to, profile, onAmbiguity? })` returns `{ original, text, issues }`. Both scripts are explicit `WritingSystem` values, `'arabic'`, `'latin'` or `'cyrillic'`. Each supported versioned profile defines its permitted directions.

| Profile | Supported directions | Rules and limits |
| --- | --- | --- |
| `uey-uly-v1` | `arabic` → `latin` and `latin` → `arabic` | [UEY ↔ ULY v1](../src/transliteration/uey-uly-v1/README.md) |
| `uey-usy-v1` | `arabic` → `cyrillic` and `cyrillic` → `arabic` | [UEY ↔ USY v1](../src/transliteration/uey-usy-v1/README.md) |

- `AMBIGUOUS_SEQUENCE` reports a span with competing readings. Its `candidates` array lists possible target-script replacements. An empty string in that array signifies omission. The default `onAmbiguity: 'preserve'` leaves the span in the original script.
- `UNMAPPED_TEXT` reports a source-script span outside the profile and keeps it verbatim.
- `onAmbiguity: 'error'` throws an error named `TransliterationError` with an `issues` array whenever any ambiguity is present. It returns no preview on that path. Unmapped-only input still returns a preview.
- Every issue contains `index`, exclusive `end` and the exact `source`. Offsets use the original UTF-16 string. Punctuation, numbers, other scripts, joining controls and combining marks pass through except for an apostrophe with an explicit profile role. Script selection does not identify languages within the same script. Select Uyghur spans before converting same-script multilingual material.

The Uyghur forms in these examples need native-speaker review.

```js
import { previewTransliteration } from '@uyghurcommunity/text';

const preview = previewTransliteration('سائەت', {
  from: 'arabic', to: 'latin', profile: 'uey-uly-v1',
});
console.log(preview.text); // sa'et

const fromCyrillic = previewTransliteration('Әли', {
  from: 'cyrillic', to: 'arabic', profile: 'uey-usy-v1',
});
console.log(fromCyrillic.text); // ئەلى

const ambiguous = previewTransliteration('🙂 ngh', {
  from: 'latin', to: 'arabic', profile: 'uey-uly-v1',
});
console.log(ambiguous.text);       // 🙂 ngh
console.log(ambiguous.issues[0]);  // { code: 'AMBIGUOUS_SEQUENCE', index: 3, end: 6,
                                 //   source: 'ngh', candidates: ['ڭھ', 'نغ', 'نگھ'] }
```

## Legacy Unicode and RTL exports

| Export | Contract |
| --- | --- |
| `inspectUnicode(text, { limit?, locale? })` | Full counts and normalization status with limited inspection rows and grapheme segments. Limit defaults to 400 and ranges from 1 through 10,000. |
| `visibleText(text, { showSpaces? })` | Display-only labels for invisible characters and malformed code units. `showSpaces` defaults to true. |
| `diffText(before, after)` | `{ changed, prefix, removed, added, suffix }`. Concatenate prefix, the relevant changed text and suffix to reconstruct the original or result. |
| `escapeHTML(text)` | Escapes for HTML text and quoted attributes. Use `textContent` to insert input directly into the DOM. |
| `createRTLFixture(text, options?)` | Returns HTML, CSS and a script-free full document with direction, language, and round-trip warnings. Optional options are `direction`, `lang`, `title` and `includeFontFace`. |
| `createTextReport(text, { direction?, cleanup?, limit? })` | Deterministic schema 1 with package identity, original, inspection, and legacy cleanup preview. The generator version reflects the SDK release. |
| `DIRECTIONAL_CONTROLS`, `INVISIBLE_CHARACTERS`, `FONT_FACE_CSS` | Frozen label maps and an opt-in font declaration for use in fixtures. |

The legacy APIs retain their 0.1 behavior. [Inspector semantics and fixture options](../README.md#inspection-semantics)
