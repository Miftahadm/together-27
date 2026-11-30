import initSqlJs, { type Database } from 'sql.js';
import type {
  AppConfigMap,
  ConfigEntry,
  SyncLogRecord,
  TaskRecord,
} from '../types/together.ts';
import { decryptLocalValue, encryptLocalValue } from '../utils/cryptoVault.ts';

const IDB_NAME = 'together_sqlite_storage';
const IDB_STORE = 'sqlite_binaries';
const IDB_KEY = 'main_database_v1';

export const SQLITE_SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS Config (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  category TEXT NOT NULL,
  isEncrypted INTEGER NOT NULL DEFAULT 0,
  updatedAt INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS Tasks (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  status TEXT NOT NULL,
  priority TEXT NOT NULL,
  assignee TEXT NOT NULL,
  project TEXT NOT NULL,
  dueDate TEXT NOT NULL,
  estimatedHours REAL NOT NULL,
  updatedAt INTEGER NOT NULL,
  deletedAt INTEGER,
  syncStatus TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS SyncLogs (
  id TEXT PRIMARY KEY,
  direction TEXT NOT NULL,
  pushedCount INTEGER NOT NULL,
  pulledCount INTEGER NOT NULL,
  conflictsResolved INTEGER NOT NULL,
  status TEXT NOT NULL,
  message TEXT NOT NULL,
  createdAt INTEGER NOT NULL
);
`;

export const DEFAULT_APP_CONFIG: AppConfigMap = {
  appName: 'Together',
  appTagline: 'Koordinasi tim offline-first & sinkronisasi cloud',
  workspaceTitle: 'Koordinasi Operasional & Sprint Tim',
  heroHeadline: 'Kelola tugas tim secara offline maupun online',
  heroSubheadline:
    'Setiap tugas disimpan lebih dulu ke database SQLite lokal lalu disinkronkan menggunakan selisih timestamp ke folder privat Google Drive AppData Anda.',
  accentColor: '#1d4ed8',
  logoUrl: '/src/assets/images/together_brand_mark_1796038134508.jpg',
  footerCopy: 'Together Team Operations · SQLite Lokal + Sinkronisasi Google Drive AppData',
  exportOrgName: 'Together Operations Group',
  exportHeaderTitle: 'Laporan Resmi Koordinasi Tugas Tim',
  telegramChannelLabel: 'Notifikasi Rilis & Sinkronisasi Operasional',
  encryptedWorkspaceKey: 'tg-vault-aes256-offline-ready',
  activeLocale: 'id',
};

const CONFIG_META: Record<
  keyof AppConfigMap,
  { category: ConfigEntry['category']; isEncrypted: number }
> = {
  appName: { category: 'branding', isEncrypted: 0 },
  appTagline: { category: 'branding', isEncrypted: 0 },
  workspaceTitle: { category: 'copy', isEncrypted: 0 },
  heroHeadline: { category: 'copy', isEncrypted: 0 },
  heroSubheadline: { category: 'copy', isEncrypted: 0 },
  accentColor: { category: 'branding', isEncrypted: 0 },
  logoUrl: { category: 'branding', isEncrypted: 0 },
  footerCopy: { category: 'copy', isEncrypted: 0 },
  exportOrgName: { category: 'export', isEncrypted: 0 },
  exportHeaderTitle: { category: 'export', isEncrypted: 0 },
  telegramChannelLabel: { category: 'security', isEncrypted: 0 },
  encryptedWorkspaceKey: { category: 'security', isEncrypted: 1 },
  activeLocale: { category: 'branding', isEncrypted: 0 },
};

const SEED_TASKS: Array<Omit<TaskRecord, 'updatedAt' | 'deletedAt' | 'syncStatus'>> = [
  {
    id: 'TSK-1041',
    title: 'Finalize Q4 Android APK release signing & Play distribution checklist',
    description:
      'Verify Capacitor keystore fingerprint, confirm targetSdk 35 compliance, and trigger automated version.json bump on push.',
    status: 'inProgress',
    priority: 'critical',
    assignee: 'Nadia Kusuma',
    project: 'Mobile Release v1.4',
    dueDate: '2026-12-04',
    estimatedHours: 6.5,
  },
  {
    id: 'TSK-1042',
    title: 'Audit Google Drive AppData timestamp reconciliation edge cases',
    description:
      'Validate tombstone deletion propagation when two offline devices modify and delete the same task prior to cloud sync.',
    status: 'review',
    priority: 'high',
    assignee: 'Rama Pratama',
    project: 'Cloud Sync Core',
    dueDate: '2026-12-03',
    estimatedHours: 5.0,
  },
  {
    id: 'TSK-1043',
    title: 'Standardize official A4 PDF quarterly audit report layout',
    description:
      'Ensure jsPDF header pulls Admin CMS organization branding and tabular effort hours align cleanly across multi-page exports.',
    status: 'done',
    priority: 'medium',
    assignee: 'Sinta Wijaya',
    project: 'Compliance Exports',
    dueDate: '2026-11-29',
    estimatedHours: 4.0,
  },
  {
    id: 'TSK-1044',
    title: 'Configure Telegram webhook alert routing for sync & build failures',
    description:
      'Route failed Drive AppData uploads and Sentry fatal exceptions directly to the operations Admin Telegram channel.',
    status: 'todo',
    priority: 'high',
    assignee: 'Bima Santoso',
    project: 'Observability Layer 6',
    dueDate: '2026-12-06',
    estimatedHours: 3.5,
  },
  {
    id: 'TSK-1045',
    title: 'Verify AES-GCM local encryption for sensitive Admin Config entries',
    description:
      'Confirm encryptedWorkspaceKey persists as AES-GCM ciphertext inside local SQLite and decrypts cleanly in Admin CMS.',
    status: 'done',
    priority: 'medium',
    assignee: 'Nadia Kusuma',
    project: 'Security & Governance',
    dueDate: '2026-11-28',
    estimatedHours: 3.0,
  },
];

function openIndexedDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = window.indexedDB.open(IDB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function readBinaryFromIndexedDb(): Promise<Uint8Array | null> {
  try {
    const idb = await openIndexedDb();
    return await new Promise((resolve, reject) => {
      const tx = idb.transaction(IDB_STORE, 'readonly');
      const store = tx.objectStore(IDB_STORE);
      const req = store.get(IDB_KEY);
      req.onsuccess = () => {
        const res = req.result;
        resolve(res instanceof Uint8Array ? res : null);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

async function writeBinaryToIndexedDb(data: Uint8Array): Promise<void> {
  const idb = await openIndexedDb();
  await new Promise<void>((resolve, reject) => {
    const tx = idb.transaction(IDB_STORE, 'readwrite');
    const store = tx.objectStore(IDB_STORE);
    const req = store.put(data, IDB_KEY);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

class SqliteEngine {
  private db: Database | null = null;
  private initPromise: Promise<Database> | null = null;

  async init(): Promise<Database> {
    if (this.db) return this.db;
    if (this.initPromise) return this.initPromise;

    this.initPromise = (async () => {
      const SQL = await initSqlJs({
        locateFile: () => '/sql-wasm.wasm',
      });

      const savedBinary = await readBinaryFromIndexedDb();
      const db = savedBinary ? new SQL.Database(savedBinary) : new SQL.Database();
      db.run(SQLITE_SCHEMA_SQL);

      const countRes = db.exec('SELECT COUNT(*) FROM Config');
      const configCount = Number(countRes[0]?.values[0]?.[0] ?? 0);

      if (configCount === 0) {
        const now = Date.now();
        for (const [key, value] of Object.entries(DEFAULT_APP_CONFIG) as Array<
          [keyof AppConfigMap, string]
        >) {
          const meta = CONFIG_META[key];
          const storedVal = meta.isEncrypted ? await encryptLocalValue(value) : value;
          db.run(
            'INSERT INTO Config (key, value, category, isEncrypted, updatedAt) VALUES (?, ?, ?, ?, ?)',
            [key, storedVal, meta.category, meta.isEncrypted, now]
          );
        }
      } else {
        const localeRes = db.exec("SELECT value FROM Config WHERE key = 'activeLocale'");
        if (!localeRes[0] || localeRes[0].values.length === 0) {
          db.run(
            'INSERT INTO Config (key, value, category, isEncrypted, updatedAt) VALUES (?, ?, ?, ?, ?)',
            ['activeLocale', 'id', 'branding', 0, Date.now()]
          );
        }
      }

      const taskCountRes = db.exec('SELECT COUNT(*) FROM Tasks');
      const taskCount = Number(taskCountRes[0]?.values[0]?.[0] ?? 0);
      if (taskCount === 0) {
        const baseTime = Date.now() - 1000 * 60 * 30;
        SEED_TASKS.forEach((task, idx) => {
          db.run(
            `INSERT INTO Tasks (id, title, description, status, priority, assignee, project, dueDate, estimatedHours, updatedAt, deletedAt, syncStatus)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              task.id,
              task.title,
              task.description,
              task.status,
              task.priority,
              task.assignee,
              task.project,
              task.dueDate,
              task.estimatedHours,
              baseTime + idx * 1000,
              null,
              'pending',
            ]
          );
        });
      }

      this.db = db;
      await this.persist();
      return db;
    })();

    return this.initPromise;
  }

  private async persist(): Promise<void> {
    if (!this.db) return;
    const binary = this.db.export();
    await writeBinaryToIndexedDb(binary);
  }

  async getAllTasks(includeDeleted = false): Promise<TaskRecord[]> {
    const db = await this.init();
    const sql = includeDeleted
      ? 'SELECT id, title, description, status, priority, assignee, project, dueDate, estimatedHours, updatedAt, deletedAt, syncStatus FROM Tasks ORDER BY updatedAt DESC'
      : 'SELECT id, title, description, status, priority, assignee, project, dueDate, estimatedHours, updatedAt, deletedAt, syncStatus FROM Tasks WHERE deletedAt IS NULL ORDER BY updatedAt DESC';

    const res = db.exec(sql);
    if (!res[0]) return [];
    return res[0].values.map((row) => ({
      id: String(row[0]),
      title: String(row[1]),
      description: String(row[2]),
      status: row[3] as TaskRecord['status'],
      priority: row[4] as TaskRecord['priority'],
      assignee: String(row[5]),
      project: String(row[6]),
      dueDate: String(row[7]),
      estimatedHours: Number(row[8]),
      updatedAt: Number(row[9]),
      deletedAt: row[10] === null ? null : Number(row[10]),
      syncStatus: row[11] as TaskRecord['syncStatus'],
    }));
  }

  async upsertTask(task: TaskRecord): Promise<void> {
    const db = await this.init();
    db.run(
      `INSERT INTO Tasks (id, title, description, status, priority, assignee, project, dueDate, estimatedHours, updatedAt, deletedAt, syncStatus)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         title = excluded.title,
         description = excluded.description,
         status = excluded.status,
         priority = excluded.priority,
         assignee = excluded.assignee,
         project = excluded.project,
         dueDate = excluded.dueDate,
         estimatedHours = excluded.estimatedHours,
         updatedAt = excluded.updatedAt,
         deletedAt = excluded.deletedAt,
         syncStatus = excluded.syncStatus`,
      [
        task.id,
        task.title,
        task.description,
        task.status,
        task.priority,
        task.assignee,
        task.project,
        task.dueDate,
        task.estimatedHours,
        task.updatedAt,
        task.deletedAt,
        task.syncStatus,
      ]
    );
    await this.persist();
  }

  async softDeleteTask(taskId: string): Promise<void> {
    const db = await this.init();
    const now = Date.now();
    db.run(
      'UPDATE Tasks SET deletedAt = ?, updatedAt = ?, syncStatus = ? WHERE id = ?',
      [now, now, 'pending', taskId]
    );
    await this.persist();
  }

  async replaceTasksFromReconciliation(tasks: TaskRecord[]): Promise<void> {
    const db = await this.init();
    db.run('BEGIN TRANSACTION');
    try {
      for (const task of tasks) {
        db.run(
          `INSERT INTO Tasks (id, title, description, status, priority, assignee, project, dueDate, estimatedHours, updatedAt, deletedAt, syncStatus)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(id) DO UPDATE SET
             title = excluded.title,
             description = excluded.description,
             status = excluded.status,
             priority = excluded.priority,
             assignee = excluded.assignee,
             project = excluded.project,
             dueDate = excluded.dueDate,
             estimatedHours = excluded.estimatedHours,
             updatedAt = excluded.updatedAt,
             deletedAt = excluded.deletedAt,
             syncStatus = excluded.syncStatus`,
          [
            task.id,
            task.title,
            task.description,
            task.status,
            task.priority,
            task.assignee,
            task.project,
            task.dueDate,
            task.estimatedHours,
            task.updatedAt,
            task.deletedAt,
            task.syncStatus,
          ]
        );
      }
      db.run('COMMIT');
    } catch (err) {
      db.run('ROLLBACK');
      throw err;
    }
    await this.persist();
  }

  async getRawConfigs(): Promise<ConfigEntry[]> {
    const db = await this.init();
    const res = db.exec(
      'SELECT key, value, category, isEncrypted, updatedAt FROM Config ORDER BY key ASC'
    );
    if (!res[0]) return [];
    return res[0].values.map((row) => ({
      key: String(row[0]),
      value: String(row[1]),
      category: row[2] as ConfigEntry['category'],
      isEncrypted: Number(row[3]),
      updatedAt: Number(row[4]),
    }));
  }

  async getResolvedConfigMap(): Promise<AppConfigMap> {
    const entries = await this.getRawConfigs();
    const resolved: AppConfigMap = { ...DEFAULT_APP_CONFIG };
    for (const entry of entries) {
      if (entry.key in resolved) {
        const plain = entry.isEncrypted
          ? await decryptLocalValue(entry.value)
          : entry.value;
        (resolved as unknown as Record<string, string>)[entry.key] = plain;
      }
    }
    return resolved;
  }

  async updateConfigValues(partial: Partial<AppConfigMap>): Promise<void> {
    const db = await this.init();
    const now = Date.now();
    for (const [key, rawValue] of Object.entries(partial) as Array<
      [keyof AppConfigMap, string]
    >) {
      if (typeof rawValue !== 'string') continue;
      const meta = CONFIG_META[key] ?? { category: 'copy', isEncrypted: 0 };
      const valueToStore = meta.isEncrypted
        ? await encryptLocalValue(rawValue)
        : rawValue;

      db.run(
        `INSERT INTO Config (key, value, category, isEncrypted, updatedAt)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(key) DO UPDATE SET
           value = excluded.value,
           category = excluded.category,
           isEncrypted = excluded.isEncrypted,
           updatedAt = excluded.updatedAt`,
        [key, valueToStore, meta.category, meta.isEncrypted, now]
      );
    }
    await this.persist();
  }

  async replaceConfigsFromReconciliation(configs: ConfigEntry[]): Promise<void> {
    const db = await this.init();
    db.run('BEGIN TRANSACTION');
    try {
      for (const cfg of configs) {
        db.run(
          `INSERT INTO Config (key, value, category, isEncrypted, updatedAt)
           VALUES (?, ?, ?, ?, ?)
           ON CONFLICT(key) DO UPDATE SET
             value = excluded.value,
             category = excluded.category,
             isEncrypted = excluded.isEncrypted,
             updatedAt = excluded.updatedAt`,
          [cfg.key, cfg.value, cfg.category, cfg.isEncrypted, cfg.updatedAt]
        );
      }
      db.run('COMMIT');
    } catch (err) {
      db.run('ROLLBACK');
      throw err;
    }
    await this.persist();
  }

  async addSyncLog(log: SyncLogRecord): Promise<void> {
    const db = await this.init();
    db.run(
      `INSERT INTO SyncLogs (id, direction, pushedCount, pulledCount, conflictsResolved, status, message, createdAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        log.id,
        log.direction,
        log.pushedCount,
        log.pulledCount,
        log.conflictsResolved,
        log.status,
        log.message,
        log.createdAt,
      ]
    );
    await this.persist();
  }

  async getSyncLogs(limit = 25): Promise<SyncLogRecord[]> {
    const db = await this.init();
    const res = db.exec(
      `SELECT id, direction, pushedCount, pulledCount, conflictsResolved, status, message, createdAt
       FROM SyncLogs ORDER BY createdAt DESC LIMIT ${Number(limit)}`
    );
    if (!res[0]) return [];
    return res[0].values.map((row) => ({
      id: String(row[0]),
      direction: row[1] as SyncLogRecord['direction'],
      pushedCount: Number(row[2]),
      pulledCount: Number(row[3]),
      conflictsResolved: Number(row[4]),
      status: row[5] as SyncLogRecord['status'],
      message: String(row[6]),
      createdAt: Number(row[7]),
    }));
  }

  async exportDatabaseBinary(): Promise<Uint8Array> {
    const db = await this.init();
    return db.export();
  }

  async getDiagnostics(): Promise<{
    totalTasks: number;
    activeTasks: number;
    pendingSyncCount: number;
    configRows: number;
    databaseBytes: number;
  }> {
    const db = await this.init();
    const totalTasks = Number(db.exec('SELECT COUNT(*) FROM Tasks')[0]?.values[0]?.[0] ?? 0);
    const activeTasks = Number(
      db.exec('SELECT COUNT(*) FROM Tasks WHERE deletedAt IS NULL')[0]?.values[0]?.[0] ?? 0
    );
    const pendingSyncCount = Number(
      db.exec("SELECT COUNT(*) FROM Tasks WHERE syncStatus = 'pending'")[0]?.values[0]?.[0] ?? 0
    );
    const configRows = Number(db.exec('SELECT COUNT(*) FROM Config')[0]?.values[0]?.[0] ?? 0);
    const databaseBytes = db.export().byteLength;

    return {
      totalTasks,
      activeTasks,
      pendingSyncCount,
      configRows,
      databaseBytes,
    };
  }
}

export const sqliteEngine = new SqliteEngine();
