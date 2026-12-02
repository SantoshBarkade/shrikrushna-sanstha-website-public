/**
 * Unit & Behavioral Test Suite for Officials Circular Avatar Preview (ADM-13)
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_OFFICIAL_FALLBACK_IMAGE,
  getOfficialInitials,
  formatOfficialPreviewAlt,
} from './officialUtils.ts';

test('ADM-13: getOfficialInitials generates 1-2 character initials for monogram fallback', () => {
  assert.equal(getOfficialInitials('संतोष निकम'), 'स.न.');
  assert.equal(getOfficialInitials('Santosh Nikam'), 'S.N.');
  assert.equal(getOfficialInitials('श्री. अमोल निकम'), 'अ.न.');
  assert.equal(getOfficialInitials('अध्यक्ष'), 'अध');
  assert.equal(getOfficialInitials('', 'President'), 'Pr');
  assert.equal(getOfficialInitials('', ''), 'सं');
});

test('ADM-13: formatOfficialPreviewAlt provides accessible, descriptive text for both views', () => {
  // Rectangular view alt text
  const rectMr = formatOfficialPreviewAlt('संतोष निकम', 'Santosh Nikam', 'mr', false);
  assert.equal(rectMr, 'संतोष निकम यांचा मूळ आयताकृती फोटो');

  const rectEn = formatOfficialPreviewAlt('संतोष निकम', 'Santosh Nikam', 'en', false);
  assert.equal(rectEn, 'Original rectangular photo for Santosh Nikam');

  // Circular avatar view alt text
  const circleMr = formatOfficialPreviewAlt('संतोष निकम', 'Santosh Nikam', 'mr', true);
  assert.equal(circleMr, 'संतोष निकम यांचे परिपत्रक अवतार पूर्वावलोकन');

  const circleEn = formatOfficialPreviewAlt('संतोष निकम', 'Santosh Nikam', 'en', true);
  assert.equal(circleEn, 'Circular avatar preview for Santosh Nikam');

  // Fallback when name is empty
  const defaultMr = formatOfficialPreviewAlt('', '', 'mr', true);
  assert.equal(defaultMr, 'पदाधिकारी यांचे परिपत्रक अवतार पूर्वावलोकन');
});
