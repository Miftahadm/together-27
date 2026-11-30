import type { ConfigEntry, TaskRecord } from '../types/together.ts';

export interface ReconciliationSummary {
  mergedTasks: TaskRecord[];
  mergedConfigs: ConfigEntry[];
  pushedTaskIds: string[];
  pulledTaskIds: string[];
  conflictsResolved: number;
  remoteUpdateRequired: boolean;
  localUpdateRequired: boolean;
}

/**
 * Deterministic timestamp-based reconciliation algorithm for Offline-First SQLite
 * and Google Drive Restricted AppData Folder synchronization.
 *
 * Rules:
 * 1. Each Task/Config carries a monotonic UTC millisecond `updatedAt` timestamp.
 * 2. Tombstones (`deletedAt !== null`) participate in comparison so deletions
 *    propagate cleanly across devices without resurrecting deleted rows.
 * 3. Higher `updatedAt` wins. When timestamps match, local state is preserved
 *    to avoid redundant writes.
 */
export function reconcileDatasets(
  localTasks: TaskRecord[],
  remoteTasks: TaskRecord[],
  localConfigs: ConfigEntry[],
  remoteConfigs: ConfigEntry[]
): ReconciliationSummary {
  const localTaskMap = new Map<string, TaskRecord>(localTasks.map((t) => [t.id, t]));
  const remoteTaskMap = new Map<string, TaskRecord>(remoteTasks.map((t) => [t.id, t]));
  const allTaskIds = new Set<string>([...localTaskMap.keys(), ...remoteTaskMap.keys()]);

  const mergedTasks: TaskRecord[] = [];
  const pushedTaskIds: string[] = [];
  const pulledTaskIds: string[] = [];
  let conflictsResolved = 0;

  for (const taskId of allTaskIds) {
    const localItem = localTaskMap.get(taskId);
    const remoteItem = remoteTaskMap.get(taskId);

    if (localItem && !remoteItem) {
      mergedTasks.push({ ...localItem, syncStatus: 'synced' });
      pushedTaskIds.push(taskId);
      continue;
    }

    if (!localItem && remoteItem) {
      mergedTasks.push({ ...remoteItem, syncStatus: 'synced' });
      pulledTaskIds.push(taskId);
      continue;
    }

    if (localItem && remoteItem) {
      if (localItem.updatedAt > remoteItem.updatedAt) {
        const hadDifference =
          localItem.syncStatus === 'pending' ||
          localItem.title !== remoteItem.title ||
          localItem.status !== remoteItem.status ||
          localItem.deletedAt !== remoteItem.deletedAt;

        if (hadDifference && remoteItem.updatedAt > 0 && localItem.syncStatus === 'pending') {
          conflictsResolved += 1;
        }
        mergedTasks.push({ ...localItem, syncStatus: 'synced' });
        pushedTaskIds.push(taskId);
      } else if (remoteItem.updatedAt > localItem.updatedAt) {
        if (localItem.syncStatus === 'pending') {
          conflictsResolved += 1;
        }
        mergedTasks.push({ ...remoteItem, syncStatus: 'conflictResolved' });
        pulledTaskIds.push(taskId);
      } else {
        mergedTasks.push({ ...localItem, syncStatus: 'synced' });
      }
    }
  }

  // Reconcile Admin Config table by key & updatedAt
  const localConfigMap = new Map<string, ConfigEntry>(localConfigs.map((c) => [c.key, c]));
  const remoteConfigMap = new Map<string, ConfigEntry>(remoteConfigs.map((c) => [c.key, c]));
  const allConfigKeys = new Set<string>([...localConfigMap.keys(), ...remoteConfigMap.keys()]);

  const mergedConfigs: ConfigEntry[] = [];
  let configRemoteDirty = false;
  let configLocalDirty = false;

  for (const key of allConfigKeys) {
    const localCfg = localConfigMap.get(key);
    const remoteCfg = remoteConfigMap.get(key);

    if (localCfg && !remoteCfg) {
      mergedConfigs.push(localCfg);
      configRemoteDirty = true;
    } else if (!localCfg && remoteCfg) {
      mergedConfigs.push(remoteCfg);
      configLocalDirty = true;
    } else if (localCfg && remoteCfg) {
      if (localCfg.updatedAt > remoteCfg.updatedAt) {
        mergedConfigs.push(localCfg);
        configRemoteDirty = true;
      } else if (remoteCfg.updatedAt > localCfg.updatedAt) {
        mergedConfigs.push(remoteCfg);
        configLocalDirty = true;
      } else {
        mergedConfigs.push(localCfg);
      }
    }
  }

  mergedTasks.sort((a, b) => b.updatedAt - a.updatedAt);

  return {
    mergedTasks,
    mergedConfigs,
    pushedTaskIds,
    pulledTaskIds,
    conflictsResolved,
    remoteUpdateRequired: pushedTaskIds.length > 0 || configRemoteDirty,
    localUpdateRequired: pulledTaskIds.length > 0 || configLocalDirty,
  };
}
