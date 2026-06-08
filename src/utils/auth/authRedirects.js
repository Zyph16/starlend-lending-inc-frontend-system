export function getDefaultRedirectPath(roleName) {
  if (roleName === 'admin' || roleName === 'super_admin') {
    return '/admin/dashboard';
  }

  if (roleName === 'delinquent_encoder') {
    return '/delinquent';
  }

  return '/transmittal';
}

export function resolvePostLoginRedirect({ roleName, requestedPathname }) {
  const normalizedRequestedPathname = String(requestedPathname || '').trim();

  if (normalizedRequestedPathname) {
    return normalizedRequestedPathname;
  }

  return getDefaultRedirectPath(roleName);
}
