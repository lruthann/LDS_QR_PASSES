import type { User, PassRequest } from "@shared/schema";

async function throwIfResNotOk(res: Response) {
  if (!res.ok) {
    const text = (await res.text()) || res.statusText;
    throw new Error(`${res.status}: ${text}`);
  }
}

async function apiRequest<T = any>(
  url: string,
  options?: RequestInit
): Promise<T> {
  const res = await fetch(url, {
    ...options,
    credentials: "include",
    headers: {
      ...options?.headers,
      ...(options?.body ? { "Content-Type": "application/json" } : {}),
    },
  });

  await throwIfResNotOk(res);
  
  if (res.status === 204) {
    return undefined as T;
  }
  
  return await res.json();
}

export interface UserWithPassCount extends User {
  passesCount: number;
}

export interface PassWithQR extends PassRequest {
  qrCodeDataUrl?: string;
}

export interface Stats {
  totalPasses: number;
  activeToday: number;
  usedPasses: number;
  totalUsers: number;
}

export interface VerificationResult {
  isValid: boolean;
  message?: string;
  pass?: {
    id: string;
    carNumber: string;
    carBrand: string;
    fullName: string;
    passDate: string;
  };
}

export const api = {
  users: {
    getAll: () => apiRequest<UserWithPassCount[]>("/api/users"),
    create: (data: { fullName: string; telegramId: string; vipLodgeNumber: string; role?: string }) =>
      apiRequest<User>("/api/users", { method: "POST", body: JSON.stringify(data) }),
    delete: (id: string) => apiRequest(`/api/users/${id}`, { method: "DELETE" }),
    exportCSV: () => `/api/export/users`,
  },

  passes: {
    getAll: () => apiRequest<PassRequest[]>("/api/passes"),
    getById: (id: string) => apiRequest<PassRequest>(`/api/passes/${id}`),
    create: (data: {
      userId: string;
      fullName: string;
      carNumber: string;
      carBrand: string;
      ownerPhone: string;
      passDate: string;
    }) => apiRequest<PassWithQR>("/api/passes", { method: "POST", body: JSON.stringify(data) }),
    delete: (id: string) => apiRequest(`/api/passes/${id}`, { method: "DELETE" }),
    downloadPDF: (id: string) => `/api/passes/${id}/download`,
    exportCSV: () => `/api/export/passes`,
  },

  verification: {
    check: (qrCode: string) => apiRequest<VerificationResult>(`/api/verify/${qrCode}`),
    markAsUsed: (qrCode: string, verifiedBy?: string) =>
      apiRequest(`/api/verify/${qrCode}/use`, { method: "POST", body: JSON.stringify({ verifiedBy }) }),
  },

  stats: {
    get: () => apiRequest<Stats>("/api/stats"),
  },
};
