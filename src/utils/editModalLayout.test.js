import test from 'node:test';
import assert from 'node:assert/strict';
import { buildEditModalSections, editModalSectionKeys } from './editModalLayout.js';

test('buildEditModalSections returns the shared compact section order for records pages', () => {
  assert.deepEqual(buildEditModalSections({ includeCollectionTools: false }), [
    {
      key: editModalSectionKeys.basic,
      title: 'Basic / Address',
      defaultOpen: true
    },
    {
      key: editModalSectionKeys.loan,
      title: 'Loan Details',
      defaultOpen: true
    },
    {
      key: editModalSectionKeys.status,
      title: 'Status / Remarks',
      defaultOpen: true
    }
  ]);
});

test('buildEditModalSections keeps the same shared order for transmittal pages with collection tools', () => {
  const sections = buildEditModalSections({ includeCollectionTools: true });

  assert.equal(sections.length, 3);
  assert.equal(sections[2].key, editModalSectionKeys.status);
  assert.equal(sections[2].defaultOpen, true);
});
