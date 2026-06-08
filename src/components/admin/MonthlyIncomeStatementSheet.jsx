function renderAmount(value, formatter) {
  const amount = Number(value || 0);

  return amount !== 0 ? formatter(amount) : '';
}

function getMonthName(monthLabel) {
  return String(monthLabel || '').trim() || 'Month';
}

function getMonthEndDay(monthLabel, year) {
  const date = new Date(`${getMonthName(monthLabel)} 1, ${year}`);

  if (Number.isNaN(date.getTime())) {
    return 31;
  }

  return new Date(Number(year), date.getMonth() + 1, 0).getDate();
}

function getMonthRangeLabel(monthLabel, year) {
  const monthName = getMonthName(monthLabel);
  return `${monthName.toUpperCase()} 1-${getMonthEndDay(monthName, year)}, ${year}`;
}

function getNetIncomeDateLabel(monthLabel, year) {
  const monthName = getMonthName(monthLabel);
  return `${monthName.toUpperCase()} ${getMonthEndDay(monthName, year)}, ${year}`;
}

function getIncomeStatementRows(incomeStatement) {
  const expenses = {
    supplies: 0,
    utilities: 0,
    salaryAndBonuses: 0,
    serviceVehicleExpenses: 0,
    miscellaneous: 0,
    ...(incomeStatement?.expenses || {})
  };
  const additionalExpenses = Array.isArray(incomeStatement?.additionalExpenses)
    ? incomeStatement.additionalExpenses
    : [];

  return [
    { key: 'supplies', label: 'Supplies', amount: expenses.supplies },
    { key: 'utilities', label: 'Utilities', amount: expenses.utilities },
    { key: 'salary-and-bonuses', label: 'Salary & Bonuses', amount: expenses.salaryAndBonuses },
    {
      key: 'service-vehicle-expenses',
      label: 'Service Vehicle Expenses',
      amount: expenses.serviceVehicleExpenses
    },
    { key: 'miscellaneous', label: 'Miscellaneous', amount: expenses.miscellaneous },
    ...additionalExpenses.map((expense) => ({
      key: expense.key,
      label: expense.label,
      amount: expense.amount
    }))
  ];
}

function ManualCashAdvanceTable({ section, formatAmount, formatDate }) {
  return (
    <section className="income-statement-cash-section">
      <div className="income-statement-cash-title">
        {String(section.sectionName || '').toUpperCase()}:
      </div>
      <table>
        <thead>
          <tr>
            <th className="income-statement-cash-currency">&nbsp;</th>
            <th>Cash Advance/Amount</th>
            <th>Date</th>
          </tr>
        </thead>
        <tbody>
          {section.entries.map((entry) => (
            <tr key={entry.manualEntryId || `${section.sectionName}-${entry.entryDate}-${entry.amount}`}>
              <td className="income-statement-cash-currency">
                {Number(entry.amount || 0) !== 0 ? '\u20b1' : ''}
              </td>
              <td className="income-statement-cash-amount">
                {renderAmount(entry.amount, formatAmount)}
              </td>
              <td className="income-statement-cash-date">
                {formatDate(entry.entryDate)}
              </td>
            </tr>
          ))}
          <tr className="income-statement-cash-total">
            <td>Total:</td>
            <td className="income-statement-cash-amount">
              {renderAmount(section.totalAmount, formatAmount)}
            </td>
            <td>&nbsp;</td>
          </tr>
        </tbody>
      </table>
    </section>
  );
}

function MonthlyIncomeStatementPrintSheet({
  monthLabel,
  year,
  incomeStatement,
  manualSections,
  formatAmount,
  formatDate
}) {
  const expenseRows = getIncomeStatementRows(incomeStatement);

  return (
    <div className="income-statement-print-sheet">
      <header className="income-statement-print-header">
        <p>STARLEND LENDING INC</p>
        <p>INCOME STATEMENT</p>
        <p>{getMonthRangeLabel(monthLabel, year)}</p>
      </header>

      <section className="income-statement-print-summary">
        <div className="income-statement-print-label income-statement-print-revenue-label">
          Revenue:
        </div>
        <div className="income-statement-print-revenue-name">
          Interest Income
        </div>
        <div className="income-statement-print-revenue-amount">
          {renderAmount(incomeStatement?.revenueAmount, formatAmount)}
        </div>

        <div className="income-statement-print-label income-statement-print-expenses-label">
          Expenses
        </div>
        <div className="income-statement-print-expenses">
          {expenseRows.map((expense) => (
            <div key={`income-statement-print-expense-${expense.key}`} className="income-statement-print-expense-row">
              <span>{expense.label}</span>
              <span>{renderAmount(expense.amount, formatAmount)}</span>
            </div>
          ))}
        </div>
        <div className="income-statement-print-total-expenses">
          {renderAmount(incomeStatement?.totalExpenses, formatAmount)}
        </div>

        <div className="income-statement-print-label income-statement-print-net-label">
          Net Income, {getNetIncomeDateLabel(monthLabel, year)}
        </div>
        <div className="income-statement-print-net-amount">
          {renderAmount(incomeStatement?.netIncome, formatAmount)}
        </div>
      </section>

      <section className="income-statement-cash-area">
        {manualSections.map((section) => (
          <ManualCashAdvanceTable
            key={section.manualSectionId || section.sectionName}
            section={section}
            formatAmount={formatAmount}
            formatDate={formatDate}
          />
        ))}
      </section>
    </div>
  );
}

function MonthlyIncomeStatementSheet({
  monthLabel,
  year,
  incomeStatement,
  manualSections,
  formatAmount,
  formatDate,
  layoutMode = 'screen'
}) {
  const expenseRows = getIncomeStatementRows(incomeStatement);

  if (layoutMode === 'print') {
    return (
      <MonthlyIncomeStatementPrintSheet
        monthLabel={monthLabel}
        year={year}
        incomeStatement={incomeStatement || {}}
        manualSections={manualSections || []}
        formatAmount={formatAmount}
        formatDate={formatDate}
      />
    );
  }

  const wrapperClass =
    'rounded-[24px] border border-slate-200 bg-white p-6 shadow-[0_18px_48px_rgba(148,163,184,0.12)]';

  return (
    <div className={wrapperClass}>
      <div className="mx-auto max-w-4xl">
        <div className="text-center">
          <p className="text-base font-semibold uppercase tracking-[0.08em] text-slate-900">
            STARLEND LENDING INC
          </p>
          <p className="text-base font-semibold uppercase tracking-[0.08em] text-slate-900">
            Income Statement
          </p>
          <p className="text-sm font-semibold uppercase tracking-[0.08em] text-slate-900">
            {getMonthRangeLabel(monthLabel, year)}
          </p>
        </div>

        <div className="mt-12 grid gap-6 text-sm text-slate-900 md:grid-cols-[160px_minmax(0,1fr)]">
          <p className="font-semibold uppercase">Revenue:</p>
          <div className="grid gap-3">
            <div className="grid grid-cols-[1fr_auto] items-end gap-6">
              <p className="font-medium uppercase">Interest Income</p>
              <p className="min-w-[180px] border-b border-slate-900 text-right font-semibold">
                {renderAmount(incomeStatement.revenueAmount, formatAmount)}
              </p>
            </div>
          </div>

          <p className="font-semibold uppercase">Expenses</p>
          <div className="grid gap-2">
            {expenseRows.map((expense, expenseIndex) => (
              <div
                key={`income-statement-expense-${expense.key}`}
                className="grid grid-cols-[1fr_auto] items-end gap-6"
              >
                <p className="uppercase">{expense.label}</p>
                {expenseIndex === expenseRows.length - 1 ? (
                  <div className="min-w-[180px] border-b border-slate-400 text-right">
                    {renderAmount(expense.amount, formatAmount)}
                  </div>
                ) : (
                  <p>{renderAmount(expense.amount, formatAmount)}</p>
                )}
              </div>
            ))}
            <div className="grid grid-cols-[1fr_auto] items-end gap-6">
              <p />
              <p className="text-right font-semibold">
                {renderAmount(incomeStatement.totalExpenses, formatAmount)}
              </p>
            </div>
          </div>

          <p className="font-semibold uppercase">Net Income, {getNetIncomeDateLabel(monthLabel, year)}</p>
          <div className="grid grid-cols-[1fr_auto] items-end gap-6">
            <p />
            <p className="min-w-[180px] border-t-2 border-slate-900 text-right text-base font-bold">
              {renderAmount(incomeStatement.netIncome, formatAmount)}
            </p>
          </div>
        </div>
      </div>

      <div className="mt-14 grid gap-6 lg:grid-cols-2">
        {manualSections.length > 0 ? (
          manualSections.map((section) => (
            <section
              key={section.manualSectionId || section.sectionName}
              className="overflow-hidden rounded-[18px] border border-slate-300"
            >
              <div className="border-b border-slate-300 bg-[#dbc70a] px-4 py-2">
                <p className="text-sm font-bold uppercase text-slate-900">
                  {section.sectionName}
                </p>
              </div>
              <table className="w-full border-collapse text-sm text-slate-900">
                <thead>
                  <tr className="bg-[#c7ccd8]">
                    <th className="border border-slate-300 px-2 py-2 text-center font-semibold">
                      &nbsp;
                    </th>
                    <th className="border border-slate-300 px-3 py-2 text-center font-semibold">
                      Cash Advance/Amount
                    </th>
                    <th className="border border-slate-300 px-3 py-2 text-center font-semibold">
                      Date
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {section.entries.map((entry) => (
                    <tr key={entry.manualEntryId || `${section.sectionName}-${entry.entryDate}-${entry.amount}`}>
                      <td className="border border-slate-300 px-2 py-2 text-center">
                        {entry.amount ? '\u20b1' : ''}
                      </td>
                      <td className="border border-slate-300 px-3 py-2 text-center">
                        {renderAmount(entry.amount, formatAmount)}
                      </td>
                      <td className="border border-slate-300 px-3 py-2 text-center">
                        {formatDate(entry.entryDate)}
                      </td>
                    </tr>
                  ))}
                  <tr>
                    <td colSpan={2} className="border border-slate-300 px-3 py-2 font-semibold uppercase">
                      Total:
                    </td>
                    <td className="border border-slate-300 px-3 py-2 text-right font-semibold">
                      {renderAmount(section.totalAmount, formatAmount)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </section>
          ))
        ) : (
          <div className="rounded-[18px] border border-dashed border-slate-300 bg-slate-50 px-5 py-8 text-sm text-slate-500">
            Add cash-advance sections to show the lower tables from the reference image.
          </div>
        )}
      </div>
    </div>
  );
}

export default MonthlyIncomeStatementSheet;
