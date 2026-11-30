import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Database, RotateCcw, Save, Sliders, Upload } from 'lucide-react';
import { DEFAULT_APP_CONFIG, sqliteEngine } from '../db/sqliteEngine.ts';
import type { LocaleStrings } from '../i18n/translations.ts';
import { TRANSLATIONS } from '../i18n/translations.ts';
import type { AppConfigMap, AppLocale } from '../types/together.ts';

interface AdminCmsPanelProps {
  config: AppConfigMap;
  strings: LocaleStrings;
  onConfigSaved: () => Promise<void>;
}

const ACCENT_SWATCHES = [
  { label: 'Cobalt Blue', value: '#1d4ed8' },
  { label: 'Deep Slate', value: '#0f172a' },
  { label: 'Forest Emerald', value: '#047857' },
  { label: 'Indigo Steel', value: '#4338ca' },
  { label: 'Crimson Signal', value: '#be123c' },
];

export function AdminCmsPanel({
  config,
  strings,
  onConfigSaved,
}: AdminCmsPanelProps) {
  const [draft, setDraft] = useState<AppConfigMap>(config);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [dbStats, setDbStats] = useState<{
    totalTasks: number;
    activeTasks: number;
    pendingSyncCount: number;
    configRows: number;
    databaseBytes: number;
  } | null>(null);

  useEffect(() => {
    setDraft(config);
  }, [config]);

  useEffect(() => {
    let active = true;
    const loadStats = async () => {
      const diag = await sqliteEngine.getDiagnostics();
      if (active) setDbStats(diag);
    };
    void loadStats();
    return () => {
      active = false;
    };
  }, [config]);

  const handleSaveConfig = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaveMessage(null);
    try {
      await sqliteEngine.updateConfigValues(draft);
      await onConfigSaved();
      const diag = await sqliteEngine.getDiagnostics();
      setDbStats(diag);
      setSaveMessage(strings.admin.studioDesc);
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefaults = async () => {
    setSaving(true);
    try {
      await sqliteEngine.updateConfigValues(DEFAULT_APP_CONFIG);
      setDraft(DEFAULT_APP_CONFIG);
      await onConfigSaved();
      setSaveMessage(strings.admin.restoreDefaults);
    } finally {
      setSaving(false);
    }
  };

  const handleLogoUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 512 * 1024) {
      setSaveMessage('Max 512 KB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setDraft((prev) => ({ ...prev, logoUrl: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDownloadSqliteBinary = async () => {
    const bytes = await sqliteEngine.exportDatabaseBinary();
    const copy = new Uint8Array(bytes.byteLength);
    copy.set(bytes);
    const blob = new Blob([copy.buffer], { type: 'application/x-sqlite3' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `together-local-db-${new Date().toISOString().slice(0, 10)}.sqlite`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-5">
        <Sliders className="h-5 w-5 text-slate-700 shrink-0" />
        <div>
          <h2 className="text-base font-bold text-slate-900">
            {strings.admin.studioTitle}
          </h2>
          <p className="text-xs text-slate-500">
            {strings.admin.studioDesc}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Main Live Branding & Copy Editor */}
        <form
          onSubmit={handleSaveConfig}
          className="space-y-5 rounded-xl border border-slate-200 bg-white p-6 lg:col-span-2"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-slate-700">
                {strings.admin.brandName}
              </label>
              <input
                type="text"
                value={draft.appName}
                onChange={(e) => setDraft({ ...draft, appName: e.target.value })}
                className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                {strings.admin.sectionKicker}
              </label>
              <input
                type="text"
                value={draft.workspaceTitle}
                onChange={(e) => setDraft({ ...draft, workspaceTitle: e.target.value })}
                className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                {strings.admin.defaultLanguageLabel}
              </label>
              <select
                value={draft.activeLocale}
                onChange={(e) => {
                  const nextLocale = e.target.value as AppLocale;
                  setDraft({
                    ...draft,
                    activeLocale: nextLocale,
                    ...TRANSLATIONS[nextLocale].defaults,
                  });
                }}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
              >
                <option value="id">Bahasa Indonesia (Default)</option>
                <option value="en">English</option>
                <option value="ar">العربية (Arabic RTL)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">
              {strings.admin.heroHeadline}
            </label>
            <input
              type="text"
              value={draft.heroHeadline}
              onChange={(e) => setDraft({ ...draft, heroHeadline: e.target.value })}
              className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">
              {strings.admin.heroSubheadline}
            </label>
            <textarea
              rows={2}
              value={draft.heroSubheadline}
              onChange={(e) => setDraft({ ...draft, heroSubheadline: e.target.value })}
              className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
            />
          </div>

          {/* Logo & Accent Color */}
          <div className="grid grid-cols-1 gap-5 border-t border-slate-200 pt-5 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">
                {strings.admin.logoAsset}
              </label>
              <div className="mt-2 flex items-center gap-3">
                <img
                  src={draft.logoUrl}
                  alt={draft.appName}
                  referrerPolicy="no-referrer"
                  className="h-11 w-11 shrink-0 rounded-lg border border-slate-200 object-cover bg-white"
                />
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0">
                  <Upload className="h-3.5 w-3.5" />
                  {strings.admin.uploadLogo}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleLogoUpload}
                    className="hidden"
                  />
                </label>
              </div>
              <input
                type="text"
                value={draft.logoUrl}
                onChange={(e) => setDraft({ ...draft, logoUrl: e.target.value })}
                className="mt-2 w-full rounded-lg border border-slate-200 px-3 py-1.5 font-mono text-xs text-slate-600 focus:border-slate-900 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                {strings.admin.accentColor}
              </label>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                {ACCENT_SWATCHES.map((swatch) => (
                  <button
                    key={swatch.value}
                    type="button"
                    onClick={() => setDraft({ ...draft, accentColor: swatch.value })}
                    className={`h-8 w-8 rounded-lg border transition-transform ${
                      draft.accentColor === swatch.value
                        ? 'scale-105 border-slate-900 ring-2 ring-slate-900/20'
                        : 'border-slate-200'
                    }`}
                    style={{ backgroundColor: swatch.value }}
                    title={swatch.label}
                    aria-label={swatch.label}
                  />
                ))}
                <input
                  type="color"
                  value={draft.accentColor}
                  onChange={(e) => setDraft({ ...draft, accentColor: e.target.value })}
                  className="h-8 w-10 cursor-pointer rounded border border-slate-200 bg-white p-0.5"
                  aria-label={strings.admin.accentColor}
                />
              </div>
              <p className="mt-2 font-mono text-xs text-slate-500">
                {strings.admin.activeHex}: {draft.accentColor}
              </p>
            </div>
          </div>

          {/* Official Export & Encrypted Secret */}
          <div className="grid grid-cols-1 gap-4 border-t border-slate-200 pt-5 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">
                {strings.admin.exportOrg}
              </label>
              <input
                type="text"
                value={draft.exportOrgName}
                onChange={(e) => setDraft({ ...draft, exportOrgName: e.target.value })}
                className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                {strings.admin.exportSubtitle}
              </label>
              <input
                type="text"
                value={draft.exportHeaderTitle}
                onChange={(e) => setDraft({ ...draft, exportHeaderTitle: e.target.value })}
                className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                {strings.admin.footerCopy}
              </label>
              <input
                type="text"
                value={draft.footerCopy}
                onChange={(e) => setDraft({ ...draft, footerCopy: e.target.value })}
                className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                {strings.admin.encryptedKey}
              </label>
              <input
                type="text"
                value={draft.encryptedWorkspaceKey}
                onChange={(e) =>
                  setDraft({ ...draft, encryptedWorkspaceKey: e.target.value })
                }
                className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
              />
            </div>
          </div>

          {saveMessage && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs text-emerald-900">
              {saveMessage}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={() => void handleResetDefaults()}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {strings.admin.restoreDefaults}
            </button>

            <button
              type="submit"
              disabled={saving}
              style={{ backgroundColor: draft.accentColor }}
              className="inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-90 whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              <Save className="h-3.5 w-3.5" />
              {saving ? strings.admin.applying : strings.admin.applyChanges}
            </button>
          </div>
        </form>

        {/* Local SQLite Storage Inspector */}
        <div className="space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Database className="h-4 w-4 text-slate-700" />
              <h3 className="text-sm font-semibold text-slate-900">
                {strings.admin.sqliteTitle}
              </h3>
            </div>

            {dbStats && (
              <dl className="space-y-2.5 text-xs tabular-nums">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <dt className="text-slate-500">{strings.admin.activeTasksCount}</dt>
                  <dd className="font-mono font-semibold text-slate-900">{dbStats.activeTasks}</dd>
                </div>
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <dt className="text-slate-500">{strings.admin.pendingSyncRows}</dt>
                  <dd className="font-mono font-semibold text-amber-700">{dbStats.pendingSyncCount}</dd>
                </div>
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <dt className="text-slate-500">{strings.admin.configKeysStored}</dt>
                  <dd className="font-mono font-semibold text-slate-900">{dbStats.configRows}</dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-slate-500">{strings.admin.sqliteBinarySize}</dt>
                  <dd className="font-mono font-semibold text-slate-900">
                    {(dbStats.databaseBytes / 1024).toFixed(1)} KB
                  </dd>
                </div>
              </dl>
            )}

            <button
              type="button"
              onClick={() => void handleDownloadSqliteBinary()}
              className="w-full rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              {strings.admin.exportSqliteBtn}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
