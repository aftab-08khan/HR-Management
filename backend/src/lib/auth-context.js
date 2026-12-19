import { AsyncLocalStorage } from 'node:async_hooks';
import { getToken } from 'next-auth/jwt';

const currentRequest = new AsyncLocalStorage();

function cookiesFromHeader(header = '') {
  const cookies = {};
  for (const segment of header.split(';')) {
    const separator = segment.indexOf('=');
    if (separator < 1) continue;
    const name = segment.slice(0, separator).trim();
    try {
      cookies[name] = decodeURIComponent(segment.slice(separator + 1).trim());
    } catch {
      // Ignore malformed cookies; token decoding will fail closed.
    }
  }
  return cookies;
}

export function withAuthRequest(request, callback) {
  return currentRequest.run(request, callback);
}

/** Decode the existing NextAuth JWT in the API request without trusting client role fields. */
export async function getServerSession() {
  const request = currentRequest.getStore();
  const secret = process.env.NEXTAUTH_SECRET;
  if (!request || !secret) return null;

  let token;
  try {
    token = await getToken({
      req: {
        headers: request.headers,
        cookies: cookiesFromHeader(request.headers.cookie),
      },
      secret,
    });
  } catch {
    return null;
  }

  if (typeof token?.email !== 'string' || !token.email || !Number.isInteger(token.exp)) return null;
  return {
    user: {
      id: token.sub,
      email: token.email,
      name: token.name,
      role: token.role,
      workspaceId: token.workspaceId,
      workspaceName: token.workspaceName,
      memberCode: token.memberCode,
      verifiedGoogle: token.verifiedGoogle === true,
      authMethod: token.authMethod,
      credentialVersion: token.credentialVersion,
      exp: token.exp,
    },
    expires: new Date(token.exp * 1000).toISOString(),
  };
}
