import { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuthSession } from '../context/AuthContext';

const baseNavClass =
  'rounded-full border px-4 py-2.5 text-sm font-semibold shadow-sm transition';

const activeNavClass =
  'bg-emerald-600 !text-white border-emerald-600';

const inactiveNavClass =
  'border-slate-200/80 bg-white/85 text-slate-700 hover:border-emerald-200 hover:bg-white hover:text-emerald-700';

const dropdownItemBaseClass =
  'flex w-full items-center justify-between rounded-2xl px-4 py-3 text-left text-sm font-semibold transition';

const dropdownItemInactiveClass =
  'text-slate-700 hover:bg-emerald-50 hover:text-emerald-700';

const dropdownItemActiveClass =
  'bg-emerald-600 text-white shadow-sm';

function MainLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const profileDropdownRef = useRef(null);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const {
    authSession,
    isAdmin,
    isMainEncoder,
    isDelinquentEncoder,
    isSuperAdmin,
    signOut
  } = useAuthSession();
  const primaryNavItems = isSuperAdmin
    ? [
        { to: '/admin/revenue', label: 'Monthly Report' },
        { to: '/admin/dashboard', label: 'Revenue Dashboard' },
        { to: '/transmittal', label: 'Transmittal' },
        { to: '/add-new-account', label: 'Add New Account' },
        { to: '/staff', label: 'Collector Staff' }
      ]
    : isAdmin
      ? [
          { to: '/admin/revenue', label: 'Monthly Report' },
          { to: '/admin/dashboard', label: 'Revenue Dashboard' }
        ]
      : isMainEncoder
        ? [
            { to: '/transmittal', label: 'Transmittal' },
            { to: '/add-new-account', label: 'Add New Account' },
            { to: '/staff', label: 'Collector Staff' }
          ]
        : isDelinquentEncoder
          ? [{ to: '/delinquent', label: 'Delinquent Queue' }]
          : [];
  const profileNavItems = isAdmin || isMainEncoder || isDelinquentEncoder
    ? [{ to: '/transmittal-records', label: 'Records' }]
    : [];
  const isProfileSectionActive = profileNavItems.some(({ to }) =>
    location.pathname === to || location.pathname.startsWith(`${to}/`)
  );
  const getNavClass = ({ isActive }) =>
    [
      baseNavClass,
      isActive ? activeNavClass : inactiveNavClass
    ].join(' ');
  const getDropdownNavClass = ({ isActive }) =>
    [
      dropdownItemBaseClass,
      isActive ? dropdownItemActiveClass : dropdownItemInactiveClass
    ].join(' ');

  useEffect(() => {
    setIsProfileMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!isProfileMenuOpen) {
      return undefined;
    }

    const handlePointerDown = (event) => {
      if (
        profileDropdownRef.current &&
        !profileDropdownRef.current.contains(event.target)
      ) {
        setIsProfileMenuOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsProfileMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isProfileMenuOpen]);

  const handleLogout = async () => {
    setIsProfileMenuOpen(false);
    try {
      await signOut();
    } finally {
      navigate('/login', { replace: true });
    }
  };

  const heading = isSuperAdmin
    ? {
        title: 'Super Admin Console',
        subtitle: 'Revenue, transmittal, records, and staff management'
      }
    : isAdmin
    ? {
        title: 'Admin Monitoring',
        subtitle: 'Monthly report, revenue, and expense tracking'
      }
    : isMainEncoder
      ? {
          title: 'Daily Transmittal',
          subtitle: 'Borrowers, statements, records, and staff'
        }
      : {
          title: 'Delinquent Queue',
          subtitle: 'Restricted delinquent-sheet editing'
        };

  return (
    <div
      data-app-shell
      className="min-h-screen w-full px-4 pb-10 sm:px-6 lg:px-8"
    >
      <header className="screen-only sticky top-0 z-50 -mx-4 mb-6 border-b border-slate-200/80 bg-white/92 px-4 py-4 backdrop-blur-xl sm:-mx-6 sm:px-6 lg:-mx-8 lg:-mb-0 lg:px-8">
        <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] lg:items-center">
          <div className="flex min-w-0 items-center gap-4">
            <div className="pointer-events-none shrink-0 ">
              <img
                src="/logo4.png"
                alt="Starlending Inc. logo"
                className="h-16 w-16 sm:h-18 sm:w-18"
              />
            </div>
            <div className="min-w-0">
              <p className="text-[25px] font-bold uppercase tracking-[0.02em] bg-gradient-to-r from-red-500 to-yellow-600 bg-clip-text text-transparent">
                Starlend Lending Inc.
              </p>
              {/* <h1 className="truncate text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
                {heading.title}
              </h1>
              <p className="text-sm text-slate-500">
                {heading.subtitle}
              </p> */}
            </div>
          </div>

          <nav className="flex flex-wrap items-center justify-center gap-2 lg:px-4">
            {primaryNavItems.map(({ to, label }) => (
              <NavLink key={to} to={to} end={to === '/transmittal' || to === '/delinquent'} className={getNavClass}>
                {label}
              </NavLink>
            ))}
          </nav>

          <div className="flex flex-wrap items-center justify-start gap-3 lg:justify-end">
            <div ref={profileDropdownRef} className="relative">
              <button
                type="button"
                onClick={() => setIsProfileMenuOpen((current) => !current)}
                aria-haspopup="menu"
                aria-expanded={isProfileMenuOpen}
                className={[
                  'flex min-w-[220px] items-center gap-3 rounded-full border px-3 py-2 shadow-sm transition',
                  isProfileMenuOpen || isProfileSectionActive
                    ? 'border-emerald-300 bg-white text-slate-900'
                    : 'border-slate-200 bg-slate-50/90 text-slate-900 hover:border-slate-300 hover:bg-white'
                ].join(' ')}
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[linear-gradient(135deg,#16a34a,#0f766e)] text-sm font-semibold text-white">
                  {String(authSession?.username || 'A').slice(0, 1).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1 text-left">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500">
                    Account
                  </p>
                  <p className="truncate text-sm font-semibold text-slate-900">
                    {authSession?.username || 'account'}
                  </p>
                </div>
                <svg
                  aria-hidden="true"
                  viewBox="0 0 20 20"
                  className={[
                    'h-4 w-4 shrink-0 text-slate-500 transition-transform',
                    isProfileMenuOpen ? 'rotate-180' : ''
                  ].join(' ')}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M5 7.5 10 12.5 15 7.5" />
                </svg>
              </button>

              {isProfileMenuOpen ? (
                <div className="absolute right-0 top-[calc(100%+0.75rem)] z-50 w-72 max-w-[calc(100vw-2rem)] rounded-[1.75rem] border border-slate-200/80 bg-white/98 p-3 shadow-[0_22px_48px_rgba(15,23,42,0.14)] backdrop-blur-xl">
                  <div className="mb-3 rounded-2xl bg-slate-50 px-4 py-3">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
                      Signed in as
                    </p>
                    <p className="mt-1 truncate text-sm font-semibold text-slate-900">
                      {authSession?.username || 'account'}
                    </p>
                    <p className="text-xs text-slate-500">
                      {authSession?.roleName || 'account'}
                    </p>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    {profileNavItems.map(({ to, label }) => (
                      <NavLink key={to} to={to} className={getDropdownNavClass}>
                        {label}
                      </NavLink>
                    ))}

                    <div className="my-1 border-t border-slate-200/80" />

                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex w-full items-center rounded-2xl px-4 py-3 text-left text-sm font-semibold text-rose-600 transition hover:bg-rose-50"
                    >
                      Log out
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </header>

      <main
        data-app-main
        className="mx-auto grid w-full max-w-[90rem] gap-6 pt-4 text-[13.5px] leading-6 text-slate-700"
      >
        <Outlet />
      </main>
    </div>
  );
}

export default MainLayout;
