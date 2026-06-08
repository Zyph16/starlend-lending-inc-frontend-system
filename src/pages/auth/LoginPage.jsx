import { useMemo, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import FeedbackModal from '../../components/FeedbackModal';
import { useAuthSession } from '../../context/AuthContext';
import { loginAccount } from '../../services/api';
import {
  buildFeedbackModalState,
  createEmptyFeedbackModalState
} from '../../utils/feedbackModal';
import { resolvePostLoginRedirect } from '../../utils/auth/authRedirects';

const inputClassName =
  'w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-emerald-400 focus:ring-4 focus:ring-emerald-100';

function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { authSession, isAuthenticated, loading, signIn, setupComplete } = useAuthSession();
  const [form, setForm] = useState({
    username: '',
    password: ''
  });
  const [feedbackModal, setFeedbackModal] = useState(createEmptyFeedbackModalState());
  const [isSubmitting, setIsSubmitting] = useState(false);

  const redirectTarget = useMemo(
    () =>
      resolvePostLoginRedirect({
        roleName: authSession?.roleName,
        requestedPathname: location.state?.from?.pathname
      }),
    [authSession?.roleName, location.state]
  );

  if (loading) {
    return null;
  }

  if (!setupComplete) {
    return <Navigate to="/setup" replace />;
  }

  if (isAuthenticated) {
    return <Navigate to={redirectTarget} replace />;
  }

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((currentForm) => ({
      ...currentForm,
      [name]: value
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    setIsSubmitting(true);
    setFeedbackModal(createEmptyFeedbackModalState());

    try {
      const response = await loginAccount(form);
      signIn(response.data);
      navigate(
        resolvePostLoginRedirect({
          roleName: response?.data?.roleName,
          requestedPathname: location.state?.from?.pathname
        }),
        { replace: true }
      );
    } catch (submitError) {
      setFeedbackModal(
        buildFeedbackModalState(
          'error',
          submitError.message || 'We could not sign you in right now. Please check your account details and try again.',
          {
            title: 'Unable to sign in'
          }
        )
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="min-h-screen px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto grid min-h-[calc(100vh-4rem)] w-full max-w-6xl overflow-hidden rounded-[36px] border border-white/70 bg-white/90 shadow-[0_30px_80px_rgba(15,23,42,0.12)] backdrop-blur xl:grid-cols-[1.05fr_0.95fr]">
        <div className="relative overflow-hidden bg-[linear-gradient(180deg,#0f172a,#14532d)] px-8 py-10 text-white sm:px-12 sm:py-14">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(74,222,128,0.28),transparent_32%),radial-gradient(circle_at_bottom_right,rgba(255,255,255,0.14),transparent_30%)]" />
          <div className="relative">
            <p className="text-xs font-semibold uppercase tracking-[0.34em] text-emerald-200">
              Starlending Inc.
            </p>
            <h1 className="mt-4 max-w-md text-4xl font-semibold tracking-tight sm:text-5xl">
              Daily transmittal access
            </h1>
            <p className="mt-4 max-w-lg text-sm leading-7 text-emerald-50/90 sm:text-base">
              Sign in before opening the transmittal, records, history, statement, and
              admin pages. Session access is validated by the server before protected
              data is shown.
            </p>
          </div>
        </div>

        <div className="flex items-center px-6 py-8 sm:px-10 sm:py-12 lg:px-14">
          <div className="mx-auto w-full max-w-md">
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-emerald-700">
              Sign In
            </p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-slate-900">
              Login page
            </h2>
            <p className="mt-3 text-sm leading-6 text-slate-600">
              Enter an active account username and password to continue.
            </p>

            <form className="mt-8 grid gap-4" onSubmit={handleSubmit}>
              <label className="grid gap-2 text-sm font-medium text-slate-700">
                Username
                <input
                  type="text"
                  name="username"
                  autoComplete="username"
                  value={form.username}
                  onChange={handleChange}
                  disabled={isSubmitting}
                  className={inputClassName}
                  placeholder="Enter username"
                />
              </label>

              <label className="grid gap-2 text-sm font-medium text-slate-700">
                Password
                <input
                  type="password"
                  name="password"
                  autoComplete="current-password"
                  value={form.password}
                  onChange={handleChange}
                  disabled={isSubmitting}
                  className={inputClassName}
                  placeholder="Enter password"
                />
              </label>

              <button
                type="submit"
                disabled={isSubmitting}
                className="mt-2 inline-flex items-center justify-center rounded-2xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white shadow-[0_18px_40px_rgba(5,150,105,0.28)] transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {isSubmitting ? 'Signing In...' : 'Continue'}
              </button>
            </form>
          </div>
        </div>
      </div>
      <FeedbackModal
        feedback={feedbackModal}
        onClose={() => setFeedbackModal(createEmptyFeedbackModalState())}
      />
    </section>
  );
}

export default LoginPage;
