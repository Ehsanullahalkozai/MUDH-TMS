// Next-Gen Zero-Trust Security Utilities:
// 1. Hardware-Bound Device DNA (SHA-512 fingerprint + persistent IndexedDB cryptographic seed)
// 2. 3-Attempt / 15-Minute Intruder Lockout state manager
// 3. Silent Security Breach Alert reporter
// 4. SHA-512 Cryptographic Audit Seal computation & tamper verification

import { supabase } from '../supabaseClient.js';

export const MAX_INTRUDER_ATTEMPTS = 3;
export const LOCKOUT_DURATION_MS = 15 * 60 * 1000; // 15 minutes

function bytesToHex(bytes) {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function sha512Hex(input) {
  const encoded = new TextEncoder().encode(String(input));
  const digest = await window.crypto.subtle.digest('SHA-512', encoded);
  return bytesToHex(new Uint8Array(digest));
}

// Persistent device cryptographic seed stored in IndexedDB (with localStorage backup)
function getOrCreateDeviceSeed() {
  const LS_KEY = 'mudh_zt_device_seed_v1';
  const readLocal = () => {
    try {
      return localStorage.getItem(LS_KEY);
    } catch {
      return null;
    }
  };
  const writeLocal = (val) => {
    try {
      localStorage.setItem(LS_KEY, val);
    } catch {}
  };

  return new Promise((resolve) => {
    const existingLs = readLocal();

    if (typeof indexedDB === 'undefined') {
      if (existingLs) return resolve(existingLs);
      const rand = new Uint8Array(32);
      window.crypto.getRandomValues(rand);
      const hex = bytesToHex(rand);
      writeLocal(hex);
      return resolve(hex);
    }

    try {
      const req = indexedDB.open('mudh_zero_trust_keystore', 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains('keys')) {
          db.createObjectStore('keys');
        }
      };
      req.onsuccess = () => {
        const db = req.result;
        try {
          const tx = db.transaction('keys', 'readwrite');
          const store = tx.objectStore('keys');
          const getReq = store.get('device_seed');
          getReq.onsuccess = () => {
            let seed = getReq.result || existingLs;
            if (!seed) {
              const rand = new Uint8Array(32);
              window.crypto.getRandomValues(rand);
              seed = bytesToHex(rand);
            }
            if (!getReq.result) {
              try {
                store.put(seed, 'device_seed');
              } catch {}
            }
            writeLocal(seed);
            resolve(seed);
          };
          getReq.onerror = () => {
            if (existingLs) return resolve(existingLs);
            const rand = new Uint8Array(32);
            window.crypto.getRandomValues(rand);
            const hex = bytesToHex(rand);
            writeLocal(hex);
            resolve(hex);
          };
        } catch {
          if (existingLs) return resolve(existingLs);
          const rand = new Uint8Array(32);
          window.crypto.getRandomValues(rand);
          const hex = bytesToHex(rand);
          writeLocal(hex);
          resolve(hex);
        }
      };
      req.onerror = () => {
        if (existingLs) return resolve(existingLs);
        const rand = new Uint8Array(32);
        window.crypto.getRandomValues(rand);
        const hex = bytesToHex(rand);
        writeLocal(hex);
        resolve(hex);
      };
    } catch {
      if (existingLs) return resolve(existingLs);
      const rand = new Uint8Array(32);
      window.crypto.getRandomValues(rand);
      const hex = bytesToHex(rand);
      writeLocal(hex);
      resolve(hex);
    }
  });
}

function getWebGLInfo() {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
    if (!gl) return 'no-webgl';
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    if (dbg) {
      const vendor = gl.getParameter(dbg.UNMASKED_VENDOR_WEBGL) || '';
      const renderer = gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '';
      return `${vendor}::${renderer}`.slice(0, 120);
    }
    return String(gl.getParameter(gl.RENDERER) || 'webgl').slice(0, 80);
  } catch {
    return 'webgl-restricted';
  }
}

export function getBrowserTelemetrySummary() {
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  const platform =
    (typeof navigator !== 'undefined' && (navigator.userAgentData?.platform || navigator.platform)) || 'Unknown';
  const cores = typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || '?' : '?';
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  const screenRes = typeof screen !== 'undefined' ? `${screen.width}x${screen.height}` : 'unknown';

  let browserName = 'Browser';
  if (/Edg\//i.test(ua)) browserName = 'Microsoft Edge';
  else if (/Chrome\//i.test(ua) && !/Edg\//i.test(ua)) browserName = 'Google Chrome';
  else if (/Firefox\//i.test(ua)) browserName = 'Mozilla Firefox';
  else if (/Safari\//i.test(ua) && !/Chrome\//i.test(ua)) browserName = 'Apple Safari';

  return {
    platformInfo: `${platform} (${cores} cores, ${screenRes}, ${tz})`,
    browserInfo: `${browserName} — ${ua.slice(0, 140)}`,
    deviceLabel: `${platform} • ${browserName}`,
  };
}

export async function computeDeviceDNA() {
  const seed = await getOrCreateDeviceSeed();
  const telemetry = getBrowserTelemetrySummary();
  const webgl = getWebGLInfo();
  const lang = typeof navigator !== 'undefined' ? navigator.language || '' : '';
  const mem = typeof navigator !== 'undefined' ? navigator.deviceMemory || '' : '';

  const rawDna = [
    seed,
    telemetry.platformInfo,
    webgl,
    lang,
    String(mem),
    typeof screen !== 'undefined' ? String(screen.colorDepth || '') : '',
  ].join('|');

  const deviceDnaHash = await sha512Hex(rawDna);
  return {
    deviceDnaHash,
    deviceLabel: telemetry.deviceLabel,
    platformInfo: telemetry.platformInfo,
    browserInfo: telemetry.browserInfo,
  };
}

// Persistent 3-attempt / 15-minute Intruder Lockout State
function normalizeScope(scopeKey) {
  return String(scopeKey || 'global').toLowerCase().replace(/[^a-z0-9_@.-]/g, '_');
}

export function getLockoutState(scopeKey = 'global') {
  const key = `mudh_zt_lockout_${normalizeScope(scopeKey)}`;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return { attempts: 0, isLocked: false, remainingSeconds: 0, lockedUntil: 0 };
    const parsed = JSON.parse(raw);
    const lockedUntil = Number(parsed.lockedUntil || 0);
    const now = Date.now();
    if (lockedUntil > now) {
      return {
        attempts: Number(parsed.attempts || MAX_INTRUDER_ATTEMPTS),
        isLocked: true,
        remainingSeconds: Math.ceil((lockedUntil - now) / 1000),
        lockedUntil,
      };
    }
    // Lockout expired -> reset if lockedUntil was set
    if (lockedUntil > 0 && lockedUntil <= now) {
      localStorage.removeItem(key);
      return { attempts: 0, isLocked: false, remainingSeconds: 0, lockedUntil: 0 };
    }
    return {
      attempts: Number(parsed.attempts || 0),
      isLocked: false,
      remainingSeconds: 0,
      lockedUntil: 0,
    };
  } catch {
    return { attempts: 0, isLocked: false, remainingSeconds: 0, lockedUntil: 0 };
  }
}

export function recordFailedAttempt(scopeKey = 'global') {
  const key = `mudh_zt_lockout_${normalizeScope(scopeKey)}`;
  const current = getLockoutState(scopeKey);
  if (current.isLocked) {
    return { ...current, triggeredLockoutNow: false };
  }
  const nextAttempts = current.attempts + 1;
  if (nextAttempts >= MAX_INTRUDER_ATTEMPTS) {
    const lockedUntil = Date.now() + LOCKOUT_DURATION_MS;
    try {
      localStorage.setItem(key, JSON.stringify({ attempts: nextAttempts, lockedUntil }));
    } catch {}
    return {
      attempts: nextAttempts,
      isLocked: true,
      remainingSeconds: Math.ceil(LOCKOUT_DURATION_MS / 1000),
      lockedUntil,
      triggeredLockoutNow: true,
    };
  }
  try {
    localStorage.setItem(key, JSON.stringify({ attempts: nextAttempts, lockedUntil: 0 }));
  } catch {}
  return {
    attempts: nextAttempts,
    isLocked: false,
    remainingSeconds: 0,
    lockedUntil: 0,
    triggeredLockoutNow: false,
  };
}

export function clearLockoutState(scopeKey = 'global') {
  const key = `mudh_zt_lockout_${normalizeScope(scopeKey)}`;
  try {
    localStorage.removeItem(key);
  } catch {}
}

export async function triggerSilentBreachAlert({
  targetUserId = null,
  targetEmail = 'unknown',
  breachType = 'INTRUDER_LOCKOUT',
  details = '',
  attemptCount = MAX_INTRUDER_ATTEMPTS,
  lockoutMinutes = 15,
}) {
  try {
    const dna = await computeDeviceDNA();
    await supabase.rpc('log_security_breach', {
      p_target_user_id: targetUserId || null,
      p_target_email: targetEmail || 'unknown',
      p_breach_type: breachType,
      p_browser_info: dna.browserInfo,
      p_device_dna_hash: dna.deviceDnaHash,
      p_details: details || `${breachType} on ${dna.deviceLabel} (${dna.platformInfo})`,
      p_attempt_count: attemptCount,
      p_lockout_minutes: lockoutMinutes,
    });
  } catch {
    // Silent alert must never crash or expose internal errors to intruder UI
  }
}

// Compute SHA-512 cryptographic seal for audit verification (matches PostgreSQL trigger formula)
export async function verifyAuditRecordSeal(row) {
  if (!row || !row.seal_sha512 || !row.sealed_at_iso) {
    return { status: 'unsealed', expected: null };
  }
  const canonical = [
    row.actor_email || '',
    row.action || '',
    row.target_table || '',
    row.target_id || '',
    row.details || '',
    row.sealed_at_iso || '',
  ].join('|');

  const expected = await sha512Hex(canonical);
  const matches = expected.toLowerCase() === String(row.seal_sha512).toLowerCase();
  return {
    status: matches ? 'verified' : 'tampered',
    expected,
  };
}

export async function insertSealedAuditLog({
  actorId = null,
  actorEmail = '',
  action = '',
  targetTable = '',
  targetId = '',
  details = '',
}) {
  try {
    const dna = await computeDeviceDNA();
    const sealedAtIso = new Date().toISOString();
    const canonical = [
      actorEmail || '',
      action || '',
      targetTable || '',
      targetId || '',
      details || '',
      sealedAtIso,
    ].join('|');
    const sealSha512 = await sha512Hex(canonical);

    await supabase.from('security_audit_logs').insert([
      {
        actor_id: actorId,
        actor_email: actorEmail,
        action,
        target_table: targetTable,
        target_id: targetId,
        details,
        device_dna: dna.deviceDnaHash,
        sealed_at_iso: sealedAtIso,
        seal_sha512: sealSha512,
      },
    ]);
  } catch {}
}
