import { useEffect, useMemo, useRef, useState } from 'react';
import {
  buildMultiSelectDisplayOptions,
  buildMultiSelectSelectedLabels
} from '../utils/multiSelectFilterState.js';

function MultiSelectCheckboxFilter({
  label,
  name,
  value = [],
  onChange,
  options = [],
  placeholder = 'Choose options',
  formatValueLabel = null
}) {
  const containerRef = useRef(null);
  const [isOpen, setIsOpen] = useState(false);
  const selectedValues = Array.isArray(value) ? value : [];
  const normalizedOptions = useMemo(
    () => buildMultiSelectDisplayOptions(options, selectedValues, formatValueLabel),
    [formatValueLabel, options, selectedValues]
  );
  const selectedLabels = useMemo(
    () => buildMultiSelectSelectedLabels(selectedValues, normalizedOptions, formatValueLabel),
    [formatValueLabel, normalizedOptions, selectedValues]
  );

  useEffect(() => {
    function handlePointerDown(event) {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }

    document.addEventListener('mousedown', handlePointerDown);

    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
    };
  }, []);

  function emitChange(nextValue) {
    onChange?.({
      target: {
        name,
        value: nextValue
      }
    });
  }

  function toggleOption(optionValue) {
    const nextValue = selectedValues.includes(optionValue)
      ? selectedValues.filter((entry) => entry !== optionValue)
      : [...selectedValues, optionValue];

    emitChange(nextValue);
  }

  function getTriggerLabel() {
    if (selectedLabels.length === 0) {
      return placeholder;
    }

    if (selectedLabels.length <= 2) {
      return selectedLabels.join(', ');
    }

    return `${selectedLabels.length} selected`;
  }

  return (
    <label className="grid gap-2 text-sm font-medium text-slate-700">
      <span>{label}</span>
      <div ref={containerRef} className="relative">
        <button
          type="button"
          className="flex w-full items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-3 py-2 text-left text-sm text-slate-800 outline-none transition hover:border-slate-300 focus:border-emerald-300 focus:ring-4 focus:ring-emerald-100"
          onClick={() => setIsOpen((current) => !current)}
        >
          <span className={selectedLabels.length === 0 ? 'text-slate-400' : 'text-slate-800'}>
            {getTriggerLabel()}
          </span>
          <span className={`text-xs text-slate-500 transition ${isOpen ? 'rotate-180' : ''}`}>
            ▼
          </span>
        </button>

        {isOpen ? (
          <div className="absolute left-0 right-0 top-[calc(100%+0.35rem)] z-[99] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_20px_45px_rgba(15,23,42,0.14)]">
            <div className="max-h-64 overflow-y-auto py-1">
              {normalizedOptions.length > 0 ? (
                normalizedOptions.map((option, index) => {
                  const isChecked = selectedValues.includes(option.value);

                  return (
                    <label
                      key={`${name}-${option.value}-${index}`}
                      className="flex cursor-pointer items-center gap-3 px-3 py-2 text-sm text-slate-700 transition hover:bg-emerald-50 hover:text-slate-900"
                    >
                      <input
                        type="checkbox"
                        className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                        checked={isChecked}
                        onChange={() => toggleOption(option.value)}
                      />
                      <span>{option.label}</span>
                    </label>
                  );
                })
              ) : (
                <p className="px-3 py-2 text-sm text-slate-500">No options available</p>
              )}

              {selectedValues.length > 0 ? (
                <button
                  type="button"
                  className="flex w-full items-center border-t border-slate-100 px-3 py-2 text-left text-sm font-medium text-rose-600 transition hover:bg-rose-50"
                  onClick={() => emitChange([])}
                >
                  Clear selection
                </button>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>
    </label>
  );
}

export default MultiSelectCheckboxFilter;
