function buildPaginationItems(currentPage, totalPages) {
  if (totalPages <= 10) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  if (currentPage <= 6) {
    return [
      ...Array.from({ length: 10 }, (_, index) => index + 1),
      'end-ellipsis'
    ];
  }

  if (currentPage >= totalPages - 5) {
    return [
      'start-ellipsis',
      ...Array.from({ length: 10 }, (_, index) => totalPages - 9 + index)
    ];
  }

  return [
    1,
    'start-ellipsis',
    ...Array.from({ length: 7 }, (_, index) => currentPage - 3 + index),
    'end-ellipsis',
    totalPages
  ];
}

function PaginationControls({ currentPage, totalPages, onPageChange }) {
  const pageItems = buildPaginationItems(currentPage, totalPages);

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
        onClick={() => onPageChange(Math.max(1, currentPage - 1))}
        disabled={currentPage === 1}
      >
        Previous
      </button>

      <div className="flex flex-wrap items-center gap-2">
        {pageItems.map((item, index) => {
          if (typeof item !== 'number') {
            return (
              <span
                key={`${item}-${index}`}
                className="inline-flex min-w-10 items-center justify-center px-2 py-2 text-sm font-semibold text-slate-400"
              >
                ...
              </span>
            );
          }

          const isActive = item === currentPage;

          return (
            <button
              key={item}
              type="button"
              className={`inline-flex min-w-10 items-center justify-center rounded-xl border px-3 py-2 text-sm font-semibold transition ${
                isActive
                  ? 'border-emerald-600 bg-emerald-600 text-white shadow-sm'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
              }`}
              onClick={() => onPageChange(item)}
              aria-current={isActive ? 'page' : undefined}
            >
              {item}
            </button>
          );
        })}
      </div>

      <button
        type="button"
        className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
        onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
        disabled={currentPage === totalPages}
      >
        Next
      </button>
    </div>
  );
}

export default PaginationControls;
