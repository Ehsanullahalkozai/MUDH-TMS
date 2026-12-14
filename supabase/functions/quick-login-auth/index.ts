import { createClient } from 'npm:@supabase/supabase-js@2';
import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
  type AuthenticationResponseJSON,
  type RegistrationResponseJSON,
} from 'npm:@simplewebauthn/server@13.1.1';

const supabaseUrl = Deno.env.get('SUPABASE_URL');
const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
const rateLimitPepper = Deno.env.get('QUICK_LOGIN_RATE_LIMIT_PEPPER');
const allowedOrigins = new Set(
  (Deno.env.get('QUICK_LOGIN_ALLOWED_ORIGINS') || 'https://mudhtms.pages.dev,http://localhost:3000,http://127.0.0.1:3000')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean)
);

if (!supabaseUrl || !serviceRoleKey || !rateLimitPepper) {
  throw new Error('Quick-login Edge Function secrets are not configured.');
}

const admin = createClient(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const PBKDF2_ITERATIONS = 310_000;
const RATE_WINDOW_SECONDS = 900;
const RATE_LIMIT = 8;
const encoder = new TextEncoder();
type JsonObject = Record<string, unknown>;

function bytesToBase64Url(input: ArrayBuffer | Uint8Array) {
  const bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlToBytes(input: string) {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((input.length + 3) % 4);
  const binary = atob(padded);
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

function corsHeaders(origin: string) {
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

function jsonResponse(body: unknown, status: number, origin: string) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders(origin), 'Content-Type': 'application/json' },
  });
}

function normalizeEmail(value: unknown) {
  if (typeof value !== 'string') return '';
  const email = value.trim().toLowerCase();
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return '';
  return email;
}

function isValidSecret(method: string, value: unknown): value is string {
  if (typeof value !== 'string') return false;
  if (method === 'pin') return /^\d{4}(?:\d{2})?$/.test(value);
  if (method === 'pattern') {
    const nodes = value.split('-');
    return nodes.length >= 4 && nodes.every((node) => /^[0-8]$/.test(node)) && new Set(nodes).size === nodes.length;
  }
  return false;
}

async function deriveSecret(secret: string, salt: Uint8Array) {
  const key = await crypto.subtle.importKey('raw', encoder.encode(secret), 'PBKDF2', false, ['deriveBits']);
  const result = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: new Uint8Array(salt).buffer, iterations: PBKDF2_ITERATIONS },
    key,
    256
  );
  return new Uint8Array(result);
}

async function hashSecret(secret: string) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await deriveSecret(secret, salt);
  return { salt: bytesToBase64Url(salt), hash: bytesToBase64Url(hash) };
}

function constantTimeEqual(left: Uint8Array, right: Uint8Array) {
  let difference = left.length ^ right.length;
  const length = Math.max(left.length, right.length);
  for (let index = 0; index < length; index += 1) {
    difference |= (left[index] || 0) ^ (right[index] || 0);
  }
  return difference === 0;
}

async function verifySecret(secret: string, saltValue: string, hashValue: string) {
  try {
    const actual = await deriveSecret(secret, base64UrlToBytes(saltValue));
    return constantTimeEqual(actual, base64UrlToBytes(hashValue));
  } catch {
    return false;
  }
}

async function hashRateLimitKey(value: string) {
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(rateLimitPepper),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(value));
  return bytesToBase64Url(signature);
}

async function consumeRateLimits(email: string, request: Request) {
  const forwardedIp = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
  const keys = await Promise.all([
    hashRateLimitKey(`email:${email}`),
    hashRateLimitKey(`origin-ip:${email}:${forwardedIp}`),
  ]);
  for (const keyHash of keys) {
    const { data, error } = await admin.rpc('quick_login_consume_rate_limit', {
      p_key_hash: keyHash,
      p_max_attempts: RATE_LIMIT,
      p_window_seconds: RATE_WINDOW_SECONDS,
    });
    if (error) throw error;
    if (!data?.[0]?.allowed) return false;
  }
  return true;
}

async function findProfileByEmail(email: string) {
  const pattern = email.replace(/[\\%_]/g, '\\$&');
  const { data, error } = await admin
    .from('profiles')
    .select('id, email, is_active')
    .ilike('email', pattern)
    .maybeSingle();
  if (error) throw error;
  return data;
}

async function getAuthenticatedUser(request: Request) {
  const bearer = request.headers.get('authorization') || '';
  const token = bearer.startsWith('Bearer ') ? bearer.slice(7) : '';
  if (!token || token === serviceRoleKey) return null;
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data.user) return null;
  const { data: profile, error: profileError } = await admin
    .from('profiles')
    .select('is_active')
    .eq('id', data.user.id)
    .maybeSingle();
  if (profileError || !profile || profile.is_active === false) return null;
  return data.user;
}

async function createSessionToken(email: string) {
  const { data, error } = await admin.auth.admin.generateLink({ type: 'magiclink', email });
  if (error) throw error;
  const token = data.properties?.hashed_token;
  if (!token) throw new Error('Could not generate a one-time authentication token.');
  return { email, token, type: 'magiclink' as const };
}

async function storeChallenge({
  userId,
  email,
  purpose,
  challenge,
}: {
  userId: string | null;
  email: string;
  purpose: 'registration' | 'authentication';
  challenge: string;
}) {
  const cleanupCutoff = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const { error: cleanupError } = await admin
    .from('quick_login_challenges')
    .delete()
    .lt('expires_at', cleanupCutoff);
  if (cleanupError) throw cleanupError;

  const { data, error } = await admin
    .from('quick_login_challenges')
    .insert({
      user_id: userId,
      normalized_email: email,
      purpose,
      challenge,
      expires_at: new Date(Date.now() + 5 * 60 * 1000).toISOString(),
    })
    .select('id')
    .single();
  if (error) throw error;
  return data.id as string;
}

async function consumeChallenge(id: unknown, purpose: 'registration' | 'authentication', userId?: string) {
  if (typeof id !== 'string') return null;
  let query = admin
    .from('quick_login_challenges')
    .update({ used_at: new Date().toISOString() })
    .eq('id', id)
    .eq('purpose', purpose)
    .is('used_at', null)
    .gt('expires_at', new Date().toISOString());
  if (userId) query = query.eq('user_id', userId);
  const { data, error } = await query.select('id, user_id, normalized_email, challenge').maybeSingle();
  if (error) throw error;
  return data;
}

function asObject(value: unknown): JsonObject {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as JsonObject)
    : {};
}

function isRegistrationResponse(value: unknown): value is RegistrationResponseJSON {
  const body = asObject(value);
  const response = asObject(body.response);
  return (
    typeof body.id === 'string' &&
    typeof body.rawId === 'string' &&
    typeof body.type === 'string' &&
    typeof response.clientDataJSON === 'string' &&
    typeof response.attestationObject === 'string'
  );
}

function isAuthenticationResponse(value: unknown): value is AuthenticationResponseJSON {
  const body = asObject(value);
  const response = asObject(body.response);
  return (
    typeof body.id === 'string' &&
    typeof body.rawId === 'string' &&
    typeof body.type === 'string' &&
    typeof response.clientDataJSON === 'string' &&
    typeof response.authenticatorData === 'string' &&
    typeof response.signature === 'string'
  );
}

async function requestJson(request: Request): Promise<JsonObject> {
  try {
    const body = await request.text();
    if (body.length > 128 * 1024) return {};
    return asObject(JSON.parse(body));
  } catch {
    return {};
  }
}

async function handleRequest(request: Request) {
  const origin = request.headers.get('origin') || '';
  if (!allowedOrigins.has(origin)) return new Response('Forbidden', { status: 403 });
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders(origin) });
  if (request.method !== 'POST') return jsonResponse({ error: 'method_not_allowed' }, 405, origin);

  const payload = await requestJson(request);
  const action = payload.action;

  try {
    if (action === 'status') {
      const user = await getAuthenticatedUser(request);
      if (!user) return jsonResponse({ error: 'authentication_required' }, 401, origin);
      const [secretResult, webauthnResult] = await Promise.all([
        admin
          .from('quick_login_credentials')
          .select('pin_enabled, pattern_enabled')
          .eq('user_id', user.id)
          .maybeSingle(),
        admin
          .from('quick_login_webauthn_credentials')
          .select('credential_id')
          .eq('user_id', user.id),
      ]);
      if (secretResult.error) throw secretResult.error;
      if (webauthnResult.error) throw webauthnResult.error;
      return jsonResponse(
        {
          pin: Boolean(secretResult.data?.pin_enabled),
          pattern: Boolean(secretResult.data?.pattern_enabled),
          biometric: Boolean(webauthnResult.data?.length),
        },
        200,
        origin
      );
    }

    if (action === 'enroll-secret') {
      const user = await getAuthenticatedUser(request);
      const method = payload.method;
      if (!user) return jsonResponse({ error: 'authentication_required' }, 401, origin);
      if ((method !== 'pin' && method !== 'pattern') || !isValidSecret(method, payload.secret)) {
        return jsonResponse({ error: 'invalid_credential_format' }, 400, origin);
      }

      const hashed = await hashSecret(payload.secret);
      const values =
        method === 'pin'
          ? { pin_salt: hashed.salt, pin_hash: hashed.hash, pin_enabled: true }
          : { pattern_salt: hashed.salt, pattern_hash: hashed.hash, pattern_enabled: true };
      const { error } = await admin.from('quick_login_credentials').upsert(
        { user_id: user.id, ...values, updated_at: new Date().toISOString() },
        { onConflict: 'user_id' }
      );
      if (error) throw error;
      return jsonResponse({ success: true }, 200, origin);
    }

    if (action === 'remove-secret') {
      const user = await getAuthenticatedUser(request);
      const method = payload.method;
      if (!user) return jsonResponse({ error: 'authentication_required' }, 401, origin);
      if (method !== 'pin' && method !== 'pattern') {
        return jsonResponse({ error: 'invalid_method' }, 400, origin);
      }
      const values =
        method === 'pin'
          ? { pin_salt: null, pin_hash: null, pin_enabled: false }
          : { pattern_salt: null, pattern_hash: null, pattern_enabled: false };
      const { error } = await admin
        .from('quick_login_credentials')
        .update({ ...values, updated_at: new Date().toISOString() })
        .eq('user_id', user.id);
      if (error) throw error;
      return jsonResponse({ success: true }, 200, origin);
    }

    if (action === 'login-secret') {
      const email = normalizeEmail(payload.email);
      const method = payload.method;
      const secret = typeof payload.secret === 'string' ? payload.secret : '';
      if (!email || (method !== 'pin' && method !== 'pattern') || !isValidSecret(method, secret)) {
        return jsonResponse({ error: 'invalid_credentials' }, 401, origin);
      }
      if (!(await consumeRateLimits(email, request))) {
        return jsonResponse({ error: 'try_again_later' }, 429, origin);
      }

      const profile = await findProfileByEmail(email);
      const { data: credentials, error } = profile
        ? await admin.from('quick_login_credentials').select('*').eq('user_id', profile.id).maybeSingle()
        : { data: null, error: null };
      if (error) throw error;

      const enabled = method === 'pin' ? credentials?.pin_enabled : credentials?.pattern_enabled;
      const salt = method === 'pin' ? credentials?.pin_salt : credentials?.pattern_salt;
      const hash = method === 'pin' ? credentials?.pin_hash : credentials?.pattern_hash;
      const matches =
        enabled && salt && hash
          ? await verifySecret(secret, salt, hash)
          : await (async () => {
              const dummy = await deriveSecret(secret || 'invalid', new Uint8Array(16));
              return constantTimeEqual(dummy, new Uint8Array(32));
            })();

      if (!profile || profile.is_active === false || !matches) {
        return jsonResponse({ error: 'invalid_credentials' }, 401, origin);
      }
      return jsonResponse(await createSessionToken(profile.email), 200, origin);
    }

    if (action === 'webauthn-register-options') {
      const user = await getAuthenticatedUser(request);
      if (!user) return jsonResponse({ error: 'authentication_required' }, 401, origin);
      const rpID = new URL(origin).hostname;
      const { data: existing, error } = await admin
        .from('quick_login_webauthn_credentials')
        .select('credential_id, transports')
        .eq('user_id', user.id);
      if (error) throw error;
      const options = await generateRegistrationOptions({
        rpName: 'MUDH-TMS',
        rpID,
        userID: encoder.encode(user.id),
        userName: user.email || user.id,
        userDisplayName: user.user_metadata?.full_name || user.email || 'MUDH-TMS User',
        attestationType: 'none',
        authenticatorSelection: {
          authenticatorAttachment: 'platform',
          residentKey: 'preferred',
          userVerification: 'required',
        },
        excludeCredentials: (existing || []).map((credential) => ({
          id: credential.credential_id,
          transports: credential.transports,
        })),
      });
      const challengeId = await storeChallenge({
        userId: user.id,
        email: normalizeEmail(user.email),
        purpose: 'registration',
        challenge: options.challenge,
      });
      return jsonResponse({ challengeId, options }, 200, origin);
    }

    if (action === 'webauthn-register-verify') {
      const user = await getAuthenticatedUser(request);
      if (!user) return jsonResponse({ error: 'authentication_required' }, 401, origin);
      const challenge = await consumeChallenge(payload.challengeId, 'registration', user.id);
      if (!challenge) return jsonResponse({ error: 'challenge_invalid' }, 400, origin);
      const registrationResponse = isRegistrationResponse(payload.response) ? payload.response : null;
      if (!registrationResponse) return jsonResponse({ error: 'invalid_biometric_response' }, 400, origin);
      const verification = await verifyRegistrationResponse({
        response: registrationResponse,
        expectedChallenge: challenge.challenge,
        expectedOrigin: origin,
        expectedRPID: new URL(origin).hostname,
        requireUserVerification: true,
      });
      if (!verification.verified || !verification.registrationInfo) {
        return jsonResponse({ error: 'biometric_verification_failed' }, 401, origin);
      }
      const credential = verification.registrationInfo.credential;
      const transportValues = asObject(registrationResponse.response).transports;
      const transports = Array.isArray(transportValues)
        ? transportValues.filter((transport): transport is string => typeof transport === 'string')
        : [];
      const { error } = await admin.from('quick_login_webauthn_credentials').insert({
        credential_id: credential.id,
        user_id: user.id,
        public_key: bytesToBase64Url(credential.publicKey),
        sign_count: credential.counter,
        transports,
        device_type: verification.registrationInfo.credentialDeviceType,
        backed_up: verification.registrationInfo.credentialBackedUp,
      });
      if (error) throw error;
      return jsonResponse({ success: true }, 200, origin);
    }

    if (action === 'webauthn-remove-all') {
      const user = await getAuthenticatedUser(request);
      if (!user) return jsonResponse({ error: 'authentication_required' }, 401, origin);
      const { error } = await admin
        .from('quick_login_webauthn_credentials')
        .delete()
        .eq('user_id', user.id);
      if (error) throw error;
      return jsonResponse({ success: true }, 200, origin);
    }

    if (action === 'webauthn-login-options') {
      const email = normalizeEmail(payload.email);
      if (!email || !(await consumeRateLimits(email, request))) {
        return jsonResponse({ error: email ? 'try_again_later' : 'invalid_credentials' }, email ? 429 : 401, origin);
      }
      const profile = await findProfileByEmail(email);
      const { data: credentials, error } = profile
        ? await admin
            .from('quick_login_webauthn_credentials')
            .select('credential_id, transports')
            .eq('user_id', profile.id)
        : { data: [], error: null };
      if (error) throw error;

      const options = await generateAuthenticationOptions({
        rpID: new URL(origin).hostname,
        allowCredentials: (credentials || []).map((credential) => ({
          id: credential.credential_id,
          transports: credential.transports,
        })),
        userVerification: 'required',
      });
      const challengeId = await storeChallenge({
        userId: profile?.id || null,
        email,
        purpose: 'authentication',
        challenge: options.challenge,
      });
      return jsonResponse({ challengeId, options }, 200, origin);
    }

    if (action === 'webauthn-login-verify') {
      const challenge = await consumeChallenge(payload.challengeId, 'authentication');
      if (!challenge?.user_id) return jsonResponse({ error: 'invalid_credentials' }, 401, origin);
      if (!(await consumeRateLimits(challenge.normalized_email, request))) {
        return jsonResponse({ error: 'try_again_later' }, 429, origin);
      }
      const authenticationResponse = isAuthenticationResponse(payload.response) ? payload.response : null;
      if (!authenticationResponse) return jsonResponse({ error: 'invalid_credentials' }, 401, origin);
      const credentialId = authenticationResponse.id;
      const { data: credential, error } = await admin
        .from('quick_login_webauthn_credentials')
        .select('*')
        .eq('credential_id', credentialId)
        .eq('user_id', challenge.user_id)
        .maybeSingle();
      if (error) throw error;
      if (!credential) return jsonResponse({ error: 'invalid_credentials' }, 401, origin);

      const verification = await verifyAuthenticationResponse({
        response: authenticationResponse,
        expectedChallenge: challenge.challenge,
        expectedOrigin: origin,
        expectedRPID: new URL(origin).hostname,
        credential: {
          id: credential.credential_id,
          publicKey: base64UrlToBytes(credential.public_key),
          counter: Number(credential.sign_count),
          transports: credential.transports,
        },
        requireUserVerification: true,
      });
      if (!verification.verified) return jsonResponse({ error: 'invalid_credentials' }, 401, origin);

      const { error: updateError } = await admin
        .from('quick_login_webauthn_credentials')
        .update({
          sign_count: verification.authenticationInfo.newCounter,
          last_used_at: new Date().toISOString(),
        })
        .eq('credential_id', credential.credential_id)
        .eq('sign_count', credential.sign_count)
        .select('credential_id')
        .maybeSingle();
      if (updateError) throw updateError;

      const profile = await findProfileByEmail(challenge.normalized_email);
      if (!profile || profile.id !== credential.user_id || profile.is_active === false) {
        return jsonResponse({ error: 'invalid_credentials' }, 401, origin);
      }
      return jsonResponse(await createSessionToken(profile.email), 200, origin);
    }

    return jsonResponse({ error: 'unsupported_action' }, 400, origin);
  } catch (error) {
    console.error('quick-login request failed', {
      action: typeof action === 'string' ? action : 'unknown',
      errorName: error instanceof Error ? error.name : 'unknown',
    });
    return jsonResponse({ error: 'quick_login_unavailable' }, 500, origin);
  }
}

Deno.serve(handleRequest);
