import type { ActivityInput, EnrollmentInput, EventInput, ParticipantInput, PaymentInput, PurchaseTicketInput } from './api-types';
import type { SpeakerWithDetails } from '@/hooks/useSpeakersWithDetails';

export const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:3001/api";
export const AUTH_STORAGE_KEY = "eventure-auth";

// Helper para obter o token de autenticação
function getAuthToken(): string | null {
  try {
    return JSON.parse(localStorage.getItem(AUTH_STORAGE_KEY) || 'null')?.access_token || null;
  } catch {
    return null;
  }
}

// Helper para fazer requisições com autenticação
async function fetchWithAuth(url: string, options: RequestInit = {}) {
  const token = getAuthToken();
  
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${url}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: "Erro na requisição" }));
    throw new Error(error.error || error.message || `HTTP ${response.status}`);
  }

  return response.json();
}

// Events
export const eventsApi = {
  getAll: () => fetchWithAuth("/events"),
  getFuture: () => fetchWithAuth("/events/future"),
  getWithCelebrities: () => fetchWithAuth("/events/with-celebrities"),
  getById: (id: string) => fetchWithAuth(`/events/${id}`),
  create: (data: EventInput) => fetchWithAuth("/events", {
    method: "POST",
    body: JSON.stringify(data),
  }),
  update: (id: string, data: EventInput) => fetchWithAuth(`/events/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  }),
  delete: (id: string) => fetchWithAuth(`/events/${id}`, {
    method: "DELETE",
  }),
};

// Activities
export const activitiesApi = {
  getWithDetails: (eventId?: string) => {
    const url = eventId 
      ? `/activities/by-event/${eventId}`
      : "/activities/with-details";
    return fetchWithAuth(url);
  },
  getRanking: (limit: number = 5) => 
    fetchWithAuth(`/activities/ranking?limit=${limit}`),
  update: (id: string, data: Partial<ActivityInput>) => fetchWithAuth(`/activities/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  }),
  delete: (id: string) => fetchWithAuth(`/activities/${id}`, { method: "DELETE" }),
  create: (data: ActivityInput) => fetchWithAuth("/activities", {
    method: "POST",
    body: JSON.stringify(data),
  }),
};

// Participants
export const participantsApi = {
  getByUser: () => fetchWithAuth("/participants/by-user"),
  getByCategory: (category?: string) => {
    const url = category 
      ? `/participants/by-category?category=${category}`
      : "/participants/by-category";
    return fetchWithAuth(url);
  },
  create: (data: ParticipantInput) => fetchWithAuth("/participants", {
    method: "POST",
    body: JSON.stringify(data),
  }),
  update: (id: string, data: Partial<ParticipantInput>) => fetchWithAuth(`/participants/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  }),
};

// Enrollments
export const enrollmentsApi = {
  getMyEnrollments: () => fetchWithAuth("/enrollments/my-enrollments"),
  getWithPaymentStatus: () => fetchWithAuth("/enrollments/with-payment-status"),
  getById: (id: string) => fetchWithAuth(`/enrollments/${id}`),
  cancel: (id: string) => fetchWithAuth(`/enrollments/${id}/cancel`, { method: "POST" }),
  create: (data: EnrollmentInput) => fetchWithAuth("/enrollments", {
    method: "POST",
    body: JSON.stringify(data),
  }),
  purchaseTicket: (data: PurchaseTicketInput) => fetchWithAuth("/enrollments/purchase-ticket", {
    method: "POST",
    body: JSON.stringify(data),
  }),
};

// Tickets
export const ticketsApi = {
  getByEvent: (eventId: string) => fetchWithAuth(`/tickets/by-event/${eventId}`),
};

// Speakers
export const speakersApi = {
  create: (data: { name: string; bio?: string; speaker_type: 'especialista' | 'celebridade'; area: string }) =>
    fetchWithAuth("/speakers", { method: "POST", body: JSON.stringify(data) }),
  link: (speakerId: string, activityId: string) =>
    fetchWithAuth(`/speakers/${speakerId}/activities/${activityId}`, { method: "POST" }),
  unlink: (speakerId: string, activityId: string) =>
    fetchWithAuth(`/speakers/${speakerId}/activities/${activityId}`, { method: "DELETE" }),
  getWithDetails: (specialistsOnly = false) => fetchWithAuth(
    `/speakers/with-details${specialistsOnly ? '?type=especialista' : ''}`
  ),
  getByActivity: (activityId: string) => 
    fetchWithAuth(`/speakers/by-activity/${activityId}`) as Promise<SpeakerWithDetails[]>,
};

// Payments
export const paymentsApi = {
  create: (data: PaymentInput) => fetchWithAuth("/payments", {
    method: "POST",
    body: JSON.stringify(data),
  }),
};

// Auth
export const authApi = {
  me: (): Promise<{ role?: string }> => fetchWithAuth("/auth/me"),
};

// Evaluations
export const evaluationsApi = {
  getMine: (): Promise<{ activity_id: string; rating: number; comment: string | null }[]> =>
    fetchWithAuth("/evaluations/mine"),
  create: (data: { activity_id: string; rating: number; comment?: string }) =>
    fetchWithAuth("/evaluations", { method: "POST", body: JSON.stringify(data) }),
};

// Certificates (público)
export interface Certificate {
  code: string;
  participant_name: string;
  event_name: string;
  start_date: string;
  end_date: string;
  location: string | null;
}
export const certificatesApi = {
  getByCode: async (code: string): Promise<Certificate> => {
    const res = await fetch(`${API_BASE_URL}/certificates/${encodeURIComponent(code)}`);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || "Certificado não encontrado");
    return data;
  },
};

// Check-in (admin)
export interface CheckInResult {
  message?: string;
  error?: string;
  participant_name?: string;
  event_name?: string;
  ticket_type?: string;
  checked_in_at?: string;
}
export const checkinApi = {
  checkIn: async (code: string): Promise<{ ok: boolean; data: CheckInResult }> => {
    const token = getAuthToken();
    const res = await fetch(`${API_BASE_URL}/checkin/${encodeURIComponent(code)}`, {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok, data };
  },
};

// Admin
export interface AdminStats {
  totals: { total_enrollments: number; confirmed_enrollments: number; pending_enrollments: number; total_revenue: number; total_checkins: number };
  byEvent: { id: string; name: string; start_date: string; enrollments: number; confirmed: number; revenue: number }[];
  byTicket: { ticket_type: string; sold: number }[];
  pending: { id: string; enrollment_date: string; participant_name: string; participant_email: string; event_name: string; ticket_type: string | null; price: number | null }[];
}
export const adminApi = {
  stats: (): Promise<AdminStats> => fetchWithAuth("/admin/stats"),
  eventEnrollments: (eventId: string): Promise<Record<string, string | number | null>[]> =>
    fetchWithAuth(`/admin/events/${eventId}/enrollments`),
};
