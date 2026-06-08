import test from 'node:test';
import assert from 'node:assert/strict';

import { formatBorrowerAccountDisplay } from './borrowerAccountDisplay.js';

test('formatBorrowerAccountDisplay prefers the saved account name', () => {
  const result = formatBorrowerAccountDisplay({
    firstName: 'AIDA',
    lastName: 'ABAGON',
    tableAccountName: 'OLD VALUE',
    accountName: 'ACEBUCHE, MELVIN'
  });

  assert.equal(result, 'ACEBUCHE, MELVIN');
});

test('formatBorrowerAccountDisplay falls back to existing account text when account name is missing', () => {
  const result = formatBorrowerAccountDisplay({
    firstName: '',
    lastName: '',
    accountName: '',
    tableAccountName: '  ACCT   DISPLAY  '
  });

  assert.equal(result, 'ACCT DISPLAY');
});

test('formatBorrowerAccountDisplay falls back to surname comma firstname when no stored account text exists', () => {
  const result = formatBorrowerAccountDisplay({
    firstName: 'AIDA',
    lastName: 'ABAGON',
    accountName: '',
    tableAccountName: ''
  });

  assert.equal(result, 'ABAGON, AIDA');
});
