import { useEffect, useState } from 'react';
import { Bell, Bug, Code2, Download, GitBranch, Smartphone } from 'lucide-react';
import type {
  AppConfigMap,
  MonitoringEvent,
  VersionReleaseInfo,
} from '../types/together.ts';
import type { LocaleStrings } from '../i18n/translations.ts';
import { SQLITE_SCHEMA_SQL } from '../db/sqliteEngine.ts';
import { reportMonitoringEvent } from '../monitoring/telemetry.ts';

interface DevOpsApkPanelProps {
  config: AppConfigMap;
  strings: LocaleStrings;
}

const CURSOR_RULES_PREVIEW = `# Together Project Rules (.cursorrules)
- Enforce strict camelCase across TypeScript & SQLite helpers
- Zero hardcoded UI strings: read branding/copy from SQLite Config
- Server-verified Admin passcode -> 4-6 digit Admin PIN rotation
- AES-GCM local encryption for sensitive Config entries (isEncrypted = 1)
- Timestamp-based reconciliation (updatedAt + deletedAt tombstones)
- Mandatory user confirmation dialog before Drive mutations`;

const GITHUB_ACTIONS_PREVIEW = `name: Together CI/CD — Test, APK Build & Deploy
on: [push, pull_request]
jobs:
  verify-and-test:
    runs-on: ubuntu-latest
    steps:
      - run: npm ci && npm run lint && npm test
  update-version-and-deploy-web:
    needs: verify-and-test
    steps:
      - name: Auto-bump public/version.json & deploy web
  build-android-apk:
    needs: update-version-and-deploy-web
    steps:
      - run: npx cap sync android && cd android && ./gradlew assembleRelease
      - name: Notify Admin via Telegram Webhook`;

export function DevOpsApkPanel({ config, strings }: DevOpsApkPanelProps) {
  const [releaseInfo, setReleaseInfo] = useState<VersionReleaseInfo | null>(null);
  const [events, setEvents] = useState<MonitoringEvent[]>([]);
  const [telegramConfigured, setTelegramConfigured] = useState(false);
  const [sentryConfigured, setSentryConfigured] = useState(false);
  const [activeLayerTab, setActiveLayerTab] = useState<'sqlite' | 'cicd' | 'rules'>('sqlite');
  const [alertFeedback, setAlertFeedback] = useState<string | null>(null);
  const [downloadingApk, setDownloadingApk] = useState(false);

  const loadMonitoringAndVersion = async () => {
    try {
      const [verRes, monRes] = await Promise.all([
        fetch('/api/version'),
        fetch('/api/monitoring/events'),
      ]);
      if (verRes.ok) {
        setReleaseInfo((await verRes.json()) as VersionReleaseInfo);
      }
      if (monRes.ok) {
        const monJson = (await monRes.json()) as {
          events: MonitoringEvent[];
          telegramConfigured: boolean;
          sentryConfigured: boolean;
        };
        setEvents(monJson.events || []);
        setTelegramConfigured(Boolean(monJson.telegramConfigured));
        setSentryConfigured(Boolean(monJson.sentryConfigured));
      }
    } catch {
      // Offline mode fallback
    }
  };

  useEffect(() => {
    void loadMonitoringAndVersion();
  }, []);

  const handleDownloadApk = async () => {
    setDownloadingApk(true);
    try {
      const res = await fetch('/api/apk/download');
      if (!res.ok) throw new Error('Failed to build APK download stream');
      const blob = await res.blob();
      const shaHeader = res.headers.get('X-APK-Sha256');
      const fileName = releaseInfo?.apkFileName || 'together-android-release.apk';
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      a.click();
      URL.revokeObjectURL(url);
      setAlertFeedback(
        `${fileName}${shaHeader ? ` (SHA-256: ${shaHeader.slice(0, 16)}...)` : ''}`
      );
    } catch (err) {
      setAlertFeedback(err instanceof Error ? err.message : 'APK download failed.');
    } finally {
      setDownloadingApk(false);
    }
  };

  const handleTriggerTelegramAlert = async () => {
    const result = await reportMonitoringEvent({
      source: 'telegram',
      severity: 'warning',
      title: `Release & Sync Check · v${releaseInfo?.version || '1.4.2'}`,
      detail: 'Manual diagnostic webhook dispatched from Together DevOps Hub.',
      notifyTelegram: true,
    });
    setAlertFeedback(result.note || 'Telegram monitoring alert logged.');
    await loadMonitoringAndVersion();
  };

  const handleTriggerSentrySample = async () => {
    await reportMonitoringEvent({
      source: 'sentry',
      severity: 'error',
      title: 'Android / Web Sync Diagnostic Exception',
      detail: 'Captured via @sentry/react boundary test for Layer 6 verification.',
      error: new Error('Diagnostic Layer 6 Sentry Verification Event'),
      notifyTelegram: false,
    });
    setAlertFeedback('Sentry diagnostic event recorded.');
    await loadMonitoringAndVersion();
  };

  return (
    <div className="space-y-6">
      {/* Layer 5: Android APK & Automated Release Manifest */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
              <Smartphone className="h-4 w-4 text-slate-700" />
              <span>{strings.devops.kicker}</span>
            </div>
            <h2 className="text-xl font-bold text-slate-900">
              {config.appName} {strings.devops.releaseTitleSuffix}{' '}
              {releaseInfo ? `v${releaseInfo.version}` : 'v1.4.2'}
            </h2>
            <p className="text-xs text-slate-600 tabular-nums">
              {strings.devops.buildLabel} #{releaseInfo?.buildNumber ?? 142}
              <span aria-hidden="true"> · </span>
              {strings.devops.targetSdkLabel} {releaseInfo?.targetAndroidSdk ?? 35}
              <span aria-hidden="true"> · </span>
              {strings.devops.commitLabel} {releaseInfo?.commitSha ?? '8f3c21a'}
              {releaseInfo?.githubLiveTag && (
                <>
                  <span aria-hidden="true"> · </span>
                  GitHub {releaseInfo.githubLiveTag}
                </>
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => void handleDownloadApk()}
              disabled={downloadingApk}
              style={{ backgroundColor: config.accentColor }}
              className="inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-xs font-semibold text-white transition-opacity hover:opacity-90 whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              <Download className="h-4 w-4" />
              {downloadingApk ? strings.devops.packagingApk : strings.devops.downloadApk}
            </button>
          </div>
        </div>

        {alertFeedback && (
          <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs text-slate-800 font-mono">
            {alertFeedback}
          </div>
        )}

        {/* Automated version.json Changelog */}
        {releaseInfo?.changelog && (
          <div className="mt-6 grid grid-cols-1 gap-4 border-t border-slate-200 pt-5 md:grid-cols-3">
            {releaseInfo.changelog.map((entry) => (
              <div
                key={entry.version}
                className="rounded-lg border border-slate-200 bg-slate-50/70 p-4"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono font-semibold text-slate-900 tabular-nums">
                    v{entry.version}
                  </span>
                  <span className="font-mono text-slate-500 tabular-nums">{entry.date}</span>
                </div>
                <ul className="mt-2.5 space-y-1.5 text-xs text-slate-600">
                  {entry.highlights.map((item, idx) => (
                    <li key={idx} className="leading-relaxed">
                      • {item}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Layer 6: Sentry & Telegram Webhook Monitoring */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              {strings.devops.monitoringTitle}
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Sentry SDK: {sentryConfigured ? strings.devops.sentryDsnActive : strings.devops.sentryLocalMode}
              <span aria-hidden="true"> · </span>
              Telegram Webhook: {telegramConfigured ? strings.devops.telegramActive : strings.devops.telegramPending}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => void handleTriggerSentrySample()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <Bug className="h-3.5 w-3.5" />
              {strings.devops.testSentry}
            </button>
            <button
              type="button"
              onClick={() => void handleTriggerTelegramAlert()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-900 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              <Bell className="h-3.5 w-3.5" />
              {strings.devops.testTelegram}
            </button>
          </div>
        </div>

        <div className="mt-5 overflow-x-auto rounded-lg border border-slate-200">
          {events.length === 0 ? (
            <div className="px-4 py-6 text-center text-xs text-slate-500">
              {strings.devops.emptyEvents}
            </div>
          ) : (
            <table className="w-full border-collapse text-start text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-500">
                  <th className="py-2 ps-4 pe-3 text-start">{strings.devops.colTime}</th>
                  <th className="px-3 py-2 text-start">{strings.devops.colSource}</th>
                  <th className="px-3 py-2 text-start">{strings.devops.colSeverity}</th>
                  <th className="px-3 py-2 text-start">{strings.devops.colEvent}</th>
                  <th className="py-2 ps-3 pe-4 text-start">{strings.devops.colDetail}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {events.map((ev) => (
                  <tr key={ev.id}>
                    <td className="py-2 ps-4 pe-3 font-mono text-slate-500 tabular-nums whitespace-nowrap">
                      {new Date(ev.timestamp).toLocaleTimeString()}
                    </td>
                    <td className="px-3 py-2 uppercase font-mono text-[11px] text-slate-700">
                      {ev.source}
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap">
                      <span
                        className={`font-medium ${
                          ev.severity === 'error'
                            ? 'text-red-700'
                            : ev.severity === 'warning'
                            ? 'text-amber-700'
                            : 'text-slate-700'
                        }`}
                      >
                        {ev.severity}
                      </span>
                    </td>
                    <td className="px-3 py-2 font-medium text-slate-900">{ev.title}</td>
                    <td className="py-2 ps-3 pe-4 text-slate-600">{ev.detail}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>

      {/* Six-Layer Architecture Reference */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <Code2 className="h-4 w-4 text-slate-700" />
            <h3 className="text-sm font-bold text-slate-900">
              {strings.devops.specsTitle}
            </h3>
          </div>

          <div className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1">
            {(
              [
                ['sqlite', strings.devops.tabSqlite],
                ['cicd', strings.devops.tabCicd],
                ['rules', strings.devops.tabRules],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setActiveLayerTab(key)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  activeLayerTab === key
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <pre
          dir="ltr"
          className="mt-4 overflow-x-auto rounded-lg border border-slate-200 bg-slate-950 p-4 text-left font-mono text-xs leading-relaxed text-slate-100"
        >
          {activeLayerTab === 'sqlite'
            ? SQLITE_SCHEMA_SQL.trim()
            : activeLayerTab === 'cicd'
            ? GITHUB_ACTIONS_PREVIEW
            : CURSOR_RULES_PREVIEW}
        </pre>

        <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1.5">
            <GitBranch className="h-3.5 w-3.5" />
            {strings.devops.unitSpecsHint}{' '}
            <code className="font-mono text-slate-700">tests/*.test.ts</code> &{' '}
            <code className="font-mono text-slate-700">cypress/e2e/together.cy.ts</code>
          </span>
        </div>
      </section>
    </div>
  );
}
