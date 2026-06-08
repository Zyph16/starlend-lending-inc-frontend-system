import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import ConfirmActionButton from '../../components/ConfirmActionButton';
import FeedbackModal from '../../components/FeedbackModal';
import ScreenModal from '../../components/ScreenModal';
import StatementPrintLayout from '../../components/StatementPrintLayout';
import { useAuthSession } from '../../context/AuthContext';
import useDragToScroll from '../../hooks/useDragToScroll';
import {
  activateStatementSheet,
  completeDelinquentTask,
  createStatementSheet,
  deleteStatementSheet,
  fetchDelinquentTask,
  fetchStatementOfClientsPayment,
  updateStatementSheet
} from '../../services/api';
import {
  ADD_NEW_ACCOUNT_REMARK_OPTIONS,
  getDerivedDayCountDisplayValue
} from '../../utils/borrowerEntryState';
import {
  buildFeedbackModalState,
  createEmptyFeedbackModalState
} from '../../utils/feedbackModal';
import {
  describeStatementReturnAction,
  resolveBackNavigation
} from '../../utils/statements/backNavigation';
import { getStatementDateDisplay } from '../../utils/statements/statementDateDisplay';
import {
  DELINQUENT_STATEMENT_COLORS,
  getStatementPrimaryAmountDisplay,
  isDelinquentStatement
} from '../../utils/statements/delinquentStatementDisplay';
import { sortLoanStatementsByLoanStartDate } from '../../utils/statements/loanStatementOrdering';

const days = Array.from({ length: 31 }, (_, index) => index + 1);
const customRemarkOptionValue = '__CUSTOM__';
const restructureLabelOptions = ['1ST RESTRUCTURED', '2ND RESTRUCTURED'];
const statementCreationModes = {
  new_release: {
    buttonLabel: 'New Release',
    modalTitle: 'Create New Release',
    modalDescription: 'Create a new Active statement sheet for this borrower.',
    sheetName: 'Active'
  },
  restructure: {
    buttonLabel: 'Restructure',
    modalTitle: 'Create Restructure Sheet',
    modalDescription: 'Create a new Delinquent statement sheet for this borrower.',
    sheetName: 'Delinquent'
  }
};
const statementSheetModalModes = {
  create: {
    modalTitle: (creationMode) => statementCreationModes[creationMode]?.modalTitle || 'Create Statement Sheet',
    modalDescription: (creationMode) =>
      statementCreationModes[creationMode]?.modalDescription || 'Create another loan statement for this borrower.',
    confirmLabel: 'Save Sheet',
    pendingLabel: 'Saving Sheet...',
    title: 'Statement Sheet',
    actionLabel: 'Save Sheet'
  },
  edit: {
    modalTitle: () => 'Edit Statement Sheet',
    modalDescription: () => 'Update the selected loan statement sheet.',
    confirmLabel: 'Save Changes',
    pendingLabel: 'Saving Changes...',
    title: 'Edit Statement Sheet',
    actionLabel: 'Save Changes'
  }
};

const panelClass =
  'rounded-[28px] border border-slate-200 bg-white p-6 shadow-[0_24px_64px_rgba(15,23,42,0.07)]';
const inputClass =
  'w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-emerald-300 focus:ring-4 focus:ring-emerald-100';
const textareaClass =
  'w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-emerald-300 focus:ring-4 focus:ring-emerald-100';

function formatCurrency(value) {
  const amount = Number(value);

  if (!Number.isFinite(amount)) {
    return 'PHP 0.00';
  }

  return new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP'
  }).format(amount);
}

function formatDate(value, options = {}) {
  if (!value) {
    return '-';
  }

  const parsedDate = parseDateValue(value);

  if (!parsedDate) {
    return value;
  }

  return new Intl.DateTimeFormat('en-PH', {
    year: 'numeric',
    month: options.compact ? 'short' : 'long',
    day: 'numeric'
  }).format(parsedDate);
}

function parseDateValue(value) {
  if (!value) {
    return null;
  }

  const normalizedValue = String(value).trim();
  const dateMatch = normalizedValue.match(/^(\d{4})-(\d{2})-(\d{2})$/);

  if (dateMatch) {
    const [, year, month, day] = dateMatch;
    return new Date(Number(year), Number(month) - 1, Number(day));
  }

  const fallbackDate = new Date(normalizedValue);

  if (Number.isNaN(fallbackDate.getTime())) {
    return null;
  }

  return fallbackDate;
}

function buildDateKey(year, monthIndex, day) {
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function formatAssessment(value) {
  const normalizedValue = String(value || '').trim();

  if (!normalizedValue) {
    return '-';
  }

  return normalizedValue.charAt(0).toUpperCase() + normalizedValue.slice(1);
}

function formatPrintAmount(value) {
  const amount = Number(value);

  if (!Number.isFinite(amount) || amount === 0) {
    return '';
  }

  return new Intl.NumberFormat('en-PH', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
  }).format(amount);
}

function formatCoMakers(value) {
  if (!Array.isArray(value) || value.length === 0) {
    return '-';
  }

  return value.filter(Boolean).join(', ');
}

function formatInputDate(value) {
  const parsedDate = parseDateValue(value);

  if (!parsedDate) {
    return '';
  }

  const year = parsedDate.getFullYear();
  const month = String(parsedDate.getMonth() + 1).padStart(2, '0');
  const day = String(parsedDate.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

function stringifyInputValue(value) {
  if (value === null || value === undefined) {
    return '';
  }

  return String(value);
}

function stringifyList(value) {
  if (!Array.isArray(value) || value.length === 0) {
    return '';
  }

  return value.filter(Boolean).join(', ');
}

function parseListInput(value) {
  return String(value || '')
    .split(/[\n,]/)
    .map((entry) => entry.trim())
    .filter(Boolean);
}

function calculateAutoTotalBalanceInput(baseAmount, totalPayment) {
  const base = Number(baseAmount);
  const paid = Number(totalPayment || 0);

  if (!Number.isFinite(base)) {
    return '';
  }

  return String(Number((base - (Number.isFinite(paid) ? paid : 0)).toFixed(2)));
}

function getLoanStatementLabel(loanStatement, index) {
  if (loanStatement?.sheetName) {
    return loanStatement.sheetName;
  }

  return `Sheet ${index + 1}`;
}

function getRestructureLabel(loanStatement = {}) {
  const sheetName = String(loanStatement?.sheetName || '').trim();
  const isGenericDelinquentSheet = sheetName.toLowerCase().includes('delinquent');

  return (
    String(loanStatement?.restructureLabel || '').trim() ||
    (isGenericDelinquentSheet ? '' : sheetName) ||
    '1ST RESTRUCTURED'
  );
}

function buildRemarkOptions(values = []) {
  const options = ADD_NEW_ACCOUNT_REMARK_OPTIONS.map((option) => ({
    value: option.value === 'BLANK' ? '' : option.value,
    label: option.label
  }));
  const existingValues = new Set(options.map((option) => option.value));

  values
    .map((value) => String(value || '').trim())
    .filter(Boolean)
    .forEach((value) => {
      if (!existingValues.has(value)) {
        options.push({
          value,
          label: value
        });
        existingValues.add(value);
      }
    });

  options.push({
    value: customRemarkOptionValue,
    label: 'CUSTOM'
  });

  return options;
}

function buildRemarkSelectionState(remarkValue, remarkOptions) {
  const normalizedRemark = String(remarkValue || '').trim();
  const hasExactOption = remarkOptions.some(
    (option) =>
      option.value !== customRemarkOptionValue && option.value === normalizedRemark
  );

  if (!normalizedRemark) {
    return {
      remarks: '',
      remarksOption: '',
      customRemarks: ''
    };
  }

  if (hasExactOption) {
    return {
      remarks: normalizedRemark,
      remarksOption: normalizedRemark,
      customRemarks: ''
    };
  }

  return {
    remarks: normalizedRemark,
    remarksOption: customRemarkOptionValue,
    customRemarks: normalizedRemark
  };
}

function getSheetNameForCreationMode(creationMode) {
  return statementCreationModes[creationMode]?.sheetName || 'Active';
}

function buildSheetModalFormState({
  creationMode = 'new_release',
  sourceStatement = null,
  fallbackStatement = null,
  sheetName = ''
}) {
  const activeStatement = sourceStatement || fallbackStatement || {};
  const defaultRemarks =
    String(activeStatement?.remarks ?? fallbackStatement?.remarks ?? '').trim() ||
    (creationMode === 'restructure' ? 'RES' : '');

  return {
    creationMode,
    sheetName: sheetName || getSheetNameForCreationMode(creationMode),
    restructureLabel: stringifyInputValue(
      creationMode === 'restructure' ? getRestructureLabel(activeStatement) : ''
    ),
    accountName: stringifyInputValue(
      activeStatement?.accountName ?? fallbackStatement?.accountName ?? ''
    ),
    clientName: stringifyInputValue(
      activeStatement?.clientName ??
        fallbackStatement?.partnerName ??
        fallbackStatement?.borrowerPrintName ??
        fallbackStatement?.borrowerName ??
        ''
    ),
    loanAmount: stringifyInputValue(
      activeStatement?.loanAmount ?? fallbackStatement?.amountLoan ?? ''
    ),
    dailyPayment: stringifyInputValue(
      activeStatement?.dailyPayment ?? fallbackStatement?.fixedDailyAmount ?? ''
    ),
    loanStarted: formatInputDate(
      activeStatement?.loanStarted ??
        activeStatement?.dateRestructured ??
        fallbackStatement?.loanStarted ??
        fallbackStatement?.loanDueDate ??
        ''
    ),
    loanDueDate: formatInputDate(
      activeStatement?.loanDueDate ?? fallbackStatement?.loanDueDate ?? ''
    ),
    totalPayment: stringifyInputValue(
      activeStatement?.totalPayment ?? fallbackStatement?.totalPaidAmount ?? ''
    ),
    totalBalance: stringifyInputValue(
      activeStatement?.totalBalance ?? fallbackStatement?.loanBalanceWithInterest ?? ''
    ),
    collector: stringifyInputValue(
      activeStatement?.collector ?? fallbackStatement?.collector ?? ''
    ),
    remarks: defaultRemarks,
    remarksOption: '',
    customRemarks: '',
    address: stringifyInputValue(activeStatement?.address ?? fallbackStatement?.address ?? ''),
    coMakersText: stringifyList(
      Array.isArray(activeStatement?.coMakers)
        ? activeStatement.coMakers
        : fallbackStatement?.coMakers
    ),
    preparedByText: stringifyList(
      Array.isArray(activeStatement?.preparedBy)
        ? activeStatement.preparedBy
        : fallbackStatement?.preparedBy
    ),
    checkedByText: stringifyList(
      Array.isArray(activeStatement?.checkedBy)
        ? activeStatement.checkedBy
        : fallbackStatement?.checkedBy
    ),
    approvedByText: stringifyList(
      Array.isArray(activeStatement?.approvedBy)
        ? activeStatement.approvedBy
        : fallbackStatement?.approvedBy
    )
  };
}

function buildFallbackLoanStatement(statement) {
  if (!statement) {
    return null;
  }

  return {
    loanStatementId: `current-${statement.transmittalId}`,
    sheetName: 'Current Statement',
    sheetIndex: 0,
    isLatest: true,
    accountName: statement.accountName || '',
    clientName: statement.partnerName || statement.borrowerPrintName || statement.borrowerName || '',
    loanAmount: statement.amountLoan,
    dailyPayment: statement.fixedDailyAmount,
    loanStarted: statement.loanStarted || '',
    loanDueDate: statement.loanDueDate || '',
    totalPayment: statement.totalPaidAmount,
    totalBalance: statement.loanBalanceWithInterest,
    collector: statement.collector || '',
    remarks: statement.remarks || '',
    address: statement.address || '',
    coMakers: statement.coMakers || [],
    preparedBy: [],
    checkedBy: [],
    approvedBy: [],
    calendarYear: null,
    createdAt: statement.createdAt || '',
    updatedAt: statement.updatedAt || '',
    payments: statement.payments || []
  };
}

function isPaymentWithinStatementWindow(paymentDate, loanStatement) {
  const parsedPaymentDate = parseDateValue(paymentDate);

  if (!parsedPaymentDate || !loanStatement) {
    return false;
  }

  const releaseDate = parseDateValue(loanStatement.loanStarted);
  const dueDate = parseDateValue(loanStatement.loanDueDate);

  if (releaseDate && parsedPaymentDate.getTime() < releaseDate.getTime()) {
    return false;
  }

  if (dueDate && parsedPaymentDate.getTime() > dueDate.getTime()) {
    return false;
  }

  if (loanStatement.calendarYear && parsedPaymentDate.getFullYear() !== Number(loanStatement.calendarYear)) {
    return false;
  }

  return true;
}

function mergeStatementPayments(loanStatement, livePayments = []) {
  const mergedPayments = new Map(
    (loanStatement?.payments || []).map((entry) => [entry.paymentDate, entry])
  );

  if (!loanStatement?.isLatest) {
    return [...mergedPayments.values()].sort((left, right) =>
      left.paymentDate.localeCompare(right.paymentDate)
    );
  }

  livePayments
    .filter((entry) => isPaymentWithinStatementWindow(entry.paymentDate, loanStatement))
    .forEach((entry) => {
      mergedPayments.set(entry.paymentDate, entry);
    });

  return [...mergedPayments.values()].sort((left, right) =>
    left.paymentDate.localeCompare(right.paymentDate)
  );
}

function getStatementYear(statement) {
  const calendarYear = Number(statement?.calendarYear);
  if (Number.isFinite(calendarYear) && calendarYear > 0) {
    return calendarYear;
  }

  const paymentYears = (statement?.payments || [])
    .map((entry) => parseDateValue(entry.paymentDate))
    .filter(Boolean)
    .map((entry) => entry.getFullYear())
    .sort((left, right) => left - right);

  if (paymentYears.length > 0) {
    return paymentYears[paymentYears.length - 1];
  }

  const dueDate = parseDateValue(statement?.loanDueDate);
  if (dueDate) {
    return dueDate.getFullYear();
  }

  const releaseDate = parseDateValue(statement?.loanStarted);
  if (releaseDate) {
    return releaseDate.getFullYear();
  }

  return new Date().getFullYear();
}

function getMonthRange(statement) {
  const anchorDates = [
    statement?.loanStarted,
    statement?.loanDueDate,
    ...(statement?.payments || []).map((entry) => entry.paymentDate)
  ]
    .map(parseDateValue)
    .filter(Boolean)
    .sort((left, right) => left.getTime() - right.getTime());

  if (anchorDates.length === 0) {
    const today = new Date();
    return Array.from({ length: 12 }, (_, monthIndex) => ({
      key: `${today.getFullYear()}-${monthIndex}`,
      year: today.getFullYear(),
      monthIndex
    }));
  }

  const startYear = anchorDates[0].getFullYear();
  const endYear = anchorDates[anchorDates.length - 1].getFullYear();
  const rows = [];

  for (let year = startYear; year <= endYear; year += 1) {
    for (let monthIndex = 0; monthIndex < 12; monthIndex += 1) {
      rows.push({
        key: `${year}-${monthIndex}`,
        year,
        monthIndex
      });
    }
  }

  return rows;
}

function getPreferredStatementYear(statement, payments = [], availableYears = []) {
  const normalizedYears = [...new Set(availableYears.map((year) => Number(year)).filter(Number.isFinite))]
    .sort((left, right) => left - right);

  const paymentYears = payments
    .map((entry) => parseDateValue(entry.paymentDate))
    .filter(Boolean)
    .map((entry) => entry.getFullYear())
    .filter((year) => normalizedYears.includes(year));

  if (paymentYears.length > 0) {
    return String(paymentYears[paymentYears.length - 1]);
  }

  const dueDateYear = parseDateValue(statement?.loanDueDate)?.getFullYear();
  if (Number.isFinite(dueDateYear) && normalizedYears.includes(dueDateYear)) {
    return String(dueDateYear);
  }

  const releaseDateYear = parseDateValue(statement?.loanStarted)?.getFullYear();
  if (Number.isFinite(releaseDateYear) && normalizedYears.includes(releaseDateYear)) {
    return String(releaseDateYear);
  }

  const calendarYear = Number(statement?.calendarYear);
  if (Number.isFinite(calendarYear) && normalizedYears.includes(calendarYear)) {
    return String(calendarYear);
  }

  if (normalizedYears.length > 0) {
    return String(normalizedYears[normalizedYears.length - 1]);
  }

  return String(new Date().getFullYear());
}

function getCellTone({ hasPayment, isReleaseDate, isDueDate }) {
  if (hasPayment) {
    return 'border-emerald-200 bg-emerald-50/90';
  }

  if (isDueDate) {
    return 'border-amber-200 bg-amber-50/90';
  }

  if (isReleaseDate) {
    return 'border-sky-200 bg-sky-50/90';
  }

  return 'bg-white';
}

function StatementOfClientsPayment({ mode = 'main', delinquentTaskId = '' }) {
  const { transmittalId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { isMainEncoder, isSuperAdmin } = useAuthSession();
  const isDelinquentMode = mode === 'delinquent';
  const [statement, setStatement] = useState(null);
  const [delinquentTask, setDelinquentTask] = useState(null);
  const [isSummaryOpen, setIsSummaryOpen] = useState(false);
  const [isAddSheetOpen, setIsAddSheetOpen] = useState(false);
  const [sheetModalMode, setSheetModalMode] = useState('create');
  const [isDeleteSheetOpen, setIsDeleteSheetOpen] = useState(false);
  const [isDelinquentUpdateOpen, setIsDelinquentUpdateOpen] = useState(false);
  const [selectedLoanStatementId, setSelectedLoanStatementId] = useState('');
  const [selectedYear, setSelectedYear] = useState('');
  const [highlightedDateKey, setHighlightedDateKey] = useState('');
  const [sheetFeedback, setSheetFeedback] = useState(createEmptyFeedbackModalState());
  const [pageFeedback, setPageFeedback] = useState(createEmptyFeedbackModalState());
  const [isSavingSheet, setIsSavingSheet] = useState(false);
  const [isActivatingSheet, setIsActivatingSheet] = useState(false);
  const [isDeletingSheet, setIsDeletingSheet] = useState(false);
  const [isSavingDelinquentTask, setIsSavingDelinquentTask] = useState(false);
  const [sheetForm, setSheetForm] = useState({
    creationMode: 'new_release',
    sheetName: '',
    restructureLabel: '',
    accountName: '',
    clientName: '',
    loanAmount: '',
    dailyPayment: '',
    loanStarted: '',
    loanDueDate: '',
    totalPayment: '',
    totalBalance: '',
    collector: '',
    remarks: '',
    remarksOption: '',
    customRemarks: '',
    address: '',
    coMakersText: '',
    preparedByText: '',
    checkedByText: '',
    approvedByText: ''
  });
  const [delinquentForm, setDelinquentForm] = useState({
    sheetName: 'Delinquent',
    restructureLabel: '1ST RESTRUCTURED',
    loanStarted: '',
    dateRestructured: '',
    loanDueDate: '',
    loanAmount: '',
    totalPayment: '',
    totalBalance: '',
    remarks: '',
    remarksOption: '',
    customRemarks: ''
  });
  const [status, setStatus] = useState({
    loading: true,
    error: '',
    isNotFound: false
  });
  const dateCellRefs = useRef(new Map());
  const pendingScrollDateRef = useRef('');
  const sheetTabsScrollRef = useRef(null);
  const calendarScrollRef = useRef(null);

  useDragToScroll(sheetTabsScrollRef);
  useDragToScroll(calendarScrollRef);

  useEffect(() => {
    let isCancelled = false;

    async function loadStatement() {
      setStatus({
        loading: true,
        error: '',
        isNotFound: false
      });

      try {
        if (isDelinquentMode) {
          const response = await fetchDelinquentTask(delinquentTaskId);

          if (isCancelled) {
            return;
          }

          const nextTask = response.data || null;

          if (!nextTask) {
            navigate('/delinquent', {
              replace: true,
              state: {
                feedbackMessage:
                  response.message ||
                  'The queued delinquent sheet was unavailable and has been removed from the queue.'
              }
            });
            return;
          }

          setDelinquentTask(nextTask);
          setStatement(nextTask.statement || null);
          setSelectedLoanStatementId(String(nextTask.loanStatementId || ''));
          setStatus({
            loading: false,
            error: '',
            isNotFound: false
          });
          return;
        }

        const response = await fetchStatementOfClientsPayment(transmittalId);

        if (isCancelled) {
          return;
        }

        setDelinquentTask(null);
        setStatement(response.data || null);
        setStatus({
          loading: false,
          error: '',
          isNotFound: false
        });
      } catch (error) {
        if (isCancelled) {
          return;
        }

        const isNotFound = Number(error?.statusCode) === 404;
        setPageFeedback(
          buildFeedbackModalState(
            'error',
            isNotFound && isDelinquentMode
              ? `This queued delinquent sheet is no longer available. ${statementReturnActionText}`
              : isNotFound
                ? `This statement link is outdated or the borrower record was re-imported with a new ID. ${statementReturnActionText}`
              : error.message ||
                  'We could not load the statement right now. Please refresh and try again.',
            {
              title: isNotFound
                ? isDelinquentMode
                  ? 'Queued sheet not found'
                  : 'Statement link not found'
                : 'Statement unavailable'
            }
          )
        );
        setStatus({
          loading: false,
          error:
            isNotFound && isDelinquentMode
              ? `This queued delinquent sheet is no longer available. ${statementReturnActionText}`
              : isNotFound
                ? `This statement link is outdated or the borrower record was re-imported with a new ID. ${statementReturnActionText}`
                : error.message ||
                  'Unable to load the statement of client payment right now.',
          isNotFound
        });
      }
    }

    loadStatement();

    return () => {
      isCancelled = true;
    };
  }, [delinquentTaskId, isDelinquentMode, navigate, transmittalId]);

  const fallbackLoanStatement = useMemo(
    () => buildFallbackLoanStatement(statement),
    [statement]
  );
  const loanStatements = useMemo(() => {
    if (Array.isArray(statement?.loanStatements) && statement.loanStatements.length > 0) {
      return sortLoanStatementsByLoanStartDate(statement.loanStatements);
    }

    return fallbackLoanStatement ? [fallbackLoanStatement] : [];
  }, [fallbackLoanStatement, statement?.loanStatements]);
  const selectedLoanStatement =
    loanStatements.find(
      (entry) => String(entry.loanStatementId) === String(selectedLoanStatementId)
    ) ||
    loanStatements.find((entry) => entry.isLatest) ||
    loanStatements[loanStatements.length - 1] ||
    null;
  const selectedLoanStatementIndex = loanStatements.findIndex(
    (entry) => String(entry.loanStatementId) === String(selectedLoanStatement?.loanStatementId)
  );
  const remarkOptions = useMemo(
    () =>
      buildRemarkOptions([
        statement?.remarks,
        ...(loanStatements || []).map((entry) => entry.remarks)
      ]),
    [loanStatements, statement?.remarks]
  );
  const activePayments = useMemo(
    () => mergeStatementPayments(selectedLoanStatement, statement?.payments || []),
    [selectedLoanStatement, statement?.payments]
  );
  const paymentMap = new Map(
    activePayments.map((entry) => [entry.paymentDate, entry])
  );
  const monthRows = selectedLoanStatement ? getMonthRange(selectedLoanStatement) : [];
  const selectedStatementDateDisplay = getStatementDateDisplay(statement, selectedLoanStatement);
  const releaseDate = selectedStatementDateDisplay.value || '';
  const dueDate = selectedLoanStatement?.loanDueDate || '';
  const printYear = getStatementYear(selectedLoanStatement || statement);
  const availableYears = useMemo(
    () =>
      [...new Set(monthRows.map((row) => row.year))]
        .sort((left, right) => left - right),
    [monthRows]
  );
  const preferredActiveYear = useMemo(
    () => getPreferredStatementYear(selectedLoanStatement, activePayments, availableYears),
    [activePayments, availableYears, selectedLoanStatement]
  );
  const activeYear =
    selectedYear ||
    preferredActiveYear ||
    (availableYears.length > 0 ? String(availableYears[availableYears.length - 1]) : String(printYear));
  const filteredMonthRows = monthRows.filter((row) => String(row.year) === activeYear);
  const monthlyTotals = useMemo(() => {
    const totals = new Map(
      filteredMonthRows.map((row) => [row.key, 0])
    );

    activePayments.forEach((entry) => {
      const parsedDate = parseDateValue(entry.paymentDate);

      if (!parsedDate || String(parsedDate.getFullYear()) !== activeYear) {
        return;
      }

      const monthKey = `${parsedDate.getFullYear()}-${parsedDate.getMonth()}`;
      const currentAmount = totals.get(monthKey) || 0;

      totals.set(monthKey, currentAmount + Number(entry.collectedAmount || 0));
    });

    return totals;
  }, [activePayments, activeYear, filteredMonthRows]);
  const printMonthlyTotals = useMemo(() => {
    const totals = new Map(Array.from({ length: 12 }, (_, monthIndex) => [monthIndex, 0]));

    activePayments.forEach((entry) => {
      const parsedDate = parseDateValue(entry.paymentDate);

      if (!parsedDate || parsedDate.getFullYear() !== printYear) {
        return;
      }

      const monthIndex = parsedDate.getMonth();
      const currentTotal = totals.get(monthIndex) || 0;

      totals.set(monthIndex, currentTotal + Number(entry.collectedAmount || 0));
    });

    return totals;
  }, [activePayments, printYear]);
  const calendarEntries = useMemo(
    () =>
      [...activePayments]
        .filter((entry) => {
          const parsedDate = parseDateValue(entry.paymentDate);
          return parsedDate ? String(parsedDate.getFullYear()) === activeYear : false;
        })
        .sort((left, right) => left.paymentDate.localeCompare(right.paymentDate)),
    [activePayments, activeYear]
  );
  const statementReference = `STMT-${String(statement?.transmittalId || '').padStart(6, '0')}`;
  const accountName =
    statement?.accountName ||
    selectedLoanStatement?.accountName ||
    selectedLoanStatement?.clientName ||
    statement?.borrowerPrintName ||
    statement?.borrowerName ||
    'No account name available';
  const clientName =
    selectedLoanStatement?.clientName ||
    statement?.partnerName ||
    statement?.borrowerPrintName ||
    statement?.borrowerName ||
    '-';
  const isSelectedDelinquentStatement = isDelinquentStatement(
    selectedLoanStatement,
    isDelinquentMode
  );
  const isEditingDelinquentSheet =
    sheetModalMode === 'edit' && isDelinquentStatement(selectedLoanStatement, isDelinquentMode);
  const isCreatingRestructureSheet =
    sheetModalMode === 'create' && sheetForm.creationMode === 'restructure';
  const isSheetFormRestructure = isCreatingRestructureSheet || isEditingDelinquentSheet;
  const shouldComputeSheetTotalBalance =
    isCreatingRestructureSheet ||
    (isEditingDelinquentSheet && selectedLoanStatement?.autoBalanceEnabled);
  const displayedSheetTotalBalance = shouldComputeSheetTotalBalance
    ? calculateAutoTotalBalanceInput(sheetForm.loanAmount, sheetForm.totalPayment)
    : sheetForm.totalBalance;
  const primaryAmountDisplay = getStatementPrimaryAmountDisplay({
    isDelinquent: isSelectedDelinquentStatement,
    loanStatement: selectedLoanStatement,
    statement
  });
  const displayedLoanStarted = isDelinquentMode
    ? delinquentForm.dateRestructured
    : selectedStatementDateDisplay.value;
  const displayedLoanDueDate = isDelinquentMode
    ? delinquentForm.loanDueDate
    : selectedLoanStatement?.loanDueDate || statement?.loanDueDate;
  const displayedTotalPayment = isDelinquentMode
    ? delinquentForm.totalPayment
    : selectedLoanStatement?.totalPayment ?? statement?.totalPaidAmount;
  const displayedTotalBalance = isDelinquentMode
    ? delinquentForm.totalBalance
    : selectedLoanStatement?.totalBalance ?? statement?.loanBalanceWithInterest;
  const displayedRemarks = isDelinquentMode
    ? delinquentForm.remarks
    : selectedLoanStatement?.remarks || statement?.remarks || formatAssessment(statement?.assessment);
  const displayedRestructureLabel = isDelinquentMode
    ? delinquentForm.restructureLabel || '1ST RESTRUCTURED'
    : getRestructureLabel(selectedLoanStatement);
  const printLoanStatement = selectedLoanStatement
    ? {
        ...selectedLoanStatement,
        sheetName: isDelinquentMode
          ? 'Delinquent'
          : selectedLoanStatement.sheetName,
        restructureLabel: isDelinquentMode
          ? delinquentForm.restructureLabel || '1ST RESTRUCTURED'
          : getRestructureLabel(selectedLoanStatement),
        loanStarted: isDelinquentMode
          ? delinquentForm.loanStarted || selectedLoanStatement.loanStarted
          : selectedLoanStatement.loanStarted,
        dateRestructured: isDelinquentMode
          ? delinquentForm.dateRestructured || selectedLoanStatement.dateRestructured
          : selectedLoanStatement.dateRestructured,
        loanDueDate: isDelinquentMode
          ? delinquentForm.loanDueDate || selectedLoanStatement.loanDueDate
          : selectedLoanStatement.loanDueDate
      }
    : selectedLoanStatement;
  const detailRows = [
    ['Account', accountName],
    ['Name', clientName],
    ...(isSelectedDelinquentStatement ? [[displayedRestructureLabel, '']] : []),
    [isSelectedDelinquentStatement ? 'Balance W/ Interest' : primaryAmountDisplay.label, formatCurrency(primaryAmountDisplay.amount)],
    ['Daily Payment', formatCurrency(selectedLoanStatement?.dailyPayment ?? statement?.fixedDailyAmount)],
    [isSelectedDelinquentStatement ? 'Date Restructured' : selectedStatementDateDisplay.label, formatDate(displayedLoanStarted)],
    ['Due Date', formatDate(displayedLoanDueDate)],
    ['Total Payment', formatCurrency(displayedTotalPayment)],
    ['Total Balance', formatCurrency(displayedTotalBalance)],
    ['Collector', selectedLoanStatement?.collector || statement?.collector || 'Not assigned'],
    ['Remarks', displayedRemarks],
    ['Address', selectedLoanStatement?.address || statement?.address || 'No address available'],
    ['Co Makers', formatCoMakers(selectedLoanStatement?.coMakers || statement?.coMakers)]
  ];
  const canDeleteSelectedSheet =
    isSuperAdmin &&
    loanStatements.length > 1 &&
    Number.isInteger(Number(selectedLoanStatement?.loanStatementId));
  const canActivateSelectedSheet = Number.isInteger(
    Number(selectedLoanStatement?.loanStatementId)
  );
  const canEditSelectedSheet =
    isMainEncoder &&
    Number.isInteger(Number(selectedLoanStatement?.loanStatementId));
  const isSelectedSheetActive =
    canActivateSelectedSheet &&
    Boolean(selectedLoanStatement?.isLatest) &&
    String(selectedLoanStatement?.sheetName || '')
      .trim()
      .toLowerCase() === 'active';
  const derivedSheetDayCount = getDerivedDayCountDisplayValue(
    sheetForm.loanStarted,
    sheetForm.loanDueDate
  );
  const sourcePath = String(location.state?.from || '').trim();
  const backNavigation = resolveBackNavigation({
    sourcePath,
    fallbackPath: '/transmittal-records',
    specialMode: isDelinquentMode ? 'delinquent' : ''
  });
  const backPath = backNavigation.path;
  const backLabel = backNavigation.label;
  const notFoundActionLabel = backNavigation.actionLabel;
  const statementReturnActionText = describeStatementReturnAction({
    sourcePath,
    fallbackPath: '/transmittal-records',
    specialMode: isDelinquentMode ? 'delinquent' : ''
  });

  useEffect(() => {
    if (loanStatements.length === 0) {
      return;
    }

    const hasSelectedLoanStatement = loanStatements.some(
      (entry) => String(entry.loanStatementId) === String(selectedLoanStatementId)
    );

    if (!selectedLoanStatementId || !hasSelectedLoanStatement) {
      const latestLoanStatement =
        loanStatements.find((entry) => entry.isLatest) ||
        loanStatements[loanStatements.length - 1];

      setSelectedLoanStatementId(String(latestLoanStatement.loanStatementId));
    }
  }, [loanStatements, selectedLoanStatementId]);

  useEffect(() => {
    if (!selectedYear && availableYears.length > 0) {
      setSelectedYear(
        preferredActiveYear || String(availableYears[availableYears.length - 1])
      );
    }
  }, [availableYears, preferredActiveYear, selectedYear]);

  useEffect(() => {
    if (selectedYear && availableYears.length > 0 && !availableYears.includes(Number(selectedYear))) {
      setSelectedYear(
        preferredActiveYear || String(availableYears[availableYears.length - 1])
      );
    }
  }, [availableYears, preferredActiveYear, selectedYear]);

  useEffect(() => {
    if (!highlightedDateKey) {
      return undefined;
    }

    const timer = window.setTimeout(() => {
      setHighlightedDateKey('');
    }, 2200);

    return () => window.clearTimeout(timer);
  }, [highlightedDateKey]);

  useEffect(() => {
    if (!pendingScrollDateRef.current) {
      return undefined;
    }

    const frame = window.requestAnimationFrame(() => {
      const targetCell = dateCellRefs.current.get(pendingScrollDateRef.current);

      if (!targetCell) {
        return;
      }

      targetCell.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
        inline: 'center'
      });
      setHighlightedDateKey(pendingScrollDateRef.current);
      pendingScrollDateRef.current = '';
    });

    return () => window.cancelAnimationFrame(frame);
  }, [activeYear]);

  useEffect(() => {
    if (!isDelinquentMode || !selectedLoanStatement) {
      return;
    }

    const nextRemarkState = buildRemarkSelectionState(
      selectedLoanStatement.remarks || statement?.remarks || '',
      remarkOptions
    );

    setDelinquentForm({
      sheetName: 'Delinquent',
      restructureLabel: getRestructureLabel(selectedLoanStatement),
      loanStarted: formatInputDate(selectedStatementDateDisplay.value),
      dateRestructured: formatInputDate(
        selectedLoanStatement.dateRestructured || selectedStatementDateDisplay.value
      ),
      loanDueDate: formatInputDate(
        selectedLoanStatement.loanDueDate || statement?.loanDueDate
      ),
      loanAmount: stringifyInputValue(selectedLoanStatement.loanAmount),
      totalPayment: stringifyInputValue(selectedLoanStatement.totalPayment),
      totalBalance: stringifyInputValue(selectedLoanStatement.totalBalance),
      remarks: nextRemarkState.remarks,
      remarksOption: nextRemarkState.remarksOption,
      customRemarks: nextRemarkState.customRemarks
    });
  }, [
    isDelinquentMode,
    remarkOptions,
    selectedLoanStatement,
    selectedStatementDateDisplay.value,
    statement?.loanDueDate,
    statement?.remarks
  ]);

  function setDateCellRef(dateKey, node) {
    if (node) {
      dateCellRefs.current.set(dateKey, node);
      return;
    }

    dateCellRefs.current.delete(dateKey);
  }

  function scrollToCalendarDate(dateValue) {
    const parsedDate = parseDateValue(dateValue);

    if (!parsedDate) {
      return;
    }

    const targetYear = String(parsedDate.getFullYear());
    const targetDateKey = buildDateKey(
      parsedDate.getFullYear(),
      parsedDate.getMonth(),
      parsedDate.getDate()
    );

    pendingScrollDateRef.current = targetDateKey;

    if (activeYear !== targetYear) {
      setSelectedYear(targetYear);
      return;
    }

    const targetCell = dateCellRefs.current.get(targetDateKey);

    if (!targetCell) {
      return;
    }

    targetCell.scrollIntoView({
      behavior: 'smooth',
      block: 'center',
      inline: 'center'
    });
    setHighlightedDateKey(targetDateKey);
    pendingScrollDateRef.current = '';
  }

  function applyUpdatedStatement(updatedStatement, preferredLoanStatementId = null) {
    setStatement(updatedStatement || null);

    if (preferredLoanStatementId) {
      setSelectedLoanStatementId(String(preferredLoanStatementId));
    } else {
      const allUpdatedLoanStatements = Array.isArray(updatedStatement?.loanStatements)
        ? updatedStatement.loanStatements
        : [];
      const latestLoanStatement =
        allUpdatedLoanStatements.find((entry) => entry.isLatest) ||
        allUpdatedLoanStatements[allUpdatedLoanStatements.length - 1] ||
        null;

      setSelectedLoanStatementId(
        latestLoanStatement ? String(latestLoanStatement.loanStatementId) : ''
      );
    }

    setSelectedYear('');
  }

  function handleDelinquentFormChange(event) {
    const { name, value } = event.target;

    setDelinquentForm((current) => ({
      ...current,
      [name]: value
    }));
  }

  function applySheetRemarkSelection(nextOptionValue, nextCustomRemarks = '') {
    setSheetForm((current) => ({
      ...current,
      remarksOption: nextOptionValue,
      customRemarks: nextOptionValue === customRemarkOptionValue ? nextCustomRemarks : '',
      remarks:
        nextOptionValue === customRemarkOptionValue
          ? nextCustomRemarks
          : nextOptionValue
    }));
  }

  function applyDelinquentRemarkSelection(nextOptionValue, nextCustomRemarks = '') {
    setDelinquentForm((current) => ({
      ...current,
      remarksOption: nextOptionValue,
      customRemarks: nextOptionValue === customRemarkOptionValue ? nextCustomRemarks : '',
      remarks:
        nextOptionValue === customRemarkOptionValue
          ? nextCustomRemarks
          : nextOptionValue
    }));
  }

  function openAddSheetModal(creationMode) {
    const nextSheetName = getSheetNameForCreationMode(creationMode);
    const nextForm = buildSheetModalFormState({
      creationMode,
      sourceStatement: selectedLoanStatement,
      fallbackStatement: statement,
      sheetName: nextSheetName
    });
    const nextRemarkState = buildRemarkSelectionState(
      creationMode === 'restructure'
        ? 'RES'
        : selectedLoanStatement?.remarks || statement?.remarks || '',
      remarkOptions
    );

    setSheetFeedback({
      type: '',
      message: ''
    });
    setSheetModalMode('create');
    setSheetForm({
      ...nextForm,
      remarks: nextRemarkState.remarks,
      remarksOption: nextRemarkState.remarksOption,
      customRemarks: nextRemarkState.customRemarks
    });
    setIsAddSheetOpen(true);
  }

  function openEditSheetModal() {
    if (!selectedLoanStatement) {
      return;
    }

    const nextForm = buildSheetModalFormState({
      creationMode: isDelinquentStatement(selectedLoanStatement, isDelinquentMode)
        ? 'restructure'
        : 'new_release',
      sourceStatement: selectedLoanStatement,
      fallbackStatement: statement,
      sheetName: selectedLoanStatement.sheetName || `Sheet ${selectedLoanStatementIndex >= 0 ? selectedLoanStatementIndex + 1 : 1}`
    });
    const nextRemarkState = buildRemarkSelectionState(
      selectedLoanStatement.remarks || statement?.remarks || '',
      remarkOptions
    );

    setSheetFeedback({
      type: '',
      message: ''
    });
    setSheetModalMode('edit');
    setSheetForm({
      ...nextForm,
      remarks: nextRemarkState.remarks,
      remarksOption: nextRemarkState.remarksOption,
      customRemarks: nextRemarkState.customRemarks
    });
    setIsAddSheetOpen(true);
  }

  function handleSheetFormChange(event) {
    const { name, value } = event.target;

    setSheetForm((current) => ({
      ...current,
      [name]: value
    }));
  }

  async function handleCompleteDelinquentTask(event) {
    event.preventDefault();

    if (!delinquentTaskId) {
      return;
    }

    setIsSavingDelinquentTask(true);

    try {
      const response = await completeDelinquentTask(delinquentTaskId, {
        sheetName: 'Delinquent',
        restructureLabel: delinquentForm.restructureLabel,
        loanStarted: delinquentForm.loanStarted,
        dateRestructured: delinquentForm.dateRestructured,
        loanDueDate: delinquentForm.loanDueDate,
        loanAmount:
          delinquentForm.loanAmount === '' ? null : Number(delinquentForm.loanAmount),
        totalPayment:
          delinquentForm.totalPayment === '' ? null : Number(delinquentForm.totalPayment),
        totalBalance:
          delinquentForm.totalBalance === '' ? null : Number(delinquentForm.totalBalance),
        remarks: delinquentForm.remarks
      });

      navigate('/delinquent', {
        replace: true,
        state: {
          feedbackMessage: response.message || 'Delinquent sheet saved successfully.'
        }
      });
    } catch (error) {
      setSheetFeedback(
        buildFeedbackModalState(
          'error',
          error.message || 'Unable to save delinquent sheet changes right now.',
          {
            title: 'Save failed'
          }
        )
      );
    } finally {
      setIsSavingDelinquentTask(false);
    }
  }

  async function handleActivateSheet() {
    if (!canActivateSelectedSheet) {
      return;
    }

    setIsActivatingSheet(true);

    try {
      const response = await activateStatementSheet(
        transmittalId,
        selectedLoanStatement.loanStatementId
      );

      applyUpdatedStatement(
        response.data?.statement || null,
        response.data?.loanStatementId || selectedLoanStatement.loanStatementId
      );
      setSheetFeedback({
        type: 'success',
        message:
          response.data?.status === 'already_active'
            ? 'This statement sheet is already active.'
            : 'Selected statement sheet is now active.'
      });
    } catch (error) {
      setSheetFeedback({
        type: 'error',
        message: error.message || 'Unable to set this statement sheet as active right now.'
      });
    } finally {
      setIsActivatingSheet(false);
    }
  }

  function getSheetTotalBalancePayload() {
    return shouldComputeSheetTotalBalance ? displayedSheetTotalBalance : sheetForm.totalBalance;
  }

  async function handleCreateSheet() {
    setIsSavingSheet(true);

    try {
      const response = await createStatementSheet(transmittalId, {
        autoCalculateTotalBalance: true,
        creationMode: sheetForm.creationMode,
        restructureLabel: sheetForm.restructureLabel,
        accountName: sheetForm.accountName,
        clientName: sheetForm.clientName,
        loanAmount: sheetForm.loanAmount,
        dailyPayment: sheetForm.dailyPayment,
        loanStarted: sheetForm.loanStarted,
        loanDueDate: sheetForm.loanDueDate,
        totalPayment: sheetForm.totalPayment,
        totalBalance: getSheetTotalBalancePayload(),
        collector: sheetForm.collector,
        remarks: sheetForm.remarks,
        address: sheetForm.address,
        coMakers: parseListInput(sheetForm.coMakersText),
        preparedBy: parseListInput(sheetForm.preparedByText),
        checkedBy: parseListInput(sheetForm.checkedByText),
        approvedBy: parseListInput(sheetForm.approvedByText)
      });

      applyUpdatedStatement(
        response.data?.statement || null,
        response.data?.loanStatementId || null
      );
      setIsAddSheetOpen(false);
      setSheetFeedback({
        type: 'success',
        message: 'New statement sheet added successfully.'
      });
    } catch (error) {
      setSheetFeedback({
        type: 'error',
        message: error.message || 'Unable to add a new statement sheet right now.'
      });
    } finally {
      setIsSavingSheet(false);
    }
  }

  async function handleUpdateSheet() {
    if (!canEditSelectedSheet || !selectedLoanStatement) {
      return;
    }

    setIsSavingSheet(true);

    try {
      const response = await updateStatementSheet(
        transmittalId,
        selectedLoanStatement.loanStatementId,
        {
          sheetName: sheetForm.sheetName,
          restructureLabel: sheetForm.restructureLabel,
          accountName: sheetForm.accountName,
          clientName: sheetForm.clientName,
          loanAmount: sheetForm.loanAmount,
          dailyPayment: sheetForm.dailyPayment,
          loanStarted: sheetForm.loanStarted,
          loanDueDate: sheetForm.loanDueDate,
          totalPayment: sheetForm.totalPayment,
          totalBalance: getSheetTotalBalancePayload(),
          collector: sheetForm.collector,
          remarks: sheetForm.remarks,
          address: sheetForm.address,
          coMakers: parseListInput(sheetForm.coMakersText),
          preparedBy: parseListInput(sheetForm.preparedByText),
          checkedBy: parseListInput(sheetForm.checkedByText),
          approvedBy: parseListInput(sheetForm.approvedByText)
        }
      );

      applyUpdatedStatement(
        response.data?.statement || null,
        response.data?.loanStatementId || selectedLoanStatement.loanStatementId
      );
      setIsAddSheetOpen(false);
      setSheetFeedback({
        type: 'success',
        message: 'Statement sheet updated successfully.'
      });
    } catch (error) {
      setSheetFeedback({
        type: 'error',
        message: error.message || 'Unable to update this statement sheet right now.'
      });
    } finally {
      setIsSavingSheet(false);
    }
  }

  async function handleDeleteSheet() {
    if (!canDeleteSelectedSheet) {
      return;
    }

    setIsDeletingSheet(true);

    try {
      const response = await deleteStatementSheet(
        transmittalId,
        selectedLoanStatement.loanStatementId
      );

      applyUpdatedStatement(
        response.data?.statement || null,
        response.data?.latestLoanStatementId || null
      );
      setIsDeleteSheetOpen(false);
      setSheetFeedback({
        type: 'success',
        message: 'Statement sheet deleted successfully.'
      });
    } catch (error) {
      setSheetFeedback({
        type: 'error',
        message: error.message || 'Unable to delete this statement sheet right now.'
      });
    } finally {
      setIsDeletingSheet(false);
    }
  }

  return (
    <section className="grid min-w-0 max-w-full gap-6 overflow-x-hidden">
      <datalist id="restructure-label-options">
        <option value="1ST RESTRUCTURED" />
        <option value="2ND RESTRUCTURED" />
      </datalist>
      <div className="screen-only grid min-w-0 gap-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.26em] text-slate-500">
              {isDelinquentMode ? 'Queued Delinquent Sheet' : "Statement Of Client's Payment"}
            </p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">
              {isDelinquentMode ? 'Delinquent sheet review' : 'Client payment ledger'}
            </h2>
            {isDelinquentMode ? (
              <p className="mt-2 text-sm text-slate-600">
                {delinquentTask?.borrowerName || 'Queued borrower'} can edit only the queued
                statement fields shown in the delinquent update panel.
              </p>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-100"
              onClick={() => window.print()}
            >
              Print Statement
            </button>
            <Link
              to={backPath}
              className="inline-flex items-center rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-400 hover:bg-slate-50"
            >
              {backLabel}
            </Link>
          </div>
        </div>

        {status.loading ? (
          <div className={`${panelClass} text-slate-600`}>
            Loading statement of client payment...
          </div>
        ) : null}

        {!status.loading && !status.error && statement ? (
          <>
            <div className="mx-auto w-full max-w-[1360px] min-w-0 overflow-hidden rounded-[34px] border border-slate-300 bg-white shadow-[0_34px_90px_rgba(15,23,42,0.10)]">
              <div className="border-b border-slate-300 bg-[linear-gradient(180deg,#1f2937,#0f172a)] px-6 py-5 text-white">
                <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_auto] xl:items-start">
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.32em] text-slate-300">
                      Starlending Inc.
                    </p>
                    <h1 className="mt-2 text-2xl font-semibold tracking-[0.04em] text-white sm:text-3xl">
                      Statement of Client&apos;s Payment
                    </h1>
                    <p className="mt-2 text-sm text-slate-300">
                      Account: {accountName}
                    </p>
                    <p className="mt-1 text-sm text-slate-300">
                      Name: {clientName}
                    </p>
                  </div>

                  <div className="flex min-w-0 flex-col gap-3 xl:items-end xl:text-right">
                    <div className="flex flex-col gap-1">
                      <span className="text-slate-300">Client Record #{statement.transmittalId}</span>
                      <span className="font-semibold text-white">{statementReference}</span>
                      {selectedLoanStatement ? (
                        <span className="inline-flex w-fit rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-100">
                          {getLoanStatementLabel(
                            selectedLoanStatement,
                            selectedLoanStatementIndex >= 0 ? selectedLoanStatementIndex : 0
                          )}
                          {selectedLoanStatement.isLatest && !isDelinquentMode ? ' - Latest' : ''}
                        </span>
                      ) : null}
                    </div>

                    {isDelinquentMode ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full border border-amber-300/35 bg-amber-500/15 px-4 py-2 text-xs font-semibold uppercase tracking-[0.16em] text-amber-100">
                          Queued sheet only
                        </span>
                        <button
                          type="button"
                          className="rounded-full border border-emerald-300/35 bg-emerald-500/15 px-4 py-2 text-xs font-semibold uppercase tracking-[0.16em] text-emerald-100 transition hover:bg-emerald-500/25"
                          onClick={() => setIsDelinquentUpdateOpen(true)}
                        >
                          Edit Delinquent
                        </button>
                      </div>
                    ) : (
                      <div className="flex flex-wrap gap-2 xl:justify-end">
                        <button
                          type="button"
                          className="rounded-full border border-emerald-300/40 bg-emerald-500/15 px-4 py-2 text-xs font-semibold uppercase tracking-[0.16em] text-emerald-100 transition hover:bg-emerald-500/25"
                          onClick={() => openAddSheetModal('new_release')}
                        >
                          New Release
                        </button>
                        <button
                          type="button"
                          className="rounded-full border border-amber-300/40 bg-amber-500/15 px-4 py-2 text-xs font-semibold uppercase tracking-[0.16em] text-amber-100 transition hover:bg-amber-500/25"
                          onClick={() => openAddSheetModal('restructure')}
                        >
                          Restructure
                        </button>
                        {isMainEncoder ? (
                          <button
                            type="button"
                            className="rounded-full border border-indigo-300/40 bg-indigo-500/15 px-4 py-2 text-xs font-semibold uppercase tracking-[0.16em] text-indigo-100 transition hover:bg-indigo-500/25 disabled:cursor-not-allowed disabled:opacity-45"
                            onClick={openEditSheetModal}
                            disabled={!canEditSelectedSheet}
                            title={
                              canEditSelectedSheet
                                ? 'Edit the selected statement sheet'
                                : 'Select a saved statement sheet first'
                            }
                          >
                            Edit Sheet
                          </button>
                        ) : null}
                        {isSuperAdmin ? (
                          <button
                            type="button"
                            className="rounded-full border border-rose-300/35 bg-rose-500/15 px-4 py-2 text-xs font-semibold uppercase tracking-[0.16em] text-rose-100 transition hover:bg-rose-500/25 disabled:cursor-not-allowed disabled:opacity-45"
                            onClick={() => setIsDeleteSheetOpen(true)}
                            disabled={!canDeleteSelectedSheet}
                            title={
                              canDeleteSelectedSheet
                                ? 'Delete the selected statement sheet'
                                : 'At least two statement sheets are required before deleting one'
                            }
                          >
                            Delete Sheet
                          </button>
                        ) : null}
                        <ConfirmActionButton
                          label={isActivatingSheet ? 'Setting Active...' : 'Set as Active'}
                          confirmLabel="Confirm Activate"
                          pendingLabel="Setting Active..."
                          title="Set this statement sheet as active?"
                          message="This will make the selected statement sheet the active live sheet for this borrower."
                          className="rounded-full border border-sky-300/35 bg-sky-500/15 px-4 py-2 text-xs font-semibold uppercase tracking-[0.16em] text-sky-100 transition hover:bg-sky-500/25 disabled:cursor-not-allowed disabled:opacity-45"
                          confirmClassName="rounded-full bg-sky-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-60"
                          onConfirm={handleActivateSheet}
                          disabled={
                            !canActivateSelectedSheet ||
                            isActivatingSheet ||
                            isSelectedSheetActive
                          }
                          isPending={isActivatingSheet}
                        />
                      </div>
                    )}

                    <span className="text-slate-300">
                      Generated {formatDate(new Date(), { compact: true })}
                    </span>
                  </div>
                </div>
              </div>

            {!isDelinquentMode && loanStatements.length > 1 ? (
              <div className="min-w-0 border-b border-slate-300 bg-slate-50 px-6 py-4">
                <div className="flex min-w-0 flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                      Loan Statements
                    </p>
                    <p className="mt-1 text-sm text-slate-600">
                      Switch between the workbook sheets saved for this borrower.
                    </p>
                  </div>
                  <p className="text-sm font-medium text-slate-500">
                    {loanStatements.length} sheet{loanStatements.length > 1 ? 's' : ''}
                  </p>
                </div>

                <div
                  ref={sheetTabsScrollRef}
                  className="mt-4 w-full min-w-0 overflow-x-auto pb-2 cursor-grab active:cursor-grabbing"
                  title="Click and drag to scroll horizontally"
                >
                  <div className="flex min-w-max flex-nowrap gap-2 pr-1">
                    {loanStatements.map((loanStatement, index) => {
                      const isActive =
                        String(loanStatement.loanStatementId) ===
                        String(selectedLoanStatement?.loanStatementId);
                      const paymentCount = Array.isArray(loanStatement.payments)
                        ? loanStatement.payments.length
                        : 0;

                      return (
                        <button
                          key={loanStatement.loanStatementId}
                          type="button"
                          className={`relative flex w-[160px] shrink-0 flex-col rounded-[18px] border px-3 py-2.5 text-left text-[12px] transition ${
                            isActive
                              ? 'border-emerald-300 bg-emerald-50 text-emerald-700 shadow-sm'
                              : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                          }`}
                          onClick={() => {
                            setSelectedLoanStatementId(String(loanStatement.loanStatementId));
                            setSelectedYear('');
                          }}
                        >
                          {loanStatement.isLatest ? (
                            <span
                              className="absolute right-2.5 top-2.5 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-white"
                              aria-hidden="true"
                            />
                          ) : null}
                          <p className="truncate text-[13px] font-semibold leading-tight">
                            {getLoanStatementLabel(loanStatement, index)}
                          </p>
                          <p className="mt-1 truncate text-[10px] uppercase tracking-[0.08em] text-slate-500">
                            {loanStatement.isLatest ? 'Latest loan' : 'Previous loan'}
                          </p>
                          <div className="mt-2 flex items-end justify-between gap-2 text-[10px] font-medium text-slate-600">
                            <span className="truncate">
                              {paymentCount} saved payment{paymentCount === 1 ? '' : 's'}
                            </span>
                            <span className="shrink-0 text-slate-500">
                              {formatDate(loanStatement.loanDueDate || loanStatement.createdAt, {
                                compact: true
                              })}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : null}

            <div className="grid min-w-0 gap-0 xl:grid-cols-[320px_minmax(0,1fr)] xl:items-start">
              <aside className="flex h-full flex-col border-b border-slate-300 bg-slate-50 xl:border-r xl:border-b-0">
                <div
                  className="border-b border-slate-300 bg-[#d7b739] px-4 py-3"
                  style={
                    isSelectedDelinquentStatement
                      ? { backgroundColor: DELINQUENT_STATEMENT_COLORS.monthFill }
                      : undefined
                  }
                >
                  <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-900">
                    Client Information
                  </p>
                </div>

                <div className="grid">
                  {detailRows.map(([label, value]) => {
                    const isDelinquentBalanceRow =
                      isSelectedDelinquentStatement &&
                      (label === 'Balance W/ Interest' || label === 'Total Balance');
                    const isRestructureLabelRow =
                      isSelectedDelinquentStatement &&
                      label === displayedRestructureLabel &&
                      value === '';

                    return isRestructureLabelRow ? (
                      <div
                        key={label}
                        className="border-b border-slate-300 bg-white px-3 py-3 text-center text-sm font-semibold uppercase tracking-[0.14em] text-slate-800"
                      >
                        {label}
                      </div>
                    ) : (
                      <div
                        key={label}
                        className="grid grid-cols-[110px_minmax(0,1fr)] border-b border-slate-300 last:border-b-0"
                      >
                        <div className={`border-r border-slate-300 bg-slate-100 px-3 py-3 text-[11px] font-semibold uppercase tracking-[0.14em] ${
                          isDelinquentBalanceRow ? 'text-red-600' : 'text-slate-600'
                        }`}>
                          {label}
                        </div>
                        <div className={`bg-white px-3 py-3 text-sm ${
                          isDelinquentBalanceRow ? 'font-semibold text-red-600' : 'text-slate-800'
                        }`}>
                          {value}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-auto border-t border-slate-300 bg-white px-4 py-4">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
                    Signatories
                  </p>
                  <div className="mt-4 grid gap-4">
                    {[
                      ['Prepared By', selectedLoanStatement?.preparedBy || []],
                      ['Checked By', selectedLoanStatement?.checkedBy || []],
                      ['Approved By', selectedLoanStatement?.approvedBy || []]
                    ].map(([label, lines]) => (
                      <div key={label}>
                        <div className="border-b border-slate-400" />
                        {Array.isArray(lines) && lines.length > 0 ? (
                          <p className="mt-2 text-sm font-semibold text-slate-800">
                            {lines.join(', ')}
                          </p>
                        ) : (
                          <p className="mt-2 text-sm text-slate-400">&nbsp;</p>
                        )}
                        <p className="mt-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                          {label}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </aside>

              <div className="flex min-h-0 flex-col overflow-hidden bg-white xl:self-start">
                <div className="border-b border-slate-300 px-4 py-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                        Payment Calendar
                      </p>
                      <h3 className="mt-1 text-xl font-semibold tracking-tight text-slate-900">
                        Date-based collection ledger
                      </h3>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <label className="grid gap-1 text-sm font-medium text-slate-700">
                        <span className="text-[11px] uppercase tracking-[0.12em] text-slate-500">
                          Year
                        </span>
                        <select
                          className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm text-slate-700 outline-none transition focus:border-emerald-300 focus:ring-4 focus:ring-emerald-100"
                          value={activeYear}
                          onChange={(event) => setSelectedYear(event.target.value)}
                        >
                          {availableYears.map((year) => (
                            <option key={year} value={String(year)}>
                              {year}
                            </option>
                          ))}
                        </select>
                      </label>

                      <div className="flex flex-wrap gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500">
                        <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-emerald-700">
                          Collected amount
                        </span>
                        <button
                          type="button"
                          className="rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-sky-700 transition hover:bg-sky-100"
                          onClick={() => scrollToCalendarDate(releaseDate)}
                        >
                          Release
                        </button>
                        <button
                          type="button"
                          className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-amber-700 transition hover:bg-amber-100"
                          onClick={() => scrollToCalendarDate(dueDate)}
                        >
                          Due
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="p-4">
                  <div
                    ref={calendarScrollRef}
                    className="w-full min-w-0 overflow-auto overscroll-contain cursor-grab active:cursor-grabbing"
                    style={{ maxHeight: '808px' }}
                    title="Click and drag to scroll horizontally"
                  >
                    <table className="w-full min-w-[1280px] border-separate border-spacing-0">
                    <thead className="sticky top-0 z-30">
                      <tr className="bg-[#a5b85a]">
                        <th className="sticky left-0 z-40 min-w-[72px] border border-slate-400 bg-[#d7b739] px-3 py-3 text-center text-xs font-semibold uppercase tracking-[0.18em] text-slate-900 shadow-[0_1px_0_rgba(15,23,42,0.12)]">
                          Day
                        </th>
                        {filteredMonthRows.map((row) => {
                          const monthLabel = new Intl.DateTimeFormat('en-PH', {
                            month: 'long'
                          }).format(new Date(row.year, row.monthIndex, 1));

                          return (
                            <th
                              key={`${row.key}-month`}
                              className="min-w-[96px] border border-slate-400 bg-[#a5b85a] px-3 py-3 text-center text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-900 shadow-[0_1px_0_rgba(15,23,42,0.12)]"
                            >
                              {monthLabel}
                            </th>
                          );
                        })}
                      </tr>
                    </thead>

                    <tbody>
                      {days.map((day) => (
                        <tr key={`day-row-${day}`}>
                          <td className="sticky left-0 z-[1] border border-slate-400 bg-[#f4f5ee] px-3 py-3 text-center text-sm font-semibold text-slate-900 shadow-[8px_0_20px_rgba(255,255,255,0.98)]">
                            {day}
                          </td>

                          {filteredMonthRows.map((row) => {
                            const daysInMonth = new Date(
                              row.year,
                              row.monthIndex + 1,
                              0
                            ).getDate();
                            const hasDay = day <= daysInMonth;
                            const dateKey = buildDateKey(row.year, row.monthIndex, day);
                            const paymentEntry = hasDay ? paymentMap.get(dateKey) : null;
                            const isReleaseDate = hasDay && dateKey === releaseDate;
                            const isDueDate = hasDay && dateKey === dueDate;
                            const toneClass = getCellTone({
                              hasPayment: Boolean(paymentEntry),
                              isReleaseDate,
                              isDueDate
                            });

                            return (
                              <td
                                key={dateKey}
                                ref={(node) => setDateCellRef(dateKey, node)}
                                className={`border border-slate-300 px-1 py-1 align-top transition ${toneClass} ${
                                  highlightedDateKey === dateKey
                                    ? 'ring-2 ring-inset ring-slate-700'
                                    : ''
                                }`}
                              >
                                {hasDay ? (
                                  <div className="flex min-h-[56px] flex-col items-center justify-center gap-1 text-center">
                                    {paymentEntry ? (
                                      <span className="rounded-lg border border-emerald-200 bg-white px-2 py-1 text-[9px] font-medium leading-tight text-emerald-700 shadow-sm">
                                        {formatCurrency(paymentEntry.collectedAmount)}
                                      </span>
                                    ) : (
                                      <span className="text-[10px] text-slate-300"> </span>
                                    )}

                                    <div className="flex flex-wrap items-center justify-center gap-1 text-[8px] font-semibold uppercase tracking-[0.08em]">
                                      {isReleaseDate ? (
                                        <span className="rounded-full border border-sky-200 bg-sky-50 px-1.5 py-0.5 text-sky-700">
                                          R
                                        </span>
                                      ) : null}
                                      {isDueDate ? (
                                        <span className="rounded-full border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-amber-700">
                                          D
                                        </span>
                                      ) : null}
                                    </div>
                                  </div>
                                ) : (
                                  <div className="min-h-[56px] bg-slate-100/70" />
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr className="bg-slate-100/90">
                        <td className="sticky left-0 z-[1] border border-slate-400 bg-[#d7b739] px-3 py-3 text-center text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-900 shadow-[8px_0_20px_rgba(255,255,255,0.98)]">
                          Month Total
                        </td>
                        {filteredMonthRows.map((row) => (
                          <td
                            key={`${row.key}-total`}
                            className="border border-slate-400 bg-[#eef6ef] px-2 py-3 text-center text-[11px] font-semibold text-emerald-700"
                          >
                            {formatCurrency(monthlyTotals.get(row.key) || 0)}
                          </td>
                        ))}
                      </tr>
                    </tfoot>
                  </table>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {isSummaryOpen ? (
            <ScreenModal
              zIndexClass="z-[95]"
              onRequestClose={() => setIsSummaryOpen(false)}
            >
              <div className="relative w-full max-w-md rounded-[28px] border border-slate-200 bg-white p-6 shadow-[0_24px_60px_rgba(15,23,42,0.18)]">
                <div className="pr-24">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                      Summary
                    </p>
                    <h3 className="mt-2 text-xl font-semibold text-slate-900">
                      Calendar entries
                    </h3>
                  </div>
                </div>

                <div className="mt-5 max-h-[55vh] overflow-y-auto">
                  {calendarEntries.length === 0 ? (
                    <p className="text-sm text-slate-500">
                      No daily collected entries are present in the calendar yet.
                    </p>
                  ) : (
                    <div className="grid gap-2 text-sm text-slate-700">
                      {calendarEntries.map((entry) => (
                        <p key={`${entry.paymentDate}-${entry.statementPaymentId}`}>
                          {formatDate(entry.paymentDate, { compact: true })} - {formatCurrency(entry.collectedAmount)}
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </ScreenModal>
          ) : null}

          {isDelinquentMode && isDelinquentUpdateOpen ? (
            <ScreenModal
              zIndexClass="z-[100]"
              onRequestClose={() => setIsDelinquentUpdateOpen(false)}
              disableCloseButton={isSavingDelinquentTask}
            >
              <form
                className="relative flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-[30px] border border-slate-200 bg-white shadow-[0_28px_80px_rgba(15,23,42,0.22)]"
                onSubmit={handleCompleteDelinquentTask}
              >
                <div className="border-b border-slate-200 px-6 py-5 pr-24">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-amber-600">
                    Delinquent Update
                  </p>
                  <h3 className="mt-2 text-2xl font-semibold text-slate-900">
                    Update queued sheet
                  </h3>
                  <p className="mt-1 text-sm text-slate-600">
                    Save removes this borrower from the delinquent queue and updates the
                    statement shown to the main encoder.
                  </p>
                </div>

                <div className="overflow-y-auto px-6 py-5">
                  <div className="grid gap-4 md:grid-cols-2">
                    <label className="grid gap-2 text-sm font-medium text-slate-700">
                      <span>Restructure Label</span>
                      <input
                        className={inputClass}
                        name="restructureLabel"
                        type="text"
                        list="restructure-label-options"
                        placeholder={restructureLabelOptions.join(' or ')}
                        value={delinquentForm.restructureLabel}
                        onChange={handleDelinquentFormChange}
                      />
                    </label>
                    <label className="grid gap-2 text-sm font-medium text-slate-700">
                      <span>Date Restructured</span>
                      <input
                        className={inputClass}
                        name="dateRestructured"
                        type="date"
                        value={delinquentForm.dateRestructured}
                        onChange={handleDelinquentFormChange}
                      />
                    </label>
                    <label className="grid gap-2 text-sm font-medium text-slate-700">
                      <span>Due Date</span>
                      <input
                        className={inputClass}
                        name="loanDueDate"
                        type="date"
                        value={delinquentForm.loanDueDate}
                        onChange={handleDelinquentFormChange}
                      />
                    </label>
                    <label className="grid gap-2 text-sm font-medium text-slate-700">
                      <span>Balance W/ Interest</span>
                      <input
                        className={`${inputClass} no-spinner`}
                        type="number"
                        min="0"
                        step="0.01"
                        name="loanAmount"
                        value={delinquentForm.loanAmount}
                        onChange={handleDelinquentFormChange}
                      />
                    </label>
                    <label className="grid gap-2 text-sm font-medium text-slate-700">
                      <span>Total Payment</span>
                      <input
                        className={`${inputClass} no-spinner`}
                        type="number"
                        min="0"
                        step="0.01"
                        name="totalPayment"
                        value={delinquentForm.totalPayment}
                        onChange={handleDelinquentFormChange}
                      />
                    </label>
                    <label className="grid gap-2 text-sm font-medium text-slate-700">
                      <span>Total Balance</span>
                      <input
                        className={`${inputClass} no-spinner`}
                        type="number"
                        min="0"
                        step="0.01"
                        name="totalBalance"
                        value={delinquentForm.totalBalance}
                        onChange={handleDelinquentFormChange}
                      />
                    </label>
                    <label className="grid gap-2 text-sm font-medium text-slate-700 md:col-span-2">
                      <span>Remarks</span>
                      <div className="grid gap-2">
                        <select
                          className={inputClass}
                          value={delinquentForm.remarksOption}
                          onChange={(event) =>
                            applyDelinquentRemarkSelection(
                              event.target.value,
                              delinquentForm.customRemarks
                            )
                          }
                        >
                          {remarkOptions.map((option) => (
                            <option
                              key={`delinquent-remark-${option.value || 'blank'}`}
                              value={option.value}
                            >
                              {option.label}
                            </option>
                          ))}
                        </select>
                        {delinquentForm.remarksOption === customRemarkOptionValue ? (
                          <textarea
                            className={textareaClass}
                            rows={3}
                            name="customRemarks"
                            value={delinquentForm.customRemarks}
                            onChange={(event) =>
                              applyDelinquentRemarkSelection(
                                customRemarkOptionValue,
                                event.target.value
                              )
                            }
                            placeholder="Enter a custom remark"
                          />
                        ) : null}
                      </div>
                    </label>
                  </div>
                </div>

                <div className="flex flex-wrap justify-end gap-3 border-t border-slate-200 px-6 py-4">
                  <button
                    type="button"
                    className="rounded-full border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                    onClick={() => setIsDelinquentUpdateOpen(false)}
                    disabled={isSavingDelinquentTask}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded-full bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
                    disabled={isSavingDelinquentTask}
                  >
                    {isSavingDelinquentTask ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </form>
            </ScreenModal>
          ) : null}

          {isAddSheetOpen ? (
            <ScreenModal
              zIndexClass="z-[100]"
              onRequestClose={() => setIsAddSheetOpen(false)}
              disableCloseButton={isSavingSheet}
            >
              <div className="relative flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-[30px] border border-slate-200 bg-white shadow-[0_28px_80px_rgba(15,23,42,0.22)]">
                <div className="border-b border-slate-200 px-6 py-5 pr-24">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                      {statementSheetModalModes[sheetModalMode].title}
                    </p>
                    <h3 className="mt-2 text-2xl font-semibold text-slate-900">
                      {statementSheetModalModes[sheetModalMode].modalTitle(sheetForm.creationMode)}
                    </h3>
                    <p className="mt-1 text-sm text-slate-600">
                      {statementSheetModalModes[sheetModalMode].modalDescription(
                        sheetForm.creationMode
                      )}
                    </p>
                  </div>
                </div>

                <div className="overflow-y-auto px-6 py-5">
                  <div className="grid gap-4 md:grid-cols-2">
                    <label className="grid gap-2 text-sm font-medium text-slate-700">
                      <span>{sheetModalMode === 'edit' ? 'Sheet Name' : 'Sheet Type'}</span>
                      <input
                        className={inputClass}
                        name="sheetName"
                        value={sheetForm.sheetName}
                        onChange={handleSheetFormChange}
                        readOnly={sheetModalMode !== 'edit' || isSheetFormRestructure}
                      />
                    </label>
                    {isSheetFormRestructure ? (
                      <label className="grid gap-2 text-sm font-medium text-slate-700">
                        <span>Restructure Label</span>
                        <input
                          className={inputClass}
                          name="restructureLabel"
                          type="text"
                          list="restructure-label-options"
                          placeholder={restructureLabelOptions.join(' or ')}
                          value={sheetForm.restructureLabel}
                          onChange={handleSheetFormChange}
                        />
                      </label>
                    ) : null}
                    <label className="grid gap-2 text-sm font-medium text-slate-700">
                      <span>Account</span>
                      <input
                        className={inputClass}
                        name="accountName"
                        value={sheetForm.accountName}
                        onChange={handleSheetFormChange}
                      />
                    </label>
                    <label className="grid gap-2 text-sm font-medium text-slate-700">
                      <span>Name</span>
                      <input
                        className={inputClass}
                        name="clientName"
                        value={sheetForm.clientName}
                        onChange={handleSheetFormChange}
                      />
                    </label>
                    <label className="grid gap-2 text-sm font-medium text-slate-700">
                      <span>Collector</span>
                      <input
                        className={inputClass}
                        name="collector"
                        value={sheetForm.collector}
                        onChange={handleSheetFormChange}
                      />
                    </label>
                    <label className="grid gap-2 text-sm font-medium text-slate-700">
                      <span>{isSheetFormRestructure ? 'Loan Balance With Interest' : 'Loan Amount'}</span>
                      <input
                        className={`${inputClass} no-spinner`}
                        type="number"
                        min="0"
                        step="0.01"
                        name="loanAmount"
                        value={sheetForm.loanAmount}
                        onChange={handleSheetFormChange}
                      />
                    </label>
                    <label className="grid gap-2 text-sm font-medium text-slate-700">
                      <span>Daily Payment</span>
                      <input
                        className={`${inputClass} no-spinner`}
                        type="number"
                        min="0"
                        step="0.01"
                        name="dailyPayment"
                        value={sheetForm.dailyPayment}
                        onChange={handleSheetFormChange}
                      />
                    </label>
                    <label className="grid gap-2 text-sm font-medium text-slate-700">
                      <span>Date Released</span>
                      <input
                        className={inputClass}
                        type="date"
                        name="loanStarted"
                        value={sheetForm.loanStarted}
                        onChange={handleSheetFormChange}
                      />
                    </label>
                    <label className="grid gap-2 text-sm font-medium text-slate-700">
                      <span>Due Date</span>
                      <input
                        className={inputClass}
                        type="date"
                        name="loanDueDate"
                        value={sheetForm.loanDueDate}
                        onChange={handleSheetFormChange}
                      />
                    </label>
                    <label className="grid gap-2 text-sm font-medium text-slate-700">
                      <span>Day&apos;s Count</span>
                      <input className={inputClass} value={derivedSheetDayCount} readOnly />
                    </label>
                    <label className="grid gap-2 text-sm font-medium text-slate-700">
                      <span>Total Payment</span>
                      <input
                        className={`${inputClass} no-spinner`}
                        type="number"
                        min="0"
                        step="0.01"
                        name="totalPayment"
                        value={sheetForm.totalPayment}
                        onChange={handleSheetFormChange}
                      />
                    </label>
                    <label className="grid gap-2 text-sm font-medium text-slate-700">
                      <span>Total Balance</span>
                      <input
                        className={`${inputClass} no-spinner ${
                          shouldComputeSheetTotalBalance ? 'bg-slate-50 text-slate-500' : ''
                        }`}
                        type="number"
                        min="0"
                        step="0.01"
                        name="totalBalance"
                        value={displayedSheetTotalBalance}
                        onChange={handleSheetFormChange}
                        readOnly={shouldComputeSheetTotalBalance}
                      />
                    </label>
                    <label className="grid gap-2 text-sm font-medium text-slate-700 md:col-span-2">
                      <span>Address</span>
                      <input
                        className={inputClass}
                        name="address"
                        value={sheetForm.address}
                        onChange={handleSheetFormChange}
                      />
                    </label>
                    <label className="grid gap-2 text-sm font-medium text-slate-700 md:col-span-2">
                      <span>Remarks</span>
                      <div className="grid gap-2">
                        <select
                          className={inputClass}
                          value={sheetForm.remarksOption}
                          onChange={(event) =>
                            applySheetRemarkSelection(
                              event.target.value,
                              sheetForm.customRemarks
                            )
                          }
                        >
                          {remarkOptions.map((option) => (
                            <option key={`sheet-remark-${option.value || 'blank'}`} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </select>
                        {sheetForm.remarksOption === customRemarkOptionValue ? (
                          <textarea
                            className={textareaClass}
                            rows={3}
                            name="customRemarks"
                            value={sheetForm.customRemarks}
                            onChange={(event) =>
                              applySheetRemarkSelection(
                                customRemarkOptionValue,
                                event.target.value
                              )
                            }
                            placeholder="Enter a custom remark"
                          />
                        ) : null}
                      </div>
                    </label>
                    <label className="grid gap-2 text-sm font-medium text-slate-700">
                      <span>Co Makers</span>
                      <textarea
                        className={textareaClass}
                        rows={4}
                        name="coMakersText"
                        value={sheetForm.coMakersText}
                        onChange={handleSheetFormChange}
                        placeholder="Use commas or new lines"
                      />
                    </label>
                    <label className="grid gap-2 text-sm font-medium text-slate-700">
                      <span>Prepared By</span>
                      <textarea
                        className={textareaClass}
                        rows={4}
                        name="preparedByText"
                        value={sheetForm.preparedByText}
                        onChange={handleSheetFormChange}
                        placeholder="Use commas or new lines"
                      />
                    </label>
                    <label className="grid gap-2 text-sm font-medium text-slate-700">
                      <span>Checked By</span>
                      <textarea
                        className={textareaClass}
                        rows={4}
                        name="checkedByText"
                        value={sheetForm.checkedByText}
                        onChange={handleSheetFormChange}
                        placeholder="Use commas or new lines"
                      />
                    </label>
                    <label className="grid gap-2 text-sm font-medium text-slate-700">
                      <span>Approved By</span>
                      <textarea
                        className={textareaClass}
                        rows={4}
                        name="approvedByText"
                        value={sheetForm.approvedByText}
                        onChange={handleSheetFormChange}
                        placeholder="Use commas or new lines"
                      />
                    </label>
                  </div>
                </div>

                <div className="flex flex-wrap justify-end gap-3 border-t border-slate-200 px-6 py-4">
                  <button
                    type="button"
                    className="rounded-full border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                    onClick={() => setIsAddSheetOpen(false)}
                    disabled={isSavingSheet}
                  >
                    Cancel
                  </button>
                  <ConfirmActionButton
                    label={
                      isSavingSheet
                        ? statementSheetModalModes[sheetModalMode].pendingLabel
                        : statementSheetModalModes[sheetModalMode].actionLabel
                    }
                    confirmLabel={
                      sheetModalMode === 'edit'
                        ? 'Confirm Changes'
                        : 'Confirm Save'
                    }
                    pendingLabel={statementSheetModalModes[sheetModalMode].pendingLabel}
                    title={
                      sheetModalMode === 'edit'
                        ? 'Save changes to this statement sheet?'
                        : 'Save this new statement sheet?'
                    }
                    message={
                      sheetModalMode === 'edit'
                        ? 'This will update the selected statement sheet.'
                        : 'This will add the new statement sheet for the current borrower.'
                    }
                    className="rounded-full bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
                    confirmClassName="rounded-full bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
                    onConfirm={sheetModalMode === 'edit' ? handleUpdateSheet : handleCreateSheet}
                    disabled={isSavingSheet}
                    isPending={isSavingSheet}
                  />
                </div>
              </div>
            </ScreenModal>
          ) : null}

          {isSuperAdmin && isDeleteSheetOpen ? (
            <ScreenModal
              zIndexClass="z-[100]"
              onRequestClose={() => setIsDeleteSheetOpen(false)}
              disableCloseButton={isDeletingSheet}
            >
              <div className="relative w-full max-w-md rounded-[28px] border border-slate-200 bg-white p-6 shadow-[0_28px_80px_rgba(15,23,42,0.22)]">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-rose-500">
                  Delete Sheet
                </p>
                <h3 className="mt-2 text-xl font-semibold text-slate-900">
                  Remove this statement sheet?
                </h3>
                <p className="mt-3 text-sm text-slate-600">
                  {selectedLoanStatement
                    ? `The selected sheet, ${getLoanStatementLabel(
                        selectedLoanStatement,
                        selectedLoanStatementIndex >= 0 ? selectedLoanStatementIndex : 0
                      )}, will be removed.`
                    : 'The selected statement sheet will be removed.'}
                </p>
                <p className="mt-2 text-sm text-slate-500">
                  The borrower must keep at least one remaining statement sheet.
                </p>

                <div className="mt-6 flex flex-wrap justify-end gap-3">
                  <button
                    type="button"
                    className="rounded-full border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                    onClick={() => setIsDeleteSheetOpen(false)}
                    disabled={isDeletingSheet}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="rounded-full bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-60"
                    onClick={handleDeleteSheet}
                    disabled={isDeletingSheet || !canDeleteSelectedSheet}
                  >
                    {isDeletingSheet ? 'Deleting...' : 'Delete Sheet'}
                  </button>
                </div>
              </div>
            </ScreenModal>
          ) : null}

          </>
        ) : null}
      </div>

      {!status.loading && !status.error && statement ? (
        <StatementPrintLayout
          accountName={accountName}
          clientName={clientName}
          statementReference={statementReference}
          printYear={printYear}
          isDelinquentStatement={isSelectedDelinquentStatement}
          selectedLoanStatement={printLoanStatement}
          statement={statement}
          paymentMap={paymentMap}
          printMonthlyTotals={printMonthlyTotals}
          formatAssessment={formatAssessment}
          formatCoMakers={formatCoMakers}
          formatPrintAmount={formatPrintAmount}
          buildDateKey={buildDateKey}
        />
      ) : null}
      <FeedbackModal
        feedback={pageFeedback}
        onClose={() => setPageFeedback(createEmptyFeedbackModalState())}
        actionLabel={status.isNotFound ? notFoundActionLabel : ''}
        onAction={
          status.isNotFound
            ? () => {
                navigate(backPath);
              }
            : null
        }
      />
      <FeedbackModal
        feedback={sheetFeedback}
        onClose={() => setSheetFeedback(createEmptyFeedbackModalState())}
      />
    </section>
  );
}

export default StatementOfClientsPayment;
