import test from 'node:test';
import assert from 'node:assert/strict';

import {
  clearPersistedPageState,
  getInitialPersistedPageState,
  savePersistedPageState
} from './persistedPageState.js';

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

test('persisted page state restores search term and dropdown filters', () => {
  const storage = createStorageMock();
  const storageKey = 'starlending-records-page-state';
  const initialFilters = {
    date: '',
    address: '',
    assessment: '',
    accountStatus: '',
    collector: '',
    remarks: []
  };

  savePersistedPageState(storage, storageKey, {
    initialFilters,
    searchTerm: 'acebuche',
    filters: {
      ...initialFilters,
      collector: 'NONOY',
      remarks: ['RES']
    }
  });

  const restored = getInitialPersistedPageState(storage, storageKey, initialFilters);

  assert.equal(restored.searchTerm, 'acebuche');
  assert.equal(restored.filters.collector, 'NONOY');
  assert.deepEqual(restored.filters.remarks, ['RES']);
});

test('clearing persisted page state removes the stored filters', () => {
  const storage = createStorageMock();
  const storageKey = 'starlending-transmittal-page-state';
  const initialFilters = {
    date: '',
    assessment: '',
    collector: '',
    remarks: []
  };

  savePersistedPageState(storage, storageKey, {
    initialFilters,
    searchTerm: 'melvin',
    filters: {
      ...initialFilters,
      assessment: 'ACTIVE'
    }
  });

  clearPersistedPageState(storage, storageKey);

  const restored = getInitialPersistedPageState(storage, storageKey, initialFilters);

  assert.equal(restored.searchTerm, '');
  assert.deepEqual(restored.filters, initialFilters);
});
