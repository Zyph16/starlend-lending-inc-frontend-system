import test from 'node:test';
import assert from 'node:assert/strict';

import {
  buildMultiSelectDisplayOptions,
  buildMultiSelectSelectedLabels
} from './multiSelectFilterState.js';

test('buildMultiSelectDisplayOptions keeps selected values visible even when filtered options shrink', () => {
  const options = [{ value: 'RES', label: 'RES' }];
  const selectedValues = ['RES', 'Blank'];
  const result = buildMultiSelectDisplayOptions(
    options,
    selectedValues,
    (value) => (value === 'Blank' ? '(Blanks)' : value)
  );

  assert.deepEqual(result, [
    { value: 'RES', label: 'RES' },
    { value: 'Blank', label: '(Blanks)' }
  ]);
});

test('buildMultiSelectSelectedLabels preserves the selected label text when an option is no longer present', () => {
  const result = buildMultiSelectSelectedLabels(
    ['RES', 'Blank'],
    [{ value: 'RES', label: 'RES' }],
    (value) => (value === 'Blank' ? '(Blanks)' : value)
  );

  assert.deepEqual(result, ['RES', '(Blanks)']);
});
