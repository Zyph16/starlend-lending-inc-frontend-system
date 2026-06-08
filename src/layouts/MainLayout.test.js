import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('./MainLayout.jsx', import.meta.url), 'utf8');

test('profile dropdown includes Records navigation for records readers', () => {
  assert.match(
    source,
    /const profileNavItems =[\s\S]*isAdmin[\s\S]*isMainEncoder[\s\S]*isDelinquentEncoder[\s\S]*\/transmittal-records[\s\S]*Records/
  );
});
