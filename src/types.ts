export type UploadStatus =
  | "queued"
  | "uploading"
  | "completed"
  | "canceled"
  | "paused"
  | "failed";

export type ViewId = "uploader" | "releases" | "repos" | "logs" | "bandwidth" | "settings";
export type ReleaseMode = "latest" | "draft" | "prerelease";
export type UploadFilter = "all" | "active" | "finished";

export interface AuthSession {
  method: string;
  token: string;
  login: string;
}

export interface CliStatus {
  installed: boolean;
  version: string | null;
  output: string | null;
}

export interface Repo {
  full_name: string;
  name: string;
}

export interface Asset {
  id: number;
  name: string;
  size: number;
  browser_download_url: string;
}

export interface Release {
  id: number;
  tag_name: string;
  name: string;
  assets: Asset[];
  draft: boolean;
  prerelease: boolean;
  target_commitish: string;
}

export interface SavedAccount {
  Method: string;
  Login: string;
  Token: string;
  AddedAt: string;
}

export interface Settings {
  RunAtStartup: boolean;
  MinimizeToTray: boolean;
  CloseToTray: boolean;
  SpeedLimitEnabled: boolean;
  SpeedLimitKBps: number;
}

export interface HistoryEntry {
  FilePath: string;
  FileName: string;
  TagName: string;
  ReleaseTitle: string;
  Repository: string;
  FileSizeBytes: number;
  Progress: number;
  Status: number;
  ErrorMessage: string;
  FinishedAt: string;
}

export interface UploadItem {
  id: string;
  filePath: string;
  fileName: string;
  fileSizeBytes: number;
  tagName: string;
  releaseTitle: string;
  repository: string;
  progress: number;
  status: UploadStatus;
  bytesPerSecond: number;
  remainingBytes: number;
  etaSeconds: number;
  errorMessage: string;
  startedAt?: number;
  directLink: string;
  tagLink: string;
}

export interface RateLimit {
  remaining: number;
  limit: number;
  reset: number;
}

export interface FileSearchResult {
  repository: string;
  tag: string;
  fileName: string;
  sizeText: string;
  downloadUrl: string;
  tagLink: string;
}

export interface UploadProgressPayload {
  uploadId: string;
  progress: number;
  bytesPerSecond: number;
  remainingBytes: number;
  etaSeconds: number;
  cancelled: boolean;
}

export interface DeviceCodePayload {
  device_code: string;
  user_code: string;
  verification_uri: string;
  expires_in: number;
  interval: number;
  error?: string | null;
  error_description?: string | null;
}

export interface SetupFile {
  path: string;
  name: string;
  sizeText: string;
}

export interface Toast {
  id: string;
  title: string;
  message: string;
  link?: string;
}

export const STATUS_NUMBERS: Record<UploadStatus, number> = {
  queued: 0,
  uploading: 1,
  completed: 2,
  canceled: 3,
  paused: 4,
  failed: 5,
};

export const STATUS_LABEL: Record<UploadStatus, string> = {
  queued: "Queued",
  uploading: "Uploading",
  completed: "Completed",
  canceled: "Canceled",
  paused: "Paused",
  failed: "Failed",
};
