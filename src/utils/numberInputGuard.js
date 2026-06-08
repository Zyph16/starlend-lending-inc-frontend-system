const blockedNumberInputStepKeys = new Set([
  'ArrowUp',
  'ArrowDown',
  'PageUp',
  'PageDown'
]);

export function isEditableNumberInput(target) {
  if (!target || String(target.tagName || '').toUpperCase() !== 'INPUT') {
    return false;
  }

  return (
    String(target.type || '').toLowerCase() === 'number' &&
    target.disabled !== true &&
    target.readOnly !== true
  );
}

export function shouldBlockNumberInputStepKey({ key, target }) {
  return isEditableNumberInput(target) && blockedNumberInputStepKeys.has(key);
}

export function shouldBlurFocusedNumberInputOnWheel({ target, activeElement }) {
  return isEditableNumberInput(target) && target === activeElement;
}
