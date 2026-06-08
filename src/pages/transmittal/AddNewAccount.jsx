import { useEffect, useState } from 'react';
import ConfirmActionButton from '../../components/ConfirmActionButton';
import FeedbackModal from '../../components/FeedbackModal';
import {
  createTransmittal,
  fetchCollectors,
  fetchNorthernSamarBarangays,
  fetchNorthernSamarCities,
  fetchTransmittals
} from '../../services/api';
import {
  ADD_NEW_ACCOUNT_REMARK_OPTIONS,
  getAddNewAccountRemarkOptionValue,
  getDerivedDayCountDisplayValue,
  normalizeAddNewAccountRemarkValue
} from '../../utils/borrowerEntryState';
import { createEmptyFeedbackModalState } from '../../utils/feedbackModal';
import { composeStructuredAddress } from '../../utils/structuredAddress.js';

function createEmptyLoanSheet(index = 0) {
  return {
    sheetName: index === 0 ? 'Active' : 'Delinquent',
    loanStarted: '',
    amountLoan: '',
    fixedDailyAmount: '',
    loanBalanceWithInterest: '',
    loanDueDate: '',
    dayCount: '',
    remarks: '',
    preparedByText: '',
    checkedByText: '',
    approvedByText: ''
  };
}

const initialForm = {
  firstName: '',
  middleName: '',
  lastName: '',
  extensionName: '',
  partnerName: '',
  street: '',
  citymunCode: '',
  citymunName: '',
  barangayCode: '',
  barangayName: '',
  collector: '',
  coMakers: [''],
  assessment: '',
  loanStatements: [createEmptyLoanSheet(0)]
};

const loanSheetTypeOptions = [
  { value: 'Active', label: 'Actives' },
  { value: 'Delinquent', label: 'Delinquents' }
];

const sectionCardClass =
  'rounded-xl border border-slate-200/80 bg-white/95 p-4 shadow-[0_12px_28px_rgba(148,163,184,0.12)] backdrop-blur-xl';
const fieldCardClass =
  'rounded-xl border border-slate-200/80 bg-white/80 p-3 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition focus-within:border-emerald-300 focus-within:bg-white';
const fieldLabelClass =
  'text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500';
const fieldHintClass = 'mt-1 text-xs leading-5 text-slate-400';
const inputClass =
  'mt-2 w-full rounded-xl border border-slate-300 bg-white/95 px-3 py-2 text-sm text-slate-900 shadow-[inset_0_1px_0_rgba(15,23,42,0.03)] outline-none transition placeholder:text-slate-400 hover:border-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 disabled:bg-slate-100';
const textareaClass =
  'mt-2 min-h-20 w-full resize-y rounded-xl border border-slate-300 bg-white/95 px-3 py-2 text-sm text-slate-900 shadow-[inset_0_1px_0_rgba(15,23,42,0.03)] outline-none transition placeholder:text-slate-400 hover:border-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100';
const sheetFieldClass = fieldCardClass;
const sheetLabelClass = fieldLabelClass;
const sheetInputClass = inputClass;
const sheetTextareaClass = textareaClass;

function formatCurrency(value) {
  const amount = Number(value);

  if (!Number.isFinite(amount) || value === '') {
    return '';
  }

  return new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP'
  }).format(amount);
}

function formatAssessment(value) {
  if (!value) {
    return '';
  }

  return value.charAt(0).toUpperCase() + value.slice(1);
}

function parseListInput(value) {
  return String(value || '')
    .split(/[\n,]/)
    .map((entry) => entry.trim())
    .filter(Boolean);
}

function formatBorrowerName(
  firstName,
  middleName,
  lastName,
  extensionName,
  middleMode = 'full'
) {
  const normalizedFirstName = String(firstName || '').trim();
  const normalizedMiddleName = String(middleName || '').trim();
  const normalizedLastName = String(lastName || '').trim();
  const normalizedExtensionName = String(extensionName || '').trim();
  const middleValue =
    middleMode === 'initial'
      ? normalizedMiddleName
        ? `${normalizedMiddleName.charAt(0).toUpperCase()}.`
        : ''
      : middleMode === 'omit'
        ? ''
        : normalizedMiddleName;

  return [
    normalizedFirstName,
    middleValue,
    normalizedLastName,
    normalizedExtensionName
  ]
    .filter(Boolean)
    .join(' ');
}

function FormSection({ eyebrow, title, description, children, className = '' }) {
  return (
    <section className={`${sectionCardClass} ${className}`.trim()}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-emerald-600">
            {eyebrow}
          </p>
          <h3 className="mt-2 text-xl font-semibold tracking-tight text-slate-900">
            {title}
          </h3>
          {description ? (
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
              {description}
            </p>
          ) : null}
        </div>
      </div>
      <div className="mt-5">{children}</div>
    </section>
  );
}

function FieldCard({ label, hint, children, className = '' }) {
  return (
    <label className={`${fieldCardClass} ${className}`.trim()}>
      <span className={fieldLabelClass}>{label}</span>
      {hint ? <p className={fieldHintClass}>{hint}</p> : null}
      {children}
    </label>
  );
}

function AddNewAccount() {
  const [form, setForm] = useState(initialForm);
  const [activeSheetIndex, setActiveSheetIndex] = useState(0);
  const [records, setRecords] = useState([]);
  const [cities, setCities] = useState([]);
  const [barangays, setBarangays] = useState([]);
  const [collectors, setCollectors] = useState([]);
  const [isLoadingBarangays, setIsLoadingBarangays] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState(createEmptyFeedbackModalState());

  useEffect(() => {
    async function loadPageData() {
      try {
        const [transmittalsResponse, citiesResponse, collectorsResponse] = await Promise.all([
          fetchTransmittals(),
          fetchNorthernSamarCities(),
          fetchCollectors()
        ]);

        setRecords(transmittalsResponse.data || []);
        setCities(citiesResponse.data || []);
        setCollectors(collectorsResponse.data || []);
      } catch {
        setFeedback({
          type: 'error',
          message: 'Unable to load the add new account page data right now.'
        });
      }
    }

    loadPageData();
  }, []);

  useEffect(() => {
    async function loadBarangays() {
      if (!form.citymunCode) {
        setBarangays([]);
        return;
      }

      setIsLoadingBarangays(true);

      try {
        const response = await fetchNorthernSamarBarangays(form.citymunCode);
        setBarangays(response.data || []);
      } catch {
        setFeedback({
          type: 'error',
          message: 'Unable to load barangays for the selected municipality.'
        });
      } finally {
        setIsLoadingBarangays(false);
      }
    }

    loadBarangays();
  }, [form.citymunCode]);

  function handleInputChange(event) {
    const { name, value } = event.target;

    if (name === 'citymunCode') {
      const selectedCity = cities.find((city) => city.citymunCode === value);

      setForm((current) => ({
        ...current,
        citymunCode: value,
        citymunName: selectedCity?.citymunName || '',
        barangayCode: '',
        barangayName: ''
      }));

      return;
    }

    if (name === 'barangayCode') {
      const selectedBarangay = barangays.find(
        (barangay) => barangay.barangayCode === value
      );

      setForm((current) => ({
        ...current,
        barangayCode: value,
        barangayName: selectedBarangay?.barangayName || ''
      }));

      return;
    }

    setForm((current) => ({
      ...current,
      [name]: value
    }));
  }

  function handleCoMakerChange(index, value) {
    setForm((current) => ({
      ...current,
      coMakers: current.coMakers.map((entry, entryIndex) =>
        entryIndex === index ? value : entry
      )
    }));
  }

  function handleAddCoMaker() {
    setForm((current) => ({
      ...current,
      coMakers: [...current.coMakers, '']
    }));
  }

  function handleRemoveCoMaker(index) {
    setForm((current) => {
      const nextCoMakers = current.coMakers.filter(
        (_entry, entryIndex) => entryIndex !== index
      );

      return {
        ...current,
        coMakers: nextCoMakers.length > 0 ? nextCoMakers : ['']
      };
    });
  }

  function handleReset() {
    setForm(initialForm);
    setActiveSheetIndex(0);
    setBarangays([]);
    setFeedback(createEmptyFeedbackModalState());
  }

  async function submitTransmittal() {
    setIsSaving(true);
    setFeedback(createEmptyFeedbackModalState());

    try {
      const borrowerAccountName = formatBorrowerName(
        form.firstName,
        form.middleName,
        form.lastName,
        form.extensionName,
        'omit'
      );
      const normalizedLoanStatements = form.loanStatements.map((sheet) => ({
        ...sheet,
        dayCount: getDerivedDayCountDisplayValue(sheet.loanStarted, sheet.loanDueDate),
        remarks: normalizeAddNewAccountRemarkValue(sheet.remarks),
        preparedBy: parseListInput(sheet.preparedByText),
        checkedBy: parseListInput(sheet.checkedByText),
        approvedBy: parseListInput(sheet.approvedByText)
      }));
      const response = await createTransmittal({
        ...form,
        autoCalculateTotalBalance: true,
        accountName: borrowerAccountName,
        partnerName: String(form.partnerName || '').trim(),
        loanStatements: normalizedLoanStatements
      });
      setRecords((current) => [response.data, ...current]);
      setForm(initialForm);
      setActiveSheetIndex(0);
      setBarangays([]);
      setFeedback({
        type: 'success',
        message: 'Account has beem successfully added.'
      });
    } catch (error) {
      setFeedback({
        type: 'error',
        message: error.message || 'Unable to save account.'
      });
    } finally {
      setIsSaving(false);
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
  }

  function handleLoanSheetChange(field, value) {
    setForm((current) => ({
      ...current,
      loanStatements: current.loanStatements.map((sheet, index) =>
        index === activeSheetIndex
          ? {
              ...sheet,
              [field]:
                field === 'remarks'
                  ? normalizeAddNewAccountRemarkValue(value)
                  : value
            }
          : sheet
      )
    }));
  }

  function handleAddSheet() {
    setForm((current) => {
      const nextIndex = current.loanStatements.length;
      const nextSheets = [...current.loanStatements, createEmptyLoanSheet(nextIndex)];
      setActiveSheetIndex(nextIndex);

      return {
        ...current,
        loanStatements: nextSheets
      };
    });
  }

  function handleDeleteSheet(indexToDelete) {
    setForm((current) => {
      const nextSheets = current.loanStatements
        .filter((_sheet, index) => index !== indexToDelete)
        .map((sheet, index) => ({
          ...sheet,
          sheetName: sheet.sheetName || (index === 0 ? 'Active' : 'Delinquent')
        }));

      const normalizedSheets =
        nextSheets.length > 0
          ? nextSheets.map((sheet, index) => ({
              ...sheet,
              sheetName: sheet.sheetName || (index === 0 ? 'Active' : 'Delinquent')
            }))
          : [createEmptyLoanSheet(0)];

      const nextActiveIndex = Math.min(
        indexToDelete >= normalizedSheets.length ? normalizedSheets.length - 1 : activeSheetIndex,
        normalizedSheets.length - 1
      );
      setActiveSheetIndex(Math.max(0, nextActiveIndex));

      return {
        ...current,
        loanStatements: normalizedSheets
      };
    });
  }

  const coMakerValues = form.coMakers
    .map((entry) => entry.trim())
    .filter(Boolean);
  const activeLoanSheet =
    form.loanStatements[activeSheetIndex] || createEmptyLoanSheet(activeSheetIndex);
  const borrowerAccountName = formatBorrowerName(
    form.firstName,
    form.middleName,
    form.lastName,
    form.extensionName,
    'omit'
  );
  const previewName =
    String(form.partnerName || '').trim() ||
    formatBorrowerName(form.firstName, form.middleName, form.lastName, form.extensionName);
  const activeDayCount = getDerivedDayCountDisplayValue(
    activeLoanSheet.loanStarted,
    activeLoanSheet.loanDueDate
  );
  const collectorOptions = [
    ...new Set(
      collectors
        .map((collector) => String(collector.fullName || '').trim())
        .filter(Boolean)
    )
  ].sort((left, right) => left.localeCompare(right, undefined, { sensitivity: 'base' }));

  const previewRows = [
    ['Loan Sheet', activeLoanSheet.sheetName || 'Active'],
    [
      'Account',
      borrowerAccountName
    ],
    ['Name', previewName],
    ['Co-Makers', coMakerValues.join(', ')],
    ['Address', composeStructuredAddress(form.street, form.citymunName, form.barangayName)],
    ['Collector', form.collector || ''],
    ['Loan Started Date', activeLoanSheet.loanStarted || ''],
    ['Amount Loan', formatCurrency(activeLoanSheet.amountLoan)],
    ['Fixed Daily Amount', formatCurrency(activeLoanSheet.fixedDailyAmount)],
    [
      'Loan Balance With Interest',
      formatCurrency(activeLoanSheet.loanBalanceWithInterest)
    ],
    ['Loan Due Date', activeLoanSheet.loanDueDate || ''],
    ["Day's Count", activeDayCount],
    ['Remarks', getAddNewAccountRemarkOptionValue(activeLoanSheet.remarks)],
    ['Prepared By', parseListInput(activeLoanSheet.preparedByText).join(', ')],
    ['Checked By', parseListInput(activeLoanSheet.checkedByText).join(', ')],
    ['Approved By', parseListInput(activeLoanSheet.approvedByText).join(', ')],
    ['Assessment', formatAssessment(form.assessment)]
  ];

  return (
    <section className="mx-auto h-[calc(200vh-16rem)] w-[80%] min-h-0">
      <div className="flex h-full min-h-0 flex-col overflow-hidden rounded-[34px] border border-slate-300 bg-white shadow-[0_34px_90px_rgba(15,23,42,0.10)]">
        <div className="border-b border-slate-300  px-6 py-5 text-green-700">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.32em] text-green-700">
                Starlend Lending Inc.
              </p>
              <h2 className="mt-2 text-2xl font-semibold tracking-[0.04em] sm:text-3xl">
                Add New Account
              </h2>

            </div>

            
          </div>
        </div>

        <div className="grid min-h-0 flex-1 items-start gap-0 overflow-y-scroll xl:grid-cols-[minmax(0,1.65fr)_380px]">
          <form
            className="grid gap-5 border-b border-slate-300 bg-[linear-gradient(180deg,#f8fbff,#eef7f3_50%,#f8fafc)] p-6 xl:border-r xl:border-b-0 xl:p-7"
            onSubmit={handleSubmit}
          >
           

            <div className="rounded-[30px] border border-slate-200/80 bg-white/70 p-5 shadow-[0_24px_60px_rgba(148,163,184,0.10)]">
              <div className="mb-5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-emerald-600">
                  Borrower And Loan Register
                </p>
                <h3 className="mt-2 text-xl font-semibold tracking-tight text-slate-900">
                  Core Entry Details
                </h3>
                <p className="mt-2 text-sm leading-6 text-slate-500">
                  Encode the borrower identity, location, and loan details with a cleaner input layout.
                </p>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
              <label className={sheetFieldClass}>
                <span className={sheetLabelClass}>First Name</span>
                <input
                  className={sheetInputClass}
                name="firstName"
                type="text"
                value={form.firstName}
                onChange={handleInputChange}
                placeholder="Enter first name"
              />
            </label>

              <label className={sheetFieldClass}>
                <span className={sheetLabelClass}>Middle Name</span>
                <input
                  className={sheetInputClass}
                name="middleName"
                type="text"
                value={form.middleName}
                onChange={handleInputChange}
                placeholder="Enter middle name"
              />
            </label>

              <label className={sheetFieldClass}>
                <span className={sheetLabelClass}>Last Name</span>
                <input
                  className={sheetInputClass}
                name="lastName"
                type="text"
                value={form.lastName}
                onChange={handleInputChange}
                placeholder="Enter last name"
              />
            </label>

              <label className={sheetFieldClass}>
                <span className={sheetLabelClass}>Ext. Name</span>
                <input
                  className={sheetInputClass}
                name="extensionName"
                type="text"
                value={form.extensionName}
                onChange={handleInputChange}
                placeholder="Optional suffix"
              />
            </label>

              <label className={sheetFieldClass}>
                <span className={sheetLabelClass}>Partner Name</span>
                <input
                  className={sheetInputClass}
                  name="partnerName"
                  type="text"
                  value={form.partnerName}
                  onChange={handleInputChange}
                  placeholder="Shown in the statement Name row"
                />
              </label>

              <label className={sheetFieldClass}>
                <span className={sheetLabelClass}>Street</span>
                <input
                  className={sheetInputClass}
                name="street"
                type="text"
                value={form.street}
                onChange={handleInputChange}
                placeholder="Enter street"
              />
            </label>

              <label className={sheetFieldClass}>
                <span className={sheetLabelClass}>City Or Municipality</span>
                <select
                  className={sheetInputClass}
                name="citymunCode"
                value={form.citymunCode}
                onChange={handleInputChange}
              >
                <option value="">Select city or municipality</option>
                {cities.map((city) => (
                  <option key={city.citymunCode} value={city.citymunCode}>
                    {city.citymunName}
                  </option>
                ))}
              </select>
            </label>

              <label className={sheetFieldClass}>
                <span className={sheetLabelClass}>Barangay</span>
                <select
                  className={sheetInputClass}
                name="barangayCode"
                value={form.barangayCode}
                onChange={handleInputChange}
                disabled={!form.citymunCode || isLoadingBarangays}
              >
                <option value="">
                  {isLoadingBarangays
                    ? 'Loading barangays...'
                    : 'Select barangay'}
                </option>
                {barangays.map((barangay) => (
                  <option key={barangay.barangayCode} value={barangay.barangayCode}>
                    {barangay.barangayName}
                  </option>
                ))}
              </select>
            </label>

              </div>
            </div>

            <div className="rounded-[30px] border border-slate-200/80 bg-white/70 p-5 shadow-[0_24px_60px_rgba(148,163,184,0.10)]">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-emerald-600">
                    Loan Sheets
                  </p>
                  <p className="mt-2 text-sm leading-6 text-slate-500">
                    Add a new sheet for another lending cycle, or remove an extra sheet before saving.
                  </p>
                </div>

              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                {form.loanStatements.map((sheet, index) => {
                  const isActive = index === activeSheetIndex;

                  return (
                    <button
                      key={`${sheet.sheetName}-${index}`}
                      type="button"
                      className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                        isActive
                          ? 'bg-green-700 text-white shadow-sm'
                          : 'border border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                      }`}
                      onClick={() => setActiveSheetIndex(index)}
                    >
                      {(sheet.sheetName || 'Active') + ` ${index + 1}`}
                    </button>
                  );
                })}
              </div>

              <div className="mt-5 grid gap-4 md:grid-cols-2">
                <label className={sheetFieldClass}>
                  <span className={sheetLabelClass}>Sheet Name</span>
                  <select
                    className={sheetInputClass}
                    value={activeLoanSheet.sheetName}
                    onChange={(event) =>
                      handleLoanSheetChange('sheetName', event.target.value)
                    }
                  >
                    {loanSheetTypeOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className={sheetFieldClass}>
                  <span className={sheetLabelClass}>Collector</span>
                  <select
                    className={sheetInputClass}
                    name="collector"
                    value={form.collector}
                    onChange={handleInputChange}
                  >
                    <option value="">Select collector</option>
                    {collectorOptions.map((collectorName) => (
                      <option key={collectorName} value={collectorName}>
                        {collectorName}
                      </option>
                    ))}
                  </select>
                </label>

                <label className={sheetFieldClass}>
                  <span className={sheetLabelClass}>Date Released</span>
                  <input
                    className={sheetInputClass}
                    type="date"
                    value={activeLoanSheet.loanStarted}
                    onChange={(event) =>
                      handleLoanSheetChange('loanStarted', event.target.value)
                    }
                  />
                </label>

                <label className={sheetFieldClass}>
                  <span className={sheetLabelClass}>Due Date</span>
                  <input
                    className={sheetInputClass}
                    type="date"
                    value={activeLoanSheet.loanDueDate}
                    onChange={(event) =>
                      handleLoanSheetChange('loanDueDate', event.target.value)
                    }
                  />
                </label>

                <label className={sheetFieldClass}>
                  <span className={sheetLabelClass}>Loan Amount</span>
                  <input
                    className={`${sheetInputClass} no-spinner`}
                    type="number"
                    value={activeLoanSheet.amountLoan}
                    onChange={(event) =>
                      handleLoanSheetChange('amountLoan', event.target.value)
                    }
                    placeholder="0.00"
                    min="0"
                    step="0.01"
                  />
                </label>

                <label className={sheetFieldClass}>
                  <span className={sheetLabelClass}>Daily Payment</span>
                  <input
                    className={`${sheetInputClass} no-spinner`}
                    type="number"
                    value={activeLoanSheet.fixedDailyAmount}
                    onChange={(event) =>
                      handleLoanSheetChange('fixedDailyAmount', event.target.value)
                    }
                    placeholder="0.00"
                    min="0"
                    step="0.01"
                  />
                </label>

                <label className={sheetFieldClass}>
                  <span className={sheetLabelClass}>Balance Amount</span>
                  <input
                    className={`${sheetInputClass} no-spinner`}
                    type="number"
                    value={activeLoanSheet.loanBalanceWithInterest}
                    onChange={(event) =>
                      handleLoanSheetChange(
                        'loanBalanceWithInterest',
                        event.target.value
                      )
                    }
                    placeholder="0.00"
                    min="0"
                    step="0.01"
                  />
                </label>

                <label className={sheetFieldClass}>
                  <span className={sheetLabelClass}>Day&apos;s Count</span>
                  <input
                    className={`${sheetInputClass} no-spinner`}
                    type="text"
                    value={activeDayCount}
                    readOnly
                    placeholder="Calculated automatically"
                  />
                </label>

                <label className={sheetFieldClass}>
                  <span className={sheetLabelClass}>Prepared By</span>
                  <textarea
                    className={sheetTextareaClass}
                    value={activeLoanSheet.preparedByText}
                    onChange={(event) =>
                      handleLoanSheetChange('preparedByText', event.target.value)
                    }
                    placeholder="Use commas or new lines"
                  />
                </label>

                <label className={sheetFieldClass}>
                  <span className={sheetLabelClass}>Checked By</span>
                  <textarea
                    className={sheetTextareaClass}
                    value={activeLoanSheet.checkedByText}
                    onChange={(event) =>
                      handleLoanSheetChange('checkedByText', event.target.value)
                    }
                    placeholder="Use commas or new lines"
                  />
                </label>

                <label className={`${sheetFieldClass} md:col-span-2`}>
                  <span className={sheetLabelClass}>Approved By</span>
                  <textarea
                    className={sheetTextareaClass}
                    value={activeLoanSheet.approvedByText}
                    onChange={(event) =>
                      handleLoanSheetChange('approvedByText', event.target.value)
                    }
                    placeholder="Use commas or new lines"
                  />
                </label>
              </div>
            </div>

            <div className="rounded-[30px] border border-slate-200/80 bg-white/70 p-5 shadow-[0_24px_60px_rgba(148,163,184,0.10)]">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-emerald-600">
                    Co Makers
                  </p>
                  <p className="mt-2 text-sm leading-6 text-slate-500">
                    Add one or more co-makers exactly as they should appear on the statement.
                  </p>
                </div>
                <button
                  type="button"
                  className="rounded-full border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-100"
                  onClick={handleAddCoMaker}
                >
                  + Co Maker
                </button>
              </div>

              <div className="mt-4 grid gap-3">
                {form.coMakers.map((coMaker, index) => (
                  <div
                    key={`co-maker-${index}`}
                    className="grid gap-3 rounded-[24px] border border-slate-200/80 bg-white p-4 shadow-[0_12px_30px_rgba(148,163,184,0.10)] md:grid-cols-[minmax(0,1fr)_auto]"
                  >
                    <div>
                      <p className={fieldLabelClass}>Co Maker {index + 1}</p>
                      <input
                        className={inputClass}
                        type="text"
                        value={coMaker}
                        onChange={(event) => handleCoMakerChange(index, event.target.value)}
                        placeholder={`Enter co maker ${index + 1}`}
                      />
                    </div>
                    {form.coMakers.length > 1 ? (
                      <button
                        type="button"
                        className="self-end rounded-full border border-rose-200 bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-700 transition hover:bg-rose-100"
                        onClick={() => handleRemoveCoMaker(index)}
                      >
                        Remove
                      </button>
                    ) : null}
                  </div>
                ))}
              </div>
            </div>

            <div className="grid gap-5 xl:grid-cols-[minmax(0,1.4fr)_320px]">
              <div className="rounded-[30px] border border-slate-200/80 bg-white/70 p-5 shadow-[0_24px_60px_rgba(148,163,184,0.10)]">
                <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-emerald-600">
                  Sheet Remarks
                </p>
                <p className="mt-2 text-sm leading-6 text-slate-500">
                  Choose the active sheet remark. BLANK saves an empty remarks value.
                </p>
                <select
                  className={sheetInputClass}
                  value={getAddNewAccountRemarkOptionValue(activeLoanSheet.remarks)}
                  onChange={(event) =>
                    handleLoanSheetChange('remarks', event.target.value)
                  }
                >
                  {ADD_NEW_ACCOUNT_REMARK_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="rounded-[30px] border border-slate-200/80 bg-white/70 p-5 shadow-[0_24px_60px_rgba(148,163,184,0.10)]">
                <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-emerald-600">
                  Assessment
                </p>
                <p className="mt-2 text-sm leading-6 text-slate-500">
                  Choose the borrower status used throughout the records and print views.
                </p>
                <select
                  className={sheetInputClass}
                  name="assessment"
                  value={form.assessment}
                  onChange={handleInputChange}
                >
                  <option value="">Select assessment</option>
                  <option value="inactive">Inactive</option>
                  <option value="active">Active</option>
                </select>
              </div>
            </div>

            <div className="rounded-[30px]  p-5 text-white ">
              <div className="mt-4 flex flex-wrap justify-end gap-3">
                <ConfirmActionButton
                  label="Save Account"
                  confirmLabel="Confirm Save"
                  pendingLabel="Saving..."
                  title="Save this account?"
                  message="Please review the borrower, address, co makers, and loan details before saving this account to the database."
                  className="rounded-full bg-gradient-to-r from-emerald-500 to-emerald-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:from-emerald-600 hover:to-emerald-700 disabled:cursor-progress disabled:opacity-70"
                  onConfirm={submitTransmittal}
                  disabled={isSaving}
                  isPending={isSaving}
                />
                <ConfirmActionButton
                  label="Clear Form"
                  confirmLabel="Confirm Clear"
                  title="Clear the current form?"
                  message="This will remove the values currently entered on the add new account form. Saved records will not be affected."
                  className="rounded-full border border-green-15 bg-rose-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
                  onConfirm={handleReset}
                />
              </div>
            </div>
          </form>

          <aside className="bg-[linear-gradient(180deg,#f8fafc,#eef2ff)] p-6">
            <div className="sticky top-24 grid gap-5">
       
              <div className="overflow-hidden rounded-[30px] border border-slate-200/80 bg-white/95 shadow-[0_24px_60px_rgba(148,163,184,0.14)]">
                <div className="grid gap-0">
                  {previewRows.map(([label, value]) => (
                    <div
                      key={label}
                      className="grid grid-cols-[118px_minmax(0,1fr)] border-b border-slate-200 last:border-b-0"
                    >
                      <dt className="bg-slate-50 px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                        {label}
                      </dt>
                      <dd className="min-h-[56px] px-4 py-3 text-sm font-medium leading-6 text-slate-800">
                        {value || '-'}
                      </dd>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>
      <FeedbackModal
        feedback={feedback}
        onClose={() => setFeedback(createEmptyFeedbackModalState())}
      />
    </section>
  );
}

export default AddNewAccount;
