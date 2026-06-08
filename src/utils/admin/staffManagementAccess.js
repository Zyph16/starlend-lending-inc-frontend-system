function normalizeRoleName(value) {
  return String(value || '').trim().toLowerCase();
}

export function filterAssignableRoles(roles, actorRoleName) {
  const normalizedActorRole = normalizeRoleName(actorRoleName);

  return (roles || []).filter((role) => {
    const roleName = normalizeRoleName(role?.roleName);

    if (normalizedActorRole === 'main_encoder') {
      return roleName === 'collector' || roleName === 'supervisor';
    }

    return true;
  });
}

export function canManageStaffAssignment(actor, assignment) {
  const actorRoleName = normalizeRoleName(actor?.roleName);
  const assignmentRoleName = normalizeRoleName(assignment?.roleName);

  if (actorRoleName === 'main_encoder') {
    return assignmentRoleName === 'collector' || assignmentRoleName === 'supervisor';
  }

  return false;
}
