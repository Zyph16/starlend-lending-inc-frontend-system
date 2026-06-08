import { useRef } from 'react';
import useDragToScroll from '../../hooks/useDragToScroll';

function renderReportAmount(value, formatter) {
  const amount = Number(value || 0);

  return amount !== 0 ? formatter(amount) : '';
}

function MonthlyRevenueReportSheet({
  monthLabel,
  year,
  month,
  categoryColumns = [],
  rows,
  totals,
  formatAmount,
  layoutMode = 'screen',
  onReleaseAmountChange,
  onGrossAmountChange,
  onExpenseAmountChange
}) {
  const scrollAreaRef = useRef(null);
  const isEditable = layoutMode === 'screen' && typeof onExpenseAmountChange === 'function';
  const isReleaseEditable = layoutMode === 'screen' && typeof onReleaseAmountChange === 'function';
  const isGrossEditable = layoutMode === 'screen' && typeof onGrossAmountChange === 'function';
  useDragToScroll(scrollAreaRef, { enabled: layoutMode !== 'print' });
  const wrapperClass =
    layoutMode === 'print'
      ? 'h-full overflow-hidden border border-slate-400 bg-white'
      : 'overflow-auto rounded-[24px] border border-slate-200 bg-white shadow-[0_18px_48px_rgba(148,163,184,0.12)] cursor-grab active:cursor-grabbing';
  const tableClass =
    layoutMode === 'print'
      ? 'w-full border-collapse table-fixed text-[10px] leading-tight text-slate-900'
      : 'w-full min-w-[1180px] border-collapse text-[12px] leading-tight text-slate-900';

  return (
    <div ref={scrollAreaRef} className={wrapperClass}>
      <div className="flex items-center justify-center border-b border-slate-400 bg-[#ecd90d] px-4 py-2 text-center">
        <p className="text-sm font-bold uppercase tracking-[0.14em] text-slate-900">
          {monthLabel.toUpperCase()} {year}
        </p>
      </div>

      <table className={tableClass}>
        <thead>
          <tr>
            <th className="border border-slate-400 bg-slate-100 px-2 py-2 text-left font-bold">
              Days
            </th>
            <th className="border border-slate-400 bg-slate-100 px-2 py-2 text-center font-bold">
              Amount Release net
            </th>
            <th className="border border-slate-400 bg-[#d9750c] px-2 py-2 text-center font-bold text-slate-900">
              Gross Amount
            </th>
            <th className="border border-slate-400 bg-[#f2dfb6] px-2 py-2 text-center font-bold">
              Interest Income
            </th>
            {categoryColumns.map((column) => (
              <th
                key={`monthly-report-header-${column.key}`}
                className="border border-slate-300 bg-[#eef0f5] px-2 py-2 text-center font-bold"
              >
                {column.label}
              </th>
            ))}
            <th className="border border-slate-400 bg-[#d9750c] px-2 py-2 text-center font-bold">
              Net Income
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const isSubtotalRow = row.rowType === 'subtotal';
            const baseCellClass = isSubtotalRow
              ? 'border border-slate-400 px-2 py-2 text-right font-semibold'
              : 'border border-slate-300 px-2 py-1.5 text-right';
            const labelCellClass = isSubtotalRow
              ? 'border border-slate-400 bg-[#fff2b8] px-2 py-2 text-left font-bold uppercase tracking-[0.08em]'
              : 'border border-slate-300 px-2 py-1.5 text-left';

            return (
              <tr
                key={`monthly-report-row-${row.rowType}-${row.periodKey || row.day}`}
                className={isSubtotalRow ? 'bg-[#fff8d4]' : ''}
              >
                <td className={labelCellClass}>
                  {isSubtotalRow ? row.label : row.day}
                </td>
                <td className={baseCellClass}>
                  {isReleaseEditable && !isSubtotalRow ? (
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      inputMode="decimal"
                      className="w-full border-0 bg-transparent text-right outline-none no-spinner"
                      value={Number(row.amountReleaseNet || 0) === 0 ? '' : String(row.amountReleaseNet)}
                      onChange={(event) =>
                        onReleaseAmountChange({
                          day: row.day,
                          entryDate: `${year}-${String(month).padStart(2, '0')}-${String(row.day).padStart(2, '0')}`,
                          value: event.target.value
                        })
                      }
                      aria-label={`Amount Release net for day ${row.day}`}
                      placeholder="0"
                    />
                  ) : (
                    renderReportAmount(row.amountReleaseNet, formatAmount)
                  )}
                </td>
                <td
                  className={`${baseCellClass} ${isSubtotalRow ? 'bg-[#f5d37c]' : 'bg-[#e38a18]'}`}
                >
                  {isGrossEditable && !isSubtotalRow ? (
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      inputMode="decimal"
                      className="w-full border-0 bg-transparent text-right outline-none no-spinner"
                      value={Number(row.grossAmount || 0) === 0 ? '' : String(row.grossAmount)}
                      onChange={(event) =>
                        onGrossAmountChange({
                          day: row.day,
                          entryDate: `${year}-${String(month).padStart(2, '0')}-${String(row.day).padStart(2, '0')}`,
                          value: event.target.value
                        })
                      }
                      aria-label={`Gross Amount for day ${row.day}`}
                      placeholder="0"
                    />
                  ) : (
                    renderReportAmount(row.grossAmount, formatAmount)
                  )}
                </td>
                <td
                  className={`${baseCellClass} ${isSubtotalRow ? 'bg-[#f7ebc9]' : 'bg-[#f5e5c2]'}`}
                >
                  {renderReportAmount(row.interestIncome, formatAmount)}
                </td>
                {categoryColumns.map((column) => (
                  <td
                    key={`monthly-report-cell-${row.rowType}-${row.periodKey || row.day}-${column.key}`}
                    className={`${baseCellClass} ${isSubtotalRow ? 'bg-[#f5f7fb]' : 'bg-[#f8fafc]'}`}
                  >
                    {isEditable && !isSubtotalRow ? (
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        inputMode="decimal"
                        className="w-full border-0 bg-transparent text-right outline-none no-spinner"
                        value={Number(row[column.key] || 0) === 0 ? '' : String(row[column.key])}
                        onChange={(event) =>
                          onExpenseAmountChange({
                            categoryId: column.categoryId,
                            day: row.day,
                            entryDate: `${year}-${String(month).padStart(2, '0')}-${String(row.day).padStart(2, '0')}`,
                            value: event.target.value
                          })
                        }
                        aria-label={`${column.label} for day ${row.day}`}
                        placeholder="0"
                      />
                    ) : (
                      renderReportAmount(row[column.key], formatAmount)
                    )}
                  </td>
                ))}
                <td
                  className={`${baseCellClass} ${isSubtotalRow ? 'bg-[#f4be53]' : 'bg-[#eba11b]'}`}
                >
                  {renderReportAmount(row.netIncome, formatAmount)}
                </td>
              </tr>
            );
          })}
          <tr className="border-t-[3px] border-slate-700">
            <td className="border border-slate-400 px-2 py-2 text-left font-bold">Total</td>
            <td className="border border-slate-400 px-2 py-2 text-right font-bold">
              {renderReportAmount(totals.amountReleaseNet, formatAmount)}
            </td>
            <td className="border border-slate-400 bg-[#e38a18] px-2 py-2 text-right font-bold">
              {renderReportAmount(totals.grossAmount, formatAmount)}
            </td>
            <td className="border border-slate-400 bg-[#f5e5c2] px-2 py-2 text-right font-bold">
              {renderReportAmount(totals.interestIncome, formatAmount)}
            </td>
            {categoryColumns.map((column) => (
              <td
                key={`monthly-report-total-${column.key}`}
                className="border border-slate-400 bg-[#f8fafc] px-2 py-2 text-right font-bold"
              >
                {renderReportAmount(totals[column.key], formatAmount)}
              </td>
            ))}
            <td className="border border-slate-400 bg-[#eba11b] px-2 py-2 text-right font-bold">
              {renderReportAmount(totals.netIncome, formatAmount)}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

export default MonthlyRevenueReportSheet;
