export type ServerBackendMode = 'server-disk' | 'firestore-mongodb' | 'firebase-rtdb';
export type EngineOverrideMode = 'auto' | 'server' | 'firestore';

export interface ServerDbStatusResponse {
  enabled: boolean;
  connected: boolean;
  mode?: ServerBackendMode;
  engineLabel?: string;
  persistent?: boolean;
  ephemeral?: boolean;
  totalCollections?: number;
  totalRecords?: number;
  collectionCounts?: Record<string, number>;
  updatedAt?: string | null;
  warning?: string;
  error?: string;
}

export interface ServerSnapshotResponse {
  success: boolean;
  mode: ServerBackendMode;
  engineLabel: string;
  persistent?: boolean;
  totalCollections: number;
  totalRecords: number;
  updatedAt?: string | null;
  collections: Record<string, any[]>;
  error?: string;
}

export const ENGINE_OVERRIDE_STORAGE_KEY = 'edu_db_engine_override';

export const ALL_SERVER_SYNC_COLLECTIONS = [
  'edu_rombelList',
  'edu_siswaList',
  'edu_guruList',
  'edu_stafList',
  'edu_mapelList',
  'edu_ekskulList',
  'edu_absensiHarian',
  'edu_absensiKelasList',
  'edu_absensiGuruList',
  'edu_bankSoalList',
  'edu_ujianList',
  'edu_hasilUjianList',
  'edu_jadwalUjianList',
  'edu_cbtSettings',
  'edu_cbtSesiAktifList',
  'edu_denahRuangList',
  'edu_pengawasUjianList',
  'edu_beritaAcaraUjianList',
  'edu_kisiKisiSoalList',
  'edu_administrasiList',
  'edu_jadwalList',
  'edu_jadwalSettings',
  'edu_modulAjarList',
  'edu_kalenderList',
  'edu_supervisi_list',
  'edu_bkKonselingList',
  'edu_bkJanjiTemuList',
  'edu_tagihanList',
  'edu_transaksiList',
  'edu_tarifBiayaList',
  'edu_gajiList',
  'edu_raporList',
  'edu_raporTahfidzList',
  'edu_tujuanPembelajaranList',
  'edu_kokurikulerList',
  'edu_schoolSettings',
  'pos_products',
  'pos_suppliers',
  'pos_customers',
  'pos_transactions',
  'pos_stockMovements',
  'pos_settings',
] as const;

export function getServerDbOverride(): EngineOverrideMode {
  if (typeof window === 'undefined') return 'auto';
  try {
    const raw = localStorage.getItem(ENGINE_OVERRIDE_STORAGE_KEY);
    if (raw === 'server' || raw === 'firestore') return raw;
  } catch {
    // ignore storage errors
  }
  return 'auto';
}

export function setServerDbOverride(mode: EngineOverrideMode): void {
  if (typeof window === 'undefined') return;
  try {
    if (mode === 'auto') {
      localStorage.removeItem(ENGINE_OVERRIDE_STORAGE_KEY);
    } else {
      localStorage.setItem(ENGINE_OVERRIDE_STORAGE_KEY, mode);
    }
    window.dispatchEvent(new CustomEvent('edu-server-engine-changed', { detail: { mode } }));
  } catch {
    // ignore storage errors
  }
}

export async function fetchServerDbStatus(): Promise<ServerDbStatusResponse> {
  const res = await fetch('/api/db/status', {
    method: 'GET',
    cache: 'no-store',
  });
  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error(`Respon server tidak valid (${res.status})`);
  }
  const data = (await res.json()) as ServerDbStatusResponse;
  if (!res.ok && !data?.mode) {
    throw new Error(data?.error || `HTTP ${res.status}`);
  }
  return data;
}

export async function fetchServerFullSnapshot(): Promise<ServerSnapshotResponse> {
  const res = await fetch('/api/db/snapshot', {
    method: 'GET',
    cache: 'no-store',
  });
  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error(`Respon server tidak valid (${res.status})`);
  }
  const data = (await res.json()) as ServerSnapshotResponse;
  if (!res.ok || !data?.success) {
    throw new Error(data?.error || `Gagal membaca snapshot server (${res.status})`);
  }
  return data;
}

export async function pushServerFullSnapshot(
  collections: Record<string, any[]>,
  replace = false
): Promise<{
  success: boolean;
  mode: ServerBackendMode;
  engineLabel: string;
  totalCollections: number;
  totalRecords: number;
  updatedAt?: string | null;
}> {
  const res = await fetch('/api/db/snapshot', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Requested-With': 'SistemInformasiSekolah',
    },
    body: JSON.stringify({ collections, replace }),
  });
  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error(`Respon server tidak valid (${res.status})`);
  }
  const data = await res.json();
  if (!res.ok || !data?.success) {
    throw new Error(data?.error || `Gagal menyimpan snapshot ke server (${res.status})`);
  }
  return data;
}
