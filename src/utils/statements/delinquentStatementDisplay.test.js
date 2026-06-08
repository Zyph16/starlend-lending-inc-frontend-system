import test from 'node:test';
import assert from 'node:assert/strict';

import {
  DELINQUENT_STATEMENT_COLORS,
  getStatementPrimaryAmountDisplay,
  isDelinquentStatement
} from './delinquentStatementDisplay.js';

test('isDelinquentStatement recognizes delinquent workbook sheets', () => {
  assert.equal(
    isDelinquentStatement({
      sheetName: 'Delinquent',
      sourceFileName: 'DELINQUENTS 2025/PASTORAL MILAGROSE.xlsx'
    }),
    true
  );
});

test('getStatementPrimaryAmountDisplay shows delinquent balance with interest instead of active loan amount', () => {
  const result = getStatementPrimaryAmountDisplay({
    isDelinquent: true,
    loanStatement: {
      loanAmount: null,
      totalPayment: 3000,
      totalBalance: 20050
    },
    statement: {
      amountLoan: 15300,
      loanBalanceWithInterest: 23050
    }
  });

  assert.deepEqual(result, {
    label: 'Balance W/ Interest',
    amount: 23050
  });
});

test('getStatementPrimaryAmountDisplay uses stored base for future auto-balance delinquent sheets', () => {
  const result = getStatementPrimaryAmountDisplay({
    isDelinquent: true,
    loanStatement: {
      autoBalanceEnabled: true,
      loanAmount: 5580,
      totalPayment: 500,
      totalBalance: 5080
    },
    statement: {
      loanBalanceWithInterest: 9999
    }
  });

  assert.deepEqual(result, {
    label: 'Balance W/ Interest',
    amount: 5580
  });
});

test('getStatementPrimaryAmountDisplay keeps normal statement loan amount unchanged', () => {
  const result = getStatementPrimaryAmountDisplay({
    isDelinquent: false,
    loanStatement: {
      loanAmount: null,
      totalPayment: 3000,
      totalBalance: 20050
    },
    statement: {
      amountLoan: 15300,
      loanBalanceWithInterest: 23050
    }
  });

  assert.deepEqual(result, {
    label: 'Loan Amount',
    amount: 15300
  });
});

test('DELINQUENT_STATEMENT_COLORS copies the delinquent workbook fills', () => {
  assert.equal(DELINQUENT_STATEMENT_COLORS.accountFill, '#f4b183');
  assert.equal(DELINQUENT_STATEMENT_COLORS.titleFill, '#ffffff');
  assert.equal(DELINQUENT_STATEMENT_COLORS.monthFill, '#d9cc61');
  assert.equal(DELINQUENT_STATEMENT_COLORS.dayFill, '#d9cc61');
});
