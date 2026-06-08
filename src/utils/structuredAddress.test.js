import test from 'node:test';
import assert from 'node:assert/strict';

import { composeStructuredAddress } from './structuredAddress.js';

test('composeStructuredAddress uses the visible barangay name before a POB marker', () => {
  const result = composeStructuredAddress('', 'Lavezares', 'Cataogan (POB)');

  assert.equal(result, 'Cataogan, Lavezares');
});

test('composeStructuredAddress preserves existing route-based address spacing', () => {
  const result = composeStructuredAddress('Purok 1', 'Catarman', 'Barangay Uno');

  assert.equal(result, 'Purok 1 Barangay Uno Catarman');
});

test('composeStructuredAddress preserves uppercase barangay acronyms and roman numerals', () => {
  const result = composeStructuredAddress('', 'Catarman', 'UEP II');

  assert.equal(result, 'UEP II, Catarman');
});

test('composeStructuredAddress preserves UEP II and title-cases city parentheticals', () => {
  const result = composeStructuredAddress('', 'CATARMAN (Capital)', 'Uep Ii');

  assert.equal(result, 'UEP II, Catarman (Capital)');
});
