import { supabase } from '../supabaseClient.js';

const FUNCTION_NAME = 'quick-login-auth';

function decodeBase64Url(value) {
  const padded = value.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((value.length + 3) % 4);
  const binary = atob(padded);
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

function encodeBase64Url(value) {
  const bytes = value instanceof Uint8Array ? value : new Uint8Array(value);
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

async function invoke(action, payload = {}) {
  const { data, error } = await supabase.functions.invoke(FUNCTION_NAME, {
    body: { action, ...payload },
  });
  if (error) {
    let responseError;
    try {
      responseError = await error.context?.clone?.().json();
    } catch {
      responseError = null;
    }
    throw new Error(responseError?.error || error.message);
  }
  if (data?.error) throw new Error(data.error);
  return data;
}

async function establishSession({ email, token, type }) {
  const { data, error } = await supabase.auth.verifyOtp({ email, token, type });
  if (error) throw error;
  if (!data.session) throw new Error('session_not_created');
  return data.session;
}

function serializeAttestation(credential) {
  return {
    id: credential.id,
    rawId: encodeBase64Url(credential.rawId),
    type: credential.type,
    response: {
      clientDataJSON: encodeBase64Url(credential.response.clientDataJSON),
      attestationObject: encodeBase64Url(credential.response.attestationObject),
      transports: credential.response.getTransports?.() || [],
    },
    clientExtensionResults: credential.getClientExtensionResults(),
  };
}

function serializeAssertion(credential) {
  return {
    id: credential.id,
    rawId: encodeBase64Url(credential.rawId),
    type: credential.type,
    response: {
      clientDataJSON: encodeBase64Url(credential.response.clientDataJSON),
      authenticatorData: encodeBase64Url(credential.response.authenticatorData),
      signature: encodeBase64Url(credential.response.signature),
      userHandle: credential.response.userHandle ? encodeBase64Url(credential.response.userHandle) : null,
    },
    clientExtensionResults: credential.getClientExtensionResults(),
  };
}

function decodeCreationOptions(options) {
  return {
    ...options,
    challenge: decodeBase64Url(options.challenge),
    user: { ...options.user, id: decodeBase64Url(options.user.id) },
    excludeCredentials: (options.excludeCredentials || []).map((credential) => ({
      ...credential,
      id: decodeBase64Url(credential.id),
    })),
  };
}

function decodeRequestOptions(options) {
  return {
    ...options,
    challenge: decodeBase64Url(options.challenge),
    allowCredentials: (options.allowCredentials || []).map((credential) => ({
      ...credential,
      id: decodeBase64Url(credential.id),
    })),
  };
}

export async function loginWithQuickSecret(email, method, secret) {
  const issued = await invoke('login-secret', { email, method, secret });
  return establishSession(issued);
}

export async function loginWithQuickBiometric(email) {
  if (!navigator.credentials?.get || !navigator.PublicKeyCredential) {
    throw new Error('webauthn_unavailable');
  }
  const { challengeId, options } = await invoke('webauthn-login-options', { email });
  const assertion = await navigator.credentials.get({ publicKey: decodeRequestOptions(options) });
  if (!assertion) throw new Error('biometric_cancelled');
  const issued = await invoke('webauthn-login-verify', {
    challengeId,
    response: serializeAssertion(assertion),
  });
  return establishSession(issued);
}

export async function getQuickLoginStatus() {
  return invoke('status');
}

export async function enrollQuickLoginSecret(method, secret) {
  return invoke('enroll-secret', { method, secret });
}

export async function removeQuickLoginSecret(method) {
  return invoke('remove-secret', { method });
}

export async function enrollQuickLoginBiometric() {
  if (!navigator.credentials?.create || !navigator.PublicKeyCredential) {
    throw new Error('webauthn_unavailable');
  }
  const { challengeId, options } = await invoke('webauthn-register-options');
  const credential = await navigator.credentials.create({ publicKey: decodeCreationOptions(options) });
  if (!credential) throw new Error('biometric_cancelled');
  return invoke('webauthn-register-verify', {
    challengeId,
    response: serializeAttestation(credential),
  });
}

export async function removeQuickLoginBiometrics() {
  return invoke('webauthn-remove-all');
}

export function getLocalQuickLoginAvailability(email) {
  if (!email) return {};
  try {
    return JSON.parse(localStorage.getItem(`mudh_quick_login_${email.trim().toLowerCase()}`) || '{}');
  } catch {
    return {};
  }
}

export function setLocalQuickLoginAvailability(email, availability) {
  if (!email) return;
  try {
    localStorage.setItem(`mudh_quick_login_${email.trim().toLowerCase()}`, JSON.stringify(availability));
  } catch {}
}

export function getQuickLoginErrorMessage(error, lang = 'en') {
  const code = error?.message || String(error);
  const messages = {
    en: {
      invalid_credentials: 'The credential could not be verified. Check it and try again.',
      try_again_later: 'Too many attempts. Please wait before trying again.',
      biometric_cancelled: 'Biometric verification was cancelled.',
      webauthn_unavailable: 'This browser does not support a platform biometric authenticator.',
      session_not_created: 'Authentication could not establish a session. Sign in with your password.',
    },
    dr: {
      invalid_credentials: 'اطلاعات ورود تأیید نشد. آن را بررسی کرده دوباره تلاش کنید.',
      try_again_later: 'تلاش‌های زیاد انجام شده است. لطفاً بعداً دوباره تلاش کنید.',
      biometric_cancelled: 'تأیید بیومتریک لغو شد.',
      webauthn_unavailable: 'این مرورگر از احراز هویت بیومتریک دستگاه پشتیبانی نمی‌کند.',
      session_not_created: 'نشست ورود ایجاد نشد. با رمز عبور وارد شوید.',
    },
    ps: {
      invalid_credentials: 'د ننوتلو معلومات تایید نه شول. سم یې کړئ او بیا هڅه وکړئ.',
      try_again_later: 'ډېرې هڅې شوې دي. مهرباني وکړئ وروسته بیا هڅه وکړئ.',
      biometric_cancelled: 'بایومیټریک تایید لغوه شو.',
      webauthn_unavailable: 'دا براوزر د وسیلې بایومیټریک تصدیق نه ملاتړ کوي.',
      session_not_created: 'د ننوتلو ناسته جوړه نه شوه. د پټنوم له لارې ننوتل وکړئ.',
    },
  };
  return messages[lang]?.[code] || error?.message || String(error);
}
