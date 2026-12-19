import { tailwindUtilityMap } from './tailwind-utility-map.js';

function collect(value, tokens) {
  if (!value) return;
  if (typeof value === 'string' || typeof value === 'number') {
    for (const token of String(value).trim().split(/\s+/)) if (token) tokens.push(token);
    return;
  }
  if (Array.isArray(value)) { for (const item of value) collect(item, tokens); return; }
  if (typeof value === 'object') for (const [key, enabled] of Object.entries(value)) if (enabled) tokens.push(key);
}
function expand(tag, values) {
  const tokens = []; collect(values, tokens);
  const output = []; const seen = new Set();
  const append = (token) => { if (!token || seen.has(token)) return; seen.add(token); output.push(token); };
  if (tag) for (const utility of tailwindUtilityMap['tag:' + tag] || []) append(utility);
  for (const token of tokens) {
    const utilities = tailwindUtilityMap[token];
    if (utilities?.length) for (const utility of utilities) append(utility);
    else append(token);
  }
  return output.join(' ');
}
export function tw(...values) { return expand('', values); }
export function twElement(tag, ...values) { return expand(tag, values); }
