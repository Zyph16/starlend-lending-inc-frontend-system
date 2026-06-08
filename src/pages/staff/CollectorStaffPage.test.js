import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('./CollectorStaffPage.jsx', import.meta.url), 'utf8');

test('collector staff list shows five rows per page with pagination', () => {
  assert.equal(source.includes('import PaginationControls'), true);
  assert.equal(source.includes('const collectorStaffPageSize = 5;'), true);
  assert.match(source, /assignments\.slice\(\s*collectorPageStartIndex,\s*collectorPageStartIndex \+ collectorStaffPageSize\s*\)/);
  assert.equal(source.includes('currentPage={collectorPage}'), true);
  assert.equal(source.includes('totalPages={collectorTotalPages}'), true);
});

test('collector staff list container is narrower fixed height and scrollable', () => {
  assert.equal(source.includes('mx-auto w-[85%]'), true);
  assert.equal(source.includes('h-[430px] overflow-y-auto'), true);
});
