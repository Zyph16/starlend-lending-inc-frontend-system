import test from 'node:test';
import assert from 'node:assert/strict';

import { buildTransmittalEditFormFromRecord } from './transmittalEditForm.js';

test('buildTransmittalEditFormFromRecord uses visible transmittal table values over latest statement values', () => {
  const form = buildTransmittalEditFormFromRecord({
    transmittalId: 12,
    tableAccountName: 'VISIBLE TABLE ACCOUNT',
    accountName: 'CANONICAL ACCOUNT',
    latestStatementAccountName: 'STATEMENT ACCOUNT',
    tableAddress: 'VISIBLE TABLE ADDRESS',
    address: 'TABLE ADDRESS',
    latestStatementAddress: 'STATEMENT ADDRESS',
    tableLoanStarted: '2026-01-10',
    loanStarted: '2026-01-10',
    latestStatementLoanStarted: '2026-02-20',
    amountLoan: 10200,
    latestStatementLoanAmount: 20400,
    fixedDailyAmount: 100,
    latestStatementDailyPayment: 200,
    totalPaidAmount: 6150,
    latestStatementTotalPayment: 7000,
    collector: 'TABLE COLLECTOR',
    latestStatementCollector: 'STATEMENT COLLECTOR',
    loanBalanceWithInterest: 4050,
    latestStatementTotalBalance: 9000,
    tableLoanDueDate: '2026-03-02',
    loanDueDate: '2026-03-02',
    latestStatementLoanDueDate: '2026-04-30',
    dayCount: 44,
    tableCoMakers: ['VISIBLE TABLE CO'],
    coMakers: ['TABLE CO'],
    latestStatementCoMakers: ['STATEMENT CO'],
    remarks: 'TABLE REMARKS',
    latestStatementRemarks: 'STATEMENT REMARKS',
    assessment: 'active'
  });

  assert.equal(form.accountName, 'VISIBLE TABLE ACCOUNT');
  assert.equal(form.address, 'VISIBLE TABLE ADDRESS');
  assert.equal(form.loanStarted, '2026-01-10');
  assert.equal(form.amountLoan, 10200);
  assert.equal(form.fixedDailyAmount, 100);
  assert.equal(form.totalPaidAmount, 6150);
  assert.equal(form.collector, 'TABLE COLLECTOR');
  assert.equal(form.loanBalanceWithInterest, 4050);
  assert.equal(form.loanDueDate, '2026-03-02');
  assert.equal(form.dayCount, '51');
  assert.deepEqual(form.coMakers, ['VISIBLE TABLE CO']);
  assert.equal(form.remarks, 'TABLE REMARKS');
});

test('buildTransmittalEditFormFromRecord defaults daily collection to current business day', () => {
  const form = buildTransmittalEditFormFromRecord(
    {
      transmittalId: 12,
      accountName: 'DEFAULT DAY ACCOUNT'
    },
    {
      defaultCollectedMonth: 5,
      defaultCollectedDay: 1
    }
  );

  assert.equal(form.collectedMonth, '5');
  assert.equal(form.collectedDay, '1');
});
