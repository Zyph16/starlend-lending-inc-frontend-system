import test from 'node:test';
import assert from 'node:assert/strict';

import {
  buildCollectedMonthOptions,
  buildCollectedDayOptions,
  buildMultiCollectedDayRows,
  filterPaymentsForCollectedMonth,
  getCollectedMonthDetails
} from './transmittalCollectedDays.js';

test('buildCollectedDayOptions disables days that already have saved payments', () => {
  const options = buildCollectedDayOptions({
    daysInMonth: 3,
    currentBusinessMonthPayments: [
      { day: 2, collectedAmount: 75 }
    ]
  });

  assert.deepEqual(options, [
    { value: '1', label: 'Day 1', disabled: false, existingAmount: 0 },
    { value: '2', label: 'Day 2 - ₱75.00 saved', disabled: true, existingAmount: 75 },
    { value: '3', label: 'Day 3', disabled: false, existingAmount: 0 }
  ]);
});

test('buildMultiCollectedDayRows marks existing saved days as disabled and leaves new days editable', () => {
  const rows = buildMultiCollectedDayRows({
    daysInMonth: 3,
    currentBusinessMonthPayments: [
      { day: 1, collectedAmount: 50 },
      { day: 3, collectedAmount: 25 }
    ]
  });

  assert.deepEqual(rows, [
    { day: 1, disabled: true, existingAmount: 50, amount: '50' },
    { day: 2, disabled: false, existingAmount: 0, amount: '' },
    { day: 3, disabled: true, existingAmount: 25, amount: '25' }
  ]);
});

test('buildCollectedMonthOptions returns all months and marks the selected month', () => {
  const options = buildCollectedMonthOptions({ selectedMonth: 4 });

  assert.equal(options.length, 12);
  assert.deepEqual(options[0], { value: '1', label: 'January', selected: false });
  assert.deepEqual(options[3], { value: '4', label: 'April', selected: true });
  assert.deepEqual(options[11], { value: '12', label: 'December', selected: false });
});

test('getCollectedMonthDetails uses selected month length and label', () => {
  assert.deepEqual(getCollectedMonthDetails({ year: 2026, month: 2 }), {
    year: 2026,
    month: 2,
    monthLabel: 'February',
    daysInMonth: 28
  });
});

test('filterPaymentsForCollectedMonth returns saved days for the selected month', () => {
  const payments = filterPaymentsForCollectedMonth({
    selectedMonth: 5,
    businessYearPayments: [
      { month: 4, day: 2, collectedAmount: 50 },
      { month: 5, day: 3, collectedAmount: 75 }
    ],
    currentBusinessMonthPayments: [
      { day: 9, collectedAmount: 100 }
    ],
    currentMonth: 4
  });

  assert.deepEqual(payments, [{ month: 5, day: 3, collectedAmount: 75 }]);
});
