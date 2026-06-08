import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const editRecordModalSource = readFileSync(
  new URL('./EditRecordModal.jsx', import.meta.url),
  'utf8'
);

test('EditRecordModal no longer renders the removed snapshot card copy', () => {
  assert.equal(editRecordModalSource.includes('Current Snapshot'), false);
});

test('EditRecordModal supports rendering a companion side panel beside the modal shell', () => {
  assert.equal(editRecordModalSource.includes('sidePanelContent = null'), true);
  assert.equal(editRecordModalSource.includes('lg:flex-row'), true);
  assert.equal(editRecordModalSource.includes('lg:items-stretch'), true);
  assert.equal(editRecordModalSource.includes('lg:h-[92vh]'), true);
  assert.equal(editRecordModalSource.includes('lg:w-[324px]'), true);
});
