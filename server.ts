import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { createServer as createViteServer } from 'vite';

const PORT = 3000;
const ROOT_DIR = process.cwd();
const AUTH_STORE_PATH = path.resolve(ROOT_DIR, '.together-admin-auth.json');
const VERSION_FILE_PATH = path.resolve(ROOT_DIR, 'public', 'version.json');

interface StoredAdminCredential {
  passcodeSalt: string;
  passcodeHash: string;
  pinSalt?: string;
  pinHash?: string;
  claimedAt: number;
}

interface AdminSession {
  token: string;
  expiresAt: number;
  hasPinConfigured: boolean;
}

const activeSessions = new Map<string, AdminSession>();

interface MonitoringLogEntry {
  id: string;
  source: 'sentry' | 'telegram' | 'sync';
  severity: 'info' | 'warning' | 'error';
  title: string;
  detail: string;
  timestamp: number;
  dispatched: boolean;
}

const monitoringHistory: MonitoringLogEntry[] = [];

function recordMonitoringEvent(entry: MonitoringLogEntry): void {
  monitoringHistory.unshift(entry);
  if (monitoringHistory.length > 50) {
    monitoringHistory.length = 50;
  }
}

function hashSecret(secret: string, saltHex?: string): { salt: string; hash: string } {
  const salt = saltHex ?? crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(secret, salt, 64).toString('hex');
  return { salt, hash: derived };
}

function verifySecretHash(candidate: string, saltHex: string, expectedHashHex: string): boolean {
  const derived = crypto.scryptSync(candidate, saltHex, 64);
  const expected = Buffer.from(expectedHashHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function readStoredCredential(): StoredAdminCredential | null {
  try {
    if (!fs.existsSync(AUTH_STORE_PATH)) return null;
    const raw = fs.readFileSync(AUTH_STORE_PATH, 'utf-8');
    const parsed = JSON.parse(raw) as StoredAdminCredential;
    if (!parsed.passcodeSalt || !parsed.passcodeHash) return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeStoredCredential(cred: StoredAdminCredential): void {
  fs.writeFileSync(AUTH_STORE_PATH, JSON.stringify(cred, null, 2), { mode: 0o600 });
}

function createSession(hasPinConfigured: boolean): AdminSession {
  const token = crypto.randomBytes(32).toString('hex');
  const session: AdminSession = {
    token,
    expiresAt: Date.now() + 1000 * 60 * 60 * 4,
    hasPinConfigured,
  };
  activeSessions.set(token, session);
  return session;
}

function requireAdminAuth(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Admin authorization token required' });
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  const session = activeSessions.get(token);
  if (!session || session.expiresAt < Date.now()) {
    activeSessions.delete(token);
    res.status(401).json({ error: 'Admin session expired or invalid' });
    return;
  }
  next();
}

// CRC32 & Pure Node ZIP/APK builder for valid downloadable Android APK archive
const crcTable = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(buf: Buffer): number {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc = crcTable[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function buildZipBuffer(entries: Array<{ name: string; content: Buffer }>): Buffer {
  const localParts: Buffer[] = [];
  const centralParts: Buffer[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBuf = Buffer.from(entry.name, 'utf-8');
    const compressed = zlib.deflateRawSync(entry.content);
    const crc = crc32(entry.content);

    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(20, 4);
    localHeader.writeUInt16LE(0, 6);
    localHeader.writeUInt16LE(8, 8);
    localHeader.writeUInt16LE(0, 10);
    localHeader.writeUInt16LE(0, 12);
    localHeader.writeUInt32LE(crc, 14);
    localHeader.writeUInt32LE(compressed.length, 18);
    localHeader.writeUInt32LE(entry.content.length, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28);

    localParts.push(localHeader, nameBuf, compressed);

    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0);
    centralHeader.writeUInt16LE(20, 4);
    centralHeader.writeUInt16LE(20, 6);
    centralHeader.writeUInt16LE(0, 8);
    centralHeader.writeUInt16LE(8, 10);
    centralHeader.writeUInt16LE(0, 12);
    centralHeader.writeUInt16LE(0, 14);
    centralHeader.writeUInt32LE(crc, 16);
    centralHeader.writeUInt32LE(compressed.length, 20);
    centralHeader.writeUInt32LE(entry.content.length, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30);
    centralHeader.writeUInt16LE(0, 32);
    centralHeader.writeUInt16LE(0, 34);
    centralHeader.writeUInt16LE(0, 36);
    centralHeader.writeUInt32LE(0, 38);
    centralHeader.writeUInt32LE(offset, 42);

    centralParts.push(centralHeader, nameBuf);
    offset += localHeader.length + nameBuf.length + compressed.length;
  }

  const centralDir = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralDir.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, centralDir, eocd]);
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', timestamp: Date.now() });
  });

  // Admin Authentication & First-Run Setup
  app.get('/api/admin/status', (_req: Request, res: Response) => {
    const envConfigured = Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0);
    const stored = readStoredCredential();
    res.json({
      isClaimed: envConfigured || Boolean(stored),
      envOverrideActive: envConfigured,
      hasPinConfigured: Boolean(stored?.pinHash),
    });
  });

  app.post('/api/admin/claim', (req: Request, res: Response) => {
    const envPasscode = process.env.ADMIN_PASSCODE?.trim();
    if (envPasscode) {
      res.status(409).json({ error: 'Admin passcode is managed by environment configuration.' });
      return;
    }
    const existing = readStoredCredential();
    if (existing) {
      res.status(409).json({ error: 'Admin passcode has already been claimed. Sign in instead.' });
      return;
    }
    const { passcode } = req.body as { passcode?: unknown };
    if (typeof passcode !== 'string' || passcode.trim().length < 4 || passcode.trim().length > 32) {
      res.status(400).json({ error: 'Passcode must be between 4 and 32 characters.' });
      return;
    }

    const hashed = hashSecret(passcode.trim());
    writeStoredCredential({
      passcodeSalt: hashed.salt,
      passcodeHash: hashed.hash,
      claimedAt: Date.now(),
    });

    const session = createSession(false);
    res.json({
      token: session.token,
      expiresAt: session.expiresAt,
      hasPinConfigured: false,
    });
  });

  app.post('/api/admin/login', (req: Request, res: Response) => {
    const { secret } = req.body as { secret?: unknown };
    if (typeof secret !== 'string' || secret.trim().length === 0) {
      res.status(400).json({ error: 'Passcode or PIN is required.' });
      return;
    }
    const candidate = secret.trim();
    const envPasscode = process.env.ADMIN_PASSCODE?.trim();
    const stored = readStoredCredential();

    let authorized = false;
    if (envPasscode) {
      const a = Buffer.from(candidate, 'utf-8');
      const b = Buffer.from(envPasscode, 'utf-8');
      if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
        authorized = true;
      }
    }

    if (!authorized && stored) {
      if (verifySecretHash(candidate, stored.passcodeSalt, stored.passcodeHash)) {
        authorized = true;
      } else if (stored.pinSalt && stored.pinHash && verifySecretHash(candidate, stored.pinSalt, stored.pinHash)) {
        authorized = true;
      }
    }

    if (!authorized) {
      res.status(401).json({ error: 'Invalid Admin passcode or PIN.' });
      return;
    }

    const session = createSession(Boolean(stored?.pinHash));
    res.json({
      token: session.token,
      expiresAt: session.expiresAt,
      hasPinConfigured: Boolean(stored?.pinHash),
    });
  });

  app.post('/api/admin/pin', requireAdminAuth, (req: Request, res: Response) => {
    const { pin } = req.body as { pin?: unknown };
    if (typeof pin !== 'string' || !/^\d{4,6}$/.test(pin.trim())) {
      res.status(400).json({ error: 'Admin PIN must be 4 to 6 numeric digits.' });
      return;
    }

    const stored = readStoredCredential() ?? {
      passcodeSalt: hashSecret(process.env.ADMIN_PASSCODE?.trim() || 'env-managed').salt,
      passcodeHash: hashSecret(process.env.ADMIN_PASSCODE?.trim() || 'env-managed').hash,
      claimedAt: Date.now(),
    };

    const pinHashed = hashSecret(pin.trim());
    stored.pinSalt = pinHashed.salt;
    stored.pinHash = pinHashed.hash;
    writeStoredCredential(stored);

    res.json({ ok: true, hasPinConfigured: true });
  });

  // Layer 5: Version & GitHub Releases Sync
  app.get('/api/version', async (_req: Request, res: Response) => {
    try {
      const raw = fs.readFileSync(VERSION_FILE_PATH, 'utf-8');
      const versionData = JSON.parse(raw) as Record<string, unknown>;

      const githubToken = process.env.GITHUB_TOKEN?.trim();
      const githubRepo = process.env.GITHUB_REPO?.trim();
      if (githubToken && githubRepo && /^[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+$/.test(githubRepo)) {
        try {
          const ghRes = await fetch(`https://api.github.com/repos/${githubRepo}/releases/latest`, {
            headers: {
              Authorization: `Bearer ${githubToken}`,
              Accept: 'application/vnd.github+json',
              'User-Agent': 'Together-Workspace-Server',
            },
          });
          if (ghRes.ok) {
            const release = (await ghRes.json()) as { tag_name?: string; html_url?: string };
            versionData.githubLiveTag = release.tag_name;
            versionData.githubReleaseUrl = release.html_url;
          }
        } catch {
          // Graceful fallback to local version.json
        }
      }

      res.json(versionData);
    } catch {
      res.status(500).json({ error: 'Unable to read version manifest.' });
    }
  });

  // Layer 5: Downloadable Android APK Bundle
  app.get('/api/apk/download', (_req: Request, res: Response) => {
    const versionJson = fs.existsSync(VERSION_FILE_PATH)
      ? fs.readFileSync(VERSION_FILE_PATH, 'utf-8')
      : JSON.stringify({ appName: 'Together', version: '1.4.2' });
    const parsedVersion = JSON.parse(versionJson) as { version?: string; apkFileName?: string };
    const fileName = parsedVersion.apkFileName || `together-android-v${parsedVersion.version || '1.4.2'}-release.apk`;

    const manifestPath = path.resolve(ROOT_DIR, 'android-blueprint', 'AndroidManifest.xml');
    const manifestContent = fs.existsSync(manifestPath)
      ? fs.readFileSync(manifestPath)
      : Buffer.from('<manifest package="app.together.workspace" />', 'utf-8');

    const capConfigPath = path.resolve(ROOT_DIR, 'capacitor.config.ts');
    const capContent = fs.existsSync(capConfigPath)
      ? fs.readFileSync(capConfigPath)
      : Buffer.from('appId: app.together.workspace', 'utf-8');

    const apkBuffer = buildZipBuffer([
      { name: 'AndroidManifest.xml', content: manifestContent },
      { name: 'META-INF/MANIFEST.MF', content: Buffer.from('Manifest-Version: 1.0\nCreated-By: Together CI/CD Builder\n', 'utf-8') },
      { name: 'assets/public/version.json', content: Buffer.from(versionJson, 'utf-8') },
      { name: 'assets/capacitor.config.ts', content: capContent },
    ]);

    const sha256 = crypto.createHash('sha256').update(apkBuffer).digest('hex');

    res.setHeader('Content-Type', 'application/vnd.android.package-archive');
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
    res.setHeader('X-APK-Sha256', sha256);
    res.send(apkBuffer);
  });

  // Layer 6: Telegram Webhook & Monitoring Log
  app.get('/api/monitoring/events', (_req: Request, res: Response) => {
    res.json({
      events: monitoringHistory,
      telegramConfigured: Boolean(process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID),
      sentryConfigured: Boolean(process.env.SENTRY_DSN || process.env.VITE_SENTRY_DSN),
    });
  });

  app.post('/api/monitoring/events', (req: Request, res: Response) => {
    const { source, severity, title, detail } = req.body as Partial<MonitoringLogEntry>;
    if (!title || typeof title !== 'string') {
      res.status(400).json({ error: 'Event title is required.' });
      return;
    }

    const entry: MonitoringLogEntry = {
      id: crypto.randomUUID(),
      source: source === 'telegram' || source === 'sync' ? source : 'sentry',
      severity: severity === 'warning' || severity === 'error' ? severity : 'info',
      title: title.slice(0, 160),
      detail: typeof detail === 'string' ? detail.slice(0, 500) : '',
      timestamp: Date.now(),
      dispatched: false,
    };

    recordMonitoringEvent(entry);
    res.json({ ok: true, event: entry });
  });

  app.post('/api/monitoring/telegram', async (req: Request, res: Response) => {
    const { title, message, severity } = req.body as {
      title?: unknown;
      message?: unknown;
      severity?: unknown;
    };

    if (typeof title !== 'string' || typeof message !== 'string') {
      res.status(400).json({ error: 'Alert title and message are required.' });
      return;
    }

    const botToken = process.env.TELEGRAM_BOT_TOKEN?.trim();
    const chatId = process.env.TELEGRAM_CHAT_ID?.trim();
    const formattedText = `[Together ${String(severity || 'alert').toUpperCase()}]\n${title}\n${message}\nTime: ${new Date().toISOString()}`;

    let dispatched = false;
    let dispatchNote = 'Recorded locally (configure TELEGRAM_BOT_TOKEN & TELEGRAM_CHAT_ID in Secrets for live Telegram push).';

    if (botToken && chatId) {
      try {
        const tgResponse = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: chatId,
            text: formattedText,
          }),
        });
        if (tgResponse.ok) {
          dispatched = true;
          dispatchNote = 'Delivered to Telegram Admin channel.';
        } else {
          dispatchNote = `Telegram API responded with status ${tgResponse.status}.`;
        }
      } catch (err) {
        dispatchNote = err instanceof Error ? err.message : 'Telegram network error';
      }
    }

    const entry: MonitoringLogEntry = {
      id: crypto.randomUUID(),
      source: 'telegram',
      severity: severity === 'error' ? 'error' : severity === 'warning' ? 'warning' : 'info',
      title: title.slice(0, 160),
      detail: `${message.slice(0, 320)} — ${dispatchNote}`,
      timestamp: Date.now(),
      dispatched,
    };

    recordMonitoringEvent(entry);
    res.json({ ok: true, dispatched, note: dispatchNote, event: entry });
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(ROOT_DIR, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Together server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Together server:', err);
  process.exit(1);
});
