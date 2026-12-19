import {readWorkspaceEnvironment} from '../../scripts/workspace-environment.mjs';
import {assertProductionConfiguration} from '../../scripts/production-config.mjs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

if (!process.env.NODE_ENV) {
  process.env.NODE_ENV = process.env.npm_lifecycle_event === 'start' ? 'production' : 'development';
}
const repositoryRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
Object.assign(process.env, await readWorkspaceEnvironment(repositoryRoot));
assertProductionConfiguration(process.env);

const port = Number(process.env.BACKEND_PORT || 4000);

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('BACKEND_PORT must be an integer between 1 and 65535');
}

export const config = Object.freeze({
  host: process.env.BACKEND_BIND_HOST || process.env.BACKEND_HOST || '127.0.0.1',
  port,
  mongoUri: process.env.MONGODB_URI?.trim() || '',
  mongoDb: process.env.MONGODB_DB?.trim() || 'peopleos',
  frontendOrigin: process.env.FRONTEND_ORIGIN || 'http://localhost:3000',
});

if (config.mongoUri && !/^mongodb(?:\+srv)?:\/\//i.test(config.mongoUri)) {
  throw new Error('MONGODB_URI must use the mongodb:// or mongodb+srv:// scheme');
}
