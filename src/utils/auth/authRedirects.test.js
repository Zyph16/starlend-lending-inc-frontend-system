import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getDefaultRedirectPath,
  resolvePostLoginRedirect
} from './authRedirects.js';

test('getDefaultRedirectPath sends admins to the revenue dashboard by default', () => {
  assert.equal(getDefaultRedirectPath('admin'), '/admin/dashboard');
  assert.equal(getDefaultRedirectPath('super_admin'), '/admin/dashboard');
  assert.equal(getDefaultRedirectPath('delinquent_encoder'), '/delinquent');
  assert.equal(getDefaultRedirectPath('main_encoder'), '/transmittal');
  assert.equal(getDefaultRedirectPath('unknown_role'), '/transmittal');
});

test('resolvePostLoginRedirect prefers the originally requested protected page when present', () => {
  assert.equal(
    resolvePostLoginRedirect({
      roleName: 'admin',
      requestedPathname: '/admin/revenue'
    }),
    '/admin/revenue'
  );

  assert.equal(
    resolvePostLoginRedirect({
      roleName: 'admin',
      requestedPathname: ''
    }),
    '/admin/dashboard'
  );
});
