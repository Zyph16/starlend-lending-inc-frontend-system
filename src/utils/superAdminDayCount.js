import { calculateInclusiveNonSundayDayCount } from './borrowerEntryState.js';

function getAutoCalculatedDayCount(loanStarted, loanDueDate) {
  if (!loanStarted || !loanDueDate) {
    return '';
  }

  try {
    return String(calculateInclusiveNonSundayDayCount(loanStarted, loanDueDate));
  } catch {
    return '';
  }
}

export function applySuperAdminDayCountEdit(currentForm, { name, value }) {
  if (name === 'dayCount') {
    return {
      ...currentForm,
      dayCount: value,
      dayCountManuallyEdited: true
    };
  }

  if (name === 'loanStarted' || name === 'loanDueDate') {
    const nextForm = {
      ...currentForm,
      [name]: value
    };

    if (currentForm.dayCountManuallyEdited) {
      return nextForm;
    }

    return {
      ...nextForm,
      dayCount: getAutoCalculatedDayCount(nextForm.loanStarted, nextForm.loanDueDate)
    };
  }

  return {
    ...currentForm,
    [name]: value
  };
}
