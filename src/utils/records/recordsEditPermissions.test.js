import assert from 'node:assert/strict';
import test from 'node:test';

import { getRecordsEditPermissions } from './recordsEditPermissions.js';

test('getRecordsEditPermissions makes regular admin read only', () => {
  assert.deepEqual(getRecordsEditPermissions('admin'), {
    isAdminReadOnly: true,
    canEditRecordFields: false,
    canEditSuperAdminFields: false
  });
});

test('getRecordsEditPermissions keeps main encoder editable without super admin fields', () => {
  assert.deepEqual(getRecordsEditPermissions('main_encoder'), {
    isAdminReadOnly: false,
    canEditRecordFields: true,
    canEditSuperAdminFields: false
  });
});

test('getRecordsEditPermissions makes delinquent encoder read only on records page', () => {
  assert.deepEqual(getRecordsEditPermissions('delinquent_encoder'), {
    isAdminReadOnly: false,
    canEditRecordFields: false,
    canEditSuperAdminFields: false
  });
});

test('getRecordsEditPermissions keeps super admin fully editable', () => {
  assert.deepEqual(getRecordsEditPermissions('super_admin'), {
    isAdminReadOnly: false,
    canEditRecordFields: true,
    canEditSuperAdminFields: true
  });
});
