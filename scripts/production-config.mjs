import {isIP} from 'node:net';

const validPort = value => value === undefined || value === '' || (/^\d+$/.test(String(value)) && Number(value) >= 1 && Number(value) <= 65535);

function parseOrigin(value) {
  if (typeof value !== 'string' || !value.trim()) return null;
  try {
    const url = new URL(value);
    if (url.username || url.password || url.search || url.hash || (url.pathname !== '/' && url.pathname !== '')) return null;
    return url;
  } catch {return null;}
}

function isLoopback(hostname) {
  const host = hostname.replace(/^\[|\]$/g, '').toLowerCase();
  return host === 'localhost' || host.endsWith('.localhost') || host === '::1' || host.startsWith('127.') || (isIP(host) === 4 && host.startsWith('127.'));
}

export function productionConfigurationErrors(env = process.env) {
  if (env.NODE_ENV !== 'production') return [];
  const errors = [];
  if (!/^mongodb(?:\+srv)?:\/\//i.test(env.MONGODB_URI || '')) errors.push('MONGODB_URI must contain a MongoDB connection URI.');
  if (Buffer.byteLength(env.NEXTAUTH_SECRET || '', 'utf8') < 32) errors.push('NEXTAUTH_SECRET must contain at least 32 bytes.');

  const frontend = parseOrigin(env.NEXTAUTH_URL);
  if (!frontend || frontend.protocol !== 'https:' || isLoopback(frontend.hostname)) {
    errors.push('NEXTAUTH_URL must be the public HTTPS origin (for example, https://people.example.com).');
  }

  if (env.FRONTEND_ORIGIN) {
    const configuredFrontend = parseOrigin(env.FRONTEND_ORIGIN);
    if (!configuredFrontend || !frontend || configuredFrontend.origin !== frontend.origin) {
      errors.push('FRONTEND_ORIGIN must match the NEXTAUTH_URL origin.');
    }
  }

  if ((env.GOOGLE_CLIENT_ID && !env.GOOGLE_CLIENT_SECRET) || (!env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET)) {
    errors.push('Configure both GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET, or leave both unset.');
  }

  if ((env.RESEND_API_KEY && !env.EMAIL_FROM) || (!env.RESEND_API_KEY && env.EMAIL_FROM)) {
    errors.push('Configure both RESEND_API_KEY and EMAIL_FROM, or leave both unset.');
  }

  if (!validPort(env.PORT)) errors.push('PORT must be an integer between 1 and 65535.');
  if (!validPort(env.BACKEND_PORT)) errors.push('BACKEND_PORT must be an integer between 1 and 65535.');

  const backendValue = env.BACKEND_URL || `http://127.0.0.1:${env.BACKEND_PORT || 4000}`;
  const backend = parseOrigin(backendValue);
  if (!backend || !['http:', 'https:'].includes(backend.protocol)) {
    errors.push('BACKEND_URL must be an internal HTTP or HTTPS origin without credentials, path, query, or fragment.');
  }
  return errors;
}

export function assertProductionConfiguration(env = process.env) {
  const errors = productionConfigurationErrors(env);
  if (errors.length) throw new Error(`Production configuration is incomplete:\n${errors.map(error => `- ${error}`).join('\n')}`);
}
