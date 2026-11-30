import { useMemo, useState } from 'react';
import {
  Download,
  FileSpreadsheet,
  FileText,
  Globe,
  Pencil,
  Search,
  Trash2,
  Wifi,
  WifiOff,
} from 'lucide-react';
import type {
  AppConfigMap,
  AppLocale,
  ConnectionMode,
  SyncLogRecord,
  TaskPriority,
  TaskRecord,
  TaskStatus,
} from '../types/together.ts';
import type { LocaleStrings } from '../i18n/translations.ts';
import { exportOfficialExcel, exportOfficialPdf } from '../export/officialExporter.ts';

interface TasksWorkspaceProps {
  tasks: TaskRecord[];
  config: AppConfigMap;
  strings: LocaleStrings;
  locale: AppLocale;
  syncLogs: SyncLogRecord[];
  loading: boolean;
  connectionMode: ConnectionMode;
  userEmail: string | null;
  onLocaleChange: (locale: AppLocale) => Promise<void>;
  onConnectionModeChange: (mode: ConnectionMode) => void;
  onCreateTask: () => void;
  onEditTask: (task: TaskRecord) => void;
  onStatusChange: (task: TaskRecord, status: TaskStatus) => Promise<void>;
  onRequestDeleteTask: (task: TaskRecord) => void;
  onExportSuccess: (format: 'PDF' | 'Excel') => void;
}

const AVATAR_MAP: Record<string, string> = {
  'Nadia Kusuma': '/src/assets/images/avatar_lead_engineer_1796038134841.jpg',
  'Rama Pratama': '/src/assets/images/avatar_product_lead_1796038134806.jpg',
  'Bima Santoso': '/src/assets/images/avatar_devops_architect_1796038135091.jpg',
  'Sinta Wijaya': '/src/assets/images/avatar_lead_engineer_1796038134841.jpg',
};

function priorityClass(priority: TaskPriority): string {
  switch (priority) {
    case 'critical':
      return 'text-red-700 font-semibold';
    case 'high':
      return 'text-amber-700 font-medium';
    case 'medium':
      return 'text-slate-700';
    case 'low':
      return 'text-slate-500';
  }
}

function syncClass(syncStatus: TaskRecord['syncStatus']): string {
  switch (syncStatus) {
    case 'synced':
      return 'text-emerald-700';
    case 'conflictResolved':
      return 'text-blue-700';
    case 'pending':
      return 'text-amber-700';
  }
}

export function TasksWorkspace({
  tasks,
  config,
  strings,
  locale,
  syncLogs,
  loading,
  connectionMode,
  userEmail,
  onLocaleChange,
  onConnectionModeChange,
  onCreateTask,
  onEditTask,
  onStatusChange,
  onRequestDeleteTask,
  onExportSuccess,
}: TasksWorkspaceProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | TaskStatus>('all');
  const [failedAvatars, setFailedAvatars] = useState<Record<string, boolean>>({});

  const activeTasks = useMemo(
    () => tasks.filter((t) => t.deletedAt === null),
    [tasks]
  );

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return activeTasks.filter((task) => {
      if (statusFilter !== 'all' && task.status !== statusFilter) return false;
      if (!q) return true;
      return (
        task.title.toLowerCase().includes(q) ||
        task.project.toLowerCase().includes(q) ||
        task.assignee.toLowerCase().includes(q) ||
        task.id.toLowerCase().includes(q)
      );
    });
  }, [activeTasks, searchQuery, statusFilter]);

  const metrics = useMemo(() => {
    const total = activeTasks.length;
    const completed = activeTasks.filter((t) => t.status === 'done').length;
    const pendingSync = activeTasks.filter((t) => t.syncStatus === 'pending').length;
    const totalHours = activeTasks.reduce((sum, t) => sum + Number(t.estimatedHours || 0), 0);
    return { total, completed, pendingSync, totalHours };
  }, [activeTasks]);

  const handleExportPdf = () => {
    exportOfficialPdf({
      tasks: activeTasks,
      config,
      syncLogs,
      generatedBy: userEmail || strings.workspace.footerOffline,
      locale,
    });
    onExportSuccess('PDF');
  };

  const handleExportExcel = () => {
    exportOfficialExcel({
      tasks: activeTasks,
      config,
      syncLogs,
      generatedBy: userEmail || strings.workspace.footerOffline,
      locale,
    });
    onExportSuccess('Excel');
  };

  return (
    <div className="space-y-6">
      {/* Workspace Hero, Language Switcher & Dual Mode Toolbar */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl space-y-1.5">
            <p className="text-xs font-medium text-slate-500">
              {config.workspaceTitle}
            </p>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 text-balance">
              {config.heroHeadline}
            </h1>
            <p className="text-sm leading-relaxed text-slate-600">
              {config.heroSubheadline}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {/* 3-Language Switcher (ID default, EN, AR) */}
            <div
              className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-100 p-1"
              role="group"
              aria-label="Language Selector"
            >
              <Globe className="mx-1.5 h-3.5 w-3.5 text-slate-500 shrink-0" />
              {(
                [
                  ['id', 'ID'],
                  ['en', 'EN'],
                  ['ar', 'AR'],
                ] as const
              ).map(([code, shortLabel]) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => void onLocaleChange(code)}
                  className={`rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    locale === code
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {shortLabel}
                </button>
              ))}
            </div>

            {/* Dual Mode Switcher */}
            <div
              className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-100 p-1"
              role="group"
              aria-label="Workspace Connection Mode"
            >
              <button
                type="button"
                onClick={() => onConnectionModeChange('offline')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  connectionMode === 'offline'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <WifiOff className="h-3.5 w-3.5" />
                {strings.workspace.offlineMode}
              </button>
              <button
                type="button"
                onClick={() => onConnectionModeChange('online')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  connectionMode === 'online'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Wifi className="h-3.5 w-3.5" />
                {strings.workspace.onlineMode}
              </button>
            </div>

            <button
              type="button"
              onClick={handleExportPdf}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <FileText className="h-3.5 w-3.5" />
              {strings.workspace.exportPdf}
            </button>

            <button
              type="button"
              onClick={handleExportExcel}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              {strings.workspace.exportExcel}
            </button>
          </div>
        </div>

        {/* Clean Tabular KPI Strip */}
        <div className="mt-6 grid grid-cols-2 gap-4 border-t border-slate-200 pt-5 sm:grid-cols-4">
          <div>
            <p className="text-xs font-medium text-slate-500">{strings.workspace.activeTasks}</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
              {metrics.total}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">{strings.workspace.completed}</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-emerald-700 tabular-nums">
              {metrics.completed}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">{strings.workspace.pendingSync}</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-amber-700 tabular-nums">
              {metrics.pendingSync}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">{strings.workspace.plannedEffort}</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
              {metrics.totalHours.toFixed(1)}h
            </p>
          </div>
        </div>
      </section>

      {/* Filter Toolbar & High-Density Task Register */}
      <section className="rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
            {(
              [
                ['all', strings.workspace.filterAll],
                ['todo', strings.status.todo],
                ['inProgress', strings.status.inProgress],
                ['review', strings.status.review],
                ['done', strings.status.done],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => setStatusFilter(value)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  statusFilter === value
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute start-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={strings.workspace.searchPlaceholder}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 ps-8 pe-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        {loading ? (
          <div className="divide-y divide-slate-100 p-4">
            {[1, 2, 3, 4].map((row) => (
              <div key={row} className="flex items-center justify-between py-3">
                <div className="h-4 w-2/5 animate-pulse rounded bg-slate-100" />
                <div className="h-4 w-1/4 animate-pulse rounded bg-slate-100" />
              </div>
            ))}
          </div>
        ) : filteredTasks.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <Download className="mx-auto h-7 w-7 text-slate-300" />
            <h3 className="mt-3 text-sm font-semibold text-slate-900">
              {strings.workspace.emptyTitle}
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              {strings.workspace.emptyBody}
            </p>
            <button
              type="button"
              onClick={onCreateTask}
              style={{ backgroundColor: config.accentColor }}
              className="mt-4 rounded-lg px-4 py-2 text-xs font-semibold text-white hover:opacity-90 whitespace-nowrap shrink-0"
            >
              {strings.workspace.logFirstTask}
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-start">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-semibold text-slate-500">
                  <th className="py-2.5 ps-4 pe-3 text-start">{strings.workspace.colTaskWorkstream}</th>
                  <th className="px-3 py-2.5 text-start">{strings.workspace.colAssignee}</th>
                  <th className="px-3 py-2.5 text-start">{strings.workspace.colStatus}</th>
                  <th className="px-3 py-2.5 text-start">{strings.workspace.colPriority}</th>
                  <th className="px-3 py-2.5 text-end">{strings.workspace.colDueDate}</th>
                  <th className="px-3 py-2.5 text-end">{strings.workspace.colHours}</th>
                  <th className="px-3 py-2.5 text-start">{strings.workspace.colSyncState}</th>
                  <th className="py-2.5 ps-3 pe-4 text-end">{strings.workspace.colActions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredTasks.map((task) => {
                  const avatarSrc = AVATAR_MAP[task.assignee];
                  const showFallbackAvatar = !avatarSrc || failedAvatars[task.assignee];

                  return (
                    <tr
                      key={task.id}
                      className="transition-colors hover:bg-slate-50/80"
                    >
                      <td className="py-3 ps-4 pe-3">
                        <div className="font-medium text-slate-900">{task.title}</div>
                        <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-500">
                          <span className="font-mono tabular-nums">{task.id}</span>
                          <span aria-hidden="true">·</span>
                          <span>{task.project}</span>
                        </div>
                      </td>

                      <td className="px-3 py-3 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          {showFallbackAvatar ? (
                            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-200 text-[10px] font-semibold text-slate-700">
                              {task.assignee
                                .split(' ')
                                .map((part) => part[0])
                                .join('')
                                .slice(0, 2)}
                            </span>
                          ) : (
                            <img
                              src={avatarSrc}
                              alt={task.assignee}
                              referrerPolicy="no-referrer"
                              onError={() =>
                                setFailedAvatars((prev) => ({
                                  ...prev,
                                  [task.assignee]: true,
                                }))
                              }
                              className="h-6 w-6 shrink-0 rounded-full object-cover border border-slate-200"
                            />
                          )}
                          <span className="text-slate-700">{task.assignee}</span>
                        </div>
                      </td>

                      <td className="px-3 py-3 whitespace-nowrap">
                        <select
                          aria-label={`${strings.workspace.colStatus}: ${task.title}`}
                          value={task.status}
                          onChange={(e) =>
                            void onStatusChange(task, e.target.value as TaskStatus)
                          }
                          className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-700 focus:border-slate-900 focus:outline-none"
                        >
                          <option value="todo">{strings.status.todo}</option>
                          <option value="inProgress">{strings.status.inProgress}</option>
                          <option value="review">{strings.status.review}</option>
                          <option value="done">{strings.status.done}</option>
                        </select>
                      </td>

                      <td className="px-3 py-3 whitespace-nowrap">
                        <span className={priorityClass(task.priority)}>
                          {strings.priority[task.priority]}
                        </span>
                      </td>

                      <td className="px-3 py-3 text-end font-mono text-slate-600 tabular-nums whitespace-nowrap">
                        {task.dueDate}
                      </td>

                      <td className="px-3 py-3 text-end font-mono text-slate-700 tabular-nums whitespace-nowrap">
                        {task.estimatedHours.toFixed(1)}h
                      </td>

                      <td className="px-3 py-3 whitespace-nowrap">
                        <span className={`font-medium ${syncClass(task.syncStatus)}`}>
                          {strings.syncState[task.syncStatus]}
                        </span>
                      </td>

                      <td className="py-3 ps-3 pe-4 text-end whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onEditTask(task)}
                            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                            aria-label={`${strings.taskModal.editTitlePrefix} ${task.title}`}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onRequestDeleteTask(task)}
                            className="rounded-md p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-700"
                            aria-label={`${strings.confirmModal.deleteTaskConfirm} ${task.title}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
