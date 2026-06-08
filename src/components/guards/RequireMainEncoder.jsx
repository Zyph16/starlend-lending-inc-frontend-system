import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuthSession } from '../../context/AuthContext';

function RequireMainEncoder() {
  const location = useLocation();
  const { isMainEncoder, loading } = useAuthSession();

  if (loading) {
    return <div className="min-h-screen bg-transparent" />;
  }

  if (!isMainEncoder) {
    return <Navigate to="/" replace state={{ from: location }} />;
  }

  return <Outlet />;
}

export default RequireMainEncoder;
