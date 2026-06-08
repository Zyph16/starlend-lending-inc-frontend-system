const BLANK_REMARKS_FILTER_OPTION = 'Blank';

function normalizeText(value) {
  return String(value || '').trim();
}

function matchesTypedFilter(sourceValue, filterValue, formatter = null) {
  const normalizedFilter = normalizeText(filterValue).toLowerCase();

  if (!normalizedFilter) {
    return true;
  }

  const candidates = [sourceValue];

  if (typeof formatter === 'function') {
    candidates.push(formatter(sourceValue));
  }

  return candidates
    .filter(Boolean)
    .some((candidate) => String(candidate).toLowerCase().includes(normalizedFilter));
}

export function normalizeRemarkFilterValue(value) {
  if (value === BLANK_REMARKS_FILTER_OPTION) {
    return BLANK_REMARKS_FILTER_OPTION;
  }

  const normalizedValue = normalizeText(value).replace(/\s+/g, ' ');

  return normalizedValue ? normalizedValue.toUpperCase() : BLANK_REMARKS_FILTER_OPTION;
}

export function formatRemarkFilterLabel(value) {
  return value === BLANK_REMARKS_FILTER_OPTION ? '(Blanks)' : value;
}

function getSelectedRemarks(filters) {
  return Array.isArray(filters?.remarks)
    ? filters.remarks
    : filters?.remarks
      ? [filters.remarks]
      : [];
}

function matchesRemarksFilter(record, filters, ignoredKey = '') {
  if (ignoredKey === 'remarks') {
    return true;
  }

  const selectedRemarks = getSelectedRemarks(filters);

  if (selectedRemarks.length === 0) {
    return true;
  }

  const normalizedRecordRemarks = normalizeRemarkFilterValue(record?.remarks);
  return selectedRemarks.some(
    (selectedRemark) =>
      normalizedRecordRemarks === normalizeRemarkFilterValue(selectedRemark)
  );
}

function recordMatchesFilters(
  record,
  {
    searchTerm,
    filters,
    matchesSearch,
    formatDate,
    formatAssessment
  },
  ignoredKey = ''
) {
  if (ignoredKey !== 'search' && !matchesSearch(record, searchTerm)) {
    return false;
  }

  if (
    ignoredKey !== 'date' &&
    !matchesTypedFilter(record.tableLoanStarted, filters.date, formatDate)
  ) {
    return false;
  }

  if (
    ignoredKey !== 'assessment' &&
    !matchesTypedFilter(record.assessment, filters.assessment, formatAssessment)
  ) {
    return false;
  }

  if (
    ignoredKey !== 'collector' &&
    !matchesTypedFilter(record.collector, filters.collector)
  ) {
    return false;
  }

  return matchesRemarksFilter(record, filters, ignoredKey);
}

function sortRemarkValues(left, right) {
  if (left === BLANK_REMARKS_FILTER_OPTION) {
    return -1;
  }

  if (right === BLANK_REMARKS_FILTER_OPTION) {
    return 1;
  }

  return String(left).localeCompare(String(right));
}

export function buildTransmittalFilterOptions(
  openRecords,
  {
    searchTerm,
    filters,
    matchesSearch,
    formatDate,
    formatAssessment,
    collectorDropdownOptions
  }
) {
  const recordsMatchingExcept = (key) =>
    openRecords.filter((record) =>
      recordMatchesFilters(
        record,
        {
          searchTerm,
          filters,
          matchesSearch,
          formatDate,
          formatAssessment
        },
        key
      )
    );

  const dateRecords = recordsMatchingExcept('date');
  const assessmentRecords = recordsMatchingExcept('assessment');
  const collectorRecords = recordsMatchingExcept('collector');
  const remarkRecords = recordsMatchingExcept('remarks');
  const collectorValues = new Set(
    collectorRecords.map((record) => normalizeText(record.collector)).filter(Boolean)
  );

  return {
    date: [...new Set(dateRecords.map((record) => record.tableLoanStarted).filter(Boolean))].sort(),
    assessment: [...new Set(assessmentRecords.map((record) => record.assessment).filter(Boolean))].sort(),
    collector: collectorDropdownOptions.filter((collector) =>
      collectorValues.has(normalizeText(collector))
    ),
    remarks: [...new Set(remarkRecords.map((record) => normalizeRemarkFilterValue(record.remarks)))]
      .filter(Boolean)
      .sort(sortRemarkValues)
      .map((value) => ({
        value,
        label: formatRemarkFilterLabel(value)
      }))
  };
}

export { BLANK_REMARKS_FILTER_OPTION };
