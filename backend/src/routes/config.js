import {demoAccessEnabled} from '../lib/demo-session.js';

export async function registerConfigRoutes(app) {
  app.get('/api/config', async (_request, reply) => {
    reply.header('Cache-Control', 'private, no-store');
    return {
      google: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
      database: Boolean(process.env.MONGODB_URI),
      email: Boolean(process.env.RESEND_API_KEY),
      demoEnabled: demoAccessEnabled(),
    };
  });
}
