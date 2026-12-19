import { withAuthRequest } from '../lib/auth-context.js';

const OMIT_REQUEST_HEADERS = new Set([
  'connection',
  'content-length',
  'transfer-encoding',
]);

function toWebRequest(request) {
  const headers = new Headers();
  for (const [name, value] of Object.entries(request.headers)) {
    if (value === undefined || OMIT_REQUEST_HEADERS.has(name.toLowerCase())) continue;
    headers.set(name, Array.isArray(value) ? value.join(', ') : String(value));
  }

  let body;
  if (!['GET', 'HEAD'].includes(request.method)) {
    if (Buffer.isBuffer(request.body) || request.body instanceof Uint8Array) body = request.body;
    else if (typeof request.body === 'string') body = request.body;
    else if (request.body !== undefined) body = JSON.stringify(request.body);
  }

  const host = request.headers.host || '127.0.0.1';
  const url = new URL(request.raw.url || request.url, `http://${host}`);
  return new Request(url, {
    method: request.method,
    headers,
    ...(body === undefined ? {} : { body, duplex: 'half' }),
  });
}

async function sendWebResponse(response, reply) {
  if (!(response instanceof Response)) {
    throw new TypeError('API route must return a Web Response');
  }

  response.headers.forEach((value, name) => {
    if (name.toLowerCase() !== 'set-cookie') reply.header(name, value);
  });
  const cookies = response.headers.getSetCookie?.() || [];
  if (cookies.length) reply.header('set-cookie', cookies);

  reply.code(response.status);
  if (!response.body) return reply.send();
  return reply.send(Buffer.from(await response.arrayBuffer()));
}

export function registerWebRoute(app, { url, module, fixedParams = {}, bodyLimit }) {
  for (const method of ['GET', 'POST', 'PUT', 'PATCH', 'DELETE']) {
    if (typeof module[method] !== 'function') continue;
    app.route({
      method,
      url,
      ...(Number.isSafeInteger(bodyLimit) ? { bodyLimit } : {}),
      handler: async (request, reply) => {
        const webRequest = toWebRequest(request);
        const context = {
          params: Promise.resolve({ ...request.params, ...fixedParams }),
        };
        const response = await withAuthRequest(request.raw, () => module[method](webRequest, context));
        return sendWebResponse(response, reply);
      },
    });
  }
}

