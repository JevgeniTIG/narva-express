// node make_offline.mjs — writes the list of the game's files and their version into sw.js.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const at = f => new URL(f, import.meta.url);
export function offline() { // sw.js as it should be for the files as they are now
  const dir = (d, re) => readdirSync(at(d)).filter(f => re.test(f)).sort().map(f => (d === './' ? '' : d) + f);
  const files = ['index.html', 'manifest.webmanifest', ...dir('./', /^(?!sw\.js).*\.js$/), ...dir('heroes/', /\.(png|webp)$/), ...dir('icons/', /\.png$/)];
  const hash = createHash('sha256');
  for (const f of files) hash.update(f).update(readFileSync(at(f)));
  return readFileSync(at('sw.js'), 'utf8')
    .replace(/^const VERSION = .*$/m, `const VERSION = '${hash.digest('hex').slice(0, 12)}';`)
    .replace(/^const FILES = .*$/m, `const FILES = ${JSON.stringify(files.map(f => f === 'index.html' ? './' : f))};`);
}
if (process.argv[1] === fileURLToPath(import.meta.url)) writeFileSync(at('sw.js'), offline());
