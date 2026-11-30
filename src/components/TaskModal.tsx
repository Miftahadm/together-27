import { useState, useEffect, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type { LocaleStrings } from '../i18n/translations.ts';
import type { TaskPriority, TaskRecord, TaskStatus } from '../types/together.ts';

interface TaskModalProps {
  open: boolean;
  editingTask: TaskRecord | null;
  accentColor: string;
  strings: LocaleStrings;
  onSave: (task: TaskRecord) => Promise<void>;
  onClose: () => void;
}

const TEAM_MEMBERS = [
  'Nadia Kusuma',
  'Rama Pratama',
  'Bima Santoso',
  'Sinta Wijaya',
];

export function TaskModal({
  open,
  editingTask,
  accentColor,
  strings,
  onSave,
  onClose,
}: TaskModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [project, setProject] = useState('Core Operations');
  const [assignee, setAssignee] = useState(TEAM_MEMBERS[0]);
  const [status, setStatus] = useState<TaskStatus>('todo');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [dueDate, setDueDate] = useState('2026-12-10');
  const [estimatedHours, setEstimatedHours] = useState('4.0');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (editingTask) {
      setTitle(editingTask.title);
      setDescription(editingTask.description);
      setProject(editingTask.project);
      setAssignee(editingTask.assignee);
      setStatus(editingTask.status);
      setPriority(editingTask.priority);
      setDueDate(editingTask.dueDate);
      setEstimatedHours(String(editingTask.estimatedHours));
    } else {
      setTitle('');
      setDescription('');
      setProject('Core Operations');
      setAssignee(TEAM_MEMBERS[0]);
      setStatus('todo');
      setPriority('medium');
      setDueDate('2026-12-10');
      setEstimatedHours('4.0');
    }
  }, [open, editingTask]);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    try {
      const now = Date.now();
      const record: TaskRecord = {
        id: editingTask ? editingTask.id : `TSK-${Math.floor(1000 + Math.random() * 9000)}`,
        title: title.trim(),
        description: description.trim(),
        status,
        priority,
        assignee: assignee.trim() || TEAM_MEMBERS[0],
        project: project.trim() || 'Core Operations',
        dueDate: dueDate || '2026-12-10',
        estimatedHours: Math.max(0.5, Number(estimatedHours) || 1),
        updatedAt: now,
        deletedAt: null,
        syncStatus: 'pending',
      };
      await onSave(record);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="task-modal-title"
    >
      <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 pb-4">
          <h3 id="task-modal-title" className="text-base font-semibold text-slate-900">
            {editingTask
              ? `${strings.taskModal.editTitlePrefix} · ${editingTask.id}`
              : strings.taskModal.createTitle}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label={strings.taskModal.cancel}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700">
              {strings.taskModal.titleLabel}
            </label>
            <input
              name="title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={strings.taskModal.titlePlaceholder}
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">
              {strings.taskModal.descriptionLabel}
            </label>
            <textarea
              name="description"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={strings.taskModal.descriptionPlaceholder}
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">
                {strings.taskModal.projectLabel}
              </label>
              <input
                name="project"
                type="text"
                value={project}
                onChange={(e) => setProject(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                {strings.taskModal.assigneeLabel}
              </label>
              <select
                name="assignee"
                value={assignee}
                onChange={(e) => setAssignee(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
              >
                {TEAM_MEMBERS.map((member) => (
                  <option key={member} value={member}>
                    {member}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div>
              <label className="block text-xs font-medium text-slate-700">
                {strings.taskModal.statusLabel}
              </label>
              <select
                name="status"
                value={status}
                onChange={(e) => setStatus(e.target.value as TaskStatus)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
              >
                <option value="todo">{strings.status.todo}</option>
                <option value="inProgress">{strings.status.inProgress}</option>
                <option value="review">{strings.status.review}</option>
                <option value="done">{strings.status.done}</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                {strings.taskModal.priorityLabel}
              </label>
              <select
                name="priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
              >
                <option value="low">{strings.priority.low}</option>
                <option value="medium">{strings.priority.medium}</option>
                <option value="high">{strings.priority.high}</option>
                <option value="critical">{strings.priority.critical}</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                {strings.taskModal.dueDateLabel}
              </label>
              <input
                name="dueDate"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-900 tabular-nums focus:border-slate-900 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                {strings.taskModal.hoursLabel}
              </label>
              <input
                name="estimatedHours"
                type="number"
                step="0.5"
                min="0.5"
                value={estimatedHours}
                onChange={(e) => setEstimatedHours(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-900 tabular-nums focus:border-slate-900 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              {strings.taskModal.cancel}
            </button>
            <button
              type="submit"
              disabled={saving}
              style={{ backgroundColor: accentColor }}
              className="rounded-lg px-4 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-90 whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              {saving
                ? strings.taskModal.saving
                : editingTask
                ? strings.taskModal.saveChanges
                : strings.taskModal.saveTask}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
