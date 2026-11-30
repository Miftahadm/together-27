import * as Sentry from '@sentry/react';

let sentryInitialized = false;

export function initTelemetry(): void {
  if (sentryInitialized) return;
  const dsn = import.meta.env.VITE_SENTRY_DSN as string | undefined;
  if (dsn && dsn.trim().length > 0) {
    Sentry.init({
      dsn: dsn.trim(),
      environment: import.meta.env.MODE,
      tracesSampleRate: 0.25,
    });
  }
  sentryInitialized = true;
}

export async function reportMonitoringEvent(params: {
  source: 'sentry' | 'telegram' | 'sync';
  severity: 'info' | 'warning' | 'error';
  title: string;
  detail: string;
  error?: unknown;
  notifyTelegram?: boolean;
}): Promise<{ telegramDispatched?: boolean; note?: string }> {
  if (params.error) {
    Sentry.captureException(params.error, {
      tags: { source: params.source, severity: params.severity },
      extra: { title: params.title, detail: params.detail },
    });
  }

  try {
    await fetch('/api/monitoring/events', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        source: params.source,
        severity: params.severity,
        title: params.title,
        detail: params.detail,
      }),
    });

    if (params.notifyTelegram) {
      const tgRes = await fetch('/api/monitoring/telegram', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: params.title,
          message: params.detail,
          severity: params.severity,
        }),
      });
      if (tgRes.ok) {
        const tgData = (await tgRes.json()) as { dispatched?: boolean; note?: string };
        return { telegramDispatched: tgData.dispatched, note: tgData.note };
      }
    }
  } catch {
    // Offline mode: avoid breaking UI when server is unreachable
  }

  return {};
}
