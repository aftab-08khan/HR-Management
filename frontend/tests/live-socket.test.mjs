import test from 'node:test';
import assert from 'node:assert/strict';
import {liveSocketUrl} from '../lib/live-socket.js';

test('live notifications use a same-origin socket during local development', () => {
  assert.equal(liveSocketUrl('http://localhost:3000/dashboard'), 'ws://localhost:3000/api/live');
  assert.equal(liveSocketUrl('https://peopleos.example/dashboard'), 'wss://peopleos.example/api/live');
});

test('live notifications can connect directly to the separately hosted backend', () => {
  assert.equal(liveSocketUrl('https://peopleos.example/', 'wss://peopleos-api.onrender.com/api/live'), 'wss://peopleos-api.onrender.com/api/live');
});

test('live socket configuration rejects unsafe or malformed endpoints', () => {
  for (const value of ['not-a-url', 'https://peopleos-api.onrender.com/api/live', 'wss://peopleos-api.onrender.com/other', 'wss://user:pass@peopleos-api.onrender.com/api/live', 'wss://peopleos-api.onrender.com/api/live?token=secret']) {
    assert.throws(() => liveSocketUrl('https://peopleos.example/', value));
  }
});
