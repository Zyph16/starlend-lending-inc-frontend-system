import { useEffect, useMemo, useState } from 'react';
import ConfirmActionButton from '../../components/ConfirmActionButton';
import FeedbackModal from '../../components/FeedbackModal';
import ScreenModal from '../../components/ScreenModal';
import {
  createRoleAssignment,
  fetchRoleAssignments,
  fetchRoles,
  replaceCollectorAssignments,
  terminateRoleAssignment,
  updateRoleAssignmentStatus
} from '../../services/api';
import {
  buildFeedbackModalState,
  createEmptyFeedbackModalState
} from '../../utils/feedbackModal';

const panelClass =
  'rounded-[28px] border border-slate-200/80 bg-white/85 p-6 shadow-[0_24px_70px_rgba(148,163,184,0.16)] backdrop-blur-xl';
const inputClass =
  'w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-slate-800 outline-none transition focus:border-emerald-300 focus:ring-4 focus:ring-emerald-100';

const initialForm = {
  firstName: '',
  middleName: '',
  lastName: '',
  extensionName: '',
  roleName: 'collector',
  status: 'ACTIVE'
};
const initialSwapForm = {
  fromCollector: '',
  toCollector: ''
};

function sortAssignments(entries) {
  return [...entries].sort((left, right) => {
    const leftRole = String(left.roleName || '');
    const rightRole = String(right.roleName || '');

    if (leftRole !== rightRole) {
      return leftRole.localeCompare(rightRole);
    }

    return String(left.fullName || '').localeCompare(String(right.fullName || ''));
  });
}

function getRoleLabel(roleName) {
  return String(roleName || '')
    .split('_')
    .filter(Boolean)
    .map((entry) => entry.charAt(0).toUpperCase() + entry.slice(1))
    .join(' ');
}

function getPluralLabel(count, singular, plural = `${singular}s`) {
  return `${count} ${count === 1 ? singular : plural}`;
}

function AdminAccountsPage() {
  const [form, setForm] = useState(initialForm);
  const [roles, setRoles] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [status, setStatus] = useState({
    loading: true,
    error: ''
  });
  const [feedback, setFeedback] = useState(createEmptyFeedbackModalState());
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isSuspendModalOpen, setIsSuspendModalOpen] = useState(false);
  const [isSwapModalOpen, setIsSwapModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isSwappingCollectors, setIsSwappingCollectors] = useState(false);
  const [isBulkTerminating, setIsBulkTerminating] = useState(false);
  const [pendingStatusUserId, setPendingStatusUserId] = useState(null);
  const [pendingTerminationUserId, setPendingTerminationUserId] = useState(null);
  const [suspensionTarget, setSuspensionTarget] = useState(null);
  const [selectedSupervisorUserId, setSelectedSupervisorUserId] = useState('');
  const [selectedCollectorIds, setSelectedCollectorIds] = useState([]);
  const [swapForm, setSwapForm] = useState(initialSwapForm);

  useEffect(() => {
    async function loadPageData() {
      try {
        const [rolesResponse, assignmentsResponse] = await Promise.all([
          fetchRoles(),
          fetchRoleAssignments()
        ]);

        setRoles(rolesResponse.data || []);
        setAssignments(sortAssignments(assignmentsResponse.data || []));
        setStatus({
          loading: false,
          error: ''
        });
      } catch (error) {
        setStatus({
          loading: false,
          error: error.message || 'Unable to load staff records right now.'
        });
      }
    }

    loadPageData();
  }, []);

  const availableRoles = useMemo(
    () =>
      (roles || []).filter((role) =>
        ['collector', 'supervisor'].includes(String(role.roleName || '').toLowerCase())
      ),
    [roles]
  );

  const supervisorOptions = useMemo(
    () =>
      assignments.filter(
        (assignment) =>
          assignment.roleName === 'supervisor' && assignment.status === 'ACTIVE'
      ),
    [assignments]
  );
  const activeCollectorOptions = useMemo(
    () =>
      assignments.filter(
        (assignment) =>
          assignment.roleName === 'collector' && assignment.status === 'ACTIVE'
      ),
    [assignments]
  );
  const selectedCollectorAssignments = useMemo(
    () =>
      assignments.filter(
        (assignment) =>
          assignment.roleName === 'collector' &&
          selectedCollectorIds.includes(String(assignment.userId))
      ),
    [assignments, selectedCollectorIds]
  );
  const selectedCollectorCount = selectedCollectorAssignments.length;

  const assignmentSummary = useMemo(
    () => ({
      total: assignments.length,
      active: assignments.filter((assignment) => assignment.status === 'ACTIVE').length,
      inactive: assignments.filter((assignment) => assignment.status === 'INACTIVE').length
    }),
    [assignments]
  );

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({
      ...current,
      [name]: value
    }));
  };

  function toggleCollectorSelection(userId) {
    const normalizedUserId = String(userId);

    setSelectedCollectorIds((current) =>
      current.includes(normalizedUserId)
        ? current.filter((id) => id !== normalizedUserId)
        : [...current, normalizedUserId]
    );
  }

  function selectAllCollectors() {
    setSelectedCollectorIds(
      assignments
        .filter((assignment) => assignment.roleName === 'collector')
        .map((assignment) => String(assignment.userId))
    );
  }

  function clearCollectorSelection() {
    setSelectedCollectorIds([]);
  }

  async function handleCreateAssignment() {
    setIsSaving(true);
    setFeedback(createEmptyFeedbackModalState());

    try {
      const response = await createRoleAssignment(form);
      setAssignments((current) => sortAssignments([...current, response.data]));
      setForm(initialForm);
      setIsCreateModalOpen(false);
      setFeedback(
        buildFeedbackModalState(
          'success',
          `${getRoleLabel(response.data.roleName)} staff record created successfully.`
        )
      );
    } catch (error) {
      setFeedback(
        buildFeedbackModalState(
          'error',
          error.message || 'Unable to create staff record.'
        )
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDirectStatusChange(assignment, nextStatus, extraPayload = {}) {
    setPendingStatusUserId(assignment.userId);
    setFeedback(createEmptyFeedbackModalState());

    try {
      const response = await updateRoleAssignmentStatus(assignment.userId, {
        status: nextStatus,
        ...extraPayload
      });
      const updatedAssignment = response.data?.assignment || response.data;

      setAssignments((current) =>
        sortAssignments(
          current.map((entry) =>
            String(entry.userId) === String(assignment.userId) ? updatedAssignment : entry
          )
        )
      );

      if (nextStatus === 'INACTIVE' && assignment.roleName === 'collector') {
        setFeedback(
          buildFeedbackModalState(
            'success',
            `${updatedAssignment.fullName} was suspended and current borrowers now show the supervisor/collector first-name alias.`
          )
        );
        return;
      }

      if (nextStatus === 'ACTIVE' && assignment.roleName === 'collector') {
        setFeedback(
          buildFeedbackModalState(
            'success',
            `${updatedAssignment.fullName} was restored to active collector status.`
          )
        );
        return;
      }

      setFeedback(
        buildFeedbackModalState(
          'success',
          `${updatedAssignment.fullName} is now ${updatedAssignment.status.toLowerCase()}.`
        )
      );
    } catch (error) {
      setFeedback(
        buildFeedbackModalState(
          'error',
          error.message || 'Unable to update staff status.'
        )
      );
    } finally {
      setPendingStatusUserId(null);
    }
  }

  async function handleBulkTerminateCollectors() {
    if (selectedCollectorAssignments.length === 0) {
      return;
    }

    setIsBulkTerminating(true);
    setFeedback(createEmptyFeedbackModalState());

    try {
      const results = await Promise.allSettled(
        selectedCollectorAssignments.map((assignment) =>
          terminateRoleAssignment(assignment.userId)
        )
      );

      const succeededIds = [];
      const failures = [];

      results.forEach((result, index) => {
        const assignment = selectedCollectorAssignments[index];

        if (result.status === 'fulfilled') {
          succeededIds.push(String(assignment.userId));
          return;
        }

        failures.push({
          name: assignment.fullName,
          message:
            result.reason?.message || 'Unable to terminate this collector record.'
        });
      });

      if (succeededIds.length > 0) {
        setAssignments((current) =>
          sortAssignments(
            current.filter((entry) => !succeededIds.includes(String(entry.userId)))
          )
        );
      }

      setSelectedCollectorIds([]);

      if (failures.length === 0) {
        setFeedback(
          buildFeedbackModalState(
            'success',
            `${getPluralLabel(succeededIds.length, 'collector')} terminated successfully.`
          )
        );
        return;
      }

      if (succeededIds.length > 0) {
        setFeedback(
          buildFeedbackModalState(
            'error',
            `${getPluralLabel(succeededIds.length, 'collector')} terminated, but ${getPluralLabel(failures.length, 'collector')} could not be terminated. ${failures[0].name}: ${failures[0].message}`
          )
        );
        return;
      }

      setFeedback(
        buildFeedbackModalState(
          'error',
          `${getPluralLabel(failures.length, 'collector')} could not be terminated. ${failures[0].name}: ${failures[0].message}`
        )
      );
    } catch (error) {
      setFeedback(
        buildFeedbackModalState(
          'error',
          error.message || 'Unable to terminate selected collectors.'
        )
      );
    } finally {
      setIsBulkTerminating(false);
    }
  }

  function openSuspendModal(assignment) {
    setSuspensionTarget(assignment);
    setSelectedSupervisorUserId('');
    setIsSuspendModalOpen(true);
  }

  async function handleConfirmSuspend() {
    if (!suspensionTarget) {
      return;
    }

    await handleDirectStatusChange(suspensionTarget, 'INACTIVE', {
      supervisorUserId: selectedSupervisorUserId
    });

    setIsSuspendModalOpen(false);
    setSuspensionTarget(null);
    setSelectedSupervisorUserId('');
  }

  async function handleTerminate(assignment) {
    setPendingTerminationUserId(assignment.userId);
    setFeedback(createEmptyFeedbackModalState());

    try {
      await terminateRoleAssignment(assignment.userId);
      setAssignments((current) =>
        current.filter((entry) => String(entry.userId) !== String(assignment.userId))
      );
      setSelectedCollectorIds((current) =>
        current.filter((id) => id !== String(assignment.userId))
      );
      setFeedback(
        buildFeedbackModalState(
          'success',
          `${assignment.fullName} was removed from the active staff list.`
        )
      );
    } catch (error) {
      setFeedback(
        buildFeedbackModalState(
          'error',
          error.message || 'Unable to terminate staff record.'
        )
      );
    } finally {
      setPendingTerminationUserId(null);
    }
  }

  function openSwapModal() {
    setSwapForm(initialSwapForm);
    setIsSwapModalOpen(true);
  }

  async function handleCollectorSwap() {
    if (!swapForm.fromCollector || !swapForm.toCollector) {
      setFeedback(
        buildFeedbackModalState(
          'error',
          'Select both the current collector and the replacement collector.'
        )
      );
      return;
    }

    if (swapForm.fromCollector === swapForm.toCollector) {
      setFeedback(
        buildFeedbackModalState(
          'error',
          'Choose a different replacement collector before swapping assignments.'
        )
      );
      return;
    }

    setIsSwappingCollectors(true);
    setFeedback(createEmptyFeedbackModalState());

    try {
      const response = await replaceCollectorAssignments(swapForm);
      const result = response.data || {};
      setIsSwapModalOpen(false);
      setSwapForm(initialSwapForm);
      setFeedback(
        buildFeedbackModalState(
          'success',
          `Collector swap completed. ${result.replacedCount || 0} open account${Number(result.replacedCount || 0) === 1 ? '' : 's'} moved to ${result.toCollector || swapForm.toCollector}, and ${result.skippedClosedCount || 0} closed account${Number(result.skippedClosedCount || 0) === 1 ? '' : 's'} were skipped.`
        )
      );
    } catch (error) {
      setFeedback(
        buildFeedbackModalState(
          'error',
          error.message || 'Unable to swap collector assignments.'
        )
      );
    } finally {
      setIsSwappingCollectors(false);
    }
  }

  return (
    <section className="grid gap-5">
      <article className={panelClass}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
              Accounts & Roles
            </p>
            <h2 className="mt-2 text-2xl font-semibold text-slate-900">
              Main encoder staff directory
            </h2>
    
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              className="rounded-full border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
              onClick={openSwapModal}
              disabled={activeCollectorOptions.length < 2}
            >
              Swap Collector
            </button>
            <button
              type="button"
              className="rounded-full bg-emerald-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
              onClick={() => setIsCreateModalOpen(true)}
              disabled={availableRoles.length === 0}
            >
              Add Staff Record
            </button>
          </div>
        </div>
      </article>



      <article className={panelClass}>
        {status.loading ? <p className="text-sm text-slate-500">Loading staff records...</p> : null}
        {status.error ? <p className="text-sm text-rose-700">{status.error}</p> : null}

        {!status.loading && !status.error ? (
          <div className="grid gap-3">
            {assignments.some((assignment) => assignment.roleName === 'collector') ? (
              <div className="flex flex-col gap-3 rounded-[24px] border border-slate-200 bg-slate-50/90 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    Bulk terminate collectors
                  </p>
                  <p className="mt-1 text-sm text-slate-500">
                    Select one or more collectors below, then terminate them together.
                  </p>
                </div>

                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    className="rounded-full border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60"
                    onClick={selectAllCollectors}
                    disabled={isBulkTerminating || assignments.length === 0}
                  >
                    Select All Collectors
                  </button>
                  <button
                    type="button"
                    className="rounded-full border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60"
                    onClick={clearCollectorSelection}
                    disabled={isBulkTerminating || selectedCollectorCount === 0}
                  >
                    Clear Selection
                  </button>
                  <ConfirmActionButton
                    label={`Terminate Selected${selectedCollectorCount > 0 ? ` (${selectedCollectorCount})` : ''}`}
                    confirmLabel="Confirm Terminate"
                    pendingLabel="Terminating..."
                    title="Terminate selected collectors?"
                    message={
                      selectedCollectorCount > 0
                        ? `This will terminate ${getPluralLabel(selectedCollectorCount, 'collector')} and remove them from the active staff list.`
                        : 'Select at least one collector before terminating.'
                    }
                    className="rounded-full bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-700 disabled:opacity-60"
                    confirmClassName="rounded-full bg-rose-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-rose-700 disabled:opacity-60"
                    onConfirm={handleBulkTerminateCollectors}
                    disabled={isBulkTerminating || selectedCollectorCount === 0}
                    isPending={isBulkTerminating}
                  />
                </div>
              </div>
            ) : null}

            {assignments.map((assignment) => {
              const isCollector = assignment.roleName === 'collector';
              const isInactive = assignment.status === 'INACTIVE';
              const isSelectedCollector = selectedCollectorIds.includes(
                String(assignment.userId)
              );

              return (
                <div
                  key={assignment.userId}
                  className="flex flex-col gap-4 rounded-[24px] border border-slate-200 bg-slate-50/80 px-5 py-4 lg:flex-row lg:items-center lg:justify-between"
                >
                  <div className="flex items-start gap-3">
                    {isCollector ? (
                      <label className="mt-1 inline-flex items-center">
                        <input
                          type="checkbox"
                          className="h-5 w-5 rounded border-slate-300 text-rose-600 focus:ring-rose-500"
                          checked={isSelectedCollector}
                          onChange={() => toggleCollectorSelection(assignment.userId)}
                          disabled={
                            isBulkTerminating ||
                            pendingStatusUserId === assignment.userId ||
                            pendingTerminationUserId === assignment.userId
                          }
                          aria-label={`Select ${assignment.fullName} for bulk termination`}
                        />
                      </label>
                    ) : null}

                    <div>
                      <p className="text-base font-semibold text-slate-900">
                        {assignment.fullName}
                      </p>
                      <p className="mt-1 text-sm text-slate-500">
                        {getRoleLabel(assignment.roleName)} staff record
                      </p>
                      {isCollector && assignment.suspensionSupervisorName ? (
                        <p className="mt-1 text-xs text-slate-500">
                          Suspension supervisor: {assignment.suspensionSupervisorName}
                        </p>
                      ) : null}
                      <p className="mt-2 text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">
                        {assignment.status}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-3">
                    {isCollector && !isInactive ? (
                      <button
                        type="button"
                        className="rounded-full border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm font-semibold text-amber-700 transition hover:bg-amber-100 disabled:opacity-60"
                        onClick={() => openSuspendModal(assignment)}
                        disabled={
                          pendingStatusUserId === assignment.userId ||
                          pendingTerminationUserId === assignment.userId
                        }
                      >
                        Suspend
                      </button>
                    ) : (
                      <ConfirmActionButton
                        label={isInactive ? 'Set Active' : 'Set Inactive'}
                        confirmLabel="Confirm Change"
                        pendingLabel="Saving..."
                        title="Update staff status?"
                        message={`This will mark ${assignment.fullName} as ${
                          isInactive ? 'active' : 'inactive'
                        }.`}
                        className="rounded-full border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-60"
                        confirmClassName="rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60"
                        onConfirm={() =>
                          handleDirectStatusChange(
                            assignment,
                            isInactive ? 'ACTIVE' : 'INACTIVE'
                          )
                        }
                        disabled={
                          pendingStatusUserId === assignment.userId ||
                          pendingTerminationUserId === assignment.userId
                        }
                        isPending={pendingStatusUserId === assignment.userId}
                      />
                    )}
                    <ConfirmActionButton
                      label="Terminate"
                      confirmLabel="Confirm Terminate"
                      pendingLabel="Terminating..."
                      title="Remove this staff record?"
                      message="This keeps the historical database record but removes the staff member from the active list."
                      className="rounded-full bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-700 disabled:opacity-60"
                      confirmClassName="rounded-full bg-rose-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-rose-700 disabled:opacity-60"
                      onConfirm={() => handleTerminate(assignment)}
                      disabled={
                        pendingTerminationUserId === assignment.userId ||
                        pendingStatusUserId === assignment.userId
                      }
                      isPending={pendingTerminationUserId === assignment.userId}
                    />
                  </div>
                </div>
              );
            })}

            {assignments.length === 0 ? (
              <p className="text-sm text-slate-500">
                No collector or supervisor staff records have been created yet.
              </p>
            ) : null}
          </div>
        ) : null}
      </article>

      {isCreateModalOpen ? (
        <ScreenModal
          zIndexClass="z-[95]"
          onRequestClose={() => !isSaving && setIsCreateModalOpen(false)}
          disableCloseButton={isSaving}
        >
          <div className="relative w-full max-w-3xl rounded-[30px] border border-slate-200 bg-white p-6 shadow-[0_28px_70px_rgba(15,23,42,0.18)]">
            <div className="pr-24">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-700">
                  Accounts & Roles
                </p>
                <h3 className="mt-2 text-2xl font-semibold text-slate-900">
                  Add staff record
                </h3>
                <p className="mt-2 text-sm text-slate-500">
                  This creates a non-login operational staff record only.
                </p>
              </div>
            </div>

            <div className="mt-6 grid gap-4 md:grid-cols-2">
              <label className="grid gap-2 text-sm font-medium text-slate-700 md:col-span-2">
                <span>Role</span>
                <select
                  className={inputClass}
                  name="roleName"
                  value={form.roleName}
                  onChange={handleChange}
                >
                  {availableRoles.map((role) => (
                    <option key={role.roleName} value={role.roleName}>
                      {getRoleLabel(role.roleName)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="grid gap-2 text-sm font-medium text-slate-700">
                <span>First Name</span>
                <input
                  className={inputClass}
                  name="firstName"
                  value={form.firstName}
                  onChange={handleChange}
                  placeholder="Required"
                />
              </label>
              <label className="grid gap-2 text-sm font-medium text-slate-700">
                <span>Middle Name</span>
                <input
                  className={inputClass}
                  name="middleName"
                  value={form.middleName}
                  onChange={handleChange}
                  placeholder="Optional"
                />
              </label>
              <label className="grid gap-2 text-sm font-medium text-slate-700">
                <span>Last Name {form.roleName === 'collector' ? '(Optional)' : ''}</span>
                <input
                  className={inputClass}
                  name="lastName"
                  value={form.lastName}
                  onChange={handleChange}
                  placeholder={form.roleName === 'collector' ? 'Optional' : 'Required'}
                />
              </label>
              <label className="grid gap-2 text-sm font-medium text-slate-700">
                <span>Extension Name (Optional)</span>
                <input
                  className={inputClass}
                  name="extensionName"
                  value={form.extensionName}
                  onChange={handleChange}
                  placeholder="Optional"
                />
              </label>
              <label className="grid gap-2 text-sm font-medium text-slate-700 md:col-span-2">
                <span>Status</span>
                <select
                  className={inputClass}
                  name="status"
                  value={form.status}
                  onChange={handleChange}
                >
                  <option value="ACTIVE">ACTIVE</option>
                  <option value="INACTIVE">INACTIVE</option>
                </select>
              </label>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                className="rounded-full border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                onClick={() => setIsCreateModalOpen(false)}
                disabled={isSaving}
              >
                Cancel
              </button>
              <ConfirmActionButton
                label={isSaving ? 'Saving...' : 'Save Staff Record'}
                confirmLabel="Confirm Save"
                pendingLabel="Saving..."
                title="Create this staff record?"
                message="The staff member will be available for operational assignment after this is saved."
                className="rounded-full bg-emerald-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60"
                confirmClassName="rounded-full bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60"
                onConfirm={handleCreateAssignment}
                disabled={isSaving}
                isPending={isSaving}
              />
            </div>
          </div>
        </ScreenModal>
      ) : null}

      {isSuspendModalOpen && suspensionTarget ? (
        <ScreenModal
          zIndexClass="z-[96]"
          onRequestClose={() => {
            if (pendingStatusUserId !== suspensionTarget.userId) {
              setIsSuspendModalOpen(false);
              setSuspensionTarget(null);
              setSelectedSupervisorUserId('');
            }
          }}
          disableCloseButton={pendingStatusUserId === suspensionTarget.userId}
        >
          <div className="relative w-full max-w-2xl rounded-[30px] border border-slate-200 bg-white p-6 shadow-[0_28px_70px_rgba(15,23,42,0.18)]">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-amber-700">
              Suspend Collector
            </p>
            <h3 className="mt-2 text-2xl font-semibold text-slate-900">
              Suspend {suspensionTarget.fullName}
            </h3>
            <p className="mt-2 text-sm text-slate-500">
              Choose the active supervisor responsible for this collector before
              suspension. Current borrowers will show the supervisor and collector
              first names until the collector is restored.
            </p>

            <label className="mt-6 grid gap-2 text-sm font-medium text-slate-700">
              <span>Supervisor</span>
              <select
                className={inputClass}
                value={selectedSupervisorUserId}
                onChange={(event) => setSelectedSupervisorUserId(event.target.value)}
              >
                <option value="">Select supervisor</option>
                {supervisorOptions.map((assignment) => (
                  <option key={assignment.userId} value={assignment.userId}>
                    {assignment.fullName}
                  </option>
                ))}
              </select>
            </label>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                className="rounded-full border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                onClick={() => {
                  setIsSuspendModalOpen(false);
                  setSuspensionTarget(null);
                  setSelectedSupervisorUserId('');
                }}
                disabled={pendingStatusUserId === suspensionTarget.userId}
              >
                Cancel
              </button>
              <ConfirmActionButton
                label={
                  pendingStatusUserId === suspensionTarget.userId
                    ? 'Suspending...'
                    : 'Suspend Collector'
                }
                confirmLabel="Confirm Suspend"
                pendingLabel="Suspending..."
                title="Suspend this collector?"
                message="This requires a supervisor and will update current borrower assignments to the suspension alias."
                className="rounded-full bg-amber-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-amber-600 disabled:opacity-60"
                confirmClassName="rounded-full bg-amber-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-amber-600 disabled:opacity-60"
                onConfirm={handleConfirmSuspend}
                disabled={
                  !selectedSupervisorUserId ||
                  pendingStatusUserId === suspensionTarget.userId
                }
                isPending={pendingStatusUserId === suspensionTarget.userId}
              />
            </div>
          </div>
        </ScreenModal>
      ) : null}

      {isSwapModalOpen ? (
        <ScreenModal
          zIndexClass="z-[97]"
          onRequestClose={() => {
            if (!isSwappingCollectors) {
              setIsSwapModalOpen(false);
              setSwapForm(initialSwapForm);
            }
          }}
          disableCloseButton={isSwappingCollectors}
        >
          <div className="relative w-full max-w-2xl rounded-[30px] border border-slate-200 bg-white p-6 shadow-[0_28px_70px_rgba(15,23,42,0.18)]">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-sky-700">
              Collector Swap
            </p>
            <h3 className="mt-2 text-2xl font-semibold text-slate-900">
              Replace open collector assignments
            </h3>
            <p className="mt-2 text-sm text-slate-500">
              Open borrower accounts handled by the current collector will move to the replacement collector. Closed accounts stay unchanged, and existing statement sheets keep their original collector history.
            </p>

            <div className="mt-6 grid gap-4">
              <label className="grid gap-2 text-sm font-medium text-slate-700">
                <span>Current Collector</span>
                <select
                  className={inputClass}
                  value={swapForm.fromCollector}
                  onChange={(event) =>
                    setSwapForm((current) => ({
                      ...current,
                      fromCollector: event.target.value
                    }))
                  }
                >
                  <option value="">Select current collector</option>
                  {activeCollectorOptions.map((assignment) => (
                    <option key={`from-${assignment.userId}`} value={assignment.fullName}>
                      {assignment.fullName}
                    </option>
                  ))}
                </select>
              </label>

              <label className="grid gap-2 text-sm font-medium text-slate-700">
                <span>Replacement Collector</span>
                <select
                  className={inputClass}
                  value={swapForm.toCollector}
                  onChange={(event) =>
                    setSwapForm((current) => ({
                      ...current,
                      toCollector: event.target.value
                    }))
                  }
                >
                  <option value="">Select replacement collector</option>
                  {activeCollectorOptions.map((assignment) => (
                    <option key={`to-${assignment.userId}`} value={assignment.fullName}>
                      {assignment.fullName}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                className="rounded-full border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                onClick={() => {
                  setIsSwapModalOpen(false);
                  setSwapForm(initialSwapForm);
                }}
                disabled={isSwappingCollectors}
              >
                Cancel
              </button>
              <ConfirmActionButton
                label={isSwappingCollectors ? 'Swapping...' : 'Swap Collectors'}
                confirmLabel="Confirm Swap"
                pendingLabel="Swapping..."
                title="Swap these collector assignments?"
                message="Only open borrower accounts will move to the replacement collector. Historical statement sheets will not be edited."
                className="rounded-full bg-sky-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-sky-700 disabled:opacity-60"
                confirmClassName="rounded-full bg-sky-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-sky-700 disabled:opacity-60"
                onConfirm={handleCollectorSwap}
                disabled={
                  isSwappingCollectors ||
                  !swapForm.fromCollector ||
                  !swapForm.toCollector ||
                  swapForm.fromCollector === swapForm.toCollector
                }
                isPending={isSwappingCollectors}
              />
            </div>
          </div>
        </ScreenModal>
      ) : null}

      <FeedbackModal
        feedback={feedback}
        onClose={() => setFeedback(createEmptyFeedbackModalState())}
      />
    </section>
  );
}

export default AdminAccountsPage;
