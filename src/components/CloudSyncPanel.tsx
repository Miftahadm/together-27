import { useState } from 'react';
import { Cloud, LogOut, RefreshCw, ShieldCheck, Trash2, WifiOff } from 'lucide-react';
import type { User } from 'firebase/auth';
import type {
  AppConfigMap,
  ConnectionMode,
  SyncLogRecord,
  TaskRecord,
} from '../types/together.ts';
import type { LocaleStrings } from '../i18n/translations.ts';
import {
  commitBundleToDriveAppData,
  deleteDriveAppDataFile,
  inspectDriveAppData,
  type DriveInspectionResult,
} from '../sync/driveSync.ts';
import { sqliteEngine } from '../db/sqliteEngine.ts';
import { reportMonitoringEvent } from '../monitoring/telemetry.ts';
import { ConfirmModal } from './ConfirmModal.tsx';

interface CloudSyncPanelProps {
  user: User | null;
  accessToken: string | null;
  connectionMode: ConnectionMode;
  config: AppConfigMap;
  strings: LocaleStrings;
  syncLogs: SyncLogRecord[];
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onSwitchOnline: () => void;
  onSyncCompleted: () => Promise<void>;
}

export function CloudSyncPanel({
  user,
  accessToken,
  connectionMode,
  config,
  strings,
  syncLogs,
  onSignIn,
  onSignOut,
  onSwitchOnline,
  onSyncCompleted,
}: CloudSyncPanelProps) {
  const [authBusy, setAuthBusy] = useState(false);
  const [inspectBusy, setInspectBusy] = useState(false);
  const [commitBusy, setCommitBusy] = useState(false);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [inspection, setInspection] = useState<DriveInspectionResult | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [confirmCommitOpen, setConfirmCommitOpen] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const handleGoogleSignIn = async () => {
    setErrorMessage(null);
    setAuthBusy(true);
    try {
      await onSignIn();
      setStatusMessage(strings.sync.connectedAccount);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google authentication failed.';
      setErrorMessage(msg);
      await reportMonitoringEvent({
        source: 'sync',
        severity: 'error',
        title: 'Google Drive Auth Failure',
        detail: msg,
        error: err,
        notifyTelegram: true,
      });
    } finally {
      setAuthBusy(false);
    }
  };

  const handleDryRunInspect = async () => {
    if (!accessToken || connectionMode === 'offline') return;

    setErrorMessage(null);
    setStatusMessage(null);
    setInspectBusy(true);
    try {
      const localTasks = await sqliteEngine.getAllTasks(true);
      const localConfigs = await sqliteEngine.getRawConfigs();
      const result = await inspectDriveAppData(accessToken, localTasks, localConfigs);
      setInspection(result);
      setStatusMessage(
        result.fileId
          ? `Drive AppData ID: ${result.fileId}`
          : 'Drive AppData ready for initial sync.'
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to inspect Google Drive AppData.';
      setErrorMessage(msg);
      await sqliteEngine.addSyncLog({
        id: `SYNC-${Date.now()}`,
        direction: 'bidirectional',
        pushedCount: 0,
        pulledCount: 0,
        conflictsResolved: 0,
        status: 'error',
        message: msg,
        createdAt: Date.now(),
      });
      await reportMonitoringEvent({
        source: 'sync',
        severity: 'error',
        title: 'Drive AppData Inspection Failed',
        detail: msg,
        error: err,
        notifyTelegram: true,
      });
      await onSyncCompleted();
    } finally {
      setInspectBusy(false);
    }
  };

  const handleCommitSync = async () => {
    if (!accessToken || !inspection) return;
    setCommitBusy(true);
    setErrorMessage(null);
    try {
      const { summary, fileId } = inspection;

      if (summary.localUpdateRequired) {
        await sqliteEngine.replaceTasksFromReconciliation(summary.mergedTasks);
        await sqliteEngine.replaceConfigsFromReconciliation(summary.mergedConfigs);
      } else {
        const syncedTasks: TaskRecord[] = summary.mergedTasks.map((t) => ({
          ...t,
          syncStatus: 'synced',
        }));
        await sqliteEngine.replaceTasksFromReconciliation(syncedTasks);
      }

      if (summary.remoteUpdateRequired || !fileId) {
        await commitBundleToDriveAppData(
          accessToken,
          fileId,
          summary.mergedTasks,
          summary.mergedConfigs
        );
      }

      await sqliteEngine.addSyncLog({
        id: `SYNC-${Date.now()}`,
        direction: 'bidirectional',
        pushedCount: summary.pushedTaskIds.length,
        pulledCount: summary.pulledTaskIds.length,
        conflictsResolved: summary.conflictsResolved,
        status: 'success',
        message: `Reconciled ${summary.mergedTasks.length} tasks via Drive appDataFolder`,
        createdAt: Date.now(),
      });

      setConfirmCommitOpen(false);
      setInspection(null);
      setStatusMessage(
        `${strings.sync.outcomeSuccess}: +${summary.pushedTaskIds.length} / -${summary.pulledTaskIds.length} (${summary.conflictsResolved} ${strings.sync.colConflicts})`
      );
      await onSyncCompleted();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google Drive sync commit failed.';
      setErrorMessage(msg);
      await sqliteEngine.addSyncLog({
        id: `SYNC-${Date.now()}`,
        direction: 'bidirectional',
        pushedCount: 0,
        pulledCount: 0,
        conflictsResolved: 0,
        status: 'error',
        message: msg,
        createdAt: Date.now(),
      });
      await reportMonitoringEvent({
        source: 'sync',
        severity: 'error',
        title: 'Google Drive Sync Failure',
        detail: msg,
        error: err,
        notifyTelegram: true,
      });
      await onSyncCompleted();
    } finally {
      setCommitBusy(false);
    }
  };

  const handleDeleteRemoteBundle = async () => {
    if (!accessToken || !inspection?.fileId) return;
    setDeleteBusy(true);
    setErrorMessage(null);
    try {
      await deleteDriveAppDataFile(accessToken, inspection.fileId);
      await sqliteEngine.addSyncLog({
        id: `SYNC-${Date.now()}`,
        direction: 'push',
        pushedCount: 0,
        pulledCount: 0,
        conflictsResolved: 0,
        status: 'success',
        message: `Deleted remote AppData bundle (${inspection.fileId})`,
        createdAt: Date.now(),
      });
      setInspection(null);
      setConfirmDeleteOpen(false);
      setStatusMessage(strings.sync.outcomeSuccess);
      await onSyncCompleted();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to delete remote Drive file.';
      setErrorMessage(msg);
    } finally {
      setDeleteBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-slate-900">
              {strings.sync.heading}
            </h2>
            <p className="text-sm text-slate-600">
              {strings.sync.subheadingPrefix}{' '}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-800">
                drive.appdata
              </code>{' '}
              {strings.sync.subheadingSuffix}
            </p>
          </div>

          {!accessToken ? (
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={authBusy}
              className="gsi-material-button shrink-0"
            >
              <div className="gsi-material-button-content-wrapper">
                <div className="gsi-material-button-icon">
                  <svg
                    version="1.1"
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 48 48"
                    style={{ display: 'block' }}
                  >
                    <path
                      fill="#EA4335"
                      d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                    />
                    <path
                      fill="#4285F4"
                      d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                    />
                    <path
                      fill="#34A853"
                      d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                    />
                  </svg>
                </div>
                <span className="gsi-material-button-contents">
                  {authBusy ? strings.sync.connectingGoogle : strings.sync.signInGoogle}
                </span>
              </div>
            </button>
          ) : (
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <div className="text-end">
                <p className="text-xs font-semibold text-slate-900">
                  {user?.displayName || strings.sync.connectedAccount}
                </p>
                <p className="text-[11px] text-slate-500">{user?.email}</p>
              </div>
              <button
                type="button"
                onClick={onSignOut}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                <LogOut className="h-3.5 w-3.5" />
                {strings.sync.disconnect}
              </button>
            </div>
          )}
        </div>

        {connectionMode === 'offline' && (
          <div className="mt-5 flex flex-col gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2.5 text-xs text-amber-900">
              <WifiOff className="h-4 w-4 shrink-0" />
              <span>{strings.sync.offlineBanner}</span>
            </div>
            <button
              type="button"
              onClick={onSwitchOnline}
              className="rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 whitespace-nowrap shrink-0"
            >
              {strings.sync.switchOnline}
            </button>
          </div>
        )}

        {statusMessage && (
          <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-900">
            {statusMessage}
          </div>
        )}

        {errorMessage && (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800">
            {errorMessage}
          </div>
        )}

        <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-slate-200 pt-5">
          <button
            type="button"
            onClick={handleDryRunInspect}
            disabled={!accessToken || connectionMode === 'offline' || inspectBusy}
            style={{ backgroundColor: config.accentColor }}
            className="inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-90 whitespace-nowrap shrink-0 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${inspectBusy ? 'animate-spin' : ''}`} />
            {inspectBusy ? strings.sync.inspectingBtn : strings.sync.inspectBtn}
          </button>

          {inspection && (
            <>
              <button
                type="button"
                onClick={() => setConfirmCommitOpen(true)}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-900 bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                <Cloud className="h-3.5 w-3.5" />
                {strings.sync.commitBtn}
              </button>

              {inspection.fileId && (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 whitespace-nowrap shrink-0"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {strings.sync.deleteRemoteBtn}
                </button>
              )}
            </>
          )}
        </div>

        {inspection && (
          <div className="mt-6 grid grid-cols-2 gap-4 rounded-lg border border-slate-200 bg-slate-50 p-4 sm:grid-cols-4">
            <div>
              <p className="text-[11px] font-medium text-slate-500">{strings.sync.toPush}</p>
              <p className="mt-1 font-mono text-xl font-semibold text-slate-900 tabular-nums">
                {inspection.summary.pushedTaskIds.length}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium text-slate-500">{strings.sync.toPull}</p>
              <p className="mt-1 font-mono text-xl font-semibold text-slate-900 tabular-nums">
                {inspection.summary.pulledTaskIds.length}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium text-slate-500">{strings.sync.conflicts}</p>
              <p className="mt-1 font-mono text-xl font-semibold text-amber-700 tabular-nums">
                {inspection.summary.conflictsResolved}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium text-slate-500">{strings.sync.mergedTotal}</p>
              <p className="mt-1 font-mono text-xl font-semibold text-emerald-700 tabular-nums">
                {inspection.summary.mergedTasks.length}
              </p>
            </div>
          </div>
        )}
      </section>

      {/* SQLite Sync Audit Log */}
      <section className="rounded-xl border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-slate-700" />
            <h3 className="text-sm font-semibold text-slate-900">
              {strings.sync.auditHeading}
            </h3>
          </div>
          <span className="font-mono text-xs text-slate-500 tabular-nums">
            {syncLogs.length} {strings.sync.eventsLabel}
          </span>
        </div>

        {syncLogs.length === 0 ? (
          <div className="px-5 py-8 text-center text-xs text-slate-500">
            {strings.sync.emptyLogs}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-start text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-500">
                  <th className="py-2.5 ps-5 pe-3 text-start">{strings.sync.colTimestamp}</th>
                  <th className="px-3 py-2.5 text-start">{strings.sync.colDirection}</th>
                  <th className="px-3 py-2.5 text-end">{strings.sync.colPushed}</th>
                  <th className="px-3 py-2.5 text-end">{strings.sync.colPulled}</th>
                  <th className="px-3 py-2.5 text-end">{strings.sync.colConflicts}</th>
                  <th className="px-3 py-2.5 text-start">{strings.sync.colOutcome}</th>
                  <th className="py-2.5 ps-3 pe-5 text-start">{strings.sync.colSummary}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {syncLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/70">
                    <td className="py-2.5 ps-5 pe-3 font-mono text-slate-600 tabular-nums whitespace-nowrap">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                    <td className="px-3 py-2.5 capitalize text-slate-700">{log.direction}</td>
                    <td className="px-3 py-2.5 text-end font-mono tabular-nums">
                      {log.pushedCount}
                    </td>
                    <td className="px-3 py-2.5 text-end font-mono tabular-nums">
                      {log.pulledCount}
                    </td>
                    <td className="px-3 py-2.5 text-end font-mono tabular-nums">
                      {log.conflictsResolved}
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      <span
                        className={`font-medium ${
                          log.status === 'success' ? 'text-emerald-700' : 'text-red-700'
                        }`}
                      >
                        {log.status === 'success'
                          ? strings.sync.outcomeSuccess
                          : strings.sync.outcomeError}
                      </span>
                    </td>
                    <td className="py-2.5 ps-3 pe-5 text-slate-600">{log.message}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <ConfirmModal
        open={confirmCommitOpen}
        title={strings.sync.confirmSyncTitle}
        description={strings.sync.confirmSyncDesc}
        details={
          inspection
            ? [
                `${strings.sync.toPush}: ${inspection.summary.pushedTaskIds.length}`,
                `${strings.sync.toPull}: ${inspection.summary.pulledTaskIds.length}`,
                `${strings.sync.conflicts}: ${inspection.summary.conflictsResolved}`,
                `${strings.sync.mergedTotal}: ${inspection.summary.mergedTasks.length}`,
              ]
            : []
        }
        confirmLabel={strings.sync.confirmSyncBtn}
        cancelLabel={strings.confirmModal.cancel}
        processingLabel={strings.confirmModal.processing}
        busy={commitBusy}
        onConfirm={() => void handleCommitSync()}
        onCancel={() => setConfirmCommitOpen(false)}
      />

      <ConfirmModal
        open={confirmDeleteOpen}
        title={strings.sync.confirmDeleteTitle}
        description={strings.sync.confirmDeleteDesc}
        details={
          inspection?.fileId ? [`Drive File ID: ${inspection.fileId}`] : undefined
        }
        confirmLabel={strings.sync.confirmDeleteBtn}
        cancelLabel={strings.confirmModal.cancel}
        processingLabel={strings.confirmModal.processing}
        tone="danger"
        busy={deleteBusy}
        onConfirm={() => void handleDeleteRemoteBundle()}
        onCancel={() => setConfirmDeleteOpen(false)}
      />
    </div>
  );
}
