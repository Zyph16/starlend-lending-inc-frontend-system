import { buildTransmittalEditAccountName } from './transmittalPageState.js';
import { getTransmittalDayCountDisplayValue } from '../borrowerEntryState.js';

function getPreferredTextValue(...values) {
  for (const value of values) {
    if (value === null || value === undefined) {
      continue;
    }

    const normalizedValue = String(value).trim();

    if (normalizedValue) {
      return normalizedValue;
    }
  }

  return '';
}

function getPreferredNumericValue(...values) {
  for (const value of values) {
    if (value === null || value === undefined || value === '') {
      continue;
    }

    const numericValue = Number(value);

    if (Number.isFinite(numericValue)) {
      return numericValue;
    }
  }

  return 0;
}

export function buildTransmittalEditFormFromRecord(record, defaults = {}) {
  const tableCoMakers = Array.isArray(record?.tableCoMakers)
    ? record.tableCoMakers
    : Array.isArray(record?.coMakers)
      ? record.coMakers
      : [];
  const defaultCollectedMonth = defaults?.defaultCollectedMonth;
  const defaultCollectedDay = defaults?.defaultCollectedDay;

  return {
    transmittalId: String(record?.transmittalId || ''),
    accountName:
      buildTransmittalEditAccountName(record) ||
      String(record?.accountName || '').trim() ||
      String(record?.tableAccountName || '').trim(),
    street: record?.street || '',
    address: getPreferredTextValue(record?.tableAddress, record?.address),
    citymunCode: record?.citymunCode || '',
    citymunName: record?.citymunName || '',
    barangayCode: record?.barangayCode || '',
    barangayName: record?.barangayName || '',
    loanStarted: getPreferredTextValue(record?.tableLoanStarted, record?.loanStarted),
    amountLoan: getPreferredNumericValue(record?.amountLoan),
    fixedDailyAmount: getPreferredNumericValue(record?.fixedDailyAmount),
    dailyCollectedAmount: String(record?.dailyCollectedAmount ?? 0),
    collectedDay: String(record?.collectedDay || defaultCollectedDay || ''),
    collectedMonth: String(record?.collectedMonth || defaultCollectedMonth || ''),
    businessYearPayments: Array.isArray(record?.businessYearPayments)
      ? record.businessYearPayments
      : [],
    currentBusinessMonthPayments: Array.isArray(record?.currentBusinessMonthPayments)
      ? record.currentBusinessMonthPayments
      : [],
    usedCollectedDays: Array.isArray(record?.usedCollectedDays)
      ? record.usedCollectedDays
      : [],
    totalPaidAmount: getPreferredNumericValue(record?.totalPaidAmount),
    collector: getPreferredTextValue(record?.collector),
    loanBalanceWithInterest: getPreferredNumericValue(record?.loanBalanceWithInterest),
    loanDueDate: getPreferredTextValue(record?.tableLoanDueDate, record?.loanDueDate),
    dayCount: getTransmittalDayCountDisplayValue(record),
    dayCountManuallyEdited: false,
    coMakers: tableCoMakers,
    remarks: getPreferredTextValue(record?.remarks),
    assessment: record?.assessment || ''
  };
}
