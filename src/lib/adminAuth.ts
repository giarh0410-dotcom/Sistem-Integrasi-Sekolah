import { SchoolSettings } from '../types/school';

const LEGACY_DEFAULT_ADMIN_PASSWORDS = new Set([
  'admin',
  'admin123',
  'password',
  'password123',
  '123456',
]);

const PBKDF2_PREFIX = 'pbkdf2_v1';
const FALLBACK_SHA256_PREFIX = 'sha256_v1';
const PBKDF2_ITERATIONS = 100000;

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function hexToBytes(hex: string): Uint8Array {
  const clean = hex.trim();
  const len = Math.floor(clean.length / 2);
  const out = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16) || 0;
  }
  return out;
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function generateRandomSaltHex(byteLength = 16): string {
  const buf = new Uint8Array(byteLength);
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    window.crypto.getRandomValues(buf);
  } else {
    for (let i = 0; i < byteLength; i++) {
      buf[i] = Math.floor(Math.random() * 256);
    }
  }
  return bytesToHex(buf);
}

// Pure-JS SHA-256 fallback used only if SubtleCrypto is unavailable in non-HTTPS contexts
function sha256FallbackBytes(inputBytes: Uint8Array): Uint8Array {
  const K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ]);
  const H = new Uint32Array([
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ]);
  const l = inputBytes.length;
  const bitLen = l * 8;
  const paddedLen = Math.ceil((l + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(inputBytes);
  padded[l] = 0x80;
  const view = new DataView(padded.buffer);
  view.setUint32(paddedLen - 4, bitLen >>> 0, false);
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);

  const w = new Uint32Array(64);
  const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n));

  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }
    let [a, b, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + K[i] + w[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;
      h = g; g = f; f = e; e = (d + temp1) >>> 0;
      d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
    }
    H[0] = (H[0] + a) >>> 0; H[1] = (H[1] + b) >>> 0; H[2] = (H[2] + c) >>> 0; H[3] = (H[3] + d) >>> 0;
    H[4] = (H[4] + e) >>> 0; H[5] = (H[5] + f) >>> 0; H[6] = (H[6] + g) >>> 0; H[7] = (H[7] + h) >>> 0;
  }

  const out = new Uint8Array(32);
  const outView = new DataView(out.buffer);
  for (let i = 0; i < 8; i++) outView.setUint32(i * 4, H[i], false);
  return out;
}

function iteratedSha256Hex(password: string, saltHex: string): string {
  const encoder = new TextEncoder();
  let state = encoder.encode(`${saltHex}:${password}`);
  for (let i = 0; i < 1000; i++) {
    state = sha256FallbackBytes(state);
  }
  return bytesToHex(state);
}

async function derivePbkdf2Hex(password: string, saltHex: string): Promise<string> {
  const subtle = typeof window !== 'undefined' ? window.crypto?.subtle : undefined;
  if (!subtle) {
    throw new Error('SUBTLE_UNAVAILABLE');
  }
  const encoder = new TextEncoder();
  const baseKey = await subtle.importKey(
    'raw',
    encoder.encode(password),
    { name: 'PBKDF2' },
    false,
    ['deriveBits']
  );
  const saltBytes = hexToBytes(saltHex);
  const derivedBits = await subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: saltBytes as BufferSource,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    baseKey,
    256
  );
  return bytesToHex(new Uint8Array(derivedBits));
}

export async function hashAdminPassword(password: string): Promise<string> {
  const clean = password.trim();
  const saltHex = generateRandomSaltHex(16);
  try {
    const hashHex = await derivePbkdf2Hex(clean, saltHex);
    return `${PBKDF2_PREFIX}$${saltHex}$${hashHex}`;
  } catch {
    const hashHex = iteratedSha256Hex(clean, saltHex);
    return `${FALLBACK_SHA256_PREFIX}$${saltHex}$${hashHex}`;
  }
}

export function hasCustomAdminPassword(settings?: Pick<SchoolSettings, 'adminPasswordHash'> | null): boolean {
  return Boolean(settings?.adminPasswordHash && settings.adminPasswordHash.trim().length > 0);
}

export async function verifyAdminPassword(
  password: string,
  settings?: Pick<SchoolSettings, 'adminPasswordHash'> | null
): Promise<boolean> {
  const clean = password.trim();
  if (!clean) return false;

  const storedHash = (settings?.adminPasswordHash || '').trim();
  if (!storedHash) {
    return LEGACY_DEFAULT_ADMIN_PASSWORDS.has(clean);
  }

  const parts = storedHash.split('$');
  if (parts.length !== 3) return false;
  const [scheme, saltHex, expectedHex] = parts;
  if (!saltHex || !expectedHex) return false;

  if (scheme === PBKDF2_PREFIX) {
    try {
      const actualHex = await derivePbkdf2Hex(clean, saltHex);
      return constantTimeEqual(actualHex, expectedHex);
    } catch {
      return false;
    }
  }

  if (scheme === FALLBACK_SHA256_PREFIX) {
    const actualHex = iteratedSha256Hex(clean, saltHex);
    return constantTimeEqual(actualHex, expectedHex);
  }

  return false;
}

export function isWeakDefaultPassword(password: string): boolean {
  return LEGACY_DEFAULT_ADMIN_PASSWORDS.has(password.trim().toLowerCase());
}

export function evaluatePasswordStrength(password: string): {
  label: 'Terlalu Pendek' | 'Lemah' | 'Sedang' | 'Kuat';
  score: number;
  barClass: string;
  textClass: string;
} {
  const val = password.trim();
  if (val.length < 6) {
    return {
      label: 'Terlalu Pendek',
      score: 1,
      barClass: 'bg-rose-500',
      textClass: 'text-rose-400',
    };
  }
  let points = 0;
  if (val.length >= 8) points++;
  if (val.length >= 12) points++;
  if (/[a-z]/.test(val) && /[A-Z]/.test(val)) points++;
  if (/\d/.test(val)) points++;
  if (/[^a-zA-Z0-9]/.test(val)) points++;

  if (points <= 1 || isWeakDefaultPassword(val)) {
    return { label: 'Lemah', score: 2, barClass: 'bg-amber-500', textClass: 'text-amber-400' };
  }
  if (points <= 3) {
    return { label: 'Sedang', score: 3, barClass: 'bg-sky-500', textClass: 'text-sky-400' };
  }
  return { label: 'Kuat', score: 4, barClass: 'bg-emerald-500', textClass: 'text-emerald-400' };
}
