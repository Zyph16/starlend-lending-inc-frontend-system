export const DELINQUENT_STATEMENT_COLORS = {
  accountFill: '#f4b183',
  titleFill: '#ffffff',
  monthFill: '#d9cc61',
  dayFill: '#d9cc61'
};

function normalizeText(value) {
  return String(value || '').trim().toLowerCase();
}

function toFiniteNumber(value) {
  if (value === null || value === undefined || value === '') {
    return null;
  }

  const amount = Number(value);
  return Number.isFinite(amount) ? amount : null;
}

function firstFiniteNumber(values, fallback = 0) {
  for (const value of values) {
    const amount = toFiniteNumber(value);

    if (amount !== null) {
      return amount;
    }
  }

  return fallback;
}

export function isDelinquentStatement(loanStatement = {}, forceDelinquent = false) {
  if (forceDelinquent) {
    return true;
  }

  const sheetName = normalizeText(loanStatement?.sheetName);
  const sourceFileName = normalizeText(loanStatement?.sourceFileName);

  return sheetName.includes('delinquent') || sourceFileName.includes('delinquent');
}

export function getDelinquentBalanceWithInterest(loanStatement = {}, statement = {}) {
  if (loanStatement?.autoBalanceEnabled) {
    return firstFiniteNumber([
      loanStatement?.loanAmount,
      statement?.loanBalanceWithInterest
    ]);
  }

  const totalBalance = toFiniteNumber(loanStatement?.totalBalance);
  const totalPayment = toFiniteNumber(loanStatement?.totalPayment);

  if (totalBalance !== null && totalPayment !== null) {
    return totalBalance + totalPayment;
  }

  return firstFiniteNumber([
    loanStatement?.loanAmount,
    statement?.loanBalanceWithInterest,
    totalBalance,
    statement?.amountLoan
  ]);
}

export function getStatementPrimaryAmountDisplay({
  isDelinquent = false,
  loanStatement = {},
  statement = {}
} = {}) {
  if (isDelinquent) {
    return {
      label: 'Balance W/ Interest',
      amount: getDelinquentBalanceWithInterest(loanStatement, statement)
    };
  }

  return {
    label: 'Loan Amount',
    amount: firstFiniteNumber([loanStatement?.loanAmount, statement?.amountLoan])
  };
}
