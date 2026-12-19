import { RESOURCES } from '../lib/access.js';
import { MAX_UPLOAD_REQUEST_BYTES } from '../lib/media.js';
import { registerWebRoute } from './legacy-adapter.js';

const routes = [
  ['/api/bootstrap', '../api/bootstrap/route.js'],
  ['/api/demo', '../api/demo/route.js'],
  ['/api/workspace', '../api/workspace/route.js'],
  ['/api/profile', '../api/profile/route.js'],
  ['/api/employees/:id', '../api/employees/[id]/route.js'],
  ['/api/uploads', '../api/uploads/route.js'],
  ['/api/uploads/:id', '../api/uploads/[id]/route.js'],
  ['/api/notifications', '../api/notifications/route.js'],
  ['/api/notifications/read', '../api/notifications/read/route.js'],
  ['/api/credentials', '../api/credentials/route.js'],
  ['/api/credentials/change-password', '../api/credentials/change-password/route.js'],
  ['/api/credentials/forgot-password', '../api/credentials/forgot-password/route.js'],
  ['/api/credentials/reset-password', '../api/credentials/reset-password/route.js'],
  ['/api/credentials/send-welcome', '../api/credentials/send-welcome/route.js'],
];

export async function registerApiRoutes(app) {
  for (const [url, path] of routes) {
    registerWebRoute(app, {
      url,
      module: await import(path),
      ...(url === '/api/uploads' ? { bodyLimit: MAX_UPLOAD_REQUEST_BYTES } : {}),
    });
  }

  const collectionRoute = await import('../api/[resource]/route.js');
  const recordRoute = await import('../api/[resource]/[id]/route.js');
  for (const resource of RESOURCES) {
    registerWebRoute(app, { url: `/api/${resource}`, module: collectionRoute, fixedParams: { resource } });
    if (resource !== 'employees') {
      registerWebRoute(app, { url: `/api/${resource}/:id`, module: recordRoute, fixedParams: { resource } });
    }
  }
}
