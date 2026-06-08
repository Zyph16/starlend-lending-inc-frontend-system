import { useState } from 'react';
import ScreenModal from './ScreenModal';

const defaultConfirmClass =
  'rounded-full bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60';
const defaultCancelClass =
  'rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60';

function ConfirmActionButton({
  label,
  onConfirm,
  disabled = false,
  className,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  confirmClassName = defaultConfirmClass,
  cancelClassName = defaultCancelClass,
  isPending = false,
  pendingLabel = 'Working...',
  title = 'Confirm action',
  message = 'Please confirm that you want to continue with this action.',
  modalZIndexClass = 'z-[110]'
}) {
  const [isConfirming, setIsConfirming] = useState(false);

  function handleConfirm() {
    setIsConfirming(false);

    window.setTimeout(() => {
      void onConfirm();
    }, 40);
  }

  return (
    <>
      <button
        type="button"
        className={className}
        onClick={() => setIsConfirming(true)}
        disabled={disabled || isPending}
      >
        {label}
      </button>

      {isConfirming ? (
        <ScreenModal
          zIndexClass={modalZIndexClass}
          onRequestClose={() => setIsConfirming(false)}
          disableCloseButton={isPending}
        >
          <div className="w-full max-w-md rounded-[28px] border border-slate-200 bg-white p-6 shadow-[0_24px_60px_rgba(15,23,42,0.18)]">
            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-600">
                Confirmation
              </p>
              <h3 className="text-xl font-semibold text-slate-900">{title}</h3>
              <p className="text-sm leading-6 text-slate-600">{message}</p>
            </div>

            <div className="mt-6 flex flex-wrap justify-end gap-3">
              <button
                type="button"
                className={cancelClassName}
                onClick={() => setIsConfirming(false)}
                disabled={isPending}
              >
                {cancelLabel}
              </button>
              <button
                type="button"
                className={confirmClassName}
                onClick={handleConfirm}
                disabled={disabled || isPending}
              >
                {isPending ? pendingLabel : confirmLabel}
              </button>
            </div>
          </div>
        </ScreenModal>
      ) : null}
    </>
  );
}

export default ConfirmActionButton;
