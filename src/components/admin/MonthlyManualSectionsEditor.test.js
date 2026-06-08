import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('./MonthlyManualSectionsEditor.jsx', import.meta.url), 'utf8');

test('cash-advance save disables and shows a tooltip when required row inputs are missing', () => {
  assert.equal(source.includes('getManualSectionDraftRequiredInputMessage(sections)'), true);
  assert.equal(
    source.includes('disabled={isSaving || !hasUnsavedChanges || Boolean(missingRequiredInputsMessage)}'),
    true
  );
  assert.equal(source.includes('title={missingRequiredInputsMessage || undefined}'), true);
  assert.equal(source.includes('{missingRequiredInputsMessage ? ('), true);
});
