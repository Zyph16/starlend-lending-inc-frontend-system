const reportEntryKeySeparator = '::';
const manualReleaseInterestRate = 0.16;

export function createEmptyReport() {
  return {
    monthlyRevenue: {
      categoryColumns: [
        { key: 'supplies', label: 'Supplies', isBuiltin: true, categoryId: 1 },
        { key: 'utilities', label: 'Utilities', isBuiltin: true, categoryId: 2 },
        { key: 'salaryAndBonuses', label: 'Salary & Bonuses', isBuiltin: true, categoryId: 3 },
        { key: 'serviceVehicleExpenses', label: 'Service Vehicle Expenses', isBuiltin: true, categoryId: 4 },
        { key: 'miscellaneous', label: 'Miscellaneous', isBuiltin: true, categoryId: 5 }
      ],
      rows: [],
      totals: {
        amountReleaseNet: 0,
        grossAmount: 0,
        interestIncome: 0,
        supplies: 0,
        utilities: 0,
        salaryAndBonuses: 0,
        serviceVehicleExpenses: 0,
        miscellaneous: 0,
        netIncome: 0
      }
    },
    incomeStatement: {
      revenueAmount: 0,
      expenses: {
        supplies: 0,
        utilities: 0,
        salaryAndBonuses: 0,
        serviceVehicleExpenses: 0,
        miscellaneous: 0
      },
      additionalExpenses: [],
      totalExpenses: 0,
      netIncome: 0
    }
  };
}

function buildDateKey(year, month, day) {
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function buildReportEntryDraftKey(entryDate, categoryId) {
  return `${entryDate}${reportEntryKeySeparator}${categoryId}`;
}

export function buildReleaseEntryDraftKey(entryDate) {
  return String(entryDate || '');
}

export function buildGrossEntryDraftKey(entryDate) {
  return String(entryDate || '');
}

export function parseReportEntryDraftKey(key) {
  const [entryDate, categoryId] = String(key || '').split(reportEntryKeySeparator);

  return {
    entryDate: entryDate || '',
    categoryId: Number(categoryId || 0)
  };
}

export function buildReleaseEntryDrafts(report, year, month) {
  const rows = report?.monthlyRevenue?.rows || [];
  const savedReleaseEntries = report?.releaseEntries || [];
  const amountByDate = new Map(
    savedReleaseEntries.map((entry) => [entry.entryDate, Number(entry.amount || 0)])
  );
  const drafts = {};

  rows
    .filter((row) => row.rowType === 'day')
    .forEach((row) => {
      const entryDate = buildDateKey(year, month, row.day);
      const amount = Number(amountByDate.get(entryDate) || 0);
      drafts[buildReleaseEntryDraftKey(entryDate)] = amount > 0 ? String(amount) : '';
    });

  return drafts;
}

export function buildGrossEntryDrafts(report, year, month) {
  const rows = report?.monthlyRevenue?.rows || [];
  const savedGrossEntries = report?.grossEntries || [];
  const amountByDate = new Map(
    savedGrossEntries.map((entry) => [entry.entryDate, Number(entry.amount || 0)])
  );
  const drafts = {};

  rows
    .filter((row) => row.rowType === 'day')
    .forEach((row) => {
      const entryDate = buildDateKey(year, month, row.day);
      const amount = Number(amountByDate.get(entryDate) || 0);
      drafts[buildGrossEntryDraftKey(entryDate)] = amount > 0 ? String(amount) : '';
    });

  return drafts;
}

export function buildReportEntryDrafts(report, year, month) {
  const categoryColumns = report?.monthlyRevenue?.categoryColumns || [];
  const rows = report?.monthlyRevenue?.rows || [];
  const drafts = {};

  rows
    .filter((row) => row.rowType === 'day')
    .forEach((row) => {
      categoryColumns.forEach((column) => {
        if (!column.categoryId) {
          return;
        }

        const key = buildReportEntryDraftKey(
          buildDateKey(year, month, row.day),
          column.categoryId
        );
        const amount = Number(row[column.key] || 0);
        drafts[key] = amount > 0 ? String(amount) : '';
      });
    });

  return drafts;
}

export function areDraftMapsEqual(left = {}, right = {}) {
  const keys = [...new Set([...Object.keys(left), ...Object.keys(right)])];

  return keys.every((key) => String(left[key] || '') === String(right[key] || ''));
}

export function buildDerivedReport(
  report,
  year,
  month,
  draftValues = {},
  releaseDraftValues = {},
  grossDraftValues = {}
) {
  const fallbackReport = createEmptyReport();
  const sourceReport = report || fallbackReport;
  const categoryColumns =
    sourceReport.monthlyRevenue?.categoryColumns || fallbackReport.monthlyRevenue.categoryColumns;
  const sourceRows = sourceReport.monthlyRevenue?.rows || [];
  const dayRows = sourceRows
    .filter((row) => row.rowType === 'day')
    .map((row) => {
      const nextRow = { ...row };

      categoryColumns.forEach((column) => {
        const draftKey = buildReportEntryDraftKey(
          buildDateKey(year, month, row.day),
          column.categoryId
        );
        nextRow[column.key] = Number(draftValues[draftKey] || 0);
      });

      const releaseDraftKey = buildReleaseEntryDraftKey(buildDateKey(year, month, row.day));
      const releaseDraftValue = Object.prototype.hasOwnProperty.call(
        releaseDraftValues,
        releaseDraftKey
      )
        ? releaseDraftValues[releaseDraftKey]
        : row.amountReleaseNet;
      nextRow.amountReleaseNet = Number(releaseDraftValue || 0);
      nextRow.interestIncome = nextRow.amountReleaseNet * manualReleaseInterestRate;

      const grossDraftKey = buildGrossEntryDraftKey(buildDateKey(year, month, row.day));
      const grossDraftValue = Object.prototype.hasOwnProperty.call(
        grossDraftValues,
        grossDraftKey
      )
        ? grossDraftValues[grossDraftKey]
        : row.grossAmount;
      nextRow.grossAmount = Number(grossDraftValue || 0);

      return nextRow;
    });

  if (dayRows.length === 0) {
    return {
      monthlyRevenue: {
        categoryColumns,
        rows: sourceRows,
        totals: sourceReport.monthlyRevenue?.totals || fallbackReport.monthlyRevenue.totals
      },
      incomeStatement: sourceReport.incomeStatement || fallbackReport.incomeStatement
    };
  }

  function createSubtotalRow(startDay, endDay, periodKey, label) {
    const subtotalRow = {
      rowType: 'subtotal',
      periodKey,
      label,
      isHighlighted: true,
      day: endDay,
      amountReleaseNet: 0,
      grossAmount: 0,
      interestIncome: 0,
      netIncome: 0
    };

    categoryColumns.forEach((column) => {
      subtotalRow[column.key] = 0;
    });

    dayRows
      .filter((row) => row.day >= startDay && row.day <= endDay)
      .forEach((row) => {
        subtotalRow.amountReleaseNet += Number(row.amountReleaseNet || 0);
        subtotalRow.grossAmount += Number(row.grossAmount || 0);
        subtotalRow.interestIncome += Number(row.interestIncome || 0);
        categoryColumns.forEach((column) => {
          subtotalRow[column.key] += Number(row[column.key] || 0);
        });
      });

    subtotalRow.netIncome =
      subtotalRow.interestIncome -
      categoryColumns.reduce((sum, column) => sum + Number(subtotalRow[column.key] || 0), 0);

    return subtotalRow;
  }

  const lastDay = dayRows[dayRows.length - 1]?.day || 0;
  const firstHalfSubtotal = createSubtotalRow(1, Math.min(15, lastDay), 'first-half', 'First Net');
  const secondHalfSubtotal = createSubtotalRow(
    Math.min(16, lastDay),
    lastDay,
    'second-half',
    'Second Net'
  );

  const rows = [];
  dayRows.forEach((row) => {
    rows.push(row);

    if (row.day === 15 && lastDay >= 15) {
      rows.push(firstHalfSubtotal);
    }

    if (row.day === lastDay) {
      rows.push(secondHalfSubtotal);
    }
  });

  const totals = {
    amountReleaseNet: 0,
    grossAmount: 0,
    interestIncome: 0,
    netIncome: 0
  };

  categoryColumns.forEach((column) => {
    totals[column.key] = 0;
  });

  dayRows.forEach((row) => {
    totals.amountReleaseNet += Number(row.amountReleaseNet || 0);
    totals.grossAmount += Number(row.grossAmount || 0);
    totals.interestIncome += Number(row.interestIncome || 0);
    categoryColumns.forEach((column) => {
      totals[column.key] += Number(row[column.key] || 0);
    });
  });

  totals.netIncome =
    totals.interestIncome -
    categoryColumns.reduce((sum, column) => sum + Number(totals[column.key] || 0), 0);

  const builtinExpenseKeys = [
    'supplies',
    'utilities',
    'salaryAndBonuses',
    'serviceVehicleExpenses',
    'miscellaneous'
  ];
  const expenseTotals = builtinExpenseKeys.reduce((result, expenseKey) => {
    result[expenseKey] = Number(totals[expenseKey] || 0);
    return result;
  }, {});
  const additionalExpenses = categoryColumns
    .filter((column) => !column.isBuiltin)
    .map((column) => ({
      key: column.key,
      label: column.label,
      amount: Number(totals[column.key] || 0)
    }));
  const totalExpenses =
    Object.values(expenseTotals).reduce((sum, amount) => sum + Number(amount || 0), 0) +
    additionalExpenses.reduce((sum, entry) => sum + Number(entry.amount || 0), 0);

  return {
    monthlyRevenue: {
      categoryColumns,
      rows,
      totals
    },
    incomeStatement: {
      revenueAmount: Number(totals.interestIncome || 0),
      expenses: expenseTotals,
      additionalExpenses,
      totalExpenses,
      netIncome: Number(totals.interestIncome || 0) - totalExpenses
    }
  };
}
