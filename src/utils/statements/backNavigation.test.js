import test from 'node:test';
import assert from 'node:assert/strict';
import {
  resolveBackNavigation,
  describeBackDestination,
  describeStatementReturnAction
} from './backNavigation.js';

test('resolveBackNavigation returns transmittal-specific copy for statement routes opened from transmittal', () => {
  assert.deepEqual(
    resolveBackNavigation({
      sourcePath: '/transmittal',
      fallbackPath: '/transmittal-records'
    }),
    {
      path: '/transmittal',
      label: 'Back to Transmittal',
      actionLabel: 'Back to Transmittal',
      destinationName: 'Transmittal'
    }
  );
});

test('resolveBackNavigation returns records-specific copy for statement routes opened from records', () => {
  assert.deepEqual(
    resolveBackNavigation({
      sourcePath: '/transmittal-records',
      fallbackPath: '/transmittal-records'
    }),
    {
      path: '/transmittal-records',
      label: 'Back to Records',
      actionLabel: 'Back to Records',
      destinationName: 'Records'
    }
  );
});

test('resolveBackNavigation returns queue-specific copy for delinquent mode', () => {
  assert.deepEqual(
    resolveBackNavigation({
      sourcePath: '/transmittal',
      fallbackPath: '/transmittal-records',
      specialMode: 'delinquent'
    }),
    {
      path: '/delinquent',
      label: 'Back to Queue',
      actionLabel: 'Back to Queue',
      destinationName: 'Queue'
    }
  );
});

test('resolveBackNavigation falls back to a generic back label for unknown sources', () => {
  assert.deepEqual(
    resolveBackNavigation({
      sourcePath: '',
      fallbackPath: '/transmittal-records'
    }),
    {
      path: '/transmittal-records',
      label: 'Back',
      actionLabel: 'Back',
      destinationName: ''
    }
  );
});

test('describeBackDestination expands known and unknown back labels for helper copy', () => {
  assert.equal(
    describeBackDestination({
      sourcePath: '/transmittal',
      fallbackPath: '/transmittal-records'
    }),
    'Go back to Transmittal.'
  );
  assert.equal(
    describeBackDestination({
      sourcePath: '',
      fallbackPath: '/transmittal-records'
    }),
    'Go back.'
  );
});

test('describeStatementReturnAction uses the resolved destination name for non-delinquent and delinquent statement messages', () => {
  assert.equal(
    describeStatementReturnAction({
      sourcePath: '/transmittal',
      fallbackPath: '/transmittal-records'
    }),
    'Please open the statement again from Transmittal.'
  );
  assert.equal(
    describeStatementReturnAction({
      sourcePath: '/transmittal',
      fallbackPath: '/transmittal-records',
      specialMode: 'delinquent'
    }),
    'Please go back to Queue and open another borrower.'
  );
  assert.equal(
    describeStatementReturnAction({
      sourcePath: '',
      fallbackPath: '/transmittal-records'
    }),
    'Please go back and open the statement again.'
  );
});
