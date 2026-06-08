import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuthSession } from '../../context/AuthContext';

function RequireAdmin() {
  const location = useLocation();
  const { isAdmin, loading } = useAuthSession();

  if (loading) {
    return <div className="min-h-screen bg-transparent" />;
  }

  if (!isAdmin) {
    return <Navigate to="/" replace state={{ from: location }} />;
  }

  return <Outlet />;
}

export default RequireAdmin;
