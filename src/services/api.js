const API_BASE_URL = import.meta.env?.VITE_API_URL || '/api';
const GET_NETWORK_RETRY_DELAYS_MS = [150, 500];

function delay(milliseconds) {
  return new Promise((resolve) => {
    setTimeout(resolve, milliseconds);
  });
}

function buildHeaders(headers = {}, hasJsonBody = false) {
  const normalizedHeaders = {
    ...headers
  };

  if (hasJsonBody && !normalizedHeaders['Content-Type']) {
    normalizedHeaders['Content-Type'] = 'application/json';
  }

  return normalizedHeaders;
}

async function parseJson(response, fallbackMessage) {
  const rawBody = await response.text();
  let data = {};

  if (rawBody.trim()) {
    try {
      data = JSON.parse(rawBody);
    } catch {
      const error = new Error(
        response.ok ? 'The server returned an unreadable response.' : fallbackMessage
      );
      error.statusCode = response.status;
      error.payload = rawBody;
      throw error;
    }
  }

  if (!response.ok) {
    const error = new Error(
      data.message || fallbackMessage || 'The server returned an empty response.'
    );
    error.statusCode = response.status;
    error.payload = data;
    throw error;
  }

  if (!rawBody.trim()) {
    return {
      success: true
    };
  }

  return data;
}

async function apiFetch(url, options = {}) {
  const hasJsonBody = typeof options.body === 'string';

  return fetch(url, {
    credentials: 'include',
    ...options,
    headers: buildHeaders(options.headers, hasJsonBody)
  });
}

function isSafeGetRequest(options = {}) {
  return String(options.method || 'GET').trim().toUpperCase() === 'GET';
}

function isNetworkFetchError(error) {
  return error instanceof TypeError && /fetch/i.test(error.message || '');
}

async function requestJson(url, fallbackMessage, options = {}) {
  const shouldRetryNetworkFailure = isSafeGetRequest(options);
  const maxAttempts = shouldRetryNetworkFailure
    ? GET_NETWORK_RETRY_DELAYS_MS.length + 1
    : 1;

  for (let attemptIndex = 0; attemptIndex < maxAttempts; attemptIndex += 1) {
    try {
      const response = await apiFetch(url, options);
      return await parseJson(response, fallbackMessage);
    } catch (error) {
      const isLastAttempt = attemptIndex >= maxAttempts - 1;

      if (
        isLastAttempt ||
        !shouldRetryNetworkFailure ||
        !isNetworkFetchError(error)
      ) {
        throw error;
      }

      await delay(GET_NETWORK_RETRY_DELAYS_MS[attemptIndex]);
    }
  }

  throw new Error(fallbackMessage || 'The request could not be completed.');
}

function buildJsonRequestOptions(method, payload) {
  return {
    method,
    body: JSON.stringify(payload)
  };
}

export async function fetchHealthStatus() {
  const response = await apiFetch(`${API_BASE_URL}/health`);

  if (!response.ok) {
    throw new Error('Failed to fetch health status');
  }

  return response.json();
}

export async function fetchSetupStatus() {
  return requestJson(`${API_BASE_URL}/setup/status`, 'Failed to fetch setup status');
}

export async function completeFirstRunSetup(payload) {
  return requestJson(
    `${API_BASE_URL}/setup/bootstrap`,
    'Failed to complete first-run setup',
    buildJsonRequestOptions('POST', payload)
  );
}

export async function fetchTransmittals() {
  return requestJson(`${API_BASE_URL}/transmittals`, 'Failed to fetch transmittals');
}

export async function fetchStatementOfClientsPayment(id) {
  return requestJson(
    `${API_BASE_URL}/transmittals/${id}/statement`,
    'Failed to fetch statement of client payment'
  );
}

export async function createStatementSheet(id, payload) {
  return requestJson(
    `${API_BASE_URL}/transmittals/${id}/statement-sheets`,
    'Failed to create statement sheet',
    buildJsonRequestOptions('POST', payload)
  );
}

export async function updateStatementSheet(id, loanStatementId, payload) {
  return requestJson(
    `${API_BASE_URL}/transmittals/${id}/statement-sheets/${loanStatementId}`,
    'Failed to update statement sheet',
    buildJsonRequestOptions('PATCH', payload)
  );
}

export async function activateStatementSheet(id, loanStatementId) {
  return requestJson(
    `${API_BASE_URL}/transmittals/${id}/statement-sheets/${loanStatementId}/activate`,
    'Failed to set statement sheet as active',
    {
      method: 'PATCH'
    }
  );
}

export async function deleteStatementSheet(id, loanStatementId) {
  return requestJson(
    `${API_BASE_URL}/transmittals/${id}/statement-sheets/${loanStatementId}`,
    'Failed to delete statement sheet',
    {
      method: 'DELETE'
    }
  );
}

export async function fetchRevenueEntries() {
  return requestJson(
    `${API_BASE_URL}/transmittals/revenue-entries`,
    'Failed to fetch revenue entries'
  );
}

export async function fetchRevenueSummary() {
  return requestJson(
    `${API_BASE_URL}/transmittals/revenue-summary`,
    'Failed to fetch revenue summary'
  );
}

export async function fetchCollectorRevenueSummary() {
  return requestJson(
    `${API_BASE_URL}/transmittals/collector-revenue-summary`,
    'Failed to fetch collector revenue summary'
  );
}

export async function fetchCollectorRevenueDetails(params = {}) {
  const url = new URL(
    `${API_BASE_URL}/transmittals/collector-revenue-details`,
    window.location.origin
  );

  if (params.collector) {
    url.searchParams.set('collector', params.collector);
  }

  if (params.paymentDate) {
    url.searchParams.set('paymentDate', params.paymentDate);
  }

  return requestJson(url.toString(), 'Failed to fetch collector revenue details');
}

export async function createTransmittal(payload) {
  return requestJson(
    `${API_BASE_URL}/transmittals`,
    'Failed to save transmittal',
    buildJsonRequestOptions('POST', payload)
  );
}

export async function updateTransmittal(id, payload) {
  return requestJson(
    `${API_BASE_URL}/transmittals/${id}`,
    'Failed to update transmittal',
    buildJsonRequestOptions('PUT', payload)
  );
}

export async function replaceCollectorAssignments(payload) {
  return requestJson(
    `${API_BASE_URL}/transmittals/replace-collector`,
    'Failed to replace collector assignments',
    buildJsonRequestOptions('POST', payload)
  );
}

export async function fetchNorthernSamarCities() {
  return requestJson(
    `${API_BASE_URL}/addresses/northern-samar/cities`,
    'Failed to fetch Northern Samar cities'
  );
}

export async function fetchNorthernSamarBarangays(citymunCode) {
  const url = new URL(
    `${API_BASE_URL}/addresses/northern-samar/barangays`,
    window.location.origin
  );

  if (citymunCode) {
    url.searchParams.set('citymunCode', citymunCode);
  }

  return requestJson(url.toString(), 'Failed to fetch Northern Samar barangays');
}

export async function fetchRoles() {
  return requestJson(`${API_BASE_URL}/staff/roles`, 'Failed to fetch roles');
}

export async function loginAccount(payload) {
  return requestJson(
    `${API_BASE_URL}/staff/login`,
    'Failed to login',
    buildJsonRequestOptions('POST', payload)
  );
}

export async function logoutAccount() {
  return requestJson(`${API_BASE_URL}/staff/logout`, 'Failed to logout', {
    method: 'POST'
  });
}

export async function fetchCurrentSession() {
  return requestJson(`${API_BASE_URL}/staff/session`, 'Failed to fetch session');
}

export async function fetchDelinquentTasks() {
  return requestJson(
    `${API_BASE_URL}/delinquent-tasks`,
    'Failed to fetch delinquent tasks'
  );
}

export async function fetchDelinquentTask(taskId) {
  return requestJson(
    `${API_BASE_URL}/delinquent-tasks/${taskId}`,
    'Failed to fetch delinquent task'
  );
}

export async function completeDelinquentTask(taskId, payload) {
  return requestJson(
    `${API_BASE_URL}/delinquent-tasks/${taskId}/complete`,
    'Failed to save delinquent task',
    buildJsonRequestOptions('PATCH', payload)
  );
}

export async function fetchRoleAssignments() {
  return requestJson(
    `${API_BASE_URL}/staff/assignments`,
    'Failed to fetch role assignments'
  );
}

export async function createRoleAssignment(payload) {
  return requestJson(
    `${API_BASE_URL}/staff/assignments`,
    'Failed to create role assignment',
    buildJsonRequestOptions('POST', payload)
  );
}

export async function updateRoleAssignmentStatus(userId, payload) {
  return requestJson(
    `${API_BASE_URL}/staff/assignments/${userId}/status`,
    'Failed to update staff status',
    buildJsonRequestOptions('PATCH', payload)
  );
}

export async function terminateRoleAssignment(userId) {
  return requestJson(
    `${API_BASE_URL}/staff/assignments/${userId}/terminate`,
    'Failed to terminate staff',
    {
      method: 'POST'
    }
  );
}

export async function fetchCollectors() {
  return requestJson(`${API_BASE_URL}/staff/collectors`, 'Failed to fetch collectors');
}

export async function fetchMonthlyExpenses(params = {}) {
  const url = new URL(`${API_BASE_URL}/monthly-expenses`, window.location.origin);

  if (params.year) {
    url.searchParams.set('year', params.year);
  }

  if (params.month) {
    url.searchParams.set('month', params.month);
  }

  return requestJson(url.toString(), 'Failed to fetch monthly expenses');
}

export async function createExpenseCategory(payload) {
  return requestJson(
    `${API_BASE_URL}/monthly-expenses/categories`,
    'Failed to create expense category',
    buildJsonRequestOptions('POST', payload)
  );
}

export async function deleteExpenseCategory(categoryId) {
  return requestJson(
    `${API_BASE_URL}/monthly-expenses/categories/${categoryId}`,
    'Failed to delete expense category',
    {
      method: 'DELETE'
    }
  );
}

export async function saveMonthlyReportEntries(payload) {
  return requestJson(
    `${API_BASE_URL}/monthly-expenses/report-entries`,
    'Failed to save monthly revenue expense entries',
    buildJsonRequestOptions('PUT', payload)
  );
}

export async function saveMonthlyManualSections(payload) {
  return requestJson(
    `${API_BASE_URL}/monthly-expenses/manual-sections`,
    'Failed to save monthly manual sections',
    buildJsonRequestOptions('PUT', payload)
  );
}
