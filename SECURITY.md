# Security

Report security issues privately through the repository's [private vulnerability reporting form](https://github.com/UyghurCommunity/uyghur-text/security/advisories/new), if it is available. If private reporting is unavailable, open a GitHub issue asking for a private contact and omit the vulnerability details. Include affected versions, steps to reproduce and impact, using synthetic text.

The SDK processes strings in memory. Workbench text stays in the browser. User-requested clipboard and file exports may contain original input, including invisible characters. The site fetches the existing external font for display. HTML fixtures include a font link only when opted in.

`escapeHTML` supports HTML text and quoted attribute contexts. For browser interfaces, use `textContent` or an equivalent text API. Unicode diagnostics are intended for inspection and do not establish that input is safe in another context.
