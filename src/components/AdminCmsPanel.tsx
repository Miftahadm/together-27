import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Database, KeyRound, Lock, RotateCcw, Save, Shield, Upload } from 'lucide-react';
import { DEFAULT_APP_CONFIG, sqliteEngine } from '../db/sqliteEngine.ts';
import type { LocaleStrings } from '../i18n/translations.ts';
import { TRANSLATIONS } from '../i18n/translations.ts';
import type { AppConfigMap, AppLocale } from '../types/together.ts';

interface AdminCmsPanelProps {
  config: AppConfigMap;
  strings: LocaleStrings;
  adminToken: string | null;
  onAdminTokenChange: (token: string | null) => void;
  onConfigSaved: () => Promise<void>;
}

interface AdminAuthStatus {
  isClaimed: boolean;
  envOverrideActive: boolean;
  hasPinConfigured: boolean;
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
  adminToken,
  onAdminTokenChange,
  onConfigSaved,
}: AdminCmsPanelProps) {
  const [authStatus, setAuthStatus] = useState<AdminAuthStatus | null>(null);
  const [secretInput, setSecretInput] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

  const [draft, setDraft] = useState<AppConfigMap>(config);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [newPin, setNewPin] = useState('');
  const [pinMessage, setPinMessage] = useState<string | null>(null);
  const [pinError, setPinError] = useState<string | null>(null);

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
    const loadStatusAndStats = async () => {
      try {
        const res = await fetch('/api/admin/status');
        if (res.ok && active) {
          setAuthStatus((await res.json()) as AdminAuthStatus);
        }
      } catch {
        // Offline fallback
      }
      const diag = await sqliteEngine.getDiagnostics();
      if (active) setDbStats(diag);
    };
    void loadStatusAndStats();
    return () => {
      active = false;
    };
  }, [adminToken]);

  const handleClaimOrLogin = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthBusy(true);
    try {
      const endpoint = authStatus && !authStatus.isClaimed ? '/api/admin/claim' : '/api/admin/login';
      const bodyKey = endpoint === '/api/admin/claim' ? 'passcode' : 'secret';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ [bodyKey]: secretInput }),
      });
      const data = (await res.json()) as {
        token?: string;
        error?: string;
        hasPinConfigured?: boolean;
      };
      if (!res.ok || !data.token) {
        setAuthError(data.error || 'Authentication failed.');
        return;
      }
      onAdminTokenChange(data.token);
      setSecretInput('');
      setAuthStatus((prev) =>
        prev
          ? { ...prev, isClaimed: true, hasPinConfigured: Boolean(data.hasPinConfigured) }
          : { isClaimed: true, envOverrideActive: false, hasPinConfigured: Boolean(data.hasPinConfigured) }
      );
    } catch {
      setAuthError('Unable to reach server for Admin verification.');
    } finally {
      setAuthBusy(false);
    }
  };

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

  const handleSetPin = async (e: FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    setPinError(null);
    setPinMessage(null);

    try {
      const res = await fetch('/api/admin/pin', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ pin: newPin }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setPinError(data.error || 'Failed to update Admin PIN.');
        return;
      }
      setNewPin('');
      setPinMessage(strings.admin.rotatePin);
      setAuthStatus((prev) => (prev ? { ...prev, hasPinConfigured: true } : prev));
    } catch {
      setPinError('Failed to save Admin PIN.');
    }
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

  if (!adminToken) {
    const needsFirstRunClaim = authStatus && !authStatus.isClaimed;

    return (
      <div className="mx-auto max-w-lg rounded-xl border border-slate-200 bg-white p-8">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-900">
            <Lock className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {needsFirstRunClaim ? strings.admin.firstRunTitle : strings.admin.authTitle}
            </h2>
            <p className="text-xs text-slate-500">
              {needsFirstRunClaim ? strings.admin.firstRunDesc : strings.admin.authDesc}
            </p>
          </div>
        </div>

        <form onSubmit={handleClaimOrLogin} className="mt-6 space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700">
              {needsFirstRunClaim ? strings.admin.claimLabel : strings.admin.loginLabel}
            </label>
            <input
              type="password"
              required
              minLength={4}
              value={secretInput}
              onChange={(e) => setSecretInput(e.target.value)}
              placeholder={
                needsFirstRunClaim
                  ? strings.admin.claimPlaceholder
                  : strings.admin.loginPlaceholder
              }
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 font-mono text-sm text-slate-900 focus:border-slate-900 focus:bg-white focus:outline-none"
            />
          </div>

          {authError && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
              {authError}
            </div>
          )}

          <button
            type="submit"
            disabled={authBusy}
            style={{ backgroundColor: config.accentColor }}
            className="w-full rounded-lg px-4 py-2.5 text-xs font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-60"
          >
            {authBusy
              ? strings.admin.verifying
              : needsFirstRunClaim
              ? strings.admin.claimBtn
              : strings.admin.unlockBtn}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Shield className="h-5 w-5 text-emerald-700 shrink-0" />
          <div>
            <h2 className="text-base font-bold text-slate-900">
              {strings.admin.studioTitle}
            </h2>
            <p className="text-xs text-slate-500">
              {strings.admin.studioDesc}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onAdminTokenChange(null)}
          className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
        >
          {strings.admin.lockSession}
        </button>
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

        {/* Security PIN Rotation + SQLite Storage Inspector */}
        <div className="space-y-6">
          <form
            onSubmit={handleSetPin}
            className="rounded-xl border border-slate-200 bg-white p-6 space-y-4"
          >
            <div className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-slate-700" />
              <h3 className="text-sm font-semibold text-slate-900">
                {strings.admin.pinTitle}
              </h3>
            </div>
            <p className="text-xs leading-relaxed text-slate-500">
              {strings.admin.pinDesc}
            </p>
            <input
              type="password"
              inputMode="numeric"
              pattern="\d{4,6}"
              required
              value={newPin}
              onChange={(e) => setNewPin(e.target.value)}
              placeholder={strings.admin.pinPlaceholder}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm text-slate-900 focus:border-slate-900 focus:bg-white focus:outline-none"
            />
            {pinError && <p className="text-xs text-red-700">{pinError}</p>}
            {pinMessage && <p className="text-xs text-emerald-700">{pinMessage}</p>}
            <button
              type="submit"
              className="w-full rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              {authStatus?.hasPinConfigured ? strings.admin.rotatePin : strings.admin.enablePin}
            </button>
          </form>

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
