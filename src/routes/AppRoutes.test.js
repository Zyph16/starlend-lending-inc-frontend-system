import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('./AppRoutes.jsx', import.meta.url), 'utf8');

test('records page uses the shared records-access guard', () => {
  assert.match(source, /import RequireRecordsAccess/);
  assert.match(
    source,
    /<Route element=\{<RequireRecordsAccess \/>\}>[\s\S]*path="\/transmittal-records"[\s\S]*<Records \/>/
  );
});
