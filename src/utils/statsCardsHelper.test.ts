import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateHomeStatsCards,
  calculateAboutStatsCards,
} from './statsCardsHelper.ts';

test('calculateHomeStatsCards: returns empty when all inputs are empty or 0', () => {
  assert.deepEqual(calculateHomeStatsCards('', '', 0), []);
  assert.deepEqual(calculateHomeStatsCards(null, undefined, 0), []);
  assert.deepEqual(calculateHomeStatsCards('0', '०', 0), []);
});

test('calculateHomeStatsCards: returns partial cards when only some values > 0', () => {
  const onlyBeneficiaries = calculateHomeStatsCards('५०००+', '', 0);
  assert.equal(onlyBeneficiaries.length, 1);
  assert.equal(onlyBeneficiaries[0].id, 'beneficiaries');
  assert.equal(onlyBeneficiaries[0].count, 5000);

  const onlyVillages = calculateHomeStatsCards(null, '२५ गावे', 0);
  assert.equal(onlyVillages.length, 1);
  assert.equal(onlyVillages[0].id, 'villages');
  assert.equal(onlyVillages[0].count, 25);

  const onlyInitiatives = calculateHomeStatsCards('', '', 8);
  assert.equal(onlyInitiatives.length, 1);
  assert.equal(onlyInitiatives[0].id, 'initiatives');
  assert.equal(onlyInitiatives[0].count, 8);
});

test('calculateHomeStatsCards: returns full 3 cards when all 3 have values > 0', () => {
  const full = calculateHomeStatsCards('7500+', '30+', 12);
  assert.equal(full.length, 3);
  assert.equal(full[0].id, 'beneficiaries');
  assert.equal(full[0].count, 7500);
  assert.equal(full[1].id, 'villages');
  assert.equal(full[1].count, 30);
  assert.equal(full[2].id, 'initiatives');
  assert.equal(full[2].count, 12);
});

test('calculateAboutStatsCards: returns empty when all inputs are empty or 0', () => {
  assert.deepEqual(calculateAboutStatsCards('', '', 0, 0), []);
  assert.deepEqual(calculateAboutStatsCards(null, undefined, 0, 0), []);
  assert.deepEqual(calculateAboutStatsCards('0', '०', 0, 0), []);
});

test('calculateAboutStatsCards: returns partial cards correctly', () => {
  const partial = calculateAboutStatsCards('५०००', '', 5, 0);
  assert.equal(partial.length, 2);
  assert.equal(partial[0].id, 'beneficiaries');
  assert.equal(partial[0].count, 5000);
  assert.equal(partial[1].id, 'initiatives');
  assert.equal(partial[1].count, 5);
});

test('calculateAboutStatsCards: returns all 4 cards when all values > 0', () => {
  const full = calculateAboutStatsCards('10000', '25', 8, 4);
  assert.equal(full.length, 4);
  assert.equal(full[0].id, 'beneficiaries');
  assert.equal(full[0].count, 10000);
  assert.equal(full[1].id, 'initiatives');
  assert.equal(full[1].count, 8);
  assert.equal(full[2].id, 'villages');
  assert.equal(full[2].count, 25);
  assert.equal(full[3].id, 'schemes');
  assert.equal(full[3].count, 4);
});
