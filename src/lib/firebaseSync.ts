import { 
  collection, 
  doc, 
  addDoc,
  getDocs, 
  getDocsFromServer,
  setDoc, 
  deleteDoc, 
  writeBatch,
  getDoc,
  getDocFromServer,
  onSnapshot
} from 'firebase/firestore';
import { auth, db, OperationType, handleFirestoreError, isFirestoreQuotaError } from './firebase';
import firebaseConfig from '../../firebase-applet-config.json';
import {
  isSheetsDatabaseActive,
  isSheetsDatabaseConfigured,
  sheetsFetchCollection,
  sheetsFetchItem,
  sheetsSaveCollection,
  sheetsSaveItem,
  sheetsMergeItem,
  sheetsBatchMergeItems,
  sheetsDeleteItem,
  sheetsClearCollection,
} from './sheetsDatabase';

import {
  buildServerApiUrl,
  getServerDbOverride,
  invalidateServerBaseUrlCache,
  resolveActiveServerBaseUrl,
  SERVER_OWNER_EMAIL,
} from './serverDatabase';

// Server database backend state (MongoDB, Firebase RTDB, or Built-in Server Storage)
let mongoBackendCache: { checkedAt: number; active: boolean; enabled: boolean; transientFailure?: boolean } | null = null;
let mongoStatusInFlight: Promise<boolean> | null = null;

export function invalidateBackendStatusCache(): void {
  mongoBackendCache = null;
  mongoStatusInFlight = null;
  serverRelayUnavailable = false;
  invalidateServerBaseUrlCache();
}

export async function isMongoBackendActive(forceRefresh = false): Promise<boolean> {
  const override = getServerDbOverride();
  if (override === 'firestore') {
    return false;
  }

  const now = Date.now();
  if (!forceRefresh && mongoBackendCache) {
    const ttl = mongoBackendCache.active
      ? 60_000
      : mongoBackendCache.transientFailure
      ? 3_000
      : mongoBackendCache.enabled
      ? 5_000
      : 30_000;
    if (now - mongoBackendCache.checkedAt < ttl) {
      return mongoBackendCache.active;
    }
  }
  if (!forceRefresh && mongoStatusInFlight) {
    return mongoStatusInFlight;
  }

  mongoStatusInFlight = (async () => {
    try {
      const { status } = await resolveActiveServerBaseUrl(forceRefresh);
      if (!status) {
        mongoBackendCache = { checkedAt: Date.now(), active: false, enabled: false, transientFailure: true };
        return false;
      }
      const enabled = Boolean(status.enabled);
      const connected = Boolean(status.connected);
      const isEphemeralVercelDisk =
        status.mode === 'server-disk' &&
        status.ephemeral === true &&
        Boolean(status.isVercel);
      const isEmptyEphemeralDisk =
        status.mode === 'server-disk' &&
        status.ephemeral === true &&
        (status.totalRecords ?? 0) === 0;
      const active =
        enabled &&
        connected &&
        (override === 'server' || (!isEmptyEphemeralDisk && !isEphemeralVercelDisk));
      const transientFailure = enabled && !connected;
      mongoBackendCache = { checkedAt: Date.now(), active, enabled, transientFailure };
      return active;
    } catch {
      mongoBackendCache = { checkedAt: Date.now(), active: false, enabled: false, transientFailure: true };
      return false;
    } finally {
      mongoStatusInFlight = null;
    }
  })();

  return mongoStatusInFlight;
}

async function getResolvedServerApiEndpoint(apiPath: string): Promise<string> {
  await resolveActiveServerBaseUrl();
  return buildServerApiUrl(apiPath);
}

async function mongoRequest<T = any>(
  path: string,
  init: RequestInit,
  timeoutMs: number,
  label: string
): Promise<T> {
  const endpoint = await getResolvedServerApiEndpoint(`/api/db${path}`);
  const mergedHeaders = new Headers(init.headers || {});
  if (!mergedHeaders.has('X-Requested-With')) {
    mergedHeaders.set('X-Requested-With', 'SistemInformasiSekolah');
  }
  if (!mergedHeaders.has('X-Server-Sync-Account')) {
    mergedHeaders.set('X-Server-Sync-Account', SERVER_OWNER_EMAIL);
  }
  const res = await fetchWithTimeout(endpoint, { ...init, headers: mergedHeaders }, timeoutMs, label);
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`HTTP ${res.status} ${text}`);
  }
  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    const text = await res.text().catch(() => '');
    throw new Error(`API returned non-JSON response (${res.status}): ${text.slice(0, 100)}`);
  }
  return (await res.json()) as T;
}

function getLocalCollection<T>(collectionName: string): T[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(`sim_fallback_${collectionName}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed as T[];
    }
    const direct = localStorage.getItem(collectionName);
    if (direct) {
      const parsedDirect = JSON.parse(direct);
      if (Array.isArray(parsedDirect)) return parsedDirect as T[];
      if (parsedDirect && typeof parsedDirect === 'object' && collectionName === 'edu_schoolSettings') {
        return [{ id: 'current', ...parsedDirect } as unknown as T];
      }
    }
  } catch {}
  return [];
}

function notifySheetsAuthNeededOnce() {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent('edu-sheets-auth-required'));
}

function saveLocalCollection<T>(collectionName: string, items: T[]) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(`sim_fallback_${collectionName}`, JSON.stringify(items));
  } catch {}
}

// Memory cache for differential sync to drastically reduce Firestore write quota
const collectionCache = new Map<string, Map<string, string>>();

// Firestore hard limit is 1,048,576 bytes per document and ~10 MiB per batch.
// Keep generous safety margins for protobuf/field-path overhead.
const MAX_FIRESTORE_DOC_BYTES = 700_000;
const CHUNK_TARGET_BYTES = 600_000;
const MAX_BATCH_OPS = 400;
const MAX_BATCH_BYTES = 4_000_000;
const FIRESTORE_OP_TIMEOUT_MS = 6_000;
const FIRESTORE_REST_TIMEOUT_MS = 20_000;
const SDK_DEGRADED_COOLDOWN_MS = 60_000;
const WRITE_QUOTA_COOLDOWN_MS = 5 * 60_000;
const READ_QUOTA_COOLDOWN_MS = 5 * 60_000;
const FIRESTORE_FALLBACK_POLL_MS = 120_000;

const inFlightCollectionFetches = new Map<string, Promise<Array<{ id: string } & Record<string, any>>>>();
const lastCollectionFetchAt = new Map<string, number>();

let sdkTransportDegradedUntil = 0;
let writeQuotaExhaustedUntil = 0;
let readQuotaExhaustedUntil = 0;

function isSdkDegraded(): boolean {
  return Date.now() < sdkTransportDegradedUntil;
}

function markSdkDegraded() {
  sdkTransportDegradedUntil = Date.now() + SDK_DEGRADED_COOLDOWN_MS;
}

export function isWriteQuotaExhausted(): boolean {
  return Date.now() < writeQuotaExhaustedUntil;
}

export function isReadQuotaExhausted(): boolean {
  return Date.now() < readQuotaExhaustedUntil;
}

export function resetWriteQuotaCooldown() {
  writeQuotaExhaustedUntil = 0;
  readQuotaExhaustedUntil = 0;
}

function markWriteQuotaExhausted() {
  writeQuotaExhaustedUntil = Date.now() + WRITE_QUOTA_COOLDOWN_MS;
}

function markReadQuotaExhausted() {
  readQuotaExhaustedUntil = Date.now() + READ_QUOTA_COOLDOWN_MS;
}

function isTransportOrTimeoutError(err: unknown): boolean {
  const msg = String((err as any)?.message || err || '').toLowerCase();
  return (
    msg.includes('firestore_timeout') ||
    msg.includes('offline') ||
    msg.includes('unavailable') ||
    msg.includes('deadline-exceeded') ||
    msg.includes('network') ||
    msg.includes('aborted') ||
    msg.includes('failed to fetch')
  );
}

const utf8Encoder = new TextEncoder();

function sortObjectKeysDeep(value: unknown): unknown {
  if (value === null || value === undefined || typeof value !== 'object') {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map(sortObjectKeysDeep);
  }
  const obj = value as Record<string, unknown>;
  const sorted: Record<string, unknown> = {};
  const keys = Object.keys(obj).sort();
  for (const k of keys) {
    if (obj[k] !== undefined) {
      sorted[k] = sortObjectKeysDeep(obj[k]);
    }
  }
  return sorted;
}

export function canonicalStringify(value: unknown): string {
  try {
    return JSON.stringify(sortObjectKeysDeep(value));
  } catch {
    return '';
  }
}

function getUtf8ByteLength(value: unknown): number {
  try {
    return utf8Encoder.encode(JSON.stringify(value)).length;
  } catch {
    return 0;
  }
}

async function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<T>((_, reject) => {
        timer = setTimeout(() => {
          reject(new Error(`FIRESTORE_TIMEOUT: ${label} exceeded ${ms}ms`));
        }, ms);
      })
    ]);
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number,
  label: string
): Promise<Response> {
  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    try {
      controller.abort(new Error(`FIRESTORE_TIMEOUT: ${label} exceeded ${timeoutMs}ms`));
    } catch {
      controller.abort();
    }
  }, timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } catch (err: any) {
    const msg = String(err?.message || err || '').toLowerCase();
    if (timedOut || err?.name === 'AbortError' || msg.includes('aborted')) {
      throw new Error(`FIRESTORE_TIMEOUT: ${label} aborted after ${timeoutMs}ms`);
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

function toFirestoreRestValue(val: unknown): Record<string, any> {
  if (val === null || val === undefined) {
    return { nullValue: null };
  }
  if (typeof val === 'boolean') {
    return { booleanValue: val };
  }
  if (typeof val === 'number') {
    if (!Number.isFinite(val)) return { integerValue: '0' };
    return Number.isInteger(val) ? { integerValue: String(val) } : { doubleValue: val };
  }
  if (typeof val === 'string') {
    return { stringValue: val };
  }
  if (Array.isArray(val)) {
    return val.length > 0
      ? { arrayValue: { values: val.map(toFirestoreRestValue) } }
      : { arrayValue: {} };
  }
  if (typeof val === 'object') {
    const fields: Record<string, any> = {};
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      if (v !== undefined) {
        fields[k] = toFirestoreRestValue(v);
      }
    }
    return Object.keys(fields).length > 0
      ? { mapValue: { fields } }
      : { mapValue: {} };
  }
  return { stringValue: String(val) };
}

function fromFirestoreRestValue(fv: any): unknown {
  if (!fv || typeof fv !== 'object') return null;
  if ('nullValue' in fv) return null;
  if ('booleanValue' in fv) return Boolean(fv.booleanValue);
  if ('integerValue' in fv) return Number(fv.integerValue);
  if ('doubleValue' in fv) return Number(fv.doubleValue);
  if ('stringValue' in fv) return String(fv.stringValue);
  if ('timestampValue' in fv) return String(fv.timestampValue);
  if ('arrayValue' in fv) {
    const vals = Array.isArray(fv.arrayValue?.values) ? fv.arrayValue.values : [];
    return vals.map(fromFirestoreRestValue);
  }
  if ('mapValue' in fv) {
    const fields = fv.mapValue?.fields || {};
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(fields)) {
      out[k] = fromFirestoreRestValue(v);
    }
    return out;
  }
  return null;
}

async function getOptionalAuthHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  try {
    if (auth.currentUser && typeof auth.currentUser.getIdToken === 'function') {
      const token = await auth.currentUser.getIdToken();
      if (token) headers.Authorization = `Bearer ${token}`;
    }
  } catch {
    // ignore if unauthenticated student session
  }
  return headers;
}

const firestoreDatabaseId = (firebaseConfig as Record<string, any>).firestoreDatabaseId || '(default)';

function getFirestoreRestBase(): string {
  return `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/${firestoreDatabaseId}/documents`;
}

async function firestoreRestUpsert(
  collectionName: string,
  docId: string,
  docObj: Record<string, any>
): Promise<void> {
  const fields: Record<string, any> = {};
  for (const [k, v] of Object.entries(docObj)) {
    if (v !== undefined) {
      fields[k] = toFirestoreRestValue(v);
    }
  }
  const url = `${getFirestoreRestBase()}/${encodeURIComponent(collectionName)}/${encodeURIComponent(docId)}?key=${encodeURIComponent(firebaseConfig.apiKey)}`;
  const headers = await getOptionalAuthHeaders();
  const res = await fetchWithTimeout(
    url,
    {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ fields })
    },
    FIRESTORE_OP_TIMEOUT_MS,
    `restUpsert(${collectionName}/${docId})`
  );
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`HTTP ${res.status} ${text}`);
  }
}

async function firestoreRestDelete(collectionName: string, docId: string): Promise<void> {
  const url = `${getFirestoreRestBase()}/${encodeURIComponent(collectionName)}/${encodeURIComponent(docId)}?key=${encodeURIComponent(firebaseConfig.apiKey)}`;
  const headers = await getOptionalAuthHeaders();
  const res = await fetchWithTimeout(
    url,
    {
      method: 'DELETE',
      headers
    },
    FIRESTORE_OP_TIMEOUT_MS,
    `restDelete(${collectionName}/${docId})`
  );
  if (!res.ok && res.status !== 404) {
    const text = await res.text().catch(() => '');
    throw new Error(`HTTP ${res.status} ${text}`);
  }
}

function getFirestoreRestDocName(collectionName: string, docId: string): string {
  return `projects/${firebaseConfig.projectId}/databases/${firestoreDatabaseId}/documents/${encodeURIComponent(collectionName)}/${encodeURIComponent(docId)}`;
}

async function firestoreRestCommit(
  collectionName: string,
  docsToUpsert: Array<{ id: string } & Record<string, any>>,
  idsToDelete: string[]
): Promise<void> {
  if (docsToUpsert.length === 0 && idsToDelete.length === 0) return;

  const writes: Array<Record<string, any>> = [];

  for (const docObj of docsToUpsert) {
    const fields: Record<string, any> = {};
    for (const [k, v] of Object.entries(docObj)) {
      if (v !== undefined) {
        fields[k] = toFirestoreRestValue(v);
      }
    }
    writes.push({
      update: {
        name: getFirestoreRestDocName(collectionName, docObj.id),
        fields
      }
    });
  }

  for (const id of idsToDelete) {
    writes.push({
      delete: getFirestoreRestDocName(collectionName, id)
    });
  }

  const url = `${getFirestoreRestBase()}:commit?key=${encodeURIComponent(firebaseConfig.apiKey)}`;
  const headers = await getOptionalAuthHeaders();
  const res = await fetchWithTimeout(
    url,
    {
      method: 'POST',
      headers,
      body: JSON.stringify({ writes })
    },
    FIRESTORE_REST_TIMEOUT_MS,
    `restCommit(${collectionName})`
  );
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`HTTP ${res.status} ${text}`);
  }
}

async function commitBatchWithFallback(
  collectionName: string,
  docsToUpsert: Array<{ id: string } & Record<string, any>>,
  idsToDelete: string[],
  label: string
): Promise<void> {
  if (docsToUpsert.length === 0 && idsToDelete.length === 0) return;

  if (!isSdkDegraded()) {
    try {
      const batch = writeBatch(db);
      for (const docObj of docsToUpsert) {
        batch.set(doc(db, collectionName, docObj.id), docObj);
      }
      for (const id of idsToDelete) {
        batch.delete(doc(db, collectionName, id));
      }
      await withTimeout(batch.commit(), FIRESTORE_OP_TIMEOUT_MS * 2, label);
      return;
    } catch (sdkErr) {
      if (!isTransportOrTimeoutError(sdkErr)) {
        throw sdkErr;
      }
      markSdkDegraded();
    }
  }

  await firestoreRestCommit(collectionName, docsToUpsert, idsToDelete);
}

async function firestoreRestQueryCollection(
  collectionName: string
): Promise<Array<{ id: string } & Record<string, any>>> {
  const headers = await getOptionalAuthHeaders();
  const rawDocs: Array<{ id: string } & Record<string, any>> = [];
  const seenLastNames = new Set<string>();
  const pageSize = 300;
  let lastDocName: string | undefined;

  while (true) {
    const structuredQuery: Record<string, any> = {
      from: [{ collectionId: collectionName }],
      orderBy: [{ field: { fieldPath: '__name__' }, direction: 'ASCENDING' }],
      limit: pageSize
    };
    if (lastDocName) {
      structuredQuery.startAt = {
        values: [{ referenceValue: lastDocName }],
        before: false
      };
    }

    const url = `${getFirestoreRestBase()}:runQuery?key=${encodeURIComponent(firebaseConfig.apiKey)}`;
    const res = await fetchWithTimeout(
      url,
      {
        method: 'POST',
        headers,
        body: JSON.stringify({ structuredQuery })
      },
      FIRESTORE_REST_TIMEOUT_MS,
      `restRunQuery(${collectionName})`
    );
    if (!res.ok) {
      const text = await res.text().catch(() => '');
      throw new Error(`HTTP ${res.status} ${text}`);
    }

    const payload = (await res.json()) as Array<{
      document?: { name?: string; fields?: Record<string, any> };
      readTime?: string;
    }>;

    let pageDocCount = 0;
    let pageLastDocName: string | undefined;

    for (const row of Array.isArray(payload) ? payload : []) {
      const docItem = row?.document;
      if (!docItem?.name) continue;
      pageDocCount++;
      pageLastDocName = docItem.name;
      const parts = docItem.name.split('/');
      const docId = parts[parts.length - 1];
      const fields = docItem.fields || {};
      const parsed: Record<string, any> = {};
      for (const [k, v] of Object.entries(fields)) {
        parsed[k] = fromFirestoreRestValue(v);
      }
      rawDocs.push({ ...parsed, id: docId });
    }

    if (
      pageDocCount >= pageSize &&
      pageLastDocName &&
      !seenLastNames.has(pageLastDocName)
    ) {
      seenLastNames.add(pageLastDocName);
      lastDocName = pageLastDocName;
    } else {
      break;
    }
  }

  return rawDocs;
}

async function firestoreRestGetDoc(
  collectionName: string,
  docId: string
): Promise<({ id: string } & Record<string, any>) | null> {
  const url = `${getFirestoreRestBase()}/${encodeURIComponent(collectionName)}/${encodeURIComponent(docId)}?key=${encodeURIComponent(firebaseConfig.apiKey)}`;
  const headers = await getOptionalAuthHeaders();
  const res = await fetchWithTimeout(
    url,
    {
      method: 'GET',
      headers
    },
    FIRESTORE_OP_TIMEOUT_MS,
    `restGet(${collectionName}/${docId})`
  );
  if (res.status === 404) return null;
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`HTTP ${res.status} ${text}`);
  }
  const docData = (await res.json()) as { name?: string; fields?: Record<string, any> };
  const fields = docData?.fields || {};
  const parsed: Record<string, any> = {};
  for (const [k, v] of Object.entries(fields)) {
    parsed[k] = fromFirestoreRestValue(v);
  }
  return { ...parsed, id: docId };
}

/**
 * Validates connection to Firestore at app startup (Critical constraint)
 */
export async function validateFirestoreConnection() {
  if (isSheetsDatabaseConfigured()) {
    return;
  }
  try {
    if (await isMongoBackendActive(true)) {
      return;
    }
    const testDoc = doc(db, 'test', 'connection');
    await withTimeout(getDocFromServer(testDoc), 3_500, 'validateFirestoreConnection');
  } catch (error: any) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.warn("Please check your Firebase configuration or network connectivity.");
    } else if (isTransportOrTimeoutError(error)) {
      markSdkDegraded();
    }
  }
}

/**
 * Helper to recursively clean object properties, removing any 'undefined' fields
 * before they are sent to Firestore (which would cause a write error).
 */
function cleanObject<T>(obj: T): T {
  if (obj === null || obj === undefined) {
    return obj;
  }
  if (Array.isArray(obj)) {
    return obj.map(cleanObject) as unknown as T;
  }
  if (typeof obj === 'string') {
    // Prevent a single >650KB base64 string from ever exceeding Firestore's 1MB document limit
    if (obj.length > 650_000 && obj.startsWith('data:')) {
      console.warn('Skipping oversized inline media string to prevent Firestore 1MB limit error');
      return '' as unknown as T;
    }
    return obj;
  }
  if (typeof obj === 'object') {
    const cleaned: Record<string, unknown> = {};
    for (const key in obj) {
      if (Object.prototype.hasOwnProperty.call(obj, key)) {
        const val = (obj as Record<string, unknown>)[key];
        if (val !== undefined) {
          cleaned[key] = cleanObject(val);
        }
      }
    }
    return cleaned as T;
  }
  return obj;
}

/**
 * Recursively strips the largest data: URLs (or truncates huge strings as last resort)
 * until the serialized UTF-8 byte size fits within maxBytes.
 */
function shrinkOversizedDoc<T extends Record<string, any>>(docObj: T, maxBytes: number): T {
  if (getUtf8ByteLength(docObj) <= maxBytes) {
    return docObj;
  }

  const clone: Record<string, any> = JSON.parse(JSON.stringify(docObj));

  type StringCandidate = {
    parent: Record<string, any> | any[];
    key: string | number;
    length: number;
    isDataUrl: boolean;
  };

  const collectCandidates = (node: unknown, out: StringCandidate[]) => {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) {
      node.forEach((item, idx) => {
        if (typeof item === 'string' && item.length > 2000) {
          out.push({ parent: node, key: idx, length: item.length, isDataUrl: item.startsWith('data:') });
        } else {
          collectCandidates(item, out);
        }
      });
      return;
    }
    const rec = node as Record<string, any>;
    for (const k of Object.keys(rec)) {
      const val = rec[k];
      if (typeof val === 'string' && val.length > 2000) {
        out.push({ parent: rec, key: k, length: val.length, isDataUrl: val.startsWith('data:') });
      } else if (val && typeof val === 'object') {
        collectCandidates(val, out);
      }
    }
  };

  const candidates: StringCandidate[] = [];
  collectCandidates(clone, candidates);

  // Strip largest data: URLs first, then largest regular strings if still needed
  candidates.sort((a, b) => {
    if (a.isDataUrl !== b.isDataUrl) return a.isDataUrl ? -1 : 1;
    return b.length - a.length;
  });

  for (const c of candidates) {
    if (getUtf8ByteLength(clone) <= maxBytes) break;
    if (c.isDataUrl) {
      (c.parent as any)[c.key] = '';
    } else {
      const original = String((c.parent as any)[c.key] || '');
      if (original.length > 10_000) {
        (c.parent as any)[c.key] = original.slice(0, 10_000) + '…';
      }
    }
  }

  return clone as T;
}

/**
 * Expands an item into 1 document (normal) or parent + chunk documents (when oversized)
 * so every written Firestore document stays safely under the 1 MiB Firestore limit.
 */
function expandDocForFirestore<T extends { id: string }>(
  item: T
): Array<{ id: string } & Record<string, any>> {
  const cleaned = cleanObject(item) as Record<string, any>;
  delete cleaned._isDocChunk;
  delete cleaned._parentId;
  delete cleaned._chunkField;
  delete cleaned._chunkIndex;
  delete cleaned._chunkMeta;

  if (getUtf8ByteLength(cleaned) <= MAX_FIRESTORE_DOC_BYTES) {
    return [cleaned as { id: string } & Record<string, any>];
  }

  // Find the largest top-level array field (e.g. daftarSoal on BankSoal, butirKisi, etc.)
  let largestArrayField: string | null = null;
  let largestArrayBytes = 0;

  for (const key of Object.keys(cleaned)) {
    const val = cleaned[key];
    if (Array.isArray(val) && val.length > 0) {
      const size = getUtf8ByteLength(val);
      if (size > largestArrayBytes) {
        largestArrayBytes = size;
        largestArrayField = key;
      }
    }
  }

  if (!largestArrayField || largestArrayBytes < 50_000) {
    return [shrinkOversizedDoc(cleaned, MAX_FIRESTORE_DOC_BYTES) as { id: string } & Record<string, any>];
  }

  const arrayItems = cleaned[largestArrayField] as any[];
  const chunkDocs: Array<{ id: string } & Record<string, any>> = [];
  let currentSlice: any[] = [];

  const buildChunkDoc = (idx: number, items: any[]) => ({
    id: `${cleaned.id}__chunk_${idx}`,
    _isDocChunk: true,
    _parentId: cleaned.id,
    _chunkField: largestArrayField,
    _chunkIndex: idx,
    items
  });

  for (const rawEl of arrayItems) {
    const safeEl =
      rawEl && typeof rawEl === 'object'
        ? shrinkOversizedDoc(rawEl, CHUNK_TARGET_BYTES - 50_000)
        : rawEl;

    const candidateChunk = buildChunkDoc(chunkDocs.length, [...currentSlice, safeEl]);
    if (currentSlice.length > 0 && getUtf8ByteLength(candidateChunk) > CHUNK_TARGET_BYTES) {
      chunkDocs.push(buildChunkDoc(chunkDocs.length, currentSlice));
      currentSlice = [safeEl];
    } else {
      currentSlice.push(safeEl);
    }
  }

  if (currentSlice.length > 0) {
    chunkDocs.push(buildChunkDoc(chunkDocs.length, currentSlice));
  }

  const parentDoc = shrinkOversizedDoc(
    {
      ...cleaned,
      id: cleaned.id,
      [largestArrayField]: [],
      _chunkMeta: {
        field: largestArrayField,
        count: chunkDocs.length
      }
    },
    MAX_FIRESTORE_DOC_BYTES
  );

  return [parentDoc, ...chunkDocs];
}

/**
 * Reassembles parent documents and their chunk documents back into complete domain objects.
 */
function reassembleDocsFromFirestore<T>(
  rawDocs: Array<{ id: string } & Record<string, any>>
): T[] {
  const chunksByParent = new Map<
    string,
    Array<{ _chunkField: string; _chunkIndex: number; items: any[] }>
  >();
  const parentDocs: Array<{ id: string } & Record<string, any>> = [];

  for (const d of rawDocs) {
    if (d._isDocChunk === true && typeof d._parentId === 'string') {
      const list = chunksByParent.get(d._parentId) || [];
      list.push({
        _chunkField: String(d._chunkField || ''),
        _chunkIndex: Number(d._chunkIndex || 0),
        items: Array.isArray(d.items) ? d.items : []
      });
      chunksByParent.set(d._parentId, list);
    } else {
      parentDocs.push(d);
    }
  }

  return parentDocs.map((docObj) => {
    const copy: Record<string, any> = { ...docObj };
    const meta = copy._chunkMeta;
    delete copy._chunkMeta;

    if (meta && typeof meta.field === 'string') {
      const parentChunks = chunksByParent.get(copy.id);
      if (parentChunks && parentChunks.length > 0) {
        parentChunks.sort((a, b) => a._chunkIndex - b._chunkIndex);
        const merged: any[] = [];
        for (const ch of parentChunks) {
          if (ch._chunkField === meta.field && Array.isArray(ch.items)) {
            merged.push(...ch.items);
          }
        }
        copy[meta.field] = merged;
      } else if (!Array.isArray(copy[meta.field])) {
        copy[meta.field] = [];
      }
    }

    return copy as T;
  });
}

/**
 * Saves or updates a single document in a collection (automatically chunking if >700KB)
 */
export async function dbSaveItem<T extends { id: string }>(
  collectionName: string,
  item: T,
  options?: { rethrowOnQuota?: boolean }
) {
  const path = `${collectionName}/${item.id}`;
  if (isSheetsDatabaseConfigured()) {
    if (isSheetsDatabaseActive()) {
      await sheetsSaveItem(collectionName, item);
      return;
    }
    notifySheetsAuthNeededOnce();
    return;
  }
  const useMongo = await isMongoBackendActive();
  if (!useMongo && isWriteQuotaExhausted()) {
    if (options?.rethrowOnQuota) {
      throw new Error('QUOTA_EXCEEDED: Firestore daily write quota cooldown active');
    }
    return;
  }
  try {
    const expandedDocs = expandDocForFirestore(item);
    const cacheMap = collectionCache.get(collectionName) || new Map<string, string>();
    const newIds = new Set(expandedDocs.map((d) => d.id));

    if (useMongo) {
      if (expandedDocs.length === 1) {
        const single = expandedDocs[0];
        await mongoRequest(
          `/${encodeURIComponent(collectionName)}/${encodeURIComponent(single.id)}`,
          {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(single)
          },
          FIRESTORE_REST_TIMEOUT_MS,
          `mongoUpsert(${path})`
        );
        cacheMap.set(single.id, canonicalStringify(single));
      } else {
        for (let i = 0; i < expandedDocs.length; i += MAX_BATCH_OPS) {
          const slice = expandedDocs.slice(i, i + MAX_BATCH_OPS);
          await mongoRequest(
            `/${encodeURIComponent(collectionName)}/batch`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ upserts: slice, deletes: [] })
            },
            FIRESTORE_REST_TIMEOUT_MS,
            `mongoBatch(${path})`
          );
          for (const docObj of slice) {
            cacheMap.set(docObj.id, canonicalStringify(docObj));
          }
        }
      }

      const chunkPrefix = `${item.id}__chunk_`;
      const staleChunkIds = Array.from(cacheMap.keys()).filter(
        (k) => k.startsWith(chunkPrefix) && !newIds.has(k)
      );
      if (staleChunkIds.length > 0) {
        await mongoRequest(
          `/${encodeURIComponent(collectionName)}/batch`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ upserts: [], deletes: staleChunkIds })
          },
          FIRESTORE_REST_TIMEOUT_MS,
          `mongoCleanupChunks(${path})`
        );
        for (const staleId of staleChunkIds) {
          cacheMap.delete(staleId);
        }
      }

      collectionCache.set(collectionName, cacheMap);
      return;
    }

    if (expandedDocs.length === 1) {
      const single = expandedDocs[0];
      const docRef = doc(db, collectionName, single.id);
      if (isSdkDegraded()) {
        await firestoreRestUpsert(collectionName, single.id, single);
      } else {
        try {
          await withTimeout(setDoc(docRef, single), FIRESTORE_OP_TIMEOUT_MS, `setDoc(${path})`);
        } catch (sdkErr: any) {
          if (isTransportOrTimeoutError(sdkErr)) {
            markSdkDegraded();
            await firestoreRestUpsert(collectionName, single.id, single);
          } else {
            throw sdkErr;
          }
        }
      }
      cacheMap.set(single.id, canonicalStringify(single));
    } else {
      for (let i = 0; i < expandedDocs.length; i += MAX_BATCH_OPS) {
        const slice = expandedDocs.slice(i, i + MAX_BATCH_OPS);
        await commitBatchWithFallback(collectionName, slice, [], `batch.commit(${path})`);
        for (const docObj of slice) {
          cacheMap.set(docObj.id, canonicalStringify(docObj));
        }
      }
    }

    // Clean up any stale chunk docs for this item ID
    const chunkPrefix = `${item.id}__chunk_`;
    const staleChunkIds = Array.from(cacheMap.keys()).filter(
      (k) => k.startsWith(chunkPrefix) && !newIds.has(k)
    );
    if (staleChunkIds.length > 0) {
      await commitBatchWithFallback(collectionName, [], staleChunkIds, `cleanupChunks(${path})`);
      for (const staleId of staleChunkIds) {
        cacheMap.delete(staleId);
      }
    }

    collectionCache.set(collectionName, cacheMap);
  } catch (error) {
    if (!useMongo && isFirestoreQuotaError(error)) {
      markWriteQuotaExhausted();
    }
    handleFirestoreError(error, OperationType.WRITE, path, {
      rethrowOnQuota: options?.rethrowOnQuota
    });
  }
}

/**
 * Merges fields into an existing document (or creates it if absent)
 */
export async function dbSaveItemMerge(
  collectionName: string,
  docId: string,
  patch: Record<string, any>
): Promise<void> {
  const path = `${collectionName}/${docId}`;
  const cleanedPatch = cleanObject(patch) as Record<string, any>;
  if (isSheetsDatabaseConfigured()) {
    if (isSheetsDatabaseActive()) {
      await sheetsMergeItem(collectionName, docId, cleanedPatch);
    } else {
      notifySheetsAuthNeededOnce();
    }
    return;
  }
  const useMongo = await isMongoBackendActive();
  try {
    if (useMongo) {
      await mongoRequest(
        `/${encodeURIComponent(collectionName)}/${encodeURIComponent(docId)}?merge=true`,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(cleanedPatch)
        },
        FIRESTORE_REST_TIMEOUT_MS,
        `mongoMerge(${path})`
      );
      return;
    }
    await withTimeout(
      setDoc(doc(db, collectionName, docId), cleanedPatch, { merge: true }),
      FIRESTORE_OP_TIMEOUT_MS,
      `setDocMerge(${path})`
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

/**
 * Adds a new document with an auto-generated ID
 */
export async function dbAddItem(
  collectionName: string,
  data: Record<string, any>
): Promise<{ id: string }> {
  const cleaned = cleanObject(data) as Record<string, any>;
  if (isSheetsDatabaseConfigured()) {
    const newId = cleaned.id ? String(cleaned.id) : `doc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    if (isSheetsDatabaseActive()) {
      await sheetsSaveItem(collectionName, { ...cleaned, id: newId });
    } else {
      notifySheetsAuthNeededOnce();
    }
    return { id: newId };
  }
  const useMongo = await isMongoBackendActive();
  try {
    if (useMongo) {
      const res = await mongoRequest<{ id: string }>(
        `/${encodeURIComponent(collectionName)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(cleaned)
        },
        FIRESTORE_REST_TIMEOUT_MS,
        `mongoAdd(${collectionName})`
      );
      return { id: String(res?.id || '') };
    }
    const ref = await withTimeout(
      addDoc(collection(db, collectionName), cleaned),
      FIRESTORE_OP_TIMEOUT_MS,
      `addDoc(${collectionName})`
    );
    return { id: ref.id };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, collectionName);
    return { id: '' };
  }
}

/**
 * Batch merges multiple documents by ID
 */
export async function dbBatchMergeItems(
  collectionName: string,
  updates: Array<{ id: string } & Record<string, any>>
): Promise<void> {
  if (updates.length === 0) return;
  const cleanedUpdates = updates.map((u) => cleanObject(u) as { id: string } & Record<string, any>);
  if (isSheetsDatabaseConfigured()) {
    if (isSheetsDatabaseActive()) {
      await sheetsBatchMergeItems(collectionName, cleanedUpdates);
    } else {
      notifySheetsAuthNeededOnce();
    }
    return;
  }
  const useMongo = await isMongoBackendActive();
  try {
    if (useMongo) {
      await mongoRequest(
        `/${encodeURIComponent(collectionName)}/batch`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ upserts: [], mergeUpserts: cleanedUpdates, deletes: [] })
        },
        FIRESTORE_REST_TIMEOUT_MS,
        `mongoBatchMerge(${collectionName})`
      );
      return;
    }
    const batch = writeBatch(db);
    for (const item of cleanedUpdates) {
      const { id, ...fields } = item;
      batch.set(doc(db, collectionName, id), fields, { merge: true });
    }
    await withTimeout(batch.commit(), FIRESTORE_OP_TIMEOUT_MS * 2, `batchMerge(${collectionName})`);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, collectionName);
  }
}

/**
 * Deletes a single document (and any associated chunks) from a collection
 */
export async function dbDeleteItem(
  collectionName: string,
  id: string,
  options?: { rethrowOnQuota?: boolean }
) {
  const path = `${collectionName}/${id}`;
  if (isSheetsDatabaseConfigured()) {
    if (isSheetsDatabaseActive()) {
      await sheetsDeleteItem(collectionName, id);
    } else {
      notifySheetsAuthNeededOnce();
    }
    return;
  }
  const useMongo = await isMongoBackendActive();
  if (!useMongo && isWriteQuotaExhausted()) {
    if (options?.rethrowOnQuota) {
      throw new Error('QUOTA_EXCEEDED: Firestore daily write quota cooldown active');
    }
    return;
  }
  try {
    if (useMongo) {
      await mongoRequest(
        `/${encodeURIComponent(collectionName)}/${encodeURIComponent(id)}`,
        { method: 'DELETE' },
        FIRESTORE_REST_TIMEOUT_MS,
        `mongoDelete(${path})`
      );
      const cacheMap = collectionCache.get(collectionName);
      if (cacheMap) {
        cacheMap.delete(id);
        const chunkPrefix = `${id}__chunk_`;
        const staleChunkIds = Array.from(cacheMap.keys()).filter((k) => k.startsWith(chunkPrefix));
        if (staleChunkIds.length > 0) {
          await mongoRequest(
            `/${encodeURIComponent(collectionName)}/batch`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ upserts: [], deletes: staleChunkIds })
            },
            FIRESTORE_REST_TIMEOUT_MS,
            `mongoDeleteChunks(${path})`
          );
          for (const staleId of staleChunkIds) {
            cacheMap.delete(staleId);
          }
        }
      }
      return;
    }

    const docRef = doc(db, collectionName, id);
    if (isSdkDegraded()) {
      await firestoreRestDelete(collectionName, id);
    } else {
      try {
        await withTimeout(deleteDoc(docRef), FIRESTORE_OP_TIMEOUT_MS, `deleteDoc(${path})`);
      } catch (sdkErr: any) {
        if (isTransportOrTimeoutError(sdkErr)) {
          markSdkDegraded();
          await firestoreRestDelete(collectionName, id);
        } else {
          throw sdkErr;
        }
      }
    }

    const cacheMap = collectionCache.get(collectionName);
    if (cacheMap) {
      cacheMap.delete(id);
      const chunkPrefix = `${id}__chunk_`;
      const staleChunkIds = Array.from(cacheMap.keys()).filter((k) => k.startsWith(chunkPrefix));
      if (staleChunkIds.length > 0) {
        await commitBatchWithFallback(collectionName, [], staleChunkIds, `deleteChunks(${path})`);
        for (const staleId of staleChunkIds) {
          cacheMap.delete(staleId);
        }
      }
    }
  } catch (error) {
    if (!useMongo && isFirestoreQuotaError(error)) {
      markWriteQuotaExhausted();
    }
    handleFirestoreError(error, OperationType.DELETE, path, {
      rethrowOnQuota: options?.rethrowOnQuota
    });
  }
}

/**
 * Fetches a single document by ID from Firestore (falls back to REST on transport issues)
 */
export async function dbFetchItem<T>(
  collectionName: string,
  docId: string,
  fromServer = false,
  options?: { rethrowOnQuota?: boolean; rethrowOnTransient?: boolean }
): Promise<T | null> {
  const path = `${collectionName}/${docId}`;
  let useMongo = false;
  try {
    if (isSheetsDatabaseConfigured()) {
      if (isSheetsDatabaseActive()) {
        const found = await sheetsFetchItem<{ id: string } & Record<string, any>>(collectionName, docId, fromServer);
        return (found as unknown as T) || null;
      }
      notifySheetsAuthNeededOnce();
      const localItems = getLocalCollection<{ id?: string } & Record<string, any>>(collectionName);
      const localMatch = localItems.find((el) => el && String(el.id) === String(docId));
      return (localMatch as unknown as T) || null;
    }
    useMongo = await isMongoBackendActive();
    if (useMongo) {
      const endpoint = await getResolvedServerApiEndpoint(
        `/api/db/${encodeURIComponent(collectionName)}/${encodeURIComponent(docId)}`
      );
      const res = await fetchWithTimeout(
        endpoint,
        {
          method: 'GET',
          cache: 'no-store',
          headers: {
            'X-Requested-With': 'SistemInformasiSekolah',
            'X-Server-Sync-Account': SERVER_OWNER_EMAIL,
          },
        },
        FIRESTORE_REST_TIMEOUT_MS,
        `mongoGet(${path})`
      );
      if (res.status === 404) return null;
      if (!res.ok) {
        const text = await res.text().catch(() => '');
        throw new Error(`HTTP ${res.status} ${text}`);
      }
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        return null;
      }
      const payload = (await res.json().catch(() => ({}))) as { item?: T | null };
      return (payload?.item ?? null) as T | null;
    }

    if (isReadQuotaExhausted()) {
      const localItems = getLocalCollection<{ id?: string } & Record<string, any>>(collectionName);
      const localMatch = localItems.find((el) => el && String(el.id) === String(docId));
      return (localMatch as unknown as T) || null;
    }

    const docRef = doc(db, collectionName, docId);
    let rawDoc: ({ id: string } & Record<string, any>) | null = null;

    if (isSdkDegraded()) {
      rawDoc = await firestoreRestGetDoc(collectionName, docId);
    } else if (fromServer) {
      try {
        const snap = await withTimeout(
          getDocFromServer(docRef),
          FIRESTORE_OP_TIMEOUT_MS,
          `getDocFromServer(${path})`
        );
        rawDoc = snap.exists() ? ({ ...snap.data(), id: snap.id } as { id: string } & Record<string, any>) : null;
      } catch (err) {
        if (isTransportOrTimeoutError(err)) markSdkDegraded();
        rawDoc = await firestoreRestGetDoc(collectionName, docId);
      }
    } else {
      try {
        const snap = await withTimeout(
          getDoc(docRef),
          FIRESTORE_OP_TIMEOUT_MS,
          `getDoc(${path})`
        );
        rawDoc = snap.exists() ? ({ ...snap.data(), id: snap.id } as { id: string } & Record<string, any>) : null;
      } catch (err) {
        if (isTransportOrTimeoutError(err)) markSdkDegraded();
        rawDoc = await firestoreRestGetDoc(collectionName, docId);
      }
    }

    return rawDoc as T | null;
  } catch (error) {
    if (!useMongo && isFirestoreQuotaError(error)) {
      markReadQuotaExhausted();
    }
    const localItems = getLocalCollection<{ id?: string } & Record<string, any>>(collectionName);
    const localMatch = localItems.find((el) => el && String(el.id) === String(docId));
    if (localMatch) {
      return localMatch as unknown as T;
    }
    handleFirestoreError(error, OperationType.GET, path, {
      rethrowOnQuota: options?.rethrowOnQuota,
      rethrowOnTransient: options?.rethrowOnTransient
    });
    return null;
  }
}

async function fetchCollectionRawDocs(
  collectionName: string,
  fromServer: boolean
): Promise<Array<{ id: string } & Record<string, any>>> {
  if (await isMongoBackendActive()) {
    const payload = await mongoRequest<{ items?: Array<{ id: string } & Record<string, any>> }>(
      `/${encodeURIComponent(collectionName)}`,
      { method: 'GET', cache: 'no-store' },
      FIRESTORE_REST_TIMEOUT_MS,
      `mongoList(${collectionName})`
    );
    return Array.isArray(payload?.items) ? payload.items : [];
  }

  const colRef = collection(db, collectionName);
  let rawDocs: Array<{ id: string } & Record<string, any>> | null = null;

  if (isSdkDegraded()) {
    rawDocs = await firestoreRestQueryCollection(collectionName);
  } else if (fromServer) {
    try {
      const querySnapshot = await withTimeout(
        getDocsFromServer(colRef),
        FIRESTORE_OP_TIMEOUT_MS,
        `getDocsFromServer(${collectionName})`
      );
      rawDocs = [];
      querySnapshot.forEach((d) => {
        rawDocs!.push({ ...d.data(), id: d.id } as { id: string } & Record<string, any>);
      });
    } catch (err) {
      if (isTransportOrTimeoutError(err)) markSdkDegraded();
      try {
        rawDocs = await firestoreRestQueryCollection(collectionName);
      } catch {
        const fallbackSnap = await withTimeout(
          getDocs(colRef),
          FIRESTORE_OP_TIMEOUT_MS,
          `getDocs(${collectionName})`
        );
        rawDocs = [];
        fallbackSnap.forEach((d) => {
          rawDocs!.push({ ...d.data(), id: d.id } as { id: string } & Record<string, any>);
        });
      }
    }
  } else {
    try {
      const querySnapshot = await withTimeout(
        getDocs(colRef),
        FIRESTORE_OP_TIMEOUT_MS,
        `getDocs(${collectionName})`
      );
      rawDocs = [];
      querySnapshot.forEach((d) => {
        rawDocs!.push({ ...d.data(), id: d.id } as { id: string } & Record<string, any>);
      });
    } catch (err) {
      if (isTransportOrTimeoutError(err)) markSdkDegraded();
      rawDocs = await firestoreRestQueryCollection(collectionName);
    }
  }

  return rawDocs;
}

/**
 * Fetches all documents from a Firestore collection and reassembles any chunked documents
 */
export async function dbFetchCollection<T>(
  collectionName: string,
  fromServer = false,
  options?: { rethrowOnQuota?: boolean; rethrowOnTransient?: boolean }
): Promise<T[]> {
  let useMongo = false;
  try {
    if (isSheetsDatabaseConfigured()) {
      if (isSheetsDatabaseActive()) {
        const sheetItems = await sheetsFetchCollection<T>(collectionName, fromServer);
        if (sheetItems.length > 0) {
          saveLocalCollection(collectionName, sheetItems);
        }
        return sheetItems;
      }
      notifySheetsAuthNeededOnce();
      if (options?.rethrowOnTransient) {
        throw new Error('SHEETS_AUTH_REQUIRED: Silakan Sign in with Google untuk memuat database Spreadsheet.');
      }
      return getLocalCollection<T>(collectionName);
    }

    useMongo = await isMongoBackendActive();
    if (!useMongo && isReadQuotaExhausted()) {
      return getLocalCollection<T>(collectionName);
    }

    const cacheKey = `${collectionName}:${fromServer ? 'server' : 'default'}`;
    let pending = inFlightCollectionFetches.get(cacheKey);
    if (!pending) {
      pending = fetchCollectionRawDocs(collectionName, fromServer).finally(() => {
        inFlightCollectionFetches.delete(cacheKey);
      });
      inFlightCollectionFetches.set(cacheKey, pending);
    }

    const rawDocs = await pending;
    lastCollectionFetchAt.set(collectionName, Date.now());
    const cacheMap = new Map<string, string>();
    for (const docItem of rawDocs) {
      cacheMap.set(docItem.id, canonicalStringify(docItem));
    }
    collectionCache.set(collectionName, cacheMap);
    const assembled = reassembleDocsFromFirestore<T>(rawDocs);
    if (assembled.length > 0) {
      saveLocalCollection(collectionName, assembled);
    }
    return assembled;
  } catch (error) {
    if (!useMongo && isFirestoreQuotaError(error)) {
      markReadQuotaExhausted();
    }
    const local = getLocalCollection<T>(collectionName);
    if (local.length > 0) {
      return local;
    }
    handleFirestoreError(error, OperationType.GET, collectionName, {
      rethrowOnQuota: options?.rethrowOnQuota,
      rethrowOnTransient: options?.rethrowOnTransient
    });
    return [];
  }
}

/**
 * Directly reads collections from Firestore Cloud (bypassing Central Server override) for migration/backup.
 */
export async function pullAllCollectionsFromFirestoreDirect(
  collections: readonly string[]
): Promise<{
  collections: Record<string, any[]>;
  totalCollections: number;
  totalRecords: number;
  quotaLimited: boolean;
}> {
  const out: Record<string, any[]> = {};
  let totalCollections = 0;
  let totalRecords = 0;
  let quotaLimited = false;

  const CONCURRENCY = 5;
  for (let i = 0; i < collections.length; i += CONCURRENCY) {
    const chunk = collections.slice(i, i + CONCURRENCY);
    await Promise.all(
      chunk.map(async (colName) => {
        let rawDocs: Array<{ id: string } & Record<string, any>> | null = null;
        if (!isReadQuotaExhausted()) {
          try {
            if (isSdkDegraded()) {
              rawDocs = await firestoreRestQueryCollection(colName);
            } else {
              try {
                const snap = await withTimeout(
                  getDocs(collection(db, colName)),
                  FIRESTORE_OP_TIMEOUT_MS,
                  `directFirestore(${colName})`
                );
                rawDocs = [];
                snap.forEach((d) => {
                  rawDocs!.push({ ...d.data(), id: d.id } as { id: string } & Record<string, any>);
                });
              } catch (err) {
                if (isTransportOrTimeoutError(err)) markSdkDegraded();
                rawDocs = await firestoreRestQueryCollection(colName);
              }
            }
            if (rawDocs) {
              lastCollectionFetchAt.set(colName, Date.now());
            }
          } catch (err) {
            if (isFirestoreQuotaError(err)) {
              markReadQuotaExhausted();
              quotaLimited = true;
            }
            rawDocs = null;
          }
        } else {
          quotaLimited = true;
        }

        const assembled = rawDocs ? reassembleDocsFromFirestore<any>(rawDocs) : getLocalCollection<any>(colName);
        if (assembled.length > 0) {
          out[colName] = assembled;
          totalCollections += 1;
          totalRecords += assembled.length;
        }
      })
    );
  }

  return { collections: out, totalCollections, totalRecords, quotaLimited };
}

/**
 * Subscribes to real-time updates for a collection (native onSnapshot or MongoDB backend polling)
 */
export function dbSubscribeCollection<T>(
  collectionName: string,
  onData: (items: T[]) => void,
  onError?: (error: unknown) => void
): () => void {
  let disposed = false;
  let unsubNative: (() => void) | null = null;
  let pollTimer: ReturnType<typeof setInterval> | null = null;
  let lastHash = '';

  const startFallbackPolling = (intervalMs: number, isFirestoreMode = false) => {
    if (disposed || pollTimer) return;
    const pollOnce = async () => {
      if (disposed) return;
      if (isFirestoreMode && isReadQuotaExhausted()) return;
      try {
        const items = await dbFetchCollection<T>(collectionName, !isFirestoreMode, {
          rethrowOnTransient: true
        });
        if (disposed) return;
        const nextHash = canonicalStringify(items);
        if (nextHash !== lastHash) {
          lastHash = nextHash;
          onData(items);
        }
      } catch (error) {
        if (isFirestoreMode && isFirestoreQuotaError(error)) {
          markReadQuotaExhausted();
        }
        if (onError) onError(error);
      }
    };

    const recentlyFetched = Date.now() - (lastCollectionFetchAt.get(collectionName) || 0) < 30_000;
    if (!(isFirestoreMode && recentlyFetched)) {
      void pollOnce();
    }
    if (!disposed) {
      pollTimer = setInterval(() => {
        if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
        void pollOnce();
      }, intervalMs);
    }
  };

  const startSubscription = async () => {
    if (isSheetsDatabaseConfigured()) {
      startFallbackPolling(15_000);
      return;
    }

    const useMongo = await isMongoBackendActive();
    if (disposed) return;

    if (useMongo) {
      startFallbackPolling(5_000);
      return;
    }

    if (isSdkDegraded() || isReadQuotaExhausted()) {
      startFallbackPolling(FIRESTORE_FALLBACK_POLL_MS, true);
      return;
    }

    const colRef = collection(db, collectionName);
    unsubNative = onSnapshot(
      colRef,
      (snapshot) => {
        if (snapshot.metadata.hasPendingWrites) return;
        lastCollectionFetchAt.set(collectionName, Date.now());
        const rawDocs: Array<{ id: string } & Record<string, any>> = [];
        const cacheMap = new Map<string, string>();
        snapshot.forEach((d) => {
          const docData = d.data();
          const data = { ...docData, id: d.id } as { id: string } & Record<string, any>;
          rawDocs.push(data);
          cacheMap.set(d.id, canonicalStringify(data));
        });
        collectionCache.set(collectionName, cacheMap);
        const assembled = reassembleDocsFromFirestore<T>(rawDocs);
        lastHash = canonicalStringify(assembled);
        onData(assembled);
      },
      (error) => {
        if (isFirestoreQuotaError(error)) {
          markReadQuotaExhausted();
        }
        startFallbackPolling(FIRESTORE_FALLBACK_POLL_MS, true);
        if (onError) {
          onError(error);
          return;
        }
        try {
          handleFirestoreError(error, OperationType.GET, collectionName);
        } catch (e) {
          console.warn(`Realtime listener warning (${collectionName}):`, e);
        }
      }
    );
  };

  void startSubscription();

  return () => {
    disposed = true;
    if (pollTimer) clearInterval(pollTimer);
    if (unsubNative) unsubNative();
  };
}

/**
 * Subscribes to updates for a single document (native onSnapshot or MongoDB backend polling)
 */
export function dbSubscribeItem<T>(
  collectionName: string,
  docId: string,
  onData: (item: T | null) => void,
  onError?: (error: unknown) => void
): () => void {
  let disposed = false;
  let unsubNative: (() => void) | null = null;
  let pollTimer: ReturnType<typeof setInterval> | null = null;
  let lastHash = '';

  const startSubscription = async () => {
    if (isSheetsDatabaseConfigured()) {
      const pollOnce = async () => {
        if (disposed || !isSheetsDatabaseActive()) return;
        try {
          const item = await dbFetchItem<T>(collectionName, docId, true, { rethrowOnTransient: true });
          if (disposed) return;
          const nextHash = canonicalStringify(item);
          if (nextHash !== lastHash) {
            lastHash = nextHash;
            onData(item);
          }
        } catch (error) {
          if (onError) onError(error);
        }
      };
      await pollOnce();
      if (!disposed) {
        pollTimer = setInterval(() => {
          if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
          void pollOnce();
        }, 15_000);
      }
      return;
    }

    const useMongo = await isMongoBackendActive();
    if (disposed) return;

    if (useMongo) {
      const pollOnce = async () => {
        if (disposed) return;
        try {
          const item = await dbFetchItem<T>(collectionName, docId, true, { rethrowOnTransient: true });
          if (disposed) return;
          const nextHash = canonicalStringify(item);
          if (nextHash !== lastHash) {
            lastHash = nextHash;
            onData(item);
          }
        } catch (error) {
          if (onError) onError(error);
        }
      };

      await pollOnce();
      if (!disposed) {
        pollTimer = setInterval(() => {
          if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
          void pollOnce();
        }, 5_000);
      }
      return;
    }

    unsubNative = onSnapshot(
      doc(db, collectionName, docId),
      (snapshot) => {
        if (snapshot.metadata.hasPendingWrites) return;
        onData(snapshot.exists() ? ({ ...snapshot.data(), id: snapshot.id } as T) : null);
      },
      (error) => {
        if (onError) {
          onError(error);
          return;
        }
        try {
          handleFirestoreError(error, OperationType.GET, `${collectionName}/${docId}`);
        } catch (e) {
          console.warn(`Realtime item listener warning (${collectionName}/${docId}):`, e);
        }
      }
    );
  };

  void startSubscription();

  return () => {
    disposed = true;
    if (pollTimer) clearInterval(pollTimer);
    if (unsubNative) unsubNative();
  };
}

/**
 * Clears all documents from a collection
 */
export async function dbClearCollection(collectionName: string): Promise<boolean> {
  if (isSheetsDatabaseConfigured()) {
    if (isSheetsDatabaseActive()) {
      return await sheetsClearCollection(collectionName);
    }
    notifySheetsAuthNeededOnce();
    return false;
  }
  const useMongo = await isMongoBackendActive();
  if (!useMongo && isWriteQuotaExhausted()) {
    return false;
  }
  try {
    if (useMongo) {
      await mongoRequest(
        `/${encodeURIComponent(collectionName)}`,
        { method: 'DELETE' },
        FIRESTORE_REST_TIMEOUT_MS,
        `mongoClear(${collectionName})`
      );
      collectionCache.set(collectionName, new Map());
      return true;
    }

    let docIds: string[] = [];
    if (isSdkDegraded()) {
      const restDocs = await firestoreRestQueryCollection(collectionName);
      docIds = restDocs.map((d) => d.id);
    } else {
      try {
        const querySnapshot = await withTimeout(
          getDocs(collection(db, collectionName)),
          FIRESTORE_OP_TIMEOUT_MS,
          `dbClearCollection:getDocs(${collectionName})`
        );
        docIds = querySnapshot.docs.map((d) => d.id);
      } catch (err) {
        if (isTransportOrTimeoutError(err)) markSdkDegraded();
        const restDocs = await firestoreRestQueryCollection(collectionName);
        docIds = restDocs.map((d) => d.id);
      }
    }

    for (let i = 0; i < docIds.length; i += MAX_BATCH_OPS) {
      const slice = docIds.slice(i, i + MAX_BATCH_OPS);
      await commitBatchWithFallback(collectionName, [], slice, `dbClearCollection(${collectionName})`);
    }
    collectionCache.set(collectionName, new Map());
    return true;
  } catch (error) {
    if (!useMongo && isFirestoreQuotaError(error)) {
      markWriteQuotaExhausted();
    }
    handleFirestoreError(error, OperationType.DELETE, collectionName);
    return false;
  }
}

/**
 * Performs a batch save of a collection (e.g. for initial seeding or bulk import)
 * Uses canonical key-sorted memory cache for differential sync and automatically splits oversized
 * documents (>700KB) into chunk documents to avoid Firestore's 1MB limit.
 */
export async function dbSaveCollection<T extends { id: string }>(collectionName: string, items: T[]) {
  if (isSheetsDatabaseConfigured()) {
    if (isSheetsDatabaseActive()) {
      await sheetsSaveCollection(collectionName, items);
    } else {
      notifySheetsAuthNeededOnce();
    }
    return;
  }
  const useMongo = await isMongoBackendActive();
  if (!useMongo && isWriteQuotaExhausted()) {
    return;
  }
  try {
    const cacheMap = collectionCache.get(collectionName) || new Map<string, string>();
    const newCacheMap = new Map<string, string>();
    const docsToWrite: Array<{ docObj: { id: string } & Record<string, any>; byteSize: number }> = [];
    const idsToDelete: string[] = [];

    // 1. Expand oversized documents and find additions/modifications
    for (const item of items) {
      const expandedDocs = expandDocForFirestore(item);
      for (const docObj of expandedDocs) {
        const docStr = canonicalStringify(docObj);
        newCacheMap.set(docObj.id, docStr);

        if (cacheMap.get(docObj.id) !== docStr) {
          docsToWrite.push({
            docObj,
            byteSize: utf8Encoder.encode(docStr).length
          });
        }
      }
    }

    // 2. Find deletions (in old cache but not in new array/chunks)
    for (const oldId of cacheMap.keys()) {
      if (!newCacheMap.has(oldId)) {
        idsToDelete.push(oldId);
      }
    }

    // If nothing changed, exit early to save quota
    if (docsToWrite.length === 0 && idsToDelete.length === 0) {
      return;
    }

    if (useMongo) {
      let batchDocs: Array<{ id: string } & Record<string, any>> = [];
      let batchBytes = 0;

      for (const { docObj, byteSize } of docsToWrite) {
        if (batchDocs.length > 0 && (batchDocs.length >= MAX_BATCH_OPS || batchBytes + byteSize > MAX_BATCH_BYTES)) {
          await mongoRequest(
            `/${encodeURIComponent(collectionName)}/batch`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ upserts: batchDocs, deletes: [] })
            },
            FIRESTORE_REST_TIMEOUT_MS,
            `mongoSaveCollection(${collectionName})`
          );
          batchDocs = [];
          batchBytes = 0;
        }
        batchDocs.push(docObj);
        batchBytes += byteSize;
      }

      if (batchDocs.length > 0 || idsToDelete.length > 0) {
        await mongoRequest(
          `/${encodeURIComponent(collectionName)}/batch`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ upserts: batchDocs, deletes: idsToDelete })
          },
          FIRESTORE_REST_TIMEOUT_MS,
          `mongoSaveCollection(${collectionName})`
        );
      }

      collectionCache.set(collectionName, newCacheMap);
      return;
    }

    // 3. Process writes respecting both operation count and byte size limits per batch (with REST fallback)
    let batchDocs: Array<{ id: string } & Record<string, any>> = [];
    let batchBytes = 0;

    for (const { docObj, byteSize } of docsToWrite) {
      if (batchDocs.length > 0 && (batchDocs.length >= MAX_BATCH_OPS || batchBytes + byteSize > MAX_BATCH_BYTES)) {
        await commitBatchWithFallback(collectionName, batchDocs, [], `dbSaveCollection(${collectionName})`);
        batchDocs = [];
        batchBytes = 0;
      }
      batchDocs.push(docObj);
      batchBytes += byteSize;
    }

    if (batchDocs.length > 0) {
      await commitBatchWithFallback(collectionName, batchDocs, [], `dbSaveCollection(${collectionName})`);
    }

    // 4. Process deletes
    for (let i = 0; i < idsToDelete.length; i += MAX_BATCH_OPS) {
      const chunk = idsToDelete.slice(i, i + MAX_BATCH_OPS);
      await commitBatchWithFallback(collectionName, [], chunk, `dbDeleteBatch(${collectionName})`);
    }

    // Update cache
    collectionCache.set(collectionName, newCacheMap);
  } catch (error) {
    if (!useMongo && isFirestoreQuotaError(error)) {
      markWriteQuotaExhausted();
    }
    handleFirestoreError(error, OperationType.WRITE, collectionName);
  }
}

/**
 * Optional Express Server Relay for live CBT monitoring (works even when Firestore daily write quota is exceeded)
 */
let serverRelayUnavailable = false;

export async function saveLiveSesiServerRelay<T extends { id: string }>(sesi: T): Promise<boolean> {
  if (serverRelayUnavailable) return false;
  try {
    const endpoint = await getResolvedServerApiEndpoint('/api/cbt/live-sessions');
    const res = await fetchWithTimeout(
      endpoint,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'SistemInformasiSekolah',
          'X-Server-Sync-Account': SERVER_OWNER_EMAIL,
        },
        body: JSON.stringify(sesi)
      },
      3000,
      'saveLiveSesiServerRelay'
    );
    if (res.status === 404 || res.status === 405) {
      serverRelayUnavailable = true;
      return false;
    }
    return res.ok;
  } catch {
    return false;
  }
}

export async function fetchLiveSesiServerRelay<T>(): Promise<{ ok: boolean; items: T[] }> {
  if (serverRelayUnavailable) return { ok: false, items: [] };
  try {
    const endpoint = await getResolvedServerApiEndpoint('/api/cbt/live-sessions');
    const res = await fetchWithTimeout(
      endpoint,
      {
        method: 'GET',
        cache: 'no-store',
        headers: {
          'X-Requested-With': 'SistemInformasiSekolah',
          'X-Server-Sync-Account': SERVER_OWNER_EMAIL,
        },
      },
      3000,
      'fetchLiveSesiServerRelay'
    );
    if (res.status === 404 || res.status === 405) {
      serverRelayUnavailable = true;
      return { ok: false, items: [] };
    }
    if (!res.ok) return { ok: false, items: [] };
    const data = (await res.json()) as { sessions?: T[] };
    return { ok: true, items: Array.isArray(data?.sessions) ? data.sessions : [] };
  } catch {
    return { ok: false, items: [] };
  }
}

export async function deleteLiveSesiServerRelay(sesiId: string): Promise<boolean> {
  if (serverRelayUnavailable) return false;
  try {
    const endpoint = await getResolvedServerApiEndpoint(`/api/cbt/live-sessions/${encodeURIComponent(sesiId)}`);
    const res = await fetchWithTimeout(
      endpoint,
      {
        method: 'DELETE',
        headers: {
          'X-Requested-With': 'SistemInformasiSekolah',
          'X-Server-Sync-Account': SERVER_OWNER_EMAIL,
        },
      },
      3000,
      'deleteLiveSesiServerRelay'
    );
    if (res.status === 404 || res.status === 405) {
      serverRelayUnavailable = true;
      return false;
    }
    return res.ok;
  } catch {
    return false;
  }
}

/**
 * Direct Firestore helpers for live CBT telemetry (bypass Sheets OAuth or ephemeral server disk)
 */
export async function dbSaveItemDirectFirestore<T extends { id: string }>(
  collectionName: string,
  item: T
): Promise<boolean> {
  if (isWriteQuotaExhausted()) return false;
  try {
    const cleaned = cleanObject(item) as { id: string } & Record<string, any>;
    const docRef = doc(db, collectionName, cleaned.id);
    if (isSdkDegraded()) {
      await firestoreRestUpsert(collectionName, cleaned.id, cleaned);
    } else {
      try {
        await withTimeout(setDoc(docRef, cleaned), FIRESTORE_OP_TIMEOUT_MS, `directSetDoc(${collectionName}/${cleaned.id})`);
      } catch (sdkErr) {
        if (isTransportOrTimeoutError(sdkErr)) {
          markSdkDegraded();
          await firestoreRestUpsert(collectionName, cleaned.id, cleaned);
        } else {
          throw sdkErr;
        }
      }
    }
    return true;
  } catch (err) {
    if (isFirestoreQuotaError(err)) markWriteQuotaExhausted();
    return false;
  }
}

export async function dbDeleteItemDirectFirestore(
  collectionName: string,
  id: string
): Promise<boolean> {
  if (isWriteQuotaExhausted()) return false;
  try {
    const docRef = doc(db, collectionName, id);
    if (isSdkDegraded()) {
      await firestoreRestDelete(collectionName, id);
    } else {
      try {
        await withTimeout(deleteDoc(docRef), FIRESTORE_OP_TIMEOUT_MS, `directDeleteDoc(${collectionName}/${id})`);
      } catch (sdkErr) {
        if (isTransportOrTimeoutError(sdkErr)) {
          markSdkDegraded();
          await firestoreRestDelete(collectionName, id);
        } else {
          throw sdkErr;
        }
      }
    }
    return true;
  } catch (err) {
    if (isFirestoreQuotaError(err)) markWriteQuotaExhausted();
    return false;
  }
}

export async function dbFetchCollectionDirectFirestore<T>(
  collectionName: string
): Promise<{ ok: boolean; items: T[] }> {
  if (isReadQuotaExhausted()) return { ok: false, items: [] };
  try {
    const rawDocs = isSdkDegraded()
      ? await firestoreRestQueryCollection(collectionName)
      : await (async () => {
          try {
            const snap = await withTimeout(
              getDocsFromServer(collection(db, collectionName)),
              FIRESTORE_OP_TIMEOUT_MS,
              `directGetDocs(${collectionName})`
            );
            const docs: Array<{ id: string } & Record<string, any>> = [];
            snap.forEach((d) => {
              docs.push({ ...d.data(), id: d.id } as { id: string } & Record<string, any>);
            });
            return docs;
          } catch (sdkErr) {
            if (isTransportOrTimeoutError(sdkErr)) markSdkDegraded();
            return await firestoreRestQueryCollection(collectionName);
          }
        })();
    return { ok: true, items: reassembleDocsFromFirestore<T>(rawDocs) };
  } catch (err) {
    if (isFirestoreQuotaError(err)) markReadQuotaExhausted();
    return { ok: false, items: [] };
  }
}

export async function dbFetchItemDirectFirestore<T>(
  collectionName: string,
  docId: string
): Promise<T | null> {
  if (isReadQuotaExhausted()) return null;
  try {
    if (isSdkDegraded()) {
      return (await firestoreRestGetDoc(collectionName, docId)) as T | null;
    }
    try {
      const snap = await withTimeout(
        getDocFromServer(doc(db, collectionName, docId)),
        FIRESTORE_OP_TIMEOUT_MS,
        `directGetDoc(${collectionName}/${docId})`
      );
      return snap.exists() ? ({ ...snap.data(), id: snap.id } as T) : null;
    } catch (sdkErr) {
      if (isTransportOrTimeoutError(sdkErr)) markSdkDegraded();
      return (await firestoreRestGetDoc(collectionName, docId)) as T | null;
    }
  } catch (err) {
    if (isFirestoreQuotaError(err)) markReadQuotaExhausted();
    return null;
  }
}
