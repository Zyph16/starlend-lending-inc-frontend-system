import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuthSession } from '../../context/AuthContext';

function RequireRecordsAccess() {
  const location = useLocation();
  const { isAdmin, isMainEncoder, isDelinquentEncoder, loading } = useAuthSession();

  if (loading) {
    return <div className="min-h-screen bg-transparent" />;
  }

  if (!isAdmin && !isMainEncoder && !isDelinquentEncoder) {
    return <Navigate to="/" replace state={{ from: location }} />;
  }

  return <Outlet />;
}

export default RequireRecordsAccess;
