import ConfirmActionButton from '../ConfirmActionButton';
import ScreenModal from '../ScreenModal';

function renderFeedbackBanner(feedback) {
  if (!feedback?.message) {
    return null;
  }

  return (
    <p
      className={`rounded-[18px] px-4 py-3 text-sm font-medium ${
        feedback.type === 'success'
          ? 'bg-emerald-50 text-emerald-700'
          : 'bg-rose-50 text-rose-700'
      }`}
    >
      {feedback.message}
    </p>
  );
}

function MonthlyCustomColumnsModal({
  isOpen,
  onRequestClose,
  categoryName,
  onCategoryNameChange,
  onCreateCategory,
  customCategories,
  deletingCategoryId,
  onDeleteCategory,
  isSavingCategory,
  feedback,
  inputClass
}) {
  if (!isOpen) {
    return null;
  }

  return (
    <ScreenModal
      zIndexClass="z-[120]"
      onRequestClose={onRequestClose}
      closeLabel="Close"
      closeAriaLabel="Close custom columns modal"
    >
      <div className="w-full max-w-2xl rounded-[28px] border border-slate-200 bg-white p-6 shadow-[0_24px_70px_rgba(15,23,42,0.18)]">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
            Custom Columns
          </p>
          <h4 className="mt-2 text-xl font-semibold text-slate-900">
            Manage Extra Expense Columns
          </h4>
          <p className="mt-2 text-sm leading-6 text-slate-500">
            The five built-in columns stay fixed. Add or remove custom columns here for extra monthly revenue expenses.
          </p>
        </div>

        <div className="mt-5">{renderFeedbackBanner(feedback)}</div>

        <form className="mt-5 grid gap-3" onSubmit={(event) => event.preventDefault()}>
          <input
            className={inputClass}
            type="text"
            value={categoryName}
            onChange={(event) => onCategoryNameChange(event.target.value)}
            placeholder="Snacks, Repairs, Rentals"
          />
          <ConfirmActionButton
            label={isSavingCategory ? 'Adding...' : 'Add Custom Column'}
            confirmLabel="Confirm Add"
            pendingLabel="Adding..."
            title="Add this custom expense column?"
            message="This will add a new editable expense column to the monthly revenue sheet."
            className="rounded-full bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-70"
            confirmClassName="rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
            modalZIndexClass="z-[130]"
            onConfirm={onCreateCategory}
            disabled={isSavingCategory || !categoryName.trim()}
            isPending={isSavingCategory}
          />
        </form>

        <div className="mt-5 grid max-h-[50vh] gap-3 overflow-y-auto pr-1">
          {customCategories.length === 0 ? (
            <p className="rounded-[18px] border border-dashed border-slate-200 bg-slate-50 px-4 py-4 text-sm text-slate-500">
              No custom columns yet.
            </p>
          ) : (
            customCategories.map((category) => (
              <div
                key={category.categoryId}
                className="flex items-center justify-between gap-3 rounded-[18px] border border-slate-200 bg-slate-50 px-4 py-3"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900">{category.categoryName}</p>
                  <p className="text-xs text-slate-500">Editable directly in the revenue sheet</p>
                </div>
                <ConfirmActionButton
                  label={deletingCategoryId === String(category.categoryId) ? 'Removing...' : 'Remove'}
                  confirmLabel="Confirm Remove"
                  pendingLabel="Removing..."
                  title="Remove this custom expense column?"
                  message="This will permanently delete the custom column and all of its saved monthly revenue entries."
                  className="rounded-full border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-70"
                  confirmClassName="rounded-full bg-rose-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-60"
                  modalZIndexClass="z-[130]"
                  onConfirm={() => onDeleteCategory(category.categoryId)}
                  disabled={deletingCategoryId === String(category.categoryId)}
                  isPending={deletingCategoryId === String(category.categoryId)}
                />
              </div>
            ))
          )}
        </div>
      </div>
    </ScreenModal>
  );
}

export default MonthlyCustomColumnsModal;
