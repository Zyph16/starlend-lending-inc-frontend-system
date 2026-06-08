export const PRINT_ROWS_PER_COLUMN = 30;

export function getTomorrowManilaDateLabel(value = new Date()) {
  const tomorrow = new Date(value);
  tomorrow.setDate(tomorrow.getDate() + 1);

  return new Intl.DateTimeFormat('en-PH', {
    timeZone: 'Asia/Manila',
    month: '2-digit',
    day: '2-digit',
    year: 'numeric'
  }).format(tomorrow);
}

export function buildTwoColumnPrintPages(records = [], rowsPerColumn = PRINT_ROWS_PER_COLUMN) {
  if (!Array.isArray(records) || records.length === 0) {
    return [];
  }

  const rowsPerPage = rowsPerColumn * 2;
  const nextPages = [];

  for (let startIndex = 0; startIndex < records.length; startIndex += rowsPerPage) {
    const pageRecords = records.slice(startIndex, startIndex + rowsPerPage);

    nextPages.push([
      pageRecords.slice(0, rowsPerColumn),
      pageRecords.slice(rowsPerColumn)
    ]);
  }

  return nextPages;
}
