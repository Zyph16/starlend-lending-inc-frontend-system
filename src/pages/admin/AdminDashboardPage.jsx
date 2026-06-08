import { useEffect, useMemo, useState } from 'react';
import { useAuthSession } from '../../context/AuthContext';
import { fetchRevenueSummary } from '../../services/api';

const panelClass =
  'rounded-[28px] border border-slate-200/80 bg-white/85 p-6 shadow-[0_24px_70px_rgba(148,163,184,0.16)] backdrop-blur-xl';
const selectClass =
  'rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm text-slate-700 outline-none transition focus:border-emerald-300 focus:ring-4 focus:ring-emerald-100';
const monthLabels = Array.from({ length: 12 }, (_, monthIndex) =>
  new Intl.DateTimeFormat('en-PH', { month: 'long' }).format(
    new Date(2026, monthIndex, 1)
  )
);
const today = new Date();

function formatCurrency(value) {
  const amount = Number(value || 0);

  return new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP'
  }).format(amount);
}

function formatCurrencyCompact(value) {
  const amount = Number(value || 0);

  if (!Number.isFinite(amount) || amount === 0) {
    return 'PHP 0';
  }

  if (Math.abs(amount) < 1000) {
    return `PHP ${Math.round(amount)}`;
  }

  return `PHP ${new Intl.NumberFormat('en-PH', {
    notation: 'compact',
    maximumFractionDigits: 1
  }).format(amount)}`;
}

function buildMonthlyBarChart(entries) {
  const totals = Array.from({ length: 12 }, (_, monthIndex) => ({
    monthIndex,
    label: monthLabels[monthIndex],
    revenue: 0
  }));

  entries.forEach((entry) => {
    if (!Number.isInteger(entry.monthIndex) || !totals[entry.monthIndex]) {
      return;
    }

    totals[entry.monthIndex].revenue += Number(entry.amount || 0);
  });

  const maxRevenue = Math.max(...totals.map((entry) => entry.revenue), 0);

  return totals.map((entry) => ({
    ...entry,
    heightPercent:
      maxRevenue > 0
        ? Math.max((entry.revenue / maxRevenue) * 100, entry.revenue > 0 ? 8 : 0)
        : 0
  }));
}

function parseDateValue(value) {
  const normalizedValue = String(value || '').trim();
  const dateMatch = normalizedValue.match(/^(\d{4})-(\d{2})-(\d{2})$/);

  if (dateMatch) {
    const [, year, month, day] = dateMatch;
    return new Date(Number(year), Number(month) - 1, Number(day));
  }

  const fallbackDate = new Date(normalizedValue);
  return Number.isNaN(fallbackDate.getTime()) ? null : fallbackDate;
}

function formatDate(value) {
  const date = parseDateValue(value);

  if (!date) {
    return value || '-';
  }

  return new Intl.DateTimeFormat('en-PH', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  }).format(date);
}

function AdminDashboardPage() {
  const { isAdmin, loading: authLoading } = useAuthSession();
  const [status, setStatus] = useState({
    loading: true,
    error: ''
  });
  const [revenueSummary, setRevenueSummary] = useState({
    monthlyTotals: [],
    dailyTotals: []
  });
  const [selectedRevenueMonth, setSelectedRevenueMonth] = useState(String(today.getMonth() + 1));
  const [selectedRevenueYear, setSelectedRevenueYear] = useState(String(today.getFullYear()));

  useEffect(() => {
    if (authLoading || !isAdmin) {
      return undefined;
    }

    let isCancelled = false;

    async function loadDashboard() {
      setStatus({
        loading: true,
        error: ''
      });

      try {
        const response = await fetchRevenueSummary();

        if (!isCancelled) {
          setRevenueSummary(
            response.data || {
              monthlyTotals: [],
              dailyTotals: []
            }
          );
          setStatus({
            loading: false,
            error: ''
          });
        }
      } catch (error) {
        if (!isCancelled) {
          setStatus({
            loading: false,
            error: error.message || 'Unable to load the admin revenue dashboard right now.'
          });
        }
      }
    }

    loadDashboard();

    return () => {
      isCancelled = true;
    };
  }, [authLoading, isAdmin]);

  const revenueMonthlyTotals = useMemo(
    () =>
      (revenueSummary.monthlyTotals || [])
        .map((entry) => ({
          ...entry,
          year: String(entry.year || ''),
          month: String(entry.month || ''),
          monthIndex: Number(entry.month || 0) - 1,
          amount: Number(entry.amount || 0)
        }))
        .filter((entry) => entry.year && entry.monthIndex >= 0 && entry.monthIndex < 12),
    [revenueSummary.monthlyTotals]
  );

  const revenueDailyTotals = useMemo(
    () =>
      (revenueSummary.dailyTotals || [])
        .map((entry) => {
          const date = parseDateValue(entry.paymentDate);

          if (!date) {
            return null;
          }

          return {
            ...entry,
            revenueYear: String(entry.year || ''),
            revenueMonth: String(entry.month || ''),
            date,
            amount: Number(entry.amount || 0)
          };
        })
        .filter(Boolean),
    [revenueSummary.dailyTotals]
  );

  const availableRevenueYears = useMemo(
    () =>
      [...new Set([String(today.getFullYear()), ...revenueMonthlyTotals.map((entry) => entry.year)])]
        .filter((year) => {
          const numericYear = Number(year);
          return Number.isInteger(numericYear) && numericYear >= 2000 && numericYear <= today.getFullYear();
        })
        .sort((left, right) => Number(right) - Number(left)),
    [revenueMonthlyTotals]
  );

  useEffect(() => {
    if (availableRevenueYears.length === 0) {
      return;
    }

    if (!availableRevenueYears.includes(selectedRevenueYear)) {
      setSelectedRevenueYear(availableRevenueYears[0]);
    }
  }, [availableRevenueYears, selectedRevenueYear]);

  const filteredRevenueDailyTotals = useMemo(
    () =>
      revenueDailyTotals.filter(
        (entry) =>
          (!selectedRevenueMonth || String(entry.revenueMonth) === selectedRevenueMonth) &&
          (!selectedRevenueYear || String(entry.revenueYear) === selectedRevenueYear)
      ),
    [revenueDailyTotals, selectedRevenueMonth, selectedRevenueYear]
  );

  const chartRevenueMonthlyTotals = useMemo(
    () =>
      revenueMonthlyTotals
        .filter((entry) => !selectedRevenueYear || entry.year === selectedRevenueYear)
        .map((entry) => ({
          monthIndex: entry.monthIndex,
          amount: entry.amount
        })),
    [revenueMonthlyTotals, selectedRevenueYear]
  );

  const monthlyChartEntries = useMemo(
    () => buildMonthlyBarChart(chartRevenueMonthlyTotals),
    [chartRevenueMonthlyTotals]
  );
  const chartMaxRevenue = useMemo(
    () => Math.max(...monthlyChartEntries.map((entry) => entry.revenue), 0),
    [monthlyChartEntries]
  );
  const chartScale = useMemo(() => {
    const steps = 4;

    return Array.from({ length: steps + 1 }, (_, index) => {
      const stepFromTop = steps - index;
      return (chartMaxRevenue / steps) * stepFromTop;
    });
  }, [chartMaxRevenue]);
  const highlightedChartMonthIndex = selectedRevenueMonth ? Number(selectedRevenueMonth) - 1 : null;
  const monthlyRevenueTotal = filteredRevenueDailyTotals.reduce(
    (total, entry) => total + Number(entry.amount || 0),
    0
  );
  const recentCollections = [...filteredRevenueDailyTotals]
    .sort((left, right) => right.date.getTime() - left.date.getTime())
    .slice(0, 10);
  const chartTotal = monthlyChartEntries.reduce((sum, entry) => sum + entry.revenue, 0);

  return (
    <section className="grid gap-5">
      {status.loading ? <div className={panelClass}>Loading admin dashboard...</div> : null}
      {status.error ? (
        <div className="rounded-[28px] border border-rose-200 bg-rose-50 px-5 py-4 text-sm font-medium text-rose-700">
          {status.error}
        </div>
      ) : null}

      {!status.loading && !status.error ? (
        <>
          <article className={panelClass}>
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                  Revenue Monitoring
                </p>
                <h3 className="mt-2 text-xl font-semibold text-slate-900">
                  Monthly revenue for {selectedRevenueYear || 'all recorded years'}
                </h3>
                <p className="mt-2 text-sm text-slate-500">
                  Admin access is limited to revenue and monthly expenses after first-run setup.
                </p>
              </div>

              <div className="flex flex-wrap items-start gap-3 lg:justify-end">
                <label className="grid gap-2 text-sm font-medium text-slate-700">
                  <span>Revenue Year</span>
                  <select
                    className={selectClass}
                    value={selectedRevenueYear}
                    onChange={(event) => setSelectedRevenueYear(event.target.value)}
                  >
                    <option value="">All Years</option>
                    {availableRevenueYears.map((year) => (
                      <option key={year} value={year}>
                        {year}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="grid gap-2 text-sm font-medium text-slate-700">
                  <span>Revenue Month</span>
                  <select
                    className={selectClass}
                    value={selectedRevenueMonth}
                    onChange={(event) => setSelectedRevenueMonth(event.target.value)}
                  >
                    <option value="">All Months</option>
                    {monthLabels.map((label, index) => (
                      <option key={label} value={String(index + 1)}>
                        {label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>

            <div className="mt-6">
              {monthlyChartEntries.every((entry) => entry.revenue === 0) ? (
                <div className="flex min-h-[260px] items-center justify-center rounded-[24px] border border-dashed border-slate-300 bg-slate-50 text-center text-sm text-slate-500">
                  No revenue for the selected year
                </div>
              ) : (
                <div className="grid gap-4">
                  <div className="grid gap-4 xl:grid-cols-[88px_minmax(0,1fr)]">
                    <div className="flex h-[320px] flex-col justify-between pb-12 pr-2 text-right text-xs font-semibold uppercase tracking-[0.08em] text-slate-500">
                      {chartScale.map((value, index) => (
                        <span key={`${value}-${index}`}>{formatCurrencyCompact(value)}</span>
                      ))}
                    </div>

                    <div>
                      <div className="relative h-[320px] overflow-hidden rounded-[24px] border border-slate-200 bg-[linear-gradient(180deg,#f8fafc_0%,#eef6ff_100%)] px-4 pt-4">
                        <div className="pointer-events-none absolute inset-x-4 top-4 bottom-12 grid">
                          {chartScale.map((value, index) => (
                            <div
                              key={`grid-${value}-${index}`}
                              className="border-t border-dashed border-slate-200"
                            />
                          ))}
                        </div>

                        <div className="absolute inset-x-4 top-4 bottom-12 grid grid-cols-12 gap-3">
                          {monthlyChartEntries.map((entry) => {
                            const isHighlighted = highlightedChartMonthIndex === entry.monthIndex;

                            return (
                              <div
                                key={entry.label}
                                className="flex h-full items-end justify-center"
                              >
                                <div className="flex h-full w-full max-w-[44px] flex-col items-center justify-end">
                                  <span className="mb-2 text-[11px] font-semibold text-slate-700">
                                    {entry.revenue > 0 ? formatCurrencyCompact(entry.revenue) : ''}
                                  </span>
                                  <div
                                    className={`w-full border border-emerald-700/10 transition ${
                                      isHighlighted
                                        ? 'bg-emerald-700 shadow-[0_16px_28px_rgba(5,150,105,0.26)]'
                                        : 'bg-emerald-500/85'
                                    }`}
                                    style={{
                                      height:
                                        entry.heightPercent > 0
                                          ? `${entry.heightPercent}%`
                                          : '0%'
                                    }}
                                    title={`${entry.label}: ${formatCurrency(entry.revenue)}`}
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      <div className="mt-4 grid grid-cols-12 gap-3 px-4">
                        {monthlyChartEntries.map((entry) => {
                          const isHighlighted = highlightedChartMonthIndex === entry.monthIndex;

                          return (
                            <div
                              key={`${entry.label}-month`}
                              className={`text-center text-xs font-semibold uppercase tracking-[0.08em] ${
                                isHighlighted ? 'text-emerald-700' : 'text-slate-600'
                              }`}
                            >
                              {entry.label.slice(0, 3)}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  <div className="rounded-[24px] border border-slate-200 bg-slate-50/80 px-4 py-4">
                    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                      Year Chart Total
                    </p>
                    <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">
                      {formatCurrency(chartTotal)}
                    </p>
                    <p className="mt-1 text-sm text-slate-500">
                      {selectedRevenueMonth
                        ? `Highlighted month: ${monthLabels[Number(selectedRevenueMonth) - 1]}`
                        : 'Showing all months in the selected year'}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </article>

          <div className="grid gap-5 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
            <article className={panelClass}>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                Filtered Totals
              </p>
              <p className="mt-4 text-3xl font-semibold tracking-tight text-slate-900">
                {formatCurrency(monthlyRevenueTotal)}
              </p>
              <p className="mt-2 text-sm text-slate-500">
                This total reflects the selected month and year filters from recorded collections.
              </p>
            </article>

            <article className={panelClass}>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                Latest Collection Dates
              </p>
              {recentCollections.length === 0 ? (
                <p className="mt-4 text-sm text-slate-500">
                  No collected revenue for the selected filter.
                </p>
              ) : (
                <div className="mt-4 grid gap-3">
                  {recentCollections.map((entry) => (
                    <div
                      key={`${entry.paymentDate}-${entry.amount}`}
                      className="flex items-center justify-between text-sm"
                    >
                      <span className="font-medium text-slate-700">
                        {formatDate(entry.paymentDate)}
                      </span>
                      <span className="font-semibold text-slate-900">
                        {formatCurrency(entry.amount)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </article>
          </div>
        </>
      ) : null}
    </section>
  );
}

export default AdminDashboardPage;
