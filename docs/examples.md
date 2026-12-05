# Usage examples

Create and install a local package before using the package name in another project.

```sh
npm pack --pack-destination /tmp
cd /path/to/consumer
npm install /tmp/uyghurcommunity-text-0.3.0.tgz
```

Use a writable pack destination on your platform. Installation requires Node.js 18+ and an ESM-capable consumer. The examples below use the local tarball.

## Browser

Serve the repository root over HTTP and place this module in that root, alongside `src/`. The assigned text remains in the DOM and the computation runs locally.

```html
<label for="input">Text</label>
<textarea id="input" dir="auto" lang="ug">سالام، دۇنيا!</textarea>
<pre id="output" dir="ltr"></pre>
<script type="module">
  import { analyzeScripts, validateUyghur } from './src/index.js';

  const input = document.querySelector('#input');
  const output = document.querySelector('#output');
  function update() {
    const text = input.value;
    output.textContent = JSON.stringify({
      scripts: analyzeScripts(text),
      diagnostics: validateUyghur(text),
    }, null, 2);
  }
  input.addEventListener('input', update);
  update();
</script>
```

## Node.js

Save as `inspect.mjs` and run `node inspect.mjs`. Store the original string when using a derived search field.

```js
import { readFile } from 'node:fs/promises';
import { analyzeText, createSearchKey } from '@uyghurcommunity/text';

const original = await readFile(new URL('./sample.txt', import.meta.url), 'utf8');
const searchKey = createSearchKey(original);
const { wordCount, wordFrequency, scripts } = analyzeText(original);
console.log({ searchKey, wordCount, wordFrequency, scripts });
```

## TypeScript

Use ESM-compatible module settings such as `NodeNext` in Node or `Bundler` in a bundled app.

```ts
import { normalizeUyghur, type NormalizeOptions } from '@uyghurcommunity/text';

const options: NormalizeOptions = { normalization: 'NFC', lineEndings: 'lf' };
const preview = normalizeUyghur('ئۇيغۇرچە\r\nتېكىست', options);

if (preview.changed) {
  console.log(preview.original, preview.text, preview.changes);
}
```

## TypeScript transliteration

Select the profile and direction explicitly. Inspect the preview's `issues` before applying the result.

```ts
import {
  previewTransliteration,
  type TransliterationOptions,
  type TransliterationPreview,
} from '@uyghurcommunity/text';

const options: TransliterationOptions = {
  from: 'latin', to: 'arabic', profile: 'uey-uly-v1',
};
export function previewLatinText(input: string): TransliterationPreview {
  return previewTransliteration(input, options);
}
```

## Next.js App Router

Place this in `app/text-inspector.tsx` and render the component from a page. The client component keeps edits and diagnostics in the browser.

```tsx
'use client';

import { useMemo, useState } from 'react';
import { validateUyghur } from '@uyghurcommunity/text';

export default function TextInspector() {
  const [text, setText] = useState('سالام، دۇنيا!');
  const diagnostics = useMemo(() => validateUyghur(text), [text]);

  return (
    <section>
      <label htmlFor="uyghur-text">Text to inspect</label>
      <textarea
        id="uyghur-text"
        dir="auto"
        lang="ug"
        value={text}
        onChange={(event) => setText(event.target.value)}
      />
      <p role="status">{diagnostics.length} diagnostics</p>
      <ul>
        {diagnostics.map(({ code, message, index, end }) => (
          <li key={`${code}-${index}-${end}`}>
            {message} ({index}–{end})
          </li>
        ))}
      </ul>
    </section>
  );
}
```
