import { requireText, readOptions, readDirection, isUnpairedSurrogate } from './internal.js';

export function escapeHTML(text) {
  requireText(text);
  return text.replace(/[&<>"'\r]/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;', '\r': '&#13;' })[character]);
}

export const FONT_FACE_CSS = `@font-face {
  font-family: "ALKATIP Basma";
  src: url("https://db.onlinewebfonts.com/t/3c16518f40da2fc2901f37666c0556a7.woff2") format("woff2"),
       url("https://db.onlinewebfonts.com/t/3c16518f40da2fc2901f37666c0556a7.woff") format("woff"),
       url("https://db.onlinewebfonts.com/t/3c16518f40da2fc2901f37666c0556a7.ttf") format("truetype");
  font-weight: normal;
  font-style: normal;
  font-display: swap;
}`;

export function createRTLFixture(text, options) {
  requireText(text);
  const { direction: requestedDirection, lang = 'ug', title = 'Uyghur text fixture', includeFontFace = false } = readOptions(options, ['direction', 'lang', 'title', 'includeFontFace']);
  const direction = readDirection(requestedDirection);
  if (typeof lang !== 'string' || !/^[A-Za-z]{2,8}(?:-[A-Za-z0-9]{1,8})*$/.test(lang)) throw new TypeError('lang must be a BCP 47 language tag');
  requireText(title, 'title');
  if (typeof includeFontFace !== 'boolean') throw new TypeError('includeFontFace must be a boolean');
  const warnings = [];
  let renderedText = '';
  for (const character of text) {
    if (character === '\0' || isUnpairedSurrogate(character)) renderedText += '\ufffd';
    else renderedText += character;
  }
  if (renderedText !== text) warnings.push('HTML cannot round-trip NUL or unpaired surrogates. Those values render as U+FFFD; use the JSON report to preserve the original JavaScript string.');
  const css = (includeFontFace ? FONT_FACE_CSS + '\n' : '') + `.text-fixture {
  max-inline-size: 52rem;
  margin-inline: auto;
  padding: 1.5rem;
  border: 1px solid #b9d5e8;
  border-radius: 1rem;
  color: #132a3c;
  background: #fff;
  font-family: "ALKATIP Basma", Tahoma, Arial, sans-serif;
  line-height: 2.2;
}
.text-fixture__input {
  margin: 0 0 1rem;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  unicode-bidi: isolate;
  text-align: start;
  font: inherit;
}
.text-fixture bdi { unicode-bidi: isolate; }
.text-fixture code { font-family: ui-monospace, "ALKATIP Basma", monospace; }
`;
  // A div with pre-wrap preserves an initial LF; HTML's <pre> start-tag newline rule would discard it.
  const html = `<section class="text-fixture" lang="${escapeHTML(lang)}" dir="${direction}">\n  <div class="text-fixture__input" dir="${direction}">${escapeHTML(renderedText)}</div>\n  <p>ئۇلىنىش: <bdi dir="ltr"><code>https://example.com/ug?q=123</code></bdi> · سان: <bdi dir="ltr">2026 / 123.45</bdi></p>\n</section>`;
  const document = `<!doctype html>\n<html lang="${escapeHTML(lang)}" dir="${direction}">\n<head>\n  <meta charset="utf-8">\n  <meta name="viewport" content="width=device-width,initial-scale=1">\n  <title>${escapeHTML(title)}</title>\n  <style>\n${css}  </style>\n</head>\n<body>\n${html}\n</body>\n</html>\n`;
  return { direction, lang, html, css, document, warnings };
}
