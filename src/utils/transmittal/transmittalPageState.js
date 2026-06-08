const TRANSMITTAL_PAGE_STATE_KEY = 'starlending-transmittal-page-state';

function normalizeTextValue(value) {
  const normalizedValue = String(value ?? '').trim();
  return normalizedValue || '';
}

function cloneInitialFilters(initialFilters) {
  return {
    ...initialFilters,
    remarks: Array.isArray(initialFilters?.remarks) ? [...initialFilters.remarks] : []
  };
}

function canUseStorage(storage) {
  return Boolean(storage && typeof storage.getItem === 'function');
}

export function selectTransmittalEditAccountName(record = {}) {
  return (
    normalizeTextValue(record.tableAccountName) ||
    normalizeTextValue(record.accountName) ||
    normalizeTextValue(record.latestStatementAccountName)
  );
}

export function buildTransmittalEditAccountName(record = {}) {
  return (
    selectTransmittalEditAccountName(record) ||
    normalizeTextValue(record.borrowerPrintName) ||
    normalizeTextValue(record.borrowerName)
  );
}

export function getInitialTransmittalPageState(storage, initialFilters) {
  const fallbackState = {
    searchTerm: '',
    filters: cloneInitialFilters(initialFilters)
  };

  if (!canUseStorage(storage)) {
    return fallbackState;
  }

  const rawState = storage.getItem(TRANSMITTAL_PAGE_STATE_KEY);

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
    storage.removeItem(TRANSMITTAL_PAGE_STATE_KEY);
    return fallbackState;
  }
}

export function saveTransmittalPageState(storage, { initialFilters, searchTerm, filters }) {
  if (!canUseStorage(storage)) {
    return;
  }

  storage.setItem(
    TRANSMITTAL_PAGE_STATE_KEY,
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

export function clearSavedTransmittalPageState(storage) {
  if (!canUseStorage(storage)) {
    return;
  }

  storage.removeItem(TRANSMITTAL_PAGE_STATE_KEY);
}
