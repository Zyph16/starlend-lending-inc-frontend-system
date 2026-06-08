import test from 'node:test';
import assert from 'node:assert/strict';

import {
  buildTransmittalEditAccountName,
  clearSavedTransmittalPageState,
  getInitialTransmittalPageState,
  saveTransmittalPageState,
  selectTransmittalEditAccountName
} from './transmittalPageState.js';

function createStorageMock() {
  const store = new Map();

  return {
    getItem(key) {
      return store.has(key) ? store.get(key) : null;
    },
    setItem(key, value) {
      store.set(key, String(value));
    },
    removeItem(key) {
      store.delete(key);
    }
  };
}

test('selectTransmittalEditAccountName prefers account-name fields and not the statement client name', () => {
  const result = selectTransmittalEditAccountName({
    latestStatementClientName: 'Statement Client',
    tableAccountName: 'Account Display',
    accountName: 'Account Raw'
  });

  assert.equal(result, 'Account Display');
});

test('selectTransmittalEditAccountName falls back to accountName when tableAccountName is blank', () => {
  const result = selectTransmittalEditAccountName({
    latestStatementClientName: 'Statement Client',
    tableAccountName: '   ',
    accountName: 'Account Raw'
  });

  assert.equal(result, 'Account Raw');
});

test('buildTransmittalEditAccountName never uses latest statement client name ahead of borrower fields', () => {
  const result = buildTransmittalEditAccountName({
    latestStatementClientName: 'ABAWAG, RIZALDY D.',
    borrowerPrintName: 'ABAWAG CORAZON',
    borrowerName: 'ABAWAG, CORAZON',
    tableAccountName: 'ABAWAG CORAZON',
    accountName: 'ABAWAG CORAZON D.'
  });

  assert.equal(result, 'ABAWAG CORAZON');
});

test('transmittal page state persists and restores search term and filters', () => {
  const storage = createStorageMock();
  const initialFilters = {
    date: '',
    assessment: '',
    collector: '',
    remarks: []
  };

  saveTransmittalPageState(storage, {
    initialFilters,
    searchTerm: 'ana',
    filters: {
      ...initialFilters,
      remarks: ['Blank']
    }
  });

  const restored = getInitialTransmittalPageState(storage, initialFilters);

  assert.equal(restored.searchTerm, 'ana');
  assert.deepEqual(restored.filters.remarks, ['Blank']);
});

test('clearing saved transmittal page state removes the stored filters', () => {
  const storage = createStorageMock();
  const initialFilters = {
    date: '',
    assessment: '',
    collector: '',
    remarks: []
  };

  saveTransmittalPageState(storage, {
    initialFilters,
    searchTerm: 'ana',
    filters: initialFilters
  });
  clearSavedTransmittalPageState(storage);

  const restored = getInitialTransmittalPageState(storage, initialFilters);

  assert.equal(restored.searchTerm, '');
  assert.deepEqual(restored.filters, initialFilters);
});
