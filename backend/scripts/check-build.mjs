import {readdir} from 'node:fs/promises';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {createApp} from '../src/app.js';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const sources = [path.join(root, 'src'), path.join(root, 'scripts')];
const files = [];

async function collect(directory) {
  for (const entry of await readdir(directory, {withFileTypes: true})) {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) await collect(file);
    else if (/\.m?js$/.test(entry.name)) files.push(file);
  }
}

for (const directory of sources) await collect(directory);
for (const file of files) {
  const result = spawnSync(process.execPath, ['--check', file], {encoding: 'utf8'});
  if (result.status !== 0) {
    process.stderr.write(result.stderr || result.stdout);
    process.exit(result.status || 1);
  }
}

const app = await createApp();
await app.close();
console.log(`Backend build check passed (${files.length} modules and Fastify routes).`);
