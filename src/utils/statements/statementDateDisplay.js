export function getStatementDateDisplay(statement = {}, loanStatement = {}) {
  const derivedLabel = String(loanStatement?.dateDisplayLabel || '').trim();
  const derivedValue = String(loanStatement?.dateDisplayValue || '').trim();
  const derivedSource = String(loanStatement?.dateDisplaySource || '').trim();

  if (derivedLabel || derivedValue || derivedSource) {
    return {
      label: derivedLabel || 'Date Released',
      value: derivedValue,
      source: derivedSource || 'loan_started'
    };
  }

  const loanStarted = String(loanStatement?.loanStarted || '').trim();
  const dateRestructured = String(loanStatement?.dateRestructured || '').trim();

  if (!loanStarted && dateRestructured) {
    return {
      label: 'Date Restructured',
      value: dateRestructured,
      source: 'date_restructured'
    };
  }

  return {
    label: 'Date Released',
    value: loanStarted || String(statement?.loanStarted || '').trim(),
    source: 'loan_started'
  };
}
