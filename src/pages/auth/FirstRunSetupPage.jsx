import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import FeedbackModal from '../../components/FeedbackModal';
import { useAuthSession } from '../../context/AuthContext';
import { completeFirstRunSetup, fetchSetupStatus } from '../../services/api';
import {
  buildFeedbackModalState,
  createEmptyFeedbackModalState
} from '../../utils/feedbackModal';

const inputClassName =
  'w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-emerald-400 focus:ring-4 focus:ring-emerald-100';

const initialForm = {
  adminUsername: '',
  adminPassword: '',
  adminFullName: 'System Administrator',
  superAdminUsername: '',
  superAdminPassword: '',
  superAdminFullName: 'Super Administrator',
  mainEncoderUsername: '',
  mainEncoderPassword: '',
  mainEncoderFullName: 'Main Encoder',
  delinquentEncoderUsername: '',
  delinquentEncoderPassword: '',
  delinquentEncoderFullName: 'Delinquent Encoder'
};

function FirstRunSetupPage() {
  const { loading, setupComplete, setSetupStatus } = useAuthSession();
  const [form, setForm] = useState(initialForm);
  const [feedbackModal, setFeedbackModal] = useState(createEmptyFeedbackModalState());
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!loading && setupComplete) {
    return <Navigate to="/login" replace />;
  }

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({
      ...current,
      [name]: value
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setIsSubmitting(true);
    setFeedbackModal(createEmptyFeedbackModalState());

    try {
      await completeFirstRunSetup({
        adminAccount: {
          username: form.adminUsername,
          password: form.adminPassword,
          fullName: form.adminFullName
        },
        superAdminAccount: {
          username: form.superAdminUsername,
          password: form.superAdminPassword,
          fullName: form.superAdminFullName
        },
        mainEncoderAccount: {
          username: form.mainEncoderUsername,
          password: form.mainEncoderPassword,
          fullName: form.mainEncoderFullName
        },
        delinquentEncoderAccount: {
          username: form.delinquentEncoderUsername,
          password: form.delinquentEncoderPassword,
          fullName: form.delinquentEncoderFullName
        }
      });

      const setupResponse = await fetchSetupStatus();
      setSetupStatus(setupResponse.data);
      window.location.assign('/login');
    } catch (error) {
      setFeedbackModal(
        buildFeedbackModalState(
          'error',
          error.message || 'We could not finish first-run setup right now.',
          { title: 'Setup failed' }
        )
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="min-h-screen px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-5xl rounded-[36px] border border-white/70 bg-white/90 p-8 shadow-[0_30px_80px_rgba(15,23,42,0.12)] backdrop-blur">
        <p className="text-xs font-semibold uppercase tracking-[0.34em] text-emerald-700">
          Starlending Setup
        </p>
        <h1 className="mt-4 text-4xl font-semibold tracking-tight text-slate-900">
          First-run bootstrap
        </h1>
        <p className="mt-4 max-w-3xl text-sm leading-7 text-slate-600">
          Create the initial Admin, Super Admin, Main Encoder, and Delinquent Encoder accounts.
          No workbook data will be imported during this setup.
        </p>

        <form className="mt-8 grid gap-6" onSubmit={handleSubmit}>
          {[
            ['Super Admin', 'superAdmin'],
            ['Admin', 'admin'],
            ['Main Encoder', 'mainEncoder'],
            ['Delinquent Encoder', 'delinquentEncoder']
          ].map(([label, prefix]) => (
            <section
              key={prefix}
              className="rounded-[28px] border border-slate-200 bg-slate-50/80 p-6"
            >
              <h2 className="text-xl font-semibold text-slate-900">{label}</h2>
              <div className="mt-4 grid gap-4 md:grid-cols-3">
                <label className="grid gap-2 text-sm font-medium text-slate-700">
                  Full Name
                  <input
                    name={`${prefix}FullName`}
                    value={form[`${prefix}FullName`]}
                    onChange={handleChange}
                    className={inputClassName}
                    disabled={isSubmitting}
                  />
                </label>
                <label className="grid gap-2 text-sm font-medium text-slate-700">
                  Username
                  <input
                    name={`${prefix}Username`}
                    value={form[`${prefix}Username`]}
                    onChange={handleChange}
                    className={inputClassName}
                    disabled={isSubmitting}
                  />
                </label>
                <label className="grid gap-2 text-sm font-medium text-slate-700">
                  Password
                  <input
                    type="password"
                    name={`${prefix}Password`}
                    value={form[`${prefix}Password`]}
                    onChange={handleChange}
                    className={inputClassName}
                    disabled={isSubmitting}
                  />
                </label>
              </div>
            </section>
          ))}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center justify-center rounded-2xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white shadow-[0_18px_40px_rgba(5,150,105,0.28)] transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {isSubmitting ? 'Creating accounts...' : 'Complete setup'}
            </button>
          </div>
        </form>
      </div>
      <FeedbackModal
        feedback={feedbackModal}
        onClose={() => setFeedbackModal(createEmptyFeedbackModalState())}
      />
    </section>
  );
}

export default FirstRunSetupPage;
