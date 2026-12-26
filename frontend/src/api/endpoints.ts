import { http } from "./client";
import type {
  AuditEntry,
  ContentDraft,
  Doctor,
  DoctorRequest,
  DoctorRequestAdmin,
  Lang,
  ManagedContent,
  PublicContent,
  RequestStatus,
  Role,
  RunComment,
  RunDetail,
  RunListItem,
  RunParams,
  RunResult,
  SecurityEntry,
  SessionInfo,
  ShareInfo,
  SharedRun,
  StaffRun,
  SiteSettings,
  User,
} from "./types";

export const authApi = {
  me: () => http.get<SessionInfo>("/api/auth/me"),
  login: (email: string, password: string) =>
    http.post<SessionInfo>("/api/auth/login", { email, password }),
  register: (email: string, name: string, password: string, language: Lang) =>
    http.post<SessionInfo>("/api/auth/register", { email, name, password, language }),
  logout: () => http.post<void>("/api/auth/logout"),
  resetPassword: (token: string, newPassword: string) =>
    http.post<void>("/api/auth/reset-password", { token, new_password: newPassword }),
};

export const profileApi = {
  update: (patch: { name?: string; language?: Lang }) => http.patch<User>("/api/profile", patch),
  changePassword: (current: string, next: string) =>
    http.post<void>("/api/profile/password", { current_password: current, new_password: next }),
  deleteAccount: (password: string) => http.post<void>("/api/profile/delete-account", { password }),
  requestDoctor: (note: string) => http.post<DoctorRequest>("/api/doctor-requests", { note }),
  myRequests: () => http.get<DoctorRequest[]>("/api/doctor-requests/mine"),
};

export const runsApi = {
  prepare: (options: { scenario: string }) =>
    http.post<RunParams>("/api/simulations/prepare", options),
  save: (name: string, parameters: RunParams, result: RunResult) =>
    http.post<RunDetail>("/api/runs", { name, parameters, result }),
  list: () => http.get<RunListItem[]>("/api/runs"),
  get: (id: number) => http.get<RunDetail>(`/api/runs/${id}`),
  rename: (id: number, name: string) => http.patch<RunDetail>(`/api/runs/${id}`, { name }),
  remove: (id: number) => http.delete<void>(`/api/runs/${id}`),
  doctors: () => http.get<Doctor[]>("/api/doctors"),
  shares: (id: number) => http.get<ShareInfo[]>(`/api/runs/${id}/shares`),
  share: (id: number, doctorId: number) =>
    http.post<ShareInfo>(`/api/runs/${id}/shares`, { doctor_id: doctorId }),
  revoke: (id: number, doctorId: number) => http.delete<void>(`/api/runs/${id}/shares/${doctorId}`),
  sharedWithMe: () => http.get<SharedRun[]>("/api/shared-with-me"),
  staffList: () => http.get<StaffRun[]>("/api/staff/runs"),
  comments: (id: number) => http.get<RunComment[]>(`/api/runs/${id}/comments`),
  comment: (id: number, body: string) => http.post<RunComment>(`/api/runs/${id}/comments`, { body }),
};

export const contentApi = {
  published: () => http.get<PublicContent[]>("/api/content"),
  bySlug: (slug: string) => http.get<PublicContent>(`/api/content/${slug}`),
  managed: () => http.get<ManagedContent[]>("/api/manage/content"),
  one: (id: number) => http.get<ManagedContent>(`/api/manage/content/${id}`),
  create: (draft: ContentDraft) => http.post<ManagedContent>("/api/manage/content", draft),
  edit: (id: number, patch: Partial<ContentDraft>) =>
    http.patch<ManagedContent>(`/api/manage/content/${id}`, patch),
  review: (id: number, accurate: boolean, comment: string) =>
    http.post<ManagedContent>(`/api/manage/content/${id}/review`, { accurate, comment }),
  publish: (id: number) => http.post<ManagedContent>(`/api/manage/content/${id}/publish`),
  unpublish: (id: number) => http.post<ManagedContent>(`/api/manage/content/${id}/unpublish`),
  remove: (id: number) => http.delete<void>(`/api/manage/content/${id}`),
};

export const adminApi = {
  users: (q: string) => http.get<User[]>(`/api/admin/users?q=${encodeURIComponent(q)}`),
  setStatus: (id: number, status: "active" | "disabled") =>
    http.put<User>(`/api/admin/users/${id}/status`, { status }),
  setRole: (id: number, role: Role) => http.put<User>(`/api/admin/users/${id}/role`, { role }),
  resetAccess: (id: number) =>
    http.post<{ reset_token: string; expires_at: string }>(`/api/admin/users/${id}/reset-access`),
  remove: (id: number) => http.delete<void>(`/api/admin/users/${id}`),
  requests: (status?: RequestStatus) =>
    http.get<DoctorRequestAdmin[]>(`/api/admin/doctor-requests${status ? `?status=${status}` : ""}`),
  decide: (id: number, approve: boolean) =>
    http.post<DoctorRequestAdmin>(`/api/admin/doctor-requests/${id}/decision`, { approve }),
  audit: (action: string) =>
    http.get<AuditEntry[]>(`/api/admin/audit?action=${encodeURIComponent(action)}`),
  security: (event: string) =>
    http.get<SecurityEntry[]>(`/api/admin/security?event=${encodeURIComponent(event)}`),
  saveSettings: (siteName: string, defaultLanguage: Lang) =>
    http.put<SiteSettings>("/api/admin/settings", {
      site_name: siteName,
      default_language: defaultLanguage,
    }),
};

export const metaApi = {
  settings: () => http.get<SiteSettings>("/api/settings"),
};
