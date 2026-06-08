import { createPortal } from 'react-dom';

const floatingCloseButtonClass =
  'pointer-events-auto inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-[0_16px_40px_rgba(15,23,42,0.16)] transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60';

function ScreenModal({
  children,
  zIndexClass = 'z-[80]',
  onRequestClose = null,
  closeLabel = 'Close',
  closeAriaLabel = 'Close modal',
  disableCloseButton = false
}) {
  if (typeof document === 'undefined') {
    return null;
  }

  return createPortal(
    <div
      className={`fixed inset-0 ${zIndexClass} flex items-center justify-center overflow-y-auto bg-slate-900/30 p-4 backdrop-blur-sm`}
    >
      {typeof onRequestClose === 'function' ? (
        <div className="pointer-events-none fixed right-4 top-4 z-10 sm:right-6 sm:top-6">
          <button
            type="button"
            aria-label={closeAriaLabel}
            className={floatingCloseButtonClass}
            onClick={onRequestClose}
            disabled={disableCloseButton}
          >
            <span aria-hidden="true" className="text-base leading-none">
              ×
            </span>
            <span>{closeLabel}</span>
          </button>
        </div>
      ) : null}
      {children}
    </div>,
    document.body
  );
}

export default ScreenModal;
