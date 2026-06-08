import { useEffect, useMemo, useState } from 'react';
import ConfirmActionButton from '../../components/ConfirmActionButton';
import MonthlyCustomColumnsModal from '../../components/admin/MonthlyCustomColumnsModal';
import MonthlyExpensePrintLayout from '../../components/admin/MonthlyExpensePrintLayout';
import MonthlyIncomeStatementSheet from '../../components/admin/MonthlyIncomeStatementSheet';
import MonthlyManualSectionsEditor from '../../components/admin/MonthlyManualSectionsEditor';
import MonthlyRevenueReportSheet from '../../components/admin/MonthlyRevenueReportSheet';
import { useAuthSession } from '../../context/AuthContext';
import {
  createExpenseCategory,
  deleteExpenseCategory,
  fetchMonthlyExpenses,
  saveMonthlyManualSections,
  saveMonthlyReportEntries
} from '../../services/api';
import {
  areManualSectionDraftsEqual,
  createEmptyManualSection,
  toManualSectionDrafts,
  toManualSectionsPayload
} from '../../utils/admin/monthlyReportManualSections';
import {
  areDraftMapsEqual,
  buildDerivedReport,
  buildGrossEntryDraftKey,
  buildGrossEntryDrafts,
  buildReleaseEntryDraftKey,
  buildReleaseEntryDrafts,
  buildReportEntryDraftKey,
  buildReportEntryDrafts,
  createEmptyReport,
  parseReportEntryDraftKey
} from '../../utils/admin/monthlyExpenseReportState';
import { buildMonthlyRevenueToolbarState } from '../../utils/admin/monthlyRevenueToolbarState';

const panelClass =
  'rounded-[28px] border border-slate-200/80 bg-white/90 p-7 shadow-[0_24px_70px_rgba(148,163,184,0.16)] backdrop-blur-xl';
const inputClass =
  'w-full rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-700 outline-none transition focus:border-emerald-300 focus:ring-4 focus:ring-emerald-100';
const monthLabels = Array.from({ length: 12 }, (_, monthIndex) =>
  new Intl.DateTimeFormat('en-PH', { month: 'long' }).format(new Date(2026, monthIndex, 1))
);
const today = new Date();
const currentYear = String(today.getFullYear());
const currentMonth = String(today.getMonth() + 1);
const monthValues = monthLabels.map((_, monthIndex) => String(monthIndex + 1));

function formatCurrency(value) {
  return new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP'
  }).format(Number(value || 0));
}

function formatReportAmount(value) {
  return new Intl.NumberFormat('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(Number(value || 0));
}

function formatManualDate(value) {
  const date = new Date(String(value || '').trim());
  return Number.isNaN(date.getTime())
    ? value || ''
    : new Intl.DateTimeFormat('en-US', {
        month: 'numeric',
        day: 'numeric',
        year: 'numeric'
      }).format(date);
}

function preventFormSubmit(event) {
  event.preventDefault();
}

function createEmptySnapshot(year = currentYear, month = currentMonth) {
  return {
    year,
    month: String(month).padStart(2, '0'),
    categories: [],
    reportEntries: [],
    grossEntries: [],
    manualSections: [],
    availableYears: [currentYear],
    report: createEmptyReport()
  };
}

function renderFeedbackBanner(feedback) {
  if (!feedback.message) {
    return null;
  }

  return (
    <p
      className={`rounded-[18px] px-4 py-3 text-sm font-medium ${
        feedback.type === 'success'
          ? 'bg-emerald-50 text-emerald-700'
          : 'bg-rose-50 text-rose-700'
      }`}
    >
      {feedback.message}
    </p>
  );
}


function AdminMonthlyExpensesPage() {
  const { isAdmin, loading: authLoading } = useAuthSession();
  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);
  const [status, setStatus] = useState({ loading: true, refreshing: false, ready: false, error: '' });
  const [feedback, setFeedback] = useState({ type: '', message: '' });
  const [manualSectionFeedback, setManualSectionFeedback] = useState({ type: '', message: '' });
  const [snapshot, setSnapshot] = useState(createEmptySnapshot());
  const [categoryName, setCategoryName] = useState('');
  const [manualSectionDrafts, setManualSectionDrafts] = useState([createEmptyManualSection()]);
  const [savedManualSectionDrafts, setSavedManualSectionDrafts] = useState([createEmptyManualSection()]);
  const [reportEntryDrafts, setReportEntryDrafts] = useState({});
  const [savedReportEntryDrafts, setSavedReportEntryDrafts] = useState({});
  const [releaseEntryDrafts, setReleaseEntryDrafts] = useState({});
  const [savedReleaseEntryDrafts, setSavedReleaseEntryDrafts] = useState({});
  const [grossEntryDrafts, setGrossEntryDrafts] = useState({});
  const [savedGrossEntryDrafts, setSavedGrossEntryDrafts] = useState({});
  const [reportView, setReportView] = useState('monthlyRevenue');
  const [isCustomColumnsModalOpen, setIsCustomColumnsModalOpen] = useState(false);
  const [isSavingCategory, setIsSavingCategory] = useState(false);
  const [isSavingReportEntries, setIsSavingReportEntries] = useState(false);
  const [isSavingManualSections, setIsSavingManualSections] = useState(false);
  const [deletingCategoryId, setDeletingCategoryId] = useState('');

  async function loadSnapshot(year = selectedYear, month = selectedMonth) {
    setStatus((current) => ({ ...current, loading: !current.ready, refreshing: current.ready, error: '' }));

    try {
      const response = await fetchMonthlyExpenses({ year, month });
      setSnapshot(response.data || createEmptySnapshot(year, month));
      setStatus({ loading: false, refreshing: false, ready: true, error: '' });
    } catch (error) {
      setStatus((current) => ({
        ...current,
        loading: false,
        refreshing: false,
        error: error.message || 'Unable to load the monthly report page right now.'
      }));
    }
  }

  useEffect(() => {
    if (authLoading || !isAdmin) {
      return;
    }

    loadSnapshot(selectedYear, selectedMonth);
  }, [authLoading, isAdmin, selectedYear, selectedMonth]);

  useEffect(() => {
    const nextDrafts = toManualSectionDrafts(snapshot.manualSections || []);
    setManualSectionDrafts(nextDrafts);
    setSavedManualSectionDrafts(nextDrafts);
  }, [snapshot.manualSections]);

  useEffect(() => {
    const reportWithManualEntries = {
      ...(snapshot.report || createEmptyReport()),
      releaseEntries: snapshot.releaseEntries || [],
      grossEntries: snapshot.grossEntries || []
    };
    const nextDrafts = buildReportEntryDrafts(
      snapshot.report || createEmptyReport(),
      snapshot.year || selectedYear,
      snapshot.month || selectedMonth
    );
    const nextReleaseDrafts = buildReleaseEntryDrafts(
      reportWithManualEntries,
      snapshot.year || selectedYear,
      snapshot.month || selectedMonth
    );
    const nextGrossDrafts = buildGrossEntryDrafts(
      reportWithManualEntries,
      snapshot.year || selectedYear,
      snapshot.month || selectedMonth
    );
    setReportEntryDrafts(nextDrafts);
    setSavedReportEntryDrafts(nextDrafts);
    setReleaseEntryDrafts(nextReleaseDrafts);
    setSavedReleaseEntryDrafts(nextReleaseDrafts);
    setGrossEntryDrafts(nextGrossDrafts);
    setSavedGrossEntryDrafts(nextGrossDrafts);
  }, [selectedMonth, selectedYear, snapshot.grossEntries, snapshot.month, snapshot.releaseEntries, snapshot.report, snapshot.year]);

  const availablePeriodYears = useMemo(
    () =>
      [...new Set([currentYear, ...(snapshot.availableYears || [])])]
        .filter((year) => {
          const numericYear = Number(year);
          return Number.isInteger(numericYear) && numericYear >= 2000 && numericYear <= Number(currentYear);
        })
        .sort((left, right) => Number(right) - Number(left)),
    [snapshot.availableYears]
  );
  const report = snapshot.report || createEmptyReport();
  const displayReport = useMemo(
    () =>
      buildDerivedReport(
        report,
        selectedYear,
        selectedMonth,
        reportEntryDrafts,
        releaseEntryDrafts,
        grossEntryDrafts
      ),
    [grossEntryDrafts, releaseEntryDrafts, report, reportEntryDrafts, selectedMonth, selectedYear]
  );
  const hasUnsavedReportChanges = useMemo(
    () =>
      !areDraftMapsEqual(reportEntryDrafts, savedReportEntryDrafts) ||
      !areDraftMapsEqual(releaseEntryDrafts, savedReleaseEntryDrafts) ||
      !areDraftMapsEqual(grossEntryDrafts, savedGrossEntryDrafts),
    [
      grossEntryDrafts,
      releaseEntryDrafts,
      reportEntryDrafts,
      savedGrossEntryDrafts,
      savedReleaseEntryDrafts,
      savedReportEntryDrafts
    ]
  );
  const hasUnsavedManualSectionChanges = useMemo(
    () => !areManualSectionDraftsEqual(manualSectionDrafts, savedManualSectionDrafts),
    [manualSectionDrafts, savedManualSectionDrafts]
  );
  const customCategories = useMemo(
    () =>
      snapshot.categories
        .filter((category) => !category.isBuiltin)
        .sort((left, right) => {
          if (left.displayOrder !== right.displayOrder) {
            return left.displayOrder - right.displayOrder;
          }

          return left.categoryId - right.categoryId;
        }),
    [snapshot.categories]
  );
  const totalMonthlyExpenses = Number(displayReport.incomeStatement?.totalExpenses || 0);
  const monthlyRevenueToolbarState = useMemo(
    () =>
      buildMonthlyRevenueToolbarState({
        reportView,
        isSavingReportEntries,
        hasUnsavedReportChanges
      }),
    [hasUnsavedReportChanges, isSavingReportEntries, reportView]
  );

  useEffect(() => {
    if (!availablePeriodYears.includes(selectedYear)) {
      setSelectedYear(availablePeriodYears[0] || currentYear);
    }
  }, [availablePeriodYears, selectedYear]);

  useEffect(() => {
    if (reportView !== 'monthlyRevenue' && isCustomColumnsModalOpen) {
      setIsCustomColumnsModalOpen(false);
    }
  }, [isCustomColumnsModalOpen, reportView]);

  function updateManualSection(sectionIndex, nextSection) {
    setManualSectionDrafts((current) =>
      current.map((section, index) => (index === sectionIndex ? nextSection : section))
    );
  }

  function confirmDiscardUnsavedChanges() {
    if (!hasUnsavedReportChanges && !hasUnsavedManualSectionChanges) {
      return true;
    }

    if (hasUnsavedReportChanges && hasUnsavedManualSectionChanges) {
      return window.confirm(
        'You have unsaved monthly revenue and cash-advance changes. Continue and discard them?'
      );
    }

    if (hasUnsavedManualSectionChanges) {
      return window.confirm(
        'You have unsaved cash-advance changes. Continue and discard them?'
      );
    }

    return window.confirm('You have unsaved monthly revenue changes. Continue and discard them?');
  }

  function handleReportEntryChange({ entryDate, categoryId, value }) {
    if (!categoryId) {
      return;
    }

    if (value !== '' && (!Number.isFinite(Number(value)) || Number(value) < 0)) {
      return;
    }

    setReportEntryDrafts((current) => ({
      ...current,
      [buildReportEntryDraftKey(entryDate, categoryId)]: value
    }));
  }

  function handleReleaseEntryChange({ entryDate, value }) {
    if (!entryDate) {
      return;
    }

    if (value !== '' && (!Number.isFinite(Number(value)) || Number(value) < 0)) {
      return;
    }

    setReleaseEntryDrafts((current) => ({
      ...current,
      [buildReleaseEntryDraftKey(entryDate)]: value
    }));
  }

  function handleGrossEntryChange({ entryDate, value }) {
    if (!entryDate) {
      return;
    }

    if (value !== '' && (!Number.isFinite(Number(value)) || Number(value) < 0)) {
      return;
    }

    setGrossEntryDrafts((current) => ({
      ...current,
      [buildGrossEntryDraftKey(entryDate)]: value
    }));
  }

  async function handleCreateCategory(event) {
    event?.preventDefault?.();

    if (!categoryName.trim()) {
      setFeedback({ type: 'error', message: 'Enter a custom column name first.' });
      return;
    }

    if (!confirmDiscardUnsavedChanges()) {
      return;
    }

    setIsSavingCategory(true);
    setFeedback({ type: '', message: '' });

    try {
      await createExpenseCategory({ categoryName });
      setCategoryName('');
      setFeedback({ type: 'success', message: 'Custom expense column added successfully.' });
      await loadSnapshot();
    } catch (error) {
      setFeedback({ type: 'error', message: error.message || 'Unable to add category.' });
    } finally {
      setIsSavingCategory(false);
    }
  }

  async function handleDeleteCategory(categoryId) {
    if (!confirmDiscardUnsavedChanges()) {
      return;
    }

    setDeletingCategoryId(String(categoryId));
    setFeedback({ type: '', message: '' });

    try {
      await deleteExpenseCategory(categoryId);
      setFeedback({
        type: 'success',
        message: 'Custom expense column and its saved entries were deleted successfully.'
      });
      await loadSnapshot();
    } catch (error) {
      setFeedback({
        type: 'error',
        message: error.message || 'Unable to delete the selected category.'
      });
    } finally {
      setDeletingCategoryId('');
    }
  }

  async function handleSaveReportEntries() {
    setIsSavingReportEntries(true);
    setFeedback({ type: '', message: '' });

    try {
      const entries = Object.entries(reportEntryDrafts)
        .map(([key, value]) => {
          const parsed = parseReportEntryDraftKey(key);

          return {
            ...parsed,
            amount: Number(value || 0)
          };
        })
        .filter((entry) => entry.categoryId > 0 && entry.entryDate && entry.amount > 0)
        .sort((left, right) => {
          if (left.entryDate !== right.entryDate) {
            return left.entryDate.localeCompare(right.entryDate);
          }

          return left.categoryId - right.categoryId;
        });
      const releaseEntries = Object.entries(releaseEntryDrafts)
        .map(([entryDate, value]) => ({
          entryDate,
          amount: Number(value || 0)
        }))
        .filter((entry) => entry.entryDate && entry.amount > 0)
        .sort((left, right) => left.entryDate.localeCompare(right.entryDate));
      const grossEntries = Object.entries(grossEntryDrafts)
        .map(([entryDate, value]) => ({
          entryDate,
          amount: Number(value || 0)
        }))
        .filter((entry) => entry.entryDate && entry.amount > 0)
        .sort((left, right) => left.entryDate.localeCompare(right.entryDate));

      await saveMonthlyReportEntries({
        year: Number(selectedYear),
        month: Number(selectedMonth),
        entries,
        releaseEntries,
        grossEntries
      });
      setFeedback({
        type: 'success',
        message: `Monthly revenue entries saved for ${monthLabels[Number(selectedMonth) - 1]} ${selectedYear}.`
      });
      await loadSnapshot();
    } catch (error) {
      setFeedback({
        type: 'error',
        message: error.message || 'Unable to save the monthly revenue entries.'
      });
    } finally {
      setIsSavingReportEntries(false);
    }
  }

  async function handleSaveManualTables() {
    setIsSavingManualSections(true);
    setManualSectionFeedback({ type: '', message: '' });

    try {
      const response = await saveMonthlyManualSections({
        year: Number(selectedYear),
        month: Number(selectedMonth),
        sections: toManualSectionsPayload(manualSectionDrafts)
      });
      setSnapshot(response.data || createEmptySnapshot(selectedYear, selectedMonth));
      setManualSectionFeedback({
        type: 'success',
        message: `Manual report tables saved for ${monthLabels[Number(selectedMonth) - 1]} ${selectedYear}.`
      });
    } catch (error) {
      setManualSectionFeedback({
        type: 'error',
        message: error.message || 'Unable to save the manual report tables.'
      });
    } finally {
      setIsSavingManualSections(false);
    }
  }

  function handlePeriodChange(field, nextValue) {
    if (field === 'year' && nextValue === selectedYear) {
      return;
    }

    if (field === 'month' && nextValue === selectedMonth) {
      return;
    }

    if (!confirmDiscardUnsavedChanges()) {
      return;
    }

    setFeedback({ type: '', message: '' });
    setManualSectionFeedback({ type: '', message: '' });

    if (field === 'year') {
      setSelectedYear(nextValue);
      return;
    }

    setSelectedMonth(nextValue);
  }

  return (
    <section className="grid gap-5">
      {status.loading && !status.ready ? <div className={panelClass}>Loading monthly report...</div> : null}
      {status.error ? <div className="rounded-[28px] border border-rose-200 bg-rose-50 px-5 py-4 text-sm font-medium text-rose-700">{status.error}</div> : null}
      {status.ready ? (
        <>
          <article className={panelClass}>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Monthly Report</p>
                <h3 className="mt-2 text-xl font-semibold text-slate-900">Client-Facing Monthly Revenue And Income Statement</h3>
                <p className="mt-2 text-sm leading-6 text-slate-500">
                  Edit expense columns directly in the monthly revenue sheet, then print the same spreadsheet-style layout your clients already use manually.
                </p>
              </div>
              <div className="flex flex-wrap items-end gap-3">
                <label className="grid gap-2 text-sm font-medium text-slate-700">
                  <span>Year</span>
                  <select className={inputClass} value={selectedYear} onChange={(event) => handlePeriodChange('year', event.target.value)}>
                    {availablePeriodYears.map((year) => <option key={year} value={year}>{year}</option>)}
                  </select>
                </label>
                <label className="grid gap-2 text-sm font-medium text-slate-700">
                  <span>Month</span>
                  <select className={inputClass} value={selectedMonth} onChange={(event) => handlePeriodChange('month', event.target.value)}>
                    {monthValues.map((monthValue) => <option key={monthValue} value={monthValue}>{monthLabels[Number(monthValue) - 1]}</option>)}
                  </select>
                </label>
              </div>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <div className="rounded-[22px] border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">Period</p>
                <p className="mt-2 font-semibold text-slate-900">{monthLabels[Number(selectedMonth) - 1]} {selectedYear}</p>
              </div>
              <div className="rounded-[22px] border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">Interest Income</p>
                <p className="mt-2 font-semibold text-slate-900">{formatCurrency(displayReport.incomeStatement?.revenueAmount)}</p>
              </div>
              <div className="rounded-[22px] border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">Total Expenses</p>
                <p className="mt-2 font-semibold text-slate-900">{formatCurrency(totalMonthlyExpenses)}</p>
              </div>
              <div className="rounded-[22px] border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">Status</p>
                <p className={`mt-2 font-semibold ${hasUnsavedReportChanges ? 'text-amber-700' : 'text-slate-900'}`}>
                  {status.refreshing ? 'Refreshing monthly report...' : hasUnsavedReportChanges ? 'Unsaved sheet changes' : 'Sheet entries up to date'}
                </p>
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-3 rounded-[22px] bg-slate-100/80 p-2 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex flex-wrap gap-3">
                <button type="button" className={`rounded-full px-5 py-3 text-sm font-semibold transition ${reportView === 'monthlyRevenue' ? 'bg-white text-slate-900 shadow-[0_12px_30px_rgba(148,163,184,0.18)]' : 'text-slate-600 hover:bg-white/70'}`} onClick={() => setReportView('monthlyRevenue')}>Monthly Revenue Sheet</button>
                <button type="button" className={`rounded-full px-5 py-3 text-sm font-semibold transition ${reportView === 'incomeStatement' ? 'bg-white text-slate-900 shadow-[0_12px_30px_rgba(148,163,184,0.18)]' : 'text-slate-600 hover:bg-white/70'}`} onClick={() => setReportView('incomeStatement')}>Income Statement</button>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-3">
                {monthlyRevenueToolbarState.showRevenueActions ? (
                  <>
                    <ConfirmActionButton
                      label={monthlyRevenueToolbarState.saveLabel}
                      confirmLabel="Confirm Save"
                      pendingLabel="Saving..."
                      title="Save these monthly revenue expense entries?"
                      message={`This will replace the saved expense entries for ${monthLabels[Number(selectedMonth) - 1]} ${selectedYear}.`}
                      className="rounded-full bg-gradient-to-r from-emerald-500 to-emerald-600 px-5 py-3 text-sm font-semibold text-white transition hover:from-emerald-600 hover:to-emerald-700 disabled:opacity-70"
                      confirmClassName="rounded-full bg-gradient-to-r from-emerald-500 to-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:from-emerald-600 hover:to-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
                      onConfirm={handleSaveReportEntries}
                      disabled={monthlyRevenueToolbarState.saveDisabled}
                      isPending={isSavingReportEntries}
                    />
                    <button
                      type="button"
                      className="rounded-full border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                      onClick={() => setIsCustomColumnsModalOpen(true)}
                    >
                      Manage Custom Columns
                    </button>
                  </>
                ) : null}

                <button type="button" className="rounded-full border border-emerald-200 bg-emerald-50 px-5 py-3 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-100" onClick={() => window.print()}>Print Report</button>
              </div>
            </div>

            <div className="mt-6">
              {reportView === 'monthlyRevenue' ? (
                <div className="grid gap-4">
                  {renderFeedbackBanner(feedback)}
                  <MonthlyRevenueReportSheet
                    monthLabel={monthLabels[Number(selectedMonth) - 1]}
                    year={selectedYear}
                    month={selectedMonth}
                    categoryColumns={
                      displayReport.monthlyRevenue?.categoryColumns ||
                      createEmptyReport().monthlyRevenue.categoryColumns
                    }
                    rows={displayReport.monthlyRevenue?.rows || []}
                    totals={displayReport.monthlyRevenue?.totals || createEmptyReport().monthlyRevenue.totals}
                    formatAmount={formatReportAmount}
                    onReleaseAmountChange={handleReleaseEntryChange}
                    onGrossAmountChange={handleGrossEntryChange}
                    onExpenseAmountChange={handleReportEntryChange}
                  />
                </div>
              ) : (
                <div className="grid gap-6 xl:grid-cols-[minmax(0,1.2fr)_360px]">
                  <MonthlyIncomeStatementSheet
                    monthLabel={monthLabels[Number(selectedMonth) - 1]}
                    year={selectedYear}
                    incomeStatement={displayReport.incomeStatement || createEmptyReport().incomeStatement}
                    manualSections={snapshot.manualSections || []}
                    formatAmount={formatReportAmount}
                    formatDate={formatManualDate}
                  />
                  <MonthlyManualSectionsEditor
                    sections={manualSectionDrafts}
                    isSaving={isSavingManualSections}
                    feedback={manualSectionFeedback}
                    hasUnsavedChanges={hasUnsavedManualSectionChanges}
                    onSectionNameChange={(sectionIndex, value) => updateManualSection(sectionIndex, { ...manualSectionDrafts[sectionIndex], sectionName: value })}
                    onEntryChange={(sectionIndex, entryIndex, field, value) =>
                      updateManualSection(sectionIndex, {
                        ...manualSectionDrafts[sectionIndex],
                        entries: manualSectionDrafts[sectionIndex].entries.map((entry, currentEntryIndex) =>
                          currentEntryIndex === entryIndex ? { ...entry, [field]: value } : entry
                        )
                      })
                    }
                    onAddSection={() => setManualSectionDrafts((current) => [...current, createEmptyManualSection()])}
                    onRemoveSection={(sectionIndex) =>
                      setManualSectionDrafts((current) => {
                        const nextSections = current.filter((_, index) => index !== sectionIndex);
                        return nextSections.length > 0 ? nextSections : [createEmptyManualSection()];
                      })
                    }
                    onAddRow={(sectionIndex) =>
                      updateManualSection(sectionIndex, {
                        ...manualSectionDrafts[sectionIndex],
                        entries: [...manualSectionDrafts[sectionIndex].entries, { amount: '', entryDate: '' }]
                      })
                    }
                    onRemoveRow={(sectionIndex, entryIndex) =>
                      updateManualSection(sectionIndex, {
                        ...manualSectionDrafts[sectionIndex],
                        entries:
                          manualSectionDrafts[sectionIndex].entries.filter((_, currentEntryIndex) => currentEntryIndex !== entryIndex).length > 0
                            ? manualSectionDrafts[sectionIndex].entries.filter((_, currentEntryIndex) => currentEntryIndex !== entryIndex)
                            : [{ amount: '', entryDate: '' }]
                      })
                    }
                    onSave={handleSaveManualTables}
                  />
                </div>
              )}
            </div>
          </article>

          <MonthlyCustomColumnsModal
            isOpen={isCustomColumnsModalOpen}
            onRequestClose={() => setIsCustomColumnsModalOpen(false)}
            categoryName={categoryName}
            onCategoryNameChange={setCategoryName}
            onCreateCategory={handleCreateCategory}
            customCategories={customCategories}
            deletingCategoryId={deletingCategoryId}
            onDeleteCategory={handleDeleteCategory}
            isSavingCategory={isSavingCategory}
            feedback={feedback}
            inputClass={inputClass}
          />

          <MonthlyExpensePrintLayout
            selectedYear={selectedYear}
            selectedMonth={selectedMonth}
            monthLabels={monthLabels}
            report={displayReport}
            manualSections={snapshot.manualSections || []}
            formatAmount={formatReportAmount}
            formatDate={formatManualDate}
          />
        </>
      ) : null}
    </section>
  );
}

export default AdminMonthlyExpensesPage;
