import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, signInWithPopup, GoogleAuthProvider, onAuthStateChanged, signOut, User } from 'firebase/auth';
import { getFirestore, setLogLevel, initializeFirestore } from 'firebase/firestore';
import { getDatabase, type Database } from 'firebase/database';
import { getAnalytics, isSupported as isAnalyticsSupported, type Analytics } from 'firebase/analytics';
import firebaseConfig from '../../firebase-applet-config.json';

const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
export const auth = getAuth(app);

const firestoreDatabaseId = (firebaseConfig as Record<string, any>).firestoreDatabaseId as string | undefined;

let firestoreDb;
try {
  firestoreDb = firestoreDatabaseId
    ? initializeFirestore(app, { experimentalForceLongPolling: true }, firestoreDatabaseId)
    : initializeFirestore(app, { experimentalForceLongPolling: true });
} catch {
  firestoreDb = firestoreDatabaseId ? getFirestore(app, firestoreDatabaseId) : getFirestore(app);
}
export const db = firestoreDb;

export let rtdb: Database | null = null;
try {
  if ((firebaseConfig as Record<string, any>).databaseURL) {
    rtdb = getDatabase(app);
  }
} catch {
  rtdb = null;
}

setLogLevel("silent");

export let analytics: Analytics | null = null;
if (typeof window !== 'undefined' && (firebaseConfig as Record<string, any>).measurementId) {
  isAnalyticsSupported()
    .then((supported) => {
      if (supported) {
        analytics = getAnalytics(app);
      }
    })
    .catch(() => {});
}

export const GOOGLE_WORKSPACE_SCOPES = [
  'https://www.googleapis.com/auth/spreadsheets',
  'https://www.googleapis.com/auth/drive.file',
];

const provider = new GoogleAuthProvider();
GOOGLE_WORKSPACE_SCOPES.forEach((scope) => provider.addScope(scope));

let isSigningIn = false;
let inFlightSignIn: Promise<{ user: User; accessToken: string } | null> | null = null;
let cachedAccessToken: string | null = null;

export const initAuth = (
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: () => void
) => {
  return onAuthStateChanged(auth, async (user: User | null) => {
    if (user) {
      if (cachedAccessToken) {
        if (onAuthSuccess) onAuthSuccess(user, cachedAccessToken);
      } else if (!isSigningIn) {
        cachedAccessToken = null;
        if (onAuthFailure) onAuthFailure();
      }
    } else {
      cachedAccessToken = null;
      if (onAuthFailure) onAuthFailure();
    }
  });
};

export const FIREBASE_AUTHORIZED_DOMAINS_URL = `https://console.firebase.google.com/project/${firebaseConfig.projectId}/authentication/settings`;
export const GOOGLE_OAUTH_AUDIENCE_URL = `https://console.cloud.google.com/auth/audience?project=${firebaseConfig.projectId}`;

export function isUnauthorizedDomainError(error: unknown): boolean {
  const code = String((error as any)?.code || '').toLowerCase();
  const msg = String((error as any)?.message || error || '').toLowerCase();
  return code === 'auth/unauthorized-domain' || msg.includes('unauthorized-domain');
}

export function isOAuthAccessBlockedError(error: unknown): boolean {
  const code = String((error as any)?.code || '').toLowerCase();
  const msg = String((error as any)?.message || error || '').toLowerCase();
  return (
    code === 'auth/access-denied' ||
    msg.includes('access_denied') ||
    msg.includes('verification process') ||
    msg.includes('test users') ||
    msg.includes('error 403')
  );
}

export const googleSignIn = async (): Promise<{ user: User; accessToken: string } | null> => {
  if (inFlightSignIn) {
    return inFlightSignIn;
  }

  inFlightSignIn = (async () => {
    try {
      isSigningIn = true;
      const result = await signInWithPopup(auth, provider);
      const credential = GoogleAuthProvider.credentialFromResult(result);
      const accessToken = credential?.accessToken || null;

      if (!accessToken) {
        throw new Error('Gagal mendapatkan token akses Google Workspace. Silakan coba masuk kembali.');
      }

      cachedAccessToken = accessToken;
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('edu-sheets-auth-updated', { detail: { email: result.user.email || '', hasToken: true, accessToken } }));
      }
      return { user: result.user, accessToken };
    } catch (error: any) {
      const code = String(error?.code || '');
      const rawMsg = String(error?.message || '').toLowerCase();
      if (code === 'auth/cancelled-popup-request' || code === 'auth/popup-closed-by-user') {
        console.warn(`Google Sign-In dibatalkan (${code}).`);
        return null;
      }
      if (code === 'auth/popup-blocked') {
        console.warn('Google Sign-In popup diblokir oleh browser.');
        throw new Error('Pop-up login Google diblokir browser. Izinkan pop-up untuk situs ini lalu coba lagi.');
      }
      if (code === 'auth/unauthorized-domain') {
        const host = typeof window !== 'undefined' ? window.location.hostname : '';
        console.warn(`Google Sign-In domain belum terdaftar di Firebase Auth: ${host}`);
        const enrichedErr: any = new Error(
          `Domain "${host}" belum diizinkan di Firebase Authentication (auth/unauthorized-domain). Tambahkan "${host}" di Firebase Console > Authentication > Settings > Authorized domains, atau gunakan Jembatan Apps Script / Server Terpusat.`
        );
        enrichedErr.code = 'auth/unauthorized-domain';
        enrichedErr.hostname = host;
        throw enrichedErr;
      }
      if (code === 'auth/access-denied' || rawMsg.includes('access_denied') || rawMsg.includes('verification')) {
        console.warn('Google OAuth diblokir (Error 403 access_denied / mode Testing).');
        const enrichedErr: any = new Error(
          'Akses Google diblokir (Error 403: Aplikasi masih mode Testing). Tambahkan email akun Google Anda ke daftar "Test users" di Google Cloud Console > Audience, atau gunakan Jembatan Apps Script / Server Terpusat tanpa login Google.'
        );
        enrichedErr.code = 'auth/access-denied';
        throw enrichedErr;
      }
      console.warn('Google Sign-In gagal:', error?.message || error);
      throw error;
    } finally {
      isSigningIn = false;
      inFlightSignIn = null;
    }
  })();

  return inFlightSignIn;
};

export const googleSignOut = async () => {
  cachedAccessToken = null;
  await signOut(auth);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('edu-sheets-auth-updated', { detail: { email: '', hasToken: false } }));
  }
};

export const getAccessToken = (): string | null => cachedAccessToken;
export const setAccessToken = (token: string | null) => { cachedAccessToken = token || null; };
export const clearAccessToken = () => {
  cachedAccessToken = null;
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('edu-sheets-auth-required'));
  }
};

// 3. Create error handlers
export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  }
}

export function isFirestoreQuotaError(error: unknown): boolean {
  const errStr = (error instanceof Error ? error.message : String(error || '')).toLowerCase();
  return (
    errStr.includes('resource-exhausted') ||
    errStr.includes('resource_exhausted') ||
    errStr.includes('quota limit exceeded') ||
    errStr.includes('quota_exceeded') ||
    errStr.includes('quota exceeded') ||
    errStr.includes('http 429')
  );
}

export function isFirestoreTransientError(error: unknown): boolean {
  const errStr = (error instanceof Error ? error.message : String(error || '')).toLowerCase();
  return (
    errStr.includes('firestore_timeout') ||
    errStr.includes('firestore_transient') ||
    errStr.includes('sheets_auth_required') ||
    errStr.includes('token_expired') ||
    errStr.includes('signal is aborted') ||
    errStr.includes('aborterror') ||
    errStr.includes('the client is offline') ||
    errStr.includes('unavailable') ||
    errStr.includes('deadline-exceeded') ||
    errStr.includes('failed to fetch') ||
    errStr.includes('networkerror') ||
    errStr.includes('load failed')
  );
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
  options?: { rethrowOnQuota?: boolean; rethrowOnTransient?: boolean }
) {
  const errStr = error instanceof Error ? error.message : String(error);
  const isQuota = isFirestoreQuotaError(error);
  const isTransient = isFirestoreTransientError(error);

  const errInfo: FirestoreErrorInfo = {
    error: errStr,
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };

  if (isQuota) {
    console.warn(`Firestore Quota Exceeded (${operationType} on ${path}). Falling back to local storage.`);
    if (options?.rethrowOnQuota) {
      throw new Error(`QUOTA_EXCEEDED: ${errStr}`);
    }
    return;
  }

  if (isTransient) {
    console.warn(`Firestore Transient Error (${operationType} on ${path}): ${errStr}`);
    if (options?.rethrowOnTransient) {
      throw new Error(`FIRESTORE_TRANSIENT: ${errStr}`);
    }
    return;
  }

  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}
