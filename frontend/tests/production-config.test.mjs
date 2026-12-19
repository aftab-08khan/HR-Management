import test from 'node:test';
import assert from 'node:assert/strict';
import {assertProductionConfiguration, productionConfigurationErrors} from '../../scripts/production-config.mjs';
import {upgradeRequestPath, websocketBackendTarget} from '../server.mjs';

const production = {
  NODE_ENV: 'production',
  MONGODB_URI: 'mongodb+srv://app-user:encoded%40password@cluster0.example.mongodb.net/peopleos?retryWrites=true&w=majority',
  NEXTAUTH_URL: 'https://people.example.com',
  NEXTAUTH_SECRET: 's'.repeat(48),
  FRONTEND_ORIGIN: 'https://people.example.com',
  BACKEND_URL: 'http://127.0.0.1:4000',
};

test('production configuration accepts a complete secure deployment and ignores development mode', () => {
  assert.deepEqual(productionConfigurationErrors(production), []);
  assert.doesNotThrow(() => assertProductionConfiguration(production));
  assert.deepEqual(productionConfigurationErrors({NODE_ENV: 'development'}), []);
});

test('production startup rejects missing secrets, non-HTTPS URLs, mismatched origins, and partial integrations', () => {
  const invalid = {
    ...production,
    MONGODB_URI: '',
    NEXTAUTH_SECRET: 'short',
    NEXTAUTH_URL: 'http://localhost:3000',
    FRONTEND_ORIGIN: 'https://other.example.com',
    GOOGLE_CLIENT_ID: 'client-id',
    RESEND_API_KEY: 'resend-key',
  };
  const errors = productionConfigurationErrors(invalid);
  assert.equal(errors.length, 6);
  assert.throws(() => assertProductionConfiguration(invalid), /Production configuration is incomplete/);
});

test('WebSocket forwarding preserves the backend origin and notification query string', () => {
  assert.deepEqual(websocketBackendTarget({BACKEND_URL: 'https://api.example.com:8443'}, '/api/live?token=opaque'), {
    protocol: 'https:', hostname: 'api.example.com', port: '8443', path: '/api/live?token=opaque',
  });
  assert.equal(upgradeRequestPath('/api/live?token=opaque'), '/api/live');
});

test('WebSocket forwarding rejects absolute, protocol-relative, malformed, and non-origin backend targets', () => {
  for (const target of ['http://attacker.example/api/live', '//attacker.example/api/live', '', null]) {
    assert.equal(upgradeRequestPath(target), null);
    assert.throws(() => websocketBackendTarget({BACKEND_URL: 'http://127.0.0.1:4000'}, target));
  }
  assert.throws(() => websocketBackendTarget({BACKEND_URL: 'http://127.0.0.1:4000/internal'}, '/api/live'), /origin/);
});
