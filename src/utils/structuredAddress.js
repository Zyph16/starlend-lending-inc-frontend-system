function normalizeText(value) {
  return String(value || '').trim();
}

const LOWERCASE_ADDRESS_WORDS = new Set(['de', 'del', 'la', 'las', 'los', 'of']);
const ROMAN_NUMERALS = new Set([
  'i',
  'ii',
  'iii',
  'iv',
  'v',
  'vi',
  'vii',
  'viii',
  'ix',
  'x'
]);
const UPPERCASE_LOCALITY_TOKENS = new Set(['uep']);

function formatTitleCaseWord(word, index, options = {}) {
  if (index > 0 && LOWERCASE_ADDRESS_WORDS.has(word)) {
    return word;
  }

  const wordMatch = word.match(/^([^a-z0-9]*)([a-z0-9]+)(.*)$/i);

  if (!wordMatch) {
    return word;
  }

  const [, prefix, text, suffix] = wordMatch;

  if (ROMAN_NUMERALS.has(text) || options.preserveUppercaseTokens?.has(text)) {
    return `${prefix}${text.toUpperCase()}${suffix}`;
  }

  return `${prefix}${text.charAt(0).toUpperCase()}${text.slice(1)}${suffix}`;
}

function toTitleCase(value, options = {}) {
  return normalizeText(value)
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .map((word, index) => formatTitleCaseWord(word, index, options))
    .join(' ');
}

export function formatStructuredBarangayName(value) {
  const normalizedValue = normalizeText(value);

  if (!normalizedValue) {
    return '';
  }

  const parentheticalMatch = normalizedValue.match(/\(([^)]+)\)/);
  const visibleName = normalizedValue.replace(/\s*\([^)]*\)\s*/g, ' ').trim();

  if (visibleName) {
    return toTitleCase(visibleName, { preserveUppercaseTokens: UPPERCASE_LOCALITY_TOKENS });
  }

  if (parentheticalMatch?.[1]) {
    return parentheticalMatch[1].trim().toUpperCase();
  }

  return toTitleCase(normalizedValue, { preserveUppercaseTokens: UPPERCASE_LOCALITY_TOKENS });
}

export function composeStructuredAddress(street, citymunName, barangayName) {
  const route = normalizeText(street);
  const barangay = formatStructuredBarangayName(barangayName);
  const citymun = toTitleCase(citymunName);

  if (!route && barangay && citymun) {
    return `${barangay}, ${citymun}`;
  }

  return [route, barangay, citymun].filter(Boolean).join(' ');
}
