import { NavLink } from 'react-router-dom';
import { useAuthSession } from '../../context/AuthContext';

const baseClass =
  'rounded-full border px-4 py-2 text-sm font-semibold transition';

function AdminSectionTabs() {
  const { isAdmin, isMainEncoder, isSuperAdmin } = useAuthSession();
  const getClassName = ({ isActive }) =>
    [
      baseClass,
      isActive
        ? 'border-slate-900 bg-slate-900 text-white shadow-sm'
        : 'border-slate-200 bg-white text-slate-700 hover:border-emerald-200 hover:text-emerald-700'
    ].join(' ');

  return (
    <div className="flex flex-wrap gap-2">
      {isSuperAdmin ? (
        <>
          <NavLink to="/admin/revenue" className={getClassName}>
            Monthly Report
          </NavLink>
          <NavLink to="/admin/dashboard" className={getClassName}>
            Revenue Dashboard
          </NavLink>
          <NavLink to="/transmittal-records" className={getClassName}>
            Records
          </NavLink>
          <NavLink to="/staff" className={getClassName}>
            Collector Staff
          </NavLink>
        </>
      ) : isAdmin ? (
        <>
          <NavLink to="/admin/revenue" className={getClassName}>
            Monthly Report
          </NavLink>
          <NavLink to="/admin/dashboard" className={getClassName}>
            Revenue Dashboard
          </NavLink>
        </>
      ) : null}
      {!isSuperAdmin && isMainEncoder ? (
        <NavLink to="/staff" className={getClassName}>
          Collector Staff
        </NavLink>
      ) : null}
    </div>
  );
}

export default AdminSectionTabs;
