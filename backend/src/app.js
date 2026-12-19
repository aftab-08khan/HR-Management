import Fastify from 'fastify';
import { WebSocketServer } from 'ws';
import { getToken } from 'next-auth/jwt';
import { config } from './config.js';
import { closeDatabase, database } from './db/mongodb.js';
import { connectNotificationSocket, resolveNotificationUser, socketOriginAllowed } from './lib/notifications.js';
import { registerApiRoutes } from './routes/api.js';
import { registerConfigRoutes } from './routes/config.js';
import { registerHealthRoutes } from './routes/health.js';

function parseCookies(header = '') {
  const cookies = {};
  for (const chunk of header.split(';')) {
    const separator = chunk.indexOf('=');
    if (separator < 1) continue;
    const name = chunk.slice(0, separator).trim();
    try {
      cookies[name] = decodeURIComponent(chunk.slice(separator + 1).trim());
    } catch {
      // A malformed cookie cannot produce an authenticated token.
    }
  }
  return cookies;
}

function rejectUpgrade(socket, status, reason) {
  if (!socket.destroyed) {
    socket.end(`HTTP/1.1 ${status} ${reason}\r\nConnection: close\r\nContent-Length: 0\r\n\r\n`);
  }
}

export async function createApp() {
  process.env.NEXTAUTH_URL ||= config.frontendOrigin;
  const app = Fastify({
    bodyLimit: 3 * 1024 * 1024,
    logger: {
      redact: ['req.headers.authorization', 'req.headers.cookie'],
    },
  });

  app.addContentTypeParser('multipart/form-data', { parseAs: 'buffer' }, (_request, body, done) => {
    done(null, body);
  });

  app.setErrorHandler((error, request, reply) => {
    const status = Number.isInteger(error.statusCode) && error.statusCode >= 400 && error.statusCode < 500
      ? error.statusCode
      : 500;

    request.log.error({ err: error, status }, 'Backend request failed');
    reply
      .code(status)
      .header('Cache-Control', 'private, no-store')
      .send({ error: status === 500 ? 'The backend could not complete this request.' : error.message });
  });

  await registerHealthRoutes(app);
  await registerConfigRoutes(app);
  await registerApiRoutes(app);

  const sockets = new WebSocketServer({ noServer: true, maxPayload: 1024, perMessageDeflate: false });
  const sessions = new Set();

  app.server.on('upgrade', async (request, socket, head) => {
    let pathname;
    try {
      pathname = new URL(request.url || '/', 'http://localhost').pathname;
    } catch {
      return rejectUpgrade(socket, 400, 'Bad Request');
    }
    if (pathname !== '/api/live') return rejectUpgrade(socket, 404, 'Not Found');

    socket.on('error', () => {});
    if (!socketOriginAllowed(request.headers.origin, request.headers.host, process.env.NEXTAUTH_URL)) {
      return rejectUpgrade(socket, 403, 'Forbidden');
    }
    if (!process.env.NEXTAUTH_SECRET) return rejectUpgrade(socket, 503, 'Service Unavailable');

    try {
      const token = await getToken({
        req: { headers: request.headers, cookies: parseCookies(request.headers.cookie) },
        secret: process.env.NEXTAUTH_SECRET,
      });
      if (!token?.email || !token.workspaceId || !token.exp) return rejectUpgrade(socket, 401, 'Unauthorized');
      const db = await database();
      if (!await resolveNotificationUser(db, token)) return rejectUpgrade(socket, 403, 'Forbidden');
      if (socket.destroyed) return;

      sockets.handleUpgrade(request, socket, head, (webSocket) => {
        const session = connectNotificationSocket(webSocket, token, { db });
        sessions.add(session);
        webSocket.once('close', () => sessions.delete(session));
      });
    } catch {
      rejectUpgrade(socket, 503, 'Service Unavailable');
    }
  });

  app.addHook('onClose', async () => {
    for (const session of sessions) session.close();
    await new Promise((resolve) => sockets.close(resolve));
    await closeDatabase();
  });

  return app;
}
