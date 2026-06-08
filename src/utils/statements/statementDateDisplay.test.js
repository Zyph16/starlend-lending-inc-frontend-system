import test from 'node:test';
import assert from 'node:assert/strict';

import { getStatementDateDisplay } from './statementDateDisplay.js';

test('getStatementDateDisplay uses the derived Date Restructured metadata from the selected loan statement', () => {
  const result = getStatementDateDisplay(
    {
      loanStarted: '2026-01-01'
    },
    {
      loanStarted: '',
      dateRestructured: '2026-04-20',
      dateDisplaySource: 'date_restructured',
      dateDisplayLabel: 'Date Restructured',
      dateDisplayValue: '2026-04-20'
    }
  );

  assert.deepEqual(result, {
    label: 'Date Restructured',
    value: '2026-04-20',
    source: 'date_restructured'
  });
});

test('getStatementDateDisplay falls back to the shared release date label when no date restructured metadata is active', () => {
  const result = getStatementDateDisplay(
    {
      loanStarted: '2026-01-01'
    },
    {
      loanStarted: '2026-03-05',
      dateRestructured: '',
      dateDisplaySource: 'loan_started',
      dateDisplayLabel: 'Date Released',
      dateDisplayValue: '2026-03-05'
    }
  );

  assert.deepEqual(result, {
    label: 'Date Released',
    value: '2026-03-05',
    source: 'loan_started'
  });
});
