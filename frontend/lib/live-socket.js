/** Resolve the app's same-origin socket locally or a public backend socket URL in deployments. */
export function liveSocketUrl(pageHref, configuredUrl = '') {
  let url;
  try {
    url = configuredUrl ? new URL(configuredUrl) : new URL('/api/live', pageHref);
  } catch {
    throw new Error('The live notification socket URL is invalid.');
  }
  if (!configuredUrl) url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
  if (!['ws:', 'wss:'].includes(url.protocol) || url.pathname !== '/api/live' || url.username || url.password || url.search || url.hash) {
    throw new Error('The live notification socket URL must be a ws(s) /api/live endpoint.');
  }
  return url.toString();
}
