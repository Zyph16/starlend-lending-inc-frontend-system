import ScreenModal from './ScreenModal';

function getEyebrow(type) {
  if (type === 'success') {
    return 'Success';
  }

  if (type === 'warning') {
    return 'Warning';
  }

  return 'Error';
}

function getDefaultTitle(type) {
  if (type === 'success') {
    return 'Saved successfully';
  }

  if (type === 'warning') {
    return 'Please review this';
  }

  return 'Something needs attention';
}

function getAccentClass(type) {
  if (type === 'success') {
    return {
      eyebrow: 'text-emerald-600',
      panel: 'border-emerald-200',
      button: 'bg-emerald-600 hover:bg-emerald-700'
    };
  }

  if (type === 'warning') {
    return {
      eyebrow: 'text-amber-600',
      panel: 'border-amber-200',
      button: 'bg-amber-500 hover:bg-amber-600'
    };
  }

  return {
    eyebrow: 'text-rose-600',
    panel: 'border-rose-200',
    button: 'bg-rose-600 hover:bg-rose-700'
  };
}

function FeedbackModal({
  feedback,
  onClose,
  acknowledgeLabel = 'Okay',
  zIndexClass = 'z-[120]',
  actionLabel = '',
  onAction = null
}) {
  const message = String(feedback?.message || '').trim();
  const type = String(feedback?.type || '').trim().toLowerCase() || 'error';
  const isOpen =
    typeof feedback?.isOpen === 'boolean' ? feedback.isOpen : Boolean(message);
  const title = String(feedback?.title || '').trim() || getDefaultTitle(type);

  if (!isOpen || !message) {
    return null;
  }

  const accentClass = getAccentClass(type);

  return (
    <ScreenModal zIndexClass={zIndexClass} onRequestClose={onClose} closeLabel="Close">
      <div
        className={`w-full max-w-md rounded-[28px] border bg-white p-6 shadow-[0_24px_60px_rgba(15,23,42,0.18)] ${accentClass.panel}`}
      >
        <div className="space-y-3">
          <p className={`text-xs font-semibold uppercase tracking-[0.18em] ${accentClass.eyebrow}`}>
            {getEyebrow(type)}
          </p>
          <h3 className="text-xl font-semibold text-slate-900">{title}</h3>
          <p className="text-sm leading-6 text-slate-600">{message}</p>
        </div>

        <div className="mt-6 flex flex-wrap justify-end gap-3">
          {actionLabel && typeof onAction === 'function' ? (
            <button
              type="button"
              className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              onClick={onAction}
            >
              {actionLabel}
            </button>
          ) : null}
          <button
            type="button"
            className={`rounded-full px-4 py-2 text-sm font-semibold text-white transition ${accentClass.button}`}
            onClick={onClose}
          >
            {acknowledgeLabel}
          </button>
        </div>
      </div>
    </ScreenModal>
  );
}

export default FeedbackModal;
