import assert from 'node:assert/strict';
import test from 'node:test';

import { sortLoanStatementsByLoanStartDate } from './loanStatementOrdering.js';

test('sortLoanStatementsByLoanStartDate arranges sheets by loan started date from earliest to latest', () => {
  const sheets = [
    {
      loanStatementId: 3,
      sheetIndex: 0,
      loanStarted: '2025-05-20',
      sheetSignature: 'sig-3',
      sourceFileName: 'ACTIVES 2025/BORROWER.xlsx'
    },
    {
      loanStatementId: 1,
      sheetIndex: 2,
      loanStarted: '2025-03-15',
      sheetSignature: 'sig-1',
      sourceFileName: 'ACTIVES 2025/BORROWER.xlsx'
    },
    {
      loanStatementId: 2,
      sheetIndex: 1,
      loanStarted: '2025-04-10',
      sheetSignature: 'sig-2',
      sourceFileName: 'ACTIVES 2025/BORROWER.xlsx'
    }
  ];

  assert.deepEqual(
    sortLoanStatementsByLoanStartDate(sheets).map((sheet) => sheet.loanStatementId),
    [1, 2, 3]
  );
});

test('sortLoanStatementsByLoanStartDate keeps missing loan started dates after dated sheets', () => {
  const sheets = [
    {
      loanStatementId: 7,
      sheetIndex: 2,
      loanStarted: '',
      sheetSignature: 'sig-7',
      sourceFileName: 'ACTIVES 2025/BORROWER.xlsx'
    },
    {
      loanStatementId: 5,
      sheetIndex: 0,
      loanStarted: '2025-02-01',
      sheetSignature: 'sig-5',
      sourceFileName: 'ACTIVES 2025/BORROWER.xlsx'
    },
    {
      loanStatementId: 6,
      sheetIndex: 1,
      loanStarted: null,
      sheetSignature: 'sig-6',
      sourceFileName: 'ACTIVES 2025/BORROWER.xlsx'
    }
  ];

  assert.deepEqual(
    sortLoanStatementsByLoanStartDate(sheets).map((sheet) => sheet.loanStatementId),
    [5, 6, 7]
  );
});

test('sortLoanStatementsByLoanStartDate arranges sheets by loan started or date restructured', () => {
  const sheets = [
    {
      loanStatementId: 12,
      sheetIndex: 1,
      loanStarted: '2025-01-01',
      dateRestructured: '2025-05-20',
      loanDueDate: '2025-03-01',
      sheetSignature: 'sig-12',
      sourceFileName: 'ACTIVES 2025/BORROWER.xlsx'
    },
    {
      loanStatementId: 11,
      sheetIndex: 0,
      loanStarted: '2025-03-10',
      dateRestructured: '',
      loanDueDate: '2025-07-10',
      sheetSignature: 'sig-11',
      sourceFileName: 'ACTIVES 2025/BORROWER.xlsx'
    },
    {
      loanStatementId: 13,
      sheetIndex: 2,
      loanStarted: '2025-07-01',
      dateRestructured: '',
      loanDueDate: '2025-08-01',
      sheetSignature: 'sig-13',
      sourceFileName: 'ACTIVES 2025/BORROWER.xlsx'
    }
  ];

  assert.deepEqual(
    sortLoanStatementsByLoanStartDate(sheets).map((sheet) => sheet.loanStatementId),
    [11, 12, 13]
  );
});

test('sortLoanStatementsByLoanStartDate keeps imported sheets in date order before manual sheets', () => {
  const sheets = [
    {
      loanStatementId: 22,
      sheetIndex: 1,
      loanStarted: '2025-03-10',
      sheetSignature: 'workbook-sheet-2',
      sourceFileName: 'ACTIVES 2025/BORROWER.xlsx'
    },
    {
      loanStatementId: 24,
      sheetIndex: 3,
      loanStarted: '2025-01-01',
      sheetSignature: '',
      sourceFileName: ''
    },
    {
      loanStatementId: 21,
      sheetIndex: 0,
      loanStarted: '2025-02-01',
      sheetSignature: 'workbook-sheet-1',
      sourceFileName: 'ACTIVES 2025/BORROWER.xlsx'
    }
  ];

  assert.deepEqual(
    sortLoanStatementsByLoanStartDate(sheets).map((sheet) => sheet.loanStatementId),
    [21, 22, 24]
  );
});

test('sortLoanStatementsByLoanStartDate puts manual sheets at the far right by sheet index', () => {
  const sheets = [
    {
      loanStatementId: 33,
      sheetIndex: 3,
      loanStarted: '2025-01-01',
      sheetSignature: '',
      sourceFileName: ''
    },
    {
      loanStatementId: 31,
      sheetIndex: 0,
      loanStarted: '2025-06-01',
      sheetSignature: 'workbook-sheet-1',
      sourceFileName: 'ACTIVES 2025/BORROWER.xlsx'
    },
    {
      loanStatementId: 32,
      sheetIndex: 2,
      loanStarted: '2025-02-01',
      sheetSignature: '',
      sourceFileName: ''
    },
    {
      loanStatementId: 34,
      sheetIndex: 4,
      loanStarted: '2025-03-01',
      sheetSignature: '',
      sourceFileName: ''
    }
  ];

  assert.deepEqual(
    sortLoanStatementsByLoanStartDate(sheets).map((sheet) => sheet.loanStatementId),
    [31, 32, 33, 34]
  );
});
