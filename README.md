# ئۇيغۇرچە تېكىست تەجرىبىخانىسى · Uyghur Text

ئۇيغۇرچە تېكىستنىڭ ئىچىدىكى Unicode قۇرۇلمىسىنى تەكشۈرۈش، كۆرۈنمەس بەلگىلەرنى كۆرسىتىش ۋە ئۆزگىرىشنى قوللىنىشتىن بۇرۇن ئالدىن كۆرۈش قورالى.

**تېكىست توركۆرگۈچىڭىزدىن چىقمايدۇ.** ھېسابات، API ياكى مۇلازىمېتىر تەلەپ قىلىنمايدۇ. ZWJ / ZWNJ، ھەمزە ۋە ئۇيغۇرچە بەلگىلەر سۈكۈتتىكى ھالەتتە ساقلىنىدۇ. تازىلاشنى سىز ئۆزىڭىز قوللىنىسىز؛ ئاندىن قايتۇرۇش ياكى ئەسلىگە قايتۇرۇش مۇمكىن.

A browser-local workbench and zero-dependency ESM SDK for inspecting, segmenting, validating and normalizing Uyghur text. It also analyzes Unicode scripts, previews transliteration between Arabic and Latin or Cyrillic, and generates reusable RTL fixtures.

Repository: [UyghurCommunity/uyghur-text](https://github.com/UyghurCommunity/uyghur-text). The static source is ready for GitHub Pages at `https://uyghurcommunity.github.io/uyghur-text/`; the availability of that URL depends on repository publication and Pages configuration.

## Use the workbench

Serve the project directory with any static server. No install or build step is needed:

```sh
python3 -m http.server 4173
```

Open `http://localhost:4173/`. ES modules need HTTP; opening `index.html` with a `file:` URL is not supported by all browsers.

1. Type or paste text, or explicitly load one of the Unicode test samples.
2. Inspect code points, UTF-16 selection offsets, grapheme clusters, spaces, joining controls, and bidi controls. Combining marks have a dotted-circle display aid in the table; the source is untouched.
3. Select **RTL**, **LTR**, or **Auto** to change the actual editor and preview direction. Stored character order does not change.
4. Use the tool navigation to explore the alphabet, detect scripts, select diagnostic ranges, inspect word, sentence and grapheme boundaries, review frequencies, or open **Transliterate**. Choose the source and target scripts to see the output and unresolved readings. The analysis tools can copy and download JSON.
5. Optionally open the locally bundled Uyghur keyboard. Physical phonetic mapping is off until explicitly enabled, and also stops when the keyboard is hidden. It is not an OS keyboard-layout standard.
6. Choose cleanup operations for Unicode, whitespace, line endings, punctuation or individual controls. The before/after view and operation list update immediately, but **Apply** is the only cleanup action that changes the source.
7. Undo cleanup steps or restore the original. Manual editing or sample loading establishes a fresh original and clears the cleanup history. A preview, no-op operation, or failed option does not create history.
8. Copy or download an HTML test page, CSS recipe, or JSON inspection report. Clipboard failures select the text for manual copy. JSON contains the original text, full counts, the first 240 inspection rows, and an **unapplied** cleanup preview. Selecting extended horizontal space or punctuation options adds a `normalizationPreview` to the workbench JSON export.

The inspector and analysis tables render bounded excerpts. JSON analysis exports retain full token and diagnostic rows. Large visual previews are shortened; source text, counts, cleanup, HTML exports, and report text use the complete input. The diff shows one contiguous changed range with grapheme boundaries. The textarea exposes line endings as LF, so editor reports describe the textarea value. Use the SDK on a raw string to inspect or preserve CRLF and CR.

The page does not persist text in local storage, upload it, or load remote JavaScript. Reloading the page discards the session. ALKATIP Basma is the one external presentation resource: it loads from `db.onlinewebfonts.com`; those requests do not contain entered text. Exports omit the font-face link unless explicitly enabled.

## SDK quick start

```js
import { analyzeText, normalizeUyghur, validateUyghur } from './src/index.js';

const text = 'سالام، دۇنيا!';
const stats = analyzeText(text);
console.log(stats.wordCount, stats.scripts.script); // 2, arabic

const preview = normalizeUyghur(text, { punctuation: 'ascii' });
console.log(preview.original, preview.text); // Preserves the original alongside the proposal.
console.log(validateUyghur(text)); // []
```

| Area | Public functions |
| --- | --- |
| Alphabet | `isUyghurLetter`, `isUyghurVowel`, `isUyghurConsonant`, `analyzeCharacters` |
| Scripts | `detectScript`, `analyzeScripts`, `isMixedScript` |
| Tokenization | `tokenizeWords`, `tokenizeSentences`, `segmentGraphemes`, `countWords`, `wordFrequency` |
| Normalization | `normalizeUyghur`, `normalizeWhitespace`, `normalizePunctuation`, `createSearchKey` |
| Validation | `validateUyghur`, `getTextDiagnostics` |
| Statistics | `analyzeText` |
| Transliteration | `previewTransliteration` with the versioned UEY ↔ ULY and UEY ↔ USY profiles |
| Unicode and RTL | `inspectUnicode`, `visibleText`, `diffText`, `previewCleanup`, `escapeHTML`, `createRTLFixture`, `createTextReport` |

See the [API reference](docs/api.md) for data shapes, alphabet constants, diagnostic options and fallback boundaries. See [examples](docs/examples.md) for browser, Node.js, TypeScript and Next.js usage. [Architecture](docs/architecture.md) · [Roadmap and transliteration design](docs/roadmap.md) · [Changelog](CHANGELOG.md)

## Unicode inspection, legacy cleanup and RTL

Package identity: **`@uyghurcommunity/text`**, version **0.3.1**. ESM only; TypeScript declarations are included. Install it from npm with `npm install @uyghurcommunity/text`, or use the source directly.

```js
import {
  inspectUnicode, segmentGraphemes, visibleText,
  previewCleanup, diffText, escapeHTML,
  createRTLFixture, createTextReport,
} from './src/index.js';

const text = 'ئۇيغۇر\u200bچە 👨‍👩‍👧‍👦';
const inspection = inspectUnicode(text, { limit: 400, locale: 'ug' });
console.log(inspection.counts); // codePoints, utf16Units, graphemes, controls…
console.log(visibleText(text)); // ئۇيغۇر[ZWSP]چە[SPACE]👨[ZWJ]👩[ZWJ]👧[ZWJ]👦

const preview = previewCleanup(text, { removeZeroWidthSpace: true });
console.log(preview.original); // unchanged input
console.log(preview.text);     // proposed result; caller decides whether to apply
console.log(preview.changes);  // [{ operation: 'removeZeroWidthSpace', count: 1 }]
console.log(preview.diff);     // { prefix, removed, added, suffix, changed }

const fixture = createRTLFixture(text, { direction: 'rtl' });
// fixture.html: embeddable markup; fixture.css: styles; fixture.document: full HTML
// Use textContent when displaying this source inside your own editor.
const report = createTextReport(text, {
  direction: 'auto',
  cleanup: { normalization: 'NFC' },
});
console.log(JSON.stringify(report, null, 2));
```

| Export | Contract |
| --- | --- |
| `segmentGraphemes(text, { locale? })` | `{ mode, segments }`; segments have `segment`, UTF-16 `index`, and exclusive `end`. |
| `inspectUnicode(text, { limit?, locale? })` | Full counts, limited code-point rows and clusters, normalization state. Default row/cluster limit 400, supported range 1–10,000. |
| `visibleText(text, { showSpaces? })` | Display-only string naming invisible values in brackets. Not a round-trip encoding. `showSpaces` defaults to true. |
| `previewCleanup(text, options?)` | Original, proposed text, effective options, performed operations, and a contiguous diff. All options default to no-op. |
| `diffText(before, after)` | Common prefix/suffix and complete removed/added ranges. Reconstruct either string by concatenation. |
| `escapeHTML(text)` | Escapes `& < > " '` and CR for an HTML text/quoted-attribute context. Not for JavaScript, CSS, or URL contexts. |
| `createRTLFixture(text, options?)` | Safe markup, CSS, full HTML document, direction/lang, and round-trip warnings. No scripts. |
| `createTextReport(text, options?)` | Deterministic schema version 1 with package identity, original, inspection, and cleanup preview. |
| `DIRECTIONAL_CONTROLS` / `INVISIBLE_CHARACTERS` | Frozen code-point-to-label maps. |
| `FONT_FACE_CSS` | Optional ALKATIP Basma external face declaration, used only when requested in a fixture. |

All text parameters must be strings. Unknown options, invalid enum values, and incorrect types throw; they are not silently ignored. SDK functions operate on strings in memory and return new values.

### Inspection semantics

`Intl.Segmenter` supplies extended grapheme clusters in modern browsers and Node. Results follow the host runtime’s Unicode data. When it is unavailable, segments explicitly use `mode: 'code-point-fallback'`, and the inspector returns `counts.graphemes: null`. It never calls code-point counts grapheme counts. UTF-16 offsets match native textarea selections. A grapheme count is not a rendered glyph count or a measure of screen width.

The inspector names the 12 `Bidi_Control` code points (ALM, LRM/RLM, embeddings/overrides, isolates and their terminators), ZWJ/ZWNJ, common spaces, default-ignorable values, controls, and unpaired UTF-16 surrogates. `invisible` counts whitespace, default-ignorable characters and C0/C1 controls; combining marks have a separate count and may affect visible text. Script/category labels do not resolve bidi levels, detect spoofing, or validate spelling. It does not infer an unseen character’s purpose.

### Cleanup is opt-in

| Option | Default | Effect |
| --- | --- | --- |
| `normalization` | `'none'` | `'NFC'` composes canonically equivalent sequences. `'NFKC'` additionally folds compatibility forms, including presentation forms, fullwidth text and circled digits. |
| `removeDirectionalControls` | `false` | Removes the 12 named bidi controls. Can change layout or isolation. |
| `removeZeroWidthSpace` | `false` | Removes U+200B. |
| `removeByteOrderMark` | `false` | Removes U+FEFF anywhere in the string. |
| `removeSoftHyphen` | `false` | Removes U+00AD. |
| `removeJoiningControls` | `false` | Removes ZWJ U+200D and ZWNJ U+200C. Can change Arabic joining and split emoji. |
| `trim` | `false` | ECMAScript `String.trim()`; removes edge whitespace, including edge NBSP and BOM. |
| `lineEndings` | `'preserve'` | `'lf'` converts CRLF and CR to LF. Does not remove Unicode paragraph/line separators. |

Operations run in the table’s targeted-removal order, then line endings, trim, and finally normalization. Unselected characters are retained. Arabic letters, hamza and combining marks are never broadly stripped. An explicit normalization can compose or decompose compatibility sequences, including Arabic presentation forms; NFC/NFKC are not lossless byte-preserving cleanup or general-purpose sanitization. Always review the preview. Normalization changes have `count: null` because they are not meaningfully counted as a single-character deletion.

### Fixture options and escaping

```js
createRTLFixture(userText, {
  direction: 'auto',      // 'auto' (default), 'rtl', or 'ltr'
  lang: 'ug',             // validated language-tag syntax
  title: 'My RTL case',
  includeFontFace: false, // true explicitly links the external font
});
```

User text and the title are HTML-escaped. Direction is an enum; language is validated before use. Fixed CSS uses logical properties, pre-wrapped text, and bidi isolation. A `div` preserves leading newlines that HTML would otherwise strip immediately after a `pre` start tag. CR is encoded as `&#13;` to avoid HTML source newline normalization. NUL and unpaired surrogates cannot round-trip in HTML: the fixture replaces them with U+FFFD **and returns a warning**. JSON preserves the exact original JavaScript string. The fixture retains intentional bidi and joining controls as data, rather than silently cleaning them.

Use the report’s `cleanupPreview.text` only after your own explicit approval/application step. The JSON report itself always keeps `text` as the original passed to the function.

## Typography, accessibility, motion

The workbench uses **ALKATIP Basma** Regular and Bold through the shared [Uyghur Fonts](https://uyghurcommunity.github.io/uyghur-fonts/) stylesheets, which use an installed copy or the files at `db.onlinewebfonts.com`. The open-license Noto Naskh Arabic from the same project is the next fallback, before system fonts. `.alkatip-basma` sets RTL, `unicode-bidi: embed`, and line height 2.2. Explicit direction controls override the editor and preview; code keeps a monospace-first stack with Basma available for Uyghur characters. No font binaries are distributed. The project’s MIT license does not license third-party font files.

Tabs support arrows, Home and End; controls have visible focus, labels and live action feedback. The keyboard is locally vendored under MIT; [vendor/NOTICE.md](vendor/NOTICE.md) identifies its source and license. That demo integration is excluded from the npm package.

The hero’s original CSS scanner is decorative. Its visible Uyghur pause/play button uses `aria-pressed`. Animations start paused until JavaScript initializes, honor reduced motion from first paint, and pause while the instrument is offscreen or the document is hidden. No animation loops or timers inspect or rewrite user text. The only timer in the workbench is a one-shot object-URL cleanup after a user-requested file download.

## Development and release

```sh
npm test
npm run check
npm pack --dry-run --ignore-scripts
```

Node.js 18+ is supported. CI runs Node.js 18 and 22 with pinned checkout and setup actions. Tests cover the repertoire, script buckets, UTF-16 offsets, graphemes, normalization, bidi and joining controls, malformed strings, diagnostics, fallback segmentation, escaped HTML, large input and cleanup history. There are no dependencies or generated build assets.

GitHub Pages can serve the repository root. `.nojekyll` is included; all local assets use relative paths. Creating a GitHub release publishes the package to npm through the **Release to npm** workflow. Source, demo, docs and vendored keyboard are MIT; external font rights remain with their owners.
