import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('./RequireRecordsAccess.jsx', import.meta.url), 'utf8');

test('records guard allows delinquent encoder read access', () => {
  assert.equal(source.includes('isDelinquentEncoder'), true);
  assert.match(source, /if \(!isAdmin && !isMainEncoder && !isDelinquentEncoder\)/);
});
