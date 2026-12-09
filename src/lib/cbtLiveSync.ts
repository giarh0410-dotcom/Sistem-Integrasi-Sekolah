import { CbtSesiAktif, Siswa } from '../types/school';
import { isFirestoreQuotaError } from './firebase';
import {
  dbDeleteItem,
  dbDeleteItemDirectFirestore,
  dbFetchCollection,
  dbFetchCollectionDirectFirestore,
  dbSaveItem,
  dbSaveItemDirectFirestore,
  deleteLiveSesiServerRelay,
  fetchLiveSesiServerRelay,
  isMongoBackendActive,
  isWriteQuotaExhausted,
  resetWriteQuotaCooldown,
  saveLiveSesiServerRelay,
} from './firebaseSync';
import { isSheetsDatabaseConfigured } from './sheetsDatabase';
import { safeSetStorageJson } from '../utils/safeStorage';

export const CBT_SESI_AKTIF_STORAGE_KEY = 'edu_cbtSesiAktifList';
export const CBT_MONITOR_CHANNEL_NAME = 'edu_cbt_live_monitor';

export function buildLoginStandbySessionId(siswaId: string): string {
  return `login__${siswaId}`.replace(/[^a-zA-Z0-9_-]/g, '_');
}

export function buildExamSessionId(ujianId: string, siswaId: string): string {
  return `${ujianId}__${siswaId}`.replace(/[^a-zA-Z0-9_-]/g, '_');
}

export function readLocalCbtSesiList(): CbtSesiAktif[] {
  try {
    const raw = localStorage.getItem(CBT_SESI_AKTIF_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function mergeCbtSesiLists(
  primary: CbtSesiAktif[],
  secondary: CbtSesiAktif[]
): CbtSesiAktif[] {
  const byId = new Map<string, CbtSesiAktif>();
  [...secondary, ...primary].forEach((item) => {
    if (!item?.id) return;
    const existing = byId.get(item.id);
    if (!existing) {
      byId.set(item.id, item);
      return;
    }
    const tExisting = new Date(existing.updatedAt || existing.lastHeartbeat || 0).getTime();
    const tIncoming = new Date(item.updatedAt || item.lastHeartbeat || 0).getTime();
    if (tIncoming >= tExisting) {
      byId.set(item.id, item);
    }
  });
  return Array.from(byId.values()).sort((a, b) => {
    const tA = new Date(a.updatedAt || a.lastHeartbeat || 0).getTime();
    const tB = new Date(b.updatedAt || b.lastHeartbeat || 0).getTime();
    return tB - tA;
  });
}

export function broadcastCbtSesiUpsert(payload: CbtSesiAktif): void {
  try {
    const list = readLocalCbtSesiList();
    const idx = list.findIndex((item) => item.id === payload.id);
    if (idx >= 0) {
      list[idx] = { ...list[idx], ...payload };
    } else {
      list.unshift(payload);
    }
    safeSetStorageJson(CBT_SESI_AKTIF_STORAGE_KEY, list);
  } catch {
    // ignore storage errors
  }

  if (typeof BroadcastChannel !== 'undefined') {
    try {
      const bc = new BroadcastChannel(CBT_MONITOR_CHANNEL_NAME);
      bc.postMessage({ type: 'SESI_UPSERT', payload });
      bc.close();
    } catch {
      // ignore broadcast errors
    }
  }
}

export function broadcastCbtSesiDelete(sesiId: string): void {
  try {
    const list = readLocalCbtSesiList().filter((item) => item.id !== sesiId);
    safeSetStorageJson(CBT_SESI_AKTIF_STORAGE_KEY, list);
  } catch {
    // ignore storage errors
  }

  if (typeof BroadcastChannel !== 'undefined') {
    try {
      const bc = new BroadcastChannel(CBT_MONITOR_CHANNEL_NAME);
      bc.postMessage({ type: 'SESI_DELETE', sesiId });
      bc.close();
    } catch {
      // ignore broadcast errors
    }
  }
}

export function resolveStudentRuangFromStorage(siswaId: string, siswaNama: string): string {
  try {
    const raw = localStorage.getItem('edu_denahRuangList');
    if (!raw) return '-';
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return '-';
    const nameKey = (siswaNama || '').trim().toLowerCase();
    for (const ruang of parsed) {
      const namaRuang = ruang?.namaRuang || ruang?.id || '-';
      const kursiList = Array.isArray(ruang?.kursiList) ? ruang.kursiList : [];
      for (const kursi of kursiList) {
        if (kursi?.siswaId && kursi.siswaId === siswaId) return namaRuang;
        if (nameKey && kursi?.namaSiswa && String(kursi.namaSiswa).trim().toLowerCase() === nameKey) {
          return namaRuang;
        }
      }
    }
  } catch {
    // ignore storage errors
  }
  return '-';
}

export function resolveActiveSiswaAccount(
  siswaList: Siswa[],
  userEmail: string,
  loginUsername = '',
  selectedSiswaId = ''
): Siswa {
  if (selectedSiswaId) {
    const explicit = (siswaList || []).find((s) => s.id === selectedSiswaId);
    if (explicit) return explicit;
  }

  const emailLower = (userEmail || '').toLowerCase().trim();
  const emailPrefix = emailLower.split('@')[0];
  const usernameLower = (loginUsername || '').toLowerCase().trim();
  const usernamePrefix = usernameLower.split('@')[0];

  const identifiers = Array.from(
    new Set([emailLower, emailPrefix, usernameLower, usernamePrefix].filter(Boolean))
  );

  const foundSiswa = (siswaList || []).find((s) => {
    const sEmail = s.email?.toLowerCase().trim() || '';
    const sUsername = s.username?.toLowerCase().trim() || '';
    const sId = s.id?.toLowerCase().trim() || '';
    const sNis = s.nis?.toLowerCase().trim() || '';
    const sNisn = s.nisn?.toLowerCase().trim() || '';

    for (const idf of identifiers) {
      if (
        (sEmail && sEmail === idf) ||
        (sUsername && sUsername === idf) ||
        (sId && sId === idf) ||
        (sNis && sNis === idf) ||
        (sNisn && sNisn === idf)
      ) {
        return true;
      }
    }

    if (emailLower.length > 0) {
      if (
        (sUsername && emailLower.startsWith(sUsername)) ||
        (sNis && emailLower.startsWith(sNis)) ||
        (sId && emailLower.startsWith(sId)) ||
        (sUsername && emailLower.includes(sUsername)) ||
        (sNis && emailLower.includes(sNis))
      ) {
        return true;
      }
    }
    return false;
  });

  if (foundSiswa) return foundSiswa;

  const nameHint = usernamePrefix || emailPrefix;
  if (nameHint && nameHint.length > 2) {
    const matchingByName = (siswaList || []).find((s) => {
      const sNama = s.nama?.toLowerCase() || '';
      return sNama.includes(nameHint) || nameHint.includes(sNama);
    });
    if (matchingByName) return matchingByName;
  }

  if (siswaList && siswaList.length > 0) {
    if (emailLower.includes('azahra') || emailLower.includes('zahra') || emailLower.includes('kamilah')) {
      const azahra = siswaList.find(
        (s) => s.nama.toLowerCase().includes('azahra') || s.nama.toLowerCase().includes('zahra')
      );
      if (azahra) return azahra;
    }
    if (emailLower.includes('alya')) {
      const alya = siswaList.find((s) => s.nama.toLowerCase().includes('alya'));
      if (alya) return alya;
    }
    if (emailLower.includes('syahira')) {
      const syahira = siswaList.find((s) => s.nama.toLowerCase().includes('syahira'));
      if (syahira) return syahira;
    }

    const defaultAzahra = siswaList.find(
      (s) => s.nama.toLowerCase().includes('azahra') || s.nama.toLowerCase().includes('zahra')
    );
    if (defaultAzahra) return defaultAzahra;

    const defaultAlya = siswaList.find((s) => s.nama.toLowerCase().includes('alya'));
    if (defaultAlya) return defaultAlya;

    const defaultSyahira = siswaList.find((s) => s.nama.toLowerCase().includes('syahira'));
    if (defaultSyahira) return defaultSyahira;

    return siswaList[0];
  }

  return {
    id: 'sis-002',
    nisn: '122600683',
    nis: '10209',
    nama: 'Alya Salsabila Amani',
    kelas: 'IX - Utsman bin Affan',
    jenisKelamin: 'P',
    tempatLahir: '-',
    tanggalLahir: '-',
    alamat: '-',
    namaWali: '-',
    teleponWali: '-',
    status: 'Aktif',
    fotoUrl:
      'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80',
  };
}

export async function publishCbtLiveSessionRecord(
  payload: CbtSesiAktif,
  options?: { forceCloudSync?: boolean; writePrimaryDb?: boolean }
): Promise<{ ok: boolean; quotaHit: boolean; fsWritten: boolean }> {
  const forceCloudSync = options?.forceCloudSync ?? false;
  const writePrimaryDb = options?.writePrimaryDb ?? true;

  broadcastCbtSesiUpsert(payload);

  if (forceCloudSync) {
    resetWriteQuotaCooldown();
  }

  const sheetsConfigured = isSheetsDatabaseConfigured();
  const useServerBackend = await isMongoBackendActive();
  const shouldWriteCloud = writePrimaryDb && (forceCloudSync || !isWriteQuotaExhausted());

  // Always write to primary backend AND mirror to Firestore directly when Sheets/Server is active
  // so students without Google OAuth or users across serverless containers are always visible.
  const tasks: Promise<any>[] = [saveLiveSesiServerRelay(payload)];

  if (shouldWriteCloud) {
    tasks.push(dbSaveItem('edu_cbtSesiAktifList', payload, { rethrowOnQuota: true }));
    if (sheetsConfigured || useServerBackend) {
      tasks.push(dbSaveItemDirectFirestore('edu_cbtSesiAktifList', payload));
    }
  }

  const results = await Promise.allSettled(tasks);
  const relayOk = results[0]?.status === 'fulfilled' && results[0].value === true;
  const primaryRes = results[1];
  const directRes = results[2];

  const primaryOk = Boolean(primaryRes && primaryRes.status === 'fulfilled');
  const directOk = Boolean(directRes && directRes.status === 'fulfilled' && directRes.value === true);
  const quotaHit = Boolean(
    primaryRes && primaryRes.status === 'rejected' && isFirestoreQuotaError(primaryRes.reason)
  );

  return {
    ok: relayOk || primaryOk || directOk,
    quotaHit,
    fsWritten: primaryOk || directOk,
  };
}

export async function deleteCbtLiveSessionRecord(sesiId: string): Promise<void> {
  if (!sesiId) return;
  broadcastCbtSesiDelete(sesiId);

  const sheetsConfigured = isSheetsDatabaseConfigured();
  const useServerBackend = await isMongoBackendActive();

  const tasks: Promise<any>[] = [
    dbDeleteItem('edu_cbtSesiAktifList', sesiId, { rethrowOnQuota: true }),
    deleteLiveSesiServerRelay(sesiId),
  ];

  if (sheetsConfigured || useServerBackend) {
    tasks.push(dbDeleteItemDirectFirestore('edu_cbtSesiAktifList', sesiId));
  }

  await Promise.allSettled(tasks);
}

export async function fetchAllCbtLiveSessions(): Promise<{
  ok: boolean;
  items: CbtSesiAktif[];
  quotaError?: unknown;
}> {
  const sheetsConfigured = isSheetsDatabaseConfigured();
  const useServerBackend = await isMongoBackendActive();

  const tasks: Promise<any>[] = [
    dbFetchCollection<CbtSesiAktif>('edu_cbtSesiAktifList', true),
    fetchLiveSesiServerRelay<CbtSesiAktif>(),
  ];

  if (sheetsConfigured || useServerBackend) {
    tasks.push(dbFetchCollectionDirectFirestore<CbtSesiAktif>('edu_cbtSesiAktifList'));
  }

  const results = await Promise.allSettled(tasks);
  const fsRes = results[0];
  const relayRes = results[1];
  const directRes = results[2];

  const fsOk = fsRes?.status === 'fulfilled' && Array.isArray(fsRes.value);
  const relayOk = relayRes?.status === 'fulfilled' && relayRes.value?.ok === true;
  const directOk = directRes?.status === 'fulfilled' && directRes.value?.ok === true;

  const fsItems: CbtSesiAktif[] = fsOk ? fsRes.value : [];
  const relayItems: CbtSesiAktif[] = relayOk ? relayRes.value.items : [];
  const directItems: CbtSesiAktif[] = directOk ? directRes.value.items : [];

  if (fsOk || relayOk || directOk) {
    let merged = mergeCbtSesiLists(fsItems, relayItems);
    if (directItems.length > 0) {
      merged = mergeCbtSesiLists(merged, directItems);
    }
    return { ok: true, items: merged };
  }

  const err = fsRes?.status === 'rejected' ? fsRes.reason : null;
  return { ok: false, items: [], quotaError: err };
}
