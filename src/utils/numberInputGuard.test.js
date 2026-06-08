import test from 'node:test';
import assert from 'node:assert/strict';

async function loadNumberInputGuardModule() {
  try {
    return await import('./numberInputGuard.js');
  } catch {
    return {};
  }
}

test('isEditableNumberInput returns true only for editable number inputs', async () => {
  const { isEditableNumberInput } = await loadNumberInputGuardModule();

  assert.equal(typeof isEditableNumberInput, 'function');
  assert.equal(
    isEditableNumberInput({
      tagName: 'INPUT',
      type: 'number',
      disabled: false,
      readOnly: false
    }),
    true
  );
  assert.equal(
    isEditableNumberInput({
      tagName: 'INPUT',
      type: 'number',
      disabled: true,
      readOnly: false
    }),
    false
  );
  assert.equal(
    isEditableNumberInput({
      tagName: 'INPUT',
      type: 'number',
      disabled: false,
      readOnly: true
    }),
    false
  );
  assert.equal(
    isEditableNumberInput({
      tagName: 'INPUT',
      type: 'text',
      disabled: false,
      readOnly: false
    }),
    false
  );
});

test('shouldBlockNumberInputStepKey matches only native step keys on editable number inputs', async () => {
  const { shouldBlockNumberInputStepKey } = await loadNumberInputGuardModule();

  assert.equal(typeof shouldBlockNumberInputStepKey, 'function');

  const numberInput = {
    tagName: 'INPUT',
    type: 'number',
    disabled: false,
    readOnly: false
  };

  assert.equal(
    shouldBlockNumberInputStepKey({
      key: 'ArrowUp',
      target: numberInput
    }),
    true
  );
  assert.equal(
    shouldBlockNumberInputStepKey({
      key: 'ArrowDown',
      target: numberInput
    }),
    true
  );
  assert.equal(
    shouldBlockNumberInputStepKey({
      key: 'PageUp',
      target: numberInput
    }),
    true
  );
  assert.equal(
    shouldBlockNumberInputStepKey({
      key: 'PageDown',
      target: numberInput
    }),
    true
  );
  assert.equal(
    shouldBlockNumberInputStepKey({
      key: '1',
      target: numberInput
    }),
    false
  );
  assert.equal(
    shouldBlockNumberInputStepKey({
      key: 'ArrowUp',
      target: {
        tagName: 'INPUT',
        type: 'text',
        disabled: false,
        readOnly: false
      }
    }),
    false
  );
});

test('shouldBlurFocusedNumberInputOnWheel only blurs the actively focused editable number input', async () => {
  const { shouldBlurFocusedNumberInputOnWheel } = await loadNumberInputGuardModule();

  assert.equal(typeof shouldBlurFocusedNumberInputOnWheel, 'function');

  const focusedInput = {
    tagName: 'INPUT',
    type: 'number',
    disabled: false,
    readOnly: false
  };

  assert.equal(
    shouldBlurFocusedNumberInputOnWheel({
      target: focusedInput,
      activeElement: focusedInput
    }),
    true
  );
  assert.equal(
    shouldBlurFocusedNumberInputOnWheel({
      target: focusedInput,
      activeElement: null
    }),
    false
  );
  assert.equal(
    shouldBlurFocusedNumberInputOnWheel({
      target: {
        tagName: 'INPUT',
        type: 'text',
        disabled: false,
        readOnly: false
      },
      activeElement: focusedInput
    }),
    false
  );
});
