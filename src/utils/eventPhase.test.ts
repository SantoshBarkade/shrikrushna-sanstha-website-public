import test from 'node:test';
import assert from 'node:assert/strict';
import { getEventPhase } from './eventPhase.ts';

test('getEventPhase: cancelled stored status always returns cancelled', () => {
  const result = getEventPhase({
    status: 'cancelled',
    startDate: '2026-12-01',
    endDate: '2026-12-05',
  }, '2026-11-19');
  assert.equal(result, 'cancelled');
});

test('getEventPhase: invalid or empty dates fall back to stored status', () => {
  assert.equal(getEventPhase({ status: 'completed', startDate: '' }, '2026-11-19'), 'completed');
  assert.equal(getEventPhase({ status: 'ongoing', startDate: null }, '2026-11-19'), 'ongoing');
  assert.equal(getEventPhase({ status: 'invalid-status', startDate: 'not-a-date' }, '2026-11-19'), 'upcoming');
});

test('getEventPhase: end date missing defaults to start date', () => {
  // Before start date
  assert.equal(getEventPhase({ startDate: '2026-11-25' }, '2026-11-19'), 'upcoming');
  // On start date (single day event is ongoing)
  assert.equal(getEventPhase({ startDate: '2026-11-19' }, '2026-11-19'), 'ongoing');
  // After start date
  assert.equal(getEventPhase({ startDate: '2026-11-10' }, '2026-11-19'), 'completed');
});

test('getEventPhase: today equals start date', () => {
  const result = getEventPhase({
    startDate: '2026-11-19',
    endDate: '2026-11-22',
  }, '2026-11-19');
  assert.equal(result, 'ongoing');
});

test('getEventPhase: today equals end date', () => {
  const result = getEventPhase({
    startDate: '2026-11-15',
    endDate: '2026-11-19',
  }, '2026-11-19');
  assert.equal(result, 'ongoing');
});

test('getEventPhase: day boundaries (upcoming vs ongoing vs completed)', () => {
  const evt = {
    startDate: '2026-11-20',
    endDate: '2026-11-25',
  };

  // 1 day before start date -> upcoming
  assert.equal(getEventPhase(evt, '2026-11-19'), 'upcoming');

  // Exact start date -> ongoing
  assert.equal(getEventPhase(evt, '2026-11-20'), 'ongoing');

  // Inside range -> ongoing
  assert.equal(getEventPhase(evt, '2026-11-22'), 'ongoing');

  // Exact end date -> ongoing
  assert.equal(getEventPhase(evt, '2026-11-25'), 'ongoing');

  // 1 day after end date -> completed
  assert.equal(getEventPhase(evt, '2026-11-26'), 'completed');
});
