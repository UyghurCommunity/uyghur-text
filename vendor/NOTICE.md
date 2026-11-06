# Locally vendored keyboard

`keyboard/index.js` and `keyboard/style.js` are unmodified copies of the MIT-licensed `@uyghurcommunity/keyboard` source, version 0.1.1, from <https://github.com/UyghurCommunity/uyghur-keyboard>.

Copyright (c) 2026 UyghurCommunity. The complete license is in [keyboard/LICENSE](keyboard/LICENSE).

The static workbench uses these local files so its keyboard does not depend on an npm install or a remote JavaScript CDN. The `@uyghurcommunity/text` package does not include or import this browser-only demo integration. Font files are linked externally and are not included in either project’s MIT grant.
