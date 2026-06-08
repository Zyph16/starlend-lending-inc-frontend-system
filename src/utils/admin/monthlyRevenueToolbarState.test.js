import test from 'node:test';
import assert from 'node:assert/strict';
import { buildMonthlyRevenueToolbarState } from './monthlyRevenueToolbarState.js';

test('buildMonthlyRevenueToolbarState exposes monthly revenue actions with the correct save label and disable state', () => {
  assert.deepEqual(
    buildMonthlyRevenueToolbarState({
      reportView: 'monthlyRevenue',
      isSavingReportEntries: false,
      hasUnsavedReportChanges: true
    }),
    {
      showRevenueActions: true,
      saveLabel: 'Save Sheet Entries',
      saveDisabled: false
    }
  );

  assert.deepEqual(
    buildMonthlyRevenueToolbarState({
      reportView: 'monthlyRevenue',
      isSavingReportEntries: false,
      hasUnsavedReportChanges: false
    }),
    {
      showRevenueActions: true,
      saveLabel: 'Saved',
      saveDisabled: true
    }
  );

  assert.deepEqual(
    buildMonthlyRevenueToolbarState({
      reportView: 'incomeStatement',
      isSavingReportEntries: false,
      hasUnsavedReportChanges: true
    }),
    {
      showRevenueActions: false,
      saveLabel: 'Save Sheet Entries',
      saveDisabled: false
    }
  );
});
