const defaultTitles = {
  success: 'Saved successfully',
  error: 'Something needs attention',
  warning: 'Please review this'
};

export function createEmptyFeedbackModalState() {
  return {
    isOpen: false,
    type: '',
    title: '',
    message: ''
  };
}

export function buildFeedbackModalState(type, message, options = {}) {
  const normalizedMessage = String(message || '').trim();

  if (!normalizedMessage) {
    return createEmptyFeedbackModalState();
  }

  const normalizedType = ['success', 'error', 'warning'].includes(type) ? type : 'error';
  const normalizedTitle = String(options.title || '').trim() || defaultTitles[normalizedType];

  return {
    isOpen: true,
    type: normalizedType,
    title: normalizedTitle,
    message: normalizedMessage
  };
}
