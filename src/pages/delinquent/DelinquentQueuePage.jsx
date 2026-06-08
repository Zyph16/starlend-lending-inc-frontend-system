import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { fetchDelinquentTasks } from '../../services/api';

function DelinquentQueuePage() {
  const location = useLocation();
  const [tasks, setTasks] = useState([]);
  const [status, setStatus] = useState({ loading: true, error: '' });

  useEffect(() => {
    let isCancelled = false;

    async function loadTasks() {
      try {
        const response = await fetchDelinquentTasks();

        if (!isCancelled) {
          setTasks(response.data || []);
          setStatus({ loading: false, error: '' });
        }
      } catch (error) {
        if (!isCancelled) {
          setStatus({
            loading: false,
            error: error.message || 'Unable to load delinquent queue.'
          });
        }
      }
    }

    loadTasks();

    return () => {
      isCancelled = true;
    };
  }, []);

  return (
    <section className="grid gap-6">
      <div className="rounded-[28px] border border-slate-200/80 bg-white/85 p-6 shadow-[0_24px_70px_rgba(148,163,184,0.16)]">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
          Delinquent Queue
        </p>
        <h2 className="mt-2 text-2xl font-semibold text-slate-900">
          Borrowers waiting for delinquent-sheet edits
        </h2>
        <p className="mt-2 text-sm text-slate-600">
          Open a borrower name to edit the currently queued delinquent sheet only.
        </p>
      </div>

      <div className="rounded-[28px] border border-slate-200/80 bg-white/85 p-6 shadow-[0_24px_70px_rgba(148,163,184,0.16)]">
        {location.state?.feedbackMessage ? (
          <p className="mb-4 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-800">
            {location.state.feedbackMessage}
          </p>
        ) : null}
        {status.loading ? <p className="text-sm text-slate-500">Loading queue...</p> : null}
        {status.error ? <p className="text-sm text-rose-700">{status.error}</p> : null}
        {!status.loading && !status.error ? (
          <div className="grid gap-3">
            {tasks.map((task) => (
              <Link
                key={task.taskId}
                to={`/delinquent/${task.taskId}`}
                className="rounded-2xl border border-slate-200 bg-slate-50/80 px-4 py-4 text-left transition hover:border-emerald-300 hover:bg-emerald-50/70"
              >
                <p className="text-sm font-semibold text-slate-900">
                  {task.borrowerName || task.accountName}
                </p>
                <p className="mt-1 text-xs uppercase tracking-[0.12em] text-slate-500">
                  {task.sheetName || 'Delinquent'}
                </p>
              </Link>
            ))}
            {tasks.length === 0 ? (
              <p className="text-sm text-slate-500">No open delinquent tasks right now.</p>
            ) : null}
          </div>
        ) : null}
      </div>
    </section>
  );
}

export default DelinquentQueuePage;
