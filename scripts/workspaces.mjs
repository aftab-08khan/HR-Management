import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { readWorkspaceEnvironment } from './workspace-environment.mjs';
import {assertProductionConfiguration} from './production-config.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const mode = process.argv[2] === 'start' ? 'start' : 'dev';
const environment = await readWorkspaceEnvironment(root);
environment.NODE_ENV = mode === 'start' ? 'production' : 'development';
if (mode === 'start') {
  try {assertProductionConfiguration(environment);}
  catch (error) {console.error(error.message); process.exit(1);}
}
const requested = process.argv.slice(3);
const services = requested.includes('--frontend')
  ? [{name: 'frontend', cwd: path.join(root, 'frontend'), args: ['server.mjs', ...(mode === 'dev' ? ['--dev'] : [])]}]
  : requested.includes('--backend')
    ? [{name: 'backend', cwd: path.join(root, 'backend'), args: ['src/server.mjs']}]
    : [
        {name: 'backend', cwd: path.join(root, 'backend'), args: ['src/server.mjs']},
        {name: 'frontend', cwd: path.join(root, 'frontend'), args: ['server.mjs', ...(mode === 'dev' ? ['--dev'] : [])]},
      ];
const children = [];
const closedChildren = new Set();
let shuttingDown = false;
let forceStop;

for (const service of services) {
  const child = spawn(process.execPath, service.args, {
    cwd: service.cwd,
    env: environment,
    stdio: 'inherit',
    windowsHide: true,
  });
  children.push({name: service.name, process: child});
  child.once('error', (error) => {
    console.error(`Could not start ${service.name}:`, error.message);
    stop(1);
  });
  child.once('close', (code) => {
    closedChildren.add(child);
    if (!shuttingDown) stop(code ?? 1);
    if (closedChildren.size === children.length) {
      clearTimeout(forceStop);
      resolveClosed();
    }
  });
}

let resolveClosed;
const allServicesClosed = new Promise(resolve => {resolveClosed = resolve;});
process.once('SIGINT', () => stop(130));
process.once('SIGTERM', () => stop(143));
const keepAlive = setInterval(() => {}, 2 ** 31 - 1);

function stop(code) {
  if (shuttingDown) return;
  shuttingDown = true;
  process.exitCode = code;
  for (const {process: child} of children) if (child.exitCode === null && child.signalCode === null) child.kill('SIGTERM');
  forceStop = setTimeout(() => {
    for (const {process: child} of children) if (child.exitCode === null && child.signalCode === null) child.kill('SIGKILL');
  }, 10000);
}

await allServicesClosed;
clearInterval(keepAlive);

