import { useEffect, useMemo, useState } from 'react';
import FeedbackModal from '../../components/FeedbackModal';
import PaginationControls from '../../components/PaginationControls';
import {
  createRoleAssignment,
  fetchRoleAssignments,
  updateRoleAssignmentStatus
} from '../../services/api';
import {
  buildFeedbackModalState,
  createEmptyFeedbackModalState
} from '../../utils/feedbackModal';

const inputClass =
  'w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-emerald-300 focus:ring-4 focus:ring-emerald-100';
const collectorStaffPageSize = 5;

const initialForm = {
  firstName: '',
  middleName: '',
  lastName: '',
  extensionName: '',
  roleName: 'collector',
  status: 'ACTIVE'
};

function CollectorStaffPage() {
  const [assignments, setAssignments] = useState([]);
  const [status, setStatus] = useState({ loading: true, error: '' });
  const [form, setForm] = useState(initialForm);
  const [feedback, setFeedback] = useState(createEmptyFeedbackModalState());
  const [isSaving, setIsSaving] = useState(false);
  const [collectorPage, setCollectorPage] = useState(1);

  async function loadAssignments() {
    const response = await fetchRoleAssignments();
    setAssignments(response.data || []);
  }

  useEffect(() => {
    let isCancelled = false;

    async function load() {
      try {
        const response = await fetchRoleAssignments();

        if (!isCancelled) {
          setAssignments(response.data || []);
          setStatus({ loading: false, error: '' });
        }
      } catch (error) {
        if (!isCancelled) {
          setStatus({
            loading: false,
            error: error.message || 'Unable to load collector staff records.'
          });
        }
      }
    }

    load();

    return () => {
      isCancelled = true;
    };
  }, []);

  const activeCount = useMemo(
    () => assignments.filter((assignment) => assignment.status === 'ACTIVE').length,
    [assignments]
  );
  const collectorTotalPages = Math.max(
    1,
    Math.ceil(assignments.length / collectorStaffPageSize)
  );
  const collectorPageStartIndex = (collectorPage - 1) * collectorStaffPageSize;
  const paginatedAssignments = assignments.slice(
    collectorPageStartIndex,
    collectorPageStartIndex + collectorStaffPageSize
  );

  useEffect(() => {
    setCollectorPage((currentPage) => Math.min(currentPage, collectorTotalPages));
  }, [collectorTotalPages]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({
      ...current,
      [name]: value
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setIsSaving(true);
    setFeedback(createEmptyFeedbackModalState());

    try {
      await createRoleAssignment(form);
      await loadAssignments();
      setForm(initialForm);
      setFeedback(
        buildFeedbackModalState('success', 'Collector staff record created successfully.')
      );
    } catch (error) {
      setFeedback(
        buildFeedbackModalState(
          'error',
          error.message || 'Unable to create collector staff record.'
        )
      );
    } finally {
      setIsSaving(false);
    }
  };

  const toggleStatus = async (assignment) => {
    try {
      await updateRoleAssignmentStatus(assignment.userId, {
        status: assignment.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE'
      });
      await loadAssignments();
    } catch (error) {
      setFeedback(
        buildFeedbackModalState(
          'error',
          error.message || 'Unable to update collector staff status.'
        )
      );
    }
  };

  return (
    <section className="grid gap-6">
      <div className="rounded-[28px] border border-slate-200/80 bg-white/85 p-6 shadow-[0_24px_70px_rgba(148,163,184,0.16)]">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
          Collector Staff
        </p>
        <h2 className="mt-2 text-2xl font-semibold text-slate-900">
          Non-login staff records
        </h2>
        <p className="mt-2 text-sm text-slate-600">
          Main Encoder can create and maintain collector assignment records. These do not
          create login-capable accounts.
        </p>
        <div className="mt-4 text-sm text-slate-700">
          Total records: <span className="font-semibold">{assignments.length}</span> | Active:{' '}
          <span className="font-semibold">{activeCount}</span>
        </div>
      </div>

      <form
        className="rounded-[28px] border border-slate-200/80 bg-white/85 p-6 shadow-[0_24px_70px_rgba(148,163,184,0.16)]"
        onSubmit={handleSubmit}
      >
        <h3 className="text-xl font-semibold text-slate-900">Add collector staff</h3>
        <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <label className="grid gap-2 text-sm font-medium text-slate-700">
            First Name
            <input name="firstName" value={form.firstName} onChange={handleChange} className={inputClass} />
          </label>
          <label className="grid gap-2 text-sm font-medium text-slate-700">
            Middle Name
            <input name="middleName" value={form.middleName} onChange={handleChange} className={inputClass} />
          </label>
          <label className="grid gap-2 text-sm font-medium text-slate-700">
            Last Name
            <input name="lastName" value={form.lastName} onChange={handleChange} className={inputClass} />
          </label>
          <label className="grid gap-2 text-sm font-medium text-slate-700">
            Extension
            <input name="extensionName" value={form.extensionName} onChange={handleChange} className={inputClass} />
          </label>
        </div>
        <div className="mt-4 flex justify-end">
          <button
            type="submit"
            disabled={isSaving}
            className="rounded-2xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-70"
          >
            {isSaving ? 'Saving...' : 'Save collector'}
          </button>
        </div>
      </form>

      <div className="mx-auto w-[85%] rounded-[28px] border border-slate-200/80 bg-white/85 p-6 shadow-[0_24px_70px_rgba(148,163,184,0.16)]">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-xl font-semibold text-slate-900">Current collector staff</h3>
            <p className="mt-1 text-sm text-slate-500">
              Showing {assignments.length === 0 ? 0 : collectorPageStartIndex + 1}-
              {Math.min(collectorPageStartIndex + paginatedAssignments.length, assignments.length)} of {assignments.length}
            </p>
          </div>
        </div>
        {status.loading ? <p className="mt-4 text-sm text-slate-500">Loading...</p> : null}
        {status.error ? <p className="mt-4 text-sm text-rose-700">{status.error}</p> : null}
        {!status.loading && !status.error ? (
          <div className="mt-4 grid h-[430px] overflow-y-auto gap-3 pr-2">
            {paginatedAssignments.map((assignment) => (
              <div
                key={assignment.userId}
                className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50/80 px-4 py-4"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900">{assignment.fullName}</p>
                  <p className="text-xs uppercase tracking-[0.12em] text-slate-500">
                    {assignment.roleName}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => toggleStatus(assignment)}
                  className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
                >
                  {assignment.status === 'ACTIVE' ? 'Set inactive' : 'Set active'}
                </button>
              </div>
            ))}
            {assignments.length === 0 ? (
              <p className="text-sm text-slate-500">No collector staff records yet.</p>
            ) : null}
          </div>
        ) : null}
        {!status.loading && !status.error && assignments.length > collectorStaffPageSize ? (
          <div className="mt-5 flex justify-end">
            <PaginationControls
              currentPage={collectorPage}
              totalPages={collectorTotalPages}
              onPageChange={setCollectorPage}
            />
          </div>
        ) : null}
      </div>

      <FeedbackModal
        feedback={feedback}
        onClose={() => setFeedback(createEmptyFeedbackModalState())}
      />
    </section>
  );
}

export default CollectorStaffPage;
