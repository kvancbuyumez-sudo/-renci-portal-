import {
  signInWithPopup,
  GoogleAuthProvider,
  onAuthStateChanged,
  signOut,
  User
} from 'firebase/auth';
import { auth } from '../firebase';
export { auth };
import {
  Student,
  Ensemble,
  ArchiveItem,
  LessonPlan,
  LessonPresentation,
  DepartmentMinutes,
  CalendarEvent,
  WeeklyScheduleSlot,
  AppSettings
} from '../types';
import { TeacherProfile, PortalBackupPackage } from './storage';

const provider = new GoogleAuthProvider();
provider.addScope('https://www.googleapis.com/auth/drive.file');
provider.addScope('https://www.googleapis.com/auth/drive');

let cachedAccessToken: string | null = null;
let isSigningIn = false;

export interface DriveBackupFile {
  id: string;
  name: string;
  mimeType: string;
  size?: string;
  createdTime: string;
  modifiedTime: string;
  description?: string;
}

export type { PortalBackupPackage };

// Subscribe to auth state changes
export const initGoogleAuth = (
  onSuccess?: (user: User, token: string) => void,
  onFailure?: () => void
) => {
  return onAuthStateChanged(auth, async (user: User | null) => {
    if (user && cachedAccessToken) {
      if (onSuccess) onSuccess(user, cachedAccessToken);
    } else {
      if (!isSigningIn) {
        cachedAccessToken = null;
        if (onFailure) onFailure();
      }
    }
  });
};

export const signInWithGoogleDrive = async (): Promise<{ user: User; accessToken: string }> => {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Google Drive erişim belirteci alınamadı.');
    }
    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } catch (error: any) {
    console.error('Google Sign In Error:', error);
    throw error;
  } finally {
    isSigningIn = false;
  }
};

export const signOutGoogleDrive = async (): Promise<void> => {
  await signOut(auth);
  cachedAccessToken = null;
};

export const getCachedAccessToken = (): string | null => {
  return cachedAccessToken;
};

export const setCachedAccessToken = (token: string | null) => {
  cachedAccessToken = token;
};

const BACKUP_FOLDER_NAME = 'Armoni Müzik Portalı Yedekleri';

/**
 * Searches for or creates a dedicated folder in Google Drive for Armoni Backups
 */
export async function getOrCreateBackupFolder(accessToken: string): Promise<string> {
  // Check if folder already exists
  const query = encodeURIComponent(`mimeType='application/vnd.google-apps.folder' and name='${BACKUP_FOLDER_NAME}' and trashed=false`);
  const res = await fetch(`https://www.googleapis.com/drive/v3/files?q=${query}&fields=files(id,name)`, {
    headers: { Authorization: `Bearer ${accessToken}` }
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Google Drive klasör kontrolü başarısız: ${errText}`);
  }

  const data = await res.json();
  if (data.files && data.files.length > 0) {
    return data.files[0].id;
  }

  // Create folder if not found
  const createRes = await fetch('https://www.googleapis.com/drive/v3/files', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      name: BACKUP_FOLDER_NAME,
      mimeType: 'application/vnd.google-apps.folder',
      description: 'Armoni Müzik Öğretmeni Portalı otomatik ve manuel tam sistem yedekleri'
    })
  });

  if (!createRes.ok) {
    const errText = await createRes.text();
    throw new Error(`Google Drive yedek klasörü oluşturulamadı: ${errText}`);
  }

  const newFolder = await createRes.json();
  return newFolder.id;
}

/**
 * Lists all portal backup files inside Google Drive
 */
export async function listDriveBackups(accessToken: string): Promise<DriveBackupFile[]> {
  try {
    const folderId = await getOrCreateBackupFolder(accessToken);
    const query = encodeURIComponent(`'${folderId}' in parents and trashed=false`);
    const res = await fetch(
      `https://www.googleapis.com/drive/v3/files?q=${query}&orderBy=createdTime desc&fields=files(id,name,mimeType,size,createdTime,modifiedTime,description)`,
      {
        headers: { Authorization: `Bearer ${accessToken}` }
      }
    );

    if (!res.ok) {
      throw new Error('Google Drive yedek listesi alınamadı.');
    }

    const data = await res.json();
    return (data.files || []).filter((f: any) =>
      f.name.endsWith('.armonibak') || f.name.endsWith('.json')
    );
  } catch (err: any) {
    console.error('listDriveBackups error:', err);
    throw err;
  }
}

/**
 * Uploads a complete portal backup package to Google Drive
 */
export async function uploadPortalBackupToDrive(
  accessToken: string,
  backupPackage: PortalBackupPackage,
  customNote?: string
): Promise<DriveBackupFile> {
  const folderId = await getOrCreateBackupFolder(accessToken);
  const now = new Date();
  const dateStr = now.toISOString().replace(/[:.]/g, '-');
  const filename = `armoni_portal_yedek_${dateStr}.armonibak`;

  const description = [
    customNote ? `Not: ${customNote}` : 'Kullanıcı Tam Sistem Yedeği',
    `Öğrenci: ${backupPackage.summary.studentCount}`,
    `Kulüp: ${backupPackage.summary.ensembleCount}`,
    `Arşiv: ${backupPackage.summary.archiveCount}`,
    `Ders Planı: ${backupPackage.summary.lessonPlanCount}`,
    `PPT: ${backupPackage.summary.presentationCount}`,
    `Zümre: ${backupPackage.summary.minuteCount}`,
    `Etkinlik: ${backupPackage.summary.eventPlanningCount || 0}`,
    `Yoklama: ${backupPackage.summary.attendanceRecordCount || 0}`,
    backupPackage.summary.hasSchoolLogo ? 'Okul Logosu: Var' : '',
    `Tarih: ${now.toLocaleDateString('tr-TR')} ${now.toLocaleTimeString('tr-TR')}`
  ].filter(Boolean).join(' | ');

  const metadata = {
    name: filename,
    mimeType: 'application/json',
    parents: [folderId],
    description
  };

  const fileContent = JSON.stringify(backupPackage, null, 2);

  const boundary = '-------314159265358979323846';
  const delimiter = `\r\n--${boundary}\r\n`;
  const closeDelimiter = `\r\n--${boundary}--`;

  const multipartRequestBody =
    delimiter +
    'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
    JSON.stringify(metadata) +
    delimiter +
    'Content-Type: application/json\r\n\r\n' +
    fileContent +
    closeDelimiter;

  // 1. Enforce keeping at most 2 backups: if 2 or more exist before this upload, prune down to 1 so the incoming backup makes 2
  try {
    await pruneOldDriveBackups(accessToken, 1);
  } catch (prePruneErr) {
    console.warn('Yükleme öncesi eski yedek kontrol uyarısı:', prePruneErr);
  }

  const uploadRes = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,mimeType,size,createdTime,modifiedTime,description',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': `multipart/related; boundary=${boundary}`
      },
      body: multipartRequestBody
    }
  );

  if (!uploadRes.ok) {
    const errText = await uploadRes.text();
    throw new Error(`Google Drive yedek yükleme başarısız: ${errText}`);
  }

  const uploadedFile: DriveBackupFile = await uploadRes.json();

  // 2. Double-check enforcement: strictly keep at most 2 backups in Google Drive (auto-delete older backups)
  try {
    await pruneOldDriveBackups(accessToken, 2);
  } catch (pruneErr) {
    console.warn('Eski yedek budama hatası:', pruneErr);
  }

  return uploadedFile;
}

/**
 * Keeps at most `maxToKeep` (default: 2) most recent backups in Google Drive,
 * automatically deleting all older backups per user requirement:
 * "google yedek alırken en fazla iki yedeği sakla daha eskilerini otomatik sil"
 */
export async function pruneOldDriveBackups(
  accessToken: string,
  maxToKeep: number = 2
): Promise<number> {
  try {
    const list = await listDriveBackups(accessToken);
    // Sort descending by createdTime / modifiedTime (newest first)
    const sorted = [...list].sort((a, b) => {
      const timeA = new Date(a.createdTime || a.modifiedTime).getTime();
      const timeB = new Date(b.createdTime || b.modifiedTime).getTime();
      return timeB - timeA;
    });

    if (sorted.length <= maxToKeep) {
      return 0;
    }

    const toDelete = sorted.slice(maxToKeep);
    let deletedCount = 0;
    for (const file of toDelete) {
      try {
        await deletePortalBackupFromDrive(accessToken, file.id);
        deletedCount++;
      } catch (delErr) {
        console.warn(`Eski yedek silinemedi (${file.name}):`, delErr);
      }
    }
    return deletedCount;
  } catch (err) {
    console.warn('pruneOldDriveBackups genel hata:', err);
    return 0;
  }
}

/**
 * Downloads a backup file from Google Drive and parses its JSON
 */
export async function downloadPortalBackupFromDrive(
  accessToken: string,
  fileId: string
): Promise<PortalBackupPackage> {
  const res = await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`, {
    headers: { Authorization: `Bearer ${accessToken}` }
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Yedek dosyası indirilemedi: ${errText}`);
  }

  const text = await res.text();
  try {
    const parsed = JSON.parse(text);
    return parsed as PortalBackupPackage;
  } catch {
    throw new Error('Yedek dosyası içeriği geçerli bir JSON verisi değil.');
  }
}

/**
 * Deletes a backup file from Google Drive
 */
export async function deletePortalBackupFromDrive(
  accessToken: string,
  fileId: string
): Promise<boolean> {
  const res = await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${accessToken}` }
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Yedek silinemedi: ${errText}`);
  }

  return true;
}
