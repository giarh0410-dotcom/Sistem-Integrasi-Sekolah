const EVICTABLE_CACHE_KEYS = [
  'edu_kokurikulerList',
  'edu_administrasiList',
  'edu_hasilUjianList',
  'edu_bankSoalList',
  'edu_absensiHarian',
  'edu_absensiKelasList',
  'edu_absensiGuruList',
  'edu_transaksiList',
  'edu_tagihanList',
  'edu_gajiList',
  'edu_raporList',
  'edu_raporTahfidzList',
  'edu_nilaiSemesterList',
  'edu_perpustakaanBukuList',
  'edu_perpustakaanPeminjamanList',
  'edu_arsipDokumenList',
  'edu_tabMonitoringDevices',
  'edu_tabAppPolicies',
  'edu_tabViolationLogs',
];

function isQuotaError(err: unknown): boolean {
  if (!err) return false;
  if (err instanceof DOMException) {
    return (
      err.name === 'QuotaExceededError' ||
      err.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
      err.code === 22 ||
      err.code === 1014
    );
  }
  const msg = String(err);
  return msg.includes('QuotaExceededError') || msg.includes('exceeded the quota');
}

export function safeGetStorageItem(key: string): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

export function safeSetStorageItem(key: string, value: string): boolean {
  if (typeof window === 'undefined' || !window.localStorage) return false;

  try {
    window.localStorage.setItem(key, value);
    return true;
  } catch (err) {
    if (!isQuotaError(err)) {
      console.warn(`Failed to write localStorage key "${key}":`, err);
      return false;
    }

    const keyPriorityIdx = EVICTABLE_CACHE_KEYS.indexOf(key);
    const isHeavyCache = keyPriorityIdx !== -1;

    if (isHeavyCache) {
      try {
        window.localStorage.removeItem(key);
      } catch {
        // ignore cleanup error
      }
    }

    const maxEvictIdx = isHeavyCache ? keyPriorityIdx : EVICTABLE_CACHE_KEYS.length;

    for (let i = 0; i < maxEvictIdx; i++) {
      const evictKey = EVICTABLE_CACHE_KEYS[i];
      if (evictKey === key) continue;
      try {
        if (window.localStorage.getItem(evictKey) !== null) {
          window.localStorage.removeItem(evictKey);
          window.localStorage.setItem(key, value);
          return true;
        }
      } catch {
        // Keep evicting lower-priority caches if still over quota
      }
    }

    try {
      window.localStorage.setItem(key, value);
      return true;
    } catch {
      console.warn(
        `localStorage quota exceeded for "${key}" (${Math.round(value.length / 1024)} KB). Continuing with in-memory & Firebase persistence.`
      );
      return false;
    }
  }
}

export function safeSetStorageJson(key: string, data: unknown): boolean {
  try {
    return safeSetStorageItem(key, JSON.stringify(data));
  } catch (err) {
    console.warn(`Failed to serialize localStorage key "${key}":`, err);
    return false;
  }
}

export function unwrapStoredString(value: string | null | undefined): string | null {
  if (value === null || value === undefined) return null;
  let current = String(value).trim();
  for (let i = 0; i < 3; i++) {
    if (
      (current.startsWith('"') && current.endsWith('"') && current.length >= 2) ||
      (current.startsWith("'") && current.endsWith("'") && current.length >= 2)
    ) {
      try {
        const parsed = JSON.parse(current);
        if (typeof parsed === 'string') {
          current = parsed.trim();
          continue;
        }
        if (typeof parsed === 'boolean' || typeof parsed === 'number') {
          current = String(parsed);
          break;
        }
      } catch {
        current = current.slice(1, -1).trim();
        continue;
      }
    }
    break;
  }
  return current;
}

export function safeGetNormalizedString(key: string): string | null {
  return unwrapStoredString(safeGetStorageItem(key));
}

export function safeRestoreStorageValue(key: string, value: unknown): boolean {
  if (value === null || value === undefined) return false;
  if (typeof value === 'string') {
    const clean = unwrapStoredString(value) ?? value;
    return safeSetStorageItem(key, clean);
  }
  if (typeof value === 'boolean' || typeof value === 'number') {
    return safeSetStorageItem(key, String(value));
  }
  return safeSetStorageJson(key, value);
}
