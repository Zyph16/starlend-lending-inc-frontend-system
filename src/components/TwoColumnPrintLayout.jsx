import { useMemo } from 'react';
import { formatTransmittalPrintAccountValue } from '../utils/transmittal/transmittalPrintAccount';
import { resolveCompactTransmittalPrintAddress } from '../utils/transmittal/transmittalPrintAddress';
import {
  PRINT_ROWS_PER_COLUMN,
  buildTwoColumnPrintPages,
  getTomorrowManilaDateLabel
} from '../utils/transmittal/transmittalPrintLayoutShared.js';

const PAGE_WIDTH_IN = 8.5;
const PAGE_HEIGHT_IN = 11;
const PAGE_MARGIN_IN = 0.12;
const PAGE_PADDING_IN = 0;
const COLUMN_GAP_IN = 0.06;
const PAGE_INNER_WIDTH_IN =
  PAGE_WIDTH_IN - PAGE_MARGIN_IN * 2 - PAGE_PADDING_IN * 2;
const PAGE_INNER_HEIGHT_IN =
  PAGE_HEIGHT_IN - PAGE_MARGIN_IN * 2 - PAGE_PADDING_IN * 2;
const PRINT_COLUMN_WIDTH_IN = (PAGE_INNER_WIDTH_IN - COLUMN_GAP_IN) / 2;
const FULL_TABLE_ROW_HEIGHT_PERCENT = 100 / (PRINT_ROWS_PER_COLUMN + 1);
const PRINT_COLUMN_WIDTHS = {
  address: '18%',
  accountName: '18%',
  borrowerName: '22%',
  loanStarted: '12%',
  amountLoan: '14%',
  fixedDailyAmount: '10%',
  dailyCollectedAmount: '10%',
  loanDueDate: '8%'
};

const PRINT_AMOUNT_FIELDS = new Set([
  'amountLoan',
  'fixedDailyAmount',
  'dailyCollectedAmount',
  'totalPaidAmount',
  'loanBalanceWithInterest'
]);

const PRINT_DATE_FIELDS = new Set([
  'batchDate',
  'loanStarted',
  'tableLoanStarted',
  'loanDueDate',
  'tableLoanDueDate',
  'dateReleased',
  'dueDate'
]);

const NAME_LIKE_FIELDS = new Set([
  'name',
  'borrowerName',
  'accountName',
  'tableAccountName'
]);

const KNOWN_SUFFIXES = new Set(['JR', 'JR.', 'SR', 'SR.', 'II', 'III', 'IV', 'V']);

function parseDateValue(value) {
  if (!value) {
    return null;
  }

  const normalizedValue = String(value).trim();
  const dateMatch = normalizedValue.match(/^(\d{4})-(\d{2})-(\d{2})$/);

  if (dateMatch) {
    const [, year, month, day] = dateMatch;
    return new Date(Number(year), Number(month) - 1, Number(day));
  }

  const fallbackDate = new Date(normalizedValue);

  if (Number.isNaN(fallbackDate.getTime())) {
    return null;
  }

  return fallbackDate;
}

function formatPrintDate(value) {
  const parsedDate = parseDateValue(value);

  if (!parsedDate) {
    return String(value || '').trim();
  }

  const month = String(parsedDate.getMonth() + 1).padStart(2, '0');
  const day = String(parsedDate.getDate()).padStart(2, '0');
  const year = parsedDate.getFullYear();

  return (
    <span className="inline-block leading-[1]">
      <span>{`${month}/${day}/`}</span>
      <span className="block">{year}</span>
    </span>
  );
}

function formatPrintAmount(value) {
  const amount = Number(value);

  if (!Number.isFinite(amount) || amount === 0) {
    return '';
  }

  return new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(amount);
}

function formatPrintPersonName(value) {
  const normalizedValue = String(value || '').trim().replace(/\s+/g, ' ');

  if (!normalizedValue) {
    return '';
  }

  if (normalizedValue.includes(',')) {
    const [lastNamePart, remainderPart] = normalizedValue.split(',', 2);
    const lastName = String(lastNamePart || '').trim();
    const tokens = String(remainderPart || '')
      .trim()
      .split(/\s+/)
      .filter(Boolean);

    if (tokens.length === 0) {
      return lastName;
    }

    const lastToken = tokens[tokens.length - 1]?.toUpperCase();
    const suffix = KNOWN_SUFFIXES.has(lastToken) ? tokens.pop() : '';
    const firstName = tokens[0] || '';

    return [lastName ? `${lastName},` : '', firstName, suffix].filter(Boolean).join(' ').trim();
  }

  const tokens = normalizedValue.split(/\s+/).filter(Boolean);

  if (tokens.length <= 2) {
    return normalizedValue;
  }

  const lastToken = tokens[tokens.length - 1]?.toUpperCase();
  const suffix = KNOWN_SUFFIXES.has(lastToken) ? tokens.pop() : '';
  const trimmedTokens = tokens.slice(0, 2);

  return [...trimmedTokens, suffix].filter(Boolean).join(' ').trim();
}

function getPrintNameSuffix(record) {
  const normalizedRemarks = String(record?.remarks || '').trim();

  if (/\bres\b/i.test(normalizedRemarks)) {
    return {
      text: 'RES',
      className: 'font-extrabold text-rose-700'
    };
  }

  const normalizedDayCount = Number(record?.dayCount);

  if (Number.isFinite(normalizedDayCount) && normalizedDayCount === 51) {
    return {
      text: `${normalizedDayCount}days`,
      className: 'font-extrabold text-rose-700'
    };
  }

  return null;
}

function getAssessmentNameClass(assessment) {
  const normalizedAssessment = String(assessment || '').trim().toLowerCase();

  if (normalizedAssessment === 'active') {
    return 'font-semibold text-green-700';
  }

  if (normalizedAssessment === 'inactive') {
    return 'font-semibold text-rose-700';
  }

  return 'font-semibold text-slate-900';
}

function TwoColumnPrintLayout({
  title,
  subtitle,
  collectorLabel,
  records,
  fields,
  rowKey,
  renderValue,
  layoutMode = 'print'
}) {
  const currentDateLabel = useMemo(
    () => getTomorrowManilaDateLabel(),
    []
  );
  const pages = useMemo(() => {
    return buildTwoColumnPrintPages(records, PRINT_ROWS_PER_COLUMN);
  }, [records]);
  const sectionClassName =
    layoutMode === 'export' ? 'uppercase bg-white text-black' : 'print-only uppercase';

  const getCellClass = (fieldKey) => {
    if (fieldKey === 'amountLoan' || fieldKey === 'fixedDailyAmount') {
      return 'text-[7.8pt] font-semibold leading-[0.98] whitespace-nowrap tracking-[-0.01em]';
    }

    if (NAME_LIKE_FIELDS.has(fieldKey)) {
      return 'text-[7.2pt] font-semibold leading-[1] whitespace-normal break-words [overflow-wrap:anywhere]';
    }

    if (fieldKey === 'address' || fieldKey === 'tableAddress') {
      return 'text-[6.9pt] font-semibold leading-[1] whitespace-normal break-words [overflow-wrap:anywhere]';
    }

    return 'text-[6.9pt] font-medium leading-[1] whitespace-normal break-words';
  };

  const getHeaderLabel = (field) => field.label.toUpperCase();

  const getColumnWidth = (field) =>
    field.printWidth || PRINT_COLUMN_WIDTHS[field.key] || `${100 / fields.length}%`;

  const getHeaderClass = (fieldKey) => {
    if (fieldKey === 'address') {
      return 'border border-slate-400 bg-slate-200 px-[2px] py-[1px] text-[6.8pt] font-extrabold uppercase leading-[1] text-left';
    }

    if (
      fieldKey === 'name' ||
      fieldKey === 'borrowerName' ||
      fieldKey === 'accountName' ||
      fieldKey === 'tableAccountName'
    ) {
      return 'border border-slate-400 bg-slate-200 px-[2px] py-[1px] text-[6.8pt] font-extrabold uppercase leading-[1] text-left';
    }

    return 'border border-slate-400 bg-slate-200 px-[2px] py-[1px] text-[6.8pt] font-extrabold uppercase leading-[1] text-center';
  };

  const getPrintCellContent = (record, field) => {
    if (typeof field.printValue === 'function') {
      return field.printValue(record);
    }

    if (field.key === 'address' || field.key === 'tableAddress') {
      return resolveCompactTransmittalPrintAddress(record);
    }

    if (NAME_LIKE_FIELDS.has(field.key)) {
      const value =
        field.key === 'accountName' || field.key === 'tableAccountName'
          ? formatTransmittalPrintAccountValue(record)
          : record[field.key] || record.borrowerPrintName || record.borrowerName || '';
      const formattedName =
        field.key === 'accountName' || field.key === 'tableAccountName'
          ? value
          : formatPrintPersonName(value);
      const suffix = getPrintNameSuffix(record);

      return (
        <span className={getAssessmentNameClass(record.assessment)}>
          {formattedName}
          {suffix?.text ? (
            <>
              {' '}
              <span className={suffix.className}>{suffix.text}</span>
            </>
          ) : null}
        </span>
      );
    }

    if (PRINT_AMOUNT_FIELDS.has(field.key)) {
      return formatPrintAmount(record[field.key]);
    }

    if (PRINT_DATE_FIELDS.has(field.key)) {
      return formatPrintDate(record[field.key]);
    }

    return renderValue(record, field);
  };

  return (
    <>
      {/* PRINT LAYOUT */}
      <section className={sectionClassName} data-print-layout={layoutMode}>
        {pages.map((pageColumns, pageIndex) => (
          <article
            key={pageIndex}
            className="print-page relative flex flex-col bg-white text-black"
            data-print-page="true"
            style={{
              width: `${PAGE_INNER_WIDTH_IN}in`,
              height: `${PAGE_INNER_HEIGHT_IN}in`
            }}
          >
            <p className="absolute top-[0.02in] left-1/2 -translate-x-1/2 text-[10pt] font-normal leading-none">
              {currentDateLabel}
            </p>

            <header className="mt-[0.08in] mb-[0.015in]">
              <h1 className="text-[11pt] font-bold leading-none">{title}</h1>
              <p className="text-[7pt] leading-none">{subtitle}</p>
            </header>

            <p className="mb-[0.02in] text-[8pt] font-semibold leading-none">
              Collector: {collectorLabel}
            </p>

            {/* 🔥 FIX APPLIED HERE */}
            <div className="flex min-h-0 flex-1 items-start" style={{ gap: `${COLUMN_GAP_IN}in` }}>
              {pageColumns
                .filter((column) => column.length > 0)
                .map((column, colIndex) => {
                  const shouldFillPageHeight = column.length >= PRINT_ROWS_PER_COLUMN;

                  return (
                    <table
                      key={colIndex}
                      className={`${shouldFillPageHeight ? 'h-full' : ''} table-fixed border-collapse`}
                      style={{
                        width: `${PRINT_COLUMN_WIDTH_IN}in`,
                        minWidth: `${PRINT_COLUMN_WIDTH_IN}in`
                      }}
                    >
                      <colgroup>
                        {fields.map((field) => (
                          <col
                            key={`print-col-${colIndex}-${field.key}`}
                            style={{ width: getColumnWidth(field) }}
                          />
                        ))}
                      </colgroup>
                      <thead>
                        <tr
                          style={
                            shouldFillPageHeight
                              ? { height: `${FULL_TABLE_ROW_HEIGHT_PERCENT}%` }
                              : undefined
                          }
                        >
                          {fields.map((field) => (
                            <th
                              key={field.key}
                              className={getHeaderClass(field.key)}
                            >
                              {getHeaderLabel(field)}
                            </th>
                          ))}
                        </tr>
                      </thead>

                      <tbody>
                        {column.map((record, rowIndex) => (
                          <tr
                            key={`${record[rowKey]}-${colIndex}-${rowIndex}`}
                            style={
                              shouldFillPageHeight
                                ? { height: `${FULL_TABLE_ROW_HEIGHT_PERCENT}%` }
                                : undefined
                            }
                          >
                            {fields.map((field) => (
                              <td
                                key={field.key}
                                className={`border border-slate-400 px-[2px] py-[1px] align-top ${getCellClass(
                                  field.key
                                )}`}
                              >
                                {getPrintCellContent(record, field)}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  );
                })}
            </div>
          </article>
        ))}
      </section>
    </>
  );
}

export default TwoColumnPrintLayout;
