import { spawnSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
for (const directory of [
  './', 'src/', 'src/transliteration/', 'src/transliteration/uey-uly-v1/',
  'src/transliteration/uey-usy-v1/', 'vendor/keyboard/',
]) {
  const location = new URL(directory, root);
  const files = readdirSync(location).filter((file) => file.endsWith('.js'));
  for (const file of files) {
    const path = fileURLToPath(new URL(file, location));
    const result = spawnSync(process.execPath, ['--check', path], { stdio: 'inherit' });
    if (result.error) throw result.error;
    if (result.status !== 0) process.exit(result.status ?? 1);
  }
}
