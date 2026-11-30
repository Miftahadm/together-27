import type { ConfigEntry, DriveSyncBundle, TaskRecord } from '../types/together.ts';
import { reconcileDatasets, type ReconciliationSummary } from './reconciliation.ts';

const DRIVE_SYNC_FILENAME = 'together-sync-bundle.json';
const DRIVE_FILES_API = 'https://www.googleapis.com/drive/v3/files';
const DRIVE_UPLOAD_API = 'https://www.googleapis.com/upload/drive/v3/files';

interface DriveFileEntry {
  id: string;
  name: string;
  modifiedTime?: string;
}

export interface DriveInspectionResult {
  fileId: string | null;
  remoteBundle: DriveSyncBundle | null;
  summary: ReconciliationSummary;
}

function getDeviceId(): string {
  const existing = typeof navigator !== 'undefined' ? navigator.userAgent.slice(0, 24) : 'together-node';
  return `web-${existing.replace(/[^a-zA-Z0-9]/g, '').toLowerCase()}`;
}

export async function inspectDriveAppData(
  accessToken: string,
  localTasks: TaskRecord[],
  localConfigs: ConfigEntry[]
): Promise<DriveInspectionResult> {
  const query = encodeURIComponent(`name='${DRIVE_SYNC_FILENAME}' and trashed=false`);
  const listRes = await fetch(
    `${DRIVE_FILES_API}?spaces=appDataFolder&q=${query}&fields=files(id,name,modifiedTime)`,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    }
  );

  if (!listRes.ok) {
    const errText = await listRes.text();
    throw new Error(`Google Drive list failed (${listRes.status}): ${errText}`);
  }

  const listJson = (await listRes.json()) as { files?: DriveFileEntry[] };
  const targetFile = listJson.files?.[0] ?? null;

  if (!targetFile) {
    const summary = reconcileDatasets(localTasks, [], localConfigs, []);
    return {
      fileId: null,
      remoteBundle: null,
      summary,
    };
  }

  const contentRes = await fetch(`${DRIVE_FILES_API}/${targetFile.id}?alt=media`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!contentRes.ok) {
    const errText = await contentRes.text();
    throw new Error(`Google Drive download failed (${contentRes.status}): ${errText}`);
  }

  const remoteBundle = (await contentRes.json()) as DriveSyncBundle;
  const remoteTasks = Array.isArray(remoteBundle.tasks) ? remoteBundle.tasks : [];
  const remoteConfigs = Array.isArray(remoteBundle.configs) ? remoteBundle.configs : [];

  const summary = reconcileDatasets(localTasks, remoteTasks, localConfigs, remoteConfigs);
  return {
    fileId: targetFile.id,
    remoteBundle,
    summary,
  };
}

export async function commitBundleToDriveAppData(
  accessToken: string,
  existingFileId: string | null,
  mergedTasks: TaskRecord[],
  mergedConfigs: ConfigEntry[]
): Promise<{ fileId: string; exportedAt: number }> {
  const exportedAt = Date.now();
  const payload: DriveSyncBundle = {
    schemaVersion: 1,
    exportedAt,
    deviceId: getDeviceId(),
    tasks: mergedTasks,
    configs: mergedConfigs,
  };

  const boundary = `together_sync_${exportedAt}`;
  const metadata = existingFileId
    ? { name: DRIVE_SYNC_FILENAME, mimeType: 'application/json' }
    : {
        name: DRIVE_SYNC_FILENAME,
        mimeType: 'application/json',
        parents: ['appDataFolder'],
      };

  const body =
    `--${boundary}\r\n` +
    'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
    `${JSON.stringify(metadata)}\r\n` +
    `--${boundary}\r\n` +
    'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
    `${JSON.stringify(payload)}\r\n` +
    `--${boundary}--`;

  const url = existingFileId
    ? `${DRIVE_UPLOAD_API}/${existingFileId}?uploadType=multipart`
    : `${DRIVE_UPLOAD_API}?uploadType=multipart`;

  const method = existingFileId ? 'PATCH' : 'POST';

  const uploadRes = await fetch(url, {
    method,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': `multipart/related; boundary=${boundary}`,
    },
    body,
  });

  if (!uploadRes.ok) {
    const errText = await uploadRes.text();
    throw new Error(`Google Drive sync upload failed (${uploadRes.status}): ${errText}`);
  }

  const uploaded = (await uploadRes.json()) as { id: string };
  return {
    fileId: uploaded.id,
    exportedAt,
  };
}

export async function deleteDriveAppDataFile(
  accessToken: string,
  fileId: string
): Promise<void> {
  const delRes = await fetch(`${DRIVE_FILES_API}/${fileId}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!delRes.ok) {
    const errText = await delRes.text();
    throw new Error(`Google Drive delete failed (${delRes.status}): ${errText}`);
  }
}
