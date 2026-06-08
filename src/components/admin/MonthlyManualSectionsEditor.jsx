import ConfirmActionButton from '../ConfirmActionButton';
import { getManualSectionDraftRequiredInputMessage } from '../../utils/admin/monthlyReportManualSections';

function MonthlyManualSectionsEditor({
  sections,
  isSaving,
  feedback,
  hasUnsavedChanges,
  onSectionNameChange,
  onEntryChange,
  onAddSection,
  onRemoveSection,
  onAddRow,
  onRemoveRow,
  onSave
}) {
  const missingRequiredInputsMessage = getManualSectionDraftRequiredInputMessage(sections);

  return (
    <aside className="rounded-[24px] border border-slate-200 bg-slate-50 p-5">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
          Cash Advances
        </p>
        <h4 className="mt-2 text-lg font-semibold text-slate-900">
          Edit The Lower Cash-Advance Tables
        </h4>
        <p className="mt-2 text-sm leading-6 text-slate-500">
          Add or revise the monthly cash-advance sections that appear below the income statement.
        </p>
      </div>

      <div className="mt-5 grid max-h-[72vh] gap-4 overflow-y-auto pr-1">
        {sections.map((section, sectionIndex) => (
          <div
            key={`manual-section-draft-${sectionIndex}`}
            className="rounded-[20px] border border-slate-200 bg-white p-4"
          >
            <div className="flex items-center justify-between gap-3">
              <input
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-700 outline-none transition focus:border-emerald-300 focus:ring-4 focus:ring-emerald-100"
                type="text"
                value={section.sectionName}
                onChange={(event) =>
                  onSectionNameChange(sectionIndex, event.target.value)
                }
                placeholder="Section name"
              />
              <button
                type="button"
                className="rounded-full border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
                onClick={() => onRemoveSection(sectionIndex)}
              >
                Remove
              </button>
            </div>

            <div className="mt-4 grid gap-3">
              {section.entries.map((entry, entryIndex) => (
                <div
                  key={`manual-entry-${sectionIndex}-${entryIndex}`}
                  className="grid gap-3 rounded-[16px] border border-slate-200 bg-slate-50 p-3"
                >
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-700 outline-none transition focus:border-emerald-300 focus:ring-4 focus:ring-emerald-100 no-spinner"
                    value={entry.amount}
                    onChange={(event) =>
                      onEntryChange(sectionIndex, entryIndex, 'amount', event.target.value)
                    }
                    placeholder="Amount"
                  />
                  <input
                    type="date"
                    className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-700 outline-none transition focus:border-emerald-300 focus:ring-4 focus:ring-emerald-100"
                    value={entry.entryDate}
                    onChange={(event) =>
                      onEntryChange(sectionIndex, entryIndex, 'entryDate', event.target.value)
                    }
                  />
                  <button
                    type="button"
                    className="rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                    onClick={() => onRemoveRow(sectionIndex, entryIndex)}
                  >
                    Remove Row
                  </button>
                </div>
              ))}
            </div>

            <button
              type="button"
              className="mt-4 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
              onClick={() => onAddRow(sectionIndex)}
            >
              Add Row
            </button>
          </div>
        ))}
      </div>

      <div className="mt-5 flex flex-wrap gap-3">
        <button
          type="button"
          className="rounded-full border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          onClick={onAddSection}
        >
          Add Section
        </button>
        <span
          className="group relative inline-flex"
          title={missingRequiredInputsMessage || undefined}
        >
          <ConfirmActionButton
            label={isSaving ? 'Saving...' : hasUnsavedChanges ? 'Save Manual Tables' : 'Saved'}
            confirmLabel="Confirm Save"
            pendingLabel="Saving..."
            title="Save the cash-advance tables?"
            message="This will update the lower cash-advance tables for the selected month."
            className="rounded-full bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-70"
            confirmClassName="rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
            onConfirm={onSave}
            disabled={isSaving || !hasUnsavedChanges || Boolean(missingRequiredInputsMessage)}
            isPending={isSaving}
          />
          {missingRequiredInputsMessage ? (
            <span className="pointer-events-none absolute bottom-[calc(100%+0.5rem)] left-0 z-30 hidden w-72 rounded-2xl bg-slate-900 px-4 py-3 text-xs font-semibold leading-5 text-white shadow-[0_16px_36px_rgba(15,23,42,0.24)] group-hover:block group-focus-within:block">
              {missingRequiredInputsMessage}
            </span>
          ) : null}
        </span>
      </div>

      {feedback.message ? (
        <p
          className={`mt-4 rounded-[18px] px-4 py-3 text-sm font-medium ${
            feedback.type === 'success'
              ? 'bg-emerald-50 text-emerald-700'
              : 'bg-rose-50 text-rose-700'
          }`}
        >
          {feedback.message}
        </p>
      ) : null}
    </aside>
  );
}

export default MonthlyManualSectionsEditor;
