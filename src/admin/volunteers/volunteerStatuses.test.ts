import test from 'node:test';
import assert from 'node:assert/strict';
import {
  VOLUNTEER_SETTABLE_STATUSES,
  VOLUNTEER_STATUS_LABELS,
  normalizeVolunteerStatus,
  getVolunteerStatusLabel,
  getVolunteerFilterOptions,
} from './volunteerStatuses.ts';

test('volunteerStatuses: defines exact 5 settable choices', () => {
  const ids = VOLUNTEER_SETTABLE_STATUSES.map((s) => s.id);
  assert.deepEqual(ids, ['new', 'contacted', 'approved', 'declined', 'archived']);
  assert.equal(ids.includes('reviewing' as any), false);
  assert.equal(ids.includes('rejected' as any), false);
});

test('volunteerStatuses: maps legacy rejected to declined', () => {
  assert.equal(normalizeVolunteerStatus('rejected'), 'declined');
  assert.equal(normalizeVolunteerStatus('approved'), 'approved');
  assert.equal(getVolunteerStatusLabel('rejected', 'mr'), 'नाकारले');
  assert.equal(getVolunteerStatusLabel('rejected', 'en'), 'Declined');
});

test('volunteerStatuses: displays reviewing as Under review / तपासणी सुरू', () => {
  assert.equal(getVolunteerStatusLabel('reviewing', 'mr'), 'तपासणी सुरू');
  assert.equal(getVolunteerStatusLabel('reviewing', 'en'), 'Under review');
});

test('volunteerStatuses: filter options omit reviewing when no row has it', () => {
  const list = [
    { status: 'new' },
    { status: 'approved' },
    { status: 'declined' },
  ];
  const filtersMr = getVolunteerFilterOptions(list, 'mr');
  const ids = filtersMr.map((f) => f.id);
  assert.deepEqual(ids, ['all', 'new', 'contacted', 'approved', 'declined', 'archived']);
});

test('volunteerStatuses: filter options include reviewing only when at least one row has it', () => {
  const list = [
    { status: 'new' },
    { status: 'reviewing' },
    { status: 'approved' },
  ];
  const filtersMr = getVolunteerFilterOptions(list, 'mr');
  const ids = filtersMr.map((f) => f.id);
  assert.deepEqual(ids, ['all', 'new', 'contacted', 'approved', 'declined', 'archived', 'reviewing']);
  const reviewingOpt = filtersMr.find((f) => f.id === 'reviewing');
  assert.equal(reviewingOpt?.label, 'तपासणी सुरू');
});
