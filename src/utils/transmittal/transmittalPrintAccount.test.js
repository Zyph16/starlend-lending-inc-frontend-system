import test from 'node:test';
import assert from 'node:assert/strict';

import {
  selectTransmittalPrintAccountValue,
  formatTransmittalPrintAccountValue
} from './transmittalPrintAccount.js';

test('selectTransmittalPrintAccountValue prefers the saved account name', () => {
  const result = selectTransmittalPrintAccountValue({
    firstName: 'AIDA',
    lastName: 'ABAGON',
    tableAccountName: 'ACCOUNT DISPLAY',
    accountName: 'ACEBUCHE, MELVIN',
    latestStatementAccountName: 'STATEMENT ACCOUNT',
    borrowerPrintName: 'BORROWER PRINT NAME',
    borrowerName: 'BORROWER NAME'
  });

  assert.equal(result, 'ACEBUCHE, MELVIN');
});

test('selectTransmittalPrintAccountValue falls back to account text when saved account name is unavailable', () => {
  const result = selectTransmittalPrintAccountValue({
    tableAccountName: '   ',
    accountName: 'ACCOUNT RAW',
    latestStatementAccountName: '',
    borrowerPrintName: 'BORROWER PRINT NAME',
    borrowerName: 'BORROWER NAME'
  });

  assert.equal(result, 'ACCOUNT RAW');
});

test('formatTransmittalPrintAccountValue keeps fallback account text normalized when no saved account name exists', () => {
  const result = formatTransmittalPrintAccountValue({
    tableAccountName: '  ACCT   DISPLAY  ',
    borrowerPrintName: 'Borrower Name'
  });

  assert.equal(result, 'ACCT DISPLAY');
});
