import {createServer, request as httpRequest} from 'node:http';
import {request as httpsRequest} from 'node:https';
import {fileURLToPath, pathToFileURL} from 'node:url';
import path from 'node:path';
import next from 'next';
import {readWorkspaceEnvironment} from '../scripts/workspace-environment.mjs';
import {assertProductionConfiguration} from '../scripts/production-config.mjs';

export function upgradeRequestPath(target) {
  if (typeof target !== 'string' || target.length > 8192 || !target.startsWith('/') || target.startsWith('//')) return null;
  try {return new URL(target, 'http://localhost').pathname;} catch {return null;}
}

export function parseCookies(header = '') {
  const cookies = {};
  for (const chunk of header.split(';')) {
    const separator = chunk.indexOf('=');
    if (separator < 1) continue;
    const name = chunk.slice(0, separator).trim();
    try {cookies[name] = decodeURIComponent(chunk.slice(separator + 1).trim());} catch {}
  }
  return cookies;
}

export function websocketBackendTarget(env = process.env, requestTarget = '/api/live') {
  const configured = env.BACKEND_URL || `http://127.0.0.1:${env.BACKEND_PORT || 4000}`;
  let backend;
  try {backend = new URL(configured);}
  catch {throw new Error('BACKEND_URL must be a valid HTTP(S) origin');}
  if (!['http:', 'https:'].includes(backend.protocol) || backend.username || backend.password || backend.search || backend.hash || !['', '/'].includes(backend.pathname)) {
    throw new Error('BACKEND_URL must be an HTTP(S) origin without credentials, path, query, or fragment');
  }
  if (typeof requestTarget !== 'string' || !requestTarget.startsWith('/') || requestTarget.startsWith('//')) {
    throw new Error('WebSocket request target must use origin-form');
  }
  const target = new URL(requestTarget, backend);
  if (target.origin !== backend.origin) throw new Error('WebSocket request target must remain on the configured backend');
  return {
    protocol: backend.protocol,
    hostname: backend.hostname,
    port: backend.port || (backend.protocol === 'https:' ? 443 : 80),
    path: `${target.pathname}${target.search}`,
  };
}

function argument(name, fallback) {
  const direct = process.argv.find(value => value.startsWith(`${name}=`));
  if (direct) return direct.slice(name.length + 1);
  const position = process.argv.indexOf(name);
  return position >= 0 ? process.argv[position + 1] : fallback;
}

export async function startServer() {
  const dev = process.argv.includes('--dev');
  process.env.NODE_ENV ||= dev ? 'development' : 'production';
  const repositoryRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  Object.assign(process.env, await readWorkspaceEnvironment(repositoryRoot));
  const port = Number(argument('--port', process.env.PORT || '3000'));
  const hostname = argument('--hostname', process.env.HOST || (dev ? '127.0.0.1' : '0.0.0.0'));
  if (!dev) assertProductionConfiguration(process.env);
  process.env.NEXTAUTH_URL ||= process.env.FRONTEND_ORIGIN || `http://localhost:${port}`;
  let handle;
  const sockets = new Set();
  const server = createServer((req, res) => {
    Promise.resolve().then(() => handle(req, res)).catch(error => {
      console.error('Frontend request failed:', error?.name || 'Error');
      if (!res.headersSent) {
        res.statusCode = 503;
        res.setHeader('Cache-Control', 'no-store');
        res.end('Service temporarily unavailable');
      } else res.destroy();
    });
  });
  server.on('connection', socket => {
    sockets.add(socket);
    socket.once('close', () => sockets.delete(socket));
  });
  // Next attaches its HMR upgrade listener on the first request. Its server facade
  // forwards every upgrade except our endpoint, which otherwise matches the API catch-all.
  const nextHttpServer = new Proxy(server, {get(target, key, receiver) {
    if (key === 'on') return (event, listener) => {
      target.on(event, event === 'upgrade' ? (req, socket, head) => {
        const pathname = upgradeRequestPath(req.url);
        if (pathname === null) return socket.destroy();
        if (pathname !== '/api/live') listener(req, socket, head);
      } : listener);
      return receiver;
    };
    const value = Reflect.get(target, key, target);
    return typeof value === 'function' ? value.bind(target) : value;
  }});
  const createNext = typeof next === 'function' ? next : next.default;
  // Keep development on the webpack compiler used by the production build.
  const app = createNext({dev, hostname, port, httpServer: nextHttpServer, webpack: true});
  await app.prepare();
  handle = app.getRequestHandler();
  function reject(socket, status, message) {
    if (!socket.destroyed) socket.end(`HTTP/1.1 ${status} ${message}\r\nConnection: close\r\nContent-Length: 0\r\n\r\n`);
  }
  server.on('upgrade', (req, socket, head) => {
    const pathname = upgradeRequestPath(req.url);
    if (pathname === null) return reject(socket, 400, 'Bad Request');
    if (pathname !== '/api/live') return;
    socket.on('error', () => {});
    let target;
    try {target = websocketBackendTarget(process.env, req.url);}
    catch {return reject(socket, 503, 'Service Unavailable');}
    const requestUpstream = target.protocol === 'https:' ? httpsRequest : httpRequest;
    const upstream = requestUpstream({
      hostname: target.hostname,
      port: target.port,
      method: req.method,
      path: target.path,
      headers: req.headers,
    });
    const upstreamTimeout = setTimeout(() => upstream.destroy(new Error('WebSocket upstream timed out')), 10000);
    upstreamTimeout.unref();
    upstream.once('close', () => clearTimeout(upstreamTimeout));
    socket.once('close', () => upstream.destroy());
    upstream.on('upgrade', (response, upstreamSocket, upstreamHead) => {
      clearTimeout(upstreamTimeout);
      const status = `HTTP/${response.httpVersion} ${response.statusCode} ${response.statusMessage}\r\n`;
      socket.write(status);
      for (let index = 0; index < response.rawHeaders.length; index += 2) {
        socket.write(`${response.rawHeaders[index]}: ${response.rawHeaders[index + 1]}\r\n`);
      }
      socket.write('\r\n');
      if (upstreamHead.length) socket.write(upstreamHead);
      if (head.length) upstreamSocket.write(head);
      socket.on('error', () => upstreamSocket.destroy());
      upstreamSocket.on('error', () => socket.destroy());
      socket.pipe(upstreamSocket).pipe(socket);
    });
    upstream.on('response', response => {response.resume(); reject(socket, response.statusCode || 502, 'Bad Gateway');});
    upstream.on('error', () => reject(socket, 503, 'Service Unavailable'));
    upstream.end();
  });
  await new Promise((resolve, reject) => {server.once('error', reject); server.listen(port, hostname, resolve);});
  console.log(`PeopleOS ${dev ? 'development' : 'production'} server: http://localhost:${port} (WebSocket /api/live)`);
  let shuttingDown = false;
  const shutdown = () => {
    if (shuttingDown) return;
    shuttingDown = true;
    server.close();
    server.closeAllConnections();
    for (const socket of sockets) socket.destroy();
    const forceExit = setTimeout(() => process.exit(0), 5000);
    void app.close().finally(() => {
      clearTimeout(forceExit);
      process.exit(0);
    });
  };
  process.once('SIGINT', shutdown); process.once('SIGTERM', shutdown);
  return {server, app, shutdown};
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await startServer();
