import { pingDatabase } from '../db/mongodb.js';

function mongoConnectionMessage(error) {
  const code = error?.code || error?.cause?.code || error?.name || 'UNKNOWN';
  if (
    error?.code === 18 ||
    error?.code === 8000 ||
    error?.codeName === 'AuthenticationFailed' ||
    /bad auth|authentication failed/i.test(error?.message || '')
  ) {
    return { code, error: 'MongoDB rejected the database username or password.' };
  }

  const messages = {
    MONGODB_NOT_CONFIGURED: 'MongoDB is not configured. Add MONGODB_URI to .env.local.',
    ENOTFOUND: 'MongoDB hostname could not be resolved. Check the URI host and DNS/network connection.',
    ECONNREFUSED: 'MongoDB refused the connection. Check the host and port.',
    ETIMEDOUT: 'MongoDB connection timed out. Check the network and Atlas IP access list.',
    EAI_AGAIN: 'DNS lookup failed temporarily. Check the network and try again.',
    MongoServerSelectionError: 'MongoDB could not be reached. Check the URI and Atlas IP access list.',
  };

  return {
    code,
    error: messages[code] || 'MongoDB is unavailable. Check the connection URI, network access, and credentials.',
  };
}

export async function registerHealthRoutes(app) {
  app.get('/health/live', async (_request, reply) => {
    reply.header('Cache-Control', 'no-store');
    return { ok: true, service: 'peopleos-backend' };
  });

  app.get('/health/ready', async (_request, reply) => {
    reply.header('Cache-Control', 'no-store');
    try {
      const result = await pingDatabase();
      return { ok: true, database: result.database };
    } catch (error) {
      app.log.warn({ code: mongoConnectionMessage(error).code }, 'Backend readiness check failed');
      reply.code(503);
      return { ok: false, ...mongoConnectionMessage(error) };
    }
  });

  // Keep the existing public path so frontend health checks remain same-origin.
  app.get('/api/health/mongodb', async (_request, reply) => {
    reply.header('Cache-Control', 'no-store');
    try {
      const result = await pingDatabase();
      return { connected: true, database: result.database };
    } catch (error) {
      const failure = mongoConnectionMessage(error);
      app.log.warn({ code: failure.code }, 'MongoDB health check failed');
      reply.code(503);
      return { connected: false, ...failure };
    }
  });
}
