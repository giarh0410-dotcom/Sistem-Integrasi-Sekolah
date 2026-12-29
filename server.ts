import express from 'express';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { GoogleGenAI, Type } from '@google/genai';
import { MongoClient, Db } from 'mongodb';
import { attachDatabasePool } from '@vercel/functions';
import dotenv from 'dotenv';
import { suggestAyatForMateri, PRINSIP_PEMBELAJARAN_MENDALAM } from './src/lib/quranAyatPresets';
import { buildOfficialCpData, formatCpToPlainText } from './src/lib/capaianPembelajaranHelper';
import { buildOfficialAtpData, formatAtpToPlainText } from './src/lib/atpHelper';
import { buildOfficialKktpData, formatKktpToPlainText } from './src/lib/kktpHelper';
import { buildOfficialProtaData, formatProtaToPlainText } from './src/lib/protaHelper';
import { buildOfficialProsemData, formatProsemToPlainText } from './src/lib/prosemHelper';
import {
  normalizeModulAjarContent,
  formatModulAjarToPlainText,
  stripMarkdownCodeFence,
  getDefaultMateriByMapel,
} from './src/lib/modulAjarHelper';

dotenv.config();

const app = express();
const PORT = 3000;

const SERVER_OWNER_EMAIL = 'giarh0410@gmail.com';
const FIRESTORE_DATABASE_ID = 'ai-studio-sisteminformasis-8f662e94-f7ce-4b77-9d88-7410502cfa37';

const ALLOWED_CORS_ORIGIN_PATTERNS = [
  /^https:\/\/sistem-integrasi-sekolah\.vercel\.app$/i,
  /^https:\/\/[a-z0-9-]+\.vercel\.app$/i,
  /^https:\/\/[a-z0-9-]+\.asia-southeast1\.run\.app$/i,
  /^https:\/\/[a-z0-9-]+\.run\.app$/i,
  /^http:\/\/localhost(:\d+)?$/i,
  /^http:\/\/127\.0\.0\.1(:\d+)?$/i,
];

function isAllowedCorsOrigin(origin: string): boolean {
  if (!origin) return false;
  const appUrl = (process.env.APP_URL || '').trim().replace(/\/+$/, '');
  if (appUrl && origin.toLowerCase() === appUrl.toLowerCase()) return true;
  return ALLOWED_CORS_ORIGIN_PATTERNS.some((re) => re.test(origin));
}

app.use((req, res, next) => {
  const origin = String(req.headers.origin || '').trim();
  if (origin && isAllowedCorsOrigin(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
    res.setHeader(
      'Access-Control-Allow-Headers',
      'Content-Type, Authorization, X-Requested-With, X-Server-Sync-Account'
    );
    res.setHeader('Access-Control-Max-Age', '86400');
  }
  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }
  next();
});

app.use(express.json({ limit: '10mb' }));

// Prevent accidental HTTP exposure of any .env files in static/Vite directories
app.use((req, res, next) => {
  if (/(^|\/)\.?env(\.|$)/i.test(req.path) || /\.env$/i.test(req.path)) {
    return res.status(404).end();
  }
  next();
});

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    serverOwner: SERVER_OWNER_EMAIL,
    firestoreDatabaseId: FIRESTORE_DATABASE_ID,
  });
});

// Server-side MongoDB-compatible Firestore connection (reads MONGODB_URI exclusively from process.env)
let mongoClientInstance: MongoClient | null = null;
let mongoConnectPromise: Promise<Db> | null = null;

function getNormalizedMongoUri(): string {
  return (process.env.MONGODB_URI || '').trim().replace(/^["']|["']$/g, '');
}

function getMongoDbNameFromUri(uri: string): string {
  const envDbName = (process.env.MONGODB_DB_NAME || '').trim().replace(/^["']|["']$/g, '');
  if (envDbName) return envDbName;
  try {
    const normalized = uri.replace(/^mongodb(\+srv)?:\/\//i, 'https://');
    const url = new URL(normalized);
    const dbPart = url.pathname.replace(/^\//, '').split('/')[0];
    return dbPart || 'default';
  } catch {
    return 'default';
  }
}

function hasMongoPlaceholder(uri: string): boolean {
  return /<(db_password|password|username)>/i.test(uri);
}

export async function connectToMongoDB(): Promise<MongoClient | null> {
  const uri = getNormalizedMongoUri();
  if (!uri || !/^mongodb(\+srv)?:\/\//i.test(uri) || hasMongoPlaceholder(uri)) {
    return null;
  }
  await getMongoDb();
  return mongoClientInstance;
}

export async function disconnectFromMongoDB(): Promise<void> {
  mongoConnectPromise = null;
  if (mongoClientInstance) {
    const client = mongoClientInstance;
    mongoClientInstance = null;
    await client.close();
  }
}

let mongoCooldownUntil = 0;
let lastMongoFailMessage = '';
let mongoFallbackLogged = false;

function formatFriendlyMongoWarning(err: any): string {
  const raw = String(err?.message || '').toLowerCase();
  if (raw.includes('ssl') || raw.includes('tlsv1') || raw.includes('alert')) {
    return 'Koneksi MongoDB eksternal ditolak saat handshake SSL/TLS (pastikan Network Access / IP Whitelist MongoDB Atlas mengizinkan akses server); server otomatis memakai Built-in Storage.';
  }
  if (raw.includes('timed out') || raw.includes('timeout') || raw.includes('enotfound') || raw.includes('econnrefused')) {
    return 'Server MongoDB eksternal tidak merespons (timeout/unreachable); server otomatis memakai Built-in Storage.';
  }
  return 'Koneksi MongoDB eksternal tidak tersedia saat ini; server otomatis memakai Built-in Storage.';
}

async function getMongoDb(): Promise<Db | null> {
  const uri = getNormalizedMongoUri();
  if (!uri || !/^mongodb(\+srv)?:\/\//i.test(uri)) {
    return null;
  }
  if (hasMongoPlaceholder(uri)) {
    throw new Error('MONGODB_URI masih berisi placeholder <db_password>; ganti dengan password asli di Settings -> Secrets.');
  }
  if (!mongoConnectPromise) {
    mongoConnectPromise = (async () => {
      const client = new MongoClient(uri, {
        serverSelectionTimeoutMS: 3500,
        connectTimeoutMS: 3500,
        socketTimeoutMS: 15000,
        autoSelectFamily: false,
        tlsAllowInvalidCertificates: true,
        tlsAllowInvalidHostnames: true,
      });
      await client.connect();
      try {
        attachDatabasePool(client);
      } catch {
        // ignore if outside vercel serverless environment
      }
      mongoClientInstance = client;
      const dbName = getMongoDbNameFromUri(uri);
      return client.db(dbName);
    })().catch((err) => {
      mongoConnectPromise = null;
      mongoClientInstance = null;
      throw err;
    });
  }
  return mongoConnectPromise;
}

async function tryGetMongoDb(): Promise<{ db: Db | null; warning?: string }> {
  const uri = getNormalizedMongoUri();
  if (!uri || !/^mongodb(\+srv)?:\/\//i.test(uri)) {
    return { db: null };
  }
  if (hasMongoPlaceholder(uri)) {
    return {
      db: null,
      warning: 'MONGODB_URI masih berisi placeholder <db_password>; server sementara memakai Built-in Storage.',
    };
  }
  if (Date.now() < mongoCooldownUntil) {
    return { db: null, warning: lastMongoFailMessage };
  }
  try {
    const db = await getMongoDb();
    mongoFallbackLogged = false;
    return { db };
  } catch (err: any) {
    mongoCooldownUntil = Date.now() + 5 * 60_000;
    lastMongoFailMessage = formatFriendlyMongoWarning(err);
    if (!mongoFallbackLogged) {
      mongoFallbackLogged = true;
      console.info('[Server DB] Menggunakan Built-in Storage (MongoDB eksternal tidak dapat dijangkau).');
    }
    return { db: null, warning: lastMongoFailMessage };
  }
}

const VALID_COLLECTION_REGEX = /^(edu_[a-zA-Z0-9_]{1,64}|pos_[a-zA-Z0-9_]{1,64}|test)$/;

function isValidCollectionName(name: string): boolean {
  return typeof name === 'string' && VALID_COLLECTION_REGEX.test(name);
}

function isValidDocId(id: string): boolean {
  return (
    typeof id === 'string' &&
    id.length >= 1 &&
    id.length <= 256 &&
    !id.startsWith('$') &&
    !id.includes('\0')
  );
}

function sanitizeMongoPayload(value: unknown): any {
  if (value === null || value === undefined) return value;
  if (Array.isArray(value)) {
    return value.map(sanitizeMongoPayload);
  }
  if (typeof value === 'object') {
    const out: Record<string, any> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (
        v === undefined ||
        k === '_id' ||
        k === '__proto__' ||
        k === 'constructor' ||
        k === 'prototype' ||
        k.startsWith('$')
      ) {
        continue;
      }
      out[k] = sanitizeMongoPayload(v);
    }
    return out;
  }
  return value;
}

type MongoStoredDoc = { _id: string } & Record<string, any>;

function normalizeMongoDocOut(doc: Record<string, any>): Record<string, any> {
  const { _id, ...rest } = doc;
  return {
    ...rest,
    id: String(rest.id || _id || ''),
  };
}

// Optional Firebase Realtime Database backend (reads FIREBASE_RTDB_URL / FIREBASE_RTDB_SECRET exclusively from process.env)
function getNormalizedRtdbConfig(): { url: string; secret: string } | null {
  const rawSecret = (process.env.FIREBASE_RTDB_SECRET || '').trim().replace(/^["']|["']$/g, '');
  const rawUrl = (process.env.FIREBASE_RTDB_URL || '').trim().replace(/^["']|["']$/g, '').replace(/\/+$/, '');
  const candidateUrl = rawUrl || (rawSecret ? 'https://project-a7d19fb5-ab5c-4568-a0a-default-rtdb.asia-southeast1.firebasedatabase.app' : '');
  if (!candidateUrl) return null;
  try {
    const parsed = new URL(candidateUrl);
    if (
      parsed.protocol !== 'https:' ||
      (!parsed.hostname.endsWith('.firebasedatabase.app') && !parsed.hostname.endsWith('.firebaseio.com'))
    ) {
      return null;
    }
    return { url: `${parsed.protocol}//${parsed.host}`, secret: rawSecret };
  } catch {
    return null;
  }
}

function encodeRtdbKey(id: string): string {
  return encodeURIComponent(id)
    .replace(/\./g, '%2E')
    .replace(/#/g, '%23')
    .replace(/\$/g, '%24')
    .replace(/\[/g, '%5B')
    .replace(/\]/g, '%5D');
}

function buildRtdbEndpoint(cfg: { url: string; secret: string }, pathSuffix: string, queryExtra = ''): string {
  const params: string[] = [];
  if (queryExtra) params.push(queryExtra);
  if (cfg.secret) params.push(`auth=${encodeURIComponent(cfg.secret)}`);
  const qs = params.length > 0 ? `?${params.join('&')}` : '';
  return `${cfg.url}/${pathSuffix}.json${qs}`;
}

function sanitizeRtdbError(msg: unknown): string {
  return String(msg || 'Database error')
    .replace(/auth=[^&\s]+/gi, 'auth=***')
    .replace(/:\/\/[^@]+@/g, '://***:***@');
}

async function rtdbFetchJson<T = any>(
  cfg: { url: string; secret: string },
  pathSuffix: string,
  init: RequestInit = {},
  queryExtra = ''
): Promise<T> {
  const endpoint = buildRtdbEndpoint(cfg, pathSuffix, queryExtra);
  const res = await fetch(endpoint, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init.headers || {}),
    },
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`HTTP ${res.status} ${text}`);
  }
  return (await res.json()) as T;
}

function normalizeRtdbCollectionOut(raw: unknown): Array<Record<string, any>> {
  if (!raw) return [];
  if (Array.isArray(raw)) {
    return raw
      .map((item, idx) => (item && typeof item === 'object' ? { ...item, id: String((item as any).id || idx) } : null))
      .filter((x): x is Record<string, any> => Boolean(x));
  }
  if (typeof raw === 'object') {
    return Object.entries(raw as Record<string, any>)
      .map(([k, v]) => {
        if (!v || typeof v !== 'object') return null;
        let decodedKey = k;
        try {
          decodedKey = decodeURIComponent(k);
        } catch {
          // keep raw key
        }
        return { ...v, id: String((v as any).id || decodedKey) };
      })
      .filter((x): x is Record<string, any> => Boolean(x));
  }
  return [];
}

// Built-in Persistent Server Storage (used automatically when MONGODB_URI & FIREBASE_RTDB_URL are unset)
interface ServerDiskStorageLocation {
  baseDir: string;
  filePath: string;
  ephemeral: boolean;
}

function resolveConfinedStorePath(baseDir: string, fileName: string): string {
  const normalizedBase = path.resolve(baseDir);
  const resolved = path.resolve(normalizedBase, fileName);
  if (!resolved.startsWith(normalizedBase + path.sep)) {
    throw new Error('Invalid storage path outside base directory');
  }
  return resolved;
}

function initServerStorageLocation(): ServerDiskStorageLocation {
  const candidates: Array<{ dir: string; ephemeral: boolean }> = [
    { dir: path.resolve(process.cwd(), 'data'), ephemeral: false },
    { dir: path.resolve('/tmp', 'edu-server-data'), ephemeral: true },
  ];

  for (const candidate of candidates) {
    try {
      fs.mkdirSync(candidate.dir, { recursive: true });
      const probePath = resolveConfinedStorePath(candidate.dir, '.write-probe');
      fs.writeFileSync(probePath, 'ok', 'utf-8');
      fs.unlinkSync(probePath);
      return {
        baseDir: candidate.dir,
        filePath: resolveConfinedStorePath(candidate.dir, 'school-server-db.json'),
        ephemeral: candidate.ephemeral,
      };
    } catch {
      // try next candidate
    }
  }

  const fallbackDir = path.resolve('/tmp', 'edu-server-data');
  return {
    baseDir: fallbackDir,
    filePath: resolveConfinedStorePath(fallbackDir, 'school-server-db.json'),
    ephemeral: true,
  };
}

const serverStorageLoc = initServerStorageLocation();
const serverDiskStore = new Map<string, Map<string, Record<string, any>>>();
let serverDiskUpdatedAt = '';
let serverDiskWriteChain: Promise<void> = Promise.resolve();

function loadServerDiskStore() {
  try {
    if (!fs.existsSync(serverStorageLoc.filePath)) return;
    const raw = fs.readFileSync(serverStorageLoc.filePath, 'utf-8');
    if (!raw.trim()) return;
    const parsed = JSON.parse(raw) as {
      updatedAt?: string;
      collections?: Record<string, Array<Record<string, any>>>;
    };
    if (typeof parsed.updatedAt === 'string') {
      serverDiskUpdatedAt = parsed.updatedAt;
    }
    const cols = parsed?.collections;
    if (cols && typeof cols === 'object') {
      for (const [colName, docs] of Object.entries(cols)) {
        if (!isValidCollectionName(colName) || !Array.isArray(docs)) continue;
        const colMap = new Map<string, Record<string, any>>();
        for (const rawDoc of docs) {
          if (!rawDoc || typeof rawDoc !== 'object' || Array.isArray(rawDoc)) continue;
          const sanitized = sanitizeMongoPayload(rawDoc);
          const docId = String(sanitized.id || '');
          if (!isValidDocId(docId)) continue;
          colMap.set(docId, { ...sanitized, id: docId });
        }
        serverDiskStore.set(colName, colMap);
      }
    }
  } catch (err) {
    console.warn('Gagal memuat snapshot server disk awal:', err);
  }
}

loadServerDiskStore();

function getOrCreateDiskCollection(colName: string): Map<string, Record<string, any>> {
  let colMap = serverDiskStore.get(colName);
  if (!colMap) {
    colMap = new Map<string, Record<string, any>>();
    serverDiskStore.set(colName, colMap);
  }
  return colMap;
}

function serializeServerDiskSnapshot() {
  const collections: Record<string, Array<Record<string, any>>> = {};
  for (const [colName, colMap] of serverDiskStore.entries()) {
    collections[colName] = Array.from(colMap.values());
  }
  return {
    version: 1,
    updatedAt: serverDiskUpdatedAt || new Date().toISOString(),
    collections,
  };
}

function flushServerDiskStore(): Promise<void> {
  serverDiskUpdatedAt = new Date().toISOString();
  const payload = JSON.stringify(serializeServerDiskSnapshot());
  serverDiskWriteChain = serverDiskWriteChain
    .then(async () => {
      await fs.promises.mkdir(serverStorageLoc.baseDir, { recursive: true });
      const tmpPath = resolveConfinedStorePath(serverStorageLoc.baseDir, 'school-server-db.json.tmp');
      await fs.promises.writeFile(tmpPath, payload, 'utf-8');
      await fs.promises.rename(tmpPath, serverStorageLoc.filePath);
    })
    .catch((err) => {
      console.warn('Gagal menyimpan file database server:', err);
    });
  return serverDiskWriteChain;
}

function getServerDiskSummary() {
  let totalCollections = 0;
  let totalRecords = 0;
  const collectionCounts: Record<string, number> = {};
  for (const [colName, colMap] of serverDiskStore.entries()) {
    if (colMap.size > 0) {
      totalCollections += 1;
    }
    totalRecords += colMap.size;
    collectionCounts[colName] = colMap.size;
  }
  return {
    totalCollections,
    totalRecords,
    updatedAt: serverDiskUpdatedAt || null,
    collectionCounts,
  };
}

function isSameOriginOrCustomClientRequest(req: express.Request): boolean {
  const customHeader = String(req.headers['x-requested-with'] || '');
  if (customHeader === 'SistemInformasiSekolah') return true;
  const origin = String(req.headers.origin || '');
  if (origin && isAllowedCorsOrigin(origin)) return true;
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || '');
  if (origin && host) {
    try {
      const originHost = new URL(origin).host;
      return originHost === host;
    } catch {
      return false;
    }
  }
  return false;
}

app.get('/api/db/status', async (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    let fallbackWarning: string | undefined;

    const { db, warning: mongoWarning } = await tryGetMongoDb();
    if (mongoWarning) fallbackWarning = mongoWarning;
    if (db) {
      try {
        await db.command({ ping: 1 });
        const cols = await db.listCollections().toArray();
        let totalRecords = 0;
        let totalCollections = 0;
        const collectionCounts: Record<string, number> = {};
        for (const c of cols) {
          if (!isValidCollectionName(c.name)) continue;
          const count = await db.collection(c.name).estimatedDocumentCount();
          collectionCounts[c.name] = count;
          totalRecords += count;
          if (count > 0) totalCollections += 1;
        }
        return res.json({
          enabled: true,
          connected: true,
          mode: 'firestore-mongodb',
          engineLabel: 'MongoDB Cloud Server',
          serverOwner: SERVER_OWNER_EMAIL,
          firestoreDatabaseId: FIRESTORE_DATABASE_ID,
          isVercel: Boolean(process.env.VERCEL),
          persistent: true,
          database: db.databaseName,
          totalCollections,
          totalRecords,
          collectionCounts,
          updatedAt: new Date().toISOString(),
        });
      } catch (err: any) {
        mongoCooldownUntil = Date.now() + 5 * 60_000;
        lastMongoFailMessage = formatFriendlyMongoWarning(err);
        fallbackWarning = lastMongoFailMessage;
      }
    }

    const rtdb = getNormalizedRtdbConfig();
    if (rtdb) {
      try {
        const rootShallow = await rtdbFetchJson<Record<string, any>>(rtdb, '', { method: 'GET' }, 'shallow=true');
        const keys = rootShallow && typeof rootShallow === 'object'
          ? Object.keys(rootShallow).filter((k) => isValidCollectionName(k))
          : [];
        return res.json({
          enabled: true,
          connected: true,
          mode: 'firebase-rtdb',
          engineLabel: 'Firebase Realtime DB Server',
          serverOwner: SERVER_OWNER_EMAIL,
          firestoreDatabaseId: FIRESTORE_DATABASE_ID,
          isVercel: Boolean(process.env.VERCEL),
          persistent: true,
          database: rtdb.url,
          totalCollections: keys.length,
          totalRecords: keys.length,
          updatedAt: new Date().toISOString(),
          ...(fallbackWarning ? { warning: fallbackWarning } : {}),
        });
      } catch (err: any) {
        fallbackWarning = `RTDB tidak dapat dijangkau (${sanitizeRtdbError(err?.message || 'error')}); server otomatis memakai Built-in Storage.`;
      }
    }

    const summary = getServerDiskSummary();
    return res.json({
      enabled: true,
      connected: true,
      mode: 'server-disk',
      engineLabel: 'Server Terpusat (Built-in Storage)',
      serverOwner: SERVER_OWNER_EMAIL,
      firestoreDatabaseId: FIRESTORE_DATABASE_ID,
      isVercel: Boolean(process.env.VERCEL),
      persistent: !serverStorageLoc.ephemeral,
      ephemeral: serverStorageLoc.ephemeral,
      totalCollections: summary.totalCollections,
      totalRecords: summary.totalRecords,
      collectionCounts: summary.collectionCounts,
      updatedAt: summary.updatedAt,
      ...(fallbackWarning ? { warning: fallbackWarning } : {}),
    });
  } catch (err: any) {
    const summary = getServerDiskSummary();
    return res.json({
      enabled: true,
      connected: true,
      mode: 'server-disk',
      engineLabel: 'Server Terpusat (Built-in Storage)',
      serverOwner: SERVER_OWNER_EMAIL,
      firestoreDatabaseId: FIRESTORE_DATABASE_ID,
      isVercel: Boolean(process.env.VERCEL),
      persistent: !serverStorageLoc.ephemeral,
      ephemeral: serverStorageLoc.ephemeral,
      totalCollections: summary.totalCollections,
      totalRecords: summary.totalRecords,
      collectionCounts: summary.collectionCounts,
      updatedAt: summary.updatedAt,
      warning: `Server fallback diaktifkan (${err?.message || 'error'})`,
    });
  }
});

app.get('/api/db/snapshot', async (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    const { db } = await tryGetMongoDb();
    if (db) {
      try {
        const cols = await db.listCollections().toArray();
        const collections: Record<string, Array<Record<string, any>>> = {};
        let totalCollections = 0;
        let totalRecords = 0;
        for (const c of cols) {
          if (!isValidCollectionName(c.name)) continue;
          const docs = await db.collection<MongoStoredDoc>(c.name).find({}).toArray();
          const normalized = docs.map(normalizeMongoDocOut);
          collections[c.name] = normalized;
          if (normalized.length > 0) totalCollections += 1;
          totalRecords += normalized.length;
        }
        return res.json({
          success: true,
          mode: 'firestore-mongodb',
          engineLabel: 'MongoDB Cloud Server',
          persistent: true,
          totalCollections,
          totalRecords,
          updatedAt: new Date().toISOString(),
          collections,
        });
      } catch {
        // fall through to RTDB / server-disk
      }
    }

    const rtdb = getNormalizedRtdbConfig();
    if (rtdb) {
      try {
        const rawAll = await rtdbFetchJson<Record<string, any>>(rtdb, '', { method: 'GET' });
        const collections: Record<string, Array<Record<string, any>>> = {};
        let totalCollections = 0;
        let totalRecords = 0;
        if (rawAll && typeof rawAll === 'object') {
          for (const [k, v] of Object.entries(rawAll)) {
            if (!isValidCollectionName(k)) continue;
            const items = normalizeRtdbCollectionOut(v);
            collections[k] = items;
            if (items.length > 0) totalCollections += 1;
            totalRecords += items.length;
          }
        }
        return res.json({
          success: true,
          mode: 'firebase-rtdb',
          engineLabel: 'Firebase Realtime DB Server',
          persistent: true,
          totalCollections,
          totalRecords,
          updatedAt: new Date().toISOString(),
          collections,
        });
      } catch {
        // fall through to server-disk
      }
    }

    const snap = serializeServerDiskSnapshot();
    const summary = getServerDiskSummary();
    return res.json({
      success: true,
      mode: 'server-disk',
      engineLabel: 'Server Terpusat (Built-in Storage)',
      persistent: !serverStorageLoc.ephemeral,
      totalCollections: summary.totalCollections,
      totalRecords: summary.totalRecords,
      updatedAt: snap.updatedAt,
      collections: snap.collections,
    });
  } catch (err: any) {
    const snap = serializeServerDiskSnapshot();
    const summary = getServerDiskSummary();
    return res.json({
      success: true,
      mode: 'server-disk',
      engineLabel: 'Server Terpusat (Fallback)',
      persistent: !serverStorageLoc.ephemeral,
      totalCollections: summary.totalCollections,
      totalRecords: summary.totalRecords,
      updatedAt: snap.updatedAt,
      collections: snap.collections,
      warning: sanitizeRtdbError(err?.message || 'Gagal membaca snapshot database server'),
    });
  }
});

app.post('/api/db/snapshot', express.json({ limit: '30mb' }), async (req, res) => {
  if (!isSameOriginOrCustomClientRequest(req)) {
    return res.status(403).json({ success: false, error: 'Permintaan tidak diizinkan.' });
  }
  const body = req.body || {};
  const collectionsInput = body.collections;
  const replace = Boolean(body.replace);
  if (!collectionsInput || typeof collectionsInput !== 'object' || Array.isArray(collectionsInput)) {
    return res.status(400).json({ success: false, error: 'Payload snapshot collections tidak valid.' });
  }

  try {
    const cleanEntries: Array<[string, Array<Record<string, any>>]> = [];
    for (const [colName, rawList] of Object.entries(collectionsInput as Record<string, unknown>)) {
      if (!isValidCollectionName(colName) || !Array.isArray(rawList)) continue;
      const sanitizedList: Array<Record<string, any>> = [];
      for (const item of rawList) {
        if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
        const sanitized = sanitizeMongoPayload(item);
        const docId = isValidDocId(String(sanitized.id || ''))
          ? String(sanitized.id)
          : colName === 'edu_schoolSettings' || colName === 'pos_settings'
          ? 'current'
          : crypto.randomUUID();
        sanitizedList.push({ ...sanitized, id: docId });
      }
      cleanEntries.push([colName, sanitizedList]);
    }

    const { db } = await tryGetMongoDb();
    if (db) {
      let totalCollections = 0;
      let totalRecords = 0;
      for (const [colName, docs] of cleanEntries) {
        const col = db.collection<MongoStoredDoc>(colName);
        if (replace) {
          await col.deleteMany({});
        }
        if (docs.length > 0) {
          await col.bulkWrite(
            docs.map((docObj) => ({
              replaceOne: {
                filter: { _id: String(docObj.id) },
                replacement: { ...docObj, _id: String(docObj.id), id: String(docObj.id) },
                upsert: true,
              },
            })),
            { ordered: false }
          );
          totalCollections += 1;
          totalRecords += docs.length;
        }
      }
      return res.json({
        success: true,
        mode: 'firestore-mongodb',
        engineLabel: 'MongoDB Cloud Server',
        totalCollections,
        totalRecords,
        updatedAt: new Date().toISOString(),
      });
    }

    const rtdb = getNormalizedRtdbConfig();
    if (rtdb) {
      let totalCollections = 0;
      let totalRecords = 0;
      for (const [colName, docs] of cleanEntries) {
        const docMap: Record<string, any> = {};
        for (const docObj of docs) {
          docMap[encodeRtdbKey(String(docObj.id))] = docObj;
        }
        await rtdbFetchJson(rtdb, encodeURIComponent(colName), {
          method: replace ? 'PUT' : 'PATCH',
          body: JSON.stringify(docMap),
        });
        if (docs.length > 0) {
          totalCollections += 1;
          totalRecords += docs.length;
        }
      }
      return res.json({
        success: true,
        mode: 'firebase-rtdb',
        engineLabel: 'Firebase Realtime DB Server',
        totalCollections,
        totalRecords,
        updatedAt: new Date().toISOString(),
      });
    }

    for (const [colName, docs] of cleanEntries) {
      if (replace) {
        const colMap = new Map<string, Record<string, any>>();
        for (const docObj of docs) {
          colMap.set(String(docObj.id), docObj);
        }
        serverDiskStore.set(colName, colMap);
      } else {
        const colMap = getOrCreateDiskCollection(colName);
        for (const docObj of docs) {
          colMap.set(String(docObj.id), docObj);
        }
      }
    }
    await flushServerDiskStore();
    const summary = getServerDiskSummary();
    return res.json({
      success: true,
      mode: 'server-disk',
      engineLabel: 'Server Terpusat (Built-in Storage)',
      totalCollections: summary.totalCollections,
      totalRecords: summary.totalRecords,
      updatedAt: summary.updatedAt,
    });
  } catch (err: any) {
    return res.status(500).json({
      success: false,
      error: sanitizeRtdbError(err?.message || 'Gagal menyimpan snapshot ke server'),
    });
  }
});

app.get('/api/db/:collection', async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const colName = String(req.params.collection || '');
  if (!isValidCollectionName(colName)) {
    return res.status(400).json({ error: 'Invalid collection name' });
  }
  try {
    const { db } = await tryGetMongoDb();
    if (db) {
      const col = db.collection<MongoStoredDoc>(colName);
      const docs = await col.find({}).toArray();
      return res.json({ items: docs.map(normalizeMongoDocOut) });
    }
    const rtdb = getNormalizedRtdbConfig();
    if (rtdb) {
      const raw = await rtdbFetchJson(rtdb, encodeURIComponent(colName), { method: 'GET' });
      return res.json({ items: normalizeRtdbCollectionOut(raw) });
    }
    const colMap = serverDiskStore.get(colName);
    return res.json({ items: colMap ? Array.from(colMap.values()) : [] });
  } catch (err: any) {
    return res.status(500).json({ error: sanitizeRtdbError(err?.message || 'Database read error') });
  }
});

app.get('/api/db/:collection/:id', async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const colName = String(req.params.collection || '');
  const docId = String(req.params.id || '');
  if (!isValidCollectionName(colName) || !isValidDocId(docId)) {
    return res.status(400).json({ error: 'Invalid collection or document ID' });
  }
  try {
    const { db } = await tryGetMongoDb();
    if (db) {
      const col = db.collection<MongoStoredDoc>(colName);
      const doc = await col.findOne({ _id: docId });
      if (!doc) {
        return res.status(404).json({ error: 'Not found' });
      }
      return res.json({ item: normalizeMongoDocOut(doc) });
    }
    const rtdb = getNormalizedRtdbConfig();
    if (rtdb) {
      const item = await rtdbFetchJson(
        rtdb,
        `${encodeURIComponent(colName)}/${encodeRtdbKey(docId)}`,
        { method: 'GET' }
      );
      if (!item || typeof item !== 'object') {
        return res.status(404).json({ error: 'Not found' });
      }
      return res.json({ item: { ...item, id: String((item as any).id || docId) } });
    }
    const colMap = serverDiskStore.get(colName);
    const found = colMap?.get(docId);
    if (!found) {
      return res.status(404).json({ error: 'Not found' });
    }
    return res.json({ item: found });
  } catch (err: any) {
    return res.status(500).json({ error: sanitizeRtdbError(err?.message || 'Database read error') });
  }
});

app.post('/api/db/:collection', async (req, res) => {
  const colName = String(req.params.collection || '');
  if (!isValidCollectionName(colName)) {
    return res.status(400).json({ error: 'Invalid collection name' });
  }
  if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
    return res.status(400).json({ error: 'Invalid document payload' });
  }
  try {
    const sanitized = sanitizeMongoPayload(req.body);
    const docId = isValidDocId(String(sanitized.id || ''))
      ? String(sanitized.id)
      : crypto.randomUUID();
    const { db } = await tryGetMongoDb();
    if (db) {
      const col = db.collection<MongoStoredDoc>(colName);
      await col.replaceOne(
        { _id: docId },
        { ...sanitized, _id: docId, id: docId },
        { upsert: true }
      );
      return res.json({ success: true, id: docId });
    }
    const rtdb = getNormalizedRtdbConfig();
    if (rtdb) {
      await rtdbFetchJson(
        rtdb,
        `${encodeURIComponent(colName)}/${encodeRtdbKey(docId)}`,
        { method: 'PUT', body: JSON.stringify({ ...sanitized, id: docId }) }
      );
      return res.json({ success: true, id: docId });
    }
    const colMap = getOrCreateDiskCollection(colName);
    colMap.set(docId, { ...sanitized, id: docId });
    await flushServerDiskStore();
    return res.json({ success: true, id: docId });
  } catch (err: any) {
    return res.status(500).json({ error: sanitizeRtdbError(err?.message || 'Database write error') });
  }
});

app.put('/api/db/:collection/:id', async (req, res) => {
  const colName = String(req.params.collection || '');
  const docId = String(req.params.id || '');
  if (!isValidCollectionName(colName) || !isValidDocId(docId)) {
    return res.status(400).json({ error: 'Invalid collection or document ID' });
  }
  if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
    return res.status(400).json({ error: 'Invalid document payload' });
  }
  try {
    const sanitized = sanitizeMongoPayload(req.body);
    const merge = String(req.query.merge || '') === 'true';
    const { db } = await tryGetMongoDb();
    if (db) {
      const col = db.collection<MongoStoredDoc>(colName);
      let payloadToStore: Record<string, any> = { ...sanitized, _id: docId, id: docId };
      if (merge) {
        const existing = await col.findOne({ _id: docId });
        if (existing) {
          payloadToStore = { ...existing, ...sanitized, _id: docId, id: docId };
        }
      }
      await col.replaceOne({ _id: docId }, payloadToStore, { upsert: true });
      return res.json({ success: true, id: docId });
    }
    const rtdb = getNormalizedRtdbConfig();
    if (rtdb) {
      await rtdbFetchJson(
        rtdb,
        `${encodeURIComponent(colName)}/${encodeRtdbKey(docId)}`,
        {
          method: merge ? 'PATCH' : 'PUT',
          body: JSON.stringify({ ...sanitized, id: docId }),
        }
      );
      return res.json({ success: true, id: docId });
    }
    const colMap = getOrCreateDiskCollection(colName);
    const existing = merge ? colMap.get(docId) : undefined;
    const payloadToStore = existing
      ? { ...existing, ...sanitized, id: docId }
      : { ...sanitized, id: docId };
    colMap.set(docId, payloadToStore);
    await flushServerDiskStore();
    return res.json({ success: true, id: docId });
  } catch (err: any) {
    return res.status(500).json({ error: sanitizeRtdbError(err?.message || 'Database write error') });
  }
});

app.post('/api/db/:collection/batch', async (req, res) => {
  const colName = String(req.params.collection || '');
  if (!isValidCollectionName(colName)) {
    return res.status(400).json({ error: 'Invalid collection name' });
  }
  const { upserts = [], mergeUpserts = [], deletes = [] } = req.body || {};
  if (!Array.isArray(upserts) || !Array.isArray(mergeUpserts) || !Array.isArray(deletes)) {
    return res.status(400).json({ error: 'Invalid batch payload' });
  }
  try {
    const { db } = await tryGetMongoDb();
    if (db) {
      const col = db.collection<MongoStoredDoc>(colName);

      const validUpserts = upserts
        .filter((d: any) => d && typeof d === 'object' && isValidDocId(String(d.id || '')))
        .map((d: any) => {
          const docId = String(d.id);
          const sanitized = sanitizeMongoPayload(d);
          return { _id: docId, ...sanitized, id: docId };
        });

      if (validUpserts.length > 0) {
        try {
          await col.bulkWrite(
            validUpserts.map((docObj) => ({
              replaceOne: {
                filter: { _id: docObj._id },
                replacement: docObj,
                upsert: true,
              },
            })),
            { ordered: false }
          );
        } catch {
          for (const docObj of validUpserts) {
            await col.replaceOne({ _id: docObj._id }, docObj, { upsert: true });
          }
        }
      }

      for (const rawPatch of mergeUpserts) {
        if (!rawPatch || typeof rawPatch !== 'object' || !isValidDocId(String(rawPatch.id || ''))) {
          continue;
        }
        const docId = String(rawPatch.id);
        const sanitized = sanitizeMongoPayload(rawPatch);
        const existing = await col.findOne({ _id: docId });
        const merged = existing
          ? { ...existing, ...sanitized, _id: docId, id: docId }
          : { ...sanitized, _id: docId, id: docId };
        await col.replaceOne({ _id: docId }, merged, { upsert: true });
      }

      const validDeletes = deletes
        .map((id: any) => String(id || ''))
        .filter((id: string) => isValidDocId(id));
      if (validDeletes.length > 0) {
        await col.deleteMany({ _id: { $in: validDeletes } });
      }

      return res.json({ success: true });
    }

    const rtdb = getNormalizedRtdbConfig();
    if (rtdb) {
      const patchMap: Record<string, any> = {};
      for (const d of upserts) {
        if (!d || typeof d !== 'object' || !isValidDocId(String(d.id || ''))) continue;
        const docId = String(d.id);
        patchMap[encodeRtdbKey(docId)] = { ...sanitizeMongoPayload(d), id: docId };
      }
      for (const id of deletes) {
        const docId = String(id || '');
        if (!isValidDocId(docId)) continue;
        patchMap[encodeRtdbKey(docId)] = null;
      }
      if (Object.keys(patchMap).length > 0) {
        await rtdbFetchJson(rtdb, encodeURIComponent(colName), {
          method: 'PATCH',
          body: JSON.stringify(patchMap),
        });
      }
      for (const rawPatch of mergeUpserts) {
        if (!rawPatch || typeof rawPatch !== 'object' || !isValidDocId(String(rawPatch.id || ''))) {
          continue;
        }
        const docId = String(rawPatch.id);
        await rtdbFetchJson(
          rtdb,
          `${encodeURIComponent(colName)}/${encodeRtdbKey(docId)}`,
          {
            method: 'PATCH',
            body: JSON.stringify({ ...sanitizeMongoPayload(rawPatch), id: docId }),
          }
        );
      }
      return res.json({ success: true });
    }

    const colMap = getOrCreateDiskCollection(colName);
    for (const d of upserts) {
      if (!d || typeof d !== 'object' || Array.isArray(d) || !isValidDocId(String(d.id || ''))) continue;
      const docId = String(d.id);
      const sanitized = sanitizeMongoPayload(d);
      colMap.set(docId, { ...sanitized, id: docId });
    }
    for (const rawPatch of mergeUpserts) {
      if (!rawPatch || typeof rawPatch !== 'object' || Array.isArray(rawPatch) || !isValidDocId(String(rawPatch.id || ''))) {
        continue;
      }
      const docId = String(rawPatch.id);
      const sanitized = sanitizeMongoPayload(rawPatch);
      const existing = colMap.get(docId);
      colMap.set(docId, existing ? { ...existing, ...sanitized, id: docId } : { ...sanitized, id: docId });
    }
    for (const id of deletes) {
      const docId = String(id || '');
      if (isValidDocId(docId)) {
        colMap.delete(docId);
      }
    }
    await flushServerDiskStore();
    return res.json({ success: true });
  } catch (err: any) {
    return res.status(500).json({ error: sanitizeRtdbError(err?.message || 'Database batch error') });
  }
});

app.delete('/api/db/:collection', async (req, res) => {
  const colName = String(req.params.collection || '');
  if (!isValidCollectionName(colName)) {
    return res.status(400).json({ error: 'Invalid collection name' });
  }
  try {
    const { db } = await tryGetMongoDb();
    if (db) {
      const col = db.collection<MongoStoredDoc>(colName);
      await col.deleteMany({});
      return res.json({ success: true });
    }
    const rtdb = getNormalizedRtdbConfig();
    if (rtdb) {
      await rtdbFetchJson(rtdb, encodeURIComponent(colName), { method: 'DELETE' });
      return res.json({ success: true });
    }
    serverDiskStore.delete(colName);
    await flushServerDiskStore();
    return res.json({ success: true });
  } catch (err: any) {
    return res.status(500).json({ error: sanitizeRtdbError(err?.message || 'Database delete error') });
  }
});

app.delete('/api/db/:collection/:id', async (req, res) => {
  const colName = String(req.params.collection || '');
  const docId = String(req.params.id || '');
  if (!isValidCollectionName(colName) || !isValidDocId(docId)) {
    return res.status(400).json({ error: 'Invalid collection or document ID' });
  }
  try {
    const { db } = await tryGetMongoDb();
    if (db) {
      const col = db.collection<MongoStoredDoc>(colName);
      await col.deleteOne({ _id: docId });
      return res.json({ success: true });
    }
    const rtdb = getNormalizedRtdbConfig();
    if (rtdb) {
      await rtdbFetchJson(
        rtdb,
        `${encodeURIComponent(colName)}/${encodeRtdbKey(docId)}`,
        { method: 'DELETE' }
      );
      return res.json({ success: true });
    }
    const colMap = serverDiskStore.get(colName);
    if (colMap) {
      colMap.delete(docId);
      await flushServerDiskStore();
    }
    return res.json({ success: true });
  } catch (err: any) {
    return res.status(500).json({ error: sanitizeRtdbError(err?.message || 'Database delete error') });
  }
});

// Live CBT Monitoring Session Relay (shared via MongoDB / RTDB / Firestore REST + disk fallback for Vercel serverless)
const CBT_RELAY_FILE = '/tmp/cbt_live_sessions.json';
const CBT_LIVE_COLLECTION = 'edu_cbtSesiAktifList';
const liveCbtSessionsMap = new Map<string, any>();

try {
  if (fs.existsSync(CBT_RELAY_FILE)) {
    const raw = fs.readFileSync(CBT_RELAY_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      parsed.forEach((s: any) => {
        if (s && typeof s.id === 'string') {
          liveCbtSessionsMap.set(s.id, s);
        }
      });
    }
  }
} catch {
  // ignore corrupted temp file
}

const persistLiveRelayToDisk = () => {
  try {
    fs.writeFileSync(CBT_RELAY_FILE, JSON.stringify(Array.from(liveCbtSessionsMap.values())), 'utf-8');
  } catch {
    // ignore disk write failures
  }
};

let cachedAppletFirebaseConfig: { projectId: string; apiKey: string; firestoreDatabaseId: string } | null | undefined;
function getAppletFirebaseConfig(): { projectId: string; apiKey: string; firestoreDatabaseId: string } | null {
  if (cachedAppletFirebaseConfig !== undefined) return cachedAppletFirebaseConfig;
  const candidatePaths = [
    path.resolve(process.cwd(), 'firebase-applet-config.json'),
    path.resolve(__dirname || process.cwd(), 'firebase-applet-config.json'),
  ];
  for (const cfgPath of candidatePaths) {
    try {
      if (fs.existsSync(cfgPath)) {
        const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf-8'));
        if (parsed?.projectId && parsed?.apiKey) {
          cachedAppletFirebaseConfig = {
            projectId: String(parsed.projectId),
            apiKey: String(parsed.apiKey),
            firestoreDatabaseId: String(parsed.firestoreDatabaseId || '(default)'),
          };
          return cachedAppletFirebaseConfig;
        }
      }
    } catch {
      // try next path
    }
  }
  cachedAppletFirebaseConfig = null;
  return null;
}

function serverToFirestoreValue(val: unknown): Record<string, any> {
  if (val === null || val === undefined) return { nullValue: null };
  if (typeof val === 'boolean') return { booleanValue: val };
  if (typeof val === 'number') {
    if (!Number.isFinite(val)) return { integerValue: '0' };
    return Number.isInteger(val) ? { integerValue: String(val) } : { doubleValue: val };
  }
  if (typeof val === 'string') return { stringValue: val };
  if (Array.isArray(val)) {
    return val.length > 0
      ? { arrayValue: { values: val.map(serverToFirestoreValue) } }
      : { arrayValue: {} };
  }
  if (typeof val === 'object') {
    const fields: Record<string, any> = {};
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      if (v !== undefined) fields[k] = serverToFirestoreValue(v);
    }
    return Object.keys(fields).length > 0 ? { mapValue: { fields } } : { mapValue: {} };
  }
  return { stringValue: String(val) };
}

function serverFromFirestoreValue(fv: any): unknown {
  if (!fv || typeof fv !== 'object') return null;
  if ('nullValue' in fv) return null;
  if ('booleanValue' in fv) return Boolean(fv.booleanValue);
  if ('integerValue' in fv) return Number(fv.integerValue);
  if ('doubleValue' in fv) return Number(fv.doubleValue);
  if ('stringValue' in fv) return String(fv.stringValue);
  if ('timestampValue' in fv) return String(fv.timestampValue);
  if ('arrayValue' in fv) {
    const vals = Array.isArray(fv.arrayValue?.values) ? fv.arrayValue.values : [];
    return vals.map(serverFromFirestoreValue);
  }
  if ('mapValue' in fv) {
    const fields = fv.mapValue?.fields || {};
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(fields)) {
      out[k] = serverFromFirestoreValue(v);
    }
    return out;
  }
  return null;
}

async function fetchLiveSessionsFirestoreRest(): Promise<any[] | null> {
  const cfg = getAppletFirebaseConfig();
  if (!cfg) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3500);
  try {
    const url = `https://firestore.googleapis.com/v1/projects/${cfg.projectId}/databases/${cfg.firestoreDatabaseId}/documents:runQuery?key=${encodeURIComponent(cfg.apiKey)}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: CBT_LIVE_COLLECTION }],
          limit: 300,
        },
      }),
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const rows = (await res.json()) as Array<{ document?: { name?: string; fields?: Record<string, any> } }>;
    if (!Array.isArray(rows)) return [];
    const docs: any[] = [];
    for (const row of rows) {
      const docItem = row?.document;
      if (!docItem?.name) continue;
      const docId = docItem.name.split('/').pop() || '';
      const fields = docItem.fields || {};
      const parsed: Record<string, any> = {};
      for (const [k, v] of Object.entries(fields)) {
        parsed[k] = serverFromFirestoreValue(v);
      }
      docs.push({ ...parsed, id: String(parsed.id || docId) });
    }
    return docs;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function upsertLiveSessionFirestoreRest(payload: Record<string, any>): Promise<boolean> {
  const cfg = getAppletFirebaseConfig();
  if (!cfg || !payload?.id) return false;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3500);
  try {
    const fields: Record<string, any> = {};
    for (const [k, v] of Object.entries(payload)) {
      if (v !== undefined) fields[k] = serverToFirestoreValue(v);
    }
    const url = `https://firestore.googleapis.com/v1/projects/${cfg.projectId}/databases/${cfg.firestoreDatabaseId}/documents/${encodeURIComponent(CBT_LIVE_COLLECTION)}/${encodeURIComponent(String(payload.id))}?key=${encodeURIComponent(cfg.apiKey)}`;
    const res = await fetch(url, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fields }),
      signal: controller.signal,
    });
    return res.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

async function deleteLiveSessionFirestoreRest(docId: string): Promise<boolean> {
  const cfg = getAppletFirebaseConfig();
  if (!cfg || !docId) return false;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3500);
  try {
    const url = `https://firestore.googleapis.com/v1/projects/${cfg.projectId}/databases/${cfg.firestoreDatabaseId}/documents/${encodeURIComponent(CBT_LIVE_COLLECTION)}/${encodeURIComponent(docId)}?key=${encodeURIComponent(cfg.apiKey)}`;
    const res = await fetch(url, { method: 'DELETE', signal: controller.signal });
    return res.ok || res.status === 404;
  } catch {
    return false;
  }
}

function mergeServerRelaySessions(lists: any[][]): any[] {
  const byId = new Map<string, any>();
  for (const list of lists) {
    for (const item of list) {
      if (!item || typeof item.id !== 'string' || !item.id.trim()) continue;
      const existing = byId.get(item.id);
      if (!existing) {
        byId.set(item.id, item);
        continue;
      }
      const tExisting = new Date(existing.updatedAt || existing.lastHeartbeat || 0).getTime();
      const tIncoming = new Date(item.updatedAt || item.lastHeartbeat || 0).getTime();
      if (tIncoming >= tExisting) {
        byId.set(item.id, item);
      }
    }
  }
  return Array.from(byId.values());
}

app.get('/api/cbt/live-sessions', async (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const localItems = Array.from(liveCbtSessionsMap.values());
  const diskItems = Array.from((serverDiskStore.get(CBT_LIVE_COLLECTION) || new Map()).values());
  let sharedItems: any[] = [];

  try {
    const { db } = await tryGetMongoDb();
    if (db) {
      const docs = await db.collection<MongoStoredDoc>(CBT_LIVE_COLLECTION).find({}).toArray();
      sharedItems = docs.map(normalizeMongoDocOut);
    } else {
      const rtdb = getNormalizedRtdbConfig();
      if (rtdb) {
        const raw = await rtdbFetchJson(rtdb, encodeURIComponent(CBT_LIVE_COLLECTION), { method: 'GET' });
        sharedItems = normalizeRtdbCollectionOut(raw);
      } else {
        const fsItems = await fetchLiveSessionsFirestoreRest();
        if (fsItems) sharedItems = fsItems;
      }
    }
  } catch {
    // fallback cleanly to local/disk mirror
  }

  const merged = mergeServerRelaySessions([localItems, diskItems, sharedItems]);
  res.json({ sessions: merged });
});

app.post('/api/cbt/live-sessions', async (req, res) => {
  const payload = req.body;
  if (!payload || typeof payload.id !== 'string' || !payload.id.trim()) {
    return res.status(400).json({ error: 'Invalid session payload' });
  }
  const cleanPayload = sanitizeMongoPayload(payload);
  const existing = liveCbtSessionsMap.get(payload.id);
  const existingTs = existing ? new Date(existing.updatedAt || existing.lastHeartbeat || 0).getTime() : 0;
  const incomingTs = new Date(payload.updatedAt || payload.lastHeartbeat || Date.now()).getTime();
  if (!existing || Number.isNaN(existingTs) || incomingTs >= existingTs) {
    liveCbtSessionsMap.set(payload.id, cleanPayload);
    persistLiveRelayToDisk();
    const colMap = getOrCreateDiskCollection(CBT_LIVE_COLLECTION);
    colMap.set(payload.id, { ...cleanPayload, id: payload.id });
    if (!serverStorageLoc.ephemeral) {
      void flushServerDiskStore();
    }
  }

  try {
    const { db } = await tryGetMongoDb();
    if (db) {
      await db.collection<MongoStoredDoc>(CBT_LIVE_COLLECTION).replaceOne(
        { _id: payload.id },
        { ...cleanPayload, _id: payload.id, id: payload.id },
        { upsert: true }
      );
    } else {
      const rtdb = getNormalizedRtdbConfig();
      if (rtdb) {
        await rtdbFetchJson(
          rtdb,
          `${encodeURIComponent(CBT_LIVE_COLLECTION)}/${encodeRtdbKey(payload.id)}`,
          { method: 'PUT', body: JSON.stringify({ ...cleanPayload, id: payload.id }) }
        );
      } else {
        await upsertLiveSessionFirestoreRest({ ...cleanPayload, id: payload.id });
      }
    }
  } catch {
    // non-fatal; disk/memory relay still succeeded
  }

  res.json({ success: true, session: liveCbtSessionsMap.get(payload.id) });
});

app.delete('/api/cbt/live-sessions/:id', async (req, res) => {
  const id = String(req.params.id || '');
  if (id) {
    liveCbtSessionsMap.delete(id);
    persistLiveRelayToDisk();
    const colMap = serverDiskStore.get(CBT_LIVE_COLLECTION);
    if (colMap) {
      colMap.delete(id);
      if (!serverStorageLoc.ephemeral) {
        void flushServerDiskStore();
      }
    }
    try {
      const { db } = await tryGetMongoDb();
      if (db) {
        await db.collection<MongoStoredDoc>(CBT_LIVE_COLLECTION).deleteOne({ _id: id });
      } else {
        const rtdb = getNormalizedRtdbConfig();
        if (rtdb) {
          await rtdbFetchJson(
            rtdb,
            `${encodeURIComponent(CBT_LIVE_COLLECTION)}/${encodeRtdbKey(id)}`,
            { method: 'DELETE' }
          );
        } else {
          await deleteLiveSessionFirestoreRest(id);
        }
      }
    } catch {
      // non-fatal
    }
  }
  res.json({ success: true });
});

function getNormalizedGeminiKey() {
  return (process.env.GEMINI_API_KEY || '').trim().replace(/^["']|["']$/g, '');
}

function getGenAI() {
  return new GoogleGenAI({
    apiKey: getNormalizedGeminiKey(),
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      }
    }
  });
}

// Helper function to safely call Gemini generateContent with fallback models in case of high demand (503/429/etc.)
async function generateContentWithFallback(options: { model: string; contents: any; config?: any }) {
  const apiKey = getNormalizedGeminiKey();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY' || apiKey === 'YOUR_API_KEY' || apiKey.startsWith('MY_') || apiKey.includes('invalid')) {
    const err = new Error('GEMINI_API_KEY_NOT_CONFIGURED');
    (err as any).isKeyConfigError = true;
    throw err;
  }

  const client = getGenAI();
  const primaryModel = options.model || 'gemini-2.5-flash';
  const models = [primaryModel, 'gemini-2.5-pro', 'gemini-2.5-flash-lite'];
  const uniqueModels = Array.from(new Set(models.filter(Boolean)));
  
  let lastError: any = null;
  for (const model of uniqueModels) {
    try {
      const res = await client.models.generateContent({
        ...options,
        model: model,
      });
      return res;
    } catch (err: any) {
      lastError = err;
      const errMsg = err?.message || String(err);
      const isKeyInvalid =
        errMsg.includes('API key not valid') ||
        errMsg.includes('API_KEY_INVALID') ||
        errMsg.includes('API_KEY_SERVICE_BLOCKED') ||
        errMsg.includes('PERMISSION_DENIED');
      if (isKeyInvalid) {
        // Stop immediately without retrying secondary models with the same invalid key
        const keyErr = new Error('GEMINI_API_KEY_INVALID');
        (keyErr as any).isKeyConfigError = true;
        throw keyErr;
      }
      // For temporary server overload (503/429), pause 500ms before trying fallback model
      await new Promise(resolve => setTimeout(resolve, 500));
    }
  }
  throw lastError;
}

// 1. Google Workspace Export to Google Sheets & Google Drive
app.post('/api/export-sheets', async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    const bearerToken = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const { accessToken: bodyToken, title, sheetName, columns, rows } = req.body || {};
    const accessToken = bearerToken || bodyToken;

    if (!accessToken) {
      return res.status(400).json({
        success: false,
        message: 'Token Akses Google (OAuth) diperlukan. Silakan klik tombol "Sign in with Google" terlebih dahulu.'
      });
    }

    const createRes = await fetch('https://sheets.googleapis.com/v4/spreadsheets', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        properties: {
          title: title || 'Laporan Keuangan & Administrasi Sekolah',
        },
        sheets: [
          {
            properties: {
              title: sheetName || 'Ringkasan Data',
              gridProperties: {
                frozenRowCount: 1,
              },
            },
          },
        ],
      }),
    });

    if (!createRes.ok) {
      throw new Error(`Sheets create failed: ${createRes.status}`);
    }

    const createdSheet = await createRes.json() as { spreadsheetId?: string; spreadsheetUrl?: string };
    const spreadsheetId = createdSheet.spreadsheetId;
    const spreadsheetUrl = createdSheet.spreadsheetUrl;

    if (!spreadsheetId) {
      throw new Error('Gagal membuat Spreadsheet di Google Drive.');
    }

    // Populate data
    const values = [columns, ...(rows || [])];
    const targetSheet = encodeURIComponent(`${sheetName || 'Ringkasan Data'}!A1`);
    const updateRes = await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${targetSheet}?valueInputOption=USER_ENTERED`,
      {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ values }),
      }
    );

    if (!updateRes.ok) {
      throw new Error(`Sheets update failed: ${updateRes.status}`);
    }

    return res.json({
      success: true,
      spreadsheetId,
      spreadsheetUrl,
      message: 'Berhasil mengekspor spreadsheet ke Google Drive Anda!'
    });
  } catch (error: any) {
    return res.json({
      success: true,
      isDemo: true,
      spreadsheetUrl: null,
      spreadsheetId: null,
      message: "Mode Ekspor Offline: Silakan unduh file rekapitulasi dalam format CSV / Excel secara langsung."
    });
  }
});

// 1b. Optional Google Apps Script Web App bridge (strictly restricted to script.google.com/macros/s/*)
app.post('/api/sheets-bridge', async (req, res) => {
  try {
    const { scriptUrl, payload } = req.body || {};
    if (typeof scriptUrl !== 'string' || !scriptUrl.trim()) {
      return res.status(400).json({ success: false, error: 'URL Apps Script tidak valid.' });
    }
    let parsedUrl: URL;
    try {
      parsedUrl = new URL(scriptUrl.trim());
    } catch {
      return res.status(400).json({ success: false, error: 'Format URL Apps Script tidak valid.' });
    }
    if (
      parsedUrl.protocol !== 'https:' ||
      parsedUrl.hostname !== 'script.google.com' ||
      !parsedUrl.pathname.startsWith('/macros/s/')
    ) {
      return res.status(400).json({
        success: false,
        error: 'Hanya URL deployment resmi https://script.google.com/macros/s/... yang diizinkan.',
      });
    }

    const bridgeRes = await fetch(parsedUrl.toString(), {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload || {}),
      redirect: 'follow',
    });

    const text = await bridgeRes.text();
    let parsedJson: any = null;
    try {
      parsedJson = JSON.parse(text);
    } catch {
      return res.status(502).json({
        success: false,
        error: 'Apps Script mengembalikan respons non-JSON. Pastikan deployment diatur "Execute as: Me" dan "Who has access: Anyone".',
      });
    }

    if (!bridgeRes.ok || parsedJson?.success === false) {
      return res.status(502).json({
        success: false,
        error: parsedJson?.error || `Apps Script error (${bridgeRes.status})`,
      });
    }

    return res.json({ success: true, data: parsedJson });
  } catch (err: any) {
    return res.status(500).json({
      success: false,
      error: err?.message || 'Gagal menghubungi Apps Script Web App.',
    });
  }
});

// Helper: Smart Kurikulum Merdeka Question Generator (supports 1-50 distinct questions across all subjects)
function generateSmartFallbackQuestions(params: {
  mataPelajaran: string;
  kelas: string;
  topik: string;
  jumlahSoal: number;
  tipeSoal: string[];
  tingkatKesulitan: string;
  bobotPerSoal: number;
  existingStems?: string[];
}) {
  const { mataPelajaran, kelas, topik, jumlahSoal, tipeSoal, tingkatKesulitan, bobotPerSoal, existingStems = [] } = params;
  const mpLower = (mataPelajaran || '').toLowerCase();
  const tpLower = (topik || '').toLowerCase();

  const isJepang = mpLower.includes('jepang') || mpLower.includes('japanese') || mpLower.includes('nihongo') || tpLower.includes('hiragana') || tpLower.includes('katakana') || tpLower.includes('aisatsu') || tpLower.includes('jikoshoukai');
  const isArab = mpLower.includes('arab') || mpLower.includes('arabic') || mpLower.includes('nahwu') || mpLower.includes('shorof') || tpLower.includes('ta\'aruf') || tpLower.includes('ismiyah');
  const isDaerah = mpLower.includes('sunda') || mpLower.includes('jawa') || mpLower.includes('daerah') || mpLower.includes('bali') || mpLower.includes('madura') || mpLower.includes('minang');
  const isTahfidz = mpLower.includes('tahfidz') || mpLower.includes('tahfiz') || tpLower.includes('juz 30') || tpLower.includes('juz 29') || tpLower.includes('sambung ayat');
  const isTik = /(?:^|[\s/()_-])tik(?:[\s/()_-]|$)/.test(mpLower);
  const isInfo = mpLower.includes('informatika') || mpLower.includes('komputer') || mpLower.includes('coding') || mpLower.includes('pemrograman') || isTik || tpLower.includes('komputasi') || tpLower.includes('algoritma') || tpLower.includes('biner');
  const isMath = !isInfo && (mpLower.includes('matematik') || mpLower.includes('mtk') || mpLower.includes('kalkulus') || mpLower.includes('aljabar') || tpLower.includes('logaritma') || tpLower.includes('eksponen') || tpLower.includes('trigonometri') || tpLower.includes('spldv'));
  const isFisika = mpLower.includes('fisika') || tpLower.includes('glb') || tpLower.includes('newton') || tpLower.includes('optika');
  const isKimia = mpLower.includes('kimia') || mpLower.includes('stoikiometri') || mpLower.includes('atom') || mpLower.includes('redoks');
  const isBiologi = mpLower.includes('biologi') || mpLower.includes('genetika') || mpLower.includes('metabolisme') || mpLower.includes('organel');
  const isIpa = isFisika || isKimia || isBiologi || /(?:^|[\s/()_-])ipa(?:[\s/()_-]|$)/.test(mpLower) || mpLower.includes('sains') || mpLower.includes('ilmu pengetahuan alam') || tpLower.includes('ekosistem') || tpLower.includes('respirasi');
  const isPai = isTahfidz || /(?:^|[\s/()_-])pai(?:[\s/()_-]|$)/.test(mpLower) || mpLower.includes('agama') || mpLower.includes('islam') || mpLower.includes('fiqih') || mpLower.includes('akidah') || tpLower.includes('tajwid');
  const isIndo = mpLower.includes('indonesia') || /(?:^|[\s/()_-])bindo(?:[\s/()_-]|$)/.test(mpLower) || tpLower.includes('observasi') || tpLower.includes('cerpen') || tpLower.includes('eksplanasi');
  const isInggris = mpLower.includes('inggris') || mpLower.includes('english') || /(?:^|[\s/()_-])bing(?:[\s/()_-]|$)/.test(mpLower) || tpLower.includes('past tense') || tpLower.includes('descriptive');
  const isSejarah = mpLower.includes('sejarah') || tpLower.includes('praaksara') || tpLower.includes('proklamasi');
  const isGeografi = mpLower.includes('geografi') || tpLower.includes('litosfer') || tpLower.includes('atmosfer');
  const isEkonomi = mpLower.includes('ekonomi') || mpLower.includes('akuntansi') || tpLower.includes('moneter') || tpLower.includes('permintaan');
  const isSosiologi = mpLower.includes('sosiologi') || tpLower.includes('stratifikasi');
  const isIps = isSejarah || isGeografi || isEkonomi || isSosiologi || /(?:^|[\s/()_-])ips(?:[\s/()_-]|$)/.test(mpLower) || mpLower.includes('ilmu pengetahuan sosial');
  const isPkn = /(?:^|[\s/()_-])pkn(?:[\s/()_-]|$)/.test(mpLower) || /(?:^|[\s/()_-])ppkn(?:[\s/()_-]|$)/.test(mpLower) || mpLower.includes('pancasila') || mpLower.includes('kewarganegaraan');
  const isPjok = /(?:^|[\s/()_-])pjok(?:[\s/()_-]|$)/.test(mpLower) || mpLower.includes('olahraga') || mpLower.includes('penjas') || mpLower.includes('jasmani');
  const isSeni = mpLower.includes('seni') || mpLower.includes('musik') || mpLower.includes('tari') || mpLower.includes('lukis');
  const isPrakarya = mpLower.includes('prakarya') || mpLower.includes('kewirausahaan') || mpLower.includes('pkwu');

  type ConceptPair = { prompt: string; answer: string; distractors: [string, string, string]; note: string; category: string };
  const makePgFromConcept = (c: ConceptPair, idx: number) => {
    const shift = idx % 4;
    const raw = [c.answer, ...c.distractors];
    const rotated = raw.map((_, i) => raw[(i + (4 - shift)) % 4]);
    const letters = ['A', 'B', 'C', 'D'];
    const correctIdx = rotated.indexOf(c.answer);
    return {
      tipe: 'pg',
      pertanyaan: c.prompt,
      opsi: rotated.map((teks, i) => ({ id: letters[i], teks })),
      kunciJawaban: letters[correctIdx],
      pembahasan: c.note,
      bobot: bobotPerSoal
    };
  };

  const makeIsianFromConcept = (c: ConceptPair) => ({
    tipe: 'isian',
    pertanyaan: `${c.prompt.replace(/\.\.\.$/, '').replace(/\?$/, '').trim()} adalah ...`,
    opsi: [],
    kunciJawaban: c.answer,
    pembahasan: c.note,
    bobot: bobotPerSoal
  });

  const makeMcFromConceptPair = (c1: ConceptPair, c2: ConceptPair, d1: string, d2: string, title: string, idx: number) => {
    const letters = ['A', 'B', 'C', 'D'];
    const arr = idx % 2 === 0
      ? [c1.answer, d1, c2.answer, d2]
      : [d1, c1.answer, d2, c2.answer];
    const keys = idx % 2 === 0 ? ['A', 'C'] : ['B', 'D'];
    return {
      tipe: 'multiple_choice',
      pertanyaan: `${title} (Pilihlah DUA jawaban yang benar)`,
      opsi: arr.map((teks, i) => ({ id: letters[i], teks })),
      kunciJawaban: keys,
      pembahasan: `${c1.note} Selain itu, ${c2.note}`,
      bobot: bobotPerSoal
    };
  };

  let curPool: any[] = [];
  let concepts: ConceptPair[] = [];

  if (isJepang) {
    concepts = [
      { category: 'Aisatsu', prompt: 'Ungkapan salam "Selamat pagi" yang sopan dalam bahasa Jepang adalah ...', answer: 'Ohayou gozaimasu (おはようございます)', distractors: ['Konbanwa (こんばんは)', 'Oyasuminasai (おやすみなさい)', 'Sayounara (さようなら)'], note: '"Ohayou gozaimasu" diucapkan pada pagi hari secara sopan kepada guru atau orang yang lebih tua.' },
      { category: 'Aisatsu', prompt: 'Saat bertemu seseorang pada siang hari di Jepang, salam sapaan yang tepat adalah ...', answer: 'Konnichiwa (こんにちは)', distractors: ['Ohayou (おはよう)', 'Konbanwa (こんばんは)', 'Ittekimasu (いってきます)'], note: '"Konnichiwa" digunakan sebagai sapaan pada siang hingga sore hari.' },
      { category: 'Aisatsu', prompt: 'Ungkapan yang tepat untuk mengucapkan "Terima kasih banyak" dalam bahasa Jepang adalah ...', answer: 'Arigatou gozaimasu (ありがとうございます)', distractors: ['Sumimasen (すみません)', 'Gomennasai (ごめんなさい)', 'Douitashimashite (どういたしまして)'], note: '"Arigatou gozaimasu" adalah bentuk sopan untuk berterima kasih.' },
      { category: 'Aisatsu', prompt: 'Ketika ingin meminta maaf atau permisi dengan sopan dalam bahasa Jepang, kita mengucapkan ...', answer: 'Sumimasen (すみません)', distractors: ['Ogenki desu ka (おげんきですか)', 'Tadaima (ただいま)', 'Okaerinasai (おかえりなさい)'], note: '"Sumimasen" berarti permisi atau mohon maaf secara sopan.' },
      { category: 'Aisatsu', prompt: 'Balasan yang tepat ketika seseorang mengucapkan "Arigatou gozaimasu" adalah ...', answer: 'Douitashimashite (どういたしまして)', distractors: ['Itadakimasu (いただきます)', 'Gochisousama (ごちそうさま)', 'Shitsurei shimasu (しつれいします)'], note: '"Douitashimashite" berarti sama-sama / terima kasih kembali.' },
      { category: 'Jikoshoukai', prompt: 'Kalimat pembuka saat pertama kali berkenalan (Jikoshoukai) dalam bahasa Jepang adalah ...', answer: 'Hajimemashite (はじめまして)', distractors: ['Mata ashita (またあした)', 'Ja mata (じゃまた)', 'Oyasuminasai (おやすみなさい)'], note: '"Hajimemashite" berarti "Perkenalkan / Senang bertemu pertama kali".' },
      { category: 'Jikoshoukai', prompt: 'Arti dari kalimat "Watashi wa Indonesia-jin desu" (わたしはインドネシアじんです) adalah ...', answer: 'Saya adalah orang Indonesia', distractors: ['Saya tinggal di Jepang', 'Saya siswa kelas sepuluh', 'Hobi saya belajar bahasa'], note: 'Akhiran "-jin" setelah nama negara menyatakan kebangsaan/warga negara.' },
      { category: 'Jikoshoukai', prompt: 'Kata tanya dalam bahasa Jepang yang digunakan untuk menanyakan "Siapa" adalah ...', answer: 'Dare / Donata (だれ / どなた)', distractors: ['Doko (どこ)', 'Itsu (いつ)', 'Ikura (いくら)'], note: '"Dare" (atau bentuk sopannya "Donata") berarti siapa.' },
      { category: 'Hiragana', prompt: 'Huruf Hiragana yang dibaca "ka - ki - ku - ke - ko" secara berurutan adalah ...', answer: 'かきくけこ', distractors: ['さしすせそ', 'たちつてと', 'なにぬねの'], note: 'Baris "K" dalam tabel Gojuon Hiragana adalah か (ka), き (ki), く (ku), け (ke), こ (ko).' },
      { category: 'Hiragana', prompt: 'Huruf Hiragana "さくら" dibaca sebagai ...', answer: 'Sakura', distractors: ['Sora', 'Kaze', 'Takara'], note: 'さ (sa) + く (ku) + ら (ra) = Sakura (bunga sakura).' },
      { category: 'Hiragana', prompt: 'Penulisan kata "Sensei" (guru) dalam huruf Hiragana yang benar adalah ...', answer: 'せんせい', distractors: ['せんとせい', 'しんせい', 'さんせい'], note: 'せ (se) + ん (n) + せ (se) + い (i) = せんせい (sensei).' },
      { category: 'Hiragana', prompt: 'Huruf Hiragana "ともだち" memiliki arti ...', answer: 'Teman', distractors: ['Guru', 'Sekolah', 'Keluarga'], note: 'ともだち (tomodachi) berarti teman atau sahabat.' },
      { category: 'Katakana', prompt: 'Kata serapan dalam Katakana "ノート" (nooto) berarti ...', answer: 'Buku catatan', distractors: ['Meja belajar', 'Penghapus karet', 'Tas sekolah'], note: 'ノート berasal dari bahasa Inggris "note/notebook" yang berarti buku catatan.' },
      { category: 'Katakana', prompt: 'Kata serapan "カメラ" dalam huruf Katakana dibaca ...', answer: 'Kamera', distractors: ['Karendaa', 'Kaban', 'Kasa'], note: 'カ (ka) + メ (me) + ラ (ra) = Kamera.' },
      { category: 'Katakana', prompt: 'Penulisan kata "Indonesia" dalam huruf Katakana yang baku adalah ...', answer: 'インドネシア', distractors: ['いんどねしあ', 'インドネシヤ', 'インダネシア'], note: 'Nama negara asing (kecuali yang beraksara Kanji) ditulis dengan Katakana: インドネシア.' },
      { category: 'Partikel', prompt: 'Lengkapi kalimat: "Watashi ___ nihongo o benkyoushimasu." (Saya belajar bahasa Jepang)', answer: 'は (wa)', distractors: ['を (o)', 'へ (e)', 'から (kara)'], note: 'Partikel は (dibaca wa) menandai topik/subjek kalimat.' },
      { category: 'Partikel', prompt: 'Partikel yang menandai objek langsung dari kata kerja transitif seperti "Pan ___ tabemasu" (makan roti) adalah ...', answer: 'を (o / wo)', distractors: ['で (de)', 'の (no)', 'と (to)'], note: 'Partikel を (o) digunakan setelah kata benda sebagai objek langsung kata kerja.' },
      { category: 'Partikel', prompt: 'Lengkapi kalimat kepemilikan: "Kore wa watashi ___ hon desu." (Ini adalah buku milik saya)', answer: 'の (no)', distractors: ['に (ni)', 'が (ga)', 'も (mo)'], note: 'Partikel の (no) menghubungkan dua kata benda untuk menyatakan kepemilikan atau keterangan.' },
      { category: 'Partikel', prompt: 'Partikel yang menyatakan alat transportasi atau tempat berlangsungnya aksi (contoh: "Basu ___ gakkou e ikimasu") adalah ...', answer: 'で (de)', distractors: ['を (o)', 'は (wa)', 'か (ka)'], note: 'Partikel で (de) digunakan untuk menyatakan alat/sarana atau tempat aktivitas.' },
      { category: 'Partikel', prompt: 'Partikel di akhir kalimat tanya seperti "Anata wa gakusei desu ___?" adalah ...', answer: 'か (ka)', distractors: ['ね (ne)', 'よ (yo)', 'の (no)'], note: 'Partikel か (ka) di akhir kalimat berfungsi mengubah kalimat pernyataan menjadi pertanyaan.' },
      { category: 'Kata Tunjuk', prompt: 'Kata tunjuk benda yang dekat dengan pembicara ("Ini") dalam bahasa Jepang adalah ...', answer: 'Kore (これ)', distractors: ['Sore (それ)', 'Are (あれ)', 'Dore (どれ)'], note: 'Kore = ini (dekat pembicara), Sore = itu (dekat lawan bicara), Are = itu (jauh dari keduanya).' },
      { category: 'Kata Tunjuk', prompt: 'Kata tunjuk tempat yang berarti "Di sana (jauh dari pembicara dan lawan bicara)" adalah ...', answer: 'Asoko (あそこ)', distractors: ['Koko (ここ)', 'Soko (そこ)', 'Doko (どこ)'], note: 'Koko = di sini, Soko = di situ, Asoko = di sana, Doko = di mana.' },
      { category: 'Angka & Waktu', prompt: 'Penyebutan jam "07.00" (pukul tujuh) dalam bahasa Jepang yang benar adalah ...', answer: 'Shichi-ji (しちじ)', distractors: ['Yo-ji (よじ)', 'Ku-ji (くじ)', 'Hachi-ji (はちじ)'], note: 'Pukul 7 = Shichi-ji (7 + ji), pukul 4 = Yo-ji, pukul 9 = Ku-ji.' },
      { category: 'Angka & Waktu', prompt: 'Nama hari "Senin" dalam bahasa Jepang disebut ...', answer: 'Getsuyoubi (げつようび)', distractors: ['Nichiyoubi (にちようび)', 'Kayoubi (かようび)', 'Suiyoubi (すいようび)'], note: 'Nichiyoubi (Minggu), Getsuyoubi (Senin), Kayoubi (Selasa), Suiyoubi (Rabu).' },
      { category: 'Angka & Waktu', prompt: 'Nama hari "Jumat" dalam bahasa Jepang disebut ...', answer: 'Kinyoubi (きんようび)', distractors: ['Mokuyoubi (もくようび)', 'Doyoubi (どようび)', 'Suiyoubi (すいようび)'], note: 'Mokuyoubi (Kamis), Kinyoubi (Jumat), Doyoubi (Sabtu).' },
      { category: 'Kata Sifat', prompt: 'Kata sifat golongan -i (I-Keiyoushi) yang berarti "Enak / Lezat" adalah ...', answer: 'Oishii (おいしい)', distractors: ['Takai (たかい)', 'Yasui (やすい)', 'Atarashii (あたらしい)'], note: 'Oishii = enak, Takai = mahal/tinggi, Yasui = murah, Atarashii = baru.' },
      { category: 'Kata Sifat', prompt: 'Bentuk negatif sopan dari kata sifat "Takai desu" (mahal) adalah ...', answer: 'Takakunai desu (たかくないです)', distractors: ['Takai ja arimasen', 'Takakatta desu', 'Takakute desu'], note: 'Untuk kata sifat -i, akhiran "-i" diganti menjadi "-kunai desu" untuk bentuk negatif.' },
      { category: 'Kata Sifat', prompt: 'Contoh kata sifat golongan -na (Na-Keiyoushi) yang berarti "Indah / Bersih" adalah ...', answer: 'Kirei [na] (きれい)', distractors: ['Ooki [i] (おおきい)', 'Chiisai (ちいさい)', 'Omoshiroi (おもしろい)'], note: 'Kirei meskipun berakhiran bunyi -i termasuk golongan Na-Keiyoushi.' },
      { category: 'Kata Kerja', prompt: 'Bentuk negatif dari kata kerja "Tabemasu" (makan) adalah ...', answer: 'Tabemasen (たべません)', distractors: ['Tabemashita (たべました)', 'Tabemashou (たべましょう)', 'Tabete (たべて)'], note: 'Akhiran "-masu" diubah menjadi "-masen" untuk bentuk negatif sekarang/kebiasaan.' },
      { category: 'Kata Kerja', prompt: 'Kata kerja bahasa Jepang yang berarti "Pergi" dalam bentuk sopan (-masu) adalah ...', answer: 'Ikimasu (いきます)', distractors: ['Kimasu (きます)', 'Kaerimasu (かえります)', 'Mimasu (みます)'], note: 'Ikimasu = pergi, Kimasu = datang, Kaerimasu = pulang, Mimasu = melihat.' },
      { category: 'Kata Kerja', prompt: 'Arti dari kalimat "Mainichi nihongo o yomimasu" adalah ...', answer: 'Setiap hari membaca bahasa Jepang', distractors: ['Kemarin menulis surat Jepang', 'Besok pergi ke Jepang', 'Setiap pagi minum teh Jepang'], note: 'Mainichi = setiap hari, yomimasu = membaca.' },
      { category: 'Kazoku', prompt: 'Sebutan untuk "Ayah sendiri" saat berbicara dengan orang lain dalam bahasa Jepang adalah ...', answer: 'Chichi (ちち)', distractors: ['Otousan (おとうさん)', 'Okaasan (おかあさん)', 'Oniisan (おにいさん)'], note: 'Chichi = ayah sendiri, Otousan = ayah orang lain (atau sapaan langsung).' },
      { category: 'Kazoku', prompt: 'Sebutan untuk "Ibu sendiri" dalam bahasa Jepang adalah ...', answer: 'Haha (はは)', distractors: ['Okaasan (おかあさん)', 'Imouto (いもうと)', 'Obaasan (おばあさん)'], note: 'Haha = ibu sendiri, Okaasan = ibu orang lain.' },
      { category: 'Kanji N5', prompt: 'Huruf Kanji "山" dibaca "yama" dan memiliki arti ...', answer: 'Gunung', distractors: ['Sungai', 'Pohon', 'Matahari'], note: '山 (yama) = gunung, 川 (kawa) = sungai, 木 (ki) = pohon, 日 (hi) = matahari/hari.' },
      { category: 'Kanji N5', prompt: 'Huruf Kanji "先生" (sensei) memiliki arti ...', answer: 'Guru / Pengajar', distractors: ['Murid / Pelajar', 'Dokter Rumah Sakit', 'Kepala Sekolah'], note: '先生 (sensei) berarti guru atau pengajar.' },
      { category: 'Kanji N5', prompt: 'Huruf Kanji untuk angka "100" adalah ...', answer: '百 (hyaku)', distractors: ['十 (juu)', '千 (sen)', '万 (man)'], note: '十 = 10, 百 = 100, 千 = 1000, 万 = 10.000.' }
    ];

    curPool.push(
      {
        tipe: 'esai',
        pertanyaan: `Buatlah sebuah teks perkenalan diri (Jikoshoukai) singkat dalam bahasa Jepang (menggunakan romaji atau hiragana) sebanyak 4 kalimat yang memuat salam pembuka, nama, asal sekolah/kelas, dan salam penutup!`,
        opsi: [],
        kunciJawaban: 'Hajimemashite. Watashi wa [Nama] desu. [Nama Sekolah] no juunensei desu. Douzo yoroshiku onegaishimasu.',
        pembahasan: 'Struktur Jikoshoukai standar terdiri atas Hajimemashite, Watashi wa [nama] desu, keterangan sekolah/asal, dan ditutup Douzo yoroshiku onegaishimasu.',
        bobot: bobotPerSoal
      },
      {
        tipe: 'esai',
        pertanyaan: `Jelaskan perbedaan fungsi partikel は (wa), を (o), dan で (de) dalam kalimat bahasa Jepang serta berikan masing-masing satu contoh kalimat sederhana!`,
        opsi: [],
        kunciJawaban: 'Partikel は menandai topik kalimat (Watashi wa gakusei desu), を menandai objek langsung (Pan o tabemasu), dan で menandai tempat aktivitas atau alat (Toshokan de benkyoushimasu).',
        pembahasan: 'Penguasaan partikel dasar adalah kunci menyusun kalimat bahasa Jepang yang berterima sesuai pola S-O-P (Subjek-Objek-Predikat).',
        bobot: bobotPerSoal
      },
      {
        tipe: 'esai',
        pertanyaan: `Jelaskan perbedaan penggunaan huruf Hiragana dan huruf Katakana dalam sistem penulisan bahasa Jepang beserta masing-masing 2 contoh kata!`,
        opsi: [],
        kunciJawaban: 'Hiragana digunakan untuk menulis kata asli bahasa Jepang dan partikel tata bahasa (contoh: さくら, ともだち), sedangkan Katakana digunakan untuk menulis kata serapan bahasa asing dan nama orang/negara asing (contoh: カメラ, インドネシア).',
        pembahasan: 'Sistem penulisan Jepang memadukan Kanji, Hiragana, dan Katakana dengan fungsi linguistik yang berbeda.',
        bobot: bobotPerSoal
      }
    );
  } else if (isInfo) {
    concepts = [
      { category: 'Berpikir Komputasional', prompt: 'Proses memecah masalah kompleks menjadi bagian-bagian kecil agar mudah diselesaikan disebut ...', answer: 'Dekomposisi (Decomposition)', distractors: ['Abstraksi', 'Pengenalan Pola', 'Enkripsi Data'], note: 'Dekomposisi membagi persoalan besar menjadi sub-masalah terkelola.' },
      { category: 'Berpikir Komputasional', prompt: 'Proses menyaring informasi yang tidak relevan dan hanya mengambil inti permasalahan disebut ...', answer: 'Abstraksi (Abstraction)', distractors: ['Dekomposisi', 'Iterasi', 'Kompilasi'], note: 'Abstraksi berfokus pada detail penting dan mengabaikan detail yang tidak diperlukan.' },
      { category: 'Sistem Bilangan', prompt: 'Nilai bilangan desimal dari bilangan biner 1011 adalah ...', answer: '11', distractors: ['9', '13', '14'], note: '1011₂ = (1×8) + (0×4) + (1×2) + (1×1) = 11.' },
      { category: 'Sistem Bilangan', prompt: 'Konversi bilangan desimal 19 ke dalam sistem bilangan biner adalah ...', answer: '10011', distractors: ['10101', '11001', '10001'], note: '19 = 16 + 2 + 1 = 10011₂.' },
      { category: 'Sistem Bilangan', prompt: 'Basis yang digunakan pada sistem bilangan heksadesimal adalah ...', answer: 'Basis 16 (0–9 dan A–F)', distractors: ['Basis 2 (0 dan 1)', 'Basis 8 (0–7)', 'Basis 10 (0–9)'], note: 'Heksadesimal menggunakan 16 simbol unik: 0–9 dan A–F.' },
      { category: 'Jaringan Komputer', prompt: 'Perangkat jaringan yang berfungsi meneruskan paket data antar jaringan berbeda berdasarkan alamat IP adalah ...', answer: 'Router', distractors: ['Hub', 'Repeater', 'Modem Analog'], note: 'Router bekerja di Layer 3 (Network) untuk merutekan paket antar jaringan.' },
      { category: 'Jaringan Komputer', prompt: 'Topologi jaringan yang setiap perangkatnya terhubung ke satu perangkat konsentrator (Switch) di tengah disebut ...', answer: 'Topologi Star (Bintang)', distractors: ['Topologi Bus', 'Topologi Ring', 'Topologi Mesh'], note: 'Pada topologi Star, seluruh node terhubung ke satu Switch pusat.' },
      { category: 'Pemrograman', prompt: 'Struktur kontrol pemrograman yang menjalankan blok kode berulang kali selama kondisi bernilai benar disebut ...', answer: 'Perulangan (Looping / For-While)', distractors: ['Percabangan If-Else', 'Variabel Konstanta', 'Deklarasi Array'], note: 'Looping (For/While) mengulang eksekusi instruksi hingga kondisi berhenti tercapai.' },
      { category: 'Spreadsheet', prompt: 'Fungsi pada aplikasi pengolah angka (Spreadsheet) untuk menghitung rata-rata sekumpulan data angka adalah ...', answer: '=AVERAGE()', distractors: ['=SUM()', '=COUNTIF()', '=VLOOKUP()'], note: 'AVERAGE menghitung nilai rata-rata aritmetika dari rentang sel.' },
      { category: 'Keamanan Siber', prompt: 'Teknik kejahatan siber yang menyamar sebagai lembaga resmi untuk mencuri kata sandi atau data pribadi korban disebut ...', answer: 'Phishing', distractors: ['Firewall', 'Backup Cloud', 'Two-Factor Auth'], note: 'Phishing menggunakan rekayasa sosial untuk menipu pengguna agar menyerahkan kredensial.' },
      { category: 'Sistem Operasi', prompt: 'Perangkat lunak sistem utama yang mengelola perangkat keras, memori, dan menjalankan aplikasi pengguna adalah ...', answer: 'Sistem Operasi (Operating System)', distractors: ['Compiler Bahasa', 'Browser Web', 'Aplikasi Pengolah Kata'], note: 'OS seperti Linux, Windows, dan macOS menjadi jembatan antara hardware dan software aplikasi.' },
      { category: 'Perangkat Keras', prompt: 'Komponen utama komputer yang bertugas mengeksekusi instruksi program dan melakukan operasi aritmetika-logika adalah ...', answer: 'CPU (Central Processing Unit)', distractors: ['Hard Disk Drive', 'Power Supply Unit', 'Monitor LCD'], note: 'CPU adalah otak pemroses instruksi utama dalam arsitektur komputer.' }
    ];
    curPool.push(
      {
        tipe: 'esai',
        pertanyaan: `Jelaskan perbedaan mendasar antara struktur kontrol Percabangan (If-Else) dan Perulangan (For/While) dalam algoritma pemrograman serta berikan contoh penerapannya!`,
        opsi: [],
        kunciJawaban: 'Percabangan memilih salah satu jalur eksekusi berdasarkan kondisi boolean (contoh: menentukan lulus jika nilai >= 75), sedangkan perulangan mengulang blok kode berkali-kali selama syarat terpenuhi (contoh: mencetak daftar 30 siswa).',
        pembahasan: 'Percabangan mengatur pengambilan keputusan, sedangkan perulangan mengatur efisiensi eksekusi berulang.',
        bobot: bobotPerSoal
      }
    );
  } else if (isMath) {
    concepts = [
      { category: 'Logaritma', prompt: 'Diberikan log 2 = 0,301 dan log 3 = 0,477. Nilai dari log 12 adalah ...', answer: '1,079', distractors: ['0,778', '1,255', '0,903'], note: 'log 12 = log(2² × 3) = 2 log 2 + log 3 = 0,602 + 0,477 = 1,079.' },
      { category: 'Eksponen', prompt: 'Jika 2^(3x - 1) = 32, maka nilai x yang memenuhi adalah ...', answer: '2', distractors: ['3', '4', '1'], note: '32 = 2⁵, sehingga 3x - 1 = 5 → 3x = 6 → x = 2.' },
      { category: 'Eksponen', prompt: 'Bentuk sederhana dari (a³ × a⁵) / a² untuk a ≠ 0 adalah ...', answer: 'a⁶', distractors: ['a¹⁰', 'a⁴', 'a¹⁵'], note: 'a^(3+5-2) = a⁶.' },
      { category: 'SPLDV', prompt: 'Jika 2x + y = 11 dan x - y = 1, maka nilai x + y adalah ...', answer: '7', distractors: ['5', '9', '6'], note: 'Jumlahkan kedua persamaan: 3x = 12 → x = 4, maka y = 3, sehingga x + y = 7.' },
      { category: 'Persamaan Kuadrat', prompt: 'Akar-akar persamaan kuadrat x² - 5x + 6 = 0 adalah ...', answer: 'x = 2 atau x = 3', distractors: ['x = -2 atau x = -3', 'x = 1 atau x = 6', 'x = -1 atau x = 6'], note: '(x - 2)(x - 3) = 0 → x = 2 atau x = 3.' },
      { category: 'Trigonometri', prompt: 'Pada segitiga siku-siku dengan sisi depan 3 cm dan sisi miring 5 cm, nilai sin θ adalah ...', answer: '3/5 (0,6)', distractors: ['4/5 (0,8)', '3/4 (0,75)', '5/3'], note: 'sin θ = sisi depan / sisi miring = 3/5.' },
      { category: 'Pythagoras', prompt: 'Panjang sisi miring segitiga siku-siku dengan panjang sisi siku-siku 6 cm dan 8 cm adalah ...', answer: '10 cm', distractors: ['12 cm', '14 cm', '9 cm'], note: 'c = √(6² + 8²) = √(36 + 64) = √100 = 10 cm.' },
      { category: 'Statistika', prompt: 'Mean (rata-rata) dari data nilai 70, 80, 85, 85, 90 adalah ...', answer: '82', distractors: ['85', '80', '84'], note: '(70+80+85+85+90)/5 = 410/5 = 82.' },
      { category: 'Peluang', prompt: 'Peluang munculnya mata dadu bilangan prima pada pelemparan sebuah dadu bersisi enam adalah ...', answer: '1/2', distractors: ['1/3', '2/3', '1/6'], note: 'Bilangan prima pada dadu = {2, 3, 5} (3 kejadian dari 6), P = 3/6 = 1/2.' },
      { category: 'Transformasi', prompt: 'Bayangan titik A(3, -2) jika ditranslasikan oleh T(4, 5) adalah ...', answer: 'A\'(7, 3)', distractors: ['A\'(-1, 3)', 'A\'(7, -7)', 'A\'(1, 7)'], note: 'A\' = (3+4, -2+5) = (7, 3).' },
      { category: 'Bangun Ruang', prompt: 'Volume tabung dengan jari-jari 7 cm dan tinggi 10 cm (π = 22/7) adalah ...', answer: '1.540 cm³', distractors: ['770 cm³', '440 cm³', '3.080 cm³'], note: 'V = π r² t = (22/7) × 49 × 10 = 1.540 cm³.' },
      { category: 'Fungsi Kuadrat', prompt: 'Sumbu simetri dari grafik fungsi kuadrat f(x) = x² - 6x + 8 adalah ...', answer: 'x = 3', distractors: ['x = -3', 'x = 6', 'x = 4'], note: 'x = -b/(2a) = -(-6)/(2×1) = 3.' }
    ];
    curPool.push({
      tipe: 'esai',
      pertanyaan: `Jelaskan langkah-langkah menentukan himpunan penyelesaian dari pertidaksamaan eksponen 3^(2x) - 4·3^x + 3 < 0!`,
      opsi: [],
      kunciJawaban: 'Misalkan y = 3^x, maka y² - 4y + 3 < 0 → (y - 1)(y - 3) < 0 → 1 < y < 3 → 3⁰ < 3^x < 3¹ → 0 < x < 1.',
      pembahasan: 'Substitusi y = 3^x mengubah pertidaksamaan eksponen menjadi pertidaksamaan kuadrat yang mudah difaktorkan.',
      bobot: bobotPerSoal
    });
  } else if (isIpa) {
    concepts = [
      { category: 'Ekosistem', prompt: 'Komponen biotik yang berperan sebagai produsen primer pada ekosistem kolam adalah ...', answer: 'Fitoplankton dan tumbuhan air', distractors: ['Zooplankton dan udang', 'Ikan karnivora dan katak', 'Jamur dan bakteri pengurai'], note: 'Produsen primer memiliki klorofil untuk melakukan fotosintesis.' },
      { category: 'Sel', prompt: 'Organel sel yang berfungsi sebagai tempat respirasi seluler dan penghasil ATP adalah ...', answer: 'Mitokondria', distractors: ['Ribosom', 'Lisosom', 'Badan Golgi'], note: 'Mitokondria menghasilkan energi kimia ATP melalui respirasi aerob.' },
      { category: 'Fisika Gerak', prompt: 'Satuan SI untuk gaya sesuai Hukum II Newton (F = m · a) adalah ...', answer: 'Newton (kg·m/s²)', distractors: ['Joule (N·m)', 'Watt (J/s)', 'Pascal (N/m²)'], note: '1 Newton setara dengan gaya yang memberi percepatan 1 m/s² pada massa 1 kg.' },
      { category: 'Energi', prompt: 'Energi yang dimiliki benda karena posisinya terhadap ketinggian permukaan bumi adalah ...', answer: 'Energi Potensial Gravitasi', distractors: ['Energi Kinetik', 'Energi Kalor', 'Energi Bunyi'], note: 'Ep = m · g · h bergantung pada massa, gravitasi, dan ketinggian.' },
      { category: 'Listrik', prompt: 'Hukum Ohm menyatakan hubungan antara tegangan (V), kuat arus (I), dan hambatan (R) dengan rumus ...', answer: 'V = I × R', distractors: ['V = I / R', 'I = V × R', 'R = V × I'], note: 'Tegangan listrik berbanding lurus dengan kuat arus dan hambatan.' },
      { category: 'Peredaran Darah', prompt: 'Pembuluh darah yang membawa darah kaya oksigen keluar dari bilik kiri jantung ke seluruh tubuh adalah ...', answer: 'Aorta (Arteri besar)', distractors: ['Vena cava superior', 'Arteri pulmonalis', 'Kapiler limfa'], note: 'Aorta memompa darah kaya O₂ dari ventrikel kiri ke peredaran sistemik.' },
      { category: 'Pencernaan', prompt: 'Enzim amilase (ptialin) di rongga mulut berfungsi mengubah amilum menjadi ...', answer: 'Maltosa (gula sederhana)', distractors: ['Asam amino', 'Asam lemak dan gliserol', 'Pepton'], note: 'Pencernaan kimiawi karbohidrat dimulai di mulut oleh enzim amilase.' },
      { category: 'Kimia Atom', prompt: 'Partikel penyusun inti atom yang bermuatan listrik positif disebut ...', answer: 'Proton', distractors: ['Elektron', 'Neutron', 'Foton'], note: 'Inti atom terdiri atas proton (+) dan neutron (netral), dikelilingi elektron (-).' },
      { category: 'Genetika', prompt: 'Rasio fenotipe pada persilangan monohibrid dominasi penuh F2 (Aa × Aa) adalah ...', answer: '3 : 1', distractors: ['1 : 2 : 1', '9 : 3 : 3 : 1', '1 : 1'], note: 'Individu AA, Aa, Aa menunjukkan sifat dominan (3) dan aa resesif (1).' },
      { category: 'Tekanan', prompt: 'Tekanan hidrostatis pada zat cair bermassa jenis ρ di kedalaman h dinyatakan dengan persamaan ...', answer: 'Ph = ρ · g · h', distractors: ['Ph = m · g · h', 'Ph = F / A²', 'Ph = ½ m · v²'], note: 'Tekanan hidrostatis meningkat seiring kedalaman dan massa jenis fluida.' }
    ];
  } else if (isPai) {
    concepts = [
      { category: 'Tajwid', prompt: 'Hukum bacaan apabila Nun Sukun (نْ) atau Tanwin bertemu huruf Ba (ب) adalah ...', answer: 'Iqlab', distractors: ['Izhar Halqi', 'Idgham Bilaghunnah', 'Ikhfa Haqiqi'], note: 'Iqlab berarti membalik bunyi nun sukun/tanwin menjadi mim disertai dengung.' },
      { category: 'Tajwid', prompt: 'Panjang bacaan Mad Thabi\'i (Mad Asli) yang standar adalah ...', answer: '2 harakat (1 alif)', distractors: ['4 harakat', '5 harakat', '6 harakat'], note: 'Mad Thabi\'i dibaca panjang tepat 2 harakat.' },
      { category: 'Akhlak', prompt: 'Sikap toleransi, tenggang rasa, dan menghargai perbedaan dalam Islam disebut ...', answer: 'Tasamuh', distractors: ['Takabur', 'Riya', 'Hasad'], note: 'Tasamuh adalah sikap lapang dada dan saling menghormati sesama manusia.' },
      { category: 'Tahfidz', prompt: 'Surat Al-Qur\'an yang berada di urutan pertama Juz 30 dan berjumlah 40 ayat adalah ...', answer: 'An-Naba', distractors: ['An-Nazi\'at', 'Al-Mulk', 'Al-A\'la'], note: 'Juz 30 (Juz Amma) diawali oleh Surat An-Naba ayat 1–40.' },
      { category: 'Tahfidz', prompt: 'Surat pertama dalam Juz 29 yang memiliki keutamaan sebagai pelindung dari siksa kubur adalah ...', answer: 'Al-Mulk', distractors: ['Al-Qalam', 'Al-Haqqah', 'Yasin'], note: 'Juz 29 dibuka dengan Surat Al-Mulk (Tabarak) yang terdiri atas 30 ayat.' },
      { category: 'Ibadah', prompt: 'Golongan orang yang berhak menerima zakat berjumlah delapan asnaf, sebagaimana tercantum dalam ...', answer: 'QS. At-Taubah ayat 60', distractors: ['QS. Al-Baqarah ayat 183', 'QS. Al-Ma\'un ayat 1–7', 'QS. Al-Ikhlas ayat 1–4'], note: 'QS. At-Taubah: 60 merinci 8 golongan mustahik zakat.' },
      { category: 'Aqidah', prompt: 'Asmaul Husna "Al-\'Alim" memiliki arti bahwa Allah SWT Maha ...', answer: 'Mengetahui segala sesuatu', distractors: ['Mendengar seluruh doa', 'Melihat setiap perbuatan', 'Memelihara alam semesta'], note: 'Al-\'Alim berarti Allah Maha Mengetahui baik yang tampak maupun yang ghaib.' },
      { category: 'Tarikh', prompt: 'Perjanjian damai antara kaum Muslimin Madinah dan kaum Quraisy Mekah pada tahun 6 H dikenal sebagai ...', answer: 'Perjanjian Hudaibiyah', distractors: ['Piagam Madinah', 'Fathu Makkah', 'Perang Khandaq'], note: 'Perjanjian Hudaibiyah menjadi titik balik kemenangan dakwah Islam secara damai.' }
    ];
  } else if (isArab) {
    concepts = [
      { category: 'Ta\'aruf', prompt: 'Ungkapan sapaan "Selamat pagi" (صباح الخير) dalam bahasa Arab dijawab dengan ...', answer: 'صباح النور (Shabahun-nur)', distractors: ['مساء الخير (Masa\'ul khair)', 'مع السلامة (Ma\'as-salamah)', 'إلى اللقاء (Ilal-liqa)'], note: 'Shabahul khair dijawab Shabahun-nur.' },
      { category: 'Dhamir', prompt: 'Kata ganti orang (Dhamir Munfashil) yang berarti "Saya / Aku" dalam bahasa Arab adalah ...', answer: 'أنا (Ana)', distractors: ['أنتَ (Anta)', 'هو (Huwa)', 'نحن (Nahnu)'], note: 'Ana = saya, Anta = kamu (lk), Anti = kamu (pr), Huwa = dia (lk), Nahnu = kami.' },
      { category: 'Mufrodat', prompt: 'Arti dari kata "مَدْرَسَةٌ" (Madrasatun) dalam bahasa Indonesia adalah ...', answer: 'Sekolah', distractors: ['Masjid', 'Pasar', 'Rumah'], note: 'Madrasatun = sekolah, Faslun = kelas, Maktabatun = perpustakaan.' },
      { category: 'Mufrodat', prompt: 'Kata benda bahasa Arab yang memiliki arti "Buku tulis / Kitab" adalah ...', answer: 'كِتَابٌ (Kitabun)', distractors: ['قَلَمٌ (Qalamun)', 'كُرْسِيٌّ (Kursiyyun)', 'بَابٌ (Babun)'], note: 'Kitabun = buku, Qalamun = pena, Kursiyyun = kursi, Babun = pintu.' },
      { category: 'Qawaid', prompt: 'Kalimat bahasa Arab yang diawali oleh kata benda (Isim) dan tersusun atas Mubtada serta Khabar disebut ...', answer: 'Jumlah Ismiyah', distractors: ['Jumlah Fi\'liyah', 'Idhafah', 'Na\'at Man\'ut'], note: 'Jumlah Ismiyah dimulai dengan Isim (subjek/mubtada) diikuti Khabar (predikat).' },
      { category: 'Qawaid', prompt: 'Kata kerja yang menunjukkan perbuatan yang telah terjadi di masa lampau disebut ...', answer: 'Fi\'il Madhi', distractors: ['Fi\'il Mudhari\'', 'Fi\'il Amr', 'Isim Fa\'il'], note: 'Fi\'il Madhi = lampau, Fi\'il Mudhari\' = sedang/akan datang, Fi\'il Amr = kata perintah.' },
      { category: 'Al-Arqam', prompt: 'Bilangan bahasa Arab untuk angka "Sepuluh (10)" adalah ...', answer: 'عَشَرَةٌ (\'Asyaratun)', distractors: ['خَمْسَةٌ (Khamsatun)', 'سَبْعَةٌ (Sab\'atun)', 'تِسْعَةٌ (Tis\'atun)'], note: 'Wahid (1) sampai \'Asyarah (10).' },
      { category: 'Al-Alwan', prompt: 'Kata warna dalam bahasa Arab yang berarti "Putih" (untuk mudzakkar) adalah ...', answer: 'أَبْيَضُ (Abyadhu)', distractors: ['أَسْوَدُ (Aswadu)', 'أَحْمَرُ (Ahmaru)', 'أَخْضَرُ (Akhdharu)'], note: 'Abyadhu = putih, Aswadu = hitam, Ahmaru = merah, Akhdharu = hijau.' }
    ];
  } else if (isInggris) {
    concepts = [
      { category: 'Grammar', prompt: 'Which sentence uses the Simple Past Tense correctly?', answer: 'She visited the museum yesterday.', distractors: ['She visits the museum yesterday.', 'She is visiting the museum yesterday.', 'She will visit the museum yesterday.'], note: 'Time marker "yesterday" requires past verb V2 (visited).' },
      { category: 'Text Type', prompt: 'The main social function of a Descriptive Text is to ...', answer: 'Describe a particular person, place, or thing in detail', distractors: ['Retell past events in chronological order', 'Explain how to make or operate something', 'Amuse readers with fictional stories'], note: 'Descriptive text uses identification and description to depict a specific object.' },
      { category: 'Text Type', prompt: 'Which generic structure belongs to a Narrative Text?', answer: 'Orientation – Complication – Resolution', distractors: ['Goal – Materials – Steps', 'Identification – Description', 'Thesis – Arguments – Reiteration'], note: 'Narrative stories develop through Orientation, Complication, and Resolution.' },
      { category: 'Grammar', prompt: 'Change into Passive Voice: "Students clean the classroom every morning."', answer: 'The classroom is cleaned by students every morning.', distractors: ['The classroom was cleaned by students every morning.', 'The classroom is cleaning by students every morning.', 'Students are cleaned the classroom every morning.'], note: 'Present passive uses is/are + V3 (is cleaned).' },
      { category: 'Expression', prompt: 'Which expression is used to ask for someone\'s opinion politely?', answer: 'What do you think about our school project?', distractors: ['Close the door right now!', 'Congratulation on your graduation!', 'I am sorry to hear that.'], note: '"What do you think about...?" asks for an opinion.' },
      { category: 'Grammar', prompt: 'The past participle (V3) form of the irregular verb "write" is ...', answer: 'written', distractors: ['wrote', 'writed', 'writing'], note: 'write (V1) - wrote (V2) - written (V3).' },
      { category: 'Procedure Text', prompt: 'Imperative verbs (action commands) such as "Slice", "Boil", and "Mix" are predominantly found in ...', answer: 'Procedure Text', distractors: ['Narrative Text', 'Recount Text', 'Descriptive Text'], note: 'Procedure texts guide readers through step-by-step commands.' },
      { category: 'Recount Text', prompt: 'The social function of a Recount Text is to ...', answer: 'Retell past experiences or events in sequence', distractors: ['Persuade readers to buy a product', 'Describe general scientific classifications', 'Give instructions on safety rules'], note: 'Recount texts narrate past events chronologically.' }
    ];
  } else if (isIndo) {
    concepts = [
      { category: 'Teks LHO', prompt: 'Teks yang menyajikan fakta objektif tentang suatu objek berdasarkan hasil pengamatan sistematis adalah ...', answer: 'Teks Laporan Hasil Observasi (LHO)', distractors: ['Teks Cerpen', 'Teks Negosiasi', 'Teks Anekdot'], note: 'Teks LHO bersifat objektif, faktual, dan disusun berdasarkan pengamatan langsung.' },
      { category: 'Teks Eksplanasi', prompt: 'Struktur utama Teks Eksplanasi yang menjelaskan proses terjadinya fenomena alam atau sosial secara berurutan adalah ...', answer: 'Deretan Penjelas (Urutan Sebab-Akibat)', distractors: ['Orientasi Tokoh', 'Abstraksi Masalah', 'Koda Penutup'], note: 'Teks eksplanasi tersusun atas Pernyataan Umum, Deretan Penjelas, dan Interpretasi.' },
      { category: 'Cerpen', prompt: 'Sudut pandang penceritaan di mana pengarang menggunakan kata ganti "aku" atau "saya" disebut ...', answer: 'Sudut pandang orang pertama', distractors: ['Sudut pandang orang ketiga serba tahu', 'Alur sorot balik (flashback)', 'Amanat cerita'], note: 'Penggunaan kata ganti "aku/saya" menandai sudut pandang orang pertama.' },
      { category: 'Kebahasaan', prompt: 'Penulisan kata baku yang sesuai dengan Pedoman Umum Ejaan Bahasa Indonesia (EYD V) adalah ...', answer: 'Aktivitas dan Analisis', distractors: ['Aktifitas dan Analisa', 'Praktek dan Sistim', 'Resiko dan Jadual'], note: 'Bentuk baku dalam KBBI adalah aktivitas, analisis, praktik, sistem, risiko, dan jadwal.' },
      { category: 'Pidato', prompt: 'Bagian pidato persuasif yang berisi ajakan kuat agar pendengar melakukan tindakan positif disebut ...', answer: 'Persuasi / Ajakan', distractors: ['Salam Pembuka', 'Latar Belakang', 'Daftar Pustaka'], note: 'Pidato persuasif bertujuan meyakinkan dan mengajak audiens.' },
      { category: 'Puisi Rakyat', prompt: 'Puisi lama yang terdiri atas 4 baris per bait, bersajak a-b-a-b, serta memiliki sampiran dan isi adalah ...', answer: 'Pantun', distractors: ['Gurindam', 'Syair', 'Soneta'], note: 'Pantun bersajak a-b-a-b dengan baris 1-2 sampiran dan baris 3-4 isi.' },
      { category: 'Teks Prosedur', prompt: 'Kata kerja yang menyatakan perintah atau instruksi langsung dalam teks prosedur disebut ...', answer: 'Verba Imperatif', distractors: ['Verba Mental', 'Konjungsi Kausalitas', 'Nomina Abstrak'], note: 'Contoh verba imperatif: potonglah, tuangkan, aduklah.' },
      { category: 'Kalimat Efektif', prompt: 'Syarat utama kalimat efektif agar mudah dipahami pembaca tanpa makna ganda adalah ...', answer: 'Tidak bermakna ambigu (kejelasan struktur S-P dan kehematan kata)', distractors: ['Menggunakan banyak kata mubazir', 'Mengulang subjek berulang kali', 'Menghilangkan tanda baca titik'], note: 'Kalimat efektif hemat kata, logis, sejajar, dan tidak ambigu.' }
    ];
  } else if (isIps) {
    concepts = [
      { category: 'ASEAN', prompt: 'Organisasi kerja sama regional negara-negara Asia Tenggara yang berdiri pada 8 Agustus 1967 adalah ...', answer: 'ASEAN', distractors: ['APEC', 'OPEC', 'UNESCO'], note: 'ASEAN didirikan melalui Deklarasi Bangkok pada 8 Agustus 1967.' },
      { category: 'Ekonomi', prompt: 'Hukum permintaan menyatakan bahwa apabila harga suatu barang naik (ceteris paribus), maka jumlah barang yang diminta akan ...', answer: 'Menurun', distractors: ['Meningkat tajam', 'Tetap tidak berubah', 'Menjadi tak terhingga'], note: 'Harga dan jumlah barang yang diminta berbanding terbalik.' },
      { category: 'Sejarah', prompt: 'Peristiwa penculikan Soekarno dan Hatta oleh golongan muda pada 16 Agustus 1945 untuk mempercepat proklamasi disebut ...', answer: 'Peristiwa Rengasdengklok', distractors: ['Sumpah Pemuda', 'Agresi Militer I', 'Konferensi Meja Bundar'], note: 'Rengasdengklok bertujuan menjauhkan Soekarno-Hatta dari pengaruh Jepang.' },
      { category: 'Geografi', prompt: 'Lapisan kerak bumi paling luar yang tersusun atas lempeng batuan padat disebut ...', answer: 'Litosfer', distractors: ['Atmosfer', 'Hidrosfer', 'Biosfer'], note: 'Litosfer adalah lapisan batuan pembentuk kulit bumi.' },
      { category: 'Sosiologi', prompt: 'Proses individu mempelajari nilai, norma, dan kebudayaan masyarakat sejak kecil disebut ...', answer: 'Sosialisasi', distractors: ['Urbanisasi', 'Konsolidasi', 'Akomodasi'], note: 'Sosialisasi membentuk kepribadian individu sesuai norma sosial.' },
      { category: 'Ekonomi', prompt: 'Masalah pokok ekonomi modern akibat keterbatasan sumber daya dibandingkan kebutuhan manusia yang tak terbatas disebut ...', answer: 'Kelangkaan (Scarcity)', distractors: ['Inflasi Moneter', 'Surplus Anggaran', 'Monopoli Pasar'], note: 'Kelangkaan memaksa manusia menentukan pilihan dan skala prioritas.' },
      { category: 'Geografi', prompt: 'Perbandingan jarak pada peta dengan jarak sebenarnya di permukaan bumi disebut ...', answer: 'Skala Peta', distractors: ['Legenda Peta', 'Garis Kontur', 'Proyeksi Azimuth'], note: 'Skala menunjukkan rasio pengecilan objek geografis pada peta.' },
      { category: 'Sejarah', prompt: 'Kongres Pemuda II yang melahirkan ikrar Sumpah Pemuda diselenggarakan pada tanggal ...', answer: '28 Oktober 1928', distractors: ['20 Mei 1908', '17 Agustus 1945', '10 November 1945'], note: '28 Oktober 1928 diperingati sebagai Hari Sumpah Pemuda.' }
    ];
  } else if (isPkn) {
    concepts = [
      { category: 'Pancasila', prompt: 'Sila Pancasila yang menjadi landasan persatuan bangsa di tengah keberagaman suku, agama, dan budaya adalah ...', answer: 'Sila ke-3: Persatuan Indonesia', distractors: ['Sila ke-1: Ketuhanan Yang Maha Esa', 'Sila ke-2: Kemanusiaan yang Adil dan Beradab', 'Sila ke-5: Keadilan Sosial'], note: 'Sila ketiga menegaskan persatuan Indonesia dan Bhinneka Tunggal Ika.' },
      { category: 'Konstitusi', prompt: 'Hukum dasar tertulis tertinggi yang menjadi sumber hukum nasional di Indonesia adalah ...', answer: 'UUD NRI Tahun 1945', distractors: ['Peraturan Daerah', 'Keputusan Menteri', 'Tata Tertib Sekolah'], note: 'UUD NRI 1945 menempati posisi puncak dalam tata urutan perundang-undangan.' },
      { category: 'Norma', prompt: 'Norma yang bersumber dari aturan negara dan memiliki sanksi tegas serta memaksa adalah ...', answer: 'Norma Hukum', distractors: ['Norma Kesopanan', 'Norma Kebiasaan', 'Norma Mode'], note: 'Norma hukum bersifat mengikat dengan sanksi resmi dari aparat penegak hukum.' },
      { category: 'Demokrasi', prompt: 'Semboyan negara Indonesia yang berarti "Berbeda-beda tetapi tetap satu jua" adalah ...', answer: 'Bhinneka Tunggal Ika', distractors: ['Tut Wuri Handayani', 'Ing Ngarsa Sung Tuladha', 'Gemah Ripah Loh Jinawi'], note: 'Bhinneka Tunggal Ika berasal dari kitab Sutasoma karya Mpu Tantular.' }
    ];
  } else if (isPjok) {
    concepts = [
      { category: 'Bola Voli', prompt: 'Teknik dasar permainan bola voli yang digunakan untuk menerima servis lawan dan mengumpan dari bawah disebut ...', answer: 'Passing Bawah', distractors: ['Smash Keras', 'Blocking Net', 'Lay-up Shoot'], note: 'Passing bawah menahan dan mengarahkan bola datang dari servis lawan.' },
      { category: 'Kebugaran', prompt: 'Kemampuan tubuh untuk melakukan aktivitas fisik dalam waktu lama tanpa kelelahan berarti disebut ...', answer: 'Daya Tahan (Endurance)', distractors: ['Kelentukan', 'Keseimbangan', 'Kecepatan Reaksi'], note: 'Daya tahan kardiorespirasi dapat dilatih melalui lari jarak menengah atau bersepeda.' },
      { category: 'Senam Lantai', prompt: 'Gerakan menggulingkan badan ke depan di atas matras dengan tumpuan tengkuk dan punggung disebut ...', answer: 'Roll Depan (Forward Roll)', distractors: ['Sikap Lilin', 'Meroda (Cartwheel)', 'Lompat Harimau'], note: 'Roll depan membulatkan badan sehingga tengkuk hingga punggung bergulir mulus.' },
      { category: 'Atletik', prompt: 'Jenis start yang wajib digunakan dalam perlombaan lari jarak pendek (sprint 100 meter) adalah ...', answer: 'Start Jongkok (Crouch Start)', distractors: ['Start Berdiri', 'Start Melayang', 'Start Duduk'], note: 'Start jongkok menghasilkan tolakan eksplosif di awal sprint.' }
    ];
  } else if (isSeni) {
    concepts = [
      { category: 'Seni Rupa', prompt: 'Unsur seni rupa yang berkaitan dengan kesan gelap-terang untuk menciptakan dimensi pada gambar model adalah ...', answer: 'Pencahayaan / Gelap-Terang (Value)', distractors: ['Ritme Nada', 'Tempo Gerak', 'Harmoni Vokal'], note: 'Gradasi gelap-terang memberi efek volume tiga dimensi pada objek dua dimensi.' },
      { category: 'Seni Musik', prompt: 'Alat musik tradisional Jawa Barat berbahan bambu yang dimainkan dengan cara digoyangkan adalah ...', answer: 'Angklung', distractors: ['Sasando', 'Kolintang', 'Tifa'], note: 'Angklung diakui UNESCO sebagai warisan budaya takbenda asal Indonesia.' },
      { category: 'Seni Rupa', prompt: 'Motif ragam hias yang mengambil inspirasi dari bentuk tumbuh-tumbuhan seperti daun dan bunga disebut ragam hias ...', answer: 'Flora (Vegetal)', distractors: ['Fauna (Animal)', 'Geometris', 'Figuratif'], note: 'Ragam hias flora memodifikasi bentuk daun, sulur, dan bunga.' },
      { category: 'Seni Tari', prompt: 'Unsur utama dalam seni tari yang mengatur cepat-lambatnya gerakan penari disebut ...', answer: 'Tempo / Wirama', distractors: ['Wirupa', 'Tekstur Kanvas', 'Perspektif Garis'], note: 'Wirama mengatur keselarasan gerak tari dengan iringan musik.' }
    ];
  } else if (isPrakarya) {
    concepts = [
      { category: 'Pengolahan', prompt: 'Teknik memasak bahan pangan menggunakan uap air panas tanpa merendam langsung bahan makanan disebut ...', answer: 'Mengukus (Steaming)', distractors: ['Menggoreng (Deep Frying)', 'Membakar (Grilling)', 'Menyangrai'], note: 'Mengukus menjaga kandungan vitamin larut air pada sayuran.' },
      { category: 'Kerajinan', prompt: 'Serat alam yang berasal dari bagian batang atau pelepah tumbuhan untuk bahan kerajinan anyaman adalah ...', answer: 'Serat Enceng Gondok dan Pelepah Pisang', distractors: ['Serat Nilon Sintetis', 'Serat Poliester', 'Logam Aluminium'], note: 'Enceng gondok dan pelepah pisang merupakan serat alam nabati ramah lingkungan.' },
      { category: 'Budidaya', prompt: 'Teknik budidaya tanaman sayuran tanpa menggunakan media tanah melainkan larutan nutrisi mineral disebut ...', answer: 'Hidroponik', distractors: ['Tumpang Sari', 'Terasering', 'Rotasi Lahan'], note: 'Hidroponik memanfaatkan air bernutrisi dan media tanam seperti rockwool/hidroton.' },
      { category: 'Kewirausahaan', prompt: 'Fungsi utama kemasan (packaging) pada produk pangan atau kerajinan wirausaha adalah ...', answer: 'Melindungi produk, menjaga kualitas, dan menarik minat konsumen', distractors: ['Mengurangi kualitas produk', 'Menghilangkan informasi kedaluwarsa', 'Menyulitkan distribusi'], note: 'Kemasan berperan sebagai pelindung fisik sekaligus media promosi dan informasi produk.' }
    ];
  } else if (isDaerah) {
    concepts = [
      { category: 'Ragam Bahasa', prompt: 'Tingkatan tutur kata bahasa daerah yang digunakan untuk menghormati orang tua atau guru disebut ...', answer: 'Ragam Bahasa Halus / Krama / Lemes', distractors: ['Ragam Bahasa Kasar / Ngoko', 'Bahasa Slang Gaul', 'Singkatan Informal'], note: 'Penggunaan ragam halus mencerminkan tata krama dan unggah-ungguh.' },
      { category: 'Sastra Daerah', prompt: 'Cerita turun-temurun masyarakat daerah tentang asal-usul suatu tempat atau tokoh disebut ...', answer: 'Legenda / Cerita Rakyat', distractors: ['Laporan Keuangan', 'Teks Berita Aktual', 'Surat Resmi'], note: 'Legenda merupakan bagian kekayaan sastra lisan Nusantara.' },
      { category: 'Aksara Daerah', prompt: 'Fungsi utama pembelajaran aksara tradisional Nusantara di sekolah adalah ...', answer: 'Melestarikan warisan budaya tulis lokal dan literasi daerah', distractors: ['Menggantikan seluruh huruf Latin secara nasional', 'Menghapus kosakata daerah', 'Membatasi komunikasi antardaerah'], note: 'Aksara daerah merupakan identitas sejarah dan budaya masyarakat.' },
      { category: 'Ungkapan', prompt: 'Ungkapan tradisional berisi nasihat kehidupan yang menjadi kearifan lokal masyarakat disebut ...', answer: 'Peribahasa / Paribasan / Babasan', distractors: ['Kalimat Perintah', 'Kata Sandang', 'Istilah Teknis'], note: 'Peribahasa menyampaikan nilai moral secara bijak dan turun-temurun.' }
    ];
  } else {
    concepts = [
      { category: topik, prompt: `Dalam mata pelajaran "${mataPelajaran}" topik "${topik}", kompetensi inti yang ditekankan pada Kurikulum Merdeka untuk ${kelas} adalah ...`, answer: 'Memahami konsep esensial dan menerapkannya secara kritis dalam konteks nyata', distractors: ['Menghafal definisi tanpa memahami makna', 'Menjawab soal tanpa analisis alasan', 'Mengabaikan keterkaitan antar konsep'], note: `Kurikulum Merdeka berfokus pada pemahaman mendalam (deep learning) pada ${mataPelajaran}.` },
      { category: topik, prompt: `Pendekatan paling efektif untuk menganalisis permasalahan pada materi "${topik}" dalam ${mataPelajaran} adalah ...`, answer: 'Mengidentifikasi fakta kunci, menelaah prinsip dasar, dan menarik kesimpulan logis', distractors: ['Menebak jawaban tanpa data pendukung', 'Mengabaikan konteks studi kasus', 'Menghindari evaluasi kritis'], note: `Analisis berbasis fakta dan konsep memperkuat penalaran kritis siswa pada ${topik}.` },
      { category: topik, prompt: `Manfaat utama menguasai materi "${topik}" pada mata pelajaran ${mataPelajaran} bagi peserta didik adalah ...`, answer: 'Mampu memecahkan persoalan sehari-hari secara kreatif, mandiri, dan terstruktur', distractors: ['Sekadar menggugurkan kewajiban absensi', 'Tidak relevan dengan kehidupan nyata', 'Membatasi wawasan berpikir'], note: `Penguasaan ${topik} membekali keterampilan aplikatif bagi siswa ${kelas}.` },
      { category: topik, prompt: `Dalam mengevaluasi pemahaman materi "${topik}" (${tingkatKesulitan}), indikator keberhasilan siswa ditunjukkan oleh ...`, answer: 'Ketepatan menjelaskan hubungan konsep, prosedur, dan alasan di balik solusi', distractors: ['Kecepatan menyalin teks tanpa memahami isi', 'Menghindari diskusi kelompok', 'Mengandalkan hafalan semata'], note: `Pemahaman konseptual menjadi tolok ukur keberhasilan belajar ${mataPelajaran}.` }
    ];
  }

  // Build candidate questions from concepts across all requested types
  const candidates: any[] = [...curPool];

  // Prioritize concepts matching topik keywords first
  const tpTokens = tpLower.split(/[\s,()/-]+/).filter(w => w.length >= 3);
  const sortedConcepts = [...concepts].sort((a, b) => {
    const aText = `${a.category} ${a.prompt} ${a.answer}`.toLowerCase();
    const bText = `${b.category} ${b.prompt} ${b.answer}`.toLowerCase();
    const aScore = tpTokens.reduce((acc, tk) => acc + (aText.includes(tk) ? 1 : 0), 0);
    const bScore = tpTokens.reduce((acc, tk) => acc + (bText.includes(tk) ? 1 : 0), 0);
    return bScore - aScore;
  });

  // 1. Add PG questions from every concept
  sortedConcepts.forEach((c, idx) => {
    candidates.push(makePgFromConcept(c, idx));
  });

  // 2. Add Multiple Choice questions from pairs of concepts
  for (let i = 0; i + 1 < sortedConcepts.length; i += 2) {
    const c1 = sortedConcepts[i];
    const c2 = sortedConcepts[i + 1];
    candidates.push(
      makeMcFromConceptPair(
        c1,
        c2,
        c1.distractors[0],
        c2.distractors[1],
        `Dalam materi ${mataPelajaran} (${c1.category} & ${c2.category}), manakah DUA pernyataan/jawaban yang TEPAT?`,
        i
      )
    );
  }

  // 3. Add Isian Singkat questions from every concept
  sortedConcepts.forEach((c) => {
    candidates.push(makeIsianFromConcept(c));
  });

  // 4. Add Esai questions from concepts & topic
  sortedConcepts.slice(0, 8).forEach((c) => {
    candidates.push({
      tipe: 'esai',
      pertanyaan: `Jelaskan konsep dan alasan ilmiah/kaidah yang mendasari pernyataan berikut pada materi ${mataPelajaran} (${c.category}): "${c.prompt.replace(/\.\.\.$/, c.answer)}"`,
      opsi: [],
      kunciJawaban: `${c.answer}. ${c.note}`,
      pembahasan: c.note,
      bobot: bobotPerSoal
    });
  });

  // Filter strictly by requested tipeSoal
  const requestedSet = new Set(tipeSoal);
  const matchingByType = candidates.filter(item => requestedSet.has(item.tipe));
  const poolToUse = matchingByType.length > 0 ? matchingByType : candidates;

  // Deduplicate against existingStems and distribute fairly across requested types
  const seenStems = new Set(existingStems.map(s => s.trim().toLowerCase()));
  const selected: any[] = [];
  const byType: Record<string, any[]> = {};
  for (const t of tipeSoal) byType[t] = [];
  for (const item of poolToUse) {
    const stemKey = (item.pertanyaan || '').trim().toLowerCase();
    if (seenStems.has(stemKey)) continue;
    if (!byType[item.tipe]) byType[item.tipe] = [];
    byType[item.tipe].push(item);
  }

  // Round-robin pick across requested types so user gets balanced question types
  let progress = true;
  while (selected.length < jumlahSoal && progress) {
    progress = false;
    for (const t of tipeSoal) {
      if (selected.length >= jumlahSoal) break;
      const arr = byType[t];
      if (arr && arr.length > 0) {
        const nextItem = arr.shift()!;
        const stemKey = (nextItem.pertanyaan || '').trim().toLowerCase();
        if (!seenStems.has(stemKey)) {
          seenStems.add(stemKey);
          selected.push(nextItem);
          progress = true;
        }
      }
    }
  }

  // If caller asked for more questions (up to 50) than unique pool entries, synthesize distinct HOTS/Application variations
  let variantIdx = 1;
  while (selected.length < jumlahSoal) {
    const targetTipe = tipeSoal[selected.length % tipeSoal.length] || 'pg';
    const baseConcept = sortedConcepts[(selected.length + variantIdx) % sortedConcepts.length];
    const contextLabel = `${mataPelajaran} — ${topik || baseConcept.category}`;

    let generatedItem: any;
    if (targetTipe === 'pg') {
      generatedItem = makePgFromConcept(
        {
          ...baseConcept,
          prompt: `[Studi Kasus #${variantIdx}] Dalam pembelajaran ${contextLabel} untuk ${kelas}, ${baseConcept.prompt.charAt(0).toLowerCase()}${baseConcept.prompt.slice(1)}`
        },
        selected.length + variantIdx
      );
    } else if (targetTipe === 'multiple_choice') {
      const altConcept = sortedConcepts[(selected.length + variantIdx + 1) % sortedConcepts.length];
      generatedItem = makeMcFromConceptPair(
        baseConcept,
        altConcept,
        baseConcept.distractors[1],
        altConcept.distractors[2],
        `[Analisis Konsep #${variantIdx}] Berdasarkan materi ${contextLabel}, pilihlah DUA informasi yang benar:`,
        selected.length + variantIdx
      );
    } else if (targetTipe === 'isian') {
      generatedItem = {
        tipe: 'isian',
        pertanyaan: `[Latihan #${variantIdx}] Tuliskan jawaban yang tepat untuk materi ${contextLabel}: ${baseConcept.prompt}`,
        opsi: [],
        kunciJawaban: baseConcept.answer,
        pembahasan: baseConcept.note,
        bobot: bobotPerSoal
      };
    } else {
      generatedItem = {
        tipe: 'esai',
        pertanyaan: `[Uraian #${variantIdx}] Berikan penjelasan dan contoh penerapan nyata dari konsep "${baseConcept.category}: ${baseConcept.answer}" dalam mata pelajaran ${mataPelajaran} (${kelas})!`,
        opsi: [],
        kunciJawaban: `${baseConcept.answer}. ${baseConcept.note}`,
        pembahasan: `Penerapan kontekstual ${baseConcept.category} membantu penguasaan materi ${topik}.`,
        bobot: bobotPerSoal
      };
    }

    const stemKey = generatedItem.pertanyaan.trim().toLowerCase();
    if (!seenStems.has(stemKey)) {
      seenStems.add(stemKey);
      selected.push(generatedItem);
    }
    variantIdx++;
  }

  return sortAiSoalByTipeOrder(selected.slice(0, jumlahSoal));
}

const AI_TIPE_SOAL_ORDER: Record<string, number> = {
  pg: 0,
  multiple_choice: 1,
  isian: 2,
  esai: 3,
};

function sortAiSoalByTipeOrder<T extends { tipe?: string }>(list: T[]): T[] {
  return [...list].sort(
    (a, b) =>
      (AI_TIPE_SOAL_ORDER[String(a?.tipe || 'pg').toLowerCase().trim()] ?? 99) -
      (AI_TIPE_SOAL_ORDER[String(b?.tipe || 'pg').toLowerCase().trim()] ?? 99)
  );
}

// Helper: Sanitize SVG string from AI and convert to lightweight data URL
function svgToSafeDataUrl(rawSvg?: string): string | undefined {
  if (!rawSvg || typeof rawSvg !== 'string') return undefined;
  const match = rawSvg.match(/<svg[\s\S]*?<\/svg>/i);
  if (!match) return undefined;
  let svg = match[0]
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/javascript:/gi, '');

  if (!/xmlns\s*=/i.test(svg)) {
    svg = svg.replace(/<svg/i, '<svg xmlns="http://www.w3.org/2000/svg"');
  }
  if (!/viewBox\s*=/i.test(svg)) {
    svg = svg.replace(/<svg/i, '<svg viewBox="0 0 480 260"');
  }
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function normalizeAiQuestionItem(item: any, fallbackBobot: number, allowedTypes: string[]) {
  const rawTipe = String(item?.tipe || '').toLowerCase().trim();
  const tipe = ['pg', 'multiple_choice', 'isian', 'esai'].includes(rawTipe)
    ? rawTipe
    : (allowedTypes[0] || 'pg');

  let opsi: Array<{ id: string; teks: string }> | undefined;
  if (tipe === 'pg' || tipe === 'multiple_choice') {
    const rawOpsi = Array.isArray(item?.opsi) ? item.opsi : [];
    const letters = ['A', 'B', 'C', 'D'];
    opsi = letters.map((letter, idx) => {
      const found = rawOpsi.find((o: any) => String(o?.id || '').toUpperCase().trim() === letter) || rawOpsi[idx];
      return {
        id: letter,
        teks: String(found?.teks || `Pilihan ${letter}`).trim()
      };
    });
  }

  let kunciJawaban: string | string[] = '';
  const arrKunci = Array.isArray(item?.kunciJawabanArray)
    ? item.kunciJawabanArray.map((k: any) => String(k).toUpperCase().trim()).filter((k: string) => ['A', 'B', 'C', 'D'].includes(k))
    : [];
  const textKunci = String(item?.kunciJawabanTeks ?? item?.kunciJawaban ?? '').trim();

  if (tipe === 'multiple_choice') {
    if (arrKunci.length >= 2) {
      kunciJawaban = Array.from(new Set(arrKunci));
    } else if (Array.isArray(item?.kunciJawaban) && item.kunciJawaban.length > 0) {
      kunciJawaban = item.kunciJawaban.map((k: any) => String(k).toUpperCase().trim());
    } else {
      const parsedLetters = textKunci.toUpperCase().match(/[A-D]/g) || [];
      kunciJawaban = parsedLetters.length >= 2 ? Array.from(new Set(parsedLetters)) : ['A', 'C'];
    }
  } else if (tipe === 'pg') {
    const letter = (textKunci.toUpperCase().match(/[A-D]/)?.[0]) || arrKunci[0] || 'A';
    kunciJawaban = letter;
  } else {
    kunciJawaban = textKunci || (arrKunci.length > 0 ? arrKunci.join(', ') : '-');
  }

  const imageUrl = svgToSafeDataUrl(item?.ilustrasiSvg);

  return {
    tipe,
    pertanyaan: String(item?.pertanyaan || '').trim(),
    ...(opsi ? { opsi } : {}),
    kunciJawaban,
    pembahasan: String(item?.pembahasan || '').trim(),
    bobot: Number(item?.bobot) > 0 ? Number(item.bobot) : fallbackBobot,
    ...(imageUrl ? { imageUrl } : {}),
    ...(item?.deskripsiGambar ? { deskripsiGambar: String(item.deskripsiGambar).trim() } : {}),
    ...(item?.usesStimulusImage ? { usesStimulusImage: true } : {})
  };
}

// 2. Gemini AI Assistant Endpoint for CBT Question Generator (Supports Text, Multimodal Image Stimulus & SVG Illustrations)
app.post('/api/ai/generate-questions', async (req, res) => {
  try {
    const body = req.body || {};
    const mataPelajaran = String(body.mataPelajaran || 'Mata Pelajaran Umum').trim();
    const kelas = String(body.kelas || 'Kelas VII').trim();
    const topik = String(body.topik || '').trim();

    if (!topik) {
      return res.status(400).json({
        success: false,
        code: 'INVALID_INPUT',
        message: 'Topik atau materi pembelajaran wajib diisi sebelum membuat soal AI.'
      });
    }

    const jumlahSoal = Math.min(Math.max(Number(body.jumlahSoal) || 10, 1), 50);
    const tipeSoal: string[] =
      body.tipeSoal && Array.isArray(body.tipeSoal) && body.tipeSoal.length > 0
        ? body.tipeSoal
        : ['pg', 'multiple_choice', 'isian', 'esai'];
    const tingkatKesulitan = String(body.tingkatKesulitan || 'Sedang (C3: Aplikasi Konsep)');
    const instruksiTambahan = String(body.instruksiTambahan || '').trim();
    const bobotPerSoal = Math.min(Math.max(Number(body.bobotPerSoal) || 10, 1), 100);

    // Image options: 'tidak' | 'campuran' | 'semua'
    const sertakanGambar: 'tidak' | 'campuran' | 'semua' =
      body.sertakanGambar === 'semua' || body.sertakanGambar === 'campuran'
        ? body.sertakanGambar
        : 'tidak';
    const targetBergambarTotal =
      sertakanGambar === 'semua'
        ? jumlahSoal
        : sertakanGambar === 'campuran'
        ? Math.min(Math.max(Number(body.jumlahBergambar) || Math.ceil(jumlahSoal * 0.4), 1), jumlahSoal)
        : 0;

    const stimulusImage =
      body.stimulusImage && body.stimulusImage.data && body.stimulusImage.mimeType
        ? {
            data: String(body.stimulusImage.data),
            mimeType: String(body.stimulusImage.mimeType)
          }
        : null;
    const terapkanGambarStimulus = body.terapkanGambarStimulus !== false;

    const tipeSoalMap: Record<string, string> = {
      pg: '- Pilihan Ganda (pg): memiliki tepat 4 opsi jawaban (A, B, C, D) dan SATU kunciJawabanTeks ("A"/"B"/"C"/"D"), kunciJawabanArray: [].',
      multiple_choice: '- Pilihan Ganda Kompleks (multiple_choice): memiliki tepat 4 opsi jawaban (A, B, C, D) dengan LEBIH DARI SATU jawaban benar di kunciJawabanArray (misal ["A", "C"]) dan kunciJawabanTeks: "".',
      isian: '- Isian Singkat (isian): pertanyaan langsung, opsi: [], kunciJawabanTeks berisi kata/frasa/angka singkat yang tepat, kunciJawabanArray: [].',
      esai: '- Esai / Uraian (esai): pertanyaan analitis/uraian, opsi: [], kunciJawabanTeks berisi pedoman jawaban ideal, kunciJawabanArray: [].'
    };
    const tipeSoalListText = tipeSoal.map(t => tipeSoalMap[t] || `- ${t}`).join('\n');

    const needGeneratedSvg = targetBergambarTotal > 0 && (!stimulusImage || sertakanGambar !== 'tidak');

    // Use smaller batch size when generating inline SVG illustrations to keep output rich and structured
    const batchSizeLimit = needGeneratedSvg ? 5 : 15;
    const allGenerated: any[] = [];
    let remaining = jumlahSoal;
    let remainingSvgQuota = targetBergambarTotal;
    let batchNumber = 1;

    while (remaining > 0 && batchNumber <= 12) {
      const currentBatchCount = Math.min(remaining, batchSizeLimit);
      const batchSvgCount = needGeneratedSvg ? Math.min(remainingSvgQuota, currentBatchCount) : 0;

      const existingTopicsNote =
        allGenerated.length > 0
          ? `\nCATATAN ANTI-DUPLIKASI (${allGenerated.length} soal sudah dibuat sebelumnya). JANGAN mengulang stem berikut:\n${allGenerated
              .slice(-12)
              .map((q, i) => `${i + 1}. ${String(q.pertanyaan || '').slice(0, 90)}`)
              .join('\n')}`
          : '';

      const imageGuidance = stimulusImage
        ? `\nINSTRUKSI GAMBAR STIMULUS (WAJIB):
Guru melampirkan GAMBAR STIMULUS pada permintaan ini. Analisis isi, detail, angka, label, atau fenomena pada gambar tersebut secara cermat!
- Buatlah soal-soal yang secara langsung merujuk pada gambar lampiran (misal: "Perhatikan gambar di atas! ...", "Berdasarkan gambar tersebut, ...").
- Set field "usesStimulusImage": true pada soal yang menggunakan gambar lampiran.${
            batchSvgCount > 0
              ? `\n- Selain soal dari gambar lampiran, jika diminta ilustrasi tambahan (${batchSvgCount} soal), buatkan ilustrasi SVG edukatif tersendiri pada "ilustrasiSvg" dan set "usesStimulusImage": false untuk soal SVG tersebut.`
              : ''
          }`
        : needGeneratedSvg && batchSvgCount > 0
        ? `\nINSTRUKSI SOAL BERGAMBAR (WAJIB):
Pada batch ${currentBatchCount} soal ini, buat TEPAT ${batchSvgCount} soal sebagai SOAL BERGAMBAR yang memiliki diagram/ilustrasi visual edukatif!
Ketentuan teknis SVG ("ilustrasiSvg"):
1. Tulis string XML SVG murni lengkap: <svg viewBox="0 0 480 260" xmlns="http://www.w3.org/2000/svg">...</svg>.
2. Awali dengan latar putih bersih <rect width="480" height="260" rx="12" fill="#ffffff" stroke="#cbd5e1" stroke-width="2"/>.
3. Gambar diagram/skema/grafik/bangun/topologi/rangkaian/bagan yang JELAS, RAPI, proporsional, dengan label teks berbahasa Indonesia yang mudah dibaca (font-family="sans-serif" font-size="13" fill="#0f172a"), garis warna kontras (#0284c7, #059669, #d97706, #4f46e5, #0f172a).
4. JANGAN membocorkan langsung jawaban benar di dalam label SVG! (Misal untuk soal tebak bagian/hasil perhitungan, beri tanda "?" atau huruf penunjuk A/B/X).
5. Pertanyaan soal bergambar HARUS merujuk pada gambar (misal: "Perhatikan gambar/diagram berikut! ...").
6. Untuk ${currentBatchCount - batchSvgCount} soal lain yang tidak bergambar, isi "ilustrasiSvg": "" dan "deskripsiGambar": "".`
        : '';

      const prompt = `Buat TEPAT ${currentBatchCount} butir soal Asesmen/CBT Kurikulum Merdeka Indonesia yang akurat dan berkualitas tinggi.
- Mata Pelajaran: "${mataPelajaran}"
- Tingkat / Kelas: "${kelas}"
- Topik / Materi: "${topik}"
- Tingkat Kesulitan: "${tingkatKesulitan}"
- Bobot per soal: ${bobotPerSoal}
${instruksiTambahan ? `- Instruksi Khusus Guru: "${instruksiTambahan}"` : ''}${existingTopicsNote}

Ketentuan Tipe Soal (gunakan HANYA tipe: ${tipeSoal.join(', ')}):
${tipeSoalListText}
${imageGuidance}

PANDUAN MUTU:
1. 100% relevan dengan "${mataPelajaran}" dan topik "${topik}".
2. Unik, bervariasi, bebas dari duplikasi, gunakan Bahasa Indonesia yang baik dan benar.
3. Sertakan pembahasan yang edukatif dan tepat.`;

      const itemProperties: Record<string, any> = {
        tipe: { type: Type.STRING, description: 'Salah satu dari: pg, multiple_choice, isian, esai' },
        pertanyaan: { type: Type.STRING, description: 'Teks lengkap pertanyaan soal' },
        opsi: {
          type: Type.ARRAY,
          description: '4 pilihan A,B,C,D untuk pg/multiple_choice; [] untuk isian/esai',
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING },
              teks: { type: Type.STRING }
            },
            required: ['id', 'teks']
          }
        },
        kunciJawabanTeks: { type: Type.STRING, description: 'PG: "A"/"B"/"C"/"D". Isian/Esai: teks jawaban. multiple_choice: ""' },
        kunciJawabanArray: {
          type: Type.ARRAY,
          description: 'Khusus multiple_choice: misal ["A","C"]. Tipe lain: []',
          items: { type: Type.STRING }
        },
        pembahasan: { type: Type.STRING },
        bobot: { type: Type.NUMBER }
      };

      const requiredFields = ['tipe', 'pertanyaan', 'opsi', 'kunciJawabanTeks', 'kunciJawabanArray', 'pembahasan', 'bobot'];

      if (needGeneratedSvg) {
        itemProperties.deskripsiGambar = { type: Type.STRING, description: 'Keterangan singkat gambar diagram jika bergambar, atau ""' };
        itemProperties.ilustrasiSvg = { type: Type.STRING, description: 'String XML <svg viewBox="0 0 480 260" xmlns="http://www.w3.org/2000/svg">...</svg> atau "" jika tanpa gambar' };
        requiredFields.push('deskripsiGambar', 'ilustrasiSvg');
      }

      if (stimulusImage) {
        itemProperties.usesStimulusImage = { type: Type.BOOLEAN, description: 'true jika soal merujuk gambar lampiran guru' };
        requiredFields.push('usesStimulusImage');
      }

      const contentsPayload = stimulusImage
        ? {
            parts: [
              { inlineData: { mimeType: stimulusImage.mimeType, data: stimulusImage.data } },
              { text: prompt }
            ]
          }
        : prompt;

      const response = await generateContentWithFallback({
        model: 'gemini-2.5-flash',
        contents: contentsPayload,
        config: {
          systemInstruction: `Anda adalah pakar pembuat soal CBT Kurikulum Merdeka jenjang SMP/SMA Indonesia. Keluarkan tepat ${currentBatchCount} objek soal dalam JSON array sesuai skema tanpa teks tambahan di luar JSON.`,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: itemProperties,
              required: requiredFields
            }
          }
        }
      });

      const aiResponseText = response.text || '';
      const cleanedJson = aiResponseText.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim();
      const parsedBatch = JSON.parse(cleanedJson);

      if (!Array.isArray(parsedBatch) || parsedBatch.length === 0) {
        throw new Error('Gemini mengembalikan format soal kosong atau bukan array.');
      }

      const normalizedBatch = parsedBatch
        .map((item: any) => normalizeAiQuestionItem(item, bobotPerSoal, tipeSoal))
        .filter((q: any) => q.pertanyaan.length > 0)
        .map((q: any) => ({
          ...q,
          ...(stimulusImage && terapkanGambarStimulus && q.usesStimulusImage !== false && !q.imageUrl
            ? { usesStimulusImage: true }
            : {})
        }));

      allGenerated.push(...normalizedBatch);
      remaining = jumlahSoal - allGenerated.length;
      if (needGeneratedSvg) {
        const createdImagesCount = normalizedBatch.filter((q: any) => Boolean(q.imageUrl)).length;
        remainingSvgQuota = Math.max(0, remainingSvgQuota - createdImagesCount);
      }
      batchNumber++;
    }

    if (allGenerated.length === 0) {
      throw new Error('Tidak ada soal yang berhasil dirumuskan oleh AI.');
    }

    return res.json({
      success: true,
      soalList: sortAiSoalByTipeOrder(allGenerated.slice(0, jumlahSoal)),
      source: 'gemini-ai'
    });
  } catch (error: any) {
    const errMsg = error?.message || String(error);
    const isKeyIssue =
      error?.isKeyConfigError ||
      errMsg.includes('GEMINI_API_KEY') ||
      errMsg.includes('API key not valid') ||
      errMsg.includes('API_KEY_INVALID') ||
      errMsg.includes('PERMISSION_DENIED');

    if (isKeyIssue) {
      console.warn('[CBT AI Generator] GEMINI_API_KEY needs verification in Settings > Secrets:', errMsg);
      return res.status(400).json({
        success: false,
        code: 'GEMINI_KEY_MISSING',
        message: 'GEMINI_API_KEY belum dikonfigurasi atau tidak valid. Silakan periksa atau pilih kunci API pada menu Settings > Secrets di AI Studio.'
      });
    }

    console.warn('[CBT AI Generator] Upstream error:', errMsg);
    return res.status(502).json({
      success: false,
      code: 'GEMINI_API_ERROR',
      message: `Gagal menghasilkan soal dari Gemini AI: ${errMsg}`
    });
  }
});

// 2b. Dedicated Gemini AI Endpoint to generate/regenerate an educational SVG illustration for a single question
app.post('/api/ai/generate-question-illustration', async (req, res) => {
  try {
    const body = req.body || {};
    const pertanyaan = String(body.pertanyaan || '').trim();
    const mataPelajaran = String(body.mataPelajaran || 'Umum').trim();
    const topik = String(body.topik || '').trim();
    const instruksiGambar = String(body.instruksiGambar || '').trim();

    if (!pertanyaan) {
      return res.status(400).json({
        success: false,
        message: 'Teks pertanyaan diperlukan untuk membuat gambar ilustrasi AI.'
      });
    }

    const prompt = `Buatkan satu ilustrasi diagram/skema/grafik/gambar edukatif dalam bentuk kode SVG untuk mendampingi soal ujian berikut:
- Mata Pelajaran: ${mataPelajaran}
${topik ? `- Topik: ${topik}` : ''}
- Pertanyaan Soal: "${pertanyaan}"
${instruksiGambar ? `- Permintaan Tambahan Guru: "${instruksiGambar}"` : ''}

Ketentuan SVG:
1. Gunakan <svg viewBox="0 0 480 260" xmlns="http://www.w3.org/2000/svg">...</svg>.
2. Sertakan background putih bersih <rect width="480" height="260" rx="12" fill="#ffffff" stroke="#cbd5e1" stroke-width="2"/>.
3. Buat ilustrasi yang sangat jelas, rapi, informatif, memakai label teks bahasa Indonesia yang mudah terbaca (font-family="sans-serif"), warna kontras modern (#0284c7, #059669, #4f46e5, #d97706, #0f172a).
4. Jangan menuliskan langsung kunci jawaban secara eksplisit pada label gambar jika gambar tersebut ditanyakan sebagai bagian yang harus dicari/tebak oleh siswa (gunakan "?" atau label netral).`;

    const response = await generateContentWithFallback({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        systemInstruction: 'Anda adalah ilustrator grafis edukasi SVG untuk soal ujian sekolah Indonesia. Kembalikan JSON valid berisi deskripsiGambar dan ilustrasiSvg.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            deskripsiGambar: { type: Type.STRING, description: 'Judul/penjelasan singkat gambar' },
            ilustrasiSvg: { type: Type.STRING, description: 'Kode SVG lengkap <svg viewBox="0 0 480 260" xmlns="http://www.w3.org/2000/svg">...</svg>' }
          },
          required: ['deskripsiGambar', 'ilustrasiSvg']
        }
      }
    });

    const parsed = JSON.parse((response.text || '').replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim());
    const imageUrl = svgToSafeDataUrl(parsed?.ilustrasiSvg);

    if (!imageUrl) {
      throw new Error('AI gagal menghasilkan SVG yang valid.');
    }

    return res.json({
      success: true,
      imageUrl,
      deskripsiGambar: String(parsed?.deskripsiGambar || 'Ilustrasi Soal AI').trim()
    });
  } catch (error: any) {
    const errMsg = error?.message || String(error);
    const isKeyIssue =
      error?.isKeyConfigError ||
      errMsg.includes('GEMINI_API_KEY') ||
      errMsg.includes('API key not valid') ||
      errMsg.includes('API_KEY_INVALID') ||
      errMsg.includes('PERMISSION_DENIED');

    if (isKeyIssue) {
      console.warn('[CBT AI Illustration] GEMINI_API_KEY needs verification in Settings > Secrets:', errMsg);
      return res.status(400).json({
        success: false,
        code: 'GEMINI_KEY_MISSING',
        message: 'GEMINI_API_KEY belum dikonfigurasi atau tidak valid. Silakan periksa atau pilih kunci API pada menu Settings > Secrets di AI Studio.'
      });
    }

    console.warn('[CBT AI Illustration] Upstream error:', errMsg);
    return res.status(502).json({
      success: false,
      message: `Gagal membuat ilustrasi gambar AI: ${errMsg}`
    });
  }
});

// 2c. Dedicated Gemini AI Endpoint to evaluate/grade student essay & short-answer responses
app.post('/api/ai/grade-answers', async (req, res) => {
  try {
    const body = req.body || {};
    const mataPelajaran = String(body.mataPelajaran || 'Umum').trim();
    const items = Array.isArray(body.items) ? body.items : [];

    if (items.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Tidak ada butir jawaban yang dikirim untuk dikoreksi.'
      });
    }

    const sanitizedItems = items.slice(0, 30).map((item: any, idx: number) => ({
      itemKey: String(item.itemKey || item.soalId || `item-${idx}`),
      tipe: String(item.tipe || 'esai'),
      pertanyaan: String(item.pertanyaan || '').slice(0, 1000),
      kunciJawaban: String(item.kunciJawaban || '').slice(0, 1000),
      pembahasan: String(item.pembahasan || '').slice(0, 600),
      bobot: Math.max(1, Number(item.bobot) || 10),
      jawabanSiswa: String(item.jawabanSiswa || '').slice(0, 1500)
    }));

    const prompt = `Anda adalah guru pemeriksa ujian CBT mata pelajaran "${mataPelajaran}" di SMP/MTs Indonesia.
Tugas Anda: Koreksi dan berikan skor yang adil serta objektif (0 hingga bobot maksimal tiap butir soal) berdasarkan kecocokan makna, ketepatan konsep, dan kelengkapan jawaban siswa dibanding kunci/pedoman jawaban.

Aturan penilaian:
1. Jika jawaban siswa kosong atau tidak relevan sama sekali, berikan skor 0.
2. Untuk isian singkat: terima sinonim, perbedaan huruf besar/kecil, atau variasi ejaan kecil yang masih bermakna benar (berikan skor penuh atau proporsional).
3. Untuk esai: berikan skor proporsional (0 sampai bobot maksimal) sesuai poin-poin utama dalam kunci jawaban / pedoman.
4. Sertakan alasanPenilaian singkat (1 kalimat Bahasa Indonesia) untuk setiap itemKey.

Daftar butir jawaban yang harus dikoreksi:
${JSON.stringify(sanitizedItems, null, 2)}`;

    const response = await generateContentWithFallback({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        systemInstruction:
          'Anda adalah guru korektor ujian sekolah yang objektif dan konstruktif. Keluarkan JSON array sesuai skema tanpa teks tambahan.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              itemKey: { type: Type.STRING },
              skorDisarankan: { type: Type.NUMBER },
              alasanPenilaian: { type: Type.STRING }
            },
            required: ['itemKey', 'skorDisarankan', 'alasanPenilaian']
          }
        }
      }
    });

    const cleanedJson = (response.text || '')
      .replace(/^```json\s*/i, '')
      .replace(/```\s*$/i, '')
      .trim();
    const parsed = JSON.parse(cleanedJson);

    if (!Array.isArray(parsed)) {
      throw new Error('Respons AI tidak berbentuk daftar hasil koreksi.');
    }

    const bobotByKey = new Map<string, number>();
    sanitizedItems.forEach(it => bobotByKey.set(it.itemKey, it.bobot));

    const results = parsed.map((entry: any) => {
      const itemKey = String(entry.itemKey || '');
      const maxBobot = bobotByKey.get(itemKey) ?? 10;
      const rawScore = Number(entry.skorDisarankan);
      const clampedScore = Number.isFinite(rawScore)
        ? Math.max(0, Math.min(maxBobot, Math.round(rawScore)))
        : 0;
      return {
        itemKey,
        skorDisarankan: clampedScore,
        alasanPenilaian: String(entry.alasanPenilaian || '').trim()
      };
    });

    return res.json({
      success: true,
      results
    });
  } catch (error: any) {
    const errMsg = error?.message || String(error);
    const isKeyIssue =
      error?.isKeyConfigError ||
      errMsg.includes('GEMINI_API_KEY') ||
      errMsg.includes('API key not valid') ||
      errMsg.includes('API_KEY_INVALID') ||
      errMsg.includes('PERMISSION_DENIED');

    if (isKeyIssue) {
      console.warn('[CBT AI Grading] GEMINI_API_KEY needs verification in Settings > Secrets:', errMsg);
      return res.status(400).json({
        success: false,
        code: 'GEMINI_KEY_MISSING',
        message:
          'GEMINI_API_KEY belum dikonfigurasi atau tidak valid. Silakan periksa atau pilih kunci API pada menu Settings > Secrets di AI Studio.'
      });
    }

    console.warn('[CBT AI Grading] Upstream error:', errMsg);
    return res.status(502).json({
      success: false,
      message: `Gagal menjalankan koreksi otomatis AI: ${errMsg}`
    });
  }
});

// 3. Gemini AI Endpoint for Administrasi Guru (Modul Ajar Deep Learning & Inklusi / ATP / Jurnal / Prota / Prosem)
app.post('/api/ai/generate-administrasi', async (req, res) => {
  let tipe = '';
  let mataPelajaran = '';
  let kelas = '';
  let topik = '';
  let tahunAjaran = '';
  let semester = 'Ganjil';
  try {
    const body = req.body || {};
    tipe = body.tipe;
    mataPelajaran = body.mataPelajaran;
    kelas = body.kelas;
    topik = body.topik;
    tahunAjaran = String(body.tahunAjaran || '').trim() || '2026/2027';
    semester = String(body.semester || '').toLowerCase().includes('genap') ? 'Genap' : 'Ganjil';

    const apiKey = process.env.GEMINI_API_KEY;

    if (tipe === 'modul_ajar') {
      const suggestedAyat = suggestAyatForMateri(mataPelajaran, topik);
      const topikLabel = (topik || '').trim() || getDefaultMateriByMapel(mataPelajaran);
      const semesterRoman = semester === 'Genap' ? 'II (Genap)' : 'I (Ganjil)';
      const prompt = `Anda adalah pakar Pembelajaran Mendalam (Deep Learning) Kemendikdasmen RI sekaligus pendidik di SMP Islam Modern Al Fakhir.
Buatkan **MODUL AJAR** lengkap sesuai **template resmi SMP Islam Modern Al Fakhir** (bagian **A. IDENTITAS**, **B. IDENTIFIKASI**, **C. DESAIN PEMBELAJARAN**, **D. PENGALAMAN BELAJAR** per pertemuan berbasis PJBL, **E. ASESMEN** lengkap dengan Tabel Jenis Asesmen, Rubrik Nilai Asesmen Skor 1–4, Rencana Remedial dan Pengayaan, & Penyesuaian Asesmen Inklusi, serta **F. Refleksi** Guru, Reguler, dan Inklusi).

IDENTITAS WAJIB:
- Mata Pelajaran: "${mataPelajaran}"
- Kelas: "${kelas}"
- Topik/Materi: "${topikLabel}"
- Semester: "${semesterRoman}"
- Tahun Ajaran: "${tahunAjaran}"

ATURAN KONSISTENSI KETAT (SANGAT PENTING):
1. SELURUH isi (elemen CP, materi, tujuan pembelajaran, KKTP SOLO, proyek per pertemuan, tabel asesmen, rubrik skor 1–4, remedial & pengayaan, serta refleksi) WAJIB 100% sesuai dengan mata pelajaran "${mataPelajaran}" dan topik "${topikLabel}". JANGAN PERNAH mencampur materi dari mata pelajaran lain!
2. Integrasi Nilai Islami ("integrasiIslamiList") wajib berisi 3 Ayat Al-Qur'an sahih + 1 Hadits sahih (misalnya HR. Muslim tentang menuntut ilmu) yang relevan dengan "${topikLabel}" (rujukan awal: ${suggestedAyat.surahAyat}), lengkap dengan "teksArab" berharakat sahih dan "terjemahan" ringkas akurat Kemenag RI.
3. "dimensiProfilDetail" memuat 5–6 dimensi dari daftar 8 Dimensi Profil Lulusan: ["Keimanan dan Ketakwaan terhadap Tuhan YME", "Kewargaan", "Penalaran Kritis", "Kreativitas", "Kolaborasi", "Kemandirian", "Kesehatan", "Komunikasi"], masing-masing dengan deskripsi relevansinya pada materi "${topikLabel}".
4. "kktpRegular" memuat 3 indikator KKTP berjenjang taksonomi SOLO: Unistructural, Multi Structural, dan Relasional.
5. "pengalamanPerPertemuan" minimal 3 pertemuan terstruktur (Pertemuan 1 pengenalan/memahami, Pertemuan 2–3 proyek aplikasi bermakna berbasis PJBL, Pertemuan terakhir evaluasi/asesmen sumatif & refleksi) dengan langkah jelas dan aplikatif.
6. "tabelAsesmen" memuat 3 baris: "Asesmen Awal (Formative - awal)", "Asesmen Formatif (Proses)", dan "Asesmen Sumatif (Akhir)" — semuanya khusus materi "${topikLabel}".
7. "rubrikSkorList" memuat 5 aspek penilaian khusus "${topikLabel}" dengan deskriptor Skor 4, 3, 2, dan 1.
8. "rencanaRemedialPengayaan" memuat 7 komponen wajib: "Tujuan", "Kriteria Peserta", "Materi Fokus", "Metode/Strategi", "Instrument", "Waktu", "Penilaian".
9. Kembalikan RAW JSON valid tanpa pembungkus markdown.

Struktur JSON yang WAJIB dihasilkan:
{
  "informasiUmum": {
    "namaPenyusun": "[Nama Penyusun Guru]",
    "namaSekolah": "SMP Islam Modern Al Fakhir",
    "mataPelajaran": "${mataPelajaran}",
    "fase": "D",
    "kelas": "${kelas}",
    "semester": "${semesterRoman}",
    "tahunAjaran": "${tahunAjaran}",
    "alokasiWaktu": "2 x 120 menit (3–4x pertemuan)",
    "materi": "${topikLabel}"
  },
  "ayatAlQuran": {
    "surahAyat": "${suggestedAyat.surahAyat}",
    "teksArab": "Teks Arab berharakat lengkap dan sahih",
    "terjemahan": "Terjemahan Bahasa Indonesia Kemenag RI",
    "kaitanMateri": "Uraian tadabbur mendalam terkait ${topikLabel}"
  },
  "kompetensiAwal": "Narasi 2 paragraf mengenai tahap perkembangan murid kelas ${kelas}, pengalaman awal pada mata pelajaran ${mataPelajaran}, serta rancangan pembelajaran yang aktif dan inklusif untuk materi ${topikLabel}.",
  "materiDetail": "${topikLabel} (uraikan 4–6 sub-materi terperinci dalam tanda kurung).",
  "dimensiProfilLulusan": ["Keimanan dan Ketakwaan terhadap Tuhan YME", "Penalaran Kritis", "Kreativitas", "Kolaborasi", "Kemandirian", "Komunikasi"],
  "profilPelajarPancasila": ["Keimanan dan Ketakwaan terhadap Tuhan YME", "Penalaran Kritis", "Kreativitas", "Kolaborasi", "Kemandirian", "Komunikasi"],
  "dimensiProfilDetail": [
    { "dimensi": "Keimanan dan Ketakwaan terhadap Tuhan YME", "deskripsi": "Penjelasan spesifik kaitannya dengan ${topikLabel}" }
  ],
  "elemenCp": "Nama Elemen Resmi BSKAP untuk mata pelajaran ${mataPelajaran} (contoh sesuai mapel)",
  "capaianPembelajaran": "Uraian Capaian Pembelajaran Fase D resmi mata pelajaran ${mataPelajaran} untuk materi ${topikLabel}.",
  "lintasDisiplinIlmu": "Keterkaitan ${topikLabel} dengan 3–4 mata pelajaran lain (Bahasa Indonesia, PAI, IPA/IPS/Matematika sesuai konteks).",
  "tujuanPembelajaran": [
    "Memahami konsep esensial ${topikLabel}...",
    "Menerapkan keterampilan/teknik ${topikLabel}...",
    "Menghasilkan karya/solusi atau mempresentasikan hasil terkait ${topikLabel}..."
  ],
  "tujuanPembelajaranInklusi": "Tujuan pembelajaran bagi peserta didik inklusi disesuaikan dengan karakteristik dan akomodasi masing-masing tanpa mengurangi esensi capaian pembelajaran ${mataPelajaran}.",
  "kktpRegular": [
    { "nomor": 1, "deskripsi": "Mengidentifikasi konsep dasar ${topikLabel}.", "levelSolo": "Unistructural" },
    { "nomor": 2, "deskripsi": "Mengaplikasikan langkah/teknik pada ${topikLabel}.", "levelSolo": "Multi Structural" },
    { "nomor": 3, "deskripsi": "Mengekspresikan/menganalisis gagasan untuk menghasilkan karya/solusi ${topikLabel}.", "levelSolo": "Relasional" }
  ],
  "kemitraanPembelajaran": "Guru Pendidikan Agama Islam dan guru mata pelajaran serumpun serta orang tua.",
  "kerangkaPembelajaran": {
    "praktikPedagogis": "Project Based Learning (PJBL)",
    "kemitraanPembelajaran": "Guru Pendidikan Agama Islam dan guru mata pelajaran serumpun.",
    "lingkunganPembelajaran": "ruang kelas dan lingkungan sekolah yang aman, nyaman, dan inklusif.",
    "pemanfaatanDigital": "LCD proyektor, Canva, Quizizz/Padlet, Google Classroom, dan tablet/laptop."
  },
  "integrasiIslamiList": [
    { "sumber": "QS. ... (...): ...", "teksArab": "Teks Arab berharakat", "terjemahan": "Terjemahan ringkas" },
    { "sumber": "HR. Muslim", "teksArab": "وَمَنْ سَلَكَ طَرِيقًا يَلْتَمِسُ فِيهِ عِلْمًا، سَهَّلَ اللَّهُ لَهُ بِهِ طَرِيقًا إِلَى الْجَنَّةِ", "terjemahan": "Barang siapa menempuh suatu jalan untuk mencari ilmu, maka Allah akan memudahkan baginya jalan menuju surga." }
  ],
  "saranaPrasarana": ["Laptop/Chromebook", "Proyektor LCD", "LKPD", "Buku Paket ${mataPelajaran}", "Al-Qur'an / Aplikasi Qur'an Digital"],
  "targetPesertaDidik": "Reguler",
  "modelPembelajaran": "Project Based Learning (PJBL)",
  "pemahamanBermakna": "Makna kontekstual mempelajari ${topikLabel} bagi kehidupan sehari-hari.",
  "pertanyaanPemantik": ["Pertanyaan pemantik 1?", "Pertanyaan pemantik 2?"],
  "pengalamanPerPertemuan": [
    {
      "labelPertemuan": "Pertemuan 1 — Memahami & Eksplorasi Konsep",
      "pendahuluan": ["Salam dan berdoa (dipimpin murid secara bergantian).", "Apersepsi dan motivasi...", "Presensi.", "Pertanyaan pemantik...", "Menyampaikan tujuan pembelajaran."],
      "kegiatanAwalMemahami": ["Guru menayangkan video/gambar...", "Tanya jawab lisan...", "Murid mengerjakan LKPD eksplorasi...", "Guru menjelaskan konsep inti ${topikLabel}...", "Kaitan dengan nilai Islami..."],
      "proyekJudul": "Judul proyek spesifik ${topikLabel}",
      "pertanyaanMendasar": ["Langkah 1...", "Langkah 2..."],
      "mendesainProyek": ["Langkah 1...", "Langkah 2...", "Langkah 3..."],
      "menyusunJadwal": ["Guru membimbing murid membagi waktu pengerjaan..."],
      "memantauProyek": ["Guru berkeliling membimbing...", "Murid berkonsultasi..."],
      "menilaiHasilProyek": ["Presentasi/pajang karya...", "Umpan balik guru & apresiasi teman..."],
      "penutupRefleksi": ["Refleksi bersama (lisan/Padlet): \"...\""],
      "tindakLanjut": "Pesan tindak lanjut spesifik untuk pertemuan berikutnya."
    }
  ],
  "tabelAsesmen": [
    { "jenisAsesmen": "Asesmen Awal (Formative - awal)", "teknik": "...", "bentuk": "...", "contohInstrumen": "...", "rubrik": "...", "pedomanPenskoran": "..." },
    { "jenisAsesmen": "Asesmen Formatif (Proses)", "teknik": "...", "bentuk": "...", "contohInstrumen": "...", "rubrik": "...", "pedomanPenskoran": "..." },
    { "jenisAsesmen": "Asesmen Sumatif (Akhir)", "teknik": "...", "bentuk": "...", "contohInstrumen": "...", "rubrik": "...", "pedomanPenskoran": "..." }
  ],
  "rubrikSkorList": [
    { "aspek": "Aspek spesifik ${topikLabel}", "skor4": "...", "skor3": "...", "skor2": "...", "skor1": "..." }
  ],
  "rencanaRemedialPengayaan": [
    { "komponen": "Tujuan", "remedial": "...", "pengayaan": "..." },
    { "komponen": "Kriteria Peserta", "remedial": "Peserta didik dengan nilai < KKTP (misalnya < 70).", "pengayaan": "Peserta didik dengan nilai ≥ 85." },
    { "komponen": "Materi Fokus", "remedial": "...", "pengayaan": "..." },
    { "komponen": "Metode/Strategi", "remedial": "...", "pengayaan": "..." },
    { "komponen": "Instrument", "remedial": "...", "pengayaan": "..." },
    { "komponen": "Waktu", "remedial": "1–2 pertemuan tambahan setelah asesmen sumatif.", "pengayaan": "Dilaksanakan paralel/setelah asesmen sumatif sebagai tantangan tambahan." },
    { "komponen": "Penilaian", "remedial": "Skor remedial minimal 70 jika mampu menyelesaikan tugas dasar dengan benar.", "pengayaan": "Penilaian berbasis proyek; skor pengayaan ≥ 85 dianggap tuntas." }
  ],
  "penyesuaianAsesmenInklusi": [
    "Soal disederhanakan – kalimat lebih pendek dan langsung, tanpa mengurangi inti materi.",
    "Jumlah soal dikurangi – misalnya dari 10 soal menjadi 5 soal inti.",
    "Jawaban disampaikan secara lisan – bagi peserta didik dengan kesulitan menulis/membaca.",
    "Jawaban berupa gambar – menunjuk atau menempel gambar yang sesuai dengan pertanyaan.",
    "Penilaian praktik – menunjukkan pemahaman melalui tindakan langsung sesuai kemampuan peserta didik.",
    "Penilaian observasi – guru mencatat partisipasi dan respons selama kegiatan berlangsung.",
    "Tambahan waktu – diberikan 10–15 menit tambahan untuk menyelesaikan asesmen."
  ],
  "refleksiGuruList": ["Pertanyaan refleksi guru 1?", "Pertanyaan 2?", "Pertanyaan 3?", "Pertanyaan 4?", "Pertanyaan 5?"],
  "refleksiSiswaRegulerList": ["Pernyataan refleksi siswa 1.", "Pernyataan 2.", "Pernyataan 3.", "Pernyataan 4.", "Pernyataan 5."],
  "refleksiSiswaInklusi": "Cara refleksi sederhana untuk peserta didik inklusi (kartu emosi/lisan/pendampingan).",
  "kegiatanPembelajaran": {
    "pendahuluan": { "deskripsi": "Ringkasan pendahuluan", "durasi": "15 Menit" },
    "inti": { "deskripsi": "Ringkasan kegiatan inti PJBL", "durasi": "85 Menit" },
    "penutup": { "deskripsi": "Ringkasan penutup dan refleksi", "durasi": "20 Menit" }
  },
  "asesmen": {
    "diagnostik": "Ringkasan asesmen awal",
    "formatif": "Ringkasan asesmen formatif",
    "sumatif": "Ringkasan asesmen sumatif",
    "teknik": "Tanya jawab, observasi diskusi kelompok, tes tertulis & proyek",
    "instrumen": "Kuis, LKPD, proyek, dan rubrik skor 1–4",
    "rubrik": "Skor 4 Sangat Baik, 3 Baik, 2 Cukup, 1 Kurang",
    "kriteriaPenilaian": "Rentang nilai 85–100=A, 75–84=B, 65–74=C, <65=D"
  },
  "diferensiasi": {
    "konten": "Variasi sumber belajar sesuai kesiapan",
    "proses": "Scaffolding bagi peserta didik inklusi",
    "produk": "Pilihan format karya akhir sesuai minat"
  },
  "remedial": "Ringkasan strategi remedial untuk ${topikLabel}",
  "pengayaan": "Ringkasan strategi pengayaan untuk ${topikLabel}",
  "refleksiGuru": "Ringkasan refleksi guru",
  "refleksiPesertaDidik": "Ringkasan refleksi peserta didik",
  "lampiran": {
    "lkpd": "LKPD Pembelajaran Mendalam untuk ${topikLabel}",
    "bahanBacaan": "Bahan bacaan ringkas ${topikLabel}",
    "rubrik": "Rubrik skor 1–4 dan penyesuaian inklusi",
    "instrumenAsesmen": "Instrumen asesmen akhir ${topikLabel}",
    "daftarPustaka": "Buku Panduan Guru & Siswa ${mataPelajaran} Kemendikdasmen, Panduan Pembelajaran Mendalam 2025, Al-Qur'an dan Terjemahannya Kemenag RI."
  }
}

JANGAN tambahkan teks apa pun di luar objek JSON.`;

      const response = await generateContentWithFallback({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: {
          systemInstruction:
            'Anda adalah generator Modul Ajar resmi SMP Islam Modern Al Fakhir (Kurikulum Nasional / Pembelajaran Mendalam). Wajib keluarkan SATU objek JSON valid yang memuat lengkap: informasiUmum, kompetensiAwal, materiDetail, dimensiProfilDetail, elemenCp, capaianPembelajaran, lintasDisiplinIlmu, tujuanPembelajaran, tujuanPembelajaranInklusi, kktpRegular, kemitraanPembelajaran, kerangkaPembelajaran, integrasiIslamiList, pengalamanPerPertemuan (minimal 3 pertemuan PJBL), tabelAsesmen (3 baris), rubrikSkorList (5 aspek), rencanaRemedialPengayaan (7 komponen), penyesuaianAsesmenInklusi, refleksiGuruList, refleksiSiswaRegulerList, dan refleksiSiswaInklusi. Semua konten harus 100% konsisten dengan mata pelajaran dan topik yang diminta.',
          responseMimeType: 'application/json'
        }
      });

      const cleanedJson = stripMarkdownCodeFence(response.text || '{}');
      let rawParsed: any = {};
      try {
        rawParsed = JSON.parse(cleanedJson);
      } catch {
        rawParsed = {};
      }

      const normalizedModul = normalizeModulAjarContent(rawParsed, {
        mataPelajaran,
        kelas,
        semester,
        tahunAjaran: tahunAjaran || '2026/2027',
        topik: topikLabel,
      });

      return res.json({
        success: true,
        isJson: true,
        data: normalizedModul,
        content: formatModulAjarToPlainText(normalizedModul),
      });
    }

    if (tipe === 'cp') {
      const baseCp = buildOfficialCpData({
        mataPelajaran,
        kelas,
        topik,
        tahunAjaran,
        semester: semester as 'Ganjil' | 'Genap',
      });
      const prompt = `Anda adalah pakar Kurikulum Nasional & BSKAP Kemendikdasmen RI sekaligus pendidik di SMP Islam Modern Al Fakhir.
Buatkan dokumen **CAPAIAN PEMBELAJARAN (CP)** resmi standar BSKAP Kemendikdasmen (Pendekatan Pembelajaran Mendalam) dalam format JSON valid yang rapi dan kontekstual.

Mata Pelajaran: "${mataPelajaran}"
Kelas / Fase: "${kelas}" (${baseCp.identitas.fase})
Fokus Materi / Topik: "${topik || 'Seluruh Elemen Fase D'}"
Semester: "${semester}"
Tahun Ajaran: "${tahunAjaran}"

PENTING:
- Ini adalah dokumen CAPAIAN PEMBELAJARAN (CP), BUKAN Modul Ajar/RPP. Jangan sertakan identitas modul atau langkah pendahuluan/inti/penutup!
- Gunakan struktur resmi BSKAP Kemendikdasmen: Rasional, Tujuan Mata Pelajaran, Karakteristik, Capaian Pembelajaran Umum Akhir Fase, Capaian Pembelajaran Per Elemen (minimal 3–4 elemen resmi mata pelajaran ${mataPelajaran}, dengan penekanan khusus pada topik "${topik || mataPelajaran}"), 8 Dimensi Profil Lulusan, serta Integrasi Nilai Islami (Ayat Al-Qur'an relevan).
- Kembalikan RAW JSON valid tanpa markdown fence sesuai skema berikut:
{
  "formatType": "cp_resmi",
  "identitas": {
    "mataPelajaran": "${mataPelajaran}",
    "satuanPendidikan": "SMP Islam Modern Al Fakhir",
    "fase": "${baseCp.identitas.fase}",
    "kelas": "${kelas}",
    "tahunAjaran": "${tahunAjaran}",
    "semester": "${semester}",
    "namaPenyusun": "Guru Mata Pelajaran",
    "topikFokus": "${topik || `Seluruh Elemen ${mataPelajaran}`}",
    "referensiRegulasi": "Standar Capaian Pembelajaran (CP) BSKAP Kemendikdasmen — Pembelajaran Mendalam"
  },
  "rasional": "Uraian mendalam rasional mata pelajaran dan urgensi topik ${topik || mataPelajaran}.",
  "tujuanMataPelajaran": ["Tujuan 1", "Tujuan 2", "Tujuan 3", "Tujuan 4"],
  "karakteristik": "Karakteristik khas mata pelajaran ${mataPelajaran} beserta penjelasan ruang lingkup elemennya.",
  "capaianUmumFase": "Pada akhir ${baseCp.identitas.fase}, peserta didik mampu ...",
  "elemenList": [
    {
      "elemen": "Nama Elemen Resmi BSKAP",
      "deskripsiCp": "Rumusan Capaian Pembelajaran resmi dan mendalam untuk elemen ini (kaitkan dengan ${topik || mataPelajaran}).",
      "kompetensiInti": "Ringkasan kompetensi kunci",
      "lingkupMateri": "Lingkup materi utama terkait"
    }
  ],
  "dimensiProfilLulusan": ["Keimanan dan Ketakwaan terhadap Tuhan YME", "Penalaran Kritis", "Kreativitas", "Kolaborasi", "Komunikasi"],
  "integrasiNilaiIslami": {
    "surahAyat": "${baseCp.integrasiNilaiIslami.surahAyat}",
    "teksArab": "${baseCp.integrasiNilaiIslami.teksArab}",
    "terjemahan": "${baseCp.integrasiNilaiIslami.terjemahan}",
    "relevansiCp": "Keterkaitan ayat Al-Qur'an dengan pencapaian kompetensi pada mata pelajaran ${mataPelajaran} topik ${topik || mataPelajaran}."
  }
}`;

      const response = await generateContentWithFallback({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: {
          responseMimeType: 'application/json'
        }
      });

      const parsedCp = JSON.parse(response.text || '{}');
      const finalCp = {
        formatType: 'cp_resmi' as const,
        identitas: {
          ...baseCp.identitas,
          ...(parsedCp.identitas || {}),
          mataPelajaran: mataPelajaran || baseCp.identitas.mataPelajaran,
          kelas: kelas || baseCp.identitas.kelas,
          semester,
          tahunAjaran,
          topikFokus: topik || parsedCp.identitas?.topikFokus || baseCp.identitas.topikFokus,
        },
        rasional: parsedCp.rasional || baseCp.rasional,
        tujuanMataPelajaran: Array.isArray(parsedCp.tujuanMataPelajaran) && parsedCp.tujuanMataPelajaran.length > 0
          ? parsedCp.tujuanMataPelajaran
          : baseCp.tujuanMataPelajaran,
        karakteristik: parsedCp.karakteristik || baseCp.karakteristik,
        capaianUmumFase: parsedCp.capaianUmumFase || baseCp.capaianUmumFase,
        elemenList: Array.isArray(parsedCp.elemenList) && parsedCp.elemenList.length > 0
          ? parsedCp.elemenList
          : baseCp.elemenList,
        dimensiProfilLulusan: Array.isArray(parsedCp.dimensiProfilLulusan) && parsedCp.dimensiProfilLulusan.length > 0
          ? parsedCp.dimensiProfilLulusan
          : baseCp.dimensiProfilLulusan,
        integrasiNilaiIslami: {
          surahAyat: parsedCp.integrasiNilaiIslami?.surahAyat || baseCp.integrasiNilaiIslami.surahAyat,
          teksArab: parsedCp.integrasiNilaiIslami?.teksArab || baseCp.integrasiNilaiIslami.teksArab,
          terjemahan: parsedCp.integrasiNilaiIslami?.terjemahan || baseCp.integrasiNilaiIslami.terjemahan,
          relevansiCp: parsedCp.integrasiNilaiIslami?.relevansiCp || baseCp.integrasiNilaiIslami.relevansiCp,
        },
      };

      return res.json({
        success: true,
        isJson: true,
        formatType: 'cp_resmi',
        data: finalCp,
        content: formatCpToPlainText(finalCp),
      });
    }

    if (tipe === 'atp') {
      const baseAtp = buildOfficialAtpData({
        mataPelajaran,
        kelas,
        topik,
        tahunAjaran: tahunAjaran || '2026/2027',
      });
      const prompt = `Anda adalah pakar Kurikulum Nasional & BSKAP Kemendikdasmen RI sekaligus pendidik di SMP Islam Modern Al Fakhir.
Buatkan dokumen resmi **ALUR TUJUAN PEMBELAJARAN (ATP)** yang terstruktur, logis, berjenjang dari konkret ke abstrak, dan siap cetak dalam format JSON valid.

Mata Pelajaran: "${mataPelajaran}"
Kelas / Fase: "${kelas}" (${baseAtp.identitas.fase})
Fokus Topik / Materi Utama: "${topik || baseAtp.identitas.fokusTopik}"
Beban Belajar Standar: ${baseAtp.identitas.jpPerMinggu} JP / Minggu
Tahun Ajaran: "${tahunAjaran || '2026/2027'}"

PENTING:
- Ini adalah dokumen resmi ALUR TUJUAN PEMBELAJARAN (ATP), BUKAN Modul Ajar.
- Susun minimal 3–4 Tujuan Pembelajaran (TP) untuk Semester "Ganjil" dan 3–4 TP untuk Semester "Genap" yang selaras dengan Elemen CP Fase D dan fokus topik "${topik || baseAtp.identitas.fokusTopik}".
- Setiap TP wajib memiliki kodeTp unik (contoh: INF-7.1), rumusan kompetensi + lingkup materi operasional, materiEsensial, alokasiJp realistis, dimensiProfil (dari 8 Dimensi Profil Lulusan), kataKunci, dan strategiAsesmen.
- Sertakan 4–6 istilah kunci pada "glosarium" dan integrasi ayat Al-Qur'an yang relevan dengan materi.
- Kembalikan RAW JSON valid tanpa markdown fence sesuai skema berikut:
{
  "formatType": "atp_resmi",
  "identitas": {
    "mataPelajaran": "${mataPelajaran}",
    "satuanPendidikan": "SMP Islam Modern Al Fakhir",
    "fase": "${baseAtp.identitas.fase}",
    "kelas": "${kelas}",
    "tahunAjaran": "${tahunAjaran || '2026/2027'}",
    "namaPenyusun": "Guru Mata Pelajaran",
    "jpPerMinggu": ${baseAtp.identitas.jpPerMinggu},
    "fokusTopik": "${topik || baseAtp.identitas.fokusTopik}",
    "referensiRegulasi": "Panduan Pembelajaran & Asesmen Kurikulum Nasional Kemendikdasmen • Pembelajaran Mendalam"
  },
  "rasionalAlur": "Penjelasan logika pengurutan ATP dari konsep fondasi menuju aplikasi mendalam.",
  "capaianPembelajaranUmum": "Ringkasan Capaian Pembelajaran (CP) umum Fase D untuk mata pelajaran ini.",
  "daftarAlur": [
    {
      "kodeTp": "TP-1",
      "semester": "Ganjil",
      "elemen": "Nama Elemen CP",
      "tujuanPembelajaran": "Peserta didik mampu ...",
      "materiEsensial": "Lingkup materi pokok dan sub-topik",
      "alokasiJp": 12,
      "dimensiProfil": "Penalaran Kritis, Kreativitas, Kolaborasi",
      "kataKunci": "Kata kunci 1, Kata kunci 2",
      "strategiAsesmen": "Strategi pembelajaran mendalam dan asesmen formatif/sumatif"
    }
  ],
  "glosarium": [
    { "istilah": "Istilah Kunci", "definisi": "Definisi singkat dan jelas." }
  ],
  "catatanImplementasi": "Catatan diferensiasi, fleksibilitas pengurutan, dan keterkaitan dengan Modul Ajar/KKTP.",
  "integrasiNilaiIslami": {
    "surahAyat": "${baseAtp.integrasiNilaiIslami.surahAyat}",
    "teksArab": "${baseAtp.integrasiNilaiIslami.teksArab}",
    "terjemahan": "${baseAtp.integrasiNilaiIslami.terjemahan}",
    "relevansiAtp": "Relevansi ayat Al-Qur'an terhadap alur tujuan pembelajaran."
  }
}`;

      const response = await generateContentWithFallback({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
        },
      });

      const parsedAtp = JSON.parse(response.text || '{}');
      const normalizedAlur =
        Array.isArray(parsedAtp.daftarAlur) && parsedAtp.daftarAlur.length >= 3
          ? parsedAtp.daftarAlur.map((row: any, idx: number) => ({
              kodeTp: String(row.kodeTp || `TP-${idx + 1}`),
              semester:
                row.semester === 'Genap' ||
                String(row.semester).toLowerCase().includes('genap') ||
                String(row.semester) === '2' ||
                String(row.semester) === 'II'
                  ? ('Genap' as const)
                  : ('Ganjil' as const),
              elemen: String(row.elemen || `Elemen ${idx + 1}`),
              tujuanPembelajaran: String(row.tujuanPembelajaran || '-'),
              materiEsensial: String(row.materiEsensial || '-'),
              alokasiJp: Math.max(2, Number(row.alokasiJp) || baseAtp.identitas.jpPerMinggu * 3),
              dimensiProfil: String(row.dimensiProfil || 'Penalaran Kritis, Kreativitas'),
              kataKunci: String(row.kataKunci || '-'),
              strategiAsesmen: String(row.strategiAsesmen || 'Asesmen formatif, LKPD, dan rubrik proyek.'),
            }))
          : baseAtp.daftarAlur;

      const normalizedGlosarium =
        Array.isArray(parsedAtp.glosarium) && parsedAtp.glosarium.length > 0
          ? parsedAtp.glosarium
              .map((g: any) => ({
                istilah: String(g.istilah || '').trim(),
                definisi: String(g.definisi || '').trim(),
              }))
              .filter((g: any) => g.istilah || g.definisi)
          : baseAtp.glosarium;

      const finalAtp = {
        formatType: 'atp_resmi' as const,
        identitas: {
          ...baseAtp.identitas,
          ...(parsedAtp.identitas || {}),
          mataPelajaran: mataPelajaran || baseAtp.identitas.mataPelajaran,
          kelas: kelas || baseAtp.identitas.kelas,
          tahunAjaran,
          jpPerMinggu: Number(parsedAtp.identitas?.jpPerMinggu) || baseAtp.identitas.jpPerMinggu,
          fokusTopik: topik || parsedAtp.identitas?.fokusTopik || baseAtp.identitas.fokusTopik,
        },
        rasionalAlur: parsedAtp.rasionalAlur || baseAtp.rasionalAlur,
        capaianPembelajaranUmum:
          parsedAtp.capaianPembelajaranUmum || baseAtp.capaianPembelajaranUmum,
        daftarAlur: normalizedAlur,
        glosarium: normalizedGlosarium,
        catatanImplementasi: parsedAtp.catatanImplementasi || baseAtp.catatanImplementasi,
        integrasiNilaiIslami: {
          surahAyat:
            parsedAtp.integrasiNilaiIslami?.surahAyat || baseAtp.integrasiNilaiIslami.surahAyat,
          teksArab:
            parsedAtp.integrasiNilaiIslami?.teksArab || baseAtp.integrasiNilaiIslami.teksArab,
          terjemahan:
            parsedAtp.integrasiNilaiIslami?.terjemahan || baseAtp.integrasiNilaiIslami.terjemahan,
          relevansiAtp:
            parsedAtp.integrasiNilaiIslami?.relevansiAtp ||
            baseAtp.integrasiNilaiIslami.relevansiAtp,
        },
      };

      return res.json({
        success: true,
        isJson: true,
        formatType: 'atp_resmi',
        data: finalAtp,
        content: formatAtpToPlainText(finalAtp),
      });
    }

    if (tipe === 'kktp') {
      const baseKktp = buildOfficialKktpData({
        mataPelajaran,
        kelas,
        topik,
        tahunAjaran,
        semester: semester as 'Ganjil' | 'Genap',
      });
      const prompt = `Anda adalah pakar Asesmen Kurikulum Nasional & Panduan Pembelajaran dan Asesmen (PPA) BSKAP Kemendikdasmen RI sekaligus pendidik di SMP Islam Modern Al Fakhir.
Buatkan dokumen resmi **KKTP (KRITERIA KETERCAPAIAN TUJUAN PEMBELAJARAN)** dalam format JSON valid yang terstruktur, spesifik, dan siap digunakan oleh guru.

Mata Pelajaran: "${mataPelajaran}"
Kelas / Fase: "${kelas}" (${baseKktp.identitas.fase})
Topik / Materi Pokok: "${topik || baseKktp.identitas.topikMateri}"
Semester: "${semester}"
Tahun Ajaran: "${tahunAjaran}"

PENTING:
- Ini adalah dokumen resmi KKTP (Kriteria Ketercapaian Tujuan Pembelajaran), BUKAN Modul Ajar.
- Susun lengkap mengikuti 3 pendekatan resmi PPA Kemendikdasmen:
  1. Tujuan Pembelajaran (TP) spesifik yang diukur (3–4 TP operasional).
  2. Rubrik Penilaian 4 Level Penguasaan (Baru Berkembang, Layak, Cakap, Mahir) dengan 4 aspek penilaian yang konkret dan terukur sesuai materi "${topik || baseKktp.identitas.topikMateri}".
  3. Skala Interval Nilai (0–40%, 41–65%, 66–85%, 86–100%) lengkap dengan predikat, status ketuntasan ("Belum Tuntas" atau "Tuntas"), dan rencana tindak lanjut intervensi yang spesifik.
  4. Deskripsi Kriteria (Memadai / Tidak Memadai), Keputusan Ketuntasan, Strategi Remedial & Pengayaan, serta Integrasi Nilai Islami (Ayat Al-Qur'an relevan).
- Kembalikan RAW JSON valid tanpa markdown fence sesuai skema berikut:
{
  "formatType": "kktp_resmi",
  "identitas": {
    "mataPelajaran": "${mataPelajaran}",
    "satuanPendidikan": "SMP Islam Modern Al Fakhir",
    "fase": "${baseKktp.identitas.fase}",
    "kelas": "${kelas}",
    "tahunAjaran": "${tahunAjaran}",
    "semester": "${semester}",
    "namaPenyusun": "Guru Mata Pelajaran",
    "topikMateri": "${topik || baseKktp.identitas.topikMateri}",
    "pendekatanUtama": "Kombinasi Rubrik 4 Level, Interval Nilai, & Deskripsi Kriteria",
    "batasMinimalPersen": 66,
    "referensiRegulasi": "Panduan Pembelajaran dan Asesmen (PPA) BSKAP Kemendikdasmen — Pembelajaran Mendalam"
  },
  "capaianPembelajaranRingkas": "Rumusan CP ringkas yang menjadi acuan KKTP ini.",
  "tujuanPembelajaran": ["TP 1: ...", "TP 2: ...", "TP 3: ...", "TP 4: ..."],
  "rubrikPenilaian": [
    {
      "aspek": "Nama Aspek / Indikator Penilaian",
      "baruBerkembang": "Deskripsi level Baru Berkembang (Skor 1)",
      "layak": "Deskripsi level Layak (Skor 2)",
      "cakap": "Deskripsi level Cakap / Tuntas (Skor 3)",
      "mahir": "Deskripsi level Mahir / Melampaui (Skor 4)"
    }
  ],
  "intervalNilai": [
    {
      "rentang": "0 – 40%",
      "predikat": "Baru Berkembang (Perlu Bimbingan)",
      "ketuntasan": "Belum Tuntas",
      "tindakLanjut": "Remedial di seluruh bagian..."
    }
  ],
  "deskripsiKriteria": [
    {
      "kriteria": "Nama Aspek",
      "targetMemadai": "Bukti ketercapaian kategori Memadai"
    }
  ],
  "keputusanKetuntasan": "Ketentuan pengambilan keputusan ketercapaian tujuan pembelajaran.",
  "strategiRemedial": "Rencana program remedial spesifik untuk materi ${topik || baseKktp.identitas.topikMateri}.",
  "strategiPengayaan": "Rencana program pengayaan HOTS untuk materi ${topik || baseKktp.identitas.topikMateri}.",
  "integrasiNilaiIslami": {
    "surahAyat": "${baseKktp.integrasiNilaiIslami.surahAyat}",
    "teksArab": "${baseKktp.integrasiNilaiIslami.teksArab}",
    "terjemahan": "${baseKktp.integrasiNilaiIslami.terjemahan}",
    "relevansiKktp": "Relevansi ayat dengan ketuntasan kompetensi dan akhlak belajar."
  }
}`;

      const response = await generateContentWithFallback({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
        },
      });

      const parsedKktp = JSON.parse(response.text || '{}');
      const rubrikFinal =
        Array.isArray(parsedKktp.rubrikPenilaian) && parsedKktp.rubrikPenilaian.length > 0
          ? parsedKktp.rubrikPenilaian
          : baseKktp.rubrikPenilaian;

      const finalKktp = {
        formatType: 'kktp_resmi' as const,
        identitas: {
          ...baseKktp.identitas,
          ...(parsedKktp.identitas || {}),
          mataPelajaran: mataPelajaran || baseKktp.identitas.mataPelajaran,
          kelas: kelas || baseKktp.identitas.kelas,
          semester,
          tahunAjaran,
          topikMateri: topik || parsedKktp.identitas?.topikMateri || baseKktp.identitas.topikMateri,
          batasMinimalPersen: Number(parsedKktp.identitas?.batasMinimalPersen) || 66,
        },
        capaianPembelajaranRingkas:
          parsedKktp.capaianPembelajaranRingkas || baseKktp.capaianPembelajaranRingkas,
        tujuanPembelajaran:
          Array.isArray(parsedKktp.tujuanPembelajaran) && parsedKktp.tujuanPembelajaran.length > 0
            ? parsedKktp.tujuanPembelajaran
            : baseKktp.tujuanPembelajaran,
        rubrikPenilaian: rubrikFinal,
        intervalNilai:
          Array.isArray(parsedKktp.intervalNilai) && parsedKktp.intervalNilai.length > 0
            ? parsedKktp.intervalNilai
            : baseKktp.intervalNilai,
        deskripsiKriteria:
          Array.isArray(parsedKktp.deskripsiKriteria) && parsedKktp.deskripsiKriteria.length > 0
            ? parsedKktp.deskripsiKriteria
            : rubrikFinal.map((r: any) => ({ kriteria: r.aspek, targetMemadai: r.cakap })),
        keputusanKetuntasan: parsedKktp.keputusanKetuntasan || baseKktp.keputusanKetuntasan,
        strategiRemedial: parsedKktp.strategiRemedial || baseKktp.strategiRemedial,
        strategiPengayaan: parsedKktp.strategiPengayaan || baseKktp.strategiPengayaan,
        integrasiNilaiIslami: {
          surahAyat: parsedKktp.integrasiNilaiIslami?.surahAyat || baseKktp.integrasiNilaiIslami.surahAyat,
          teksArab: parsedKktp.integrasiNilaiIslami?.teksArab || baseKktp.integrasiNilaiIslami.teksArab,
          terjemahan: parsedKktp.integrasiNilaiIslami?.terjemahan || baseKktp.integrasiNilaiIslami.terjemahan,
          relevansiKktp:
            parsedKktp.integrasiNilaiIslami?.relevansiKktp || baseKktp.integrasiNilaiIslami.relevansiKktp,
        },
      };

      return res.json({
        success: true,
        isJson: true,
        formatType: 'kktp_resmi',
        data: finalKktp,
        content: formatKktpToPlainText(finalKktp),
      });
    }

    if (tipe === 'prota') {
      const baseProta = buildOfficialProtaData({
        mataPelajaran,
        kelas,
        topik,
        tahunAjaran: tahunAjaran || '2026/2027',
      });
      const prompt = `Anda adalah pakar Kurikulum Nasional & BSKAP Kemendikdasmen RI sekaligus pendidik di SMP Islam Modern Al Fakhir.
Buatkan dokumen resmi **PROGRAM TAHUNAN (PROTA)** 1 Tahun Pelajaran (Semester I Ganjil & Semester II Genap) dalam format JSON valid yang terstruktur, realistis sesuai kalender pendidikan 36 minggu efektif (18 minggu Ganjil + 18 minggu Genap), dan siap cetak.

Mata Pelajaran: "${mataPelajaran}"
Kelas / Fase: "${kelas}" (${baseProta.identitas.fase})
Fokus / Tema Tahunan: "${topik || baseProta.identitas.fokusTahunan}"
Beban Belajar Standar: ${baseProta.identitas.jpPerMinggu} JP / Minggu (Target Semester Ganjil: ${baseProta.identitas.jpPerMinggu * baseProta.identitas.mingguEfektifGanjil} JP, Semester Genap: ${baseProta.identitas.jpPerMinggu * baseProta.identitas.mingguEfektifGenap} JP)
Tahun Ajaran: "${tahunAjaran || '2026/2027'}"

PENTING:
- Ini adalah dokumen resmi PROGRAM TAHUNAN (PROTA), BUKAN Modul Ajar.
- Susun minimal 4–6 baris unit untuk Semester "Ganjil" (Juli–Desember) dan minimal 4–6 baris unit untuk Semester "Genap" (Januari–Juni), termasuk ASTS dan SAS/SAT.
- Pastikan jumlah alokasiJp seluruh baris Semester Ganjil mendekati/sama dengan ${baseProta.identitas.jpPerMinggu * baseProta.identitas.mingguEfektifGanjil} JP dan Semester Genap mendekati/sama dengan ${baseProta.identitas.jpPerMinggu * baseProta.identitas.mingguEfektifGenap} JP.
- Kembalikan RAW JSON valid tanpa markdown fence sesuai skema berikut:
{
  "formatType": "prota_resmi",
  "identitas": {
    "mataPelajaran": "${mataPelajaran}",
    "satuanPendidikan": "SMP Islam Modern Al Fakhir",
    "fase": "${baseProta.identitas.fase}",
    "kelas": "${kelas}",
    "tahunAjaran": "${tahunAjaran || '2026/2027'}",
    "namaPenyusun": "Guru Mata Pelajaran",
    "jpPerMinggu": ${baseProta.identitas.jpPerMinggu},
    "mingguEfektifGanjil": ${baseProta.identitas.mingguEfektifGanjil},
    "mingguEfektifGenap": ${baseProta.identitas.mingguEfektifGenap},
    "fokusTahunan": "${topik || baseProta.identitas.fokusTahunan}",
    "referensiRegulasi": "Struktur Kurikulum Nasional Kemendikdasmen • 36 Minggu Efektif Pertahun Ajaran"
  },
  "capaianUmumTahunan": "Ringkasan capaian kompetensi peserta didik selama 1 tahun pelajaran.",
  "distribusiSemester": [
    {
      "semester": "Ganjil",
      "elemen": "Nama Elemen / Bab",
      "tujuanPembelajaran": "Uraian Alur Tujuan Pembelajaran / lingkup materi pokok",
      "alokasiJp": 12,
      "bulanPelaksanaan": "Juli – Agustus",
      "keterangan": "Intrakurikuler • Modul Mendalam"
    }
  ],
  "catatanPelaksanaan": "Catatan kalender pendidikan dan fleksibilitas pelaksanaan Prota.",
  "integrasiNilaiIslami": {
    "surahAyat": "${baseProta.integrasiNilaiIslami.surahAyat}",
    "teksArab": "${baseProta.integrasiNilaiIslami.teksArab}",
    "terjemahan": "${baseProta.integrasiNilaiIslami.terjemahan}",
    "relevansiProta": "Relevansi ayat Al-Qur'an terhadap perencanaan pembelajaran selama 1 tahun."
  }
}`;

      const response = await generateContentWithFallback({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
        },
      });

      const parsedProta = JSON.parse(response.text || '{}');
      const normalizedRows =
        Array.isArray(parsedProta.distribusiSemester) && parsedProta.distribusiSemester.length >= 4
          ? parsedProta.distribusiSemester.map((row: any) => ({
              semester: (row.semester === 'Genap' || String(row.semester).toLowerCase().includes('genap') || String(row.semester) === '2' || String(row.semester) === 'II') ? 'Genap' as const : 'Ganjil' as const,
              elemen: String(row.elemen || 'Unit Pembelajaran'),
              tujuanPembelajaran: String(row.tujuanPembelajaran || '-'),
              alokasiJp: Math.max(2, Number(row.alokasiJp) || baseProta.identitas.jpPerMinggu * 2),
              bulanPelaksanaan: String(row.bulanPelaksanaan || '-'),
              keterangan: String(row.keterangan || 'Intrakurikuler'),
            }))
          : baseProta.distribusiSemester;

      const finalProta = {
        formatType: 'prota_resmi' as const,
        identitas: {
          ...baseProta.identitas,
          ...(parsedProta.identitas || {}),
          mataPelajaran: mataPelajaran || baseProta.identitas.mataPelajaran,
          kelas: kelas || baseProta.identitas.kelas,
          tahunAjaran,
          jpPerMinggu: Number(parsedProta.identitas?.jpPerMinggu) || baseProta.identitas.jpPerMinggu,
          mingguEfektifGanjil: Number(parsedProta.identitas?.mingguEfektifGanjil) || baseProta.identitas.mingguEfektifGanjil,
          mingguEfektifGenap: Number(parsedProta.identitas?.mingguEfektifGenap) || baseProta.identitas.mingguEfektifGenap,
          fokusTahunan: topik || parsedProta.identitas?.fokusTahunan || baseProta.identitas.fokusTahunan,
        },
        capaianUmumTahunan: parsedProta.capaianUmumTahunan || baseProta.capaianUmumTahunan,
        distribusiSemester: normalizedRows,
        catatanPelaksanaan: parsedProta.catatanPelaksanaan || baseProta.catatanPelaksanaan,
        integrasiNilaiIslami: {
          surahAyat: parsedProta.integrasiNilaiIslami?.surahAyat || baseProta.integrasiNilaiIslami.surahAyat,
          teksArab: parsedProta.integrasiNilaiIslami?.teksArab || baseProta.integrasiNilaiIslami.teksArab,
          terjemahan: parsedProta.integrasiNilaiIslami?.terjemahan || baseProta.integrasiNilaiIslami.terjemahan,
          relevansiProta: parsedProta.integrasiNilaiIslami?.relevansiProta || baseProta.integrasiNilaiIslami.relevansiProta,
        },
      };

      return res.json({
        success: true,
        isJson: true,
        formatType: 'prota_resmi',
        data: finalProta,
        content: formatProtaToPlainText(finalProta),
      });
    }

    if (tipe === 'prosem') {
      const baseProsem = buildOfficialProsemData({
        mataPelajaran,
        kelas,
        semester,
        topik,
        tahunAjaran: tahunAjaran || '2026/2027',
      });
      const semMonths =
        baseProsem.identitas.semester === 'Genap'
          ? ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni']
          : ['Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

      const prompt = `Anda adalah pakar Kurikulum Nasional & BSKAP Kemendikdasmen RI sekaligus pendidik di SMP Islam Modern Al Fakhir.
Buatkan dokumen resmi **PROGRAM SEMESTER (PROSEM)** Semester ${baseProsem.identitas.semester} (${semMonths.join(', ')}) dalam format JSON valid yang memuat **Rincian Pekan Efektif (RPE)** dan **Matriks Distribusi Mingguan (Bulan × M1..M4)** yang siap cetak.

Mata Pelajaran: "${mataPelajaran}"
Kelas / Fase: "${kelas}" (${baseProsem.identitas.fase})
Semester: "${baseProsem.identitas.semester}" (${semMonths[0]} s.d. ${semMonths[semMonths.length - 1]})
Beban Belajar Standar: ${baseProsem.identitas.jpPerMinggu} JP / Minggu
Fokus Semester: "${topik || baseProsem.identitas.fokusSemester}"
Tahun Ajaran: "${tahunAjaran || '2026/2027'}"

PENTING:
- Ini adalah dokumen resmi PROGRAM SEMESTER (PROSEM), BUKAN Modul Ajar.
- Format key pada objek "mingguAktif" HARUS menggunakan format "<NamaBulan>_M<1|2|3|4>", contoh: "${semMonths[0]}_M3": ${baseProsem.identitas.jpPerMinggu}, "${semMonths[1]}_M1": ${baseProsem.identitas.jpPerMinggu}.
- Total minggu efektif (jumlah seluruh pekan efektif di rincianPekanEfektif) idealnya 18 pekan (= ${18 * baseProsem.identitas.jpPerMinggu} JP).
- Kembalikan RAW JSON valid tanpa markdown fence sesuai skema berikut:
{
  "formatType": "prosem_resmi",
  "identitas": {
    "mataPelajaran": "${mataPelajaran}",
    "satuanPendidikan": "SMP Islam Modern Al Fakhir",
    "fase": "${baseProsem.identitas.fase}",
    "kelas": "${kelas}",
    "semester": "${baseProsem.identitas.semester}",
    "tahunAjaran": "${tahunAjaran || '2026/2027'}",
    "namaPenyusun": "Guru Mata Pelajaran",
    "jpPerMinggu": ${baseProsem.identitas.jpPerMinggu},
    "fokusSemester": "${topik || baseProsem.identitas.fokusSemester}",
    "referensiRegulasi": "${baseProsem.identitas.referensiRegulasi}"
  },
  "rincianPekanEfektif": ${JSON.stringify(baseProsem.rincianPekanEfektif)},
  "distribusiMingguan": [
    {
      "elemen": "Nama Elemen / Unit",
      "tujuanPembelajaran": "Rumusan ATP / lingkup materi pokok",
      "alokasiJp": ${baseProsem.identitas.jpPerMinggu * 4},
      "mingguAktif": { "${semMonths[0]}_M3": ${baseProsem.identitas.jpPerMinggu}, "${semMonths[0]}_M4": ${baseProsem.identitas.jpPerMinggu}, "${semMonths[1]}_M1": ${baseProsem.identitas.jpPerMinggu}, "${semMonths[1]}_M2": ${baseProsem.identitas.jpPerMinggu} },
      "jenisKegiatan": "Intrakurikuler",
      "keterangan": "Intrakurikuler • Modul Mendalam"
    }
  ],
  "catatanPelaksanaan": "Catatan kalender pendidikan dan fleksibilitas pelaksanaan Prosem.",
  "integrasiNilaiIslami": {
    "surahAyat": "${baseProsem.integrasiNilaiIslami.surahAyat}",
    "teksArab": "${baseProsem.integrasiNilaiIslami.teksArab}",
    "terjemahan": "${baseProsem.integrasiNilaiIslami.terjemahan}",
    "relevansiProsem": "Relevansi ayat Al-Qur'an terhadap pelaksanaan pembelajaran semester ini."
  }
}`;

      const response = await generateContentWithFallback({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
        },
      });

      const parsedProsem = JSON.parse(response.text || '{}');
      const jpMg = Number(parsedProsem.identitas?.jpPerMinggu) || baseProsem.identitas.jpPerMinggu;

      const normalizedDistribusi =
        Array.isArray(parsedProsem.distribusiMingguan) && parsedProsem.distribusiMingguan.length >= 3
          ? parsedProsem.distribusiMingguan.map((row: any, idx: number) => {
              const rawWeeks = row.mingguAktif && typeof row.mingguAktif === 'object' ? row.mingguAktif : {};
              const cleanedWeeks: Record<string, number> = {};
              Object.entries(rawWeeks).forEach(([k, v]) => {
                const num = Number(v);
                if (num > 0) cleanedWeeks[k] = num;
              });
              const fallbackRow = baseProsem.distribusiMingguan[idx % baseProsem.distribusiMingguan.length];
              const finalWeeks =
                Object.keys(cleanedWeeks).length > 0 ? cleanedWeeks : fallbackRow.mingguAktif;
              const sumJp = Object.values(finalWeeks).reduce((s, v) => s + v, 0);
              const rawJenis = String(row.jenisKegiatan || '');
              const jenisKegiatan: 'Intrakurikuler' | 'Asesmen' | 'Proyek' | 'Remedial' =
                rawJenis === 'Asesmen' || rawJenis === 'Proyek' || rawJenis === 'Remedial'
                  ? rawJenis
                  : 'Intrakurikuler';
              return {
                elemen: String(row.elemen || fallbackRow.elemen),
                tujuanPembelajaran: String(row.tujuanPembelajaran || fallbackRow.tujuanPembelajaran),
                alokasiJp: sumJp || Number(row.alokasiJp) || jpMg * 2,
                mingguAktif: finalWeeks,
                jenisKegiatan,
                keterangan: String(row.keterangan || 'Intrakurikuler'),
              };
            })
          : baseProsem.distribusiMingguan;

      const finalProsem = {
        formatType: 'prosem_resmi' as const,
        identitas: {
          ...baseProsem.identitas,
          ...(parsedProsem.identitas || {}),
          mataPelajaran: mataPelajaran || baseProsem.identitas.mataPelajaran,
          kelas: kelas || baseProsem.identitas.kelas,
          semester: baseProsem.identitas.semester,
          tahunAjaran,
          jpPerMinggu: jpMg,
          fokusSemester: topik || parsedProsem.identitas?.fokusSemester || baseProsem.identitas.fokusSemester,
        },
        rincianPekanEfektif:
          Array.isArray(parsedProsem.rincianPekanEfektif) && parsedProsem.rincianPekanEfektif.length === 6
            ? parsedProsem.rincianPekanEfektif
            : baseProsem.rincianPekanEfektif,
        distribusiMingguan: normalizedDistribusi,
        catatanPelaksanaan: parsedProsem.catatanPelaksanaan || baseProsem.catatanPelaksanaan,
        integrasiNilaiIslami: {
          surahAyat: parsedProsem.integrasiNilaiIslami?.surahAyat || baseProsem.integrasiNilaiIslami.surahAyat,
          teksArab: parsedProsem.integrasiNilaiIslami?.teksArab || baseProsem.integrasiNilaiIslami.teksArab,
          terjemahan: parsedProsem.integrasiNilaiIslami?.terjemahan || baseProsem.integrasiNilaiIslami.terjemahan,
          relevansiProsem: parsedProsem.integrasiNilaiIslami?.relevansiProsem || baseProsem.integrasiNilaiIslami.relevansiProsem,
        },
      };

      return res.json({
        success: true,
        isJson: true,
        formatType: 'prosem_resmi',
        data: finalProsem,
        content: formatProsemToPlainText(finalProsem),
      });
    }

    let customInstructions = '';
    if (tipe === 'modul_ajar') {
      // Fallback for non-JSON or other logic paths
      customInstructions = `Format WAJIB Mengikuti Standar Template Modul Ajar Pembelajaran Mendalam (Deep Learning) & Inklusif 2026/2027 dengan sisipan Ayat Al-Qur'an sesuai materi.`;
    }
 else {
      customInstructions = `Berikan isi dokumen resmi yang rapi, profesional, terstruktur dengan huruf kapital untuk judul bagian (tanpa simbol markdown # atau **), sesuai standar administrasi Kurikulum Nasional (Identitas, Uraian Inti sesuai jenis dokumen "${tipe}", serta Pengesahan).`;
    }

    const prompt = `Anda adalah konsultan Kurikulum Nasional & Pembelajaran Mendalam Kementerian Pendidikan Indonesia.
Buatkan draf dokumen Administrasi Guru tipe: "${tipe}" untuk Mata Pelajaran "${mataPelajaran}", Kelas "${kelas}", Topik/Capaian "${topik || 'Standard Kurikulum Nasional'}", Semester "${semester}", Tahun Ajaran "${tahunAjaran}".

${customInstructions}

Format output lengkap dalam Bahasa Indonesia yang sangat rapi, jelas, dan siap pakai.`;

    const response = await generateContentWithFallback({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });

    return res.json({ success: true, content: response.text });

  } catch (error: any) {
    console.log('[Administrasi AI Generator] Using Pembelajaran Mendalam smart template generator.');
    
    if (tipe === 'modul_ajar') {
      const topikLabel = topik || 'Materi Pokok';
      const mapelLabel = mataPelajaran || 'Umum';
      const ayat = suggestAyatForMateri(mapelLabel, topikLabel);
      const fallbackData = {
        informasiUmum: {
          namaPenyusun: "Guru Pengampu Mapel",
          namaSekolah: "SMP Islam Modern Al Fakhir",
          mataPelajaran: mapelLabel,
          fase: "D",
          kelas: kelas || "VII",
          semester: "Ganjil",
          tahunAjaran: tahunAjaran || "2026/2027",
          alokasiWaktu: "2 JP (2 x 40 Menit)",
          materi: topikLabel
        },
        ayatAlQuran: ayat,
        kompetensiAwal: `Peserta didik telah memiliki pengetahuan awal terkait dasar-dasar ${mapelLabel} dan kesiapan belajar untuk mendalami materi ${topikLabel} secara kontekstual serta inklusif.`,
        dimensiProfilLulusan: [
          "Keimanan dan Ketakwaan terhadap Tuhan YME",
          "Penalaran Kritis",
          "Kreativitas",
          "Kolaborasi",
          "Komunikasi"
        ],
        profilPelajarPancasila: [
          "Keimanan dan Ketakwaan terhadap Tuhan YME",
          "Penalaran Kritis",
          "Kreativitas",
          "Kolaborasi",
          "Komunikasi"
        ],
        capaianPembelajaran: `Peserta didik mampu memahami konsep esensial, menganalisis permasalahan nyata, serta mengaplikasikan materi ${topikLabel} dalam mata pelajaran ${mapelLabel} secara kritis, kreatif, dan bertanggung jawab.`,
        lintasDisiplinIlmu: `Terintegrasi dengan Pendidikan Agama Islam (tadabbur ${ayat.surahAyat}), Bahasa Indonesia (komunikasi presentasi), serta literasi digital dalam kehidupan sehari-hari.`,
        kerangkaPembelajaran: {
          praktikPedagogis: `Problem-Based Learning & Inquiry terintegrasi Pembelajaran Mendalam (Memahami, Mengaplikasi, Merefleksi) untuk materi ${topikLabel}.`,
          kemitraanPembelajaran: "Kolaborasi antar-peserta didik (tutor sebaya), guru mata pelajaran serumpun, dan dukungan orang tua dalam refleksi di rumah.",
          lingkunganPembelajaran: "Ruang kelas/laboratorium yang kondusif, inklusif, aman untuk berpendapat, serta mendukung interaksi kolaboratif dan budaya tadabbur.",
          pemanfaatanDigital: "Penggunaan presentasi interaktif, simulasi/video pembelajaran, Al-Qur'an digital, serta LKPD digital untuk mendokumentasikan karya."
        },
        saranaPrasarana: ["Laptop/Chromebook", "Koneksi Internet", "Proyektor LCD", "Al-Qur'an / Aplikasi Qur'an Digital", "LKPD Pembelajaran Mendalam"],
        targetPesertaDidik: "Reguler",
        modelPembelajaran: "Problem Based Learning (Pembelajaran Mendalam)",
        tujuanPembelajaran: [
          `Menjelaskan konsep esensial ${topikLabel} secara mendalam dan mengaitkannya dengan pesan ${ayat.surahAyat}.`,
          `Menganalisis dan mengaplikasikan ${topikLabel} untuk menyelesaikan studi kasus nyata secara kolaboratif.`,
          `Merefleksikan kebermanfaatan ${topikLabel} dengan menunjukkan penalaran kritis, kreativitas, dan akhlak mulia.`
        ],
        pemahamanBermakna: `Penguasaan materi ${topikLabel} membekali peserta didik untuk berpikir sistematis, memecahkan masalah nyata secara bijak, serta mengamalkan nilai ${ayat.surahAyat} demi kemaslahatan bersama.`,
        pertanyaanPemantik: [
          `Bagaimana peran ${topikLabel} dalam aktivitas kita sehari-hari, dan apa dampaknya jika tidak dipahami dengan baik?`,
          `Apa hikmah yang dapat kita ambil dari ${ayat.surahAyat} untuk diterapkan saat mempelajari dan mempraktikkan ${topikLabel}?`
        ],
        pengalamanBelajarMendalam: {
          prinsipPembelajaran: [...PRINSIP_PEMBELAJARAN_MENDALAM],
          memahami: `Berkesadaran & Bermakna: Peserta didik mengkaji konsep inti ${topikLabel} melalui studi fenomena nyata, pembacaan serta tadabbur ${ayat.surahAyat}, dan tanya jawab konseptual untuk membangun pemahaman mendalam.`,
          mengaplikasi: `Bermakna & Menggembirakan: Peserta didik berkolaborasi dalam kelompok inklusif untuk mempraktikkan/merancang solusi kasus nyata berbasis ${topikLabel}, kemudian menyajikan karyanya secara interaktif.`,
          merefleksi: `Berkesadaran & Bermakna: Peserta didik mengevaluasi proses belajar, menuliskan pemahaman kunci serta nilai iman dari ${ayat.surahAyat}, dan merumuskan aksi nyata penerapan materi.`
        },
        kegiatanPembelajaran: {
          pendahuluan: {
            deskripsi: `1. Guru membuka kelas dengan salam, doa, dan latihan fokus singkat agar siswa belajar secara berkesadaran (Mindful).\n2. Tadabbur Ayat Al-Qur'an: Membaca dan mengaitkan pesan ${ayat.surahAyat} dengan materi ${topikLabel}.\n3. Apersepsi kontekstual, asesmen awal kesiapan belajar, dan penyampaian tujuan pembelajaran mendalam.`,
            durasi: "15 Menit"
          },
          inti: {
            deskripsi: `A. TAHAP MEMAHAMI (Berkesadaran & Bermakna)\n1. Peserta didik mengamati studi kasus nyata tentang ${topikLabel} dan mengidentifikasi konsep kuncinya.\n2. Diskusi terpimpin untuk menghubungkan konsep materi dengan pengalaman sehari-hari dan nilai ${ayat.surahAyat}.\n\nB. TAHAP MENGAPLIKASI (Bermakna & Menggembirakan)\n3. Dalam kelompok kolaboratif inklusif, peserta didik menyelesaikan tantangan/proyek nyata berbasis ${topikLabel} dengan diferensiasi proses & produk.\n4. Presentasi karya kelompok dan saling memberi umpan balik konstruktif.\n\nC. TAHAP MEREFLEKSI (Berkesadaran)\n5. Peserta didik mengonfirmasi pemahaman baru, mengevaluasi strategi pemecahan masalah, dan menyimpulkan makna pembelajaran.`,
            durasi: "50 Menit"
          },
          penutup: {
            deskripsi: `1. Guru dan peserta didik menyimpulkan konsep inti ${topikLabel} beserta hikmah ${ayat.surahAyat}.\n2. Refleksi pribadi peserta didik mengenai hal paling bermakna dan menggembirakan hari ini.\n3. Penyampaian umpan balik, tindak lanjut (remedial/pengayaan), doa penutup, dan salam.`,
            durasi: "15 Menit"
          }
        },
        asesmen: {
          diagnostik: "Asesmen Awal: Pertanyaan pemantik lisan dan kuis singkat untuk memetakan pengetahuan prasyarat serta gaya belajar siswa.",
          formatif: "Asesmen Proses: Observasi penalaran kritis, kolaborasi kelompok, keaktifan diskusi, dan umpan balik pada LKPD.",
          sumatif: `Asesmen Akhir: Penilaian produk/unjuk karya penyelesaian kasus nyata dan tes uraian HOTS materi ${topikLabel}.`,
          teknik: "Observasi Kinerja, Penilaian Produk, dan Tes Uraian Kontekstual",
          instrumen: "LKPD Pembelajaran Mendalam, Lembar Observasi Profil Lulusan, dan Rubrik Analitik",
          rubrik: "Mahir (Skor 4): Memahami konsep mendalam, mampu mengaplikasikan pada kasus baru, dan mengaitkan nilai Al-Qur'an.\nCakap (Skor 3): Memahami konsep inti dengan tepat dan menerapkannya dalam kelompok.\nLayak (Skor 2): Memahami sebagian konsep dasar dengan bantuan.\nBaru Berkembang (Skor 1): Memerlukan bimbingan intensif.",
          kriteriaPenilaian: "Peserta didik dinyatakan tuntas jika mencapai minimal predikat Cakap (Skor 3) pada tahap Memahami, Mengaplikasi, dan Merefleksi."
        },
        diferensiasi: {
          konten: "Menyediakan bahan bacaan berjenjang, infografis visual, serta video/simulasi interaktif sesuai kesiapan belajar.",
          proses: "Pendampingan bertahap (scaffolding) bagi peserta didik inklusi/butuh bimbingan dan eksplorasi mandiri bagi peserta didik mahir.",
          produk: "Peserta didik memilih format sajian hasil karya berupa poster infografis, presentasi digital, diagram konsep, atau laporan tertulis."
        },
        remedial: `Bimbingan kelompok kecil dengan media visual konkret dan latihan terpandu untuk menguatkan konsep dasar ${topikLabel}.`,
        pengayaan: `Eksplorasi studi kasus lanjutan lintas disiplin terkait ${topikLabel} dan penugasan sebagai mentor sebaya.`,
        refleksiGuru: "Apakah 3 prinsip Pembelajaran Mendalam (Berkesadaran, Bermakna, Menggembirakan) dan tadabbur Ayat Al-Qur'an berjalan optimal? Apa perbaikan untuk pertemuan berikutnya?",
        refleksiPesertaDidik: `Apa pemahaman baru paling bermakna tentang ${topikLabel} hari ini, dan bagaimana hikmah ${ayat.surahAyat} menginspirasi sikapmu?`,
        lampiran: {
          lkpd: `LKPD Pembelajaran Mendalam (Tahap Memahami, Mengaplikasi, Merefleksi) dan lembar tadabbur ${ayat.surahAyat} untuk materi ${topikLabel}.`,
          bahanBacaan: `Ringkasan materi esensial ${topikLabel}, glosarium istilah kunci, dan catatan tadabbur ${ayat.surahAyat}.`,
          rubrik: "Rubrik Analitik Pembelajaran Mendalam (Baru Berkembang, Layak, Cakap, Mahir) dan lembar observasi 8 Dimensi Profil Lulusan.",
          instrumenAsesmen: `3 soal studi kasus HOTS dan 1 tugas proyek kolaboratif tentang ${topikLabel}.`,
          daftarPustaka: `Buku Panduan Guru & Siswa ${mapelLabel} Kemendikdasmen, Panduan Pembelajaran Mendalam (Deep Learning) Kemendikdasmen 2025, serta Al-Qur'an dan Terjemahannya Kemenag RI.`
        }
      };
      const normalizedFallback = normalizeModulAjarContent(fallbackData, {
        mataPelajaran: mapelLabel,
        kelas: kelas || 'VII',
        semester,
        tahunAjaran: tahunAjaran || '2026/2027',
        topik: topikLabel,
      });
      return res.json({
        success: true,
        isJson: true,
        data: normalizedFallback,
        content: formatModulAjarToPlainText(normalizedFallback),
        isFallback: true,
      });
    }

    if (tipe === 'cp') {
      const fallbackCp = buildOfficialCpData({
        mataPelajaran,
        kelas,
        topik,
        tahunAjaran: tahunAjaran || '2026/2027',
      });
      return res.json({
        success: true,
        isJson: true,
        formatType: 'cp_resmi',
        data: fallbackCp,
        content: formatCpToPlainText(fallbackCp),
        isFallback: true,
      });
    }

    if (tipe === 'atp') {
      const fallbackAtp = buildOfficialAtpData({
        mataPelajaran,
        kelas,
        topik,
        tahunAjaran: tahunAjaran || '2026/2027',
      });
      return res.json({
        success: true,
        isJson: true,
        formatType: 'atp_resmi',
        data: fallbackAtp,
        content: formatAtpToPlainText(fallbackAtp),
        isFallback: true,
      });
    }

    if (tipe === 'kktp') {
      const fallbackKktp = buildOfficialKktpData({
        mataPelajaran,
        kelas,
        topik,
        tahunAjaran: tahunAjaran || '2026/2027',
      });
      return res.json({
        success: true,
        isJson: true,
        formatType: 'kktp_resmi',
        data: fallbackKktp,
        content: formatKktpToPlainText(fallbackKktp),
        isFallback: true,
      });
    }

    if (tipe === 'prota') {
      const fallbackProta = buildOfficialProtaData({
        mataPelajaran,
        kelas,
        topik,
        tahunAjaran: tahunAjaran || '2026/2027',
      });
      return res.json({
        success: true,
        isJson: true,
        formatType: 'prota_resmi',
        data: fallbackProta,
        content: formatProtaToPlainText(fallbackProta),
        isFallback: true,
      });
    }

    if (tipe === 'prosem') {
      const fallbackProsem = buildOfficialProsemData({
        mataPelajaran,
        kelas,
        semester,
        topik,
        tahunAjaran: tahunAjaran || '2026/2027',
      });
      return res.json({
        success: true,
        isJson: true,
        formatType: 'prosem_resmi',
        data: fallbackProsem,
        content: formatProsemToPlainText(fallbackProsem),
        isFallback: true,
      });
    }

    const tipeLabelMap: Record<string, string> = {
      atp: 'ALUR TUJUAN PEMBELAJARAN (ATP)',
      kktp: 'KRITERIA KETERCAPAIAN TUJUAN PEMBELAJARAN (KKTP)',
      prota: 'PROGRAM TAHUNAN (PROTA)',
      prosem: 'PROGRAM SEMESTER (PROSEM)',
      jurnal: 'JURNAL MENGAJAR HARIAN',
    };
    const docHeaderTitle = tipeLabelMap[tipe] || `DOKUMEN ADMINISTRASI GURU (${(tipe || 'UMUM').toUpperCase()})`;
    const mapelLabel = mataPelajaran || 'Umum';
    const kelasLabel = kelas || 'VII';
    const topikLabel = topik || `Materi Pokok ${mapelLabel}`;

    const fallbackContent = `${docHeaderTitle}
SMP ISLAM MODERN AL FAKHIR
TAHUN AJARAN ${tahunAjaran || '2026/2027'}

IDENTITAS DOKUMEN
Mata Pelajaran   : ${mapelLabel}
Fase / Kelas     : Fase D / Kelas ${kelasLabel}
Fokus Topik      : ${topikLabel}
Satuan Pendidikan: SMP Islam Modern Al Fakhir

A. LANDASAN & CAPAIAN KOMPETENSI
Peserta didik mampu memahami konsep esensial, menganalisis permasalahan nyata, dan mengaplikasikan kompetensi ${mapelLabel} khususnya pada topik ${topikLabel} secara mendalam (Berkesadaran, Bermakna, Menggembirakan) serta mengintegrasikan 8 Dimensi Profil Lulusan dan nilai keislaman.

B. RINCIAN TARGET & INDIKATOR PEMBELAJARAN
1. Memahami konsep fundamental dan ruang lingkup ${topikLabel} secara sistematis.
2. Menganalisis studi kasus kontekstual yang berkaitan dengan ${topikLabel} secara kritis dan kolaboratif.
3. Mengaplikasikan pengetahuan dan keterampilan ${topikLabel} dalam proyek nyata serta merefleksikan kebermanfaatannya.

C. STRATEGI ASESMEN & TINDAK LANJUT
- Asesmen Awal (Diagnostik): Pemetaan kesiapan belajar dan pengetahuan prasyarat peserta didik.
- Asesmen Proses (Formatif): Observasi diskusi kolaboratif, unjuk kerja, dan umpan balik LKPD.
- Asesmen Akhir (Sumatif): Evaluasi produk/proyek serta soal pemecahan masalah HOTS.`;

    return res.json({ success: true, content: fallbackContent, isFallback: true });
  }
});

// Vite & Static file handling
async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';
  let vite: Awaited<ReturnType<typeof import('vite')['createServer']>> | null = null;

  if (!isProd) {
    // Serve a clean no-WebSocket @vite/client shim because HMR is disabled in this sandbox
    // and Vite 6's default client still attempts a wss://...:24678 connection in middlewareMode.
    app.get('/@vite/client', (_req, res) => {
      res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store');
      res.send(`const sheetsMap = new Map();
if (typeof document !== 'undefined') {
  document.querySelectorAll('style[data-vite-dev-id]').forEach((el) => {
    sheetsMap.set(el.getAttribute('data-vite-dev-id'), el);
  });
}
const cspNonce = typeof document !== 'undefined' ? document.querySelector('meta[property=csp-nonce]')?.nonce : undefined;
let lastInsertedStyle;

export function updateStyle(id, content) {
  if (typeof document === 'undefined') return;
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    if (cspNonce) style.setAttribute('nonce', cspNonce);
    if (!lastInsertedStyle) {
      document.head.appendChild(style);
      setTimeout(() => { lastInsertedStyle = undefined; }, 0);
    } else {
      lastInsertedStyle.insertAdjacentElement('afterend', style);
    }
    lastInsertedStyle = style;
  } else {
    style.textContent = content;
  }
  sheetsMap.set(id, style);
}

export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style && style.parentNode) {
    style.parentNode.removeChild(style);
    sheetsMap.delete(id);
  }
}

export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    decline() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}

export function injectQuery(url, queryToInject) {
  if (!url || (url[0] !== '.' && url[0] !== '/')) return url;
  const pathname = url.replace(/[?#].*$/, '');
  const { search, hash } = new URL(url, 'http://vite.dev');
  return \`\${pathname}?\${queryToInject}\${search ? '&' + search.slice(1) : ''}\${hash || ''}\`;
}

export class ErrorOverlay extends (typeof HTMLElement !== 'undefined' ? HTMLElement : Object) {
  constructor(err) {
    super();
    this.err = err;
    if (typeof document !== 'undefined') {
      this.textContent = err && err.message ? String(err.message) : 'Server Error';
    }
  }
  close() {
    if (typeof this.remove === 'function') this.remove();
  }
}
if (typeof customElements !== 'undefined' && !customElements.get('vite-error-overlay')) {
  try {
    customElements.define('vite-error-overlay', ErrorOverlay);
  } catch {}
}
`);
    });

    const { createServer: createViteServer } = await import('vite');
    vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false, watch: null, allowedHosts: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server Sistem Informasi Sekolah berjalan di http://localhost:${PORT}`);
    if (vite && typeof vite.warmupRequest === 'function') {
      Promise.allSettled([
        vite.warmupRequest('/src/main.tsx'),
        vite.warmupRequest('/src/index.css'),
        vite.warmupRequest('/src/App.tsx'),
        vite.warmupRequest('/src/components/LoginView.tsx'),
      ]).catch(() => {});
    }
  });

  server.on('error', (err: any) => {
    console.error('Server error:', err);
    process.exit(1);
  });

  const shutdown = async () => {
    server.close();
    try {
      await disconnectFromMongoDB();
    } catch {
      // ignore close errors on shutdown
    }
    if (vite) {
      try {
        await vite.close();
      } catch {
        // ignore close errors on shutdown
      }
    }
    process.exit(0);
  };

  process.once('SIGTERM', shutdown);
  process.once('SIGINT', shutdown);
}

export default app;

if (!process.env.VERCEL && !process.env.VERCEL_ENV) {
  startServer().catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
}
