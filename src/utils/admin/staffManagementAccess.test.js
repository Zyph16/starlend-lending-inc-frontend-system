import test from 'node:test';
import assert from 'node:assert/strict';

import {
  canManageStaffAssignment,
  filterAssignableRoles
} from './staffManagementAccess.js';

test('filterAssignableRoles keeps collectors and supervisors for the main encoder', () => {
  const roles = [
    { roleId: 1, roleName: 'admin' },
    { roleId: 2, roleName: 'collector' },
    { roleId: 3, roleName: 'supervisor' },
    { roleId: 4, roleName: 'main_encoder' },
    { roleId: 5, roleName: 'delinquent_encoder' }
  ];

  const result = filterAssignableRoles(roles, 'main_encoder');

  assert.deepEqual(result.map((role) => role.roleName), ['collector', 'supervisor']);
});

test('canManageStaffAssignment blocks main encoder from managing admin accounts', () => {
  const result = canManageStaffAssignment(
    {
      roleName: 'main_encoder'
    },
    {
      userId: 10,
      roleName: 'admin'
    }
  );

  assert.equal(result, false);
});

test('canManageStaffAssignment allows main encoder to manage collector staff', () => {
  const result = canManageStaffAssignment(
    {
      roleName: 'main_encoder'
    },
    {
      userId: 11,
      roleName: 'collector'
    }
  );

  assert.equal(result, true);
});

test('canManageStaffAssignment allows main encoder to manage supervisor staff', () => {
  const result = canManageStaffAssignment(
    {
      roleName: 'main_encoder'
    },
    {
      userId: 12,
      roleName: 'supervisor'
    }
  );

  assert.equal(result, true);
});
