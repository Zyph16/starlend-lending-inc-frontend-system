import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuthSession } from '../../context/AuthContext';

function RequireAccountsAccess() {
  const location = useLocation();
  const { canAccessAccounts, loading } = useAuthSession();

  if (loading) {
    return <div className="min-h-screen bg-transparent" />;
  }

  if (!canAccessAccounts) {
    return <Navigate to="/" replace state={{ from: location }} />;
  }

  return <Outlet />;
}

export default RequireAccountsAccess;
