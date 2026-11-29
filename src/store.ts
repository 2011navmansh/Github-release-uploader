import { create } from "zustand";
import { listen } from "@tauri-apps/api/event";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { open as openDialog } from "@tauri-apps/plugin-dialog";
import { writeText } from "@tauri-apps/plugin-clipboard-manager";
import { openUrl } from "@tauri-apps/plugin-opener";

import { api, progressChannel } from "./lib/api";
import {
  errorMessage,
  formatClock,
  formatSize,
  linkFor,
  tagLinkFor,
} from "./lib/format";
import {
  STATUS_NUMBERS,
  type AuthSession,
  type CliStatus,
  type DeviceCodePayload,
  type FileSearchResult,
  type HistoryEntry,
  type RateLimit,
  type Release,
  type ReleaseMode,
  type Repo,
  type SavedAccount,
  type Settings,
  type SetupFile,
  type Toast,
  type UploadFilter,
  type UploadItem,
  type UploadProgressPayload,
  type UploadStatus,
  type ViewId,
} from "./types";

const DEFAULT_SETTINGS: Settings = {
  RunAtStartup: false,
  MinimizeToTray: false,
  CloseToTray: false,
  SpeedLimitEnabled: false,
  SpeedLimitKBps: 1024,
};

let activeId: string | null = null;
let pendingIds: string[] = [];
let progressFrame = 0;
let pendingProgress: UploadProgressPayload | null = null;
let initialized = false;

/** Coalesces progress events into at most one React update per paint. */
function scheduleProgress(payload: UploadProgressPayload) {
  pendingProgress = payload;
  if (progressFrame) return;
  progressFrame = requestAnimationFrame(() => {
    progressFrame = 0;
    const value = pendingProgress;
    pendingProgress = null;
    if (value) useStore.getState().applyProgress(value);
  });
}

function newId(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function defaultTag(): string {
  const d = new Date();
  const pad = (n: number) => n.toString().padStart(2, "0");
  return `v${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(
    d.getUTCDate(),
  )}-${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}`;
}

function defaultTitle(): string {
  return `Release ${new Date().toISOString().slice(0, 10)}`;
}

function randomString(length: number): string {
  const alphabet = "abcdefghijklmnopqrstuvwxyz0123456789";
  let result = "";
  for (let i = 0; i < length; i += 1) {
    result += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return result;
}

function toHistoryEntry(item: UploadItem): HistoryEntry {
  return {
    FilePath: item.filePath,
    FileName: item.fileName,
    TagName: item.tagName,
    ReleaseTitle: item.releaseTitle,
    Repository: item.repository,
    FileSizeBytes: item.fileSizeBytes,
    Progress: item.progress,
    Status: STATUS_NUMBERS[item.status],
    ErrorMessage: item.errorMessage,
    FinishedAt: new Date().toISOString(),
  };
}

interface AppState {
  // Session / data
  session: AuthSession | null;
  cli: CliStatus | null;
  cliInstalling: boolean;
  repos: Repo[];
  pinnedRepos: string[];
  selectedRepo: string;
  releases: Release[];
  uploads: UploadItem[];
  history: HistoryEntry[];
  accounts: SavedAccount[];
  settings: Settings;
  clientId: string;
  searchResults: FileSearchResult[];
  searchStatus: string;
  rateLimit: RateLimit | null;

  // UI
  view: ViewId;
  filter: UploadFilter;
  theme: "dark" | "light";
  branch: string;
  releaseMode: ReleaseMode;
  quick: {
    autoPublish: boolean;
    overwriteAssets: boolean;
    sha256: boolean;
    autoCopyLink: boolean;
  };
  apiStatusOn: boolean;
  privacyMode: boolean;
  searchQuery: string;
  dragging: boolean;
  signingIn: boolean;
  loginStatus: string;
  deviceCode: DeviceCodePayload | null;
  reposLoading: boolean;
  releasesLoading: boolean;
  searching: boolean;
  rateLoading: boolean;
  editingReleaseId: number;
  setupFiles: SetupFile[] | null;
  setupTag: string;
  setupTitle: string;
  existingTags: string[];
  toasts: Toast[];

  // Actions
  initialize: () => Promise<void>;
  applyDemo: () => void;
  refreshCli: () => Promise<void>;
  installCli: () => Promise<void>;
  setView: (view: ViewId) => void;
  setSearchQuery: (query: string) => void;
  setFilter: (filter: UploadFilter) => void;
  setSelectedRepo: (repo: string) => void;
  setTheme: (theme: "dark" | "light") => void;
  setBranch: (branch: string) => void;
  setReleaseMode: (mode: ReleaseMode) => void;
  toggleQuick: (key: keyof AppState["quick"]) => void;
  setApiStatus: (on: boolean) => void;
  togglePrivacy: () => void;
  setClientId: (value: string) => Promise<void>;

  loginWithToken: (token: string) => Promise<void>;
  loginDevice: () => Promise<void>;
  cancelLogin: () => Promise<void>;
  logout: () => void;
  switchAccount: (account: SavedAccount) => Promise<void>;
  removeSavedAccount: (token: string) => Promise<void>;

  loadRepos: () => Promise<void>;
  loadReleases: (repository?: string) => Promise<void>;
  addPinnedRepo: (fullName: string) => Promise<void>;
  removePinnedRepo: (fullName: string) => void;
  createOrUpdateRelease: (tag: string, name: string) => Promise<void>;
  editRelease: (release: Release) => void;
  cancelReleaseEdit: () => void;
  deleteReleaseById: (release: Release) => Promise<void>;
  clearReleases: () => void;
  search: (query: string) => Promise<void>;
  clearSearch: () => void;

  addFilesFromPaths: (paths: string[]) => Promise<void>;
  openFilePicker: () => Promise<void>;
  enqueue: (id: string) => void;
  processQueue: () => void;
  runUpload: (id: string) => Promise<void>;
  setSetupTag: (tag: string) => void;
  setSetupTitle: (title: string) => void;
  randomTag: () => void;
  randomTitle: () => void;
  cancelSetup: () => void;
  startSetup: () => void;

  pauseUpload: (id: string) => void;
  resumeUpload: (id: string) => void;
  retryUpload: (id: string) => void;
  cancelUploadById: (id: string) => void;
  removeUpload: (id: string) => void;
  pauseAll: () => void;
  resumeAll: () => void;
  retryAll: () => void;
  clearFinished: () => void;
  clearAll: () => void;
  clearHistory: () => Promise<void>;
  applyProgress: (payload: UploadProgressPayload) => void;
  startOrResume: () => void;

  getRateLimit: () => Promise<void>;
  saveSettings: (patch: Partial<Settings>) => Promise<void>;
  copyLink: (link: string) => Promise<void>;
  openLink: (link: string) => Promise<void>;
  addToast: (title: string, message: string, link?: string) => void;
  removeToast: (id: string) => void;
}

export const useStore = create<AppState>((set, get) => ({
  session: null,
  cli: null,
  cliInstalling: false,
  repos: [],
  pinnedRepos: [],
  selectedRepo: "",
  releases: [],
  uploads: [],
  history: [],
  accounts: [],
  settings: DEFAULT_SETTINGS,
  clientId: "",
  searchResults: [],
  searchStatus: "",
  rateLimit: null,

  view: "uploader",
  filter: "all",
  theme: "dark",
  branch: "main",
  releaseMode: "latest",
  quick: {
    autoPublish: true,
    overwriteAssets: false,
    sha256: false,
    autoCopyLink: false,
  },
  apiStatusOn: true,
  privacyMode: localStorage.getItem("ru.privacy") !== "off",
  searchQuery: "",
  dragging: false,
  signingIn: false,
  loginStatus: "Choose how you want to sign in to GitHub.",
  deviceCode: null,
  reposLoading: false,
  releasesLoading: false,
  searching: false,
  rateLoading: false,
  editingReleaseId: 0,
  setupFiles: null,
  setupTag: defaultTag(),
  setupTitle: defaultTitle(),
  existingTags: [],
  toasts: [],

  async initialize() {
    if (initialized) return;
    initialized = true;

    try {
      const [settings, accounts, history, clientId, cli] = await Promise.all([
        api.getSettings(),
        api.getAccounts(),
        api.getHistory(),
        api.getClientId(),
        api.checkGhCli(),
      ]);
      const storedTheme = localStorage.getItem("ru.theme") as
        | "dark"
        | "light"
        | null;
      const storedRepos = localStorage.getItem("ru.pinnedRepos");
      const storedQuick = localStorage.getItem("ru.quick");
      set({
        settings,
        accounts,
        history,
        clientId,
        cli,
        theme: storedTheme === "light" ? "light" : "dark",
        pinnedRepos: storedRepos ? (JSON.parse(storedRepos) as string[]) : [],
        quick: storedQuick
          ? { ...get().quick, ...(JSON.parse(storedQuick) as Partial<AppState["quick"]>) }
          : get().quick,
      });
    } catch (error) {
      get().addToast("Could not load local data", errorMessage(error));
    }

    await listen<DeviceCodePayload>("device-code", (event) => {
      set({
        deviceCode: event.payload,
        loginStatus: "Enter this code on GitHub, then return here.",
      });
    });

    const window = getCurrentWindow();
    await window.onDragDropEvent((event) => {
      const payload = event.payload;
      if (payload.type === "enter" || payload.type === "over") {
        set({ dragging: true });
      } else if (payload.type === "leave") {
        set({ dragging: false });
      } else if (payload.type === "drop") {
        set({ dragging: false });
        if (!get().session) return;
        void get().addFilesFromPaths(payload.paths);
      }
    });
  },

  applyDemo() {
    const now = new Date().toISOString();
    const token = "ghp_demoToken1234567890abcdef";
    const items: UploadItem[] = [
      {
        id: "demo-1", filePath: "C:\\Downloads\\release-tools-2.0.0-x64.msi", fileName: "release-tools-2.0.0-x64.msi",
        fileSizeBytes: 48_235_520, tagName: "v2.0.0", releaseTitle: "Release 2.0.0", repository: "navmansh/release-tools",
        progress: 100, status: "completed", bytesPerSecond: 0, remainingBytes: 0, etaSeconds: 0, errorMessage: "",
        directLink: "https://github.com/navmansh/release-tools/releases/download/v2.0.0/release-tools-2.0.0-x64.msi",
        tagLink: "https://github.com/navmansh/release-tools/releases/tag/v2.0.0",
      },
      {
        id: "demo-2", filePath: "C:\\Downloads\\release-tools-2.0.0-arm64.msi", fileName: "release-tools-2.0.0-arm64.msi",
        fileSizeBytes: 45_522_944, tagName: "v2.0.0", releaseTitle: "Release 2.0.0", repository: "navmansh/release-tools",
        progress: 68, status: "uploading", bytesPerSecond: 5_240_000, remainingBytes: 14_567_213, etaSeconds: 3,
        errorMessage: "", startedAt: Date.now() - 8000,
        directLink: "https://github.com/navmansh/release-tools/releases/download/v2.0.0/release-tools-2.0.0-arm64.msi",
        tagLink: "https://github.com/navmansh/release-tools/releases/tag/v2.0.0",
      },
      {
        id: "demo-3", filePath: "C:\\Downloads\\checksums.txt", fileName: "checksums.txt",
        fileSizeBytes: 2048, tagName: "v2.0.0", releaseTitle: "Release 2.0.0", repository: "navmansh/release-tools",
        progress: 0, status: "queued", bytesPerSecond: 0, remainingBytes: 2048, etaSeconds: 0, errorMessage: "",
        directLink: "https://github.com/navmansh/release-tools/releases/download/v2.0.0/checksums.txt",
        tagLink: "https://github.com/navmansh/release-tools/releases/tag/v2.0.0",
      },
      {
        id: "demo-4", filePath: "C:\\Downloads\\desktop-app-1.9.0.exe", fileName: "desktop-app-1.9.0.exe",
        fileSizeBytes: 72_415_232, tagName: "v1.9.0", releaseTitle: "Release 1.9.0", repository: "navmansh/desktop-app",
        progress: 100, status: "failed", bytesPerSecond: 0, remainingBytes: 0, etaSeconds: 0,
        errorMessage: "GitHub returned 422: asset name already exists",
        directLink: "https://github.com/navmansh/desktop-app/releases/download/v1.9.0/desktop-app-1.9.0.exe",
        tagLink: "https://github.com/navmansh/desktop-app/releases/tag/v1.9.0",
      },
    ];
    set({
      session: { method: "token", token, login: "navmansh" },
      clientId: "demo-client-id",
      accounts: [{ Method: "token", Login: "navmansh", Token: token, AddedAt: now }],
      repos: [
        { full_name: "navmansh/release-tools", name: "release-tools" },
        { full_name: "navmansh/desktop-app", name: "desktop-app" },
      ],
      pinnedRepos: ["navmansh/release-tools", "navmansh/desktop-app"],
      selectedRepo: "navmansh/release-tools",
      releases: [
        {
          id: 101, tag_name: "v2.0.0", name: "Release 2.0.0", draft: false, prerelease: false, target_commitish: "main",
          assets: [
            { id: 1, name: "release-tools-2.0.0-x64.msi", size: 48_235_520, browser_download_url: "https://github.com/navmansh/release-tools/releases/download/v2.0.0/release-tools-2.0.0-x64.msi" },
            { id: 2, name: "release-tools-2.0.0-arm64.msi", size: 45_522_944, browser_download_url: "https://github.com/navmansh/release-tools/releases/download/v2.0.0/release-tools-2.0.0-arm64.msi" },
          ],
        },
        {
          id: 102, tag_name: "v1.9.0", name: "Release 1.9.0", draft: false, prerelease: true, target_commitish: "main",
          assets: [{ id: 3, name: "checksums.txt", size: 2048, browser_download_url: "https://github.com/navmansh/release-tools/releases/download/v1.9.0/checksums.txt" }],
        },
      ],
      uploads: items,
      history: items.slice(0, 4).map((item) => ({
        FilePath: item.filePath, FileName: item.fileName, TagName: item.tagName, ReleaseTitle: item.releaseTitle,
        Repository: item.repository, FileSizeBytes: item.fileSizeBytes, Progress: item.progress,
        Status: item.status === "completed" ? 2 : item.status === "failed" ? 5 : 1,
        ErrorMessage: item.errorMessage, FinishedAt: now,
      })),
      rateLimit: { remaining: 4231, limit: 5000, reset: Math.floor(Date.now() / 1000) + 1800 },
      privacyMode: true,
      view: "uploader",
    });
  },

  async refreshCli() {
    try {
      set({ cli: await api.checkGhCli() });
    } catch (error) {
      get().addToast("Could not check GitHub CLI", errorMessage(error));
    }
  },

  async installCli() {
    set({ cliInstalling: true });
    try {
      const cli = await api.installGhCli();
      set({ cli });
      get().addToast("GitHub CLI ready", cli.version ?? "Installed for this user");
    } catch (error) {
      get().addToast("GitHub CLI install failed", errorMessage(error));
      await get().refreshCli();
    } finally {
      set({ cliInstalling: false });
    }
  },

  setView: (view) => set({ view }),
  setSearchQuery: (query) => set({ searchQuery: query }),
  setFilter: (filter) => set({ filter }),
  setSelectedRepo: (repo) => {
    set({ selectedRepo: repo, editingReleaseId: 0 });
    if (repo) void get().loadReleases(repo);
  },
  setTheme: (theme) => {
    localStorage.setItem("ru.theme", theme);
    set({ theme });
  },
  setBranch: (branch) => set({ branch }),
  setReleaseMode: (mode) =>
    set({
      releaseMode: mode,
      quick: { ...get().quick, autoPublish: mode !== "draft" },
    }),
  toggleQuick: (key) => {
    const quick = { ...get().quick, [key]: !get().quick[key] };
    localStorage.setItem("ru.quick", JSON.stringify(quick));
    if (key === "autoPublish") {
      set({ quick, releaseMode: quick.autoPublish ? "latest" : "draft" });
    } else {
      set({ quick });
    }
  },
  setApiStatus: (on) => {
    set({ apiStatusOn: on });
    if (on) void get().getRateLimit();
  },
  togglePrivacy: () => {
    const privacyMode = !get().privacyMode;
    localStorage.setItem("ru.privacy", privacyMode ? "on" : "off");
    set({ privacyMode });
  },
  setClientId: async (value) => {
    const saved = await api.setClientId(value);
    set({ clientId: saved });
  },

  async loginWithToken(token) {
    set({ signingIn: true, loginStatus: "Checking token..." });
    try {
      const session = await api.loginWithToken(token);
      set({ accounts: await api.addAccount(session.method, session.login, session.token) });
      set({ session, loginStatus: `Signed in as ${session.login}.` });
      await get().loadRepos();
    } catch (error) {
      set({ loginStatus: `Sign-in failed: ${errorMessage(error)}` });
    } finally {
      set({ signingIn: false, deviceCode: null });
    }
  },

  async loginDevice() {
    set({ signingIn: true, deviceCode: null, loginStatus: "Requesting a device code..." });
    try {
      const session = await api.startDeviceLogin(get().clientId);
      set({ accounts: await api.addAccount(session.method, session.login, session.token) });
      set({ session, loginStatus: `Signed in as ${session.login}.` });
      await get().loadRepos();
    } catch (error) {
      set({ loginStatus: `Sign-in failed: ${errorMessage(error)}` });
    } finally {
      set({ signingIn: false, deviceCode: null });
    }
  },

  async cancelLogin() {
    await api.cancelSignIn();
    set({ loginStatus: "Sign-in cancelled. Nothing was changed." });
  },

  logout() {
    set({ session: null, releases: [], repos: [], rateLimit: null });
  },

  async switchAccount(account) {
    const session: AuthSession = {
      method: account.Method,
      token: account.Token,
      login: account.Login,
    };
    set({ session, view: "uploader" });
    await get().loadRepos();
  },

  async removeSavedAccount(token) {
    set({ accounts: await api.removeAccount(token) });
  },

  async loadRepos() {
    const token = get().session?.token;
    if (!token) return;
    set({ reposLoading: true });
    try {
      const repos = await api.listRepositories(token);
      const names = new Set([...get().pinnedRepos, ...repos.slice(0, 6).map((r) => r.full_name)]);
      const pinned = Array.from(names).slice(0, 8);
      localStorage.setItem("ru.pinnedRepos", JSON.stringify(pinned));
      set({
        repos,
        pinnedRepos: pinned,
        selectedRepo: repos[0]?.full_name ?? get().pinnedRepos[0] ?? "",
      });
      if (get().selectedRepo) await get().loadReleases(get().selectedRepo);
    } catch (error) {
      get().addToast("Could not load repositories", errorMessage(error));
    } finally {
      set({ reposLoading: false });
    }
  },

  async loadReleases(repository) {
    const token = get().session?.token;
    const repo = repository ?? get().selectedRepo;
    if (!token || !repo) return;
    set({ releasesLoading: true });
    try {
      set({ releases: await api.listReleases(token, repo) });
    } catch (error) {
      get().addToast("Could not load releases", errorMessage(error));
    } finally {
      set({ releasesLoading: false });
    }
  },

  async addPinnedRepo(fullName) {
    const token = get().session?.token;
    const trimmed = fullName.trim();
    if (!token || !trimmed) return;
    try {
      await api.addRepository(token, trimmed);
      const pinned = Array.from(new Set([...get().pinnedRepos, trimmed])).slice(0, 8);
      localStorage.setItem("ru.pinnedRepos", JSON.stringify(pinned));
      set({ pinnedRepos: pinned, selectedRepo: trimmed });
      await get().loadReleases(trimmed);
      get().addToast("Repository added", trimmed);
    } catch (error) {
      get().addToast("Could not add repository", errorMessage(error));
    }
  },

  removePinnedRepo(fullName) {
    const pinned = get().pinnedRepos.filter((name) => name !== fullName);
    localStorage.setItem("ru.pinnedRepos", JSON.stringify(pinned));
    set({ pinnedRepos: pinned });
    if (get().selectedRepo === fullName) {
      set({ selectedRepo: pinned[0] ?? "" });
      if (pinned[0]) void get().loadReleases(pinned[0]);
    }
  },

  async createOrUpdateRelease(tag, name) {
    const token = get().session?.token;
    const repository = get().selectedRepo;
    if (!token || !repository || !tag.trim()) return;
    try {
      const editingId = get().editingReleaseId;
      if (editingId > 0) {
        await api.updateRelease(token, repository, editingId, name.trim());
        get().addToast("Release updated", tag.trim());
      } else {
        await api.ensureRelease(
          token,
          repository,
          tag.trim(),
          name.trim(),
          get().branch,
          get().releaseMode,
        );
        get().addToast("Release ready", tag.trim());
      }
      get().cancelReleaseEdit();
      await get().loadReleases(repository);
    } catch (error) {
      get().addToast("Release action failed", errorMessage(error));
    }
  },

  editRelease(release) {
    set({ editingReleaseId: release.id });
  },
  cancelReleaseEdit() {
    set({ editingReleaseId: 0 });
  },

  async deleteReleaseById(release) {
    const token = get().session?.token;
    const repository = get().selectedRepo;
    if (!token || !repository) return;
    try {
      await api.deleteRelease(token, repository, release.id);
      if (get().editingReleaseId === release.id) get().cancelReleaseEdit();
      await get().loadReleases(repository);
      get().addToast("Release deleted", release.tag_name);
    } catch (error) {
      get().addToast("Delete failed", errorMessage(error));
    }
  },

  clearReleases() {
    set({ releases: [] });
    get().addToast(
      "Release list cleared",
      "Refresh to load releases from GitHub again. No releases were deleted.",
    );
  },

  async search(query) {
    const token = get().session?.token;
    if (!token || !query.trim()) {
      set({ searchStatus: "Enter a file name to search." });
      return;
    }
    set({ searching: true, searchStatus: `Searching all repositories and releases for ${query}...`, searchResults: [] });
    try {
      const results = await api.searchFiles(token, query.trim());
      set({
        searchResults: results,
        searchStatus:
          results.length === 0
            ? "No files found. Try a different name."
            : `${results.length} file(s) found. Select one and copy its link.`,
      });
    } catch (error) {
      set({ searchStatus: `Search failed: ${errorMessage(error)}` });
    } finally {
      set({ searching: false });
    }
  },

  clearSearch() {
    set({ searchResults: [], searchStatus: "Search results cleared. Run a search to see files again." });
  },

  async addFilesFromPaths(paths) {
    if (!paths.length) return;
    const files = await Promise.all(
      paths.map(async (path) => {
        const [name, size] = await api.fileInfo(path);
        return { path, name, sizeText: formatSize(size) };
      }),
    );
    set({
      setupFiles: files,
      setupTag: defaultTag(),
      setupTitle: defaultTitle(),
      existingTags: get().releases.map((r) => r.tag_name).slice(0, 10),
    });
  },

  async openFilePicker() {
    const picked = await openDialog({ multiple: true, filters: [{ name: "All files", extensions: ["*"] }] });
    if (!picked || !picked.length) return;
    await get().addFilesFromPaths(picked);
  },

  setSetupTag: (tag) => set({ setupTag: tag }),
  setSetupTitle: (title) => set({ setupTitle: title }),
  randomTag: () => set({ setupTag: `v${randomString(8)}` }),
  randomTitle: () => set({ setupTitle: `Release ${randomString(8)}` }),
  cancelSetup: () => set({ setupFiles: null }),

  startSetup() {
    const files = get().setupFiles;
    if (!files?.length) return;
    const tag = get().setupTag.trim() || defaultTag();
    const title = get().setupTitle.trim();
    const repository = get().selectedRepo || "owner/repo";
    const items: UploadItem[] = files.map((file) => ({
      id: newId(),
      filePath: file.path,
      fileName: file.name,
      fileSizeBytes: 0,
      tagName: tag,
      releaseTitle: title,
      repository,
      progress: 0,
      status: "queued",
      bytesPerSecond: 0,
      remainingBytes: 0,
      etaSeconds: 0,
      errorMessage: "",
      startedAt: undefined,
      directLink: linkFor(repository, tag, file.name),
      tagLink: tagLinkFor(repository, tag),
    }));
    set((state) => ({ uploads: [...state.uploads, ...items], setupFiles: null }));
    items.forEach((item) => get().enqueue(item.id));
    if (get().filter !== "all") get().setFilter("all");
  },

  enqueue(id: string) {
    if (!pendingIds.includes(id)) pendingIds.push(id);
    set((state) => ({
      uploads: state.uploads.map((item) =>
        item.id === id && (item.status === "paused" || item.status === "failed")
          ? { ...item, status: "queued" as UploadStatus, errorMessage: "" }
          : item,
      ),
    }));
    get().processQueue();
  },

  processQueue() {
    if (activeId || pendingIds.length === 0) return;
    const id = pendingIds.shift()!;
    const item = get().uploads.find((upload) => upload.id === id);
    if (!item || item.status === "completed" || item.status === "canceled") {
      get().processQueue();
      return;
    }
    activeId = id;
    void get().runUpload(id);
  },

  async runUpload(id) {
    const started = get().uploads.find((item) => item.id === id);
    if (!started) {
      activeId = null;
      get().processQueue();
      return;
    }
    const token = get().session?.token;
    if (!token) {
      activeId = null;
      get().processQueue();
      return;
    }

    set((state) => ({
      uploads: state.uploads.map((item) =>
        item.id === id
          ? {
              ...item,
              status: "uploading" as UploadStatus,
              errorMessage: "",
              progress: 0,
              startedAt: Date.now(),
            }
          : item,
      ),
    }));

    try {
      const release = await api.ensureRelease(
        token,
        started.repository,
        started.tagName,
        started.releaseTitle,
        get().branch,
        get().releaseMode,
      );

      if (get().quick.overwriteAssets) {
        const duplicate = release.assets.find((asset) => asset.name === started.fileName);
        if (duplicate) await api.deleteAsset(token, started.repository, duplicate.id);
      }

      const channel = progressChannel();
      channel.onmessage = (payload) => scheduleProgress(payload);
      await api.uploadAsset({
        uploadId: id,
        token,
        repository: started.repository,
        releaseId: release.id,
        filePath: started.filePath,
        fileName: started.fileName,
        channel,
      });

      const current = get().uploads.find((item) => item.id === id);
      if (!current || current.status === "canceled" || current.status === "paused") return;

      set((state) => ({
        uploads: state.uploads.map((item) =>
          item.id === id
            ? {
                ...item,
                status: "completed" as UploadStatus,
                progress: 100,
                bytesPerSecond: 0,
                remainingBytes: 0,
                etaSeconds: 0,
              }
            : item,
        ),
      }));

      if (get().quick.sha256) {
        try {
          const [hash, sidecar] = await api.generateChecksum(started.filePath);
          const checksumChannel = progressChannel();
          checksumChannel.onmessage = () => {};
          const checksumName = `${started.fileName}.sha256`;
          await api.uploadAsset({
            uploadId: `${id}-sha256`,
            token,
            repository: started.repository,
            releaseId: release.id,
            filePath: sidecar,
            fileName: checksumName,
            channel: checksumChannel,
          });
          get().addToast("SHA-256 uploaded", `${hash.slice(0, 16)}… · ${checksumName}`);
        } catch (error) {
          get().addToast("Checksum failed", errorMessage(error));
        }
      }

      if (get().quick.autoCopyLink) {
        await writeText(started.directLink).catch(() => undefined);
      }

      const finished = get().uploads.find((item) => item.id === id);
      if (finished) {
        set({ history: await api.recordHistory(toHistoryEntry(finished)) });
        get().addToast("Upload complete", `${finished.fileName} was uploaded to ${finished.tagName}`, finished.directLink);
      }
    } catch (error) {
      const message = errorMessage(error);
      if (message !== "cancelled") {
        const current = get().uploads.find((item) => item.id === id);
        if (current && current.status !== "canceled") {
          set((state) => ({
            uploads: state.uploads.map((item) =>
              item.id === id
                ? {
                    ...item,
                    status: "failed" as UploadStatus,
                    errorMessage: message,
                    bytesPerSecond: 0,
                    etaSeconds: 0,
                  }
                : item,
            ),
          }));
          const failed = get().uploads.find((item) => item.id === id);
          if (failed) {
            set({ history: await api.recordHistory(toHistoryEntry(failed)).catch(() => get().history) });
          }
          get().addToast("Upload failed", `${started.fileName}: ${message}`);
        }
      }
    } finally {
      if (activeId === id) activeId = null;
      get().processQueue();
    }
  },

  pauseUpload(id) {
    pendingIds = pendingIds.filter((pending) => pending !== id);
    set((state) => ({
      uploads: state.uploads.map((item) =>
        item.id === id ? { ...item, status: "paused" as UploadStatus } : item,
      ),
    }));
    if (activeId === id) void api.cancelUpload(id);
  },

  resumeUpload(id) {
    const item = get().uploads.find((upload) => upload.id === id);
    if (!item) return;
    set((state) => ({
      uploads: state.uploads.map((upload) =>
        upload.id === id
          ? { ...upload, progress: 0, errorMessage: "", bytesPerSecond: 0, etaSeconds: 0 }
          : upload,
      ),
    }));
    get().enqueue(id);
  },

  retryUpload(id) {
    get().resumeUpload(id);
  },

  cancelUploadById(id) {
    pendingIds = pendingIds.filter((pending) => pending !== id);
    set((state) => ({
      uploads: state.uploads.map((item) =>
        item.id === id ? { ...item, status: "canceled" as UploadStatus } : item,
      ),
    }));
    if (activeId === id) void api.cancelUpload(id);
  },

  removeUpload(id) {
    pendingIds = pendingIds.filter((pending) => pending !== id);
    const item = get().uploads.find((upload) => upload.id === id);
    if (activeId === id) void api.cancelUpload(id);
    set((state) => ({ uploads: state.uploads.filter((upload) => upload.id !== id) }));
    if (item) void api.removeHistory(item.filePath, item.tagName, item.releaseTitle).then((history) => set({ history }));
  },

  pauseAll() {
    const queued = [...pendingIds];
    queued.forEach((id) => get().pauseUpload(id));
    pendingIds = [];
    if (activeId) get().pauseUpload(activeId);
  },

  resumeAll() {
    get()
      .uploads.filter((item) => item.status === "paused" || item.status === "canceled")
      .forEach((item) => get().resumeUpload(item.id));
  },

  retryAll() {
    get()
      .uploads.filter((item) => item.status === "failed")
      .forEach((item) => get().resumeUpload(item.id));
  },

  clearFinished() {
    const finished = get().uploads.filter((item) =>
      ["completed", "failed", "canceled"].includes(item.status),
    );
    for (const item of finished) {
      void api.removeHistory(item.filePath, item.tagName, item.releaseTitle);
      set((state) => ({ history: state.history.filter((entry) => !(entry.FilePath === item.filePath && entry.TagName === item.tagName && entry.ReleaseTitle === item.releaseTitle)) }));
    }
    const ids = new Set(finished.map((item) => item.id));
    pendingIds = pendingIds.filter((id) => !ids.has(id));
    set((state) => ({ uploads: state.uploads.filter((item) => !ids.has(item.id)) }));
    get().addToast("Finished uploads cleared", `${finished.length} item(s) removed from the queue and history.`);
  },

  clearAll() {
    if (activeId) void api.cancelUpload(activeId);
    pendingIds = [];
    set({ uploads: [] });
    void api.clearHistory().then((history) => set({ history }));
    get().addToast("Upload list cleared", "All uploads and saved history were removed.");
  },

  async clearHistory() {
    set({ history: await api.clearHistory() });
  },

  applyProgress(payload) {
    const current = get().uploads.find((item) => item.id === payload.uploadId);
    if (!current || current.status !== "uploading") return;
    set((state) => ({
      uploads: state.uploads.map((item) =>
        item.id === payload.uploadId
          ? {
              ...item,
              progress: Math.max(0, Math.min(100, payload.progress)),
              bytesPerSecond: payload.bytesPerSecond,
              remainingBytes: payload.remainingBytes,
              etaSeconds: payload.etaSeconds,
            }
          : item,
      ),
    }));
  },

  startOrResume() {
    const uploads = get().uploads;
    const resumable = uploads.find((item) => item.status === "paused" || item.status === "canceled");
    if (resumable) {
      get().resumeAll();
      return;
    }
    const failed = uploads.find((item) => item.status === "failed");
    if (failed) {
      get().retryAll();
      return;
    }
    if (pendingIds.length > 0 || uploads.some((item) => item.status === "queued")) {
      get().processQueue();
      return;
    }
    void get().openFilePicker();
  },

  async getRateLimit() {
    const token = get().session?.token;
    if (!token || !get().apiStatusOn) return;
    set({ rateLoading: true });
    try {
      set({ rateLimit: await api.getRateLimit(token) });
    } catch {
      set({ rateLimit: null });
    } finally {
      set({ rateLoading: false });
    }
  },

  async saveSettings(patch) {
    const settings = { ...get().settings, ...patch };
    set({ settings });
    try {
      await api.saveSettings(settings);
    } catch (error) {
      get().addToast("Could not save settings", errorMessage(error));
    }
  },

  async copyLink(link) {
    await writeText(link).catch(() => undefined);
    get().addToast("Link copied", link);
  },

  async openLink(link) {
    try {
      await openUrl(link);
    } catch (error) {
      get().addToast("Could not open link", errorMessage(error));
    }
  },

  addToast(title, message, link) {
    const toast: Toast = { id: newId(), title, message, link };
    set((state) => ({ toasts: [...state.toasts, toast] }));
    setTimeout(() => get().removeToast(toast.id), 6000);
  },

  removeToast(id) {
    set((state) => ({ toasts: state.toasts.filter((toast) => toast.id !== id) }));
  },
}));

/** Selector helpers used by performance-sensitive components. */
export const selectClock = () => formatClock(new Date());
export const selectUpload = (id: string) => (state: AppState) =>
  state.uploads.find((item) => item.id === id);
