# UEY ↔ USY v1

Use profile `uey-usy-v1` with `arabic` → `cyrillic` or `cyrillic` → `arabic`. This profile covers the modern core alphabet and the contextual `я` and `ю` forms. The letters shown here need native-speaker review in the context of these rules.

- The profile folds the adjacent UEY sequences `يا` and `يۇ` into `я` and `ю`. The reverse expands the letters to those sequences. USY spellings using the separate `йа` and `йу` converge onto the same UEY forms and return as `я` and `ю`.
- Initial hamza before a vowel and medial hamza between vowels are recoverable and are omitted in Cyrillic. The reverse supplies a carrier before a word-initial vowel or between adjacent vowels. Other medial hamza before a vowel is kept with alternatives to omit it or write a hard sign. A medial hard sign before a vowel is also kept with candidate interpretations.
- Cyrillic case is accepted and UEY has no case. USY output is lowercase. Loans and names using the core alphabet follow ordinary letter rules. Forms that depend on historical or regional spelling conventions, including loan letters such as `ё` and `щ`, are reported as unmapped.
- There is no Unicode normalization. Joining controls and marks are copied. They break adjacency for contextual letter folding, including marks attached to the second letter. Decomposed `й` and `ё` are retained as unmapped spans.

Casing, contextual spelling variants, missing carriers and region-specific loan spellings can prevent exact round-trips. Every paired fixture in this profile needs native-speaker review. [Mapping and fixture provenance](../NOTICE.md) · [Comparative alphabet and contextual forms](https://www.turkolog.ist/pdf/KONTOVAS_Reading_Uyghur.pdf)
