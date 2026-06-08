import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuthSession } from '../../context/AuthContext';

function RequireAuth() {
  const location = useLocation();
  const { isAuthenticated, loading, setupComplete } = useAuthSession();

  if (loading) {
    return <div className="min-h-screen bg-transparent" />;
  }

  if (!setupComplete) {
    return <Navigate to="/setup" replace />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return <Outlet />;
}

export default RequireAuth;
