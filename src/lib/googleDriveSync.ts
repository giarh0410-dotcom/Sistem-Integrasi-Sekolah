import {
  Siswa,
  Guru,
  Staf,
  RombelKelas,
  MataPelajaranItem,
  AbsensiSiswaHarian,
  AbsensiSiswaKelas,
} from '../types/school';
import {
  ALL_DB_COLLECTIONS,
  createOrSyncFullDatabaseSpreadsheet,
  getSheetsDbConfig,
  hasSheetsOAuthToken,
  hasSheetsAppsScriptBridge,
  FullSnapshotPayload,
} from './sheetsDatabase';

export interface SyncData {
  siswaList: Siswa[];
  guruList: Guru[];
  stafList: Staf[];
  rombelList: RombelKelas[];
  mapelList: MataPelajaranItem[];
  absensiHarian: AbsensiSiswaHarian[];
  absensiKelasList: AbsensiSiswaKelas[];
}

function collectLocalStorageSnapshot(overrideData: Partial<SyncData> = {}): FullSnapshotPayload {
  const snapshot: FullSnapshotPayload = {};
  if (typeof window !== 'undefined' && window.localStorage) {
    ALL_DB_COLLECTIONS.forEach((colName) => {
      try {
        const raw = window.localStorage.getItem(colName);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            snapshot[colName] = parsed;
          } else if (parsed && typeof parsed === 'object' && colName === 'edu_schoolSettings') {
            snapshot[colName] = [{ id: 'current', ...parsed }];
          }
        }
      } catch {
        // ignore invalid local cache entries
      }
    });
  }

  if (overrideData.siswaList) snapshot.edu_siswaList = overrideData.siswaList;
  if (overrideData.guruList) snapshot.edu_guruList = overrideData.guruList;
  if (overrideData.stafList) snapshot.edu_stafList = overrideData.stafList;
  if (overrideData.rombelList) snapshot.edu_rombelList = overrideData.rombelList;
  if (overrideData.mapelList) snapshot.edu_mapelList = overrideData.mapelList;
  if (overrideData.absensiHarian) snapshot.edu_absensiHarian = overrideData.absensiHarian;
  if (overrideData.absensiKelasList) snapshot.edu_absensiKelasList = overrideData.absensiKelasList;

  return snapshot;
}

export const exportAllToGoogleSheets = async (
  accessToken: string,
  data: SyncData,
  existingSpreadsheetId?: string
): Promise<{ success: boolean; url?: string; spreadsheetId?: string; message: string }> => {
  const hasRealToken = hasSheetsOAuthToken(accessToken);
  const hasBridge = hasSheetsAppsScriptBridge();

  if (!hasRealToken && !hasBridge) {
    return {
      success: false,
      message:
        'Akses Google Workspace belum terhubung. Silakan klik tombol "Sign in with Google" terlebih dahulu atau hubungkan URL Apps Script di Pengaturan Database Spreadsheet.',
    };
  }

  try {
    const cfg = getSheetsDbConfig();
    const targetId = existingSpreadsheetId && !existingSpreadsheetId.includes('demo_')
      ? existingSpreadsheetId
      : cfg.spreadsheetId;
    const timestamp = new Date().toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });
    const title = `Database Sekolah - Sisma Pro (${timestamp})`;

    const snapshot = collectLocalStorageSnapshot(data);

    const res = await createOrSyncFullDatabaseSpreadsheet({
      snapshot,
      explicitToken: accessToken,
      spreadsheetId: targetId || undefined,
      createNew: !targetId,
      title,
      includeReportTabs: true,
    });

    return {
      success: res.success,
      url: res.spreadsheetUrl,
      spreadsheetId: res.spreadsheetId,
      message: res.message,
    };
  } catch (error: any) {
    return {
      success: false,
      message: `Sinkronisasi ke Google Spreadsheet gagal: ${error?.message || error}`,
    };
  }
};
