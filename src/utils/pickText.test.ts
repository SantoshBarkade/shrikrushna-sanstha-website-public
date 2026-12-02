import test from 'node:test';
import assert from 'node:assert/strict';
import { pickText, pickFallback } from './pickText.ts';

test('pickText: returns Marathi text when lang is mr', () => {
  assert.equal(pickText('mr', 'मराठी मजकूर', 'English text'), 'मराठी मजकूर');
  assert.equal(pickText('mr', 'मराठी मजकूर', ''), 'मराठी मजकूर');
  assert.equal(pickText('mr', 'मराठी मजकूर', undefined), 'मराठी मजकूर');
});

test('pickText: returns English text when lang is en and English is non-empty', () => {
  assert.equal(pickText('en', 'मराठी मजकूर', 'English text'), 'English text');
});

test('pickText: falls back to Marathi when lang is en and English is empty or whitespace', () => {
  assert.equal(pickText('en', 'मराठी मजकूर', ''), 'मराठी मजकूर');
  assert.equal(pickText('en', 'मराठी मजकूर', '   '), 'मराठी मजकूर');
  assert.equal(pickText('en', 'मराठी मजकूर', null), 'मराठी मजकूर');
  assert.equal(pickText('en', 'मराठी मजकूर', undefined), 'मराठी मजकूर');
});

test('pickFallback: returns English text when present and non-empty', () => {
  assert.equal(pickFallback('English text', 'मराठी मजकूर'), 'English text');
});

test('pickFallback: falls back to Marathi text when English is empty, whitespace, null, or undefined', () => {
  assert.equal(pickFallback('', 'मराठी मजकूर'), 'मराठी मजकूर');
  assert.equal(pickFallback('   ', 'मराठी मजकूर'), 'मराठी मजकूर');
  assert.equal(pickFallback(null, 'मराठी मजकूर'), 'मराठी मजकूर');
  assert.equal(pickFallback(undefined, 'मराठी मजकूर'), 'मराठी मजकूर');
});
