// Cryptographic hashing (SHA-256 + random salt) & WebAuthn Biometric helpers for App Lock

function bytesToHex(bytes) {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function bytesToBase64Url(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(base64url) {
  const padded = base64url.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((base64url.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export async function hashLockSecret(rawValue) {
  const saltBytes = new Uint8Array(16);
  window.crypto.getRandomValues(saltBytes);
  const saltHex = bytesToHex(saltBytes);
  const data = new TextEncoder().encode(`${saltHex}:${String(rawValue)}`);
  const digest = await window.crypto.subtle.digest('SHA-256', data);
  return `${saltHex}:${bytesToHex(new Uint8Array(digest))}`;
}

export async function verifyLockSecret(rawValue, storedHash) {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [saltHex, expectedHex] = storedHash.split(':');
  const data = new TextEncoder().encode(`${saltHex}:${String(rawValue)}`);
  const digest = await window.crypto.subtle.digest('SHA-256', data);
  const actualHex = bytesToHex(new Uint8Array(digest));

  if (actualHex.length !== expectedHex.length) return false;
  let diff = 0;
  for (let i = 0; i < actualHex.length; i++) {
    diff |= actualHex.charCodeAt(i) ^ expectedHex.charCodeAt(i);
  }
  return diff === 0;
}

export function isWebAuthnSupported() {
  return (
    typeof window !== 'undefined' &&
    typeof window.PublicKeyCredential !== 'undefined' &&
    Boolean(navigator?.credentials?.create) &&
    Boolean(navigator?.credentials?.get)
  );
}

export async function checkPlatformBiometricAvailable() {
  if (!isWebAuthnSupported()) return false;
  try {
    if (typeof window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable === 'function') {
      return await window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
    }
    return true;
  } catch {
    return false;
  }
}

export async function registerBiometricCredential({ userId, email, displayName }) {
  if (!isWebAuthnSupported()) {
    throw new Error('WebAuthn is not supported in this browser.');
  }

  const challenge = new Uint8Array(32);
  window.crypto.getRandomValues(challenge);
  const userIdBytes = new TextEncoder().encode(String(userId || email || 'mudh-user')).slice(0, 64);

  const credential = await navigator.credentials.create({
    publicKey: {
      challenge,
      rp: {
        name: 'MUDH-TMS',
        id: window.location.hostname,
      },
      user: {
        id: userIdBytes,
        name: String(email || 'user@mudh.gov.af'),
        displayName: String(displayName || email || 'MUDH User'),
      },
      pubKeyCredParams: [
        { alg: -7, type: 'public-key' },   // ES256
        { alg: -257, type: 'public-key' }, // RS256
      ],
      authenticatorSelection: {
        authenticatorAttachment: 'platform',
        userVerification: 'required',
        residentKey: 'preferred',
      },
      timeout: 60000,
      attestation: 'none',
    },
  });

  if (!credential) {
    throw new Error('Biometric registration was cancelled.');
  }

  return {
    credentialId: credential.id || bytesToBase64Url(credential.rawId),
    publicKeyHint: credential.response?.getPublicKey
      ? bytesToBase64Url(credential.response.getPublicKey() || new ArrayBuffer(0))
      : 'platform-webauthn',
  };
}

export async function verifyBiometricCredential(credentialId) {
  if (!isWebAuthnSupported()) {
    throw new Error('WebAuthn is not supported in this browser.');
  }
  if (!credentialId) {
    throw new Error('No registered biometric credential found.');
  }

  const challenge = new Uint8Array(32);
  window.crypto.getRandomValues(challenge);

  const assertion = await navigator.credentials.get({
    publicKey: {
      challenge,
      rpId: window.location.hostname,
      allowCredentials: [
        {
          id: base64UrlToBytes(credentialId),
          type: 'public-key',
          transports: ['internal', 'hybrid'],
        },
      ],
      userVerification: 'required',
      timeout: 60000,
    },
  });

  return Boolean(assertion && assertion.rawId);
}

// Local per-user cache helper (synced from/to Supabase profiles)
export function getLocalLockCache(userId) {
  if (!userId) return null;
  try {
    const raw = localStorage.getItem(`mudh_applock_${userId}`);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setLocalLockCache(userId, config) {
  if (!userId) return;
  try {
    if (!config) {
      localStorage.removeItem(`mudh_applock_${userId}`);
    } else {
      localStorage.setItem(`mudh_applock_${userId}`, JSON.stringify(config));
    }
  } catch {}
}

export function resolveEffectiveLockConfig(profile, userId) {
  const local = getLocalLockCache(userId);
  // If DB explicitly has app_lock_enabled column (boolean), DB is authoritative (so Super Admin reset works immediately)
  if (profile && typeof profile.app_lock_enabled === 'boolean') {
    const faceFromDbOrLocal =
      typeof profile.app_lock_face_enabled === 'boolean'
        ? {
            app_lock_face_enabled: profile.app_lock_face_enabled,
            app_lock_face_descriptor: profile.app_lock_face_descriptor || null,
          }
        : {
            app_lock_face_enabled: Boolean(profile.app_lock_enabled && local?.app_lock_face_enabled),
            app_lock_face_descriptor: profile.app_lock_enabled ? local?.app_lock_face_descriptor || null : null,
          };

    if (!profile.app_lock_enabled) {
      return {
        app_lock_enabled: false,
        app_lock_method: profile.app_lock_method || 'pin',
        app_lock_pin_hash: profile.app_lock_pin_hash || null,
        app_lock_pin_length: profile.app_lock_pin_length || 4,
        app_lock_pattern_hash: profile.app_lock_pattern_hash || null,
        app_lock_biometric_enabled: Boolean(profile.app_lock_biometric_enabled),
        app_lock_webauthn_id: profile.app_lock_webauthn_id || null,
        app_lock_face_enabled: false,
        app_lock_face_descriptor: null,
      };
    }
    return {
      app_lock_enabled: true,
      app_lock_method: profile.app_lock_method || local?.app_lock_method || 'pin',
      app_lock_pin_hash: profile.app_lock_pin_hash || null,
      app_lock_pin_length: profile.app_lock_pin_length || 4,
      app_lock_pattern_hash: profile.app_lock_pattern_hash || null,
      app_lock_biometric_enabled: Boolean(profile.app_lock_biometric_enabled),
      app_lock_webauthn_id: profile.app_lock_webauthn_id || null,
      ...faceFromDbOrLocal,
    };
  }
  // Fallback if migration 004 columns aren't in Supabase yet
  return local || {
    app_lock_enabled: false,
    app_lock_method: 'pin',
    app_lock_pin_hash: null,
    app_lock_pin_length: 4,
    app_lock_pattern_hash: null,
    app_lock_biometric_enabled: false,
    app_lock_webauthn_id: null,
    app_lock_face_enabled: false,
    app_lock_face_descriptor: null,
  };
}
