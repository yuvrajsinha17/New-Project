import type { LoanApplicationInput } from "@shared/types";

const API_URL = "http://localhost:8787/api";

export type AuthResponse = {
  token: string;
  user: {
    id: string;
    fullName: string;
    email: string;
    role: "applicant" | "admin";
  };
};

async function request<T>(path: string, init?: RequestInit, token?: string): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      ...(init?.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init?.headers,
    },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: "Something went wrong." }));
    throw new Error(error.message ?? "Request failed.");
  }

  return response.json() as Promise<T>;
}

export const api = {
  login: (payload: { email: string; password: string }) =>
    request<AuthResponse>("/auth/login", { method: "POST", body: JSON.stringify(payload) }),
  signup: (payload: { fullName: string; email: string; password: string }) =>
    request<AuthResponse>("/auth/signup", { method: "POST", body: JSON.stringify(payload) }),
  me: (token: string) => request<{ user: AuthResponse["user"] }>("/auth/me", undefined, token),
  submitApplication: (payload: LoanApplicationInput, documents: File[], token: string) => {
    const formData = new FormData();
    Object.entries(payload).forEach(([key, value]) => formData.append(key, String(value)));
    documents.forEach((file) => formData.append("documents", file));

    return request<{ application: unknown }>(
      "/applications",
      { method: "POST", body: formData },
      token,
    );
  },
  myApplications: (token: string) =>
    request<{ applications: unknown[] }>("/applications/me", undefined, token),
  adminDashboard: (token: string) =>
    request<{ metrics: { totalApplications: number; approvalRate: number; pendingReview: number }; riskDistribution: { name: string; value: number }[] }>(
      "/admin/dashboard",
      undefined,
      token,
    ),
  adminApplications: (token: string) =>
    request<{ applications: unknown[] }>("/admin/applications", undefined, token),
  adminApplication: (id: string, token: string) =>
    request<{ application: unknown }>(`/admin/applications/${id}`, undefined, token),
  updateStatus: (
    id: string,
    payload: { status: string; decisionNotes?: string; requestedDocumentsNote?: string },
    token: string,
  ) =>
    request<{ application: unknown }>(
      `/admin/applications/${id}/status`,
      { method: "PATCH", body: JSON.stringify(payload) },
      token,
    ),
  sanctionLoan: (id: string, sanctionedRate: number, token: string) =>
    request<{ application: unknown }>(
      `/admin/applications/${id}/sanction`,
      { method: "PATCH", body: JSON.stringify({ sanctionedRate }) },
      token,
    ),
  calculateEmi: (payload: { principal: number; annualRate: number; tenureMonths: number }) =>
    request<{ schedule: unknown[] }>(
      "/emi/calculate",
      { method: "POST", body: JSON.stringify(payload) },
    ),
};
