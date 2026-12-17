// Fails when a --ra-* token exists in one theme file but not the other (DESIGN.md 2.2).
import { readFileSync } from 'node:fs';
const names = (file) =>
  new Set([...readFileSync(file, 'utf8').matchAll(/--ra-[a-z0-9-]+(?=\s*:)/g)].map((m) => m[0]));
const dark = names('src/styles/_theme-dark.scss');
const light = names('src/styles/_theme-light.scss');
const onlyDark = [...dark].filter((n) => !light.has(n));
const onlyLight = [...light].filter((n) => !dark.has(n));
if (onlyDark.length || onlyLight.length) {
  console.error('Theme token mismatch.');
  if (onlyDark.length) console.error('  Only in dark:', onlyDark.join(', '));
  if (onlyLight.length) console.error('  Only in light:', onlyLight.join(', '));
  process.exit(1);
}
console.log(`Theme tokens in sync (${dark.size} tokens).`);
