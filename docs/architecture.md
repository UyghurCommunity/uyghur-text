# Architecture

The static workbench and npm package share native ES modules. Browsers load source modules directly over HTTP. The package exports a single root entry through `src/index.js` and declares its public types in `src/index.d.ts`. The core uses JavaScript string iteration, Unicode property escapes, `String.normalize` and `Intl.Segmenter`, with explicit fallbacks where applicable.

| Module | Responsibility |
| --- | --- |
| `src/unicode.js` | Grapheme iteration, code-point inspection, visible labels and contiguous diffs. |
| `src/alphabet.js` | Frozen modern Uyghur Arabic-script repertoire and code-point frequencies. |
| `src/scripts.js` | Unicode script buckets and distributions. |
| `src/tokenization.js` | Word and sentence boundaries and exact token counts. |
| `src/normalization.js` | Legacy and extended previews, punctuation and whitespace transforms, derived search keys. |
| `src/validation.js` | Structured, configurable diagnostics against original UTF-16 ranges. |
| `src/statistics.js` | Whole-input counts, frequency tables and script distribution. |
| `src/transliteration/index.js` | Profile and direction dispatch, source-script scanning, UTF-16 spans, and ambiguity diagnostics. |
| `src/rtl.js` | Escaped HTML and CSS for browser bidi fixtures. |
| `src/internal.js` | Shared argument validation and Unicode helpers. |

The site uses one source textarea. `workbench-state.js` stores the current text, baseline and undo history for the session. The original changes after manual edits or sample loads. The normalizer computes an unapplied preview and commits through the existing apply, undo and restore path. `app.js` drives inspection, directions, exports and the optional keyboard. `analysis-tools.js` computes only the selected analysis tool and uses shared accessible tabs in `workbench-dom.js`.

Tables cap visible rows to keep DOM size bounded. Analysis and exports use full input. Long multiline input is segmented at hard LF boundaries to reduce overhead on older engines. Large inputs still cost CPU on the main thread, especially long uninterrupted lines. SDK modules are DOM-free and can run in a consumer's Web Worker, if appropriate.

User strings are inserted into the DOM via `textContent`, textarea values or text nodes. HTML export uses the explicit escaping routine. The workbench has no application network endpoints, telemetry or storage. The existing external font is fetched as a presentation asset and browser font fallbacks are available.

Each transliteration profile owns its mappings, matching rules, round-trip notes and paired fixtures. The workbench selects the profile from the requested direction and renders the preview through the shared analysis tab and source-range controls. [Transliteration API](api.md#transliteration) · [Roadmap](roadmap.md)
