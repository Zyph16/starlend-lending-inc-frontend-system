import { useEffect, useMemo, useRef, useState } from 'react';

function normalizeOption(option) {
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

function TypeableFilterInput({
  label,
  name,
  value,
  onChange,
  options = [],
  placeholder,
  listId
}) {
  const containerRef = useRef(null);
  const [isOpen, setIsOpen] = useState(false);
  const normalizedOptions = useMemo(() => options.map(normalizeOption), [options]);
  const filteredOptions = useMemo(() => {
    const normalizedValue = String(value || '').trim().toLowerCase();

    return normalizedOptions.filter((option) => {
      if (!normalizedValue) {
        return true;
      }

      return [option.label, option.value]
        .filter(Boolean)
        .some((candidate) =>
          String(candidate).toLowerCase().includes(normalizedValue)
        );
    });
  }, [normalizedOptions, value]);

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

  return (
    <label className="grid gap-2 text-sm font-medium text-slate-700">
      <span>{label}</span>
      <div ref={containerRef} className="relative">
        <div className="relative">
          <input
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 pr-10 text-sm text-slate-800 outline-none transition focus:border-emerald-300 focus:ring-4 focus:ring-emerald-100"
            type="text"
            name={name}
            value={value}
            onChange={(event) => {
              onChange(event);
              setIsOpen(true);
            }}
            onFocus={() => setIsOpen(true)}
            placeholder={placeholder}
            autoComplete="off"
            data-list-id={listId}
          />
          <button
            type="button"
            className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-slate-500 transition hover:text-slate-700"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => setIsOpen((current) => !current)}
            aria-label={`Toggle ${label} options`}
          >
            <span className={`text-xs transition ${isOpen ? 'rotate-180' : ''}`}>▼</span>
          </button>
        </div>

        {isOpen ? (
          <div className="absolute left-0 right-0 top-[calc(100%+0.35rem)] z-[99] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_20px_45px_rgba(15,23,42,0.14)]">
            <div className="max-h-64 overflow-y-auto py-1">
              {filteredOptions.length > 0 ? (
                filteredOptions.map((option, index) => (
                  <button
                    key={`${name}-${option.value}-${index}`}
                    type="button"
                    className="flex w-full items-center px-3 py-2 text-left text-sm text-slate-700 transition hover:bg-emerald-50 hover:text-slate-900"
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => {
                      emitChange(option.label || option.value);
                      setIsOpen(false);
                    }}
                  >
                    {option.label}
                  </button>
                ))
              ) : (
                <p className="px-3 py-2 text-sm text-slate-500">
                  No matching options
                </p>
              )}

              {value ? (
                <button
                  type="button"
                  className="flex w-full items-center border-t border-slate-100 px-3 py-2 text-left text-sm font-medium text-rose-600 transition hover:bg-rose-50"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => {
                    emitChange('');
                    setIsOpen(false);
                  }}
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

export default TypeableFilterInput;
