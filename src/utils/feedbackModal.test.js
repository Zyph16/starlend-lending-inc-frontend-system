import test from 'node:test';
import assert from 'node:assert/strict';

import {
  buildFeedbackModalState,
  createEmptyFeedbackModalState
} from './feedbackModal.js';

test('buildFeedbackModalState creates a success modal with a plain-language default title', () => {
  const result = buildFeedbackModalState('success', 'Account saved successfully.');

  assert.deepEqual(result, {
    isOpen: true,
    type: 'success',
    title: 'Saved successfully',
    message: 'Account saved successfully.'
  });
});

test('buildFeedbackModalState trims messages and falls back to warning title when needed', () => {
  const result = buildFeedbackModalState('warning', '  Collector options are incomplete.  ');

  assert.deepEqual(result, {
    isOpen: true,
    type: 'warning',
    title: 'Please review this',
    message: 'Collector options are incomplete.'
  });
});

test('createEmptyFeedbackModalState returns a closed modal state', () => {
  assert.deepEqual(createEmptyFeedbackModalState(), {
    isOpen: false,
    type: '',
    title: '',
    message: ''
  });
});
