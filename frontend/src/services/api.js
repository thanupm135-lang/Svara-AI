import axios from 'axios';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8001';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 20000,
  headers: {
    'Content-Type': 'application/json',
  },
});

export function extractApiError(error, fallback = 'An unexpected error occurred.') {
  if (axios.isAxiosError(error)) {
    if (error.response?.data?.detail) {
      const detail = error.response.data.detail;
      if (typeof detail === 'string') return detail;
      if (Array.isArray(detail) && detail.length > 0) {
        return detail.map((item) => item.msg || JSON.stringify(item)).join(' ');
      }
    }
    if (error.code === 'ECONNABORTED') {
      return 'The request timed out. Please try again.';
    }
    if (!error.response) {
      return `Cannot reach the SVARA-AI backend at ${API_BASE_URL}. Ensure the FastAPI server is running.`;
    }
  }
  return error?.message || fallback;
}

export async function checkHealth() {
  // Corrected path from /api/health to /health
  const { data } = await apiClient.get('/health');
  return data;
}

export async function analyzeComplaint({ text, source_language }) {
  // Corrected path to /api/analyze and mapped payload keys to match FastAPI expectations
  const { data } = await apiClient.post('/api/analyze', {
    transcript: text,
    language: source_language || 'hi',
  });
  return data;
}

export async function createTicket(payload) {
  const { data } = await apiClient.post('/api/tickets', payload);
  return data;
}

export async function listTickets(filters = {}) {
  const params = {};
  if (filters.search) params.search = filters.search;
  if (filters.category) params.category = filters.category;
  if (filters.priority) params.priority = filters.priority;
  if (filters.status) params.status = filters.status;
  if (filters.department) params.department = filters.department;

  const { data } = await apiClient.get('/api/tickets', { params });
  return data;
}

export async function getTicket(ticketCode) {
  const cleaned = encodeURIComponent(ticketCode.trim());
  const { data } = await apiClient.get(`/api/tickets/${cleaned}`);
  return data;
}

export async function updateTicketStatus(ticketCode, payload) {
  const cleaned = encodeURIComponent(ticketCode.trim());
  const { data } = await apiClient.patch(`/api/tickets/${cleaned}`, payload);
  return data;
}

export async function getDashboardStats() {
  const { data } = await apiClient.get('/api/spikes');
  return data;
}

export async function getDepartments() {
  const { data } = await apiClient.get('/api/tickets');
  return data;
}

export default apiClient;