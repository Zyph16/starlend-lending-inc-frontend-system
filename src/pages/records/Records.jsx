import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ConfirmActionButton from '../../components/ConfirmActionButton';
import EditRecordModal from '../../components/EditRecordModal';
import FeedbackModal from '../../components/FeedbackModal';
import MultiSelectCheckboxFilter from '../../components/MultiSelectCheckboxFilter';
import PaginationControls from '../../components/PaginationControls';
import TwoColumnPrintLayout from '../../components/TwoColumnPrintLayout';
import TypeableFilterInput from '../../components/TypeableFilterInput';
import { useAuthSession } from '../../context/AuthContext';
import useDragToScroll from '../../hooks/useDragToScroll';
import {
  fetchCollectors,
  fetchNorthernSamarBarangays,
  fetchNorthernSamarCities,
  fetchTransmittals,
  updateTransmittal
} from '../../services/api';
import {
  buildFeedbackModalState,
  createEmptyFeedbackModalState
} from '../../utils/feedbackModal';
import {
  buildEditModalSections,
  editModalSectionKeys
} from '../../utils/editModalLayout';
import { formatBorrowerAccountDisplay } from '../../utils/borrowerAccountDisplay.js';
import {
  getInitialPersistedPageState,
  savePersistedPageState
} from '../../utils/persistedPageState';
import { composeStructuredAddress } from '../../utils/structuredAddress.js';
import { applySuperAdminDayCountEdit } from '../../utils/superAdminDayCount.js';
import { getRecordsEditPermissions } from '../../utils/records/recordsEditPermissions.js';
import { getTransmittalDayCountDisplayValue } from '../../utils/borrowerEntryState.js';

const panelClass =
  'rounded-[28px] border border-slate-200/80 bg-white/80 p-6 shadow-[0_24px_70px_rgba(148,163,184,0.18)] backdrop-blur-xl';
const inputClass =
  'w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none transition focus:border-emerald-300 focus:ring-4 focus:ring-emerald-100';
const readonlyClass =
  'w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700';
const RECORDS_PAGE_STATE_KEY = 'starlending-records-page-state';

function getBrowserStorage() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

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

function formatAssessment(value) {
  if (!value) {
    return '';
  }

  return value.charAt(0).toUpperCase() + value.slice(1);
}

function formatAccountStatus(value) {
  const normalizedValue = String(value || '').trim().toLowerCase();

  if (!normalizedValue) {
    return '';
  }

  return normalizedValue === 'closed' ? 'Closed' : 'Open';
}

function renderAccountStatus(value) {
  const normalizedValue = String(value || '').trim().toLowerCase();

  if (!normalizedValue) {
    return '';
  }

  const isClosed = normalizedValue === 'closed';

  return (
    <span
      className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${
        isClosed
          ? 'border-rose-200 bg-rose-50 text-rose-700'
          : 'border-emerald-200 bg-emerald-50 text-emerald-700'
      }`}
    >
      {isClosed ? 'Closed' : 'Open'}
    </span>
  );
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
  { key: 'accountStatus', label: 'Account Status', render: renderAccountStatus },
  { key: 'remarks', label: 'Remarks' },
  { key: 'assessment', label: 'Assessment', render: formatAssessment }
];

const printFields = [
  { key: 'tableAddress', label: 'Address' },
  { key: 'tableAccountName', label: 'Account' },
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

const editInitialState = {
  transmittalId: '',
  borrowerName: '',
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
  totalPaidAmount: '',
  collector: '',
  loanBalanceWithInterest: '',
  loanDueDate: '',
  dayCount: '',
  dayCountManuallyEdited: false,
  accountStatus: 'open',
  remarks: '',
  assessment: ''
};

const initialFilters = {
  date: '',
  address: '',
  assessment: '',
  accountStatus: '',
  collector: '',
  remarks: []
};
const BLANK_REMARKS_FILTER_OPTION = 'Blank';

function normalizeTransmittalRecord(record) {
  return {
    ...record,
    tableAccountName: formatBorrowerAccountDisplay(record)
  };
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

function formatPrintBarangayName(value) {
  const normalizedValue = String(value || '').trim();

  if (!normalizedValue) {
    return '';
  }

  const parentheticalMatch = normalizedValue.match(/\(([^)]+)\)/);

  if (parentheticalMatch?.[1]) {
    return `Brgy. ${parentheticalMatch[1].trim().toUpperCase()}`;
  }

  const cleanedValue = normalizedValue
    .replace(/^barangay\s+/i, '')
    .replace(/^brgy\.?\s+/i, '')
    .trim();

  return cleanedValue ? `Brgy. ${cleanedValue}` : '';
}

function formatPrintAddress(record) {
  const addressParts = [
    String(record.street || '').trim(),
    formatPrintBarangayName(record.barangayName)
  ].filter(Boolean);

  if (addressParts.length > 0) {
    return addressParts.join(', ');
  }

  return record.address || '';
}

function renderPrintValue(record, field) {
  if (field.key === 'tableAddress') {
    return record.tableAddress || formatPrintAddress(record);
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

function getPrintCollectorLabel(records) {
  const collectors = [...new Set(records.map((record) => record.collector).filter(Boolean))];

  if (collectors.length === 1) {
    return collectors[0];
  }

  if (collectors.length > 1) {
    return 'Mixed Collectors';
  }

  return 'Not Assigned';
}

function Records() {
  const navigate = useNavigate();
  const { authSession } = useAuthSession();
  const {
    isAdminReadOnly,
    canEditRecordFields,
    canEditSuperAdminFields
  } = getRecordsEditPermissions(authSession?.roleName);
  const [initialPageState] = useState(() =>
    getInitialPersistedPageState(getBrowserStorage(), RECORDS_PAGE_STATE_KEY, initialFilters)
  );
  const [records, setRecords] = useState([]);
  const [cities, setCities] = useState([]);
  const [barangays, setBarangays] = useState([]);
  const [collectors, setCollectors] = useState([]);
  const [status, setStatus] = useState({
    loading: true,
    error: ''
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
  const statusSummary = records.reduce(
    (summary, record) => {
      const normalizedStatus = String(record.accountStatus || '').trim().toLowerCase();

      if (normalizedStatus === 'closed') {
        summary.closed += 1;
      } else {
        summary.open += 1;
      }

      return summary;
    },
    { open: 0, closed: 0 }
  );
  const editModalSections = buildEditModalSections({
    includeCollectionTools: false
  });
  useEffect(() => {
    async function loadPageData() {
      try {
        const [
          recordsResponse,
          citiesResponse,
          collectorsResponse
        ] = await Promise.allSettled([
          fetchTransmittals(),
          fetchNorthernSamarCities(),
          fetchCollectors()
        ]);

        if (recordsResponse.status !== 'fulfilled') {
          throw recordsResponse.reason;
        }

        if (citiesResponse.status !== 'fulfilled') {
          throw citiesResponse.reason;
        }

        if (collectorsResponse.status !== 'fulfilled') {
          throw collectorsResponse.reason;
        }

        setRecords((recordsResponse.value.data || []).map(normalizeTransmittalRecord));
        setCities(citiesResponse.value.data || []);
        setCollectors(collectorsResponse.value.data || []);
        setStatus({
          loading: false,
          error: ''
        });
      } catch {
        setFeedback(
          buildFeedbackModalState(
            'error',
            'We could not load the records page right now. Please refresh and try again.',
            {
              title: 'Records unavailable'
            }
          )
        );
        setStatus({
          loading: false,
          error: 'Unable to load transmittal records right now.'
        });
      }
    }

    loadPageData();
  }, []);

  useEffect(() => {
    savePersistedPageState(getBrowserStorage(), RECORDS_PAGE_STATE_KEY, {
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
      } catch {
        setFeedback({
          type: 'error',
          message: 'Unable to load barangays for the selected municipality.'
        });
      } finally {
        setIsLoadingBarangays(false);
      }
    }

    loadBarangays();
  }, [editForm.citymunCode, editingId]);

  const filteredRecords = records.filter((record) => {
    const normalizedSearch = searchTerm.trim().toLowerCase();
    const searchableText = [
      record.tableAccountName,
      record.tableBorrowerPrintName,
      record.tableBorrowerName,
      record.tableAddress,
      record.accountName,
      record.borrowerPrintName,
      record.borrowerName,
      record.address,
      record.remarks,
      record.assessment,
      formatAccountStatus(record.accountStatus)
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();

    if (normalizedSearch && !searchableText.includes(normalizedSearch)) {
      return false;
    }

    if (!matchesTypedFilter(record.tableLoanStarted, filters.date, formatDate)) {
      return false;
    }

    if (!matchesTypedFilter(record.tableAddress, filters.address)) {
      return false;
    }

    if (!matchesTypedFilter(record.assessment, filters.assessment, formatAssessment)) {
      return false;
    }

    if (!matchesTypedFilter(record.accountStatus, filters.accountStatus, formatAccountStatus)) {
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
      const normalizedRecordRemarks = String(record.remarks || '').trim().toLowerCase();
      const matchesSelectedRemarks = selectedRemarks.some((selectedRemark) => {
        const normalizedSelectedRemark = String(selectedRemark || '')
          .trim()
          .toLowerCase();

        if (normalizedSelectedRemark === BLANK_REMARKS_FILTER_OPTION.toLowerCase()) {
          return normalizedRecordRemarks === '';
        }

        return normalizedRecordRemarks === normalizedSelectedRemark;
      });

      if (!matchesSelectedRemarks) {
        return false;
      }
    }

    return true;
  });

  const suspendedCollectorAliases = [
    ...new Set(
      records
        .map((record) => String(record.collector || '').trim())
        .filter((collectorName) =>
          isSuspendedCollectorAlias(
            collectorName,
            new Set(collectors.map((collector) => String(collector.fullName || '').trim()))
          )
        )
    )
  ].sort();

  const sortedRecords = [...filteredRecords].sort((left, right) => {
    if (sortOrder === 'name-asc') {
      const leftName = String(
        left.tableAccountName ||
          left.tableBorrowerPrintName ||
          left.tableBorrowerName ||
          left.accountName ||
          left.borrowerPrintName ||
          left.borrowerName ||
          ''
      ).toLowerCase();
      const rightName = String(
        right.tableAccountName ||
          right.tableBorrowerPrintName ||
          right.tableBorrowerName ||
          right.accountName ||
          right.borrowerPrintName ||
          right.borrowerName ||
          ''
      ).toLowerCase();

      return leftName.localeCompare(rightName, undefined, {
        sensitivity: 'base'
      });
    }

    const leftDate = new Date(
      left.tableLoanStarted || left.loanStarted || left.createdAt || 0
    ).getTime();
    const rightDate = new Date(
      right.tableLoanStarted || right.loanStarted || right.createdAt || 0
    ).getTime();

    if (sortOrder === 'date-asc') {
      return leftDate - rightDate;
    }

    return rightDate - leftDate;
  });

  const collectorDropdownOptions = [
    ...new Set([
      ...collectors.map((collector) => collector.fullName).filter(Boolean),
      ...suspendedCollectorAliases
    ])
  ].sort();
  const editCollectorDropdownOptions = [
    ...new Set(
      collectors
        .filter((collector) => !collector.isTerminated)
        .map((collector) => collector.fullName)
        .filter(Boolean)
    )
  ].sort();

  const recordsEditSectionContent = {
    [editModalSectionKeys.basic]: (
      <div className="grid gap-4 md:grid-cols-2">
        <label className="grid gap-2 text-sm font-medium text-slate-700">
          <span>Name</span>
          <input
            className={canEditSuperAdminFields ? inputClass : readonlyClass}
            type="text"
            name="borrowerName"
            value={editForm.borrowerName}
            onChange={canEditSuperAdminFields ? handleEditChange : undefined}
            readOnly={!canEditSuperAdminFields}
          />
        </label>

        <label className="grid gap-2 text-sm font-medium text-slate-700">
          <span>St.</span>
          <input
            className={canEditRecordFields ? inputClass : readonlyClass}
            name="street"
            type="text"
            value={editForm.street}
            onChange={canEditRecordFields ? handleEditChange : undefined}
            readOnly={!canEditRecordFields}
            placeholder="Enter street"
          />
        </label>

        <label className="grid gap-2 text-sm font-medium text-slate-700">
          <span>City or Municipality</span>
          <select
            className={canEditRecordFields ? inputClass : readonlyClass}
            name="citymunCode"
            value={editForm.citymunCode}
            onChange={canEditRecordFields ? handleEditChange : undefined}
            disabled={!canEditRecordFields}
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
            className={canEditRecordFields ? inputClass : readonlyClass}
            name="barangayCode"
            value={editForm.barangayCode}
            onChange={canEditRecordFields ? handleEditChange : undefined}
            disabled={!canEditRecordFields || !editForm.citymunCode || isLoadingBarangays}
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
            className={canEditSuperAdminFields ? inputClass : readonlyClass}
            name="loanStarted"
            type={canEditSuperAdminFields ? 'date' : 'text'}
            value={editForm.loanStarted}
            onChange={canEditSuperAdminFields ? handleEditChange : undefined}
            readOnly={!canEditSuperAdminFields}
          />
        </label>

        <label className="grid gap-2 text-sm font-medium text-slate-700">
          <span>Loan Due Date</span>
          <input
            className={canEditSuperAdminFields ? inputClass : readonlyClass}
            name="loanDueDate"
            type={canEditSuperAdminFields ? 'date' : 'text'}
            value={editForm.loanDueDate}
            onChange={canEditSuperAdminFields ? handleEditChange : undefined}
            readOnly={!canEditSuperAdminFields}
          />
        </label>

        <label className="grid gap-2 text-sm font-medium text-slate-700">
          <span>Day&apos;s Count</span>
          <input
            className={canEditSuperAdminFields ? `${inputClass} no-spinner` : readonlyClass}
            name="dayCount"
            type={canEditSuperAdminFields ? 'number' : 'text'}
            value={editForm.dayCount}
            min={canEditSuperAdminFields ? '0' : undefined}
            step={canEditSuperAdminFields ? '1' : undefined}
            onChange={canEditSuperAdminFields ? handleEditChange : undefined}
            readOnly={!canEditSuperAdminFields}
          />
        </label>

        <label className="grid gap-2 text-sm font-medium text-slate-700">
          <span>Amount Loan</span>
          <input
            className={canEditSuperAdminFields ? `${inputClass} no-spinner` : readonlyClass}
            name="amountLoan"
            type={canEditSuperAdminFields ? 'number' : 'text'}
            value={editForm.amountLoan}
            min={canEditSuperAdminFields ? '0' : undefined}
            step={canEditSuperAdminFields ? '0.01' : undefined}
            onChange={canEditSuperAdminFields ? handleEditChange : undefined}
            readOnly={!canEditSuperAdminFields}
          />
        </label>

        <label className="grid gap-2 text-sm font-medium text-slate-700">
          <span>Fixed Daily Amount</span>
          <input
            className={canEditRecordFields ? `${inputClass} no-spinner` : readonlyClass}
            name="fixedDailyAmount"
            type={canEditRecordFields ? 'number' : 'text'}
            min={canEditRecordFields ? '0' : undefined}
            step={canEditRecordFields ? '0.01' : undefined}
            value={editForm.fixedDailyAmount}
            onChange={canEditRecordFields ? handleEditChange : undefined}
            readOnly={!canEditRecordFields}
            autoFocus={canEditRecordFields}
          />
        </label>

        <label className="grid gap-2 text-sm font-medium text-slate-700">
          <span>Loan Balance With Interest</span>
          <input
            className={canEditRecordFields ? `${inputClass} no-spinner` : readonlyClass}
            name="loanBalanceWithInterest"
            type={canEditRecordFields ? 'number' : 'text'}
            min={canEditRecordFields ? '0' : undefined}
            step={canEditRecordFields ? '0.01' : undefined}
            value={editForm.loanBalanceWithInterest}
            onChange={canEditRecordFields ? handleEditChange : undefined}
            readOnly={!canEditRecordFields}
          />
        </label>
        <label className="grid gap-2 text-sm font-medium text-slate-700">
          <span>Total Paid Amount</span>
          <input
            className={canEditRecordFields ? `${inputClass} no-spinner` : readonlyClass}
            name="totalPaidAmount"
            type={canEditRecordFields ? 'number' : 'text'}
            min={canEditRecordFields ? '0' : undefined}
            step={canEditRecordFields ? '0.01' : undefined}
            value={editForm.totalPaidAmount}
            onChange={canEditRecordFields ? handleEditChange : undefined}
            readOnly={!canEditRecordFields}
          />
        </label>

        <label className="grid gap-2 text-sm font-medium text-slate-700">
          <span>Collector</span>
          <select
            className={canEditRecordFields ? inputClass : readonlyClass}
            name="collector"
            value={editForm.collector}
            onChange={canEditRecordFields ? handleEditChange : undefined}
            disabled={!canEditRecordFields}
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
          <span>Account Status</span>
          <select
            className={canEditRecordFields ? inputClass : readonlyClass}
            name="accountStatus"
            value={editForm.accountStatus}
            onChange={canEditRecordFields ? handleEditChange : undefined}
            disabled={!canEditRecordFields}
          >
            <option value="open">Open</option>
            <option value="closed">Closed</option>
          </select>
        </label>

        <label className="grid gap-2 text-sm font-medium text-slate-700">
          <span>Assessment</span>
          <select
            className={canEditRecordFields ? inputClass : readonlyClass}
            name="assessment"
            value={editForm.assessment}
            onChange={canEditRecordFields ? handleEditChange : undefined}
            disabled={!canEditRecordFields}
          >
            <option value="">Select assessment</option>
            <option value="inactive">Inactive</option>
            <option value="active">Active</option>
          </select>
        </label>

        <label className="grid gap-2 text-sm font-medium text-slate-700 md:col-span-2">
          <span>Remarks</span>
          <textarea
            className={`${canEditRecordFields ? inputClass : readonlyClass} min-h-24 resize-y`}
            name="remarks"
            value={editForm.remarks}
            onChange={canEditRecordFields ? handleEditChange : undefined}
            readOnly={!canEditRecordFields}
            placeholder="Optional remarks"
          />
        </label>
      </div>
    )
  };

  const filterOptions = {
    date: [...new Set(records.map((record) => record.tableLoanStarted).filter(Boolean))].sort(),
    address: [...new Set(records.map((record) => record.tableAddress).filter(Boolean))].sort(),
    assessment: [
      ...new Set(records.map((record) => record.assessment).filter(Boolean))
    ].sort(),
    accountStatus: [
      ...new Set(records.map((record) => record.accountStatus).filter(Boolean))
    ].sort(),
    collector: collectorDropdownOptions,
    remarks: [
      ...(records.some((record) => !String(record.remarks || '').trim())
        ? [BLANK_REMARKS_FILTER_OPTION]
        : []),
      ...new Set(records.map((record) => record.remarks).filter(Boolean))
    ].sort((left, right) => {
      if (left === BLANK_REMARKS_FILTER_OPTION) {
        return -1;
      }

      if (right === BLANK_REMARKS_FILTER_OPTION) {
        return 1;
      }

      return String(left).localeCompare(String(right));
    })
  };

  const tablePageSize = 10;
  const totalPages = Math.max(1, Math.ceil(sortedRecords.length / tablePageSize));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const paginatedRecords = sortedRecords.slice(
    (safeCurrentPage - 1) * tablePageSize,
    safeCurrentPage * tablePageSize
  );
  const filteredAccountCount = sortedRecords.length;
  const printCollectorLabel = getPrintCollectorLabel(sortedRecords);

  useEffect(() => {
    setCurrentPage(1);
  }, [
    searchTerm,
    filters.date,
    filters.address,
    filters.assessment,
    filters.accountStatus,
    filters.collector,
    filters.remarks,
    sortOrder
  ]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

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

  function handlePrint() {
    setPrintRecords(sortedRecords);
  }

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

  function handleEditStart(record) {
    setEditingId(String(record.transmittalId));
    setEditForm({
      transmittalId: String(record.transmittalId),
      borrowerName: record.borrowerName || record.borrowerPrintName || '',
      street: record.street || '',
      address: record.address || '',
      citymunCode: record.citymunCode || '',
      citymunName: record.citymunName || '',
      barangayCode: record.barangayCode || '',
      barangayName: record.barangayName || '',
      loanStarted: record.loanStarted || '',
      amountLoan: record.amountLoan ?? '',
      fixedDailyAmount: record.fixedDailyAmount ?? '',
      dailyCollectedAmount: record.dailyCollectedAmount ?? '',
      totalPaidAmount: record.totalPaidAmount ?? '',
      collector: record.collector || '',
      loanBalanceWithInterest: record.loanBalanceWithInterest ?? '',
      loanDueDate: record.loanDueDate || '',
      dayCount: record.dayCount ?? '',
      dayCountManuallyEdited: false,
      accountStatus: record.accountStatus || 'open',
      remarks: record.remarks || '',
      assessment: record.assessment || ''
    });
    setFeedback({
      type: '',
      message: ''
    });
  }

  function handleEditCancel() {
    setEditingId('');
    setEditForm(editInitialState);
    setBarangays([]);
  }

  function handleEditChange(event) {
    if (!canEditRecordFields) {
      return;
    }

    const { name, value } = event.target;

    if (name === 'borrowerName' && canEditSuperAdminFields) {
      setEditForm((current) => ({
        ...current,
        borrowerName: value
      }));

      return;
    }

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

    if (canEditSuperAdminFields && ['loanStarted', 'loanDueDate', 'dayCount'].includes(name)) {
      setEditForm((current) => applySuperAdminDayCountEdit(current, { name, value }));
      return;
    }

    if (name === 'amountLoan' && canEditSuperAdminFields) {
      setEditForm((current) => ({
        ...current,
        amountLoan: value
      }));

      return;
    }

    setEditForm((current) => ({
      ...current,
      [name]: value
    }));
  }

  async function handleEditSave() {
    if (!canEditRecordFields) {
      return;
    }

    setIsUpdating(true);
    setFeedback({
      type: '',
      message: ''
    });

    try {
      const response = await updateTransmittal(editForm.transmittalId, {
        allowFullEdit: canEditSuperAdminFields,
        borrowerName: editForm.borrowerName,
        loanStarted: editForm.loanStarted,
        amountLoan: editForm.amountLoan,
        loanDueDate: editForm.loanDueDate,
        dayCount: editForm.dayCount,
        fixedDailyAmount: editForm.fixedDailyAmount,
        dailyCollectedAmount: editForm.dailyCollectedAmount,
        totalPaidAmount: editForm.totalPaidAmount,
        collector: editForm.collector,
        street: editForm.street,
        loanBalanceWithInterest: editForm.loanBalanceWithInterest,
        remarks: editForm.remarks,
        assessment: editForm.assessment,
        accountStatus: editForm.accountStatus,
        citymunCode: editForm.citymunCode,
        citymunName: editForm.citymunName,
        barangayCode: editForm.barangayCode,
        barangayName: editForm.barangayName
      });

      setRecords((current) =>
        current.map((record) =>
          String(record.transmittalId) === String(editForm.transmittalId)
            ? normalizeTransmittalRecord(response.data)
            : record
        )
      );
      setEditingId('');
      setEditForm(editInitialState);
      setBarangays([]);
      setFeedback({
        type: 'success',
        message: 'Transmittal updated successfully.'
      });
    } catch (error) {
      setFeedback({
        type: 'error',
        message: error.message || 'Unable to update transmittal record.'
      });
    } finally {
      setIsUpdating(false);
    }
  }

  return (
    <section className="grid min-w-0 max-w-full gap-5 overflow-x-hidden">
      <div className="flex flex-wrap items-start justify-between gap-3">
          {/* <div className="text-left">
            <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-emerald-600">
              Live Records
            </p>
            <p className="mt-1 text-xs font-medium text-slate-500">
              Account Count: {records.length}
            </p>
            <p className="mt-1 text-xs font-medium text-slate-500">
              Filtered Count: {filteredAccountCount}
            </p>
            <p className="mt-1 text-xs font-medium text-slate-500">
              Open: {statusSummary.open} | Closed: {statusSummary.closed}
            </p>
          </div> */}
        <div className="ml-auto flex flex-wrap justify-end gap-3">
            <button
              type="button"
              className="rounded-full bg-gradient-to-r from-emerald-500 to-emerald-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:from-emerald-600 hover:to-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
              onClick={handlePrint}
              disabled={status.loading || sortedRecords.length === 0}
            >
              Print Records
            </button>
        </div>
      </div>

      <div className={`${panelClass} screen-only grid min-h-0 max-w-full min-w-0 gap-4 overflow-visible`}>
        <div className="mb-5 relative z-20 grid gap-4 overflow-visible lg:grid-cols-[minmax(0,1.6fr)_repeat(6,minmax(160px,1fr))_auto]">
          <label className="grid gap-2 text-sm font-medium text-slate-700">
            <span>Search</span>
            <input
              className={inputClass}
              type="search"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="Search account, name, address, assessment, status"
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
            listId="records-filter-date-options"
          />

          <TypeableFilterInput
            label="Address"
            name="address"
            value={filters.address}
            onChange={handleFilterChange}
            options={filterOptions.address}
            placeholder="Type or choose an address"
            listId="records-filter-address-options"
          />

          <TypeableFilterInput
            label="Assessment"
            name="assessment"
            value={filters.assessment}
            onChange={handleFilterChange}
            options={filterOptions.assessment.map((assessment) => ({
              value: assessment,
              label: formatAssessment(assessment)
            }))}
            placeholder="Type or choose assessment"
            listId="records-filter-assessment-options"
          />

          <TypeableFilterInput
            label="Account Status"
            name="accountStatus"
            value={filters.accountStatus}
            onChange={handleFilterChange}
            options={filterOptions.accountStatus.map((accountStatus) => ({
              value: accountStatus,
              label: formatAccountStatus(accountStatus)
            }))}
            placeholder="Type or choose status"
            listId="records-filter-status-options"
          />

          <TypeableFilterInput
            label="Collector"
            name="collector"
            value={filters.collector}
            onChange={handleFilterChange}
            options={filterOptions.collector}
            placeholder="Type or choose collector"
            listId="records-filter-collector-options"
          />

          <MultiSelectCheckboxFilter
            label="Remarks"
            name="remarks"
            value={filters.remarks}
            onChange={handleFilterChange}
            options={filterOptions.remarks}
            placeholder="Choose remarks"
          />
          <div className="flex items-end justify-end">
          <ConfirmActionButton
            label="Clear Filters"
            confirmLabel="Confirm Clear"
            title="Clear the current filters?"
            message="This will reset the search and filter selections. The records themselves will stay unchanged."
            className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
            onConfirm={handleClearFilters}
          />
          </div>
        </div>

        {status.loading ? <p className="text-slate-600">Loading transmittal records...</p> : null}
        {!status.loading && !status.error && sortedRecords.length === 0 ? (
          <p className="text-slate-600">No transmittal records match the current filters.</p>
        ) : null}
        {!status.loading && !status.error && sortedRecords.length > 0 ? (
          <div
            ref={tableScrollRef}
            className="w-full max-w-full min-w-0 overflow-x-auto overscroll-x-contain cursor-grab active:cursor-grabbing"
          >
            <table className="w-[2080px] min-w-[2080px] border-collapse">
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
                        className="cursor-pointer border-b border-slate-200 px-4 py-3 align-top text-sm text-slate-700"
                        onClick={() => handleEditStart(record)}
                        title="Click to open this record"
                      >
                        {renderValue(record, column)}
                      </td>
                    ))}
                    <td className="border-b border-slate-200 px-4 py-3 align-top text-sm text-slate-700">
                      <ConfirmActionButton
                        label="Edit"
                        confirmLabel="Open Edit"
                        title="Open this transmittal for editing?"
                        message="This will open the selected record in the edit modal so you can update the allowed fields."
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
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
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
                  <option value="date-desc">Date Released: Newest First</option>
                  <option value="date-asc">Date Released: Oldest First</option>
                  <option value="name-asc">Account: A-Z</option>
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
      </div>

      {editingId ? (
        <EditRecordModal
          onRequestClose={handleEditCancel}
          disableCloseButton={isUpdating}
          eyebrow="Edit Transmittal"
          title="Update the current transmittal record"
          description={
            !canEditRecordFields
              ? 'This account can view every field below, but records cannot be edited here.'
              : canEditSuperAdminFields
              ? 'Super admins can edit every field below. Leaving the loan name, dates, or amount blank keeps the current saved value.'
              : 'Only the editable fields below will be saved.'
          }
          headerAction={
            <button
              type="button"
              className="rounded-full border border-sky-200 bg-sky-50 px-5 py-2.5 text-sm font-semibold text-sky-700 transition hover:bg-sky-100"
              onClick={() =>
                navigate(`/statement-of-clients-payment/${editForm.transmittalId}`, {
                  state: { from: '/transmittal-records' }
                })
              }
            >
              View Statement
            </button>
          }
          sections={editModalSections}
          sectionContent={recordsEditSectionContent}
          footerContent={
            !canEditRecordFields ? (
              <button
                type="button"
                className="rounded-full border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
                onClick={handleEditCancel}
              >
                Close
              </button>
            ) : (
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
                  message={
                    canEditSuperAdminFields
                      ? 'Please confirm the borrower name, loan dates, amount, collector, amounts, address, account status, remarks, and assessment before saving.'
                      : 'Please confirm the updated collector, amounts, address, account status, remarks, and assessment before saving.'
                  }
                  className="rounded-full bg-gradient-to-r from-emerald-500 to-emerald-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:from-emerald-600 hover:to-emerald-700 disabled:cursor-progress disabled:opacity-70"
                  onConfirm={handleEditSave}
                  disabled={isUpdating}
                  isPending={isUpdating}
                />
              </>
            )
          }
        />
      ) : null}

      <TwoColumnPrintLayout
        title="Daily Transmittal"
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

export default Records;
