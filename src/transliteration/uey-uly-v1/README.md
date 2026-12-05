# UEY ↔ ULY v1

Use profile `uey-uly-v1` with `arabic` → `latin` or `latin` → `arabic`. The alphabet and rules are for modern Uyghur Latin Yëziqi. They keep the ULY `ë` and `e` distinction. ALA-LC, BGN/PCGN, historical spelling, and ad hoc substitutes are outside the profile.

- ULY treats `ch`, `gh`, `ng`, `sh` and `zh` as single letters. UEY → ULY inserts an ASCII apostrophe where adjoining letters would otherwise form a digraph across the letter boundary. ULY → UEY accepts ASCII, right curly, and modifier-letter apostrophes in that role. Bare `ngh` has competing parses and is preserved with candidates. A lone `c` is outside the alphabet.
- The profile drops a word-initial hamza carrier before a vowel and writes a medial carrier before a vowel with an ASCII apostrophe. In the reverse direction it supplies a carrier before initial vowels, adjacent vowels, and vowels immediately after a recognized medial apostrophe. Apostrophes outside those contexts pass through.
- UEY has no case. The profile emits lowercase Latin and accepts canonical upper-, lower- and mixed-case ULY. Proper names and loans follow the same letter rules. Context-specific spellings need a language reviewer.
- The profile applies no Unicode normalization. Joining controls and marks survive. They interrupt adjacent-letter rules, and a combining mark on the second character blocks a digraph match. Decomposed forms of `ë`, `ö` and `ü` are preserved as unmapped spans. Noncanonical `é` and `v` also remain in the source form and are reported.

A canonical round trip can reconstruct supported letter sequences with canonical carrier placement. Case, the original apostrophe style, and redundant or missing carrier notation cannot always be reconstructed. Marks attached to a letter represented by a digraph can also prevent an exact round trip. Ambiguous spans and unsupported spellings require a decision before a complete conversion.

All linguistic rules and every paired fixture need native-speaker review. The examples in these fixtures are original. [Mapping and fixture provenance](../NOTICE.md) · [Uyghur Latin Script Alphabet](https://www.uyghur-language.net/sites/www.uyghur-language.net/files/PDF/Uyghur%20Latin%20Yeziqi.pdf)
