import type { ImagingResult } from "../imaging/types";

export type Role = "user" | "doctor" | "admin";
export type Lang = "en" | "ar";
export type RequestStatus = "pending" | "approved" | "declined";
export type ReviewStatus = "not_required" | "pending" | "accurate" | "needs_changes";

export interface User {
  id: number;
  email: string;
  name: string;
  role: Role;
  status: "active" | "disabled";
  language: Lang;
  created_at: string;
}

export interface SessionInfo {
  user: User;
  csrf_token: string;
  doctor_request: RequestStatus | null;
}

export interface SiteSettings {
  site_name: string;
  default_language: Lang;
  model_provider: string;
  model_connected: boolean;
}

export interface PublicContent {
  slug: string;
  title_en: string;
  title_ar: string;
  body_en: string;
  body_ar: string;
  references: string[];
  is_medical: boolean;
  published_at: string | null;
}

export interface ManagedContent extends PublicContent {
  id: number;
  status: "draft" | "published";
  review_status: ReviewStatus;
  review_comment: string;
  author_id: number | null;
  last_edited_by: number | null;
  reviewed_by: number | null;
  reviewed_at: string | null;
  updated_at: string;
}

export interface ContentDraft {
  slug: string;
  title_en: string;
  title_ar: string;
  body_en: string;
  body_ar: string;
  references: string[];
  is_medical: boolean;
}

/** What a saved run keeps. Runs saved by earlier versions may have another kind and are not shown. */
export interface RunResult {
  kind: "imaging" | "simulation";
  imaging?: ImagingResult;
  model_version: string;
}

export interface RunParams {
  scenario: string;
  seed: number;
}

export interface RunListItem {
  id: number;
  name: string;
  scenario: string;
  seed: number;
  created_at: string;
  result_json: RunResult;
}

export interface RunDetail {
  id: number;
  name: string;
  scenario: string;
  seed: number;
  parameters: RunParams;
  result: RunResult;
  created_at: string;
  owner_name: string;
  owner_email: string | null;
  is_owner: boolean;
}

export interface Doctor {
  id: number;
  name: string;
}

export interface ShareInfo {
  doctor_id: number;
  doctor_name: string;
  created_at: string;
}

export interface SharedRun {
  run_id: number;
  name: string;
  scenario: string;
  owner_name: string;
  shared_at: string;
}

export interface StaffRun {
  run_id: number;
  name: string;
  scenario: string;
  created_at: string;
  owner_id: number;
  owner_name: string;
  owner_email: string;
  kind: string;
  cancer_type: string | null;
  grade: string | null;
  stage: string | null;
}

export interface RunComment {
  id: number;
  author_name: string;
  body: string;
  created_at: string;
}

export interface DoctorRequest {
  id: number;
  user_id: number;
  status: RequestStatus;
  note: string;
  created_at: string;
  decided_at: string | null;
}

export interface DoctorRequestAdmin extends DoctorRequest {
  user_name: string;
  user_email: string;
}

export interface AuditEntry {
  id: number;
  actor_email: string;
  action: string;
  target_type: string;
  target_id: string;
  detail: string;
  result: string;
  created_at: string;
}

export interface SecurityEntry {
  id: number;
  event: string;
  user_id: number | null;
  email_attempted: string;
  ip: string;
  path: string;
  detail: string;
  created_at: string;
}
