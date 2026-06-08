import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthSession } from '../../context/AuthContext';
import ConfirmActionButton from '../../components/ConfirmActionButton';
import EditRecordModal from '../../components/EditRecordModal';
import FeedbackModal from '../../components/FeedbackModal';
import MultiSelectCheckboxFilter from '../../components/MultiSelectCheckboxFilter';
import PaginationControls from '../../components/PaginationControls';
import TwoColumnPrintLayout from '../../components/TwoColumnPrintLayout';
import TypeableFilterInput from '../../components/TypeableFilterInput';
import {
  getTransmittalDayCountDisplayValue,
  shouldShowTransmittalClearFilters
} from '../../utils/borrowerEntryState';
import {
  buildCollectedMonthOptions,
  buildCollectedDayOptions,
  buildMultiCollectedDayRows,
  filterPaymentsForCollectedMonth,
  getCollectedMonthDetails
} from '../../utils/transmittal/transmittalCollectedDays';
import { formatTransmittalPrintAccountValue } from '../../utils/transmittal/transmittalPrintAccount';
import { resolveTransmittalPrintAddress } from '../../utils/transmittal/transmittalPrintAddress';
import { buildTransmittalEditFormFromRecord } from '../../utils/transmittal/transmittalEditForm.js';
import {
  getInitialPersistedPageState,
  savePersistedPageState
} from '../../utils/persistedPageState';
import {
  buildFeedbackModalState,
  createEmptyFeedbackModalState
} from '../../utils/feedbackModal';
import {
  buildEditModalSections,
  editModalSectionKeys
} from '../../utils/editModalLayout';
import { formatBorrowerAccountDisplay } from '../../utils/borrowerAccountDisplay.js';
import { applySuperAdminDayCountEdit } from '../../utils/superAdminDayCount.js';
import useDragToScroll from '../../hooks/useDragToScroll';
import {
  BLANK_REMARKS_FILTER_OPTION,
  buildTransmittalFilterOptions,
  formatRemarkFilterLabel,
  normalizeRemarkFilterValue
} from '../../utils/transmittal/transmittalFilterOptions.js';
import { composeStructuredAddress } from '../../utils/structuredAddress.js';
import {
  fetchCollectors,
  fetchNorthernSamarBarangays,
  fetchNorthernSamarCities,
  fetchTransmittals,
  updateTransmittal
} from '../../services/api';

const panelClass =
  'rounded-[28px] border border-slate-200/80 bg-white/80 p-6 shadow-[0_24px_70px_rgba(148,163,184,0.18)] backdrop-blur-xl';
const inputClass =
  'w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none transition focus:border-emerald-300 focus:ring-4 focus:ring-emerald-100';
const readonlyClass =
  'w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700';
const rowsPerPage = 10;
const initialFilters = {
  date: '',
  assessment: '',
  collector: '',
  remarks: ['RES', BLANK_REMARKS_FILTER_OPTION]
};
const TRANSMITTAL_PAGE_STATE_KEY = 'starlending-transmittal-page-state-v2';

function getBrowserStorage() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function buildDailyCollectedRemovalKey(payment, fallbackMonth) {
  return `${Number(payment?.month || fallbackMonth || 0)}-${Number(payment?.day || 0)}`;
}

const editInitialState = {
  transmittalId: '',
  accountName: '',
  street: '',
  address: '',
  citymunCode: '',
  citymunName: '',
  barangayCode: '',
  barangayName: '',
  loanStarted: '',
  amountLoan: '',
  fixedDailyAmount: '',
  dailyCollectedAmount: '',
  collectedDay: '',
  collectedMonth: '',
  businessYearPayments: [],
  currentBusinessMonthPayments: [],
  usedCollectedDays: [],
  totalPaidAmount: '',
  collector: '',
  loanBalanceWithInterest: '',
  loanDueDate: '',
  dayCount: '',
  dayCountManuallyEdited: false,
  coMakers: [],
  remarks: '',
  assessment: ''
};
function normalizeTransmittalRecord(record) {
  return {
    ...record,
    tableAccountName: formatBorrowerAccountDisplay(record)
  };
}

const tableColumns = [
  {
    key: 'tableAccountName',
    label: 'Account',
    render: (value, record) => (
      <div className="grid gap-1">
        <span>{value}</span>
        {record.statementSheetCount > 1 && record.latestStatementSheetName ? (
          <span className="text-xs font-medium text-slate-500">
            Latest: {record.latestStatementSheetName}
          </span>
        ) : null}
      </div>
    )
  },
  { key: 'tableAddress', label: 'Address' },
  { key: 'tableLoanStarted', label: 'Loan Started Date', render: formatDate },
  { key: 'amountLoan', label: 'Amount Loan', render: formatCurrency },
  { key: 'fixedDailyAmount', label: 'Fixed Daily Amount', render: formatCurrency },
  {
    key: 'dailyCollectedAmount',
    label: 'Daily Collected Amount',
    render: formatCurrency
  },
  { key: 'totalPaidAmount', label: 'Total Paid Amount', render: formatCurrency },
  { key: 'collector', label: 'Collector' },
  {
    key: 'loanBalanceWithInterest',
    label: 'Loan Balance With Interest',
    render: formatCurrency
  },
  { key: 'tableLoanDueDate', label: 'Loan Due Date', render: formatDate },
  {
    key: 'dayCount',
    label: "Day's Count",
    render: (_value, record) => getTransmittalDayCountDisplayValue(record)
  },
  { key: 'remarks', label: 'Remarks' },
  { key: 'assessment', label: 'Assessment', render: formatAssessment }
];
const printFields = [
  { key: 'tableAddress', label: 'Address' },
  {
    key: 'tableAccountName',
    label: 'Account',
    printValue: formatTransmittalPrintAccountCell
  },
  { key: 'tableLoanStarted', label: 'Loan Start.', render: formatDate },
  { key: 'amountLoan', label: 'Amount Loan', render: formatCurrency },
  { key: 'fixedDailyAmount', label: 'Fixed Daily', render: formatCurrency },
  {
    key: 'dailyCollectedAmount',
    label: 'Daily Collected',
    render: formatCurrency
  },
  { key: 'tableLoanDueDate', label: 'Due', render: formatDate }
];

function formatCurrency(value) {
  const amount = Number(value);

  if (!Number.isFinite(amount) || value === '' || value === null || value === undefined) {
    return '';
  }

  return new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP'
  }).format(amount);
}

function formatDate(value) {
  if (!value) {
    return '';
  }

  const normalizedValue = String(value).trim();
  const dateMatch = normalizedValue.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  let date;

  if (dateMatch) {
    const [, year, month, day] = dateMatch;
    date = new Date(Number(year), Number(month) - 1, Number(day));
  } else {
    date = new Date(normalizedValue);
  }

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat('en-PH', {
    timeZone: 'Asia/Manila',
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  }).format(date);
}

function getCurrentBusinessDateParts(value = new Date()) {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Manila',
    year: 'numeric',
    month: 'long',
    day: '2-digit'
  });
  const numericFormatter = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Manila',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  });
  const displayParts = formatter.formatToParts(value);
  const numericParts = numericFormatter.formatToParts(value);

  return {
    day: String(Number(numericParts.find((part) => part.type === 'day')?.value || 0)),
    month: Number(numericParts.find((part) => part.type === 'month')?.value || 0),
    monthLabel: displayParts.find((part) => part.type === 'month')?.value || '',
    year: numericParts.find((part) => part.type === 'year')?.value || '',
    daysInMonth: new Date(
      Number(numericParts.find((part) => part.type === 'year')?.value || 0),
      Number(numericParts.find((part) => part.type === 'month')?.value || 0),
      0
    ).getDate()
  };
}

function formatAssessment(value) {
  if (!value) {
    return '';
  }

  return String(value).charAt(0).toUpperCase() + String(value).slice(1).toLowerCase();
}

function matchesSearch(record, searchTerm) {
  const normalizedSearch = String(searchTerm || '').trim().toLowerCase();

  if (!normalizedSearch) {
    return true;
  }

  return [
    record.tableAccountName,
    record.accountName,
    record.borrowerName,
    record.borrowerPrintName,
    record.tableAddress,
    record.address,
    record.collector,
    record.remarks,
    record.assessment
  ]
    .filter((value) => value !== null && value !== undefined && value !== '')
    .some((value) => String(value).toLowerCase().includes(normalizedSearch));
}

function matchesTypedFilter(sourceValue, filterValue, formatter = null) {
  const normalizedFilter = String(filterValue || '').trim().toLowerCase();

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

function isSuspendedCollectorAlias(value, knownCollectors) {
  const normalizedValue = String(value || '').trim();

  if (!normalizedValue || !normalizedValue.includes('/')) {
    return false;
  }

  return !knownCollectors.has(normalizedValue);
}

function createEditableRemarkOptions(records) {
  const optionsByKey = new Map([
    [
      BLANK_REMARKS_FILTER_OPTION,
      {
        value: '',
        label: '(Blanks)'
      }
    ]
  ]);

  records.forEach((record) => {
    const rawValue = String(record?.remarks || '').trim();
    const optionKey = rawValue ? rawValue.toLowerCase() : BLANK_REMARKS_FILTER_OPTION;

    if (!optionsByKey.has(optionKey)) {
      optionsByKey.set(optionKey, {
        value: rawValue,
        label: rawValue || '(Blanks)'
      });
    }
  });

  return [...optionsByKey.values()].sort((left, right) => {
    if (!left.value) {
      return -1;
    }

    if (!right.value) {
      return 1;
    }

    return left.label.localeCompare(right.label);
  });
}

function renderValue(record, field) {
  const value = record[field.key];

  if (field.key === 'dayCount' && field.render) {
    return field.render(value, record);
  }

  if (value === null || value === undefined || value === '') {
    return '';
  }

  if (field.render) {
    return field.render(value, record);
  }

  return value;
}

function getPrintNameClass(value) {
  const normalizedValue = String(value || '').toLowerCase();

  if (normalizedValue === 'active') {
    return 'font-semibold text-green-700';
  }

  if (normalizedValue === 'inactive') {
    return 'font-semibold text-rose-700';
  }

  return 'font-semibold text-slate-900';
}

function formatTransmittalPrintAccountName(record) {
  const rawValue = formatTransmittalPrintAccountValue(record);

  if (!rawValue) {
    return '';
  }

  return rawValue;
}

function getTransmittalPrintNameSuffix(record) {
  const normalizedRemarks = String(record?.remarks || '').trim();

  if (/\bres\b/i.test(normalizedRemarks)) {
    return {
      text: 'RES',
      className: 'font-extrabold text-rose-700'
    };
  }

  const normalizedDayCount = Number(record?.dayCount);

  if (Number.isFinite(normalizedDayCount) && normalizedDayCount === 51) {
    return {
      text: `${normalizedDayCount}days`,
      className: 'font-extrabold text-rose-700'
    };
  }

  return null;
}

function formatTransmittalPrintAccountCell(record) {
  const accountName = formatTransmittalPrintAccountName(record);
  const suffix = getTransmittalPrintNameSuffix(record);

  return (
    <span className={getPrintNameClass(record.assessment)}>
      {accountName}
      {suffix?.text ? (
        <>
          {' '}
          <span className={suffix.className}>{suffix.text}</span>
        </>
      ) : null}
    </span>
  );
}

function renderPrintValue(record, field) {
  if (field.key === 'tableAddress') {
    return resolveTransmittalPrintAddress(record);
  }

  if (field.key === 'borrowerName') {
    const nameClassName = getPrintNameClass(record.assessment);

    return (
      <span className={nameClassName}>
        {record.borrowerPrintName || record.borrowerName || ''}
      </span>
    );
  }

  if (field.render === formatCurrency) {
    const amount = Number(record[field.key]);

    if (!Number.isFinite(amount) || amount === 0) {
      return '';
    }
  }

  return renderValue(record, field);
}

function getPrintCollectorLabel(records, selectedCollector = '') {
  const normalizedSelectedCollector = String(selectedCollector || '').trim();

  if (normalizedSelectedCollector) {
    return normalizedSelectedCollector;
  }

  const collectors = [...new Set(records.map((record) => record.collector).filter(Boolean))];

  if (collectors.length === 1) {
    return collectors[0];
  }

  if (collectors.length > 1) {
    return 'Mixed Collectors';
  }

  return 'Not Assigned';
}

function buildEditFormFromRecord(
  record,
  defaultCollectedMonth = '',
  defaultCollectedDay = ''
) {
  return buildTransmittalEditFormFromRecord(record, {
    defaultCollectedMonth,
    defaultCollectedDay
  });
}

function Transmittal() {
  const navigate = useNavigate();
  const { isMainEncoder, isSuperAdmin } = useAuthSession();
  const [initialPageState] = useState(() =>
    getInitialPersistedPageState(getBrowserStorage(), TRANSMITTAL_PAGE_STATE_KEY, initialFilters)
  );
  const [records, setRecords] = useState([]);
  const [cities, setCities] = useState([]);
  const [barangays, setBarangays] = useState([]);
  const [collectors, setCollectors] = useState([]);
  const [status, setStatus] = useState({
    loading: true,
    error: '',
    warning: ''
  });
  const [feedback, setFeedback] = useState(createEmptyFeedbackModalState());
  const [searchTerm, setSearchTerm] = useState(initialPageState.searchTerm);
  const [filters, setFilters] = useState(initialPageState.filters);
  const [sortOrder, setSortOrder] = useState('name-asc');
  const [currentPage, setCurrentPage] = useState(1);
  const [printRecords, setPrintRecords] = useState(null);
  const [editingId, setEditingId] = useState('');
  const [editForm, setEditForm] = useState(editInitialState);
  const [isUpdating, setIsUpdating] = useState(false);
  const [isLoadingBarangays, setIsLoadingBarangays] = useState(false);
  const tableScrollRef = useRef(null);
  const [isAddMultipleOpen, setIsAddMultipleOpen] = useState(false);
  const [isRemovingDailyCollected, setIsRemovingDailyCollected] = useState(false);
  const [selectedDailyCollectedRemovalKeys, setSelectedDailyCollectedRemovalKeys] = useState([]);
  const canRemoveDailyCollected = isSuperAdmin || isMainEncoder;
  const [multiCollectedRows, setMultiCollectedRows] = useState([]);

  useEffect(() => {
    async function loadPageData() {
      try {
        const warnings = [];

        const [
          recordsResponse,
          citiesResponse,
          collectorsResponse
        ] = await Promise.allSettled([
          fetchTransmittals(),
          fetchNorthernSamarCities(),
          fetchCollectors()
        ]);

        if (recordsResponse.status === 'fulfilled') {
          setRecords((recordsResponse.value.data || []).map(normalizeTransmittalRecord));
        } else {
          setRecords([]);
          warnings.push('Live transmittal records did not load. Please refresh.');
        }

        if (citiesResponse.status === 'fulfilled') {
          setCities(citiesResponse.value.data || []);
        } else {
          warnings.push(
            'City and municipality options did not load, so address editing may be limited until you refresh.'
          );
        }

        if (collectorsResponse.status === 'fulfilled') {
          setCollectors(collectorsResponse.value.data || []);
        } else {
          warnings.push(
            'Collector options did not load, so the collector dropdown may be incomplete until you refresh.'
          );
        }

        if (warnings.length > 0) {
          setFeedback(
            buildFeedbackModalState('warning', warnings.join(' '), {
              title: 'Some page details are incomplete'
            })
          );
        }

        setStatus({
          loading: false,
          error: '',
          warning: warnings.join(' ')
        });
      } catch (error) {
        setFeedback(
          buildFeedbackModalState(
            'error',
            error.message || 'We could not load the transmittal page right now. Please refresh and try again.',
            {
              title: 'Transmittal unavailable'
            }
          )
        );
        setStatus({
          loading: false,
          error: error.message || 'Unable to load transmittal records right now.',
          warning: ''
        });
      }
    }

    loadPageData();
  }, []);

  useEffect(() => {
    savePersistedPageState(getBrowserStorage(), TRANSMITTAL_PAGE_STATE_KEY, {
      initialFilters,
      searchTerm,
      filters
    });
  }, [searchTerm, filters]);

  useDragToScroll(tableScrollRef);

  useEffect(() => {
    async function loadBarangays() {
      if (!editingId || !editForm.citymunCode) {
        setBarangays([]);
        return;
      }

      setIsLoadingBarangays(true);

      try {
        const response = await fetchNorthernSamarBarangays(editForm.citymunCode);
        setBarangays(response.data || []);
      } catch (error) {
        setFeedback({
          type: 'error',
          message: error.message || 'Unable to load barangays for the selected municipality.'
        });
      } finally {
        setIsLoadingBarangays(false);
      }
    }

    loadBarangays();
  }, [editForm.citymunCode, editingId]);

  useEffect(() => {
    setCurrentPage(1);
  }, [
    searchTerm,
    filters.date,
    filters.assessment,
    filters.collector,
    filters.remarks,
    sortOrder
  ]);

  useEffect(() => {
    if (!printRecords) {
      return undefined;
    }

    const handleAfterPrint = () => {
      setPrintRecords(null);
    };

    window.addEventListener('afterprint', handleAfterPrint);

    const frame = window.requestAnimationFrame(() => {
      window.setTimeout(() => {
        window.print();
      }, 80);
    });

    return () => {
      window.removeEventListener('afterprint', handleAfterPrint);
      window.cancelAnimationFrame(frame);
    };
  }, [printRecords]);

  const openRecords = useMemo(
    () =>
      records.filter(
        (record) => String(record?.accountStatus || 'open').trim().toLowerCase() !== 'closed'
      ),
    [records]
  );

  const suspendedCollectorAliases = useMemo(() => {
    const knownCollectors = new Set(
      collectors.map((collector) => String(collector.fullName || '').trim()).filter(Boolean)
    );

    return [
      ...new Set(
        openRecords
          .map((record) => String(record.collector || '').trim())
          .filter((collectorName) => isSuspendedCollectorAlias(collectorName, knownCollectors))
      )
    ].sort();
  }, [collectors, openRecords]);

  const collectorDropdownOptions = useMemo(
    () =>
      [
        ...new Set([
          ...collectors.map((collector) => collector.fullName).filter(Boolean),
          ...suspendedCollectorAliases
        ])
      ].sort(),
    [collectors, suspendedCollectorAliases]
  );
  const editCollectorDropdownOptions = useMemo(
    () =>
      [
        ...new Set(
          collectors
            .filter((collector) => !collector.isTerminated)
            .map((collector) => collector.fullName)
            .filter(Boolean)
        )
      ].sort(),
    [collectors]
  );
  const currentBusinessDate = useMemo(() => getCurrentBusinessDateParts(), []);
  const selectedCollectedMonth = Number(editForm.collectedMonth || currentBusinessDate.month || 0);
  const selectedCollectedMonthDetails = useMemo(
    () =>
      getCollectedMonthDetails({
        year: currentBusinessDate.year,
        month: selectedCollectedMonth
      }),
    [currentBusinessDate.year, selectedCollectedMonth]
  );
  const collectedMonthOptions = useMemo(
    () => buildCollectedMonthOptions({ selectedMonth: selectedCollectedMonth }),
    [selectedCollectedMonth]
  );
  const selectedCollectedMonthPayments = useMemo(
    () =>
      filterPaymentsForCollectedMonth({
        selectedMonth: selectedCollectedMonth,
        businessYearPayments: editForm.businessYearPayments || [],
        currentBusinessMonthPayments: editForm.currentBusinessMonthPayments || [],
        currentMonth: currentBusinessDate.month
      }),
    [
      currentBusinessDate.month,
      editForm.businessYearPayments,
      editForm.currentBusinessMonthPayments,
      selectedCollectedMonth
    ]
  );

  const filteredRecords = useMemo(
    () =>
      openRecords.filter((record) => {
        if (!matchesSearch(record, searchTerm)) {
          return false;
        }

        if (!matchesTypedFilter(record.tableLoanStarted, filters.date, formatDate)) {
          return false;
        }

        if (!matchesTypedFilter(record.assessment, filters.assessment, formatAssessment)) {
          return false;
        }

        if (!matchesTypedFilter(record.collector, filters.collector)) {
          return false;
        }

        const selectedRemarks = Array.isArray(filters.remarks)
          ? filters.remarks
          : filters.remarks
            ? [filters.remarks]
            : [];

        if (selectedRemarks.length > 0) {
          const normalizedRecordRemarks = normalizeRemarkFilterValue(record.remarks);
          const matchesSelectedRemarks = selectedRemarks.some(
            (selectedRemark) =>
              normalizedRecordRemarks === normalizeRemarkFilterValue(selectedRemark)
          );

          if (!matchesSelectedRemarks) {
            return false;
          }
        }

        return true;
      }),
    [filters, searchTerm, openRecords]
  );

  const sortedRecords = useMemo(() => {
    const nextRecords = [...filteredRecords];

    nextRecords.sort((left, right) => {
      if (sortOrder === 'name-asc') {
        return String(left.tableAccountName || '').localeCompare(
          String(right.tableAccountName || ''),
          undefined,
          { sensitivity: 'base' }
        );
      }

      if (sortOrder === 'date-desc' || sortOrder === 'date-asc') {
        const leftDate = new Date(left.tableLoanStarted || 0).getTime();
        const rightDate = new Date(right.tableLoanStarted || 0).getTime();

        return sortOrder === 'date-asc' ? leftDate - rightDate : rightDate - leftDate;
      }

      return Number(left.transmittalId || 0) - Number(right.transmittalId || 0);
    });

    return nextRecords;
  }, [filteredRecords, sortOrder]);

  const filterOptions = useMemo(
    () =>
      buildTransmittalFilterOptions(openRecords, {
        searchTerm,
        filters,
        matchesSearch,
        formatDate,
        formatAssessment,
        collectorDropdownOptions
      }),
    [collectorDropdownOptions, filters, openRecords, searchTerm]
  );
  const editRemarkOptions = useMemo(
    () => createEditableRemarkOptions(records),
    [records]
  );

  const totalPages = Math.max(1, Math.ceil(sortedRecords.length / rowsPerPage));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const startIndex = (safeCurrentPage - 1) * rowsPerPage;
  const paginatedRecords = sortedRecords.slice(startIndex, startIndex + rowsPerPage);
  const visibleStart = sortedRecords.length === 0 ? 0 : startIndex + 1;
  const visibleEnd = startIndex + paginatedRecords.length;
  const filteredRecordCount = sortedRecords.length;
  const printCollectorLabel = getPrintCollectorLabel(sortedRecords, filters.collector);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  useEffect(() => {
    if (!editingId) {
      setMultiCollectedRows([]);
      setIsAddMultipleOpen(false);
      setIsRemovingDailyCollected(false);
      setSelectedDailyCollectedRemovalKeys([]);
      return;
    }

    setMultiCollectedRows(
      buildMultiCollectedDayRows({
        daysInMonth: selectedCollectedMonthDetails.daysInMonth || 31,
        currentBusinessMonthPayments: selectedCollectedMonthPayments
      })
    );
  }, [
    selectedCollectedMonthDetails.daysInMonth,
    selectedCollectedMonthPayments,
    editingId
  ]);

  function handleFilterChange(event) {
    const { name, value } = event.target;

    setFilters((current) => ({
      ...current,
      [name]: value
    }));
  }

  function handleClearFilters() {
    setSearchTerm('');
    setFilters(initialFilters);
    setSortOrder('name-asc');
  }

  function handlePrint() {
    setPrintRecords(sortedRecords);
  }

  function handleEditStart(record) {
    if (!record?.transmittalId) {
      return;
    }

    setEditingId(String(record.transmittalId));
    setEditForm(buildEditFormFromRecord(record, currentBusinessDate.month, currentBusinessDate.day));
    setFeedback({
      type: '',
      message: ''
    });
  }

  async function refreshTransmittalRecordsFromDatabase(activeTransmittalId = '') {
    const response = await fetchTransmittals();
    const refreshedRecords = (response.data || []).map(normalizeTransmittalRecord);

    setRecords(refreshedRecords);

    if (activeTransmittalId) {
      const refreshedRecord = refreshedRecords.find(
        (record) => String(record.transmittalId) === String(activeTransmittalId)
      );

      if (refreshedRecord) {
        setEditForm((current) =>
          buildEditFormFromRecord(
            refreshedRecord,
            current.collectedMonth || currentBusinessDate.month,
            current.collectedDay || currentBusinessDate.day
          )
        );
      }
    }

    return refreshedRecords;
  }

  function handleEditCancel() {
    setEditingId('');
    setEditForm(editInitialState);
    setBarangays([]);
    setIsAddMultipleOpen(false);
    setIsRemovingDailyCollected(false);
    setSelectedDailyCollectedRemovalKeys([]);
    setMultiCollectedRows([]);
  }

  function handleEditChange(event) {
    const { name, value } = event.target;

    if (name === 'citymunCode') {
      const selectedCity = cities.find((city) => city.citymunCode === value);

      setEditForm((current) => ({
        ...current,
        citymunCode: value,
        citymunName: selectedCity?.citymunName || '',
        barangayCode: '',
        barangayName: '',
        address: composeStructuredAddress(current.street, selectedCity?.citymunName || '', '')
      }));

      return;
    }

    if (name === 'barangayCode') {
      const selectedBarangay = barangays.find(
        (barangay) => barangay.barangayCode === value
      );

      setEditForm((current) => ({
        ...current,
        barangayCode: value,
        barangayName: selectedBarangay?.barangayName || '',
        address: composeStructuredAddress(
          current.street,
          current.citymunName,
          selectedBarangay?.barangayName || ''
        )
      }));

      return;
    }

    if (name === 'street') {
      setEditForm((current) => ({
        ...current,
        street: value,
        address: composeStructuredAddress(value, current.citymunName, current.barangayName)
      }));

      return;
    }

    if (name === 'collectedMonth') {
      const selectedMonth = Number(value || currentBusinessDate.month || 0);
      const selectedMonthDetails = getCollectedMonthDetails({
        year: currentBusinessDate.year,
        month: selectedMonth
      });

      setEditForm((current) => ({
        ...current,
        collectedMonth: value,
        collectedDay:
          Number(current.collectedDay || 0) > selectedMonthDetails.daysInMonth
            ? ''
            : current.collectedDay
      }));
      setIsRemovingDailyCollected(false);
      setSelectedDailyCollectedRemovalKeys([]);

      return;
    }

    if (isSuperAdmin && ['loanStarted', 'loanDueDate', 'dayCount'].includes(name)) {
      setEditForm((current) => applySuperAdminDayCountEdit(current, { name, value }));
      return;
    }

    setEditForm((current) => ({
      ...current,
      [name]: value
    }));
  }

  function buildCurrentEditPayload(overrides = {}) {
    return {
      allowFullEdit: isSuperAdmin,
      accountName: editForm.accountName,
      borrowerName: editForm.accountName,
      loanStarted: editForm.loanStarted,
      amountLoan: editForm.amountLoan,
      loanDueDate: editForm.loanDueDate,
      dayCount: editForm.dayCount,
      fixedDailyAmount: editForm.fixedDailyAmount,
      dailyCollectedAmount: editForm.dailyCollectedAmount,
      collectedDay: editForm.collectedDay,
      collectedMonth: editForm.collectedMonth,
      totalPaidAmount: editForm.totalPaidAmount,
      collector: editForm.collector,
      street: editForm.street,
      loanBalanceWithInterest: editForm.loanBalanceWithInterest,
      coMakers: editForm.coMakers,
      remarks: editForm.remarks,
      assessment: editForm.assessment,
      citymunCode: editForm.citymunCode,
      citymunName: editForm.citymunName,
      barangayCode: editForm.barangayCode,
      barangayName: editForm.barangayName,
      ...overrides
    };
  }

  async function handleEditSave() {
    if (!editForm.transmittalId) {
      return;
    }

    setIsUpdating(true);
    setFeedback({
      type: '',
      message: ''
    });

    let updateCompleted = false;

    try {
      await updateTransmittal(editForm.transmittalId, buildCurrentEditPayload());
      updateCompleted = true;

      await refreshTransmittalRecordsFromDatabase(editForm.transmittalId);
      setFeedback({
        type: 'success',
        message: 'Account updated successfully.'
      });
    } catch (error) {
      setFeedback({
        type: updateCompleted ? 'warning' : 'error',
        message: updateCompleted
          ? 'Transmittal updated, but the latest database data did not reload. Please refresh.'
          : error.message || 'Unable to update transmittal record.'
      });
    } finally {
      setIsUpdating(false);
    }
  }

  async function handleSaveSingleCollectedAmount() {
    if (!editForm.transmittalId) {
      return;
    }

    const collectedAmount = Number(editForm.dailyCollectedAmount || 0);

    if (
      !editForm.collectedDay ||
      !editForm.collectedMonth ||
      !Number.isFinite(collectedAmount) ||
      collectedAmount <= 0
    ) {
      setFeedback({
        type: 'error',
        message: 'Select a day and enter a daily collected amount before saving.'
      });
      return;
    }

    setIsUpdating(true);
    setFeedback({
      type: '',
      message: ''
    });

    let updateCompleted = false;

    try {
      await updateTransmittal(
        editForm.transmittalId,
        buildCurrentEditPayload({
          dailyCollectedAmount: collectedAmount,
          collectedDay: editForm.collectedDay,
          collectedMonth: editForm.collectedMonth
        })
      );
      updateCompleted = true;

      await refreshTransmittalRecordsFromDatabase(editForm.transmittalId);
      setFeedback({
        type: 'success',
        message: 'Daily collected amount saved successfully.'
      });
    } catch (error) {
      setFeedback({
        type: updateCompleted ? 'warning' : 'error',
        message: updateCompleted
          ? 'Daily collected amount saved, but the latest database data did not reload. Please refresh.'
          : error.message || 'Unable to save daily collected amount.'
      });
    } finally {
      setIsUpdating(false);
    }
  }

  function handleMultiCollectedAmountChange(day, value) {
    setMultiCollectedRows((current) =>
      current.map((row) => (row.day === day ? { ...row, amount: value } : row))
    );
  }

  async function handleSaveMultipleCollectedDays() {
    if (!editForm.transmittalId) {
      return;
    }

    const dailyCollectedEntries = multiCollectedRows
      .filter((row) => !row.disabled)
      .map((row) => ({
        collectedDay: row.day,
        collectedMonth: editForm.collectedMonth,
        dailyCollectedAmount: Number(row.amount || 0)
      }))
      .filter((row) => Number.isFinite(row.dailyCollectedAmount) && row.dailyCollectedAmount > 0);

    if (dailyCollectedEntries.length === 0) {
      setFeedback({
        type: 'error',
        message: 'Enter at least one new daily collected amount in the Add multiple panel.'
      });
      return;
    }

    setIsUpdating(true);
    setFeedback({
      type: '',
      message: ''
    });

    let updateCompleted = false;

    try {
      await updateTransmittal(editForm.transmittalId, buildCurrentEditPayload({
        dailyCollectedAmount: 0,
        dailyCollectedEntries,
        collectedMonth: editForm.collectedMonth
      }));
      updateCompleted = true;

      await refreshTransmittalRecordsFromDatabase(editForm.transmittalId);
      setFeedback({
        type: 'success',
        message: 'Multiple daily collected entries saved successfully.'
      });
    } catch (error) {
      setFeedback({
        type: updateCompleted ? 'warning' : 'error',
        message: updateCompleted
          ? 'Daily collected entries were saved, but the latest database data did not reload. Please refresh.'
          : error.message || 'Unable to save multiple daily collected entries.'
      });
    } finally {
      setIsUpdating(false);
    }
  }

  function handleToggleDailyCollectedRemoval(payment) {
    const paymentKey = buildDailyCollectedRemovalKey(payment, selectedCollectedMonth);

    setSelectedDailyCollectedRemovalKeys((current) =>
      current.includes(paymentKey)
        ? current.filter((key) => key !== paymentKey)
        : [...current, paymentKey]
    );
  }

  async function handleRemoveSelectedCollectedPayments() {
    if (!canRemoveDailyCollected || !editForm.transmittalId) {
      return;
    }

    const selectedPayments = selectedCollectedMonthPayments.filter((payment) =>
      selectedDailyCollectedRemovalKeys.includes(
        buildDailyCollectedRemovalKey(payment, selectedCollectedMonth)
      )
    );

    if (selectedPayments.length === 0) {
      setFeedback({
        type: 'error',
        message: 'Select at least one saved daily collected amount to remove.'
      });
      return;
    }

    setIsUpdating(true);
    setFeedback({
      type: '',
      message: ''
    });

    let updateCompleted = false;

    try {
      await updateTransmittal(editForm.transmittalId, buildCurrentEditPayload({
        dailyCollectedAmount: 0,
        removeDailyCollectedPayments: selectedPayments.map((payment) => ({
          collectedDay: payment.day,
          collectedMonth: payment.month || editForm.collectedMonth || selectedCollectedMonth
        })),
        collectedMonth: editForm.collectedMonth
      }));
      updateCompleted = true;

      await refreshTransmittalRecordsFromDatabase(editForm.transmittalId);
      setIsRemovingDailyCollected(false);
      setSelectedDailyCollectedRemovalKeys([]);
      setFeedback({
        type: 'success',
        message: 'Selected daily collected amounts removed successfully.'
      });
    } catch (error) {
      setFeedback({
        type: updateCompleted ? 'warning' : 'error',
        message: updateCompleted
          ? 'Daily collected amounts were removed, but the latest database data did not reload. Please refresh.'
          : error.message || 'Unable to remove daily collected amounts.'
      });
    } finally {
      setIsUpdating(false);
    }
  }

  const collectedDayHelpText =
    selectedCollectedMonthDetails.monthLabel && selectedCollectedMonthDetails.year
      ? `Payment will be saved under ${selectedCollectedMonthDetails.monthLabel} ${selectedCollectedMonthDetails.year}.`
      : 'Payment will be saved under the selected business month.';
  const collectedDayOptions = useMemo(
    () =>
      buildCollectedDayOptions({
        daysInMonth: selectedCollectedMonthDetails.daysInMonth || 31,
        currentBusinessMonthPayments: selectedCollectedMonthPayments
      }),
    [selectedCollectedMonthDetails.daysInMonth, selectedCollectedMonthPayments]
  );
  const selectedDailyCollectedRemovalCount = selectedCollectedMonthPayments.filter((payment) =>
    selectedDailyCollectedRemovalKeys.includes(
      buildDailyCollectedRemovalKey(payment, selectedCollectedMonth)
    )
  ).length;
  const showClearFiltersButton = shouldShowTransmittalClearFilters({
    searchTerm,
    filters,
    initialFilters
  });
  const editModalSections = buildEditModalSections({
    includeCollectionTools: true
  });
  const transmittalEditSectionContent = {
    [editModalSectionKeys.basic]: (
      <div className="grid gap-4 md:grid-cols-2">
        <label className="grid gap-2 text-sm font-medium text-slate-700">
          <span>Account Name</span>
          <input
            className={isSuperAdmin ? inputClass : readonlyClass}
            type="text"
            name="accountName"
            value={editForm.accountName}
            onChange={isSuperAdmin ? handleEditChange : undefined}
            readOnly={!isSuperAdmin}
          />
        </label>

        <label className="grid gap-2 text-sm font-medium text-slate-700">
          <span>St.</span>
          <input
            className={inputClass}
            name="street"
            type="text"
            value={editForm.street}
            onChange={handleEditChange}
            placeholder="Enter street"
          />
        </label>

        <label className="grid gap-2 text-sm font-medium text-slate-700">
          <span>City or Municipality</span>
          <select
            className={inputClass}
            name="citymunCode"
            value={editForm.citymunCode}
            onChange={handleEditChange}
          >
            <option value="">Select city or municipality</option>
            {cities.map((city) => (
              <option key={city.citymunCode} value={city.citymunCode}>
                {city.citymunName}
              </option>
            ))}
          </select>
        </label>

        <label className="grid gap-2 text-sm font-medium text-slate-700">
          <span>Barangay</span>
          <select
            className={inputClass}
            name="barangayCode"
            value={editForm.barangayCode}
            onChange={handleEditChange}
            disabled={!editForm.citymunCode || isLoadingBarangays}
          >
            <option value="">
              {isLoadingBarangays ? 'Loading barangays...' : 'Select barangay'}
            </option>
            {barangays.map((barangay) => (
              <option key={barangay.barangayCode} value={barangay.barangayCode}>
                {barangay.barangayName}
              </option>
            ))}
          </select>
        </label>

        <label className="grid gap-2 text-sm font-medium text-slate-700 md:col-span-2">
          <span>Address</span>
          <input className={readonlyClass} type="text" value={editForm.address} readOnly />
        </label>
      </div>
    ),
    [editModalSectionKeys.loan]: (
      <div className="grid gap-4 md:grid-cols-2">
        <label className="grid gap-2 text-sm font-medium text-slate-700">
          <span>Loan Started Date</span>
          <input
            className={isSuperAdmin ? inputClass : readonlyClass}
            name="loanStarted"
            type={isSuperAdmin ? 'date' : 'text'}
            value={editForm.loanStarted}
            onChange={isSuperAdmin ? handleEditChange : undefined}
            readOnly={!isSuperAdmin}
          />
        </label>

        <label className="grid gap-2 text-sm font-medium text-slate-700">
          <span>Loan Due Date</span>
          <input
            className={isSuperAdmin ? inputClass : readonlyClass}
            name="loanDueDate"
            type={isSuperAdmin ? 'date' : 'text'}
            value={editForm.loanDueDate}
            onChange={isSuperAdmin ? handleEditChange : undefined}
            readOnly={!isSuperAdmin}
          />
        </label>

        <label className="grid gap-2 text-sm font-medium text-slate-700">
          <span>Day&apos;s Count</span>
          <input
            className={isSuperAdmin ? `${inputClass} no-spinner` : readonlyClass}
            name="dayCount"
            type={isSuperAdmin ? 'number' : 'text'}
            min={isSuperAdmin ? '0' : undefined}
            step={isSuperAdmin ? '1' : undefined}
            value={editForm.dayCount}
            onChange={isSuperAdmin ? handleEditChange : undefined}
            readOnly={!isSuperAdmin}
          />
        </label>

        <label className="grid gap-2 text-sm font-medium text-slate-700">
          <span>Amount Loan</span>
          <input
            className={isSuperAdmin ? `${inputClass} no-spinner` : readonlyClass}
            name="amountLoan"
            type={isSuperAdmin ? 'number' : 'text'}
            min={isSuperAdmin ? '0' : undefined}
            step={isSuperAdmin ? '0.01' : undefined}
            value={editForm.amountLoan}
            onChange={isSuperAdmin ? handleEditChange : undefined}
            readOnly={!isSuperAdmin}
          />
        </label>

        <label className="grid gap-2 text-sm font-medium text-slate-700">
          <span>Fixed Daily Amount</span>
          <input
            className={`${inputClass} no-spinner`}
            name="fixedDailyAmount"
            type="number"
            min="0"
            step="0.01"
            value={editForm.fixedDailyAmount}
            onChange={handleEditChange}
            autoFocus
          />
        </label>

        <label className="grid gap-2 text-sm font-medium text-slate-700">
          <span>Loan Balance With Interest</span>
          <input
            className={`${inputClass} no-spinner`}
            name="loanBalanceWithInterest"
            type="number"
            min="0"
            step="0.01"
            value={editForm.loanBalanceWithInterest}
            onChange={handleEditChange}
          />
        </label>
        <label className="grid gap-2 text-sm font-medium text-slate-700">
          <span>Total Paid Amount</span>
          <input
            className={`${inputClass} no-spinner`}
            name="totalPaidAmount"
            type="number"
            min="0"
            step="0.01"
            value={editForm.totalPaidAmount}
            onChange={handleEditChange}
          />
        </label>

        <label className="grid gap-2 text-sm font-medium text-slate-700">
          <span>Collector (active only)</span>
          <select
            className={inputClass}
            name="collector"
            value={editForm.collector}
            onChange={handleEditChange}
          >
            <option value="">Select collector</option>
            {editCollectorDropdownOptions.map((collectorName) => (
              <option key={collectorName} value={collectorName}>
                {collectorName}
              </option>
            ))}
          </select>
        </label>

      </div>
    ),
    [editModalSectionKeys.status]: (
      <div className="grid gap-4 md:grid-cols-2">
        <label className="grid gap-2 text-sm font-medium text-slate-700">
          <span>Assessment</span>
          <select
            className={inputClass}
            name="assessment"
            value={editForm.assessment}
            onChange={handleEditChange}
          >
            <option value="">Select assessment</option>
            <option value="inactive">Inactive</option>
            <option value="active">Active</option>
          </select>
        </label>

        <label className="grid gap-2 text-sm font-medium text-slate-700">
          <span>Remarks</span>
          <input
            className={inputClass}
            type="text"
            name="remarks"
            value={editForm.remarks}
            onChange={handleEditChange}
            list="transmittal-edit-remarks-options"
            placeholder="Type or choose remarks"
            autoComplete="off"
          />
          <datalist id="transmittal-edit-remarks-options">
            {editRemarkOptions.map((option) => (
              option.value ? (
                <option key={option.label} value={option.value}>
                  {option.label}
                </option>
              ) : null
            ))}
          </datalist>
        </label>
      </div>
    )
  };
  const transmittalDailyCollectionPanel = (
    <div className="grid gap-4">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-600">
          Daily Collection
        </p>
        <h4 className="mt-2 text-lg font-semibold text-slate-900">Daily Collected Amount</h4>
      </div>

      <div className="grid gap-3 rounded-[24px] border border-slate-200 bg-slate-50 p-4">
        <div className="grid gap-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <select
              className={inputClass}
              name="collectedMonth"
              value={editForm.collectedMonth}
              onChange={handleEditChange}
            >
              {collectedMonthOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>

            <select
              className={inputClass}
              name="collectedDay"
              value={editForm.collectedDay}
              onChange={handleEditChange}
            >
              <option value="">Select day</option>
              {collectedDayOptions.map((option) => (
                <option key={option.value} value={option.value} disabled={option.disabled}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <input
            className={`${inputClass} no-spinner`}
            name="dailyCollectedAmount"
            type="number"
            min="0"
            step="0.01"
            value={editForm.dailyCollectedAmount}
            onChange={handleEditChange}
          />

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              className="rounded-full bg-emerald-600 px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
              onClick={handleSaveSingleCollectedAmount}
              disabled={isUpdating || !editForm.collectedDay || Number(editForm.dailyCollectedAmount || 0) <= 0}
            >
              {isUpdating ? 'Saving...' : 'Save Daily Collected'}
            </button>
            <button
              type="button"
              className="rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-slate-700 transition hover:bg-slate-50"
              onClick={() => {
                setIsAddMultipleOpen((current) => !current);
                setIsRemovingDailyCollected(false);
                setSelectedDailyCollectedRemovalKeys([]);
              }}
            >
              {isAddMultipleOpen ? 'Hide multiple' : 'Add multiple'}
            </button>
            {canRemoveDailyCollected && selectedCollectedMonthPayments.length > 0 ? (
              <button
                type="button"
                className="rounded-full border border-red-200 bg-red-50 px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-red-700 transition hover:bg-red-100"
                onClick={() => {
                  setIsRemovingDailyCollected((current) => !current);
                  setIsAddMultipleOpen(false);
                  setSelectedDailyCollectedRemovalKeys([]);
                }}
              >
                {isRemovingDailyCollected ? 'Cancel Remove' : 'Remove Daily Collected'}
              </button>
            ) : null}
            <button
              type="button"
              className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500 transition hover:text-slate-700"
              onClick={() =>
                setEditForm((current) => ({
                  ...current,
                  collectedDay: ''
                }))
              }
            >
              Clear
            </button>
          </div>
        </div>

        {selectedCollectedMonthPayments.length > 0 ? (
          <div className="grid gap-2 rounded-[20px] border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600">
            {isRemovingDailyCollected ? (
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
                <span className="font-semibold text-slate-700">
                  {selectedDailyCollectedRemovalCount} selected
                </span>
                <ConfirmActionButton
                  label={`Confirm (${selectedDailyCollectedRemovalCount})`}
                  confirmLabel="Remove Selected"
                  pendingLabel="Removing..."
                  title="Remove selected daily collected amounts?"
                  message="This will remove the checked saved collections and update the account total paid amount."
                  className="rounded-full bg-red-600 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
                  confirmClassName="rounded-full bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-progress disabled:opacity-60"
                  onConfirm={handleRemoveSelectedCollectedPayments}
                  disabled={isUpdating || selectedDailyCollectedRemovalCount === 0}
                  isPending={isUpdating}
                />
              </div>
            ) : null}
            {selectedCollectedMonthPayments.map((payment) => (
              <div
                key={payment.paymentDate}
                className="flex flex-wrap items-center justify-between gap-2"
              >
                <label className="flex items-center gap-2">
                  {isRemovingDailyCollected ? (
                    <input
                      type="checkbox"
                      className="h-4 w-4 rounded border-slate-300 text-red-600 focus:ring-red-200"
                      checked={selectedDailyCollectedRemovalKeys.includes(
                        buildDailyCollectedRemovalKey(payment, selectedCollectedMonth)
                      )}
                      onChange={() => handleToggleDailyCollectedRemoval(payment)}
                    />
                  ) : null}
                  <span>
                  Day {payment.day}: {formatCurrency(payment.collectedAmount)}
                  </span>
                </label>
              </div>
            ))}
          </div>
        ) : (
          <p className="rounded-[20px] border border-dashed border-slate-200 bg-white px-4 py-3 text-xs text-slate-500">
            No saved daily collected entries for the selected month yet.
          </p>
        )}

        <span className="text-xs font-normal text-slate-500">{collectedDayHelpText}</span>
      </div>

      {isAddMultipleOpen ? (
        <aside className="grid gap-4 rounded-[24px] border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                Add Multiple
              </p>
              <p className="mt-1 text-sm text-slate-600">
                Existing saved days are shown in gray and cannot be changed here.
              </p>
            </div>
            <button
              type="button"
              className="rounded-full bg-slate-900 px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-white transition hover:bg-slate-800"
              onClick={handleSaveMultipleCollectedDays}
              disabled={isUpdating}
            >
              {isUpdating ? 'Saving...' : 'Save multiple'}
            </button>
          </div>

          <div className="grid max-h-[50vh] gap-2 overflow-y-auto pr-1">
            {multiCollectedRows.map((row) => (
              <div
                key={`multi-collected-day-${row.day}`}
                className={`grid gap-2 rounded-[18px] border px-3 py-3 ${
                  row.disabled
                    ? 'border-slate-200 bg-slate-200/70 text-slate-500'
                    : 'border-slate-200 bg-white'
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm font-semibold">Day {row.day}</span>
                  {row.disabled ? (
                    <span className="text-[11px] font-semibold uppercase tracking-[0.12em]">
                      Saved
                    </span>
                  ) : null}
                </div>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  className={`${inputClass} no-spinner ${
                    row.disabled ? 'bg-slate-100 text-slate-500' : ''
                  }`}
                  value={row.amount}
                  disabled={row.disabled}
                  onChange={(event) =>
                    handleMultiCollectedAmountChange(row.day, event.target.value)
                  }
                  placeholder={`Enter amount for day ${row.day}`}
                />
              </div>
            ))}
          </div>
        </aside>
      ) : null}
    </div>
  );

  return (
    <section className="grid min-w-0 max-w-full gap-5 overflow-x-hidden">
    

      <section className={`${panelClass} screen-only grid min-h-0 max-w-full min-w-0 gap-4 overflow-visible`}>
        <div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-emerald-600">
              Transmittal Records
            </p>
            <div className="text-right">
              <p className="text-xs font-medium text-slate-500">
                Account Count: {openRecords.length}
              </p>
              <p className="mt-1 text-xs font-medium text-slate-500">
                Filtered Count: {filteredRecordCount}
              </p>
            </div>
          </div>
          <div>
            <h3 className="mt-2 text-xl font-semibold tracking-tight text-slate-900">
              Daily Transmittal
            </h3>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap justify-end gap-3">
          <button
            type="button"
            className="rounded-full bg-gradient-to-r from-emerald-500 to-emerald-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:from-emerald-600 hover:to-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
            onClick={handlePrint}
            disabled={status.loading || sortedRecords.length === 0}
          >
            Print Transmittal List
          </button>
        </div>

        <div className="mb-5 relative z-20 grid gap-4 overflow-visible lg:grid-cols-[minmax(0,1.6fr)_repeat(5,minmax(180px,1fr))_auto]">
          <label className="grid gap-2 text-sm font-medium text-slate-700">
            <span>Search</span>
            <input
              className={inputClass}
              type="search"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="Search account, name, address, assessment"
            />
          </label>

          <TypeableFilterInput
            label="Date"
            name="date"
            value={filters.date}
            onChange={handleFilterChange}
            options={filterOptions.date.map((dateValue) => ({
              value: dateValue,
              label: formatDate(dateValue)
            }))}
            placeholder="Type or choose a date"
            listId="transmittal-filter-date-options"
          />

          <label className="grid gap-2 text-sm font-medium text-slate-700">
            <span>Assessment</span>
            <select
              className={inputClass}
              name="assessment"
              value={filters.assessment}
              onChange={handleFilterChange}
            >
              <option value="">All assessments</option>
              {filterOptions.assessment.map((assessment) => (
                <option key={assessment} value={assessment}>
                  {formatAssessment(assessment)}
                </option>
              ))}
            </select>
          </label>

          <label className="grid gap-2 text-sm font-medium text-slate-700">
            <span>Collector</span>
            <select
              className={inputClass}
              name="collector"
              value={filters.collector}
              onChange={handleFilterChange}
            >
              <option value="">All collectors</option>
              {filterOptions.collector.map((collectorOption) => {
                const collectorValue =
                  typeof collectorOption === 'string'
                    ? collectorOption
                    : String(collectorOption?.value ?? '');
                const collectorLabel =
                  typeof collectorOption === 'string'
                    ? collectorOption
                    : String(collectorOption?.label ?? collectorOption?.value ?? '');

                return (
                  <option key={collectorValue} value={collectorValue}>
                    {collectorLabel}
                  </option>
                );
              })}
            </select>
          </label>

          <MultiSelectCheckboxFilter
            label="Remarks"
            name="remarks"
            value={filters.remarks}
            onChange={handleFilterChange}
            options={filterOptions.remarks}
            placeholder="Choose remarks"
            formatValueLabel={formatRemarkFilterLabel}
          />

          <div className="flex items-end justify-end">
            {showClearFiltersButton ? (
              <ConfirmActionButton
                label="Clear Filters"
                confirmLabel="Confirm Clear"
                title="Clear the current filters?"
                message="This will reset the search and filter selections. The live transmittal records will stay unchanged."
                className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
                onConfirm={handleClearFilters}
              />
            ) : null}
          </div>
        </div>

        {!status.loading && !status.error ? (
          <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-slate-500">
            <p>
              Showing {visibleStart} to {visibleEnd} of {sortedRecords.length} records in the
              current view
            </p>
          </div>
        ) : null}

        {status.loading ? (
          <p className="text-slate-600">Loading transmittal records...</p>
        ) : null}

        {!status.loading && !status.error && sortedRecords.length === 0 ? (
          <p className="text-slate-600">No records match the current filters.</p>
        ) : null}

        {!status.loading && !status.error && sortedRecords.length > 0 ? (
          <div
            ref={tableScrollRef}
            className="w-full max-w-full min-w-0 overflow-x-auto overscroll-x-contain cursor-grab active:cursor-grabbing"
          >
            <table className="w-[1900px] min-w-[1900px] border-collapse">
              <thead>
                <tr className="bg-slate-100/90">
                  {tableColumns.map((column) => (
                    <th
                      key={column.key}
                      className="border-b border-slate-200 px-4 py-3 text-left text-xs font-semibold uppercase tracking-[0.08em] text-emerald-700"
                    >
                      {column.label}
                    </th>
                  ))}
                  <th className="border-b border-slate-200 px-4 py-3 text-left text-xs font-semibold uppercase tracking-[0.08em] text-emerald-700">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {paginatedRecords.map((record) => (
                  <tr
                    key={record.transmittalId}
                    className="transition hover:bg-emerald-50/60"
                  >
                    {tableColumns.map((column) => (
                      <td
                        key={`${record.transmittalId}-${column.key}`}
                        className="border-b border-slate-200 px-4 py-3 align-top text-sm text-slate-700 cursor-pointer"
                        onClick={() => handleEditStart(record)}
                        title="Click to open this record"
                      >
                        {renderValue(record, column) || '-'}
                      </td>
                    ))}
                    <td className="border-b border-slate-200 px-4 py-3 align-top text-sm text-slate-700">
                      <ConfirmActionButton
                        label="Edit"
                        confirmLabel="Open Edit"
                        title="Open this transmittal for editing?"
                        message="This will open the selected account in the same edit modal used on the Records page."
                        className="rounded-full border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100"
                        onConfirm={() => handleEditStart(record)}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}

        {!status.loading && !status.error && sortedRecords.length > 0 ? (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
            <div className="flex flex-wrap items-center gap-3 text-sm text-slate-600">
              <p>
                Page {safeCurrentPage} of {totalPages}
              </p>
              <label className="flex items-center gap-2 font-medium text-slate-700">
                <span>Sort</span>
                <select
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none transition focus:border-emerald-300 focus:ring-4 focus:ring-emerald-100"
                  value={sortOrder}
                  onChange={(event) => setSortOrder(event.target.value)}
                >
                  <option value="name-asc">Account: A-Z</option>
                  <option value="date-desc">Date Released: Newest First</option>
                  <option value="date-asc">Date Released: Oldest First</option>
                  <option value="row-asc">Current Order</option>
                </select>
              </label>
            </div>
            <PaginationControls
              currentPage={safeCurrentPage}
              totalPages={totalPages}
              onPageChange={setCurrentPage}
            />
          </div>
        ) : null}
      </section>

      {editingId ? (
        <EditRecordModal
          onRequestClose={handleEditCancel}
          disableCloseButton={isUpdating}
          eyebrow="Edit Transmittal"
          title="Update the current transmittal record"
          description={
            isSuperAdmin
              ? 'Super admins can edit the account name, loan amount, and loan dates below. The due date can be any valid date, even if it is before today. Leaving them blank keeps the current saved value.'
              : ''
          }
          headerAction={
            <button
              type="button"
              className="rounded-full border border-sky-200 bg-sky-50 px-5 py-2.5 text-sm font-semibold text-sky-700 transition hover:bg-sky-100"
              onClick={() =>
                navigate(`/statement-of-clients-payment/${editForm.transmittalId}`, {
                  state: { from: '/transmittal' }
                })
              }
            >
              View Statement
            </button>
          }
          sidePanelContent={transmittalDailyCollectionPanel}
          sections={editModalSections}
          sectionContent={transmittalEditSectionContent}
          footerContent={
            <>
              <ConfirmActionButton
                label="Cancel"
                confirmLabel="Confirm Cancel"
                title="Cancel these edits?"
                message="This will leave the saved record unchanged and close the current edit session."
                className="rounded-full border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
                onConfirm={handleEditCancel}
                disabled={isUpdating}
              />
              <ConfirmActionButton
                label="Save Changes"
                confirmLabel="Confirm Save"
                pendingLabel="Saving..."
                title="Save these record changes?"
                message="Please confirm the updated collector, amounts, address, remarks, and assessment before saving."
                className="rounded-full bg-gradient-to-r from-emerald-500 to-emerald-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:from-emerald-600 hover:to-emerald-700 disabled:cursor-progress disabled:opacity-70"
                onConfirm={handleEditSave}
                disabled={isUpdating}
                isPending={isUpdating}
              />
            </>
          }
        />
      ) : null}

      <TwoColumnPrintLayout
        title="Transmittal Records"
        collectorLabel={printCollectorLabel}
        records={printRecords || []}
        fields={printFields}
        rowKey="transmittalId"
        renderValue={renderPrintValue}
      />
      <FeedbackModal
        feedback={feedback}
        onClose={() => setFeedback(createEmptyFeedbackModalState())}
      />
    </section>
  );
}

export default Transmittal;
