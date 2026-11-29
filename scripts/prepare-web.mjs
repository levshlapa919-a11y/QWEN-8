import { cp, mkdir, rm } from 'node:fs/promises';
import { resolve } from 'node:path';

const root = process.cwd();
const output = resolve(root, 'www');
const excluded = new Set(['.git', '.github', 'android', 'node_modules', 'www', 'scripts']);

await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });

for (const entry of await (await import('node:fs/promises')).readdir(root, { withFileTypes: true })) {
  if (excluded.has(entry.name) || entry.name.startsWith('.')) continue;
  await cp(resolve(root, entry.name), resolve(output, entry.name), {
    recursive: true,
    filter: source => !source.split(/[\\/]/).some(part => excluded.has(part))
  });
}

console.log('Web assets prepared in ./www for the CatCrypt Android app.');
