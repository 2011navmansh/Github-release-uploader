import { Channel, invoke } from "@tauri-apps/api/core";
import type {
  Asset,
  AuthSession,
  CliStatus,
  FileSearchResult,
  HistoryEntry,
  RateLimit,
  Release,
  Repo,
  SavedAccount,
  Settings,
  UploadProgressPayload,
} from "../types";

export const api = {
  checkGhCli: () => invoke<CliStatus>("check_gh_cli"),
  installGhCli: () => invoke<CliStatus>("install_gh_cli"),
  loginWithToken: (token: string) =>
    invoke<AuthSession>("login_with_token", { token }),
  startDeviceLogin: (clientId: string) =>
    invoke<AuthSession>("start_device_login", { clientId }),
  cancelSignIn: () => invoke<void>("cancel_sign_in"),

  listRepositories: (token: string) =>
    invoke<Repo[]>("list_repositories", { token }),
  addRepository: (token: string, fullName: string) =>
    invoke<Repo>("add_repository", { token, fullName }),
  createRepository: (token: string, name: string) =>
    invoke<Repo>("create_repository", { token, name }),
  listReleases: (token: string, repository: string) =>
    invoke<Release[]>("list_releases", { token, repository }),
  ensureRelease: (
    token: string,
    repository: string,
    tag: string,
    title: string,
    branch: string,
    mode: string,
  ) =>
    invoke<Release>("ensure_release", {
      token,
      repository,
      tag,
      title,
      branch,
      mode,
    }),
  updateRelease: (
    token: string,
    repository: string,
    releaseId: number,
    name: string,
  ) => invoke<Release>("update_release", { token, repository, releaseId, name }),
  deleteRelease: (token: string, repository: string, releaseId: number) =>
    invoke<void>("delete_release", { token, repository, releaseId }),
  deleteAsset: (token: string, repository: string, assetId: number) =>
    invoke<void>("delete_asset", { token, repository, assetId }),

  searchFiles: (token: string, query: string) =>
    invoke<FileSearchResult[]>("search_files", { token, query }),
  getRateLimit: (token: string) =>
    invoke<RateLimit>("get_rate_limit", { token }),

  uploadAsset: (params: {
    uploadId: string;
    token: string;
    repository: string;
    releaseId: number;
    filePath: string;
    fileName: string;
    channel: Channel<UploadProgressPayload>;
  }) =>
    invoke<number>("upload_asset", {
      uploadId: params.uploadId,
      token: params.token,
      repository: params.repository,
      releaseId: params.releaseId,
      filePath: params.filePath,
      fileName: params.fileName,
      channel: params.channel,
    }),
  cancelUpload: (uploadId: string) =>
    invoke<void>("cancel_upload", { uploadId }),
  generateChecksum: (filePath: string) =>
    invoke<[string, string]>("generate_checksum", { filePath }),
  fileInfo: (path: string) => invoke<[string, number]>("file_info", { path }),

  getSettings: () => invoke<Settings>("get_settings"),
  saveSettings: (settings: Settings) =>
    invoke<void>("save_settings", { settings }),
  getAccounts: () => invoke<SavedAccount[]>("get_accounts"),
  addAccount: (method: string, login: string, token: string) =>
    invoke<SavedAccount[]>("add_account", { method, login, token }),
  removeAccount: (token: string) =>
    invoke<SavedAccount[]>("remove_account", { token }),
  getHistory: () => invoke<HistoryEntry[]>("get_history"),
  recordHistory: (entry: HistoryEntry) =>
    invoke<HistoryEntry[]>("record_history", { entry }),
  removeHistory: (
    filePath: string,
    tagName: string,
    releaseTitle: string,
  ) =>
    invoke<HistoryEntry[]>("remove_history", {
      filePath,
      tagName,
      releaseTitle,
    }),
  clearHistory: () => invoke<HistoryEntry[]>("clear_history"),
  getClientId: () => invoke<string>("get_client_id"),
  setClientId: (clientId: string) =>
    invoke<string>("set_client_id", { clientId }),
};

export function progressChannel(): Channel<UploadProgressPayload> {
  return new Channel<UploadProgressPayload>();
}

export type { Asset };
