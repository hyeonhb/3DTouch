import DeviceInfo from 'react-native-device-info';
import RNFS from 'react-native-fs';
import type {NativeForceSample} from '../types/force';

type SaveSessionArgs = {
  sessionId: string;
  samples: NativeForceSample[];
  folderName: string;
};

export type SavedSessionFile = {
  name: string;
  path: string;
  size: number;
  mtime: number;
};

const SESSION_FOLDER_NAME = 'force_sessions';

function getSessionDirPath(): string {
  return `${RNFS.DocumentDirectoryPath}/${SESSION_FOLDER_NAME}`;
}

function sanitizeFolderName(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) {
    return '';
  }
  return trimmed.replace(/[\\/:*?"<>|]/g, '_');
}

function toCsvLine(values: Array<string | number | boolean>): string {
  return values
    .map(value => String(value).replace(/"/g, '""'))
    .map(value => `"${value}"`)
    .join(',');
}

function extractNumericPrefix(fileName: string): number | null {
  const match = /^(\d+)\.csv$/i.exec(fileName);
  if (!match) {
    return null;
  }
  const parsed = Number(match[1]);
  return Number.isFinite(parsed) ? parsed : null;
}

export async function saveSessionCsv({
  sessionId,
  samples,
  folderName,
}: SaveSessionArgs): Promise<string> {
  const deviceModel = DeviceInfo.getModel();
  const iosVersion = DeviceInfo.getSystemVersion();
  const safeFolderName = sanitizeFolderName(folderName);
  if (!safeFolderName) {
    throw new Error('유효한 폴더 이름이 필요합니다.');
  }

  const sessionDir = `${getSessionDirPath()}/${safeFolderName}`;
  await RNFS.mkdir(sessionDir);

  const entries = await RNFS.readDir(sessionDir);
  const maxIndex = entries.reduce((max, entry) => {
    if (!entry.isFile()) {
      return max;
    }
    const index = extractNumericPrefix(entry.name);
    if (index === null) {
      return max;
    }
    return Math.max(max, index);
  }, -1);
  const nextFileName = `${maxIndex + 1}.csv`;
  const filePath = `${sessionDir}/${nextFileName}`;

  const header = toCsvLine([
    'sessionId',
    'sequence',
    'eventType',
    'tMillis',
    'unixMillis',
    'force',
    'maxForce',
    'normalizedForce',
    'deviceModel',
    'iosVersion',
  ]);

  const lines = samples.map(sample =>
    toCsvLine([
      sessionId,
      sample.sequence,
      sample.eventType,
      sample.tMillis,
      sample.unixMillis,
      sample.force,
      sample.maxForce,
      sample.normalizedForce,
      deviceModel,
      iosVersion,
    ]),
  );

  const csv = [header, ...lines].join('\n');
  await RNFS.writeFile(filePath, csv, 'utf8');
  return filePath;
}

export async function listSessionFiles(
  folderName: string,
): Promise<SavedSessionFile[]> {
  const safeFolderName = sanitizeFolderName(folderName);
  if (!safeFolderName) {
    return [];
  }

  const sessionDir = `${getSessionDirPath()}/${safeFolderName}`;
  const exists = await RNFS.exists(sessionDir);
  if (!exists) {
    return [];
  }

  const entries = await RNFS.readDir(sessionDir);
  return entries
    .filter(entry => entry.isFile() && entry.name.endsWith('.csv'))
    .map(entry => ({
      name: entry.name,
      path: entry.path,
      size: Number(entry.size) || 0,
      mtime: entry.mtime ? entry.mtime.getTime() : 0,
    }))
    .sort((a, b) => b.mtime - a.mtime);
}

export async function listSessionFolders(): Promise<string[]> {
  const sessionDir = getSessionDirPath();
  const exists = await RNFS.exists(sessionDir);
  if (!exists) {
    return [];
  }

  const entries = await RNFS.readDir(sessionDir);
  return entries
    .filter(entry => entry.isDirectory())
    .map(entry => entry.name)
    .sort((a, b) => a.localeCompare(b));
}

export async function createSessionFolder(rawName: string): Promise<string> {
  const safeFolderName = sanitizeFolderName(rawName);
  if (!safeFolderName) {
    throw new Error('유효한 폴더 이름이 필요합니다.');
  }

  const folderPath = `${getSessionDirPath()}/${safeFolderName}`;
  await RNFS.mkdir(folderPath);
  return safeFolderName;
}

export async function deleteSessionFile(path: string): Promise<void> {
  const exists = await RNFS.exists(path);
  if (!exists) {
    return;
  }
  await RNFS.unlink(path);
}
