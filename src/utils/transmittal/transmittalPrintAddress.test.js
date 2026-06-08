import test from 'node:test';
import assert from 'node:assert/strict';

import {
  resolveCompactTransmittalPrintAddress,
  resolveTransmittalPrintAddress
} from './transmittalPrintAddress.js';

test('resolveTransmittalPrintAddress uses the formatted structured address', () => {
  const result = resolveTransmittalPrintAddress({
    street: 'Main Street',
    barangayName: 'Barangay Poblacion',
    address: 'Legacy Address',
    tableAddress: 'NO ADDRESS'
  });

  assert.equal(result, 'Main Street, Brgy. Poblacion');
});

test('resolveTransmittalPrintAddress uses the visible barangay name before a POB marker', () => {
  const result = resolveTransmittalPrintAddress({
    street: '',
    barangayName: 'Cataogan (POB)',
    address: 'Legacy Address',
    tableAddress: 'POB Lavezares'
  });

  assert.equal(result, 'Brgy. Cataogan');
});

test('resolveTransmittalPrintAddress falls back to the formatted address when structured fields exist', () => {
  const result = resolveTransmittalPrintAddress({
    street: 'Main Street',
    barangayName: 'Barangay Poblacion',
    address: '',
    tableAddress: 'NO ADDRESS'
  });

  assert.equal(result, 'Main Street, Brgy. Poblacion');
});

test('resolveTransmittalPrintAddress falls back to tableAddress when route and formatted address are blank', () => {
  const result = resolveTransmittalPrintAddress({
    street: '',
    barangayName: '',
    address: '',
    tableAddress: 'NO ADDRESS'
  });

  assert.equal(result, 'NO ADDRESS');
});

test('resolveCompactTransmittalPrintAddress uses the compact structured address', () => {
  const result = resolveCompactTransmittalPrintAddress({
    street: 'Main Street',
    barangayName: 'Barangay Poblacion',
    tableAddress: 'NO ADDRESS'
  });

  assert.equal(result, 'Main Street, Brgy. Pob.');
});

test('resolveCompactTransmittalPrintAddress falls back to the compact formatted address when route is absent', () => {
  const result = resolveCompactTransmittalPrintAddress({
    street: 'Main Street',
    barangayName: 'Barangay Poblacion',
    tableAddress: 'NO ADDRESS'
  });

  assert.equal(result, 'Main Street, Brgy. Pob.');
});

test('resolveCompactTransmittalPrintAddress keeps a barangay-only structured address unabbreviated', () => {
  const result = resolveCompactTransmittalPrintAddress({
    street: '',
    barangayName: 'Barangay Poblacion',
    tableAddress: 'Barangay Poblacion'
  });

  assert.equal(result, 'Brgy. Poblacion');
});

test('resolveCompactTransmittalPrintAddress keeps a barangay-only fallback address unabbreviated', () => {
  const result = resolveCompactTransmittalPrintAddress({
    street: '',
    barangayName: '',
    tableAddress: 'Brgy. Cataogan'
  });

  assert.equal(result, 'Brgy. Cataogan');
});

test('resolveCompactTransmittalPrintAddress includes municipality when barangay is missing', () => {
  const result = resolveCompactTransmittalPrintAddress({
    street: 'Purok 2',
    barangayName: '',
    citymunName: 'Lavezares',
    tableAddress: ''
  });

  assert.equal(result, 'Purok 2, Lavezares');
});

test('transmittal print address preserves UEP II casing', () => {
  const record = {
    street: '',
    barangayName: 'Uep Ii',
    citymunName: 'CATARMAN (Capital)',
    tableAddress: '',
    address: ''
  };

  assert.equal(resolveTransmittalPrintAddress(record), 'Brgy. UEP II');
  assert.equal(resolveCompactTransmittalPrintAddress(record), 'Brgy. UEP II');
});

test('resolveCompactTransmittalPrintAddress title-cases city parentheticals', () => {
  const result = resolveCompactTransmittalPrintAddress({
    street: 'Purok 2',
    barangayName: '',
    citymunName: 'CATARMAN (Capital)',
    tableAddress: ''
  });

  assert.equal(result, 'Purok 2, Catarman (Capital)');
});
