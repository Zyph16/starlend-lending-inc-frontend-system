import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const transmittalSource = readFileSync(
  new URL('../transmittal/Transmittal.jsx', import.meta.url),
  'utf8'
);
const recordsSource = readFileSync(new URL('./Records.jsx', import.meta.url), 'utf8');
const adminDashboardSource = readFileSync(
  new URL('../admin/AdminDashboardPage.jsx', import.meta.url),
  'utf8'
);
const adminMonthlyExpensesSource = readFileSync(
  new URL('../admin/AdminMonthlyExpensesPage.jsx', import.meta.url),
  'utf8'
);
const statementPageSource = readFileSync(
  new URL('./StatementOfClientsPayment.jsx', import.meta.url),
  'utf8'
);
const statementPrintLayoutSource = readFileSync(
  new URL('../../components/StatementPrintLayout.jsx', import.meta.url),
  'utf8'
);
const addNewAccountSource = readFileSync(
  new URL('../transmittal/AddNewAccount.jsx', import.meta.url),
  'utf8'
);
const multiSelectFilterSource = readFileSync(
  new URL('../../components/MultiSelectCheckboxFilter.jsx', import.meta.url),
  'utf8'
);
const typeableFilterSource = readFileSync(
  new URL('../../components/TypeableFilterInput.jsx', import.meta.url),
  'utf8'
);

test('Transmittal loan details no longer embeds the daily collection panel inside the modal body', () => {
  const loanSection = transmittalSource.match(
    /\[editModalSectionKeys\.loan\]: \(([\s\S]*?)\n\s*\),\n\s*\[editModalSectionKeys\.status\]:/
  )?.[1];

  assert.ok(loanSection);
  assert.equal(loanSection.includes('Daily Collected Amount'), false);
  assert.equal(loanSection.includes('name="collectedDay"'), false);
  assert.equal(loanSection.includes('Collector (active only)'), true);
});

test('Transmittal edit modal provides the daily collection panel as a side panel', () => {
  assert.equal(transmittalSource.includes('sidePanelContent={transmittalDailyCollectionPanel}'), true);
  assert.equal(transmittalSource.includes('const transmittalDailyCollectionPanel = ('), true);
  assert.equal(transmittalSource.includes('Daily Collected Amount'), true);
  assert.equal(transmittalSource.includes('name="collectedDay"'), true);
  assert.equal(transmittalSource.includes('Add Multiple'), true);
});

test('Filter dropdown containers render above table cards on transmittal and records pages', () => {
  assert.equal(multiSelectFilterSource.includes('z-[99]'), true);
  assert.equal(typeableFilterSource.includes('z-[99]'), true);
  assert.equal(multiSelectFilterSource.includes('z-40'), false);
  assert.equal(typeableFilterSource.includes('z-40'), false);
});

test('Filter panels do not clip dropdown menus on transmittal and records pages', () => {
  assert.equal(
    transmittalSource.includes(
      '${panelClass} screen-only grid min-h-0 max-w-full min-w-0 gap-4 overflow-visible'
    ),
    true
  );
  assert.equal(
    recordsSource.includes(
      '${panelClass} screen-only grid min-h-0 max-w-full min-w-0 gap-4 overflow-visible'
    ),
    true
  );
});

test('Transmittal live records table scrolls inside the page without widening the body', () => {
  assert.equal(
    transmittalSource.includes('<section className="grid min-w-0 max-w-full gap-5 overflow-x-hidden">'),
    true
  );
  assert.equal(
    transmittalSource.includes(
      '${panelClass} screen-only grid min-h-0 max-w-full min-w-0 gap-4 overflow-visible'
    ),
    true
  );
  assert.equal(
    transmittalSource.includes(
      'w-full max-w-full min-w-0 overflow-x-auto overscroll-x-contain'
    ),
    true
  );
  assert.equal(transmittalSource.includes('max-h-[60vh] min-h-[320px]'), false);
});

test('Records table scrolls horizontally inside the page without widening the body', () => {
  assert.equal(
    recordsSource.includes('${panelClass} screen-only grid min-h-0 max-w-full min-w-0 gap-4 overflow-visible'),
    true
  );
  assert.equal(
    recordsSource.includes('w-full max-w-full min-w-0 overflow-x-auto overscroll-x-contain'),
    true
  );
});

test('Records loan details mirrors transmittal layout without daily collection inputs', () => {
  const loanSection = recordsSource.match(
    /\[editModalSectionKeys\.loan\]: \(([\s\S]*?)\n\s*\),\n\s*\[editModalSectionKeys\.status\]:/
  )?.[1];
  const statusSection = recordsSource.match(
    /\[editModalSectionKeys\.status\]: \(([\s\S]*?)\n\s*\)\n\s*};/
  )?.[1];

  assert.ok(loanSection);
  assert.ok(statusSection);
  assert.equal(loanSection.includes('Daily Collected Amount'), false);
  assert.equal(loanSection.includes('name="dailyCollectedAmount"'), false);
  assert.equal(loanSection.includes('Total Paid Amount'), true);
  assert.equal(loanSection.includes('<span>Collector</span>'), true);
  assert.equal(statusSection.includes('name="accountStatus"'), true);
});

test('Records modal content is declared after its derived dropdown options', () => {
  const modalContentIndex = recordsSource.indexOf('const recordsEditSectionContent = {');
  const collectorOptionsIndex = recordsSource.indexOf('const editCollectorDropdownOptions = [');

  assert.ok(modalContentIndex > -1);
  assert.ok(collectorOptionsIndex > -1);
  assert.ok(
    modalContentIndex > collectorOptionsIndex,
    'recordsEditSectionContent must be declared after editCollectorDropdownOptions to avoid TDZ crashes'
  );
});

test('Records edit modal makes read-only accounts view only', () => {
  assert.equal(recordsSource.includes('getRecordsEditPermissions(authSession?.roleName)'), true);
  assert.equal(recordsSource.includes('canEditRecordFields ? inputClass : readonlyClass'), true);
  assert.equal(recordsSource.includes('disabled={!canEditRecordFields}'), true);
  assert.equal(recordsSource.includes('readOnly={!canEditRecordFields}'), true);
  assert.match(
    recordsSource,
    /!canEditRecordFields \? \([\s\S]*>[\s\S]*Close[\s\S]*<\/button>[\s\S]*\) : \([\s\S]*Save Changes/
  );
  assert.equal(
    recordsSource.includes('This account can view every field below, but records cannot be edited here.'),
    true
  );
});

test('Transmittal status section keeps remarks beside assessment instead of full width', () => {
  const statusSection = transmittalSource.match(
    /\[editModalSectionKeys\.status\]: \(([\s\S]*?)\n\s*\)\n\s*};/
  )?.[1];

  assert.ok(statusSection);
  assert.equal(statusSection.includes('name="assessment"'), true);
  assert.equal(statusSection.includes('name="remarks"'), true);
  assert.equal(statusSection.includes('md:col-span-2'), false);
});

test('Transmittal edit modal builds remarks dropdown from all loaded records', () => {
  assert.match(
    transmittalSource,
    /const editRemarkOptions = useMemo\(\s*\(\) => createEditableRemarkOptions\(records\),\s*\[records\]\s*\)/
  );
});

test('Transmittal table defaults remarks filter to RES and blanks', () => {
  assert.match(
    transmittalSource,
    /const initialFilters = \{[\s\S]*remarks: \[\s*'RES',\s*BLANK_REMARKS_FILTER_OPTION\s*\][\s\S]*\};/
  );
});

test('Transmittal edit remarks field allows typing custom remarks from all loaded options', () => {
  const statusSection = transmittalSource.match(
    /\[editModalSectionKeys\.status\]: \(([\s\S]*?)\n\s*\)\n\s*};/
  )?.[1];

  assert.ok(statusSection);
  assert.equal(statusSection.includes('name="remarks"'), true);
  assert.equal(statusSection.includes('list="transmittal-edit-remarks-options"'), true);
  assert.equal(statusSection.includes('placeholder="Type or choose remarks"'), true);
  assert.equal(statusSection.includes('<datalist id="transmittal-edit-remarks-options">'), true);
  assert.equal(statusSection.includes('editRemarkOptions.map((option)'), true);
  assert.equal(statusSection.includes('name="remarks"\n            value={editForm.remarks}'), true);
  assert.equal(
    statusSection.includes('<select\n            className={inputClass}\n            name="remarks"'),
    false
  );
});

test('Transmittal save paths refresh records from the database after updates', () => {
  assert.equal(transmittalSource.includes('async function refreshTransmittalRecordsFromDatabase'), true);
  assert.equal(
    transmittalSource.includes('await refreshTransmittalRecordsFromDatabase(editForm.transmittalId)'),
    true
  );
  assert.equal(
    transmittalSource.match(/await refreshTransmittalRecordsFromDatabase\(editForm\.transmittalId\)/g)?.length,
    4
  );
});

test('Transmittal daily collection panel can save one collected amount directly', () => {
  assert.equal(transmittalSource.includes('async function handleSaveSingleCollectedAmount'), true);
  assert.equal(transmittalSource.includes('Save Daily Collected'), true);
  assert.match(
    transmittalSource,
    /handleSaveSingleCollectedAmount[\s\S]*dailyCollectedAmount: collectedAmount[\s\S]*collectedDay: editForm\.collectedDay[\s\S]*collectedMonth: editForm\.collectedMonth/
  );
  assert.match(
    transmittalSource,
    /onClick=\{handleSaveSingleCollectedAmount\}[\s\S]*disabled=\{isUpdating \|\| !editForm\.collectedDay \|\| Number\(editForm\.dailyCollectedAmount \|\| 0\) <= 0\}/
  );
});

test('Transmittal daily collection panel lets super admin or main encoder remove saved daily amounts', () => {
  assert.equal(transmittalSource.includes('async function handleRemoveSelectedCollectedPayments'), true);
  assert.equal(transmittalSource.includes('removeDailyCollectedPayments:'), true);
  assert.equal(transmittalSource.includes('Remove Daily Collected'), true);
  assert.equal(transmittalSource.includes('type="checkbox"'), true);
  assert.equal(
    transmittalSource.includes('const { isMainEncoder, isSuperAdmin } = useAuthSession();'),
    true
  );
  assert.equal(
    transmittalSource.includes('const canRemoveDailyCollected = isSuperAdmin || isMainEncoder;'),
    true
  );
  assert.match(
    transmittalSource,
    /canRemoveDailyCollected && selectedCollectedMonthPayments\.length > 0 \? \([\s\S]*Remove Daily Collected/
  );
  assert.match(
    transmittalSource,
    /isRemovingDailyCollected \? \([\s\S]*ConfirmActionButton[\s\S]*label=\{`Confirm/
  );
});

test('Transmittal edit defaults the daily collection selector to today', () => {
  assert.equal(
    transmittalSource.includes(
      'setEditForm(buildEditFormFromRecord(record, currentBusinessDate.month, currentBusinessDate.day))'
    ),
    true
  );
  assert.match(
    transmittalSource,
    /buildEditFormFromRecord\(\s*refreshedRecord,\s*current\.collectedMonth \|\| currentBusinessDate\.month,\s*current\.collectedDay \|\| currentBusinessDate\.day\s*\)/
  );
});

test('Admin dashboard waits for admin auth and uses shared API retry behavior', () => {
  assert.equal(adminDashboardSource.includes('useAuthSession'), true);
  assert.equal(adminDashboardSource.includes('authLoading || !isAdmin'), true);
  assert.equal(adminDashboardSource.includes('fetchRevenueSummaryWithRetry'), false);
  assert.equal(adminDashboardSource.includes('await fetchRevenueSummary()'), true);
});

test('Admin monthly report waits for admin auth before fetching expenses', () => {
  assert.equal(adminMonthlyExpensesSource.includes('useAuthSession'), true);
  assert.equal(adminMonthlyExpensesSource.includes('authLoading || !isAdmin'), true);
  assert.match(
    adminMonthlyExpensesSource,
    /useEffect\(\(\) => \{[\s\S]*if \(authLoading \|\| !isAdmin\)[\s\S]*loadSnapshot\(selectedYear, selectedMonth\);/
  );
});

test('Transmittal day count column derives its visible value from loan dates', () => {
  assert.equal(transmittalSource.includes('getTransmittalDayCountDisplayValue'), true);
  assert.match(
    transmittalSource,
    /if \(field\.key === 'dayCount' && field\.render\) \{[\s\S]*return field\.render\(value, record\);/
  );
});

test('Records day count column derives its visible value from loan dates', () => {
  assert.equal(recordsSource.includes('getTransmittalDayCountDisplayValue'), true);
  assert.match(
    recordsSource,
    /key: 'dayCount'[\s\S]*render: \(_value, record\) => getTransmittalDayCountDisplayValue\(record\)/
  );
  assert.match(
    recordsSource,
    /if \(field\.key === 'dayCount' && field\.render\) \{[\s\S]*return field\.render\(value, record\);/
  );
});

test('Delinquent update panel lets the encoder edit the restructured row label', () => {
  assert.equal(statementPageSource.includes("restructureLabel: '1ST RESTRUCTURED'"), true);
  assert.equal(statementPageSource.includes("'2ND RESTRUCTURED'"), true);
  assert.match(
    statementPageSource,
    /<span>Restructure Label<\/span>[\s\S]*name="restructureLabel"[\s\S]*list="restructure-label-options"[\s\S]*value=\{delinquentForm\.restructureLabel\}/
  );
  assert.match(
    statementPageSource,
    /completeDelinquentTask\(delinquentTaskId,[\s\S]*sheetName: 'Delinquent'[\s\S]*restructureLabel: delinquentForm\.restructureLabel/
  );
});

test('Restructure sheet keeps Delinquent sheet name separate from restructure label', () => {
  assert.match(
    statementPageSource,
    /restructure:\s*\{[\s\S]*sheetName: 'Delinquent'/
  );
  assert.match(
    statementPageSource,
    /restructureLabel: getRestructureLabel\(selectedLoanStatement\)/
  );
  assert.match(
    statementPageSource,
    /sheetName: isDelinquentMode[\s\S]*\? 'Delinquent'/
  );
});

test('Delinquent update fields open in a modal from an edit button', () => {
  assert.equal(statementPageSource.includes('isDelinquentUpdateOpen'), true);
  assert.match(
    statementPageSource,
    /isDelinquentMode \? \([\s\S]*setIsDelinquentUpdateOpen\(true\)[\s\S]*Edit Delinquent/
  );
  assert.match(
    statementPageSource,
    /isDelinquentMode && isDelinquentUpdateOpen \? \([\s\S]*<form[\s\S]*onSubmit=\{handleCompleteDelinquentTask\}/
  );
  assert.doesNotMatch(
    statementPageSource,
    /<aside[\s\S]*Delinquent Update[\s\S]*<\/aside>/
  );
});

test('Delinquent modal lets encoder type label, date restructured, and due date', () => {
  assert.match(
    statementPageSource,
    /<span>Restructure Label<\/span>[\s\S]*name="restructureLabel"[\s\S]*type="text"[\s\S]*list="restructure-label-options"[\s\S]*value=\{delinquentForm\.restructureLabel\}/
  );
  assert.match(
    statementPageSource,
    /<span>Date Restructured<\/span>[\s\S]*name="dateRestructured"[\s\S]*type="date"[\s\S]*value=\{delinquentForm\.dateRestructured\}/
  );
  assert.match(
    statementPageSource,
    /<span>Due Date<\/span>[\s\S]*name="loanDueDate"[\s\S]*type="date"[\s\S]*value=\{delinquentForm\.loanDueDate\}/
  );
  assert.match(
    statementPageSource,
    /completeDelinquentTask\(delinquentTaskId,[\s\S]*restructureLabel: delinquentForm\.restructureLabel[\s\S]*dateRestructured: delinquentForm\.dateRestructured[\s\S]*loanDueDate: delinquentForm\.loanDueDate/
  );
});

test('Super admin sheet edit modal exposes the restructure label field options', () => {
  assert.match(
    statementPageSource,
    /<datalist id="restructure-label-options">[\s\S]*1ST RESTRUCTURED[\s\S]*2ND RESTRUCTURED[\s\S]*<\/datalist>/
  );
  assert.match(
    statementPageSource,
    /<span>Restructure Label<\/span>[\s\S]*name="restructureLabel"[\s\S]*list="restructure-label-options"[\s\S]*value=\{sheetForm\.restructureLabel\}/
  );
});

test('Delinquent sheet UI shows the editable restructured row label in the visible detail list', () => {
  assert.match(
    statementPageSource,
    /\.\.\.\(isSelectedDelinquentStatement \? \[\[displayedRestructureLabel, ''\]\] : \[\]\)/
  );
});

test('Delinquent restructure label row spans and centers the client information table', () => {
  assert.match(
    statementPageSource,
    /const isRestructureLabelRow =[\s\S]*isSelectedDelinquentStatement[\s\S]*label === displayedRestructureLabel[\s\S]*value === ''/
  );
  assert.match(
    statementPageSource,
    /isRestructureLabelRow \? \([\s\S]*className="border-b border-slate-300 bg-white px-3 py-3 text-center text-sm font-semibold uppercase tracking-\[0\.14em\] text-slate-800"/
  );
});

test('Delinquent print layout uses the saved sheet name as the restructured row label', () => {
  assert.equal(statementPrintLayoutSource.includes("'1ST RESTRUCTURED'"), true);
  assert.match(
    statementPrintLayoutSource,
    /isDelinquentStatement \? getRestructureLabel\(loanStatement\) : primaryAmountLabel/
  );
  assert.match(
    statementPrintLayoutSource,
    /label: isDelinquentStatement \? getRestructureLabel\(loanStatement\) : primaryAmountLabel[\s\S]*label: primaryAmountLabel/
  );
});

test('Delinquent print layout centers restructure label across the left section', () => {
  assert.match(
    statementPrintLayoutSource,
    /leftRow\.type === 'label'[\s\S]*<td[\s\S]*colSpan=\{3\}[\s\S]*text-center[\s\S]*\{leftRow\.label\}[\s\S]*<\/td>/
  );
});

test('Statement print title row uses baby blue for active sheets and deep blue for delinquent sheets', () => {
  const titleRow = statementPrintLayoutSource.match(
    /<td\s+colSpan=\{24\}[\s\S]*?STARLEND LENDING INC\. : STATEMENT OF CLIENT&apos;S PAYMENT AS OF \{printYear\}[\s\S]*?<\/td>/
  )?.[0];

  assert.ok(titleRow);
  assert.equal(statementPrintLayoutSource.includes("titleFill: '#95c6d8'"), true);
  assert.equal(
    statementPrintLayoutSource.includes("const titleRowFill = isDelinquentStatement ? '#1c145c' : statementColors.titleFill"),
    true
  );
  assert.equal(
    statementPrintLayoutSource.includes("const titleRowTextColor = isDelinquentStatement ? '#ffffff' : '#000000'"),
    true
  );
  assert.equal(titleRow.includes("isDelinquentStatement ? 'bg-[#1c145c] text-white' : 'bg-[#95c6d8] text-black'"), true);
  assert.equal(titleRow.includes('backgroundColor: titleRowFill'), true);
  assert.equal(titleRow.includes('color: titleRowTextColor'), true);
});

test('Delinquent print action uses the live editable sheet name before save', () => {
  const printButtonIndex = statementPageSource.indexOf('Print Statement');
  const printGuardIndex = statementPageSource.lastIndexOf('!isDelinquentMode', printButtonIndex);

  assert.ok(printButtonIndex > -1);
  assert.equal(printGuardIndex < printButtonIndex && printButtonIndex - printGuardIndex < 300, false);
  assert.match(
    statementPageSource,
    /const printLoanStatement = selectedLoanStatement[\s\S]*restructureLabel: isDelinquentMode[\s\S]*delinquentForm\.restructureLabel/
  );
  assert.match(
    statementPageSource,
    /selectedLoanStatement=\{printLoanStatement\}/
  );
});

test('Delinquent screen details use the same row fields as the workbook image', () => {
  assert.match(
    statementPageSource,
    /\[isSelectedDelinquentStatement \? 'Balance W\/ Interest' : primaryAmountDisplay\.label, formatCurrency\(primaryAmountDisplay\.amount\)\]/
  );
  assert.match(
    statementPageSource,
    /\[isSelectedDelinquentStatement \? 'Date Restructured' : selectedStatementDateDisplay\.label, formatDate\(displayedLoanStarted\)\]/
  );
  assert.equal(statementPageSource.includes("[isSelectedDelinquentStatement ? [['No Interest', '']] : []]"), false);
});

test('Delinquent printable uses workbook row labels and red balance styling', () => {
  assert.equal(statementPrintLayoutSource.includes("'DATE RESTRUCTURED:'"), true);
  assert.equal(statementPrintLayoutSource.includes("'BALANCE W/ INTEREST:'"), true);
  assert.equal(statementPrintLayoutSource.includes("'TOTAL BALANCE:'"), true);
  assert.equal(statementPrintLayoutSource.includes("emphasize: isDelinquentStatement"), true);
  assert.equal(statementPrintLayoutSource.includes('NO INTEREST'), false);
});

test('Future-created accounts and sheets opt in to automatic total balance calculation', () => {
  assert.equal(addNewAccountSource.includes('autoCalculateTotalBalance: true'), true);
  assert.match(
    statementPageSource,
    /createStatementSheet\(transmittalId,[\s\S]*autoCalculateTotalBalance: true/
  );
});

test('Restructure sheet modal treats loan amount as loan balance with interest', () => {
  assert.match(
    statementPageSource,
    /const isCreatingRestructureSheet =[\s\S]*sheetModalMode === 'create' && sheetForm\.creationMode === 'restructure'/
  );
  assert.match(
    statementPageSource,
    /<span>\{isSheetFormRestructure \? 'Loan Balance With Interest' : 'Loan Amount'\}<\/span>[\s\S]*name="loanAmount"/
  );
});

test('Future restructure sheets show computed total balance without changing legacy sheets', () => {
  assert.match(
    statementPageSource,
    /const shouldComputeSheetTotalBalance =[\s\S]*isCreatingRestructureSheet \|\|[\s\S]*selectedLoanStatement\?\.autoBalanceEnabled/
  );
  assert.match(
    statementPageSource,
    /const displayedSheetTotalBalance = shouldComputeSheetTotalBalance[\s\S]*calculateAutoTotalBalanceInput\(sheetForm\.loanAmount, sheetForm\.totalPayment\)[\s\S]*sheetForm\.totalBalance/
  );
  assert.match(
    statementPageSource,
    /name="totalBalance"[\s\S]*value=\{displayedSheetTotalBalance\}[\s\S]*readOnly=\{shouldComputeSheetTotalBalance\}/
  );
  assert.match(
    statementPageSource,
    /totalBalance: getSheetTotalBalancePayload\(\)/
  );
});

test('Loan statement sheet edit button is visible to main encoder while delete stays super admin only', () => {
  assert.equal(statementPageSource.includes("import { useAuthSession } from '../../context/AuthContext';"), true);
  assert.equal(statementPageSource.includes('const { isMainEncoder, isSuperAdmin } = useAuthSession();'), true);
  assert.match(
    statementPageSource,
    /const canDeleteSelectedSheet =[\s\S]*isSuperAdmin &&[\s\S]*loanStatements\.length > 1/
  );
  assert.match(
    statementPageSource,
    /const canEditSelectedSheet =[\s\S]*isMainEncoder &&[\s\S]*Number\.isInteger/
  );
  assert.match(
    statementPageSource,
    /isMainEncoder \? \([\s\S]*Edit Sheet[\s\S]*\) : null/
  );
  assert.match(
    statementPageSource,
    /isSuperAdmin \? \([\s\S]*Delete Sheet[\s\S]*\) : null/
  );
});

test('Add new account captures statement signatories', () => {
  assert.equal(addNewAccountSource.includes('preparedByText'), true);
  assert.equal(addNewAccountSource.includes('checkedByText'), true);
  assert.equal(addNewAccountSource.includes('approvedByText'), true);
  assert.equal(addNewAccountSource.includes('Prepared By'), true);
  assert.equal(addNewAccountSource.includes('Checked By'), true);
  assert.equal(addNewAccountSource.includes('Approved By'), true);
  assert.match(
    addNewAccountSource,
    /preparedBy: parseListInput\(sheet\.preparedByText\)/
  );
});

test('Add new account uses standard compact website input sizing', () => {
  assert.match(
    addNewAccountSource,
    /const inputClass =\s*'[^']*rounded-xl[^']*px-3 py-2[^']*text-sm/
  );
  assert.match(
    addNewAccountSource,
    /const textareaClass =\s*'[^']*min-h-20[^']*rounded-xl[^']*px-3 py-2[^']*text-sm/
  );
  assert.match(
    addNewAccountSource,
    /const fieldCardClass =\s*'[^']*rounded-xl[^']*p-3/
  );
});

test('Add new account container is reduced to eighty percent width', () => {
  assert.equal(
    addNewAccountSource.includes('w-[80%]'),
    true
  );
});

test('Add new account container has fixed height with vertical scroll', () => {
  assert.equal(
    addNewAccountSource.includes('h-[calc(200vh-16rem)] w-[80%] min-h-0') &&
      addNewAccountSource.includes('flex h-full min-h-0 flex-col overflow-hidden') &&
      addNewAccountSource.includes('grid min-h-0 flex-1 items-start gap-0 overflow-y-scroll'),
    true
  );
});

test('Add new account inputs use minimalist modern styling', () => {
  assert.match(
    addNewAccountSource,
    /const inputClass =\s*'[^']*border-slate-300[^']*bg-white\/95[^']*shadow-\[inset_0_1px_0_rgba\(15,23,42,0\.03\)\][^']*hover:border-slate-400[^']*focus:border-emerald-500/
  );
  assert.match(
    addNewAccountSource,
    /const textareaClass =\s*'[^']*border-slate-300[^']*bg-white\/95[^']*hover:border-slate-400[^']*focus:border-emerald-500/
  );
});
