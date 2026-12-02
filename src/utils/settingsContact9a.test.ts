import test from 'node:test';
import assert from 'node:assert/strict';
import { mapContactInfoFromDb } from '../mappers/settings-contact.ts';
import { EMPTY_CONTACT_INFO } from '../context/emptyState.ts';

test('EMPTY_CONTACT_INFO contains empty defaults for new fields', () => {
  assert.equal(EMPTY_CONTACT_INFO.mapEmbedUrl, '');
  assert.equal(EMPTY_CONTACT_INFO.legal80gNo, '');
  assert.equal(EMPTY_CONTACT_INFO.legal12aNo, '');
  assert.equal(EMPTY_CONTACT_INFO.darpanId, '');
});

test('mapContactInfoFromDb maps DB row with new fields properly', () => {
  const row = {
    phone: '+91 9999999999',
    email: 'test@example.com',
    address_mr: 'पत्ता',
    address_en: 'Address',
    map_embed_url: 'https://www.google.com/maps/embed?pb=test',
    legal_80g_no: '80G-12345',
    legal_12a_no: '12A-67890',
    darpan_id: 'MH/2026/123456',
  };

  const mapped = mapContactInfoFromDb(row);
  assert.equal(mapped.phone, '+91 9999999999');
  assert.equal(mapped.mapEmbedUrl, 'https://www.google.com/maps/embed?pb=test');
  assert.equal(mapped.legal80gNo, '80G-12345');
  assert.equal(mapped.legal12aNo, '12A-67890');
  assert.equal(mapped.darpanId, 'MH/2026/123456');
});

test('mapContactInfoFromDb returns undefined for empty DB fields in non-null row', () => {
  const row = {
    phone: '+91 9999999999',
    email: 'test@example.com',
    address_mr: 'पत्ता',
    map_embed_url: null,
    legal_80g_no: '',
    legal_12a_no: undefined,
    darpan_id: null,
  };

  const mapped = mapContactInfoFromDb(row);
  assert.equal(mapped.mapEmbedUrl, undefined);
  assert.equal(mapped.legal80gNo, undefined);
  assert.equal(mapped.legal12aNo, undefined);
  assert.equal(mapped.darpanId, undefined);
});

test('mapContactInfoFromDb returns default placeholder with empty new fields when null', () => {
  const mapped = mapContactInfoFromDb(null);
  assert.equal(mapped.isVerifiedPlaceholder, true);
  assert.equal(mapped.mapEmbedUrl, '');
  assert.equal(mapped.legal80gNo, '');
  assert.equal(mapped.legal12aNo, '');
  assert.equal(mapped.darpanId, '');
});

test('validates google maps embed URL format correctly', () => {
  const isValidMapEmbed = (url: string): boolean => {
    if (!url.trim()) return true;
    if (url.length > 500) return false;
    if (url.includes('<') || url.includes('>')) return false;
    try {
      const parsed = new URL(url);
      if (parsed.protocol !== 'https:') return false;
      const validHosts = ['www.google.com', 'maps.google.com'];
      if (!validHosts.includes(parsed.hostname.toLowerCase())) return false;
      if (!parsed.pathname.startsWith('/maps/embed')) return false;
      return true;
    } catch {
      return false;
    }
  };

  assert.equal(isValidMapEmbed(''), true);
  assert.equal(isValidMapEmbed('https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!'), true);
  assert.equal(isValidMapEmbed('https://maps.google.com/maps/embed?pb=!1m18!1m12!'), true);
  assert.equal(isValidMapEmbed('http://www.google.com/maps/embed?pb=test'), false);
  assert.equal(isValidMapEmbed('https://evil.com/maps/embed?pb=test'), false);
  assert.equal(isValidMapEmbed('https://www.google.com/maps/place/test'), false);
  assert.equal(isValidMapEmbed('<script>alert(1)</script>'), false);
});

test('validates social link format correctly', () => {
  const isValidSocialUrl = (url: string): boolean => {
    if (!url.trim()) return true;
    if (url.length > 300) return false;
    if (url.includes('<') || url.includes('>')) return false;
    try {
      const parsed = new URL(url);
      return parsed.protocol === 'https:';
    } catch {
      return false;
    }
  };

  assert.equal(isValidSocialUrl(''), true);
  assert.equal(isValidSocialUrl('https://facebook.com/shrikrushna'), true);
  assert.equal(isValidSocialUrl('https://youtube.com/@shrikrushna'), true);
  assert.equal(isValidSocialUrl('https://instagram.com/shrikrushna'), true);
  assert.equal(isValidSocialUrl('javascript:alert(1)'), false);
  assert.equal(isValidSocialUrl('http://facebook.com'), false);
});
