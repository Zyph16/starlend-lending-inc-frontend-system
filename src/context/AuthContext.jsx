import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { fetchCurrentSession, fetchSetupStatus, logoutAccount } from '../services/api';

const AuthContext = createContext(null);

function normalizeAuthAccount(account) {
  if (!account) {
    return null;
  }

  return {
    userId: account.userId,
    username: account.username,
    fullName: account.fullName,
    roleName: String(account.roleName || '').trim().toLowerCase(),
    status: account.status,
    isAuthenticated: true
  };
}

export function AuthProvider({ children }) {
  const [authSession, setAuthSession] = useState(null);
  const [setupStatus, setSetupStatus] = useState({
    setupComplete: true,
    completedAt: '',
    loginAccountCount: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isCancelled = false;

    async function loadSession() {
      try {
        const setupResponse = await fetchSetupStatus();

        if (!isCancelled) {
          setSetupStatus(setupResponse.data || {
            setupComplete: true,
            completedAt: '',
            loginAccountCount: 0
          });
        }

        if (!setupResponse?.data?.setupComplete) {
          if (!isCancelled) {
            setAuthSession(null);
          }

          return;
        }

        const response = await fetchCurrentSession();

        if (!isCancelled) {
          setAuthSession(normalizeAuthAccount(response.data));
        }
      } catch (error) {
        if (!isCancelled) {
          if (error?.statusCode !== 401) {
            console.error('Failed to restore session.', error);
          }

          setAuthSession(null);
        }
      } finally {
        if (!isCancelled) {
          setLoading(false);
        }
      }
    }

    loadSession();

    return () => {
      isCancelled = true;
    };
  }, []);

  const value = useMemo(
    () => ({
      authSession,
      setupStatus,
      loading,
      setupComplete: Boolean(setupStatus?.setupComplete),
      isAuthenticated: Boolean(authSession),
      isSuperAdmin: authSession?.roleName === 'super_admin',
      isAdmin:
        authSession?.roleName === 'admin' || authSession?.roleName === 'super_admin',
      isMainEncoder:
        authSession?.roleName === 'main_encoder' ||
        authSession?.roleName === 'super_admin',
      isDelinquentEncoder: authSession?.roleName === 'delinquent_encoder',
      canAccessAccounts:
        authSession?.roleName === 'main_encoder' ||
        authSession?.roleName === 'super_admin',
      signIn(account) {
        setAuthSession(normalizeAuthAccount(account));
      },
      setSetupStatus,
      async signOut() {
        try {
          await logoutAccount();
        } catch (error) {
          if (error?.statusCode !== 401) {
            throw error;
          }
        } finally {
          setAuthSession(null);
        }
      }
    }),
    [authSession, loading, setupStatus]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuthSession() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuthSession must be used within an AuthProvider.');
  }

  return context;
}
