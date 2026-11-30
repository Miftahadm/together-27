import test from 'node:test';
import assert from 'node:assert/strict';
import * as XLSX from 'xlsx';
import { buildExportRows, buildOfficialWorkbook } from '../src/export/officialExporter.ts';
import { DEFAULT_APP_CONFIG } from '../src/db/sqliteEngine.ts';
import type { SyncLogRecord, TaskRecord } from '../src/types/together.ts';

const sampleTasks: TaskRecord[] = [
  {
    id: 'TSK-901',
    title: 'Prepare board compliance pack',
    description: 'Export official Excel and PDF reports.',
    status: 'done',
    priority: 'high',
    assignee: 'Sinta Wijaya',
    project: 'Audit Q4',
    dueDate: '2026-12-01',
    estimatedHours: 3.5,
    updatedAt: 1796038000000,
    deletedAt: null,
    syncStatus: 'synced',
  },
  {
    id: 'TSK-902',
    title: 'Deleted draft task',
    description: 'Should be excluded from official exports.',
    status: 'todo',
    priority: 'low',
    assignee: 'Bima Santoso',
    project: 'Audit Q4',
    dueDate: '2026-12-02',
    estimatedHours: 1.0,
    updatedAt: 1796038100000,
    deletedAt: 1796038200000,
    syncStatus: 'pending',
  },
];

const sampleLogs: SyncLogRecord[] = [
  {
    id: 'SYNC-1',
    direction: 'bidirectional',
    pushedCount: 1,
    pulledCount: 0,
    conflictsResolved: 0,
    status: 'success',
    message: 'Synchronized with Google Drive appDataFolder',
    createdAt: 1796038200000,
  },
];

test('buildExportRows filters out soft-deleted tasks and formats status labels', () => {
  const rows = buildExportRows(sampleTasks);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].id, 'TSK-901');
  assert.equal(rows[0].status, 'Completed');
  assert.equal(rows[0].priority, 'High');
});

test('buildOfficialWorkbook generates multi-sheet XLSX workbook with Admin branding', () => {
  const workbook = buildOfficialWorkbook({
    tasks: sampleTasks,
    config: {
      ...DEFAULT_APP_CONFIG,
      exportOrgName: 'Together Enterprise Demo',
    },
    syncLogs: sampleLogs,
    generatedBy: 'qa@together.app',
  });

  assert.deepEqual(workbook.SheetNames, ['Tasks Register', 'Summary Metrics', 'Sync Audit Log']);
  const firstSheetRows = XLSX.utils.sheet_to_json<string[]>(workbook.Sheets['Tasks Register'], {
    header: 1,
  });
  assert.equal(firstSheetRows[0][0], 'Together Enterprise Demo');
  assert.equal(firstSheetRows[5][1], 'TSK-901');
});

test('buildExportRows supports Indonesian (id) and Arabic (ar) localization', () => {
  const idRows = buildExportRows(sampleTasks, 'id');
  assert.equal(idRows[0].status, 'Selesai');
  assert.equal(idRows[0].priority, 'Tinggi');

  const arRows = buildExportRows(sampleTasks, 'ar');
  assert.equal(arRows[0].status, 'مكتمل');
  assert.equal(arRows[0].priority, 'عالية');
});
