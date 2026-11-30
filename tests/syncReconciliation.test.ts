import test from 'node:test';
import assert from 'node:assert/strict';
import { reconcileDatasets } from '../src/sync/reconciliation.ts';
import type { ConfigEntry, TaskRecord } from '../src/types/together.ts';

function makeTask(overrides: Partial<TaskRecord>): TaskRecord {
  return {
    id: 'TSK-1',
    title: 'Default Task',
    description: 'Task description',
    status: 'todo',
    priority: 'medium',
    assignee: 'Nadia Kusuma',
    project: 'Core',
    dueDate: '2026-12-10',
    estimatedHours: 4,
    updatedAt: 1000,
    deletedAt: null,
    syncStatus: 'pending',
    ...overrides,
  };
}

test('reconcileDatasets pushes local-only tasks and pulls remote-only tasks', () => {
  const localOnly = makeTask({ id: 'TSK-LOCAL', updatedAt: 2000 });
  const remoteOnly = makeTask({ id: 'TSK-REMOTE', updatedAt: 3000, syncStatus: 'synced' });

  const result = reconcileDatasets([localOnly], [remoteOnly], [], []);

  assert.equal(result.mergedTasks.length, 2);
  assert.deepEqual(result.pushedTaskIds, ['TSK-LOCAL']);
  assert.deepEqual(result.pulledTaskIds, ['TSK-REMOTE']);
  assert.equal(result.remoteUpdateRequired, true);
  assert.equal(result.localUpdateRequired, true);
});

test('reconcileDatasets resolves conflict using newer updatedAt timestamp', () => {
  const localOlder = makeTask({
    id: 'TSK-CONFLICT',
    title: 'Offline edit (older)',
    updatedAt: 5000,
    syncStatus: 'pending',
  });
  const remoteNewer = makeTask({
    id: 'TSK-CONFLICT',
    title: 'Cloud edit (newer)',
    updatedAt: 9000,
    syncStatus: 'synced',
  });

  const result = reconcileDatasets([localOlder], [remoteNewer], [], []);

  assert.equal(result.mergedTasks.length, 1);
  assert.equal(result.mergedTasks[0].title, 'Cloud edit (newer)');
  assert.equal(result.mergedTasks[0].syncStatus, 'conflictResolved');
  assert.equal(result.conflictsResolved, 1);
  assert.deepEqual(result.pulledTaskIds, ['TSK-CONFLICT']);
});

test('reconcileDatasets propagates tombstones without resurrecting deleted rows', () => {
  const localDeleted = makeTask({
    id: 'TSK-DEL',
    updatedAt: 12000,
    deletedAt: 12000,
    syncStatus: 'pending',
  });
  const remoteActive = makeTask({
    id: 'TSK-DEL',
    updatedAt: 8000,
    deletedAt: null,
    syncStatus: 'synced',
  });

  const result = reconcileDatasets([localDeleted], [remoteActive], [], []);

  assert.equal(result.mergedTasks[0].deletedAt, 12000);
  assert.deepEqual(result.pushedTaskIds, ['TSK-DEL']);
});

test('reconcileDatasets merges Admin Config entries by timestamp', () => {
  const localCfg: ConfigEntry[] = [
    { key: 'appName', value: 'Together HQ', category: 'branding', isEncrypted: 0, updatedAt: 5000 },
  ];
  const remoteCfg: ConfigEntry[] = [
    { key: 'appName', value: 'Together Old', category: 'branding', isEncrypted: 0, updatedAt: 2000 },
    { key: 'accentColor', value: '#2563eb', category: 'branding', isEncrypted: 0, updatedAt: 6000 },
  ];

  const result = reconcileDatasets([], [], localCfg, remoteCfg);
  const byKey = new Map(result.mergedConfigs.map((c) => [c.key, c]));

  assert.equal(byKey.get('appName')?.value, 'Together HQ');
  assert.equal(byKey.get('accentColor')?.value, '#2563eb');
  assert.equal(result.remoteUpdateRequired, true);
  assert.equal(result.localUpdateRequired, true);
});
