import { Navigate } from 'react-router-dom';
import { useAuthSession } from '../../context/AuthContext';
import { getDefaultRedirectPath } from '../../utils/auth/authRedirects';

function HomeEntryPage() {
  const { authSession, loading } = useAuthSession();

  if (loading) {
    return null;
  }

  return <Navigate to={getDefaultRedirectPath(authSession?.roleName)} replace />;
}

export default HomeEntryPage;
