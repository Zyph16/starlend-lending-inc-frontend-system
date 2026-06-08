import { formatBorrowerAccountDisplay } from '../borrowerAccountDisplay.js';

function normalizeText(value) {
  const normalizedValue = String(value || '').trim().replace(/\s+/g, ' ');
  return normalizedValue;
}

export function selectTransmittalPrintAccountValue(record) {
  return normalizeText(formatBorrowerAccountDisplay(record));
}

export function formatTransmittalPrintAccountValue(record) {
  return selectTransmittalPrintAccountValue(record);
}
