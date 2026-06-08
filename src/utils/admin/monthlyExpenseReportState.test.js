import test from 'node:test';
import assert from 'node:assert/strict';

import {
  buildDerivedReport,
  buildGrossEntryDraftKey,
  buildGrossEntryDrafts,
  buildReleaseEntryDraftKey,
  buildReleaseEntryDrafts,
  buildReportEntryDraftKey,
  buildReportEntryDrafts
} from './monthlyExpenseReportState.js';

test('buildReportEntryDrafts creates editable draft values from day rows', () => {
  const report = {
    monthlyRevenue: {
      categoryColumns: [
        { key: 'supplies', categoryId: 1, isBuiltin: true },
        { key: 'utilities', categoryId: 2, isBuiltin: true }
      ],
      rows: [
        {
          rowType: 'day',
          day: 1,
          supplies: 25,
          utilities: 0
        },
        {
          rowType: 'subtotal',
          day: 15,
          label: 'First Net',
          supplies: 25,
          utilities: 0
        }
      ]
    }
  };

  assert.deepEqual(buildReportEntryDrafts(report, '2024', '7'), {
    [buildReportEntryDraftKey('2024-07-01', 1)]: '25',
    [buildReportEntryDraftKey('2024-07-01', 2)]: ''
  });
});

test('buildDerivedReport rolls up manual release interest and expense entries into the income statement', () => {
  const report = {
    monthlyRevenue: {
      categoryColumns: [
        { key: 'supplies', label: 'Supplies', categoryId: 1, isBuiltin: true },
        { key: 'utilities', label: 'Utilities', categoryId: 2, isBuiltin: true },
        { key: 'extra-9', label: 'BUTCH', categoryId: 9, isBuiltin: false }
      ],
      rows: [
        {
          rowType: 'day',
          day: 1,
          amountReleaseNet: 1875,
          grossAmount: 300,
          interestIncome: 300,
          supplies: 0,
          utilities: 0,
          'extra-9': 0,
          netIncome: null
        },
        {
          rowType: 'day',
          day: 2,
          amountReleaseNet: 1250,
          grossAmount: 200,
          interestIncome: 200,
          supplies: 0,
          utilities: 0,
          'extra-9': 0,
          netIncome: null
        }
      ]
    },
    incomeStatement: {
      revenueAmount: 500,
      expenses: {
        supplies: 0,
        utilities: 0,
        salaryAndBonuses: 0,
        serviceVehicleExpenses: 0,
        miscellaneous: 0
      },
      additionalExpenses: [],
      totalExpenses: 0,
      netIncome: 500
    }
  };

  const draftValues = {
    [buildReportEntryDraftKey('2024-07-01', 1)]: '25',
    [buildReportEntryDraftKey('2024-07-02', 1)]: '40',
    [buildReportEntryDraftKey('2024-07-02', 2)]: '10',
    [buildReportEntryDraftKey('2024-07-02', 9)]: '15'
  };
  const releaseDraftValues = {
    [buildReleaseEntryDraftKey('2024-07-01')]: '1875',
    [buildReleaseEntryDraftKey('2024-07-02')]: '1250'
  };

  const derivedReport = buildDerivedReport(report, '2024', '7', draftValues, releaseDraftValues);

  assert.equal(derivedReport.monthlyRevenue.totals.supplies, 65);
  assert.equal(derivedReport.monthlyRevenue.totals.utilities, 10);
  assert.equal(derivedReport.monthlyRevenue.totals['extra-9'], 15);
  assert.deepEqual(derivedReport.incomeStatement.expenses, {
    supplies: 65,
    utilities: 10,
    salaryAndBonuses: 0,
    serviceVehicleExpenses: 0,
    miscellaneous: 0
  });
  assert.deepEqual(derivedReport.incomeStatement.additionalExpenses, [
    {
      key: 'extra-9',
      label: 'BUTCH',
      amount: 15
    }
  ]);
  assert.equal(derivedReport.incomeStatement.totalExpenses, 90);
  assert.equal(derivedReport.incomeStatement.netIncome, 410);
});

test('buildDerivedReport recalculates interest income from manual release drafts', () => {
  const report = {
    releaseEntries: [
      {
        entryDate: '2024-07-01',
        amount: 1000
      }
    ],
    monthlyRevenue: {
      categoryColumns: [
        { key: 'supplies', label: 'Supplies', categoryId: 1, isBuiltin: true }
      ],
      rows: [
        {
          rowType: 'day',
          day: 1,
          amountReleaseNet: 1000,
          grossAmount: 5000,
          interestIncome: 160,
          supplies: 0,
          netIncome: null
        },
        {
          rowType: 'day',
          day: 2,
          amountReleaseNet: 0,
          grossAmount: 3000,
          interestIncome: 0,
          supplies: 0,
          netIncome: null
        }
      ]
    }
  };

  assert.deepEqual(buildReleaseEntryDrafts(report, '2024', '7'), {
    [buildReleaseEntryDraftKey('2024-07-01')]: '1000',
    [buildReleaseEntryDraftKey('2024-07-02')]: ''
  });

  const derivedReport = buildDerivedReport(
    report,
    '2024',
    '7',
    {
      [buildReportEntryDraftKey('2024-07-01', 1)]: '25'
    },
    {
      [buildReleaseEntryDraftKey('2024-07-01')]: '2000',
      [buildReleaseEntryDraftKey('2024-07-02')]: '500'
    }
  );

  const firstDayRow = derivedReport.monthlyRevenue.rows.find(
    (row) => row.rowType === 'day' && row.day === 1
  );
  const secondDayRow = derivedReport.monthlyRevenue.rows.find(
    (row) => row.rowType === 'day' && row.day === 2
  );

  assert.equal(firstDayRow.amountReleaseNet, 2000);
  assert.equal(firstDayRow.grossAmount, 5000);
  assert.equal(firstDayRow.interestIncome, 320);
  assert.equal(secondDayRow.amountReleaseNet, 500);
  assert.equal(secondDayRow.grossAmount, 3000);
  assert.equal(secondDayRow.interestIncome, 80);
  assert.equal(derivedReport.monthlyRevenue.totals.amountReleaseNet, 2500);
  assert.equal(derivedReport.monthlyRevenue.totals.interestIncome, 400);
  assert.equal(derivedReport.incomeStatement.revenueAmount, 400);
  assert.equal(derivedReport.incomeStatement.netIncome, 375);
});

test('buildDerivedReport uses manual gross amount drafts without changing income calculations', () => {
  const report = {
    grossEntries: [
      {
        entryDate: '2024-07-01',
        amount: 5000
      }
    ],
    monthlyRevenue: {
      categoryColumns: [
        { key: 'supplies', label: 'Supplies', categoryId: 1, isBuiltin: true }
      ],
      rows: [
        {
          rowType: 'day',
          day: 1,
          amountReleaseNet: 1000,
          grossAmount: 5000,
          interestIncome: 160,
          supplies: 0,
          netIncome: null
        },
        {
          rowType: 'day',
          day: 2,
          amountReleaseNet: 0,
          grossAmount: 0,
          interestIncome: 0,
          supplies: 0,
          netIncome: null
        }
      ]
    }
  };

  assert.deepEqual(buildGrossEntryDrafts(report, '2024', '7'), {
    [buildGrossEntryDraftKey('2024-07-01')]: '5000',
    [buildGrossEntryDraftKey('2024-07-02')]: ''
  });

  const derivedReport = buildDerivedReport(
    report,
    '2024',
    '7',
    {
      [buildReportEntryDraftKey('2024-07-01', 1)]: '25'
    },
    {
      [buildReleaseEntryDraftKey('2024-07-01')]: '2000'
    },
    {
      [buildGrossEntryDraftKey('2024-07-01')]: '7000',
      [buildGrossEntryDraftKey('2024-07-02')]: '3000'
    }
  );

  const firstDayRow = derivedReport.monthlyRevenue.rows.find(
    (row) => row.rowType === 'day' && row.day === 1
  );
  const secondDayRow = derivedReport.monthlyRevenue.rows.find(
    (row) => row.rowType === 'day' && row.day === 2
  );

  assert.equal(firstDayRow.grossAmount, 7000);
  assert.equal(secondDayRow.grossAmount, 3000);
  assert.equal(derivedReport.monthlyRevenue.totals.grossAmount, 10000);
  assert.equal(derivedReport.incomeStatement.revenueAmount, 320);
  assert.equal(derivedReport.incomeStatement.netIncome, 295);
});
