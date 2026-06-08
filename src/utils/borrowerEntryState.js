export const ADD_NEW_ACCOUNT_REMARK_OPTIONS = [
  { value: 'BLANK', label: 'BLANK' },
  { value: 'RES', label: 'RES' }
];

function normalizeText(value) {
  return String(value ?? '').trim();
}

function parseIsoDate(value) {
  const normalizedValue = normalizeText(value);
  const match = normalizedValue.match(/^(\d{4})-(\d{2})-(\d{2})$/);

  if (!match) {
    return null;
  }

  const [, year, month, day] = match;
  const parsedDate = new Date(Number(year), Number(month) - 1, Number(day));

  if (
    parsedDate.getFullYear() !== Number(year) ||
    parsedDate.getMonth() !== Number(month) - 1 ||
    parsedDate.getDate() !== Number(day)
  ) {
    return null;
  }

  return parsedDate;
}

export function calculateInclusiveNonSundayDayCount(loanStarted, loanDueDate) {
  const startDate = parseIsoDate(loanStarted);
  const dueDate = parseIsoDate(loanDueDate);

  if (!startDate || !dueDate) {
    throw new Error('Loan started date and loan due date must be valid YYYY-MM-DD values.');
  }

  if (dueDate.getTime() < startDate.getTime()) {
    throw new Error('Loan due date cannot be earlier than loan started date.');
  }

  let dayCount = 0;
  const cursor = new Date(startDate);

  cursor.setDate(cursor.getDate() + 1);

  while (cursor.getTime() <= dueDate.getTime()) {
    dayCount += 1;
    cursor.setDate(cursor.getDate() + 1);
  }

  return dayCount;
}

export function getDerivedDayCountDisplayValue(loanStarted, loanDueDate) {
  if (!normalizeText(loanStarted) || !normalizeText(loanDueDate)) {
    return '';
  }

  try {
    return String(calculateInclusiveNonSundayDayCount(loanStarted, loanDueDate));
  } catch {
    return '';
  }
}

export function getTransmittalDayCountDisplayValue(record = {}) {
  const derivedDayCount = getDerivedDayCountDisplayValue(
    record.tableLoanStarted || record.loanStarted,
    record.tableLoanDueDate || record.loanDueDate
  );

  if (derivedDayCount) {
    return derivedDayCount;
  }

  return record.dayCount ?? '';
}

export function normalizeAddNewAccountRemarkValue(value) {
  const normalizedValue = normalizeText(value).toUpperCase();

  if (normalizedValue === 'BLANK' || !normalizedValue) {
    return '';
  }

  return normalizedValue;
}

export function getAddNewAccountRemarkOptionValue(value) {
  return normalizeText(value) ? normalizeText(value).toUpperCase() : 'BLANK';
}

function normalizeRemarksFilterValue(value) {
  const entries = Array.isArray(value) ? value : value ? [value] : [];
  return entries
    .map((entry) => normalizeText(entry))
    .filter(Boolean)
    .sort((left, right) => left.localeCompare(right, undefined, { sensitivity: 'base' }));
}

export function shouldShowTransmittalClearFilters({
  searchTerm = '',
  filters = {},
  initialFilters = {}
}) {
  if (normalizeText(searchTerm)) {
    return true;
  }

  const keys = new Set([
    ...Object.keys(initialFilters || {}),
    ...Object.keys(filters || {})
  ]);

  for (const key of keys) {
    if (key === 'remarks') {
      const currentRemarks = normalizeRemarksFilterValue(filters?.remarks);
      const initialRemarks = normalizeRemarksFilterValue(initialFilters?.remarks);

      if (
        currentRemarks.length !== initialRemarks.length ||
        currentRemarks.some((entry, index) => entry !== initialRemarks[index])
      ) {
        return true;
      }

      continue;
    }

    if (normalizeText(filters?.[key]) !== normalizeText(initialFilters?.[key])) {
      return true;
    }
  }

  return false;
}
