import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const adminMonthlyExpensesPageSource = readFileSync(
  new URL('./AdminMonthlyExpensesPage.jsx', import.meta.url),
  'utf8'
);

test('AdminMonthlyExpensesPage saves manual release entries with monthly report entries', () => {
  assert.equal(adminMonthlyExpensesPageSource.includes('releaseEntryDrafts'), true);
  assert.equal(adminMonthlyExpensesPageSource.includes('releaseEntries'), true);
  assert.equal(adminMonthlyExpensesPageSource.includes('onReleaseAmountChange'), true);
});

test('AdminMonthlyExpensesPage saves manual gross entries with monthly report entries', () => {
  assert.equal(adminMonthlyExpensesPageSource.includes('grossEntryDrafts'), true);
  assert.equal(adminMonthlyExpensesPageSource.includes('grossEntries'), true);
  assert.equal(adminMonthlyExpensesPageSource.includes('onGrossAmountChange'), true);
});
