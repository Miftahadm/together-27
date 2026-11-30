import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import type { AppConfigMap, AppLocale, SyncLogRecord, TaskRecord } from '../types/together.ts';
import { TRANSLATIONS } from '../i18n/translations.ts';

export interface OfficialExportPayload {
  tasks: TaskRecord[];
  config: AppConfigMap;
  syncLogs: SyncLogRecord[];
  generatedBy: string;
  locale?: AppLocale;
}

export function buildExportRows(tasks: TaskRecord[], locale: AppLocale = 'en') {
  const dict = TRANSLATIONS[locale];
  return tasks
    .filter((t) => t.deletedAt === null)
    .map((task, idx) => ({
      index: idx + 1,
      id: task.id,
      title: task.title,
      project: task.project,
      assignee: task.assignee,
      status: dict.status[task.status],
      priority: dict.priority[task.priority],
      dueDate: task.dueDate,
      estimatedHours: task.estimatedHours,
      syncStatus: dict.syncState[task.syncStatus],
      updatedAt: new Date(task.updatedAt).toISOString().slice(0, 16).replace('T', ' '),
    }));
}

export function exportOfficialPdf(payload: OfficialExportPayload): Blob {
  const { tasks, config, generatedBy } = payload;
  const activeLocale = payload.locale ?? config.activeLocale ?? 'id';
  const dict = TRANSLATIONS[activeLocale];
  const activeTasks = tasks.filter((t) => t.deletedAt === null);
  const completedCount = activeTasks.filter((t) => t.status === 'done').length;
  const totalHours = activeTasks.reduce((sum, t) => sum + Number(t.estimatedHours || 0), 0);

  const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const timestamp = new Date().toISOString().slice(0, 19).replace('T', ' ') + ' UTC';

  // Official Header Block
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 74, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.text(config.exportOrgName || config.appName, 36, 30);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(203, 213, 225);
  doc.text(config.exportHeaderTitle || dict.defaults.exportHeaderTitle, 36, 50);

  doc.setFontSize(9);
  doc.text(`${timestamp}`, pageWidth - 36, 30, { align: 'right' });
  doc.text(`${generatedBy}`, pageWidth - 36, 48, { align: 'right' });

  // Executive Summary Strip
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text(
    `${dict.workspace.activeTasks}: ${activeTasks.length}    |    ${dict.workspace.completed}: ${completedCount}    |    ${dict.workspace.plannedEffort}: ${totalHours.toFixed(1)} hrs`,
    36,
    98
  );

  const rows = buildExportRows(tasks, activeLocale).map((row) => [
    String(row.index),
    row.title,
    row.project,
    row.assignee,
    row.status,
    row.priority,
    row.dueDate,
    `${row.estimatedHours.toFixed(1)}h`,
    row.syncStatus,
  ]);

  autoTable(doc, {
    startY: 112,
    head: [
      [
        '#',
        dict.taskModal.titleLabel,
        dict.taskModal.projectLabel,
        dict.workspace.colAssignee,
        dict.workspace.colStatus,
        dict.workspace.colPriority,
        dict.workspace.colDueDate,
        dict.workspace.colHours,
        dict.workspace.colSyncState,
      ],
    ],
    body: rows,
    theme: 'grid',
    styles: {
      fontSize: 8.5,
      cellPadding: 6,
      textColor: [30, 41, 59],
      lineColor: [226, 232, 240],
      lineWidth: 0.5,
    },
    headStyles: {
      fillColor: [30, 41, 59],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    columnStyles: {
      0: { cellWidth: 26, halign: 'right' },
      7: { cellWidth: 46, halign: 'right' },
    },
    didDrawPage: (data) => {
      const pageCount = doc.getNumberOfPages();
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.text(
        `${config.footerCopy} — ${data.pageNumber} / ${pageCount}`,
        36,
        doc.internal.pageSize.getHeight() - 20
      );
    },
  });

  const fileSlug = (config.appName || 'together').toLowerCase().replace(/[^a-z0-9]+/g, '-');
  doc.save(`${fileSlug}-official-report-${new Date().toISOString().slice(0, 10)}.pdf`);
  return doc.output('blob');
}

export function buildOfficialWorkbook(payload: OfficialExportPayload): XLSX.WorkBook {
  const { tasks, config, syncLogs, generatedBy } = payload;
  const activeLocale = payload.locale ?? config.activeLocale ?? 'en';
  const dict = TRANSLATIONS[activeLocale];
  const rows = buildExportRows(tasks, activeLocale);

  const taskSheetData = [
    [config.exportOrgName || config.appName],
    [config.exportHeaderTitle || dict.defaults.exportHeaderTitle],
    [`UTC: ${new Date().toISOString()}`, `${generatedBy}`],
    [],
    [
      'No',
      'Task ID',
      dict.taskModal.titleLabel,
      dict.taskModal.projectLabel,
      dict.workspace.colAssignee,
      dict.workspace.colStatus,
      dict.workspace.colPriority,
      dict.workspace.colDueDate,
      dict.workspace.colHours,
      dict.workspace.colSyncState,
      dict.sync.colTimestamp,
    ],
    ...rows.map((r) => [
      r.index,
      r.id,
      r.title,
      r.project,
      r.assignee,
      r.status,
      r.priority,
      r.dueDate,
      r.estimatedHours,
      r.syncStatus,
      r.updatedAt,
    ]),
  ];

  const taskSheet = XLSX.utils.aoa_to_sheet(taskSheetData);
  taskSheet['!cols'] = [
    { wch: 5 },
    { wch: 16 },
    { wch: 36 },
    { wch: 20 },
    { wch: 18 },
    { wch: 16 },
    { wch: 12 },
    { wch: 13 },
    { wch: 11 },
    { wch: 16 },
    { wch: 18 },
  ];

  const activeTasks = tasks.filter((t) => t.deletedAt === null);
  const summarySheetData = [
    ['Metric', 'Value'],
    [dict.admin.exportOrg, config.exportOrgName || config.appName],
    [dict.workspace.activeTasks, activeTasks.length],
    [dict.status.todo, activeTasks.filter((t) => t.status === 'todo').length],
    [dict.status.inProgress, activeTasks.filter((t) => t.status === 'inProgress').length],
    [dict.status.review, activeTasks.filter((t) => t.status === 'review').length],
    [dict.status.done, activeTasks.filter((t) => t.status === 'done').length],
    [
      dict.workspace.plannedEffort,
      activeTasks.reduce((s, t) => s + Number(t.estimatedHours || 0), 0),
    ],
  ];
  const summarySheet = XLSX.utils.aoa_to_sheet(summarySheetData);
  summarySheet['!cols'] = [{ wch: 28 }, { wch: 24 }];

  const syncSheetData = [
    [
      'Sync ID',
      dict.sync.colDirection,
      dict.sync.colPushed,
      dict.sync.colPulled,
      dict.sync.colConflicts,
      dict.sync.colOutcome,
      dict.sync.colSummary,
      dict.sync.colTimestamp,
    ],
    ...syncLogs.map((log) => [
      log.id,
      log.direction,
      log.pushedCount,
      log.pulledCount,
      log.conflictsResolved,
      log.status,
      log.message,
      new Date(log.createdAt).toISOString(),
    ]),
  ];
  const syncSheet = XLSX.utils.aoa_to_sheet(syncSheetData);
  syncSheet['!cols'] = [
    { wch: 18 },
    { wch: 14 },
    { wch: 9 },
    { wch: 9 },
    { wch: 18 },
    { wch: 10 },
    { wch: 42 },
    { wch: 24 },
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, taskSheet, 'Tasks Register');
  XLSX.utils.book_append_sheet(wb, summarySheet, 'Summary Metrics');
  XLSX.utils.book_append_sheet(wb, syncSheet, 'Sync Audit Log');
  return wb;
}

export function exportOfficialExcel(payload: OfficialExportPayload): ArrayBuffer {
  const wb = buildOfficialWorkbook(payload);
  const fileSlug = (payload.config.appName || 'together').toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const fileName = `${fileSlug}-official-workbook-${new Date().toISOString().slice(0, 10)}.xlsx`;
  XLSX.writeFile(wb, fileName);
  return XLSX.write(wb, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer;
}
