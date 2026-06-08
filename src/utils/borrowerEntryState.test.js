import test from 'node:test';
import assert from 'node:assert/strict';

import {
  calculateInclusiveNonSundayDayCount,
  getTransmittalDayCountDisplayValue,
  normalizeAddNewAccountRemarkValue,
  shouldShowTransmittalClearFilters
} from './borrowerEntryState.js';

test('calculateInclusiveNonSundayDayCount excludes the loan start date and includes Sundays', () => {
  const result = calculateInclusiveNonSundayDayCount('2026-04-10', '2026-04-13');

  assert.equal(result, 3);
});

test('calculateInclusiveNonSundayDayCount counts a same-day Sunday range as zero', () => {
  const result = calculateInclusiveNonSundayDayCount('2026-04-12', '2026-04-12');

  assert.equal(result, 0);
});

test('getTransmittalDayCountDisplayValue recalculates visible transmittal day count from table dates', () => {
  const result = getTransmittalDayCountDisplayValue({
    tableLoanStarted: '2026-01-10',
    tableLoanDueDate: '2026-03-02',
    dayCount: 44
  });

  assert.equal(result, '51');
});

test('getTransmittalDayCountDisplayValue falls back to saved day count when dates are missing', () => {
  const result = getTransmittalDayCountDisplayValue({
    dayCount: 44
  });

  assert.equal(result, 44);
});

test('normalizeAddNewAccountRemarkValue stores BLANK as an empty string', () => {
  const result = normalizeAddNewAccountRemarkValue('BLANK');

  assert.equal(result, '');
});

test('normalizeAddNewAccountRemarkValue keeps RES as a literal remark', () => {
  const result = normalizeAddNewAccountRemarkValue('RES');

  assert.equal(result, 'RES');
});

test('shouldShowTransmittalClearFilters returns false for default search and filters', () => {
  const initialFilters = {
    date: '',
    route: '',
    assessment: '',
    collector: '',
    remarks: []
  };

  const result = shouldShowTransmittalClearFilters({
    searchTerm: '',
    filters: initialFilters,
    initialFilters
  });

  assert.equal(result, false);
});

test('shouldShowTransmittalClearFilters returns true when only search text is present', () => {
  const initialFilters = {
    date: '',
    route: '',
    assessment: '',
    collector: '',
    remarks: []
  };

  const result = shouldShowTransmittalClearFilters({
    searchTerm: 'ana',
    filters: initialFilters,
    initialFilters
  });

  assert.equal(result, true);
});
