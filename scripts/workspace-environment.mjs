import {readFile} from 'node:fs/promises';
import path from 'node:path';

export async function readWorkspaceEnvironment(root) {
  const loaded = {};
  for (const file of [
    '.env',
    'frontend/.env',
    'backend/.env',
    'frontend/.env.local',
    'backend/.env.local',
    '.env.local',
  ]) {
    let contents;
    try {
      contents = await readFile(path.join(root, file), 'utf8');
    } catch {
      continue;
    }

    for (const line of contents.split(/\r?\n/)) {
      const match = line.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
      if (!match) continue;
      let value = match[2];
      if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
        value = value.slice(1, -1);
      } else {
        value = value.replace(/\s+#.*$/, '').trim();
      }
      loaded[match[1]] = value;
    }
  }
  return {...loaded, ...process.env};
}
