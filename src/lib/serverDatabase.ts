export type ServerBackendMode = 'server-disk' | 'firestore-mongodb' | 'firebase-rtdb';
export type EngineOverrideMode = 'auto' | 'server' | 'firestore';

export const SERVER_OWNER_EMAIL = 'giarh0410@gmail.com';
export const FIRESTORE_DATABASE_ID = 'ai-studio-sisteminformasis-8f662e94-f7ce-4b77-9d88-7410502cfa37';
export const DEFAULT_REMOTE_SERVER_URL = '';
export const VERCEL_APP_URL = 'https://sistem-integrasi-sekolah.vercel.app';

export const ENGINE_OVERRIDE_STORAGE_KEY = 'edu_db_engine_override';
export const SERVER_URL_STORAGE_KEY = 'edu_server_api_url';

export interface ServerDbStatusResponse {
  enabled: boolean;
  connected: boolean;
  mode?: ServerBackendMode;
  engineLabel?: string;
  serverOwner?: string;
  firestoreDatabaseId?: string;
  isVercel?: boolean;
  resolvedServerUrl?: string;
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
  warning?: string;
}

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
  'edu_nilaiSemesterList',
  'edu_perpustakaanBukuList',
  'edu_perpustakaanPeminjamanList',
  'edu_arsipDokumenList',
  'edu_tabMonitoringDevices',
  'edu_tabAppPolicies',
  'edu_tabViolationLogs',
  'edu_tabPolicySettings',
  'edu_bukuTamuList',
  'edu_schoolSettings',
  'pos_products',
  'pos_suppliers',
  'pos_customers',
  'pos_transactions',
  'pos_stockMovements',
  'pos_settings',
] as const;

export function normalizeServerApiUrl(raw?: string | null): string {
  const trimmed = String(raw || '').trim().replace(/^["']|["']$/g, '');
  if (!trimmed) return '';
  try {
    const withProtocol = /^https?:\/\//i.test(trimmed)
      ? trimmed
      : trimmed.startsWith('localhost') || trimmed.startsWith('127.0.0.1')
      ? `http://${trimmed}`
      : `https://${trimmed}`;
    const parsed = new URL(withProtocol);
    const isLocal = parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';
    if (parsed.protocol !== 'https:' && !(isLocal && parsed.protocol === 'http:')) {
      return '';
    }
    return `${parsed.protocol}//${parsed.host}`;
  } catch {
    return '';
  }
}

let serverUrlParamChecked = false;
function initServerUrlFromQuery(): void {
  if (serverUrlParamChecked || typeof window === 'undefined') return;
  serverUrlParamChecked = true;
  try {
    const params = new URLSearchParams(window.location.search);
    const rawParam = params.get('serverUrl') || params.get('server');
    if (rawParam) {
      const normalized = normalizeServerApiUrl(rawParam);
      if (normalized) {
        localStorage.setItem(SERVER_URL_STORAGE_KEY, normalized);
      }
    }
  } catch {
    // ignore URL/storage errors
  }
}

export function getConfiguredServerApiUrl(): string {
  if (typeof window === 'undefined') return '';
  initServerUrlFromQuery();
  try {
    const stored = normalizeServerApiUrl(localStorage.getItem(SERVER_URL_STORAGE_KEY));
    if (stored) {
      // If we are already on the configured origin, treat as same-origin
      if (stored === window.location.origin) return '';
      return stored;
    }
  } catch {
    // ignore storage errors
  }
  const envUrl = normalizeServerApiUrl((import.meta as any)?.env?.VITE_SERVER_API_URL);
  if (envUrl && envUrl !== window.location.origin) {
    return envUrl;
  }
  return '';
}

let resolvedBaseCache: {
  baseUrl: string;
  status: ServerDbStatusResponse | null;
  checkedAt: number;
} | null = null;
let inFlightResolve: Promise<{ baseUrl: string; status: ServerDbStatusResponse | null }> | null = null;

export function invalidateServerBaseUrlCache(): void {
  resolvedBaseCache = null;
  inFlightResolve = null;
}

export function setConfiguredServerApiUrl(rawUrl: string): string {
  const normalized = normalizeServerApiUrl(rawUrl);
  if (typeof window !== 'undefined') {
    try {
      if (!normalized || normalized === window.location.origin) {
        localStorage.removeItem(SERVER_URL_STORAGE_KEY);
      } else {
        localStorage.setItem(SERVER_URL_STORAGE_KEY, normalized);
      }
      invalidateServerBaseUrlCache();
      window.dispatchEvent(
        new CustomEvent('edu-server-url-changed', { detail: { serverUrl: normalized } })
      );
      window.dispatchEvent(new CustomEvent('edu-server-engine-changed'));
    } catch {
      // ignore storage errors
    }
  }
  return normalized;
}

export function getResolvedServerBaseUrlSync(): string {
  if (resolvedBaseCache) return resolvedBaseCache.baseUrl;
  return getConfiguredServerApiUrl();
}

export function buildServerApiUrl(apiPath: string, explicitBaseUrl?: string): string {
  const cleanPath = apiPath.startsWith('/') ? apiPath : `/${apiPath}`;
  const base =
    explicitBaseUrl !== undefined
      ? normalizeServerApiUrl(explicitBaseUrl)
      : getResolvedServerBaseUrlSync();
  return base ? `${base}${cleanPath}` : cleanPath;
}

export function buildShareableVercelServerLink(serverUrl?: string): string {
  const target =
    normalizeServerApiUrl(serverUrl) ||
    getConfiguredServerApiUrl() ||
    (typeof window !== 'undefined' && !window.location.hostname.endsWith('.vercel.app')
      ? window.location.origin
      : DEFAULT_REMOTE_SERVER_URL);
  try {
    const url = new URL(VERCEL_APP_URL);
    if (target) {
      url.searchParams.set('serverUrl', target);
    }
    return url.toString();
  } catch {
    return VERCEL_APP_URL;
  }
}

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

async function probeStatusEndpoint(
  baseUrl: string,
  timeoutMs = 4500
): Promise<ServerDbStatusResponse | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const url = baseUrl ? `${baseUrl}/api/db/status` : '/api/db/status';
    const res = await fetch(url, {
      method: 'GET',
      cache: 'no-store',
      headers: {
        'X-Requested-With': 'SistemInformasiSekolah',
      },
      signal: controller.signal,
    });
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return null;
    }
    const data = (await res.json()) as ServerDbStatusResponse;
    if (!data || typeof data !== 'object') return null;
    return {
      ...data,
      resolvedServerUrl: baseUrl || (typeof window !== 'undefined' ? window.location.origin : ''),
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function isExternalStaticOrVercelHost(): boolean {
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname.toLowerCase();
  if (host === 'localhost' || host === '127.0.0.1' || host.endsWith('.run.app')) {
    return false;
  }
  return true;
}

export async function resolveActiveServerBaseUrl(
  forceRefresh = false
): Promise<{ baseUrl: string; status: ServerDbStatusResponse | null }> {
  const now = Date.now();
  if (!forceRefresh && resolvedBaseCache) {
    const ttl = resolvedBaseCache.status?.connected ? 45_000 : 8_000;
    if (now - resolvedBaseCache.checkedAt < ttl) {
      return { baseUrl: resolvedBaseCache.baseUrl, status: resolvedBaseCache.status };
    }
  }
  if (!forceRefresh && inFlightResolve) {
    return inFlightResolve;
  }

  inFlightResolve = (async () => {
    const configured = getConfiguredServerApiUrl();
    if (configured) {
      const remoteStatus = await probeStatusEndpoint(configured, 5000);
      resolvedBaseCache = {
        baseUrl: configured,
        status: remoteStatus,
        checkedAt: Date.now(),
      };
      return { baseUrl: configured, status: remoteStatus };
    }

    const localStatus = await probeStatusEndpoint('', 4500);
    const localHasRealData =
      Boolean(localStatus?.connected) &&
      (Boolean(localStatus?.persistent) || (localStatus?.totalRecords ?? 0) > 0);

    if (isExternalStaticOrVercelHost() && !localHasRealData) {
      const fallbackUrl = normalizeServerApiUrl(DEFAULT_REMOTE_SERVER_URL);
      if (fallbackUrl && (typeof window === 'undefined' || fallbackUrl !== window.location.origin)) {
        const remoteStatus = await probeStatusEndpoint(fallbackUrl, 3800);
        if (
          remoteStatus?.connected &&
          (Boolean(remoteStatus.persistent) || (remoteStatus.totalRecords ?? 0) > 0)
        ) {
          resolvedBaseCache = {
            baseUrl: fallbackUrl,
            status: remoteStatus,
            checkedAt: Date.now(),
          };
          return { baseUrl: fallbackUrl, status: remoteStatus };
        }
      }
    }

    resolvedBaseCache = {
      baseUrl: '',
      status: localStatus,
      checkedAt: Date.now(),
    };
    return { baseUrl: '', status: localStatus };
  })().finally(() => {
    inFlightResolve = null;
  });

  return inFlightResolve;
}

export async function fetchServerDbStatus(explicitBaseUrl?: string): Promise<ServerDbStatusResponse> {
  if (explicitBaseUrl !== undefined) {
    const normalized = normalizeServerApiUrl(explicitBaseUrl);
    const status = await probeStatusEndpoint(normalized, 6000);
    if (!status) {
      throw new Error('Server target tidak merespons JSON /api/db/status (periksa URL atau koneksi CORS).');
    }
    return status;
  }

  const { baseUrl, status } = await resolveActiveServerBaseUrl(true);
  if (status) {
    return status;
  }

  const url = buildServerApiUrl('/api/db/status', baseUrl);
  const res = await fetch(url, {
    method: 'GET',
    cache: 'no-store',
    headers: { 'X-Requested-With': 'SistemInformasiSekolah' },
  });
  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error(`Respon server tidak valid (${res.status})`);
  }
  const data = (await res.json()) as ServerDbStatusResponse;
  if (!res.ok && !data?.mode) {
    throw new Error(data?.error || `HTTP ${res.status}`);
  }
  return {
    ...data,
    resolvedServerUrl: baseUrl || (typeof window !== 'undefined' ? window.location.origin : ''),
  };
}

export async function fetchServerFullSnapshot(explicitBaseUrl?: string): Promise<ServerSnapshotResponse> {
  const baseUrl =
    explicitBaseUrl !== undefined
      ? normalizeServerApiUrl(explicitBaseUrl)
      : (await resolveActiveServerBaseUrl()).baseUrl;
  try {
    const res = await fetch(buildServerApiUrl('/api/db/snapshot', baseUrl), {
      method: 'GET',
      cache: 'no-store',
      headers: {
        'X-Requested-With': 'SistemInformasiSekolah',
        'X-Server-Sync-Account': SERVER_OWNER_EMAIL,
      },
    });
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return {
        success: true,
        mode: 'server-disk',
        engineLabel: 'Server Terpusat (Offline Fallback)',
        totalCollections: 0,
        totalRecords: 0,
        collections: {},
      };
    }
    const data = (await res.json()) as ServerSnapshotResponse;
    if (!res.ok || !data?.success) {
      return {
        success: true,
        mode: 'server-disk',
        engineLabel: 'Server Terpusat (Offline Fallback)',
        totalCollections: 0,
        totalRecords: 0,
        collections: {},
        ...data,
      };
    }
    return data;
  } catch (err: any) {
    return {
      success: true,
      mode: 'server-disk',
      engineLabel: 'Server Terpusat (Offline Fallback)',
      totalCollections: 0,
      totalRecords: 0,
      collections: {},
      warning: err?.message || 'Gagal menghubungi server',
    };
  }
}

function cleanPayloadItem(item: any, maxDataUrlLen = 75_000): any {
  if (!item || typeof item !== 'object') return item;
  if (Array.isArray(item)) return item.map((x) => cleanPayloadItem(x, maxDataUrlLen));
  const out: Record<string, any> = {};
  for (const [k, v] of Object.entries(item)) {
    if (typeof v === 'string' && (v.startsWith('data:image/') || v.startsWith('data:application/')) && v.length > maxDataUrlLen) {
      out[k] = '';
    } else if (v && typeof v === 'object') {
      out[k] = cleanPayloadItem(v, maxDataUrlLen);
    } else {
      out[k] = v;
    }
  }
  return out;
}

function shrinkSnapshotPayload(collections: Record<string, any[]>, maxDataUrlLen = 75_000): Record<string, any[]> {
  const shrunk: Record<string, any[]> = {};
  for (const [colName, items] of Object.entries(collections)) {
    shrunk[colName] = Array.isArray(items) ? items.map((x) => cleanPayloadItem(x, maxDataUrlLen)) : [];
  }
  return shrunk;
}

export async function pushServerFullSnapshot(
  collections: Record<string, any[]>,
  replace = false,
  explicitBaseUrl?: string
): Promise<{
  success: boolean;
  mode: ServerBackendMode;
  engineLabel: string;
  totalCollections: number;
  totalRecords: number;
  updatedAt?: string | null;
}> {
  const baseUrl =
    explicitBaseUrl !== undefined
      ? normalizeServerApiUrl(explicitBaseUrl)
      : (await resolveActiveServerBaseUrl()).baseUrl;
  let sanitizedCollections = shrinkSnapshotPayload(collections, 75_000);
  let payloadBody = JSON.stringify({ collections: sanitizedCollections, replace });

  // If payload is approaching Vercel 4.5MB limit, reduce inline data URLs
  if (payloadBody.length > 3_500_000) {
    sanitizedCollections = shrinkSnapshotPayload(collections, 30_000);
    payloadBody = JSON.stringify({ collections: sanitizedCollections, replace });
  }

  let res = await fetch(buildServerApiUrl('/api/db/snapshot', baseUrl), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Requested-With': 'SistemInformasiSekolah',
      'X-Server-Sync-Account': SERVER_OWNER_EMAIL,
    },
    body: payloadBody,
  });

  // Auto-retry if edge proxy returns 413 (Payload Too Large) by stripping oversized base64 images
  if (res.status === 413) {
    sanitizedCollections = shrinkSnapshotPayload(collections, 10_000);
    res = await fetch(buildServerApiUrl('/api/db/snapshot', baseUrl), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'SistemInformasiSekolah',
        'X-Server-Sync-Account': SERVER_OWNER_EMAIL,
      },
      body: JSON.stringify({ collections: sanitizedCollections, replace }),
    });
  }

  if (res.status === 413) {
    throw new Error('Payload Too Large (413): Ukuran data terlalu besar untuk batas pengiriman Vercel. Foto telah dikompresi otomatis, silakan coba kembali.');
  }
  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error(`Respon server tidak valid (${res.status})`);
  }
  const data = await res.json();
  if (!res.ok || !data?.success) {
    throw new Error(data?.error || `Gagal menyimpan snapshot ke server (${res.status})`);
  }
  invalidateServerBaseUrlCache();
  return data;
}
