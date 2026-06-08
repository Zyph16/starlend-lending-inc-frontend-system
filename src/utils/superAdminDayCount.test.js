import test from 'node:test';
import assert from 'node:assert/strict';

import { applySuperAdminDayCountEdit } from './superAdminDayCount.js';

test('loan date edits auto-calculate day count until the field is manually edited', () => {
  const initialForm = {
    loanStarted: '2026-01-01',
    loanDueDate: '2026-01-31',
    dayCount: '',
    dayCountManuallyEdited: false
  };

  const autoCalculated = applySuperAdminDayCountEdit(initialForm, {
    name: 'loanDueDate',
    value: '2026-02-03'
  });

  assert.equal(autoCalculated.loanDueDate, '2026-02-03');
  assert.equal(autoCalculated.dayCount, '33');
  assert.equal(autoCalculated.dayCountManuallyEdited, false);

  const manuallyEdited = applySuperAdminDayCountEdit(autoCalculated, {
    name: 'dayCount',
    value: '51'
  });

  assert.equal(manuallyEdited.dayCount, '51');
  assert.equal(manuallyEdited.dayCountManuallyEdited, true);

  const preservedManualValue = applySuperAdminDayCountEdit(manuallyEdited, {
    name: 'loanStarted',
    value: '2026-01-10'
  });

  assert.equal(preservedManualValue.loanStarted, '2026-01-10');
  assert.equal(preservedManualValue.dayCount, '51');
  assert.equal(preservedManualValue.dayCountManuallyEdited, true);
});
