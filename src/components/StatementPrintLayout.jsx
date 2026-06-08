import { useMemo } from 'react';
import { getStatementDateDisplay } from '../utils/statements/statementDateDisplay';
import {
  DELINQUENT_STATEMENT_COLORS,
  getStatementPrimaryAmountDisplay
} from '../utils/statements/delinquentStatementDisplay';

const DAYS = Array.from({ length: 31 }, (_, index) => index + 1);
const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec'
];

const HEADER_ROW_HEIGHT = '0.28in';
const DAY_ROW_HEIGHT = '0.198in';
const TOTAL_ROW_HEIGHT = '0.24in';
const LETTER_PAGE_WIDTH_IN = 8.5;
const LETTER_PAGE_HEIGHT_IN = 11;
const PRINT_PAGE_MARGIN_IN = 0.12;
const PRINT_PAGE_SAFETY_OFFSET_IN = 0.01;
const PRINT_PAGE_WIDTH_IN = LETTER_PAGE_WIDTH_IN - PRINT_PAGE_MARGIN_IN * 2;
const PRINT_PAGE_HEIGHT_IN =
  LETTER_PAGE_HEIGHT_IN - PRINT_PAGE_MARGIN_IN * 2 - PRINT_PAGE_SAFETY_OFFSET_IN;
const STATEMENT_LEFT_SECTION_WIDTH_IN = 1.22 + 0.2 + 1.5;
const STATEMENT_MONTH_SECTION_WIDTH_IN = 12 * (0.15 + 0.43);
const STATEMENT_TABLE_WIDTH_IN =
  STATEMENT_LEFT_SECTION_WIDTH_IN + STATEMENT_MONTH_SECTION_WIDTH_IN;
const STATEMENT_TABLE_HEIGHT_IN = 2 * 0.28 + 31 * 0.198 + 0.24;

/**
 * Print inside the same portrait Letter page used across the app,
 * then rotate the sheet to get a landscape statement without relying
 * on browser/printer support for @page landscape.
 */
const PRINT_TABLE_WIDTH = `${STATEMENT_TABLE_WIDTH_IN.toFixed(3)}in`;
const PRINT_TABLE_HEIGHT = `${STATEMENT_TABLE_HEIGHT_IN.toFixed(3)}in`;

function parseDateValue(value) {
  if (!value) {
    return null;
  }

  const normalizedValue = String(value).trim();
  const isoMatch = normalizedValue.match(/^(\d{4})-(\d{2})-(\d{2})$/);

  if (isoMatch) {
    const [, year, month, day] = isoMatch;
    return new Date(Number(year), Number(month) - 1, Number(day));
  }

  const parsedDate = new Date(normalizedValue);

  if (Number.isNaN(parsedDate.getTime())) {
    return null;
  }

  return parsedDate;
}

function formatSheetDate(value) {
  const parsedDate = parseDateValue(value);

  if (!parsedDate) {
    return '';
  }

  return new Intl.DateTimeFormat('en-PH', {
    day: '2-digit',
    month: 'short',
    year: '2-digit'
  }).format(parsedDate);
}

function formatMoney(value) {
  const amount = Number(value);

  if (!Number.isFinite(amount) || amount === 0) {
    return '';
  }

  return new Intl.NumberFormat('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(amount);
}

function normalizeLines(value) {
  if (Array.isArray(value)) {
    return value.map((entry) => String(entry || '').trim()).filter(Boolean);
  }

  if (!value) {
    return [];
  }

  return String(value)
    .split(/[\n,]/)
    .map((entry) => entry.trim())
    .filter(Boolean);
}

function getRestructureLabel(loanStatement = {}) {
  const sheetName = String(loanStatement?.sheetName || '').trim();
  const isGenericDelinquentSheet = sheetName.toLowerCase().includes('delinquent');

  return (
    String(loanStatement?.restructureLabel || '').trim() ||
    (isGenericDelinquentSheet ? '' : sheetName) ||
    '1ST RESTRUCTURED'
  );
}

function StatementPrintLayout({
  accountName,
  clientName,
  printYear,
  isDelinquentStatement = false,
  selectedLoanStatement,
  statement,
  paymentMap,
  printMonthlyTotals,
  formatAssessment,
  formatPrintAmount,
  buildDateKey
}) {
  const loanStatement = selectedLoanStatement || {};
  const preparedByLines = normalizeLines(loanStatement.preparedBy);
  const checkedByLines = normalizeLines(loanStatement.checkedBy);
  const approvedByLines = normalizeLines(loanStatement.approvedBy);
  const coMakerLines = normalizeLines(loanStatement.coMakers || statement?.coMakers);

  const loanAmount = loanStatement.loanAmount ?? statement?.amountLoan ?? 0;
  const dailyPayment = loanStatement.dailyPayment ?? statement?.fixedDailyAmount ?? 0;
  const totalPayment = loanStatement.totalPayment ?? statement?.totalPaidAmount ?? 0;
  const totalBalance = loanStatement.totalBalance ?? statement?.loanBalanceWithInterest ?? 0;
  const primaryAmountDisplay = getStatementPrimaryAmountDisplay({
    isDelinquent: isDelinquentStatement,
    loanStatement,
    statement
  });
  const primaryAmountLabel = isDelinquentStatement
    ? 'BALANCE W/ INTEREST:'
    : `${primaryAmountDisplay.label.toUpperCase()}:`;
  const statementColors = isDelinquentStatement
    ? DELINQUENT_STATEMENT_COLORS
    : {
        accountFill: '#ffef6b',
        titleFill: '#95c6d8',
        monthFill: '#9abd44',
        dayFill: '#a9c857'
      };
  const titleRowFill = isDelinquentStatement ? '#1c145c' : statementColors.titleFill;
  const titleRowTextColor = isDelinquentStatement ? '#ffffff' : '#000000';
  const remarks =
    loanStatement.remarks ||
    statement?.remarks ||
    formatAssessment(statement?.assessment) ||
    '';
  const statementDateDisplay = getStatementDateDisplay(statement, loanStatement);

  const paymentDaysLabel = useMemo(() => {
    const principal = Number(loanAmount);
    const daily = Number(dailyPayment);

    if (!Number.isFinite(principal) || !Number.isFinite(daily) || principal <= 0 || daily <= 0) {
      return '';
    }

    return `${Math.round(principal / daily)} DAYS`;
  }, [dailyPayment, loanAmount]);

  const leftRows = useMemo(
    () => ({
      3: { type: 'blank' },
      4: {
        type: isDelinquentStatement ? 'label' : 'money',
      label: isDelinquentStatement ? getRestructureLabel(loanStatement) : primaryAmountLabel,
        value: isDelinquentStatement ? '' : formatMoney(primaryAmountDisplay.amount)
      },
      5: {
        type: isDelinquentStatement ? 'money' : 'highlight',
        label: primaryAmountLabel,
        value: isDelinquentStatement ? formatMoney(primaryAmountDisplay.amount) : paymentDaysLabel,
        emphasize: isDelinquentStatement
      },
      6: { type: 'blank' },
      7: {
        type: 'money',
        label: 'DAILY PAYMENT:',
        value: formatMoney(dailyPayment)
      },
      8: { type: 'blank' },
      9: {
        type: 'text',
        label: isDelinquentStatement ? 'DATE RESTRUCTURED:' : `${statementDateDisplay.label.toUpperCase()}:`,
        value: formatSheetDate(statementDateDisplay.value)
      },
      10: { type: 'blank' },
      11: {
        type: 'text',
        label: 'DUE DATE:',
        value: formatSheetDate(loanStatement.loanDueDate || statement?.loanDueDate)
      },
      12: { type: 'blank' },
      13: {
        type: 'money',
        label: 'TOTAL PAYMENT:',
        value: formatMoney(totalPayment)
      },
      14: { type: 'blank' },
      15: {
        type: 'money',
        label: 'TOTAL BALANCE:',
        value: formatMoney(totalBalance),
        emphasize: isDelinquentStatement
      },
      16: { type: 'blank' },
      17: {
        type: 'text',
        label: 'COLLECTOR:',
        value: loanStatement.collector || statement?.collector || ''
      },
      18: { type: 'blank' },
      19: {
        type: 'text',
        label: 'REMARKS:',
        value: remarks
      },
      20: { type: 'blank' },
      21: {
        type: 'text',
        label: 'ADDRESS:',
        value: loanStatement.address || statement?.address || ''
      },
      22: { type: 'blank' },
      23: {
        type: 'label',
        label: 'CO MAKERS:'
      },
      24: {
        type: 'value',
        value: coMakerLines[0] || ''
      },
      25: {
        type: 'value',
        value: coMakerLines[1] || ''
      },
      26: {
        type: 'label',
        label: 'PREPARED BY:'
      },
      27: {
        type: 'value',
        value: preparedByLines.join(', ')
      },
      28: {
        type: 'label',
        label: 'CHECKED BY:'
      },
      29: {
        type: 'value',
        value: checkedByLines.join(', ')
      },
      30: {
        type: 'label',
        label: 'APPROVED BY:'
      },
      31: {
        type: 'value',
        value: approvedByLines.join(', ')
      },
      32: { type: 'blank' },
      33: { type: 'blank' }
    }),
    [
      coMakerLines,
      dailyPayment,
      formatAssessment,
      isDelinquentStatement,
      loanAmount,
      loanStatement.address,
      loanStatement.collector,
      loanStatement.loanDueDate,
      loanStatement.remarks,
      statementDateDisplay.label,
      statementDateDisplay.value,
      paymentDaysLabel,
      primaryAmountDisplay.amount,
      primaryAmountLabel,
      preparedByLines,
      checkedByLines,
      approvedByLines,
      remarks,
      statement?.address,
      statement?.collector,
      statement?.loanDueDate,
      statement?.loanStarted,
      totalBalance,
      totalPayment
    ]
  );

  return (
    <section className="print-only">
      <style>{`
        @media print {
          html,
          body {
            margin: 0 !important;
            padding: 0 !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }

          .print-only {
            width: 100% !important;
          }

          .statement-print-page {
            position: relative !important;
            overflow: hidden !important;
            background: #ffffff !important;
          }

          .statement-print-canvas {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: ${PRINT_PAGE_HEIGHT_IN}in !important;
            height: ${PRINT_PAGE_WIDTH_IN}in !important;
            transform: rotate(90deg) translateY(-100%) !important;
            transform-origin: top left !important;
          }

          .statement-print-sheet-wrap {
            display: flex !important;
            align-items: center !important;
            justify-content: center !important;
            width: 100% !important;
            height: 100% !important;
            padding: 0.1in !important;
          }

          .statement-print-sheet {
            width: ${PRINT_TABLE_WIDTH} !important;
            min-width: ${PRINT_TABLE_WIDTH} !important;
            max-width: ${PRINT_TABLE_WIDTH} !important;
            height: ${PRINT_TABLE_HEIGHT} !important;
            margin: 0 auto !important;
            table-layout: fixed !important;
            border-collapse: collapse !important;
          }

          * {
            box-sizing: border-box !important;
          }
        }
      `}</style>

      <article className="print-page statement-print-page uppercase">
        <div className="statement-print-canvas">
          <div className="statement-print-sheet-wrap">
            <table
              className="statement-print-sheet table-fixed border-collapse"
              style={{
                fontFamily: '"Segoe UI", Tahoma, Geneva, Verdana, sans-serif',
                width: PRINT_TABLE_WIDTH,
                minWidth: PRINT_TABLE_WIDTH,
                maxWidth: PRINT_TABLE_WIDTH,
                height: PRINT_TABLE_HEIGHT,
                tableLayout: 'fixed',
                borderCollapse: 'collapse'
              }}
            >
              <colgroup>
                <col style={{ width: '1.22in' }} />
                <col style={{ width: '0.20in' }} />
                <col style={{ width: '1.50in' }} />
                {MONTHS.flatMap((month) => [
                  <col key={`${month}-day`} style={{ width: '0.15in' }} />,
                  <col key={`${month}-value`} style={{ width: '0.43in' }} />
                ])}
              </colgroup>

              <tbody>
                <tr style={{ height: HEADER_ROW_HEIGHT }}>
                  <td className="border border-black px-[0.04in] text-[10pt] font-semibold leading-none text-black">
                    ACCOUNT:
                  </td>
                  <td
                    colSpan={2}
                    className="border border-black bg-[#ffef6b] px-[0.04in] text-center text-[9pt] font-medium leading-[1.05] text-black [overflow-wrap:anywhere]"
                    style={{ backgroundColor: statementColors.accountFill }}
                  >
                    {accountName || ''}
                  </td>
                  <td
                    colSpan={24}
                    className={`border border-black px-[0.03in] text-center text-[9.5pt] font-semibold leading-none whitespace-nowrap ${
                      isDelinquentStatement ? 'bg-[#1c145c] text-white' : 'bg-[#95c6d8] text-black'
                    }`}
                    style={{
                      backgroundColor: titleRowFill,
                      color: titleRowTextColor
                    }}
                  >
                    STARLEND LENDING INC. : STATEMENT OF CLIENT&apos;S PAYMENT AS OF {printYear}
                  </td>
                </tr>

                <tr style={{ height: HEADER_ROW_HEIGHT }}>
                  <td className="border border-black px-[0.04in] text-[10pt] font-semibold leading-none text-black">
                    NAME:
                  </td>
                  <td
                    colSpan={2}
                    className="border border-black bg-[#ffef6b] px-[0.04in] text-center text-[9pt] font-medium leading-[1.05] text-black [overflow-wrap:anywhere]"
                    style={{ backgroundColor: statementColors.accountFill }}
                  >
                    {clientName || ''}
                  </td>
                  {MONTHS.map((month) => (
                    <td
                      key={month}
                      colSpan={2}
                      className="border border-black bg-[#9abd44] px-[0.02in] text-center text-[9pt] font-semibold leading-none text-black whitespace-nowrap"
                      style={{ backgroundColor: statementColors.monthFill }}
                    >
                      {month}
                    </td>
                  ))}
                </tr>

                {DAYS.map((day) => {
                  const leftRow = leftRows[day + 2] || { type: 'blank' };

                  return (
                    <tr key={day} style={{ height: DAY_ROW_HEIGHT }}>
                      {leftRow.type === 'money' ? (
                        <>
                          <td
                            className={`border border-black px-[0.04in] text-[9pt] font-semibold leading-none ${
                              leftRow.emphasize ? 'text-red-600' : 'text-black'
                            }`}
                          >
                            {leftRow.label}
                          </td>
                          <td
                            className={`border border-black px-[0.01in] text-center text-[9pt] font-semibold leading-none ${
                              leftRow.emphasize ? 'text-red-600' : 'text-black'
                            }`}
                          >
                            P
                          </td>
                          <td
                            className={`border border-black px-[0.03in] text-right text-[8.5pt] font-medium leading-[1.02] ${
                              leftRow.emphasize ? 'text-red-600' : 'text-black'
                            }`}
                            style={{ overflowWrap: 'anywhere' }}
                          >
                            {leftRow.value}
                          </td>
                        </>
                      ) : null}

                      {leftRow.type === 'text' ? (
                        <>
                          <td className="border border-black px-[0.04in] text-[9pt] font-semibold leading-none text-black">
                            {leftRow.label}
                          </td>
                          <td
                            colSpan={2}
                            className="border border-black px-[0.03in] text-center text-[8.5pt] font-medium leading-[1.04] text-black"
                            style={{ overflowWrap: 'anywhere' }}
                          >
                            {leftRow.value}
                          </td>
                        </>
                      ) : null}

                      {leftRow.type === 'highlight' ? (
                        <>
                          <td className="border border-black px-[0.04in] text-[9pt] font-semibold leading-none text-black">
                            &nbsp;
                          </td>
                          <td
                            colSpan={2}
                            className="border border-black px-[0.03in] text-center text-[8.5pt] font-semibold leading-[1.04] text-red-600"
                            style={{ overflowWrap: 'anywhere' }}
                          >
                            {leftRow.value}
                          </td>
                        </>
                      ) : null}

                      {leftRow.type === 'label' ? (
                        <td
                          colSpan={3}
                          className="border border-black px-[0.04in] text-center text-[9pt] font-semibold leading-none text-black"
                          style={{ overflowWrap: 'anywhere' }}
                        >
                          {leftRow.label}
                        </td>
                      ) : null}

                      {leftRow.type === 'value' ? (
                        <>
                          <td className="border border-black px-[0.04in] text-[9pt] leading-none text-black">
                            &nbsp;
                          </td>
                          <td
                            colSpan={2}
                            className="border border-black px-[0.03in] text-center text-[8.5pt] font-medium leading-[1.04] text-black"
                            style={{ overflowWrap: 'anywhere' }}
                          >
                            {leftRow.value}
                          </td>
                        </>
                      ) : null}

                      {leftRow.type === 'blank' ? (
                        <>
                          <td className="border border-black px-[0.04in] text-[9pt] leading-none text-black">
                            &nbsp;
                          </td>
                          <td className="border border-black px-[0.04in] text-[9pt] leading-none text-black">
                            &nbsp;
                          </td>
                          <td className="border border-black px-[0.04in] text-[9pt] leading-none text-black">
                            &nbsp;
                          </td>
                        </>
                      ) : null}

                      {MONTHS.flatMap((month, monthIndex) => {
                        const dateKey = buildDateKey(printYear, monthIndex, day);
                        const paymentEntry = paymentMap.get(dateKey);
                        const paymentAmount =
                          paymentEntry?.collectedAmount ?? paymentEntry?.amount ?? 0;

                        return [
                          <td
                            key={`${month}-day-${day}`}
                            className="border border-black bg-[#a9c857] px-[0.01in] text-center text-[8pt] font-semibold leading-none text-black"
                            style={{ backgroundColor: statementColors.dayFill }}
                          >
                            {day}
                          </td>,
                          <td
                            key={`${month}-amount-${day}`}
                            className="border border-black px-[0.01in] text-center align-middle leading-none text-black"
                            style={{
                              fontSize: '9pt',
                              fontWeight: 450,
                              overflowWrap: 'anywhere'
                            }}
                          >
                            {paymentAmount ? formatPrintAmount(paymentAmount) : ''}
                          </td>
                        ];
                      })}
                    </tr>
                  );
                })}

                <tr style={{ height: TOTAL_ROW_HEIGHT }}>
                  <td className="border border-black px-[0.04in] text-[9.5pt] font-semibold leading-none text-black">
                    TOTAL REVENUE:
                  </td>
                  <td className="border border-black px-[0.04in] text-[9pt] leading-none text-black">
                    &nbsp;
                  </td>
                  <td className="border border-black px-[0.04in] text-[9pt] leading-none text-black">
                    &nbsp;
                  </td>
                  {MONTHS.map((month, monthIndex) => (
                    <td
                      key={`${month}-total`}
                      colSpan={2}
                      className="border border-black bg-[#eef6d7] px-[0.02in] text-center text-[9pt] font-semibold leading-none text-black"
                      style={{ backgroundColor: isDelinquentStatement ? '#ffffff' : '#eef6d7' }}
                    >
                      {formatMoney(printMonthlyTotals.get(monthIndex) || 0)}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </article>
    </section>
  );
}

export default StatementPrintLayout;
