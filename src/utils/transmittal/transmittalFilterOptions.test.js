import test from 'node:test';
import assert from 'node:assert/strict';

import {
  BLANK_REMARKS_FILTER_OPTION,
  buildTransmittalFilterOptions
} from './transmittalFilterOptions.js';

function matchesSearch(record, searchTerm) {
  const normalizedSearch = String(searchTerm || '').trim().toLowerCase();

  if (!normalizedSearch) {
    return true;
  }

  return [
    record.tableAccountName,
    record.collector,
    record.remarks
  ]
    .filter(Boolean)
    .some((value) => String(value).toLowerCase().includes(normalizedSearch));
}

test('buildTransmittalFilterOptions narrows other dropdowns from the active remarks filter', () => {
  const openRecords = [
    {
      tableAccountName: 'Alpha Borrower',
      tableLoanStarted: '2026-01-01',
      assessment: 'active',
      collector: 'ALEXIS',
      remarks: 'RES'
    },
    {
      tableAccountName: 'Beta Borrower',
      tableLoanStarted: '2026-01-02',
      assessment: 'active',
      collector: 'MARK',
      remarks: ''
    },
    {
      tableAccountName: 'Gamma Borrower',
      tableLoanStarted: '2026-01-03',
      assessment: 'inactive',
      collector: 'JORDAN',
      remarks: 'PAID'
    }
  ];

  const options = buildTransmittalFilterOptions(openRecords, {
    searchTerm: '',
    filters: {
      date: '',
      assessment: '',
      collector: '',
      remarks: ['RES', BLANK_REMARKS_FILTER_OPTION]
    },
    matchesSearch,
    formatDate: (value) => value,
    formatAssessment: (value) => value,
    collectorDropdownOptions: ['ALEXIS', 'JORDAN', 'MARK']
  });

  assert.deepEqual(options.collector, ['ALEXIS', 'MARK']);
  assert.deepEqual(options.date, ['2026-01-01', '2026-01-02']);
  assert.deepEqual(options.assessment, ['active']);
});

test('buildTransmittalFilterOptions keeps remarks choices based on the other active filters only', () => {
  const openRecords = [
    {
      tableAccountName: 'Alpha Borrower',
      tableLoanStarted: '2026-01-01',
      assessment: 'active',
      collector: 'ALEXIS',
      remarks: 'RES'
    },
    {
      tableAccountName: 'Beta Borrower',
      tableLoanStarted: '2026-01-02',
      assessment: 'active',
      collector: 'ALEXIS',
      remarks: ''
    },
    {
      tableAccountName: 'Gamma Borrower',
      tableLoanStarted: '2026-01-03',
      assessment: 'inactive',
      collector: 'MARK',
      remarks: 'PAID'
    }
  ];

  const options = buildTransmittalFilterOptions(openRecords, {
    searchTerm: '',
    filters: {
      date: '',
      assessment: 'act',
      collector: 'alex',
      remarks: ['RES']
    },
    matchesSearch,
    formatDate: (value) => value,
    formatAssessment: (value) => value,
    collectorDropdownOptions: ['ALEXIS', 'MARK']
  });

  assert.deepEqual(
    options.remarks,
    [
      { value: BLANK_REMARKS_FILTER_OPTION, label: '(Blanks)' },
      { value: 'RES', label: 'RES' }
    ]
  );
  assert.deepEqual(options.collector, ['ALEXIS']);
});
