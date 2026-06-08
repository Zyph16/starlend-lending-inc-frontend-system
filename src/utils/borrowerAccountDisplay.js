function normalizeText(value) {
  return String(value ?? '').trim().replace(/\s+/g, ' ');
}

function composeSurnameFirstName(lastName, firstName) {
  const normalizedLastName = normalizeText(lastName);
  const normalizedFirstName = normalizeText(firstName);

  if (normalizedLastName && normalizedFirstName) {
    return `${normalizedLastName}, ${normalizedFirstName}`;
  }

  return normalizedLastName || normalizedFirstName;
}

export function formatBorrowerAccountDisplay(record = {}) {
  return (
    normalizeText(record?.accountName) ||
    normalizeText(record?.latestStatementAccountName) ||
    normalizeText(record?.tableAccountName) ||
    normalizeText(record?.borrowerPrintName) ||
    normalizeText(record?.borrowerName) ||
    composeSurnameFirstName(record?.lastName, record?.firstName) ||
    ''
  );
}
