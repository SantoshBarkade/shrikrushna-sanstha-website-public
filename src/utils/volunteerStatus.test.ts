import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeVolunteerStatus } from './volunteerStatus.ts';

test('normalizeVolunteerStatus: maps legacy rejected to declined', () => {
  assert.equal(normalizeVolunteerStatus('rejected'), 'declined');
});

test('normalizeVolunteerStatus: keeps canonical declined status unchanged', () => {
  assert.equal(normalizeVolunteerStatus('declined'), 'declined');
});

test('normalizeVolunteerStatus: keeps legacy reviewing status unchanged', () => {
  assert.equal(normalizeVolunteerStatus('reviewing'), 'reviewing');
});

test('normalizeVolunteerStatus: keeps canonical new status unchanged', () => {
  assert.equal(normalizeVolunteerStatus('new'), 'new');
});

test('normalizeVolunteerStatus: defaults null and undefined to new', () => {
  assert.equal(normalizeVolunteerStatus(null), 'new');
  assert.equal(normalizeVolunteerStatus(undefined), 'new');
  assert.equal(normalizeVolunteerStatus(''), 'new');
});

test('normalizeVolunteerStatus: preserves custom unknown values', () => {
  assert.equal(normalizeVolunteerStatus('custom_state' as any), 'custom_state');
});
