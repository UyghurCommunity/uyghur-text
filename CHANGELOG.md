# Changelog

## 0.3.1

- The README published on npm now shows `npm install @uyghurcommunity/text` instead of the earlier deferred-publication and tarball notes.
- The demo page uses icons from the UyghurCommunity UI icon set (CSS masks that follow the text colour) instead of arrow, circle, keyboard and play/pause symbol characters. The Unicode sample strings are unchanged.
- Uyghur-language text now names the Uyghur script ئۇيغۇرچە in the README. The report generator now identifies version 0.3.1; there are no other API changes.

## 0.3.0

- Added `previewTransliteration` with versioned UEY ↔ ULY and UEY ↔ USY profiles, UTF-16 source offsets, and an opt-in diagnostic failure on ambiguity.
- Added a browser-local Transliterate tool with script selectors, selectable issue ranges, and JSON export.
- Added TypeScript declarations, profile provenance, and paired fixtures marked for native-speaker review. The report schema stays at version 1 and identifies the new SDK version.

## 0.2.0

- Added modern Uyghur Arabic-script repertoire utilities, script counts and distributions, UTF-16 tokenization, structured Unicode diagnostics and whole-text statistics.
- Added extended normalization previews, horizontal whitespace and punctuation policies, and derived search keys.
- Expanded the static workbench with alphabet, script, validation, tokenization, statistics and developer reference tools. Added result JSON, source selection from offsets, and two additional samples.
- Retained the v0.1 ESM exports and report schema version. The report generator now identifies version 0.2.0.
- Documented API contracts, local packaging, examples and a proposed transliteration architecture for v0.3.0.
- Improved long multiline segmentation, excluded bidi controls from script mixing, and hardened clipboard fallback and keyboard navigation.

## 0.1.0

- Introduced the browser-local Unicode inspector, cleanup previews, RTL fixtures, JSON reports and vendored keyboard integration.
