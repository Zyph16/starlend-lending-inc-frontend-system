import test from 'node:test';
import assert from 'node:assert/strict';
import {
  areManualSectionDraftsEqual,
  createEmptyManualSection,
  getManualSectionDraftRequiredInputMessage,
  toManualSectionDrafts,
  toManualSectionsPayload
} from './monthlyReportManualSections.js';

test('toManualSectionDrafts converts saved sections into editable string drafts', () => {
  const drafts = toManualSectionDrafts([
    {
      sectionName: 'BUTCH',
      entries: [
        {
          amount: 16830,
          entryDate: '2024-07-11'
        }
      ]
    }
  ]);

  assert.deepEqual(drafts, [
    {
      sectionName: 'BUTCH',
      entries: [
        {
          amount: '16830',
          entryDate: '2024-07-11'
        }
      ]
    }
  ]);
});

test('toManualSectionDrafts returns a usable blank section when nothing is saved yet', () => {
  assert.deepEqual(toManualSectionDrafts([]), [createEmptyManualSection()]);
});

test('toManualSectionsPayload removes blank sections and rows before save', () => {
  const payload = toManualSectionsPayload([
    {
      sectionName: 'BUTCH',
      entries: [
        {
          amount: '16830',
          entryDate: '2024-07-11'
        },
        {
          amount: '',
          entryDate: ''
        }
      ]
    },
    {
      sectionName: '   ',
      entries: [
        {
          amount: '1000',
          entryDate: '2024-07-14'
        }
      ]
    }
  ]);

  assert.deepEqual(payload, [
    {
      sectionName: 'BUTCH',
      entries: [
        {
          amount: 16830,
          entryDate: '2024-07-11'
        }
      ]
    }
  ]);
});

test('areManualSectionDraftsEqual treats blank placeholders and trailing empty rows as unchanged', () => {
  assert.equal(
    areManualSectionDraftsEqual(
      [createEmptyManualSection()],
      [createEmptyManualSection()]
    ),
    true
  );

  assert.equal(
    areManualSectionDraftsEqual(
      [
        {
          sectionName: 'BUTCH',
          entries: [
            {
              amount: '16830',
              entryDate: '2024-07-11'
            },
            {
              amount: '',
              entryDate: ''
            }
          ]
        }
      ],
      [
        {
          sectionName: 'BUTCH',
          entries: [
            {
              amount: '16830',
              entryDate: '2024-07-11'
            }
          ]
        }
      ]
    ),
    true
  );

  assert.equal(
    areManualSectionDraftsEqual(
      [
        {
          sectionName: 'BUTCH',
          entries: [
            {
              amount: '16830',
              entryDate: '2024-07-11'
            }
          ]
        }
      ],
      [
        {
          sectionName: 'BUTCH',
          entries: [
            {
              amount: '207000',
              entryDate: '2024-07-15'
            }
          ]
        }
      ]
    ),
    false
  );
});

test('getManualSectionDraftRequiredInputMessage lists missing cash-advance row inputs', () => {
  assert.equal(
    getManualSectionDraftRequiredInputMessage([
      {
        sectionName: 'BUTCH',
        entries: [
          {
            amount: '16830',
            entryDate: ''
          }
        ]
      }
    ]),
    'Needs entries: BUTCH row 1 date.'
  );

  assert.equal(
    getManualSectionDraftRequiredInputMessage([
      {
        sectionName: 'BUTCH',
        entries: [
          {
            amount: '',
            entryDate: ''
          }
        ]
      }
    ]),
    'Needs entries: BUTCH row 1 amount and date.'
  );
});
