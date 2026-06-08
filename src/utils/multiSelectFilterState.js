export function normalizeMultiSelectOption(option) {
  if (typeof option === 'string') {
    return {
      value: option,
      label: option
    };
  }

  return {
    value: String(option?.value ?? ''),
    label: String(option?.label ?? option?.value ?? '')
  };
}

export function buildMultiSelectDisplayOptions(
  options = [],
  selectedValues = [],
  formatValueLabel = null
) {
  const normalizedOptions = options.map(normalizeMultiSelectOption);
  const optionMap = new Map(
    normalizedOptions.map((option) => [String(option.value), option])
  );
  const nextOptions = [...normalizedOptions];

  selectedValues.forEach((selectedValue) => {
    const normalizedValue = String(selectedValue ?? '');

    if (!normalizedValue || optionMap.has(normalizedValue)) {
      return;
    }

    const fallbackLabel =
      typeof formatValueLabel === 'function'
        ? String(formatValueLabel(normalizedValue) ?? normalizedValue)
        : normalizedValue;
    const fallbackOption = {
      value: normalizedValue,
      label: fallbackLabel
    };

    optionMap.set(normalizedValue, fallbackOption);
    nextOptions.push(fallbackOption);
  });

  return nextOptions;
}

export function buildMultiSelectSelectedLabels(
  selectedValues = [],
  options = [],
  formatValueLabel = null
) {
  const optionMap = new Map(
    options.map((option) => {
      const normalizedOption = normalizeMultiSelectOption(option);
      return [normalizedOption.value, normalizedOption.label];
    })
  );

  return selectedValues.map((selectedValue) => {
    const normalizedValue = String(selectedValue ?? '');

    if (optionMap.has(normalizedValue)) {
      return optionMap.get(normalizedValue);
    }

    return typeof formatValueLabel === 'function'
      ? String(formatValueLabel(normalizedValue) ?? normalizedValue)
      : normalizedValue;
  });
}
