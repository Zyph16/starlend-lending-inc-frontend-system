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

function formatPrintBarangayName(value) {
  const normalizedValue = normalizeText(value);

  if (!normalizedValue) {
    return '';
  }

  const parentheticalMatch = normalizedValue.match(/\(([^)]+)\)/);
  const visibleName = normalizedValue.replace(/\s*\([^)]*\)\s*/g, ' ').trim();
  const sourceValue = visibleName || parentheticalMatch?.[1] || normalizedValue;
  const cleanedValue = sourceValue
    .replace(/^barangay\s+/i, '')
    .replace(/^brgy\.?\s+/i, '')
    .trim();

  return cleanedValue
    ? `Brgy. ${toTitleCase(cleanedValue, { preserveUppercaseTokens: UPPERCASE_LOCALITY_TOKENS })}`
    : '';
}

function abbreviateWord(value) {
  const normalizedValue = normalizeText(value);

  if (!normalizedValue) {
    return '';
  }

  if (normalizedValue.length <= 3) {
    return `${toTitleCase(normalizedValue)}.`;
  }

  return `${toTitleCase(normalizedValue.slice(0, 3))}.`;
}

function formatBarangayAbbreviation(value) {
  const normalizedValue = normalizeText(value);

  if (!normalizedValue) {
    return '';
  }

  const parentheticalMatch = normalizedValue.match(/\(([^)]+)\)/);
  const visibleName = normalizedValue.replace(/\s*\([^)]*\)\s*/g, ' ').trim();
  const cleanedValue = (visibleName || parentheticalMatch?.[1] || normalizedValue)
    .replace(/^barangay\s+/i, '')
    .replace(/^brgy\.?\s+/i, '')
    .trim();

  if (!cleanedValue) {
    return '';
  }

  const abbreviatedName = cleanedValue
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => abbreviateWord(word))
    .join(' ');

  return abbreviatedName ? `Brgy. ${abbreviatedName}` : '';
}

function formatFullTransmittalPrintAddress(record) {
  const street = normalizeText(record?.street);
  const barangay = formatPrintBarangayName(record?.barangayName);

  if (street && barangay) {
    return `${street}, ${barangay}`;
  }

  if (street) {
    return street;
  }

  if (barangay) {
    return barangay;
  }

  return normalizeText(record?.address);
}

export function resolveTransmittalPrintAddress(record) {
  const formattedAddress = formatFullTransmittalPrintAddress(record);

  if (formattedAddress) {
    return formattedAddress;
  }

  return normalizeText(record?.tableAddress) || normalizeText(record?.address);
}

export function resolveCompactTransmittalPrintAddress(record) {
  const street = normalizeText(record?.street);
  const fullBarangay = formatPrintBarangayName(record?.barangayName);
  const barangay = formatBarangayAbbreviation(record?.barangayName);
  const cityName = toTitleCase(record?.citymunName);

  if (street && barangay) {
    return `${street}, ${barangay}`;
  }

  if (street) {
    return cityName ? `${street}, ${cityName}` : street;
  }

  if (fullBarangay) {
    return fullBarangay;
  }

  if (cityName) {
    return cityName;
  }

  const rawAddress = normalizeText(record?.tableAddress) || normalizeText(record?.address);

  if (!rawAddress) {
    return '';
  }

  const normalizedCityName = normalizeText(record?.citymunName);
  const provincePattern = /\bNORTHERN\s+SAMAR\b/gi;
  const normalizedRawAddress = rawAddress.replace(provincePattern, '').trim();
  const streetAndBarangayMatch = normalizedRawAddress.match(/^(.*?)(?:,|\s+)?BRGY\.?\s+(.+)$/i);
  const barangayOnlyMatch = normalizedRawAddress.match(/^BRGY\.?\s+(.+)$/i);

  if (streetAndBarangayMatch) {
    const parsedStreet = String(streetAndBarangayMatch[1] || '')
      .replace(/,+$/g, '')
      .trim();
    let parsedBarangay = normalizeText(streetAndBarangayMatch[2]);

    if (normalizedCityName) {
      const cityPattern = new RegExp(`\\b${normalizedCityName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
      parsedBarangay = parsedBarangay.replace(cityPattern, '').trim();
    } else if (!parsedStreet && !normalizedRawAddress.includes(',') && /\s/.test(parsedBarangay)) {
      parsedBarangay = parsedBarangay.split(/\s+/).slice(0, -1).join(' ');
    }

    const shortBarangay = formatBarangayAbbreviation(parsedBarangay);
    const fullParsedBarangay = formatPrintBarangayName(parsedBarangay);

    if (parsedStreet && shortBarangay) {
      return `${parsedStreet}, ${shortBarangay}`;
    }

    if (parsedStreet) {
      return parsedStreet;
    }

    if (fullParsedBarangay) {
      return fullParsedBarangay;
    }
  }

  if (barangayOnlyMatch) {
    let parsedBarangay = normalizeText(barangayOnlyMatch[1]);

    if (normalizedCityName) {
      const cityPattern = new RegExp(`\\b${normalizedCityName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
      parsedBarangay = parsedBarangay.replace(cityPattern, '').trim();
    } else if (!normalizedRawAddress.includes(',') && /\s/.test(parsedBarangay)) {
      parsedBarangay = parsedBarangay.split(/\s+/).slice(0, -1).join(' ');
    }

    const fullParsedBarangay = formatPrintBarangayName(parsedBarangay);

    if (fullParsedBarangay) {
      return fullParsedBarangay;
    }
  }

  return rawAddress;
}
