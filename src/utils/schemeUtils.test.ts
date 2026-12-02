/**
 * Unit & Behavioral Test Suite for Scheme Document Quick-Add Pills (ADM-17)
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  STANDARD_SCHEME_DOCUMENTS,
  parseDocumentList,
  hasDocument,
  addDocument,
  removeDocument,
} from './schemeUtils.ts';

test('ADM-17: standard documents list includes all approved rural Maharashtra documents', () => {
  assert.equal(STANDARD_SCHEME_DOCUMENTS.length, 7);
  const ids = STANDARD_SCHEME_DOCUMENTS.map((d) => d.id);
  assert.ok(ids.includes('aadhaar'));
  assert.ok(ids.includes('ration'));
  assert.ok(ids.includes('income'));
  assert.ok(ids.includes('domicile'));
  assert.ok(ids.includes('disability'));
  assert.ok(ids.includes('bank'));
  assert.ok(ids.includes('7_12'));

  // Verify bilingual labels
  const aadhaar = STANDARD_SCHEME_DOCUMENTS.find((d) => d.id === 'aadhaar');
  assert.equal(aadhaar?.labelMr, 'आधार कार्ड');
  assert.equal(aadhaar?.labelEn, 'Aadhaar Card');

  const landExtract = STANDARD_SCHEME_DOCUMENTS.find((d) => d.id === '7_12');
  assert.equal(landExtract?.labelMr, '७/१२ उतारा');
  assert.equal(landExtract?.labelEn, '7/12 Extract');
});

test('ADM-17: parseDocumentList splits documents by commas, semicolons, and newlines', () => {
  assert.deepEqual(parseDocumentList(''), []);
  assert.deepEqual(parseDocumentList(null), []);
  assert.deepEqual(parseDocumentList(undefined), []);

  const commaList = parseDocumentList('आधार कार्ड, रेशन कार्ड, उत्पन्नाचा दाखला');
  assert.deepEqual(commaList, ['आधार कार्ड', 'रेशन कार्ड', 'उत्पन्नाचा दाखला']);

  const mixedList = parseDocumentList('Aadhaar Card; Ration Card\nIncome Certificate, 7/12 Extract');
  assert.deepEqual(mixedList, [
    'Aadhaar Card',
    'Ration Card',
    'Income Certificate',
    '7/12 Extract',
  ]);
});

test('ADM-17: hasDocument accurately detects presence ignoring case and extra whitespace', () => {
  const docs = 'आधार कार्ड, रेशन कार्ड, बँक पासबूक';
  assert.equal(hasDocument(docs, 'आधार कार्ड'), true);
  assert.equal(hasDocument(docs, '  आधार कार्ड  '), true);
  assert.equal(hasDocument(docs, 'रेशन कार्ड'), true);
  assert.equal(hasDocument(docs, 'उत्पन्नाचा दाखला'), false);

  const enDocs = 'Aadhaar Card, Ration Card, Bank Passbook';
  assert.equal(hasDocument(enDocs, 'aadhaar card'), true);
  assert.equal(hasDocument(enDocs, 'RATION CARD'), true);
  assert.equal(hasDocument(enDocs, 'Income Certificate'), false);
});

test('ADM-17: addDocument appends to empty form', () => {
  assert.equal(addDocument('', 'आधार कार्ड'), 'आधार कार्ड');
  assert.equal(addDocument(null, 'Aadhaar Card'), 'Aadhaar Card');
  assert.equal(addDocument(undefined, 'आधार कार्ड'), 'आधार कार्ड');
});

test('ADM-17: addDocument prevents duplicate entries', () => {
  const current = 'आधार कार्ड, रेशन कार्ड';
  const result = addDocument(current, 'आधार कार्ड');
  assert.equal(result, 'आधार कार्ड, रेशन कार्ड');

  const enCurrent = 'Aadhaar Card, Ration Card';
  const enResult = addDocument(enCurrent, 'Aadhaar Card');
  assert.equal(enResult, 'Aadhaar Card, Ration Card');
});

test('ADM-17: addDocument preserves existing custom documents and handles trailing delimiters', () => {
  // Custom manual entry preserved
  const withCustom = 'विशेष वैद्यकीय प्रमाणपत्र, ग्रामपंचायत शिफारस पत्र';
  const updated = addDocument(withCustom, 'उत्पन्नाचा दाखला');
  assert.equal(
    updated,
    'विशेष वैद्यकीय प्रमाणपत्र, ग्रामपंचायत शिफारस पत्र, उत्पन्नाचा दाखला'
  );

  // Trailing comma cleanup
  const trailingComma = 'आधार कार्ड, ';
  const cleaned = addDocument(trailingComma, 'रेशन कार्ड');
  assert.equal(cleaned, 'आधार कार्ड, रेशन कार्ड');
});

test('ADM-17: removeDocument removes specific document and preserves remaining', () => {
  const current = 'आधार कार्ड, रेशन कार्ड, उत्पन्नाचा दाखला';
  const removed = removeDocument(current, 'रेशन कार्ड');
  assert.equal(removed, 'आधार कार्ड, उत्पन्नाचा दाखला');

  // Removing the only document leaves empty string
  assert.equal(removeDocument('आधार कार्ड', 'आधार कार्ड'), '');

  // Removing non-existent document leaves list unchanged
  assert.equal(removeDocument(current, 'बँक पासबूक'), 'आधार कार्ड, रेशन कार्ड, उत्पन्नाचा दाखला');
});

test('ADM-17: manual entry remains fully compatible alongside quick-add pills', () => {
  // User types manually
  let text = 'स्वयंघोषणापत्र (Self Declaration)';

  // User then clicks a quick-add pill
  text = addDocument(text, 'आधार कार्ड');
  assert.equal(text, 'स्वयंघोषणापत्र (Self Declaration), आधार कार्ड');

  // User manually appends more text
  text += ', तहसीलदार स्वाक्षरी';

  // Quick-add check still detects standard document
  assert.equal(hasDocument(text, 'आधार कार्ड'), true);
  assert.equal(hasDocument(text, 'रेशन कार्ड'), false);

  // Removing standard document preserves user manual text
  text = removeDocument(text, 'आधार कार्ड');
  assert.equal(text, 'स्वयंघोषणापत्र (Self Declaration), तहसीलदार स्वाक्षरी');
});
