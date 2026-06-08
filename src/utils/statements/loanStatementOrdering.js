function parseDateSortValue(value) {
  const normalizedValue = String(value || '').trim();

  if (!normalizedValue) {
    return Number.POSITIVE_INFINITY;
  }

  const timestamp = Date.parse(normalizedValue);
  return Number.isNaN(timestamp) ? Number.POSITIVE_INFINITY : timestamp;
}

function compareOptionalNumber(left, right) {
  const leftNumber = Number(left);
  const rightNumber = Number(right);
  const normalizedLeft = Number.isFinite(leftNumber) ? leftNumber : Number.POSITIVE_INFINITY;
  const normalizedRight = Number.isFinite(rightNumber) ? rightNumber : Number.POSITIVE_INFINITY;

  return normalizedLeft - normalizedRight;
}

function getLoanStatementStartSortValue(loanStatement = {}) {
  return parseDateSortValue(loanStatement.dateRestructured || loanStatement.loanStarted);
}

function isManualLoanStatement(loanStatement = {}) {
  return !String(loanStatement.sheetSignature || '').trim()
    && !String(loanStatement.sourceFileName || '').trim();
}

export function sortLoanStatementsByLoanStartDate(loanStatements = []) {
  return [...loanStatements].sort((left, right) => {
    const leftManual = isManualLoanStatement(left);
    const rightManual = isManualLoanStatement(right);

    if (leftManual !== rightManual) {
      return leftManual ? 1 : -1;
    }

    if (leftManual && rightManual) {
      const manualSheetIndexCompare = compareOptionalNumber(left?.sheetIndex, right?.sheetIndex);

      if (manualSheetIndexCompare !== 0) {
        return manualSheetIndexCompare;
      }

      return compareOptionalNumber(left?.loanStatementId, right?.loanStatementId);
    }

    const leftStartDate = getLoanStatementStartSortValue(left);
    const rightStartDate = getLoanStatementStartSortValue(right);

    if (leftStartDate !== rightStartDate) {
      return leftStartDate < rightStartDate ? -1 : 1;
    }

    const sheetIndexCompare = compareOptionalNumber(left?.sheetIndex, right?.sheetIndex);

    if (sheetIndexCompare !== 0) {
      return sheetIndexCompare;
    }

    return compareOptionalNumber(left?.loanStatementId, right?.loanStatementId);
  });
}
