export function getRecordsEditPermissions(roleName) {
  const normalizedRoleName = String(roleName || '').trim().toLowerCase();
  const isAdminReadOnly = normalizedRoleName === 'admin';
  const isDelinquentEncoderReadOnly = normalizedRoleName === 'delinquent_encoder';
  const canEditRecordFields = !isAdminReadOnly && !isDelinquentEncoderReadOnly;

  return {
    isAdminReadOnly,
    canEditRecordFields,
    canEditSuperAdminFields: canEditRecordFields && normalizedRoleName === 'super_admin'
  };
}
