import { useCallback, useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { Layers, Plus } from 'lucide-react';
import {
  clearInMemoryAccessToken,
  getInMemoryAccessToken,
  initGoogleAuth,
  signInWithGoogleDrive,
  signOutGoogle,
} from './auth/googleAuth.ts';
import { DEFAULT_APP_CONFIG, sqliteEngine } from './db/sqliteEngine.ts';
import { isKnownDefaultCopy, TRANSLATIONS } from './i18n/translations.ts';
import { initTelemetry, reportMonitoringEvent } from './monitoring/telemetry.ts';
import type {
  AppConfigMap,
  AppLocale,
  ConnectionMode,
  SyncLogRecord,
  TaskRecord,
  TaskStatus,
} from './types/together.ts';
import { TasksWorkspace } from './components/TasksWorkspace.tsx';
import { CloudSyncPanel } from './components/CloudSyncPanel.tsx';
import { AdminCmsPanel } from './components/AdminCmsPanel.tsx';
import { DevOpsApkPanel } from './components/DevOpsApkPanel.tsx';
import { TaskModal } from './components/TaskModal.tsx';
import { ConfirmModal } from './components/ConfirmModal.tsx';

type ActiveSection = 'tasks' | 'sync' | 'admin' | 'devops';

export default function App() {
  const [activeSection, setActiveSection] = useState<ActiveSection>('tasks');
  const [connectionMode, setConnectionMode] = useState<ConnectionMode>(
    typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'online'
  );
  const [config, setConfig] = useState<AppConfigMap>(DEFAULT_APP_CONFIG);
  const [tasks, setTasks] = useState<TaskRecord[]>([]);
  const [syncLogs, setSyncLogs] = useState<SyncLogRecord[]>([]);
  const [loadingDb, setLoadingDb] = useState(true);
  const [logoError, setLogoError] = useState(false);

  // Google Drive Auth (access token held strictly in memory)
  const [googleUser, setGoogleUser] = useState<User | null>(null);
  const [driveAccessToken, setDriveAccessToken] = useState<string | null>(null);

  // Admin CMS Session Token (held strictly in memory)
  const [adminToken, setAdminToken] = useState<string | null>(null);

  // Modals & Notification Banner
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskRecord | null>(null);
  const [deletingTask, setDeletingTask] = useState<TaskRecord | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const activeLocale: AppLocale =
    config.activeLocale === 'en' || config.activeLocale === 'ar'
      ? config.activeLocale
      : 'id';
  const strings = TRANSLATIONS[activeLocale];

  useEffect(() => {
    document.documentElement.lang = activeLocale;
    document.documentElement.dir = activeLocale === 'ar' ? 'rtl' : 'ltr';
  }, [activeLocale]);

  const refreshFromSqlite = useCallback(async () => {
    const [resolvedConfig, loadedTasks, loadedLogs] = await Promise.all([
      sqliteEngine.getResolvedConfigMap(),
      sqliteEngine.getAllTasks(false),
      sqliteEngine.getSyncLogs(25),
    ]);
    setConfig(resolvedConfig);
    setTasks(loadedTasks);
    setSyncLogs(loadedLogs);
    setLogoError(false);
    document.title = `${resolvedConfig.appName} — ${resolvedConfig.workspaceTitle}`;
  }, []);

  useEffect(() => {
    initTelemetry();

    let mounted = true;
    (async () => {
      try {
        await sqliteEngine.init();
        if (mounted) {
          await refreshFromSqlite();
        }
      } catch (err) {
        await reportMonitoringEvent({
          source: 'sentry',
          severity: 'error',
          title: 'SQLite Initialization Error',
          detail: err instanceof Error ? err.message : 'Unable to initialize local SQLite engine.',
          error: err,
        });
      } finally {
        if (mounted) setLoadingDb(false);
      }
    })();

    const unsubscribeAuth = initGoogleAuth(
      (user, token) => {
        setGoogleUser(user);
        setDriveAccessToken(token);
      },
      (user) => {
        setGoogleUser(user);
        setDriveAccessToken(getInMemoryAccessToken());
      }
    );

    const handleOffline = () => setConnectionMode('offline');
    const handleOnline = () => setConnectionMode('online');
    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);

    return () => {
      mounted = false;
      unsubscribeAuth();
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
    };
  }, [refreshFromSqlite]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 4000);
  };

  const handleLocaleChange = async (nextLocale: AppLocale) => {
    const nextDefaults = TRANSLATIONS[nextLocale].defaults;
    const updates: Partial<AppConfigMap> = { activeLocale: nextLocale };

    // Translate built-in default copy automatically while preserving any custom Admin CMS overrides
    const copyKeys = [
      'appTagline',
      'workspaceTitle',
      'heroHeadline',
      'heroSubheadline',
      'footerCopy',
      'exportHeaderTitle',
    ] as const;

    for (const key of copyKeys) {
      if (isKnownDefaultCopy(key, config[key])) {
        updates[key] = nextDefaults[key];
      }
    }

    await sqliteEngine.updateConfigValues(updates);
    await refreshFromSqlite();
    showToast(TRANSLATIONS[nextLocale].toasts.languageChanged);
  };

  const handleSaveTask = async (task: TaskRecord) => {
    await sqliteEngine.upsertTask(task);
    await refreshFromSqlite();
    showToast(
      `${task.id} — ${
        connectionMode === 'offline' ? strings.toasts.savedOffline : strings.toasts.savedOnline
      }`
    );
  };

  const handleStatusChange = async (task: TaskRecord, status: TaskStatus) => {
    await sqliteEngine.upsertTask({
      ...task,
      status,
      updatedAt: Date.now(),
      syncStatus: 'pending',
    });
    await refreshFromSqlite();
  };

  const handleConfirmDeleteTask = async () => {
    if (!deletingTask) return;
    await sqliteEngine.softDeleteTask(deletingTask.id);
    const removedId = deletingTask.id;
    setDeletingTask(null);
    await refreshFromSqlite();
    showToast(`${removedId} — ${strings.toasts.deletedTombstone}`);
  };

  const handleGoogleSignIn = async () => {
    const res = await signInWithGoogleDrive();
    setGoogleUser(res.user);
    setDriveAccessToken(res.accessToken);
  };

  const handleGoogleSignOut = async () => {
    clearInMemoryAccessToken();
    await signOutGoogle();
    setGoogleUser(null);
    setDriveAccessToken(null);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6">
          {/* Zone 1: Single-line Brand Title + Mark */}
          <button
            type="button"
            onClick={() => setActiveSection('tasks')}
            className="flex items-center gap-2.5 text-start whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-slate-900"
          >
            {!logoError && config.logoUrl ? (
              <img
                src={config.logoUrl}
                alt={config.appName}
                referrerPolicy="no-referrer"
                onError={() => setLogoError(true)}
                className="h-7 w-7 rounded-md border border-slate-200 object-cover"
              />
            ) : (
              <span
                className="flex h-7 w-7 items-center justify-center rounded-md text-white"
                style={{ backgroundColor: config.accentColor }}
              >
                <Layers className="h-4 w-4" />
              </span>
            )}
            <span className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
              {config.appName}
            </span>
          </button>

          {/* Zone 2: Clean Text Navigation Links */}
          <nav className="flex items-center gap-5 overflow-x-auto text-sm font-medium text-slate-600 sm:gap-7">
            {(
              [
                ['tasks', strings.nav.tasks],
                ['sync', strings.nav.sync],
                ['admin', strings.nav.admin],
                ['devops', strings.nav.devops],
              ] as const
            ).map(([sectionKey, label]) => {
              const isActive = activeSection === sectionKey;
              return (
                <button
                  key={sectionKey}
                  type="button"
                  onClick={() => setActiveSection(sectionKey)}
                  className={`border-b-2 py-1 transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'border-slate-900 font-semibold text-slate-900'
                      : 'border-transparent hover:border-slate-300 hover:text-slate-900'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => {
                setEditingTask(null);
                setTaskModalOpen(true);
              }}
              style={{ backgroundColor: config.accentColor }}
              className="inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-90 whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              {strings.nav.newTask}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Viewport */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">
        {toastMessage && (
          <div
            role="status"
            className="mb-5 flex items-center justify-between rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs font-medium text-slate-800 shadow-sm"
          >
            <span>{toastMessage}</span>
            <button
              type="button"
              onClick={() => setToastMessage(null)}
              className="ms-4 text-slate-400 hover:text-slate-700"
            >
              {strings.workspace.dismiss}
            </button>
          </div>
        )}

        {activeSection === 'tasks' && (
          <TasksWorkspace
            tasks={tasks}
            config={config}
            strings={strings}
            locale={activeLocale}
            syncLogs={syncLogs}
            loading={loadingDb}
            connectionMode={connectionMode}
            userEmail={googleUser?.email || null}
            onLocaleChange={handleLocaleChange}
            onConnectionModeChange={(mode) => {
              setConnectionMode(mode);
              showToast(
                mode === 'offline' ? strings.toasts.modeOffline : strings.toasts.modeOnline
              );
            }}
            onCreateTask={() => {
              setEditingTask(null);
              setTaskModalOpen(true);
            }}
            onEditTask={(task) => {
              setEditingTask(task);
              setTaskModalOpen(true);
            }}
            onStatusChange={handleStatusChange}
            onRequestDeleteTask={(task) => setDeletingTask(task)}
            onExportSuccess={(format) =>
              showToast(`${strings.toasts.exportSuccess} (${format} · ${config.exportOrgName}).`)
            }
          />
        )}

        {activeSection === 'sync' && (
          <CloudSyncPanel
            user={googleUser}
            accessToken={driveAccessToken}
            connectionMode={connectionMode}
            config={config}
            strings={strings}
            syncLogs={syncLogs}
            onSignIn={handleGoogleSignIn}
            onSignOut={handleGoogleSignOut}
            onSwitchOnline={() => setConnectionMode('online')}
            onSyncCompleted={refreshFromSqlite}
          />
        )}

        {activeSection === 'admin' && (
          <AdminCmsPanel
            config={config}
            strings={strings}
            adminToken={adminToken}
            onAdminTokenChange={setAdminToken}
            onConfigSaved={refreshFromSqlite}
          />
        )}

        {activeSection === 'devops' && (
          <DevOpsApkPanel config={config} strings={strings} />
        )}
      </main>

      {/* Clean Quiet Footer Driven by SQLite Config */}
      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-4 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <span>{config.footerCopy}</span>
          <span className="tabular-nums">
            {strings.workspace.modePrefix}:{' '}
            {connectionMode === 'offline'
              ? strings.workspace.footerOffline
              : strings.workspace.footerOnline}
          </span>
        </div>
      </footer>

      <TaskModal
        open={taskModalOpen}
        editingTask={editingTask}
        accentColor={config.accentColor}
        strings={strings}
        onSave={handleSaveTask}
        onClose={() => {
          setTaskModalOpen(false);
          setEditingTask(null);
        }}
      />

      <ConfirmModal
        open={Boolean(deletingTask)}
        title={strings.confirmModal.deleteTaskTitle}
        description={strings.confirmModal.deleteTaskDesc}
        details={
          deletingTask
            ? [
                `${strings.confirmModal.taskIdLabel}: ${deletingTask.id}`,
                `${strings.confirmModal.titleLabel}: ${deletingTask.title}`,
              ]
            : undefined
        }
        confirmLabel={strings.confirmModal.deleteTaskConfirm}
        cancelLabel={strings.confirmModal.cancel}
        processingLabel={strings.confirmModal.processing}
        tone="danger"
        onConfirm={() => void handleConfirmDeleteTask()}
        onCancel={() => setDeletingTask(null)}
      />
    </div>
  );
}
