export function buildMonthlyRevenueToolbarState({
  reportView,
  isSavingReportEntries,
  hasUnsavedReportChanges
}) {
  return {
    showRevenueActions: reportView === 'monthlyRevenue',
    saveLabel: isSavingReportEntries
      ? 'Saving...'
      : hasUnsavedReportChanges
        ? 'Save Sheet Entries'
        : 'Saved',
    saveDisabled: isSavingReportEntries || !hasUnsavedReportChanges
  };
}
