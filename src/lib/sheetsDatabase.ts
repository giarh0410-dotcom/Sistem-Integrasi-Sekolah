import { clearAccessToken, getAccessToken } from './firebase';

export const MASTER_STORE_SHEET = '_DB_MASTER_STORE';
const CONFIG_STORAGE_KEY = 'edu_sheets_db_config';
const CHUNK_CHAR_LIMIT = 42_000;
const STORE_CACHE_TTL_MS = 10_000;
const FLUSH_DEBOUNCE_MS = 1_200;

export const ALL_DB_COLLECTIONS = [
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
  'edu_administrasiList',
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
] as const;

export const REPORT_TABS = [
  'Data Siswa',
  'Data Guru',
  'Data Staf',
  'Rombel Kelas',
  'Mata Pelajaran',
  'Absensi Harian Siswa',
  'Jurnal & Absensi Mapel',
  'Tagihan Keuangan',
  'Transaksi Keuangan',
  'Gaji & Payroll',
] as const;

export interface SheetsDatabaseConfig {
  enabled: boolean;
  spreadsheetId: string;
  spreadsheetUrl: string;
  spreadsheetTitle?: string;
  appsScriptUrl?: string;
  autoSync: boolean;
  autoSyncConsentGranted?: boolean;
  lastSyncTime?: string;
}

const DEFAULT_CONFIG: SheetsDatabaseConfig = {
  enabled: false,
  spreadsheetId: '',
  spreadsheetUrl: '',
  spreadsheetTitle: '',
  appsScriptUrl: '',
  autoSync: false,
  autoSyncConsentGranted: false,
  lastSyncTime: '',
};

let urlParamsChecked = false;

export function extractSpreadsheetId(input: string): string {
  const trimmed = (input || '').trim();
  if (!trimmed) return '';
  const match = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (match && match[1]) return match[1];
  const cleanId = trimmed.replace(/[^a-zA-Z0-9-_]/g, '');
  return cleanId;
}

export function normalizeAppsScriptUrl(input: string): string {
  const trimmed = (input || '').trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' && parsed.hostname === 'script.google.com' && parsed.pathname.startsWith('/macros/s/')) {
      return parsed.toString();
    }
  } catch {
    return '';
  }
  return '';
}

export function buildSpreadsheetUrl(spreadsheetId: string): string {
  return spreadsheetId ? `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit` : '';
}

export function getSheetsDbConfig(): SheetsDatabaseConfig {
  if (typeof window === 'undefined') return { ...DEFAULT_CONFIG };
  let parsedConfig: SheetsDatabaseConfig = { ...DEFAULT_CONFIG };
  try {
    const raw = window.localStorage.getItem(CONFIG_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        parsedConfig = {
          ...DEFAULT_CONFIG,
          ...parsed,
          spreadsheetId: extractSpreadsheetId(String(parsed.spreadsheetId || '')),
          appsScriptUrl: normalizeAppsScriptUrl(String(parsed.appsScriptUrl || '')),
        };
        if (parsedConfig.spreadsheetId && !parsedConfig.spreadsheetUrl) {
          parsedConfig.spreadsheetUrl = buildSpreadsheetUrl(parsedConfig.spreadsheetId);
        }
      }
    }
  } catch {
    // ignore invalid JSON
  }

  if (!urlParamsChecked) {
    urlParamsChecked = true;
    try {
      const params = new URLSearchParams(window.location.search);
      const sheetParam = params.get('sheetDb') || params.get('db');
      const scriptParam = params.get('appsScript');
      let changed = false;

      if (sheetParam) {
        const extracted = extractSpreadsheetId(sheetParam);
        if (extracted) {
          parsedConfig.spreadsheetId = extracted;
          parsedConfig.spreadsheetUrl = buildSpreadsheetUrl(extracted);
          parsedConfig.enabled = true;
          changed = true;
        }
      }
      if (scriptParam) {
        const validScript = normalizeAppsScriptUrl(scriptParam);
        if (validScript) {
          parsedConfig.appsScriptUrl = validScript;
          parsedConfig.enabled = true;
          changed = true;
        }
      }
      if (changed) {
        saveSheetsDbConfig(parsedConfig);
      }
    } catch {
      // ignore URL parsing errors
    }
  }

  return parsedConfig;
}

export function saveSheetsDbConfig(patch: Partial<SheetsDatabaseConfig>): SheetsDatabaseConfig {
  const current = getSheetsDbConfig();
  const nextId = patch.spreadsheetId !== undefined ? extractSpreadsheetId(patch.spreadsheetId) : current.spreadsheetId;
  const nextScript = patch.appsScriptUrl !== undefined ? normalizeAppsScriptUrl(patch.appsScriptUrl) : current.appsScriptUrl;
  const next: SheetsDatabaseConfig = {
    ...current,
    ...patch,
    spreadsheetId: nextId,
    spreadsheetUrl: nextId ? buildSpreadsheetUrl(nextId) : '',
    appsScriptUrl: nextScript || '',
  };

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(next));
      window.dispatchEvent(new CustomEvent('edu-sheets-config-updated', { detail: next }));
    } catch {
      // ignore storage errors
    }
  }

  // Clear store cache if target spreadsheet changed
  if (nextId !== current.spreadsheetId) {
    invalidateSheetsStoreCache();
  }

  return next;
}

export function buildShareableSheetsLink(spreadsheetId: string, appsScriptUrl?: string): string {
  if (typeof window === 'undefined' || !spreadsheetId) return '';
  try {
    const url = new URL(window.location.origin + window.location.pathname);
    url.searchParams.set('sheetDb', extractSpreadsheetId(spreadsheetId));
    const validScript = normalizeAppsScriptUrl(appsScriptUrl || '');
    if (validScript) {
      url.searchParams.set('appsScript', validScript);
    }
    return url.toString();
  } catch {
    return '';
  }
}

function getUsableOAuthToken(explicitToken?: string): string | null {
  const candidate = (explicitToken || getAccessToken() || '').trim();
  if (!candidate) return null;
  if (
    candidate.includes('demo_') ||
    candidate === 'gmail_oauth_token_active' ||
    candidate === 'demo_oauth_active'
  ) {
    return null;
  }
  return candidate;
}

export function hasSheetsOAuthToken(explicitToken?: string): boolean {
  return Boolean(getUsableOAuthToken(explicitToken));
}

export function hasSheetsAppsScriptBridge(): boolean {
  const cfg = getSheetsDbConfig();
  return Boolean(normalizeAppsScriptUrl(cfg.appsScriptUrl || ''));
}

export function isSheetsDatabaseConfigured(): boolean {
  const cfg = getSheetsDbConfig();
  return cfg.enabled && Boolean(cfg.spreadsheetId || normalizeAppsScriptUrl(cfg.appsScriptUrl || ''));
}

export function isSheetsDatabaseActive(): boolean {
  const cfg = getSheetsDbConfig();
  if (!cfg.enabled) return false;
  if (cfg.spreadsheetId && getUsableOAuthToken()) return true;
  if (normalizeAppsScriptUrl(cfg.appsScriptUrl || '')) return true;
  return false;
}

// In-memory store snapshot cache & serialized write queue
let storeLoadedAt = 0;
let storeSpreadsheetId = '';
let inFlightStoreLoad: Promise<Map<string, any[]>> | null = null;
const memoryStore = new Map<string, any[]>();
const dirtyCollections = new Set<string>();
let flushTimer: ReturnType<typeof setTimeout> | null = null;
let flushQueue: Promise<void> = Promise.resolve();
const metadataTabCache = new Map<string, { title: string; sheetTitles: Set<string>; fetchedAt: number }>();

export function invalidateSheetsStoreCache() {
  storeLoadedAt = 0;
  storeSpreadsheetId = '';
  inFlightStoreLoad = null;
  memoryStore.clear();
  dirtyCollections.clear();
  metadataTabCache.clear();
}

function isTokenError(status: number, bodyText: string): boolean {
  if (status === 401) return true;
  const lower = bodyText.toLowerCase();
  return lower.includes('invalid credentials') || lower.includes('unauthenticated');
}

async function sheetsFetchJson<T = any>(
  url: string,
  accessToken: string,
  init?: RequestInit
): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    if (isTokenError(res.status, errText)) {
      clearAccessToken();
      throw new Error('TOKEN_EXPIRED: Sesi Google berakhir. Silakan klik "Sign in with Google" kembali.');
    }
    let parsedMsg = errText;
    try {
      const jsonErr = JSON.parse(errText);
      parsedMsg = jsonErr?.error?.message || errText;
    } catch {
      // keep raw text
    }
    throw new Error(`Google Sheets API (${res.status}): ${parsedMsg}`);
  }

  return (await res.json()) as T;
}

async function callAppsScriptBridge<T = any>(
  appsScriptUrl: string,
  payload: Record<string, unknown>
): Promise<T> {
  const res = await fetch('/api/sheets-bridge', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      scriptUrl: appsScriptUrl,
      payload,
    }),
  });

  const data = (await res.json().catch(() => ({}))) as { success?: boolean; error?: string; data?: T };
  if (!res.ok || data.success === false) {
    throw new Error(data.error || `Gagal menghubungi Apps Script Web App (HTTP ${res.status})`);
  }
  return (data.data ?? data) as T;
}

export async function verifyAndEnsureSpreadsheetTabs(
  spreadsheetId: string,
  accessToken: string,
  requiredTabs: string[]
): Promise<{ title: string; sheetTitles: Set<string> }> {
  const cached = metadataTabCache.get(spreadsheetId);
  const now = Date.now();
  let title = cached?.title || '';
  let sheetTitles = cached ? new Set(cached.sheetTitles) : new Set<string>();

  if (!cached || now - cached.fetchedAt > 60_000 || requiredTabs.some((t) => !sheetTitles.has(t))) {
    const meta = await sheetsFetchJson<{
      properties?: { title?: string };
      sheets?: Array<{ properties?: { title?: string; sheetId?: number } }>;
    }>(
      `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}?fields=properties.title,sheets.properties`,
      accessToken
    );

    title = meta.properties?.title || 'Database Sekolah Spreadsheet';
    sheetTitles = new Set(
      (meta.sheets || [])
        .map((s) => s.properties?.title)
        .filter((t): t is string => Boolean(t))
    );

    const missingTabs = requiredTabs.filter((t) => !sheetTitles.has(t));
    if (missingTabs.length > 0) {
      await sheetsFetchJson(
        `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}:batchUpdate`,
        accessToken,
        {
          method: 'POST',
          body: JSON.stringify({
            requests: missingTabs.map((tabName) => ({
              addSheet: {
                properties: {
                  title: tabName,
                  gridProperties: { frozenRowCount: 1 },
                },
              },
            })),
          }),
        }
      );
      missingTabs.forEach((t) => sheetTitles.add(t));
    }

    metadataTabCache.set(spreadsheetId, { title, sheetTitles, fetchedAt: Date.now() });
  }

  return { title, sheetTitles };
}

function encodeCollectionChunks(collectionName: string, items: any[], updatedAt: string): string[][] {
  const jsonStr = JSON.stringify(Array.isArray(items) ? items : []);
  const chunks: string[] = [];
  if (jsonStr.length === 0) {
    chunks.push('[]');
  } else {
    for (let i = 0; i < jsonStr.length; i += CHUNK_CHAR_LIMIT) {
      chunks.push(jsonStr.slice(i, i + CHUNK_CHAR_LIMIT));
    }
  }

  return chunks.map((chunk, idx) => [
    collectionName,
    String(idx),
    String(chunks.length),
    updatedAt,
    String(Array.isArray(items) ? items.length : 0),
    chunk,
  ]);
}

function decodeMasterStoreRows(rows: any[][]): Map<string, any[]> {
  const grouped = new Map<string, Array<{ idx: number; chunk: string }>>();
  for (const row of rows) {
    if (!Array.isArray(row) || row.length < 6) continue;
    const colName = String(row[0] || '').trim();
    if (!colName || colName === 'collection') continue;
    const chunkIndex = Number(row[1] || 0);
    const chunk = String(row[5] ?? '');
    const list = grouped.get(colName) || [];
    list.push({ idx: chunkIndex, chunk });
    grouped.set(colName, list);
  }

  const decoded = new Map<string, any[]>();
  grouped.forEach((parts, colName) => {
    parts.sort((a, b) => a.idx - b.idx);
    const fullJson = parts.map((p) => p.chunk).join('');
    try {
      const parsed = JSON.parse(fullJson);
      if (Array.isArray(parsed)) {
        decoded.set(colName, parsed);
      }
    } catch (e) {
      console.warn(`Failed to parse collection ${colName} from _DB_MASTER_STORE:`, e);
    }
  });

  return decoded;
}

let sheetsQuotaExhaustedUntil = 0;

export function isSheetsQuotaExhausted(): boolean {
  return Date.now() < sheetsQuotaExhaustedUntil;
}

export async function loadMasterStoreFromSheets(
  forceRefresh = false,
  explicitToken?: string
): Promise<{ collections: Map<string, any[]>; spreadsheetTitle?: string }> {
  const cfg = getSheetsDbConfig();
  const spreadsheetId = cfg.spreadsheetId;
  const accessToken = getUsableOAuthToken(explicitToken);
  const appsScriptUrl = normalizeAppsScriptUrl(cfg.appsScriptUrl || '');

  if (!spreadsheetId && !appsScriptUrl) {
    throw new Error('Spreadsheet ID atau URL Web App Apps Script belum dikonfigurasi.');
  }

  const now = Date.now();
  if (sheetsQuotaExhaustedUntil > now) {
    return { collections: memoryStore, spreadsheetTitle: cfg.spreadsheetTitle };
  }

  if (
    !forceRefresh &&
    storeLoadedAt > 0 &&
    storeSpreadsheetId === spreadsheetId &&
    now - storeLoadedAt < STORE_CACHE_TTL_MS
  ) {
    return { collections: memoryStore, spreadsheetTitle: cfg.spreadsheetTitle };
  }

  if (!forceRefresh && inFlightStoreLoad) {
    const cols = await inFlightStoreLoad;
    return { collections: cols, spreadsheetTitle: cfg.spreadsheetTitle };
  }

  const loader = (async (): Promise<Map<string, any[]>> => {
    if (sheetsQuotaExhaustedUntil > Date.now()) {
      return memoryStore;
    }
    try {
      if (accessToken && spreadsheetId) {
        const meta = await verifyAndEnsureSpreadsheetTabs(spreadsheetId, accessToken, [MASTER_STORE_SHEET]);
        const encodedRange = encodeURIComponent(`'${MASTER_STORE_SHEET}'!A:F`);
        const res = await sheetsFetchJson<{ values?: any[][] }>(
          `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}/values/${encodedRange}`,
          accessToken
        );

        const decoded = decodeMasterStoreRows(Array.isArray(res.values) ? res.values : []);
        memoryStore.clear();
        decoded.forEach((val, key) => memoryStore.set(key, val));
        storeLoadedAt = Date.now();
        storeSpreadsheetId = spreadsheetId;
        if (meta.title && meta.title !== cfg.spreadsheetTitle) {
          saveSheetsDbConfig({ spreadsheetTitle: meta.title });
        }
        return memoryStore;
      }

      if (appsScriptUrl) {
        const bridgeRes = await callAppsScriptBridge<{
          rows?: any[][];
          spreadsheetTitle?: string;
        }>(appsScriptUrl, {
          action: 'readMasterStore',
          spreadsheetId,
        });

        const decoded = decodeMasterStoreRows(Array.isArray(bridgeRes?.rows) ? bridgeRes.rows : []);
        memoryStore.clear();
        decoded.forEach((val, key) => memoryStore.set(key, val));
        storeLoadedAt = Date.now();
        storeSpreadsheetId = spreadsheetId;
        if (bridgeRes?.spreadsheetTitle) {
          saveSheetsDbConfig({ spreadsheetTitle: bridgeRes.spreadsheetTitle });
        }
        return memoryStore;
      }

      throw new Error('TOKEN_REQUIRED: Masuk dengan akun Google terlebih dahulu untuk membaca database Spreadsheet.');
    } catch (err: any) {
      const msg = String(err?.message || '').toLowerCase();
      if (msg.includes('429') || msg.includes('quota') || msg.includes('resource_exhausted')) {
        sheetsQuotaExhaustedUntil = Date.now() + 5 * 60_000;
        console.warn('Google Sheets API Quota (429) reached. Using local cache fallback for 5 minutes.');
        return memoryStore;
      }
      throw err;
    }
  })().finally(() => {
    inFlightStoreLoad = null;
  });

  inFlightStoreLoad = loader;
  try {
    const cols = await loader;
    return { collections: cols, spreadsheetTitle: getSheetsDbConfig().spreadsheetTitle };
  } catch (err: any) {
    const msg = String(err?.message || '').toLowerCase();
    if (msg.includes('429') || msg.includes('quota') || msg.includes('resource_exhausted')) {
      sheetsQuotaExhaustedUntil = Date.now() + 5 * 60_000;
      return { collections: memoryStore, spreadsheetTitle: getSheetsDbConfig().spreadsheetTitle };
    }
    throw err;
  }
}

async function writeMasterStoreToSheets(explicitToken?: string): Promise<void> {
  const cfg = getSheetsDbConfig();
  const spreadsheetId = cfg.spreadsheetId;
  const accessToken = getUsableOAuthToken(explicitToken);
  const appsScriptUrl = normalizeAppsScriptUrl(cfg.appsScriptUrl || '');

  if (!spreadsheetId && !appsScriptUrl) return;

  // Ensure existing collections in sheet are merged before overwriting _DB_MASTER_STORE
  if (storeLoadedAt === 0 || storeSpreadsheetId !== spreadsheetId) {
    const pendingSnapshot = new Map(memoryStore);
    try {
      await loadMasterStoreFromSheets(true, accessToken || undefined);
    } catch {
      // Ignore if empty sheet
    }
    pendingSnapshot.forEach((items, key) => memoryStore.set(key, items));
  }

  const nowIso = new Date().toISOString();
  const header = ['collection', 'chunkIndex', 'totalChunks', 'updatedAt', 'itemCount', 'payloadJson'];
  const allRows: string[][] = [header];

  const sortedKeys = Array.from(memoryStore.keys()).sort();
  for (const colName of sortedKeys) {
    const items = memoryStore.get(colName) || [];
    const encoded = encodeCollectionChunks(colName, items, nowIso);
    allRows.push(...encoded);
  }

  if (accessToken && spreadsheetId) {
    await verifyAndEnsureSpreadsheetTabs(spreadsheetId, accessToken, [MASTER_STORE_SHEET]);
    const clearRange = encodeURIComponent(`'${MASTER_STORE_SHEET}'!A:F`);
    await sheetsFetchJson(
      `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}/values/${clearRange}:clear`,
      accessToken,
      { method: 'POST', body: JSON.stringify({}) }
    );

    const writeRange = encodeURIComponent(`'${MASTER_STORE_SHEET}'!A1`);
    await sheetsFetchJson(
      `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}/values/${writeRange}?valueInputOption=RAW`,
      accessToken,
      {
        method: 'PUT',
        body: JSON.stringify({ values: allRows }),
      }
    );
  } else if (appsScriptUrl) {
    await callAppsScriptBridge(appsScriptUrl, {
      action: 'writeMasterStore',
      spreadsheetId,
      rows: allRows,
    });
  } else {
    throw new Error('TOKEN_REQUIRED: Masuk dengan akun Google terlebih dahulu untuk menyimpan ke Spreadsheet.');
  }

  dirtyCollections.clear();
  storeLoadedAt = Date.now();
  storeSpreadsheetId = spreadsheetId;
  saveSheetsDbConfig({
    lastSyncTime: new Date().toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }),
  });
}

function enqueueSheetsFlush(explicitToken?: string): Promise<void> {
  flushQueue = flushQueue
    .catch(() => undefined)
    .then(() => writeMasterStoreToSheets(explicitToken));
  return flushQueue;
}

function scheduleSheetsFlush() {
  if (flushTimer) clearTimeout(flushTimer);
  flushTimer = setTimeout(() => {
    flushTimer = null;
    void enqueueSheetsFlush().catch((err) => {
      console.warn('Scheduled Sheets DB flush warning:', err);
    });
  }, FLUSH_DEBOUNCE_MS);
}

// Collection-level CRUD API used by firebaseSync.ts when Spreadsheet DB mode is active
export async function sheetsFetchCollection<T>(
  collectionName: string,
  fromServer = false
): Promise<T[]> {
  const { collections } = await loadMasterStoreFromSheets(fromServer);
  const items = collections.get(collectionName);
  return Array.isArray(items) ? (items as T[]) : [];
}

export async function sheetsFetchItem<T extends { id: string }>(
  collectionName: string,
  docId: string,
  fromServer = false
): Promise<T | null> {
  const items = await sheetsFetchCollection<T>(collectionName, fromServer);
  const found = items.find((item) => item && String(item.id) === String(docId));
  return found || null;
}

export async function sheetsSaveCollection<T>(
  collectionName: string,
  items: T[],
  options?: { immediate?: boolean }
): Promise<void> {
  memoryStore.set(collectionName, Array.isArray(items) ? items : []);
  dirtyCollections.add(collectionName);
  if (options?.immediate) {
    if (flushTimer) {
      clearTimeout(flushTimer);
      flushTimer = null;
    }
    await enqueueSheetsFlush();
  } else {
    scheduleSheetsFlush();
  }
}

export async function sheetsSaveItem<T extends { id: string }>(
  collectionName: string,
  item: T,
  options?: { immediate?: boolean }
): Promise<void> {
  if (storeLoadedAt === 0) {
    try {
      await loadMasterStoreFromSheets(false);
    } catch {
      // proceed with existing memoryStore
    }
  }
  const existing = [...(memoryStore.get(collectionName) || [])];
  const idx = existing.findIndex((el) => el && String(el.id) === String(item.id));
  if (idx >= 0) {
    existing[idx] = item;
  } else {
    existing.push(item);
  }
  await sheetsSaveCollection(collectionName, existing, options);
}

export async function sheetsMergeItem(
  collectionName: string,
  docId: string,
  patch: Record<string, any>
): Promise<void> {
  if (storeLoadedAt === 0) {
    try {
      await loadMasterStoreFromSheets(false);
    } catch {
      // proceed
    }
  }
  const existing = [...(memoryStore.get(collectionName) || [])];
  const idx = existing.findIndex((el) => el && String(el.id) === String(docId));
  if (idx >= 0) {
    existing[idx] = { ...existing[idx], ...patch, id: docId };
  } else {
    existing.push({ ...patch, id: docId });
  }
  await sheetsSaveCollection(collectionName, existing);
}

export async function sheetsBatchMergeItems(
  collectionName: string,
  updates: Array<{ id: string } & Record<string, any>>
): Promise<void> {
  if (updates.length === 0) return;
  if (storeLoadedAt === 0) {
    try {
      await loadMasterStoreFromSheets(false);
    } catch {
      // proceed
    }
  }
  const existing = [...(memoryStore.get(collectionName) || [])];
  const mapById = new Map<string, any>();
  existing.forEach((el) => {
    if (el && el.id) mapById.set(String(el.id), el);
  });
  updates.forEach((upd) => {
    const prev = mapById.get(String(upd.id)) || {};
    mapById.set(String(upd.id), { ...prev, ...upd });
  });
  await sheetsSaveCollection(collectionName, Array.from(mapById.values()));
}

export async function sheetsDeleteItem(collectionName: string, docId: string): Promise<void> {
  if (storeLoadedAt === 0) {
    try {
      await loadMasterStoreFromSheets(false);
    } catch {
      // proceed
    }
  }
  const existing = [...(memoryStore.get(collectionName) || [])];
  const filtered = existing.filter((el) => !el || String(el.id) !== String(docId));
  await sheetsSaveCollection(collectionName, filtered);
}

export async function sheetsClearCollection(collectionName: string): Promise<boolean> {
  await sheetsSaveCollection(collectionName, [], { immediate: true });
  return true;
}

export interface FullSnapshotPayload {
  [collectionName: string]: any[];
}

export function buildHumanReadableValueRanges(snapshot: FullSnapshotPayload): Array<{ range: string; values: any[][] }> {
  const siswaList = Array.isArray(snapshot.edu_siswaList) ? snapshot.edu_siswaList : [];
  const guruList = Array.isArray(snapshot.edu_guruList) ? snapshot.edu_guruList : [];
  const stafList = Array.isArray(snapshot.edu_stafList) ? snapshot.edu_stafList : [];
  const rombelList = Array.isArray(snapshot.edu_rombelList) ? snapshot.edu_rombelList : [];
  const mapelList = Array.isArray(snapshot.edu_mapelList) ? snapshot.edu_mapelList : [];
  const absensiHarian = Array.isArray(snapshot.edu_absensiHarian) ? snapshot.edu_absensiHarian : [];
  const absensiKelasList = Array.isArray(snapshot.edu_absensiKelasList) ? snapshot.edu_absensiKelasList : [];
  const tagihanList = Array.isArray(snapshot.edu_tagihanList) ? snapshot.edu_tagihanList : [];
  const transaksiList = Array.isArray(snapshot.edu_transaksiList) ? snapshot.edu_transaksiList : [];
  const gajiList = Array.isArray(snapshot.edu_gajiList) ? snapshot.edu_gajiList : [];

  return [
    {
      range: "'Data Siswa'!A1",
      values: [
        ['ID Siswa', 'NISN', 'NIS', 'Nama', 'Kelas', 'JK', 'Tempat Lahir', 'Tanggal Lahir', 'Alamat', 'Wali', 'Telepon Wali', 'Status'],
        ...siswaList.map((s) => [
          s.id || '', s.nisn || '', s.nis || '', s.nama || '', s.kelas || '', s.jenisKelamin || '',
          s.tempatLahir || '', s.tanggalLahir || '', s.alamat || '', s.namaWali || '', s.teleponWali || '', s.status || ''
        ]),
      ],
    },
    {
      range: "'Data Guru'!A1",
      values: [
        ['ID Guru', 'NIP/NUPTK', 'Nama', 'Mata Pelajaran', 'Jabatan', 'Email', 'Telepon', 'Status'],
        ...guruList.map((g) => [
          g.id || '', g.nip || g.nuptk || '', g.nama || '', g.mataPelajaran || '', g.jabatan || '',
          g.email || '', g.telepon || '', g.status || ''
        ]),
      ],
    },
    {
      range: "'Data Staf'!A1",
      values: [
        ['ID Staf', 'NIK', 'Nama', 'Bagian', 'Email', 'Telepon', 'Status'],
        ...stafList.map((st) => [
          st.id || '', st.nik || '', st.nama || '', st.bagian || '', st.email || '', st.telepon || '', st.status || ''
        ]),
      ],
    },
    {
      range: "'Rombel Kelas'!A1",
      values: [
        ['ID Rombel', 'Nama Rombel', 'Tingkat', 'Wali Kelas', 'Ruangan', 'Kurikulum', 'Tahun Ajaran', 'Kapasitas'],
        ...rombelList.map((r) => [
          r.id || '', r.namaRombel || '', r.tingkatKelas || '', r.waliKelasNama || '', r.ruangan || '',
          r.kurikulum || '', r.tahunAjaran || '', r.kapasitas ?? 0
        ]),
      ],
    },
    {
      range: "'Mata Pelajaran'!A1",
      values: [
        ['ID Mapel', 'Kode', 'Nama Mata Pelajaran', 'Kategori', 'Tingkat', 'Guru Pengampu', 'Jam/Minggu', 'KKM', 'Kurikulum'],
        ...mapelList.map((m) => [
          m.id || '', m.kodeMapel || '', m.namaMapel || '', m.kategori || '', m.tingkatKelas || '',
          m.guruPengampuNama || '', m.alokasiJamPerMinggu ?? 0, m.kkm ?? 75, m.kurikulum || ''
        ]),
      ],
    },
    {
      range: "'Absensi Harian Siswa'!A1",
      values: [
        ['ID Absensi', 'ID Siswa', 'Tanggal', 'Status Kehadiran', 'Jam Scan', 'Metode'],
        ...absensiHarian.map((a) => [
          a.id || '', a.siswaId || '', a.tanggal || '', a.status || '', a.jamScan || '-', a.metodeScan || '-'
        ]),
      ],
    },
    {
      range: "'Jurnal & Absensi Mapel'!A1",
      values: [
        ['ID Jurnal', 'Kelas', 'Mata Pelajaran', 'Guru Pengajar', 'Tanggal', 'Jam Ke', 'Materi', 'Tujuan Pembelajaran', 'Metode', 'Media', 'Refleksi', 'Tindak Lanjut', 'Catatan'],
        ...absensiKelasList.map((k) => [
          k.id || '', k.kelas || '', k.mataPelajaran || '', k.guruNama || '', k.tanggal || '', k.jamKe || '',
          k.materi || '', k.tujuanPembelajaran || '', k.metodePembelajaran || '', k.mediaPembelajaran || '',
          k.refleksi || '', k.tindakLanjut || '', k.catatan || ''
        ]),
      ],
    },
    {
      range: "'Tagihan Keuangan'!A1",
      values: [
        ['ID Tagihan', 'ID Siswa', 'Nama Siswa', 'Kelas', 'Tipe', 'Nama Tagihan', 'Periode', 'Nominal', 'Terbayar', 'Jatuh Tempo', 'Status'],
        ...tagihanList.map((t) => [
          t.id || '', t.siswaId || '', t.siswaNama || '', t.kelas || '', t.tipe || '', t.namaTagihan || '',
          t.bulanTahun || '-', t.nominal ?? 0, t.terbayar ?? 0, t.jatuhTempo || '-', t.status || ''
        ]),
      ],
    },
    {
      range: "'Transaksi Keuangan'!A1",
      values: [
        ['ID Transaksi', 'ID Tagihan', 'Nama Siswa', 'Pembayaran', 'Tipe', 'Nominal', 'Tanggal', 'Metode', 'Penerima', 'Catatan'],
        ...transaksiList.map((tx) => [
          tx.id || '', tx.tagihanId || '', tx.siswaNama || '', tx.pembayaran || '', tx.tipe || '',
          tx.nominal ?? 0, tx.tanggal || '', tx.metodePembayaran || '', tx.penerima || '', tx.catatan || ''
        ]),
      ],
    },
    {
      range: "'Gaji & Payroll'!A1",
      values: [
        ['ID Gaji', 'Nama Penerima', 'Tipe', 'NIP/NIK', 'Jabatan', 'Bulan', 'Tahun', 'Gaji Pokok', 'Tunjangan', 'Potongan', 'Total Bersih', 'Status'],
        ...gajiList.map((gj) => [
          gj.id || '', gj.penerimaNama || '', gj.penerimaTipe || '', gj.penerimaNipNik || '', gj.jabatan || '',
          gj.bulan || '', gj.tahun || '', gj.gajiPokok ?? 0, gj.tunjangan ?? 0, gj.potongan ?? 0,
          gj.totalDiterima ?? 0, gj.status || ''
        ]),
      ],
    },
  ];
}

export async function createOrSyncFullDatabaseSpreadsheet(params: {
  snapshot: FullSnapshotPayload;
  explicitToken?: string;
  spreadsheetId?: string;
  createNew?: boolean;
  title?: string;
  includeReportTabs?: boolean;
}): Promise<{
  success: boolean;
  spreadsheetId: string;
  spreadsheetUrl: string;
  spreadsheetTitle: string;
  collectionsCount: number;
  message: string;
}> {
  const cfg = getSheetsDbConfig();
  const accessToken = getUsableOAuthToken(params.explicitToken);
  const appsScriptUrl = normalizeAppsScriptUrl(cfg.appsScriptUrl || '');
  let targetId = params.createNew ? '' : extractSpreadsheetId(params.spreadsheetId || cfg.spreadsheetId);

  if (!accessToken && !appsScriptUrl) {
    throw new Error('Silakan masuk dengan akun Google ("Sign in with Google") terlebih dahulu untuk mengelola database Spreadsheet.');
  }

  const allTabTitles = params.includeReportTabs !== false
    ? [MASTER_STORE_SHEET, ...REPORT_TABS]
    : [MASTER_STORE_SHEET];

  let spreadsheetTitle = params.title || cfg.spreadsheetTitle || `Database Sistem Sekolah - ${new Date().toLocaleDateString('id-ID')}`;

  if (!targetId) {
    if (!accessToken) {
      throw new Error('Untuk membuat file Spreadsheet baru di Google Drive, silakan klik "Sign in with Google" terlebih dahulu.');
    }
    const created = await sheetsFetchJson<{
      spreadsheetId?: string;
      spreadsheetUrl?: string;
      properties?: { title?: string };
    }>(
      'https://sheets.googleapis.com/v4/spreadsheets',
      accessToken,
      {
        method: 'POST',
        body: JSON.stringify({
          properties: { title: spreadsheetTitle },
          sheets: allTabTitles.map((tabName) => ({
            properties: {
              title: tabName,
              gridProperties: { frozenRowCount: 1 },
            },
          })),
        }),
      }
    );

    if (!created.spreadsheetId) {
      throw new Error('Google Sheets API tidak mengembalikan ID Spreadsheet baru.');
    }
    targetId = created.spreadsheetId;
    spreadsheetTitle = created.properties?.title || spreadsheetTitle;
    metadataTabCache.set(targetId, {
      title: spreadsheetTitle,
      sheetTitles: new Set(allTabTitles),
      fetchedAt: Date.now(),
    });
  } else if (accessToken) {
    const meta = await verifyAndEnsureSpreadsheetTabs(targetId, accessToken, allTabTitles);
    spreadsheetTitle = meta.title || spreadsheetTitle;
  }

  // Update in-memory store with full snapshot
  memoryStore.clear();
  const entries = Object.entries(params.snapshot);
  entries.forEach(([colName, items]) => {
    memoryStore.set(colName, Array.isArray(items) ? items : []);
  });

  const nowIso = new Date().toISOString();
  const masterRows: string[][] = [
    ['collection', 'chunkIndex', 'totalChunks', 'updatedAt', 'itemCount', 'payloadJson'],
  ];
  entries
    .sort(([a], [b]) => a.localeCompare(b))
    .forEach(([colName, items]) => {
      masterRows.push(...encodeCollectionChunks(colName, Array.isArray(items) ? items : [], nowIso));
    });

  if (accessToken && targetId) {
    const rangesToClear = [`'${MASTER_STORE_SHEET}'!A:F`];
    const valueRanges: Array<{ range: string; values: any[][] }> = [
      { range: `'${MASTER_STORE_SHEET}'!A1`, values: masterRows },
    ];

    if (params.includeReportTabs !== false) {
      REPORT_TABS.forEach((tabName) => {
        rangesToClear.push(`'${tabName}'!A:Z`);
      });
      valueRanges.push(...buildHumanReadableValueRanges(params.snapshot));
    }

    await sheetsFetchJson(
      `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(targetId)}/values:batchClear`,
      accessToken,
      {
        method: 'POST',
        body: JSON.stringify({ ranges: rangesToClear }),
      }
    );

    await sheetsFetchJson(
      `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(targetId)}/values:batchUpdate`,
      accessToken,
      {
        method: 'POST',
        body: JSON.stringify({
          valueInputOption: 'RAW',
          data: valueRanges,
        }),
      }
    );
  } else if (appsScriptUrl && targetId) {
    await callAppsScriptBridge(appsScriptUrl, {
      action: 'writeMasterStore',
      spreadsheetId: targetId,
      rows: masterRows,
    });
  }

  const nowStr = new Date().toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });
  const spreadsheetUrl = buildSpreadsheetUrl(targetId);

  saveSheetsDbConfig({
    enabled: true,
    spreadsheetId: targetId,
    spreadsheetUrl,
    spreadsheetTitle,
    lastSyncTime: nowStr,
  });

  storeLoadedAt = Date.now();
  storeSpreadsheetId = targetId;
  dirtyCollections.clear();

  return {
    success: true,
    spreadsheetId: targetId,
    spreadsheetUrl,
    spreadsheetTitle,
    collectionsCount: entries.length,
    message: `Seluruh ${entries.length} koleksi database aplikasi berhasil disimpan ke Google Spreadsheet "${spreadsheetTitle}".`,
  };
}

export async function loadFullSnapshotFromSpreadsheet(params: {
  spreadsheetId?: string;
  explicitToken?: string;
}): Promise<{
  spreadsheetId: string;
  spreadsheetUrl: string;
  spreadsheetTitle: string;
  collections: Record<string, any[]>;
  totalRecords: number;
}> {
  const cfg = getSheetsDbConfig();
  const targetId = extractSpreadsheetId(params.spreadsheetId || cfg.spreadsheetId);
  if (targetId && targetId !== cfg.spreadsheetId) {
    saveSheetsDbConfig({ spreadsheetId: targetId });
  }

  const { collections, spreadsheetTitle } = await loadMasterStoreFromSheets(true, params.explicitToken);
  const out: Record<string, any[]> = {};
  let totalRecords = 0;

  collections.forEach((items, colName) => {
    out[colName] = Array.isArray(items) ? items : [];
    totalRecords += out[colName].length;
  });

  return {
    spreadsheetId: targetId || getSheetsDbConfig().spreadsheetId,
    spreadsheetUrl: buildSpreadsheetUrl(targetId || getSheetsDbConfig().spreadsheetId),
    spreadsheetTitle: spreadsheetTitle || getSheetsDbConfig().spreadsheetTitle || 'Database Sekolah Spreadsheet',
    collections: out,
    totalRecords,
  };
}

export function getRecommendedAppsScriptCode(spreadsheetId?: string): string {
  const targetId = extractSpreadsheetId(spreadsheetId || '') || 'TEMPEL_SPREADSHEET_ID_DISINI';
  return `// Tempel kode ini di Google Apps Script (Extensions > Apps Script di dalam Google Spreadsheet Anda)
// Lalu klik Deploy > New Deployment > Web App > Execute as: Me > Who has access: Anyone

const SPREADSHEET_ID = '${targetId}';
const MASTER_SHEET = '${MASTER_STORE_SHEET}';

function getSpreadsheet(reqId) {
  var id = (reqId && String(reqId).trim()) ? String(reqId).trim() : SPREADSHEET_ID;
  if (id && id !== 'TEMPEL_SPREADSHEET_ID_DISINI') {
    return SpreadsheetApp.openById(id);
  }
  return SpreadsheetApp.getActiveSpreadsheet();
}

function getOrCreateMasterSheet(ss) {
  var sheet = ss.getSheetByName(MASTER_SHEET);
  if (!sheet) {
    sheet = ss.insertSheet(MASTER_SHEET);
    sheet.appendRow(['collection', 'chunkIndex', 'totalChunks', 'updatedAt', 'itemCount', 'payloadJson']);
  }
  return sheet;
}

function doPost(e) {
  try {
    var body = JSON.parse(e.postData.contents || '{}');
    var ss = getSpreadsheet(body.spreadsheetId);
    var sheet = getOrCreateMasterSheet(ss);

    if (body.action === 'readMasterStore') {
      var lastRow = sheet.getLastRow();
      var rows = lastRow > 0 ? sheet.getRange(1, 1, lastRow, 6).getValues() : [];
      return ContentService.createTextOutput(JSON.stringify({
        success: true,
        spreadsheetTitle: ss.getName(),
        rows: rows
      })).setMimeType(ContentService.MimeType.JSON);
    }

    if (body.action === 'writeMasterStore') {
      var rowsToWrite = Array.isArray(body.rows) ? body.rows : [];
      sheet.clearContents();
      if (rowsToWrite.length > 0) {
        sheet.getRange(1, 1, rowsToWrite.length, 6).setValues(rowsToWrite);
      }
      return ContentService.createTextOutput(JSON.stringify({
        success: true,
        spreadsheetTitle: ss.getName(),
        writtenRows: rowsToWrite.length
      })).setMimeType(ContentService.MimeType.JSON);
    }

    return ContentService.createTextOutput(JSON.stringify({
      success: false,
      error: 'Action tidak dikenali'
    })).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({
      success: false,
      error: String(err && err.message ? err.message : err)
    })).setMimeType(ContentService.MimeType.JSON);
  }
}
`;
}
