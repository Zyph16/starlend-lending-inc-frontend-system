export function createEmptyManualSection() {
  return {
    sectionName: '',
    entries: [
      {
        amount: '',
        entryDate: ''
      }
    ]
  };
}

function normalizeManualDraftEntry(entry = {}) {
  return {
    amount: String(entry.amount ?? '').trim(),
    entryDate: String(entry.entryDate ?? '').trim()
  };
}

function normalizeManualDraftSection(section = {}) {
  const normalizedSection = {
    sectionName: String(section.sectionName ?? '').trim(),
    entries: (Array.isArray(section.entries) ? section.entries : [])
      .map(normalizeManualDraftEntry)
      .filter((entry) => entry.amount || entry.entryDate)
  };

  if (!normalizedSection.sectionName && normalizedSection.entries.length === 0) {
    return null;
  }

  return normalizedSection;
}

export function toManualSectionDrafts(sections = []) {
  if (!Array.isArray(sections) || sections.length === 0) {
    return [createEmptyManualSection()];
  }

  return sections.map((section) => ({
    sectionName: String(section.sectionName || ''),
    entries:
      Array.isArray(section.entries) && section.entries.length > 0
        ? section.entries.map((entry) => ({
            amount:
              entry.amount === null || entry.amount === undefined
                ? ''
                : String(entry.amount),
            entryDate: String(entry.entryDate || '')
          }))
        : createEmptyManualSection().entries
  }));
}

export function toManualSectionsPayload(sections = []) {
  if (!Array.isArray(sections)) {
    return [];
  }

  return sections
    .map((section) => ({
      sectionName: String(section.sectionName || '').trim(),
      entries: (Array.isArray(section.entries) ? section.entries : [])
        .filter((entry) => String(entry.amount || '').trim() && String(entry.entryDate || '').trim())
        .map((entry) => ({
          amount: Number(entry.amount || 0),
          entryDate: String(entry.entryDate || '').trim()
        }))
    }))
    .filter((section) => section.sectionName);
}

export function getManualSectionDraftRequiredInputMessage(sections = []) {
  if (!Array.isArray(sections)) {
    return '';
  }

  const missingRows = [];

  sections.forEach((section, sectionIndex) => {
    const sectionName = String(section?.sectionName || '').trim();
    const entries = Array.isArray(section?.entries) ? section.entries : [];
    const hasSectionData =
      sectionName ||
      entries.some(
        (entry) =>
          String(entry?.amount || '').trim() || String(entry?.entryDate || '').trim()
      );

    if (!hasSectionData) {
      return;
    }

    const rowsToCheck = entries.length > 0 ? entries : [{ amount: '', entryDate: '' }];

    rowsToCheck.forEach((entry, entryIndex) => {
      const hasAmount = Boolean(String(entry?.amount || '').trim());
      const hasDate = Boolean(String(entry?.entryDate || '').trim());

      if (hasAmount && hasDate) {
        return;
      }

      const missingFields = [
        !hasAmount ? 'amount' : '',
        !hasDate ? 'date' : ''
      ].filter(Boolean);
      const rowLabel = `${sectionName || `Section ${sectionIndex + 1}`} row ${
        entryIndex + 1
      }`;

      missingRows.push(`${rowLabel} ${missingFields.join(' and ')}`);
    });
  });

  if (missingRows.length === 0) {
    return '';
  }

  return `Needs entries: ${missingRows.join('; ')}.`;
}

export function areManualSectionDraftsEqual(left = [], right = []) {
  const normalizedLeft = (Array.isArray(left) ? left : [])
    .map(normalizeManualDraftSection)
    .filter(Boolean);
  const normalizedRight = (Array.isArray(right) ? right : [])
    .map(normalizeManualDraftSection)
    .filter(Boolean);

  return JSON.stringify(normalizedLeft) === JSON.stringify(normalizedRight);
}
