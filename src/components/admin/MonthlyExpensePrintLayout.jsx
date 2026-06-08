import MonthlyIncomeStatementSheet from './MonthlyIncomeStatementSheet';
import MonthlyRevenueReportSheet from './MonthlyRevenueReportSheet';

function MonthlyExpensePrintLayout({
  selectedYear,
  selectedMonth,
  monthLabels,
  report,
  manualSections,
  formatAmount,
  formatDate
}) {
  const monthLabel = monthLabels[Number(selectedMonth) - 1];

  return (
    <section className="print-only">
      <article className="print-page print-page--landscape bg-white">
        <div className="monthly-report-landscape-canvas">
          <MonthlyRevenueReportSheet
            monthLabel={monthLabel}
            year={selectedYear}
            month={selectedMonth}
            categoryColumns={report.monthlyRevenue?.categoryColumns || []}
            rows={report.monthlyRevenue?.rows || []}
            totals={report.monthlyRevenue?.totals || {}}
            formatAmount={formatAmount}
            layoutMode="print"
          />
        </div>
      </article>

      <article className="print-page print-page--portrait bg-white p-6">
        <MonthlyIncomeStatementSheet
          monthLabel={monthLabel}
          year={selectedYear}
          incomeStatement={report.incomeStatement || {}}
          manualSections={manualSections || []}
          formatAmount={formatAmount}
          formatDate={formatDate}
          layoutMode="print"
        />
      </article>
    </section>
  );
}

export default MonthlyExpensePrintLayout;
