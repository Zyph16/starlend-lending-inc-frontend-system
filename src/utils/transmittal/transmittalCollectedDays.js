function formatCollectedAmountLabel(amount) {
  return new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(Number(amount || 0));
}

function createPaymentDayMap(currentBusinessMonthPayments = []) {
  return new Map(
    (Array.isArray(currentBusinessMonthPayments) ? currentBusinessMonthPayments : [])
      .map((entry) => [Number(entry?.day || 0), Number(entry?.collectedAmount || 0)])
      .filter(([day]) => Number.isInteger(day) && day > 0)
  );
}

const MONTH_LABELS = Array.from({ length: 12 }, (_, monthIndex) =>
  new Intl.DateTimeFormat('en-PH', { month: 'long' }).format(new Date(2026, monthIndex, 1))
);

export function buildCollectedMonthOptions({ selectedMonth } = {}) {
  const normalizedSelectedMonth = Number(selectedMonth || 0);

  return MONTH_LABELS.map((label, index) => {
    const value = String(index + 1);

    return {
      value,
      label,
      selected: Number(value) === normalizedSelectedMonth
    };
  });
}

export function getCollectedMonthDetails({ year, month } = {}) {
  const normalizedYear = Number(year || new Date().getFullYear());
  const normalizedMonth = Number(month || new Date().getMonth() + 1);
  const safeMonth =
    Number.isInteger(normalizedMonth) && normalizedMonth >= 1 && normalizedMonth <= 12
      ? normalizedMonth
      : 1;

  return {
    year: normalizedYear,
    month: safeMonth,
    monthLabel: MONTH_LABELS[safeMonth - 1] || '',
    daysInMonth: new Date(normalizedYear, safeMonth, 0).getDate()
  };
}

export function filterPaymentsForCollectedMonth({
  selectedMonth,
  businessYearPayments = [],
  currentBusinessMonthPayments = [],
  currentMonth
} = {}) {
  const normalizedSelectedMonth = Number(selectedMonth || 0);
  const yearlyPayments = Array.isArray(businessYearPayments) ? businessYearPayments : [];

  if (yearlyPayments.length > 0) {
    return yearlyPayments.filter(
      (payment) => Number(payment?.month || 0) === normalizedSelectedMonth
    );
  }

  if (normalizedSelectedMonth === Number(currentMonth || 0)) {
    return Array.isArray(currentBusinessMonthPayments) ? currentBusinessMonthPayments : [];
  }

  return [];
}

export function buildCollectedDayOptions({
  daysInMonth = 31,
  currentBusinessMonthPayments = []
} = {}) {
  const paymentDayMap = createPaymentDayMap(currentBusinessMonthPayments);

  return Array.from({ length: daysInMonth }, (_, index) => {
    const day = index + 1;
    const existingAmount = Number(paymentDayMap.get(day) || 0);
    const disabled = paymentDayMap.has(day);

    return {
      value: String(day),
      label: disabled
        ? `Day ${day} - ${formatCollectedAmountLabel(existingAmount)} saved`
        : `Day ${day}`,
      disabled,
      existingAmount
    };
  });
}

export function buildMultiCollectedDayRows({
  daysInMonth = 31,
  currentBusinessMonthPayments = []
} = {}) {
  const paymentDayMap = createPaymentDayMap(currentBusinessMonthPayments);

  return Array.from({ length: daysInMonth }, (_, index) => {
    const day = index + 1;
    const existingAmount = Number(paymentDayMap.get(day) || 0);
    const disabled = paymentDayMap.has(day);

    return {
      day,
      disabled,
      existingAmount,
      amount: disabled ? String(existingAmount) : ''
    };
  });
}
