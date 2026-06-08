import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const monthlyRevenueReportSheetSource = readFileSync(
  new URL('./MonthlyRevenueReportSheet.jsx', import.meta.url),
  'utf8'
);

test('MonthlyRevenueReportSheet renders amount release as an editable daily input', () => {
  assert.equal(monthlyRevenueReportSheetSource.includes('onReleaseAmountChange'), true);
  assert.equal(monthlyRevenueReportSheetSource.includes('Amount Release net for day'), true);
  assert.equal(monthlyRevenueReportSheetSource.includes('row.amountReleaseNet'), true);
});

