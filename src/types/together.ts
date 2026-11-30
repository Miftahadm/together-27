export type AppLocale = 'id' | 'en' | 'ar';
export type TaskStatus = 'todo' | 'inProgress' | 'review' | 'done';
export type TaskPriority = 'low' | 'medium' | 'high' | 'critical';
export type SyncState = 'synced' | 'pending' | 'conflictResolved';
export type ConnectionMode = 'online' | 'offline';

export interface TaskRecord {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  assignee: string;
  project: string;
  dueDate: string;
  estimatedHours: number;
  updatedAt: number;
  deletedAt: number | null;
  syncStatus: SyncState;
}

export interface ConfigEntry {
  key: string;
  value: string;
  category: 'branding' | 'copy' | 'export' | 'security';
  isEncrypted: number;
  updatedAt: number;
}

export interface AppConfigMap {
  appName: string;
  appTagline: string;
  workspaceTitle: string;
  heroHeadline: string;
  heroSubheadline: string;
  accentColor: string;
  logoUrl: string;
  footerCopy: string;
  exportOrgName: string;
  exportHeaderTitle: string;
  telegramChannelLabel: string;
  encryptedWorkspaceKey: string;
  activeLocale: AppLocale;
}

export interface SyncLogRecord {
  id: string;
  direction: 'bidirectional' | 'push' | 'pull';
  pushedCount: number;
  pulledCount: number;
  conflictsResolved: number;
  status: 'success' | 'error';
  message: string;
  createdAt: number;
}

export interface DriveSyncBundle {
  schemaVersion: number;
  exportedAt: number;
  deviceId: string;
  tasks: TaskRecord[];
  configs: ConfigEntry[];
}

export interface VersionReleaseInfo {
  appName: string;
  version: string;
  buildNumber: number;
  releaseDate: string;
  channel: string;
  apkFileName: string;
  apkSizeBytes: number;
  minAndroidSdk: number;
  targetAndroidSdk: number;
  commitSha: string;
  changelog: Array<{
    version: string;
    date: string;
    highlights: string[];
  }>;
  githubLiveTag?: string;
  githubReleaseUrl?: string;
}

export interface MonitoringEvent {
  id: string;
  source: 'sentry' | 'telegram' | 'sync';
  severity: 'info' | 'warning' | 'error';
  title: string;
  detail: string;
  timestamp: number;
  dispatched?: boolean;
}
