import test from 'node:test';
import assert from 'node:assert/strict';
import { isValidTokenFormat } from './auth.ts';

test('isValidTokenFormat accepts genuine 64-character hex Bearer token', () => {
  const genuineToken = 'a1b2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e5f60718293a4b5c6d7e8f90';
  assert.equal(isValidTokenFormat(genuineToken), true);
});

test('isValidTokenFormat rejects insecure legacy strings and shortcuts', () => {
  assert.equal(isValidTokenFormat('local-session'), false);
  assert.equal(isValidTokenFormat('authenticated'), false);
  assert.equal(isValidTokenFormat('admin'), false);
  assert.equal(isValidTokenFormat(''), false);
  assert.equal(isValidTokenFormat(null), false);
  assert.equal(isValidTokenFormat(undefined), false);
  assert.equal(isValidTokenFormat(12345), false);
});

test('isValidTokenFormat rejects malformed or truncated tokens', () => {
  // 63 characters (1 short)
  const shortToken = 'a1b2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e5f60718293a4b5c6d7e8f9';
  assert.equal(isValidTokenFormat(shortToken), false);

  // 64 characters with non-hex character 'z'
  const nonHexToken = 'z1b2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e5f60718293a4b5c6d7e8f90';
  assert.equal(isValidTokenFormat(nonHexToken), false);
});
