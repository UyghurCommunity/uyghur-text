# Development roadmap

## v0.2.0

Unicode inspection, Arabic-script repertoire utilities, script distribution, normalization previews, validation, segmentation, text statistics and RTL fixtures are implemented. The SDK supports browser-local processing and Node.js 18+.

The workbench retains the existing Uyghur interface strings. Added interface controls use English and carry `lang="en"`. New example prose in Uyghur should receive a native-speaker review before it is reused as instructional material. Review the display order of letters and how the hamza carrier is explained to learners. Acceptance of variant spellings, historical code points and display forms should use corpus fixtures and an explicit policy.

## Transliteration design for v0.3.0

Uyghur is written with a modern Perso-Arabic alphabet, Uyghur Latin Yëziqi (ULY), and a Cyrillic alphabet used in Central Asia. Historical Latin schemes and bibliographic or geographic standards have different aims and rules. BGN/PCGN describes the 2008 romanization for geographic names. ALA-LC defines its own Uighur romanization. The handbook compares Arabic, Latin, Cyrillic and historical New Script orthographies. [BGN/PCGN agreement](https://assets.publishing.service.gov.uk/media/65f317e99d99de001d03df0c/Uyghur_romanization.pdf) · [ALA-LC Uighur Romanization Table](https://loc.gov/catdir/cpso/romanization/uighur.pdf) · [Greetings from the Teklimakan, Table 1](https://webdoc.sub.gwdg.de/ebook/mon/2010/ppn%20618306412.pdf)

Proposed entry point, subject to fixture validation and review.

```ts
type WritingSystem = 'arabic' | 'latin' | 'cyrillic';

interface TransliterationOptions {
  from: WritingSystem;
  to: WritingSystem;
  profile: string; // A documented, versioned profile with an explicit direction.
  onAmbiguity?: 'preserve' | 'error';
}

interface TransliterationIssue {
  code: 'AMBIGUOUS_SEQUENCE' | 'UNMAPPED_TEXT';
  index: number;
  end: number;
  source: string;
  candidates?: string[];
}

interface TransliterationPreview {
  original: string;
  text: string;
  issues: TransliterationIssue[];
}

declare function previewTransliteration(
  text: string,
  options: TransliterationOptions,
): TransliterationPreview;
```

Keep each profile's data, matching rules and fixtures together under a future `src/transliteration/` directory. The engine should dispatch by explicit profile and direction, carry UTF-16 source offsets and preserve unrelated text verbatim. The default ambiguity policy should retain the original span and list supported interpretations. A strict caller should receive a diagnostic failure before accepting output. Script detection can help explain unsupported spans. The caller still specifies the language and source writing system.

Rules needing evidence and native-speaker review include Latin digraphs versus separate consonants, apostrophes, initial and medial hamza, consonant/vowel distinctions in older texts, borrowing and proper names, Cyrillic contextual forms, casing and mixed-script passages. Keep ULY variants and ALA-LC separate and document where conversion is reversible. Select Unicode normalization explicitly for each profile and retain joining controls and combining marks unless a reviewed rule requires a reported change.

Before shipping a profile, collect paired fixtures with provenance and reuse permission. Include difficult, ambiguous and out-of-profile examples, and have native readers of the relevant writing systems review them. Test both directions, preserve offsets, and document source forms that cannot round-trip. v0.2.0 contains no transliteration engine or mapping tables.
