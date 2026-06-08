import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PRINT_ROWS_PER_COLUMN,
  buildTwoColumnPrintPages,
  getTomorrowManilaDateLabel
} from './transmittalPrintLayoutShared.js';

test('getTomorrowManilaDateLabel returns tomorrow in Manila time', () => {
  const label = getTomorrowManilaDateLabel(new Date('2026-04-09T02:00:00.000Z'));

  assert.equal(label, '04/10/2026');
});

test('buildTwoColumnPrintPages uses the same 30-rows-per-column print slicing', () => {
  const records = Array.from({ length: PRINT_ROWS_PER_COLUMN * 2 + 1 }, (_, index) => ({
    id: index + 1
  }));

  const pages = buildTwoColumnPrintPages(records);

  assert.equal(pages.length, 2);
  assert.equal(pages[0][0].length, PRINT_ROWS_PER_COLUMN);
  assert.equal(pages[0][1].length, PRINT_ROWS_PER_COLUMN);
  assert.equal(pages[1][0].length, 1);
  assert.equal(pages[1][1].length, 0);
  assert.equal(pages[0][0][0].id, 1);
  assert.equal(pages[0][1][0].id, PRINT_ROWS_PER_COLUMN + 1);
});
