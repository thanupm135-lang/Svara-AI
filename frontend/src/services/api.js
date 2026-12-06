const API_BASE_URL = 'http://127.0.0.1:8001';

export function extractApiError(err, fallbackMessage) {
  if (err?.response?.data?.detail) {
    if (typeof err.response.data.detail === 'string') {
      return err.response.data.detail;
    }
    if (Array.isArray(err.response.data.detail)) {
      return err.response.data.detail.map((e) => e.msg || e.message).join(', ');
    }
  }
  if (err?.message) {
    return err.message;
  }
  return fallbackMessage || 'An unexpected error occurred while communicating with the server.';
}

export async function analyzeComplaint(data) {
  let response = await fetch(`${API_BASE_URL}/api/triage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  }).catch(() => null);

  if (!response || !response.ok) {
    response = await fetch(`${API_BASE_URL}/triage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
  }

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.detail || `Analysis failed with status ${response.status}`);
  }
  return await response.json();
}

export async function createTicket(data) {
  let response = await fetch(`${API_BASE_URL}/api/tickets`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  }).catch(() => null);

  if (!response || !response.ok) {
    response = await fetch(`${API_BASE_URL}/tickets`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
  }

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.detail || `Ticket creation failed with status ${response.status}`);
  }
  return await response.json();
}

export async function getTickets() {
  let response = await fetch(`${API_BASE_URL}/api/tickets`).catch(() => null);

  if (!response || !response.ok) {
    response = await fetch(`${API_BASE_URL}/tickets`);
  }

  if (!response.ok) {
    throw new Error(`Failed to fetch tickets (Status ${response.status})`);
  }
  return await response.json();
}

export async function getTicketByCode(ticketCode) {
  const encoded = encodeURIComponent(ticketCode);
  let response = await fetch(`${API_BASE_URL}/api/tickets/${encoded}`).catch(() => null);

  if (!response || !response.ok) {
    response = await fetch(`${API_BASE_URL}/tickets/${encoded}`);
  }

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.detail || `Ticket "${ticketCode}" not found.`);
  }
  return await response.json();
}

export const getTicket = getTicketByCode;

export async function getDashboardStats() {
  let response = await fetch(`${API_BASE_URL}/api/admin/stats`).catch(() => null);

  if (!response || !response.ok) {
    response = await fetch(`${API_BASE_URL}/admin/stats`).catch(() => null);
  }

  if (response && response.ok) {
    return await response.json();
  }

  const tickets = await getTickets();
  return {
    total: tickets.length,
    open: tickets.filter((t) => t.status === 'open').length,
    in_progress: tickets.filter((t) => t.status === 'in_progress').length,
    resolved: tickets.filter((t) => t.status === 'resolved').length,
    critical: tickets.filter((t) => t.priority === 'urgent' || t.priority === 'critical').length,
  };
}

export async function updateTicketStatus(ticketCode, status, remarks = '') {
  const encoded = encodeURIComponent(ticketCode);
  let response = await fetch(`${API_BASE_URL}/api/tickets/${encoded}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status, remarks }),
  }).catch(() => null);

  if (!response || !response.ok) {
    response = await fetch(`${API_BASE_URL}/tickets/${encoded}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, remarks }),
    });
  }

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.detail || `Failed to update status for ticket "${ticketCode}".`);
  }
  return await response.json();
}