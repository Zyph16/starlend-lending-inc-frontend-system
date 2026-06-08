const knownBackDestinations = {
  '/transmittal': {
    path: '/transmittal',
    label: 'Back to Transmittal',
    actionLabel: 'Back to Transmittal',
    destinationName: 'Transmittal'
  },
  '/transmittal-records': {
    path: '/transmittal-records',
    label: 'Back to Records',
    actionLabel: 'Back to Records',
    destinationName: 'Records'
  }
};

const delinquentBackDestination = {
  path: '/delinquent',
  label: 'Back to Queue',
  actionLabel: 'Back to Queue',
  destinationName: 'Queue'
};

export function resolveBackNavigation({
  sourcePath = '',
  fallbackPath = '',
  specialMode = ''
} = {}) {
  if (String(specialMode || '').trim().toLowerCase() === 'delinquent') {
    return delinquentBackDestination;
  }

  const normalizedSourcePath = String(sourcePath || '').trim();

  if (knownBackDestinations[normalizedSourcePath]) {
    return knownBackDestinations[normalizedSourcePath];
  }

  return {
    path: String(fallbackPath || '').trim(),
    label: 'Back',
    actionLabel: 'Back',
    destinationName: ''
  };
}

export function describeBackDestination(options = {}) {
  const navigation = resolveBackNavigation(options);

  return navigation.destinationName ? `Go back to ${navigation.destinationName}.` : 'Go back.';
}

export function describeStatementReturnAction(options = {}) {
  const navigation = resolveBackNavigation(options);

  if (String(options.specialMode || '').trim().toLowerCase() === 'delinquent') {
    return 'Please go back to Queue and open another borrower.';
  }

  return navigation.destinationName
    ? `Please open the statement again from ${navigation.destinationName}.`
    : 'Please go back and open the statement again.';
}
