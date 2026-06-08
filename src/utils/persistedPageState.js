function canUseStorage(storage) {
  return Boolean(storage && typeof storage.getItem === 'function');
}

function normalizeTextValue(value) {
  return String(value ?? '').trim();
}

function cloneInitialFilters(initialFilters) {
  return {
    ...initialFilters,
    remarks: Array.isArray(initialFilters?.remarks) ? [...initialFilters.remarks] : []
  };
}

export function getInitialPersistedPageState(storage, storageKey, initialFilters) {
  const fallbackState = {
    searchTerm: '',
    filters: cloneInitialFilters(initialFilters)
  };

  if (!canUseStorage(storage)) {
    return fallbackState;
  }

  const rawState = storage.getItem(storageKey);

  if (!rawState) {
    return fallbackState;
  }

  try {
    const parsedState = JSON.parse(rawState);

    return {
      searchTerm: normalizeTextValue(parsedState?.searchTerm),
      filters: {
        ...cloneInitialFilters(initialFilters),
        ...(parsedState?.filters || {}),
        remarks: Array.isArray(parsedState?.filters?.remarks)
          ? parsedState.filters.remarks
          : cloneInitialFilters(initialFilters).remarks
      }
    };
  } catch {
    storage.removeItem(storageKey);
    return fallbackState;
  }
}

export function savePersistedPageState(storage, storageKey, { initialFilters, searchTerm, filters }) {
  if (!canUseStorage(storage)) {
    return;
  }

  storage.setItem(
    storageKey,
    JSON.stringify({
      searchTerm: normalizeTextValue(searchTerm),
      filters: {
        ...cloneInitialFilters(initialFilters),
        ...(filters || {}),
        remarks: Array.isArray(filters?.remarks) ? filters.remarks : []
      }
    })
  );
}

export function clearPersistedPageState(storage, storageKey) {
  if (!canUseStorage(storage)) {
    return;
  }

  storage.removeItem(storageKey);
}
