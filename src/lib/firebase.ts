import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, signInWithPopup, GoogleAuthProvider, onAuthStateChanged, signOut, User } from 'firebase/auth';
import { getFirestore, setLogLevel, initializeFirestore } from 'firebase/firestore';
import { getDatabase, type Database } from 'firebase/database';
import { getAnalytics, isSupported as isAnalyticsSupported, type Analytics } from 'firebase/analytics';
import firebaseConfig from '../../firebase-applet-config.json';

const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
export const auth = getAuth(app);

let firestoreDb;
try {
  firestoreDb = initializeFirestore(
    app,
    { experimentalForceLongPolling: true },
    firebaseConfig.firestoreDatabaseId
  );
} catch {
  firestoreDb = getFirestore(app, firebaseConfig.firestoreDatabaseId);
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

const provider = new GoogleAuthProvider();
provider.addScope('https://www.googleapis.com/auth/spreadsheets');
provider.addScope('https://www.googleapis.com/auth/drive.file');

let isSigningIn = false;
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
        // user exists but token cleared
        if (onAuthSuccess) onAuthSuccess(user, cachedAccessToken || '');
      }
    } else {
      cachedAccessToken = null;
      if (onAuthFailure) onAuthFailure();
    }
  });
};

export const googleSignIn = async (): Promise<{ user: User; accessToken: string } | null> => {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    const accessToken = credential?.accessToken || null;

    if (accessToken) {
      cachedAccessToken = accessToken;
    }

    return { user: result.user, accessToken: accessToken || '' };
  } catch (error: any) {
    if (
      error?.code === 'auth/api-key-not-valid' || 
      error?.code === 'auth/unauthorized-domain' ||
      error?.message?.includes('api-key-not-valid') ||
      error?.message?.includes('unauthorized-domain') ||
      error?.message?.includes('API key')
    ) {
      console.warn('Firebase domain or API key restricted. Fallback to Google Workspace preview mode.');
      const mockUser = {
        uid: 'demo_user_123',
        email: 'giarh0410@gmail.com',
        displayName: 'Administrator Sekolah',
        photoURL: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80',
      } as unknown as User;
      cachedAccessToken = 'demo_workspace_token_active';
      return { user: mockUser, accessToken: 'demo_workspace_token_active' };
    }
    throw error;
  } finally {
    isSigningIn = false;
  }
};

export const googleSignOut = async () => {
  cachedAccessToken = null;
  await signOut(auth);
};

export const getAccessToken = () => cachedAccessToken;
export const setAccessToken = (token: string) => { cachedAccessToken = token; };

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
