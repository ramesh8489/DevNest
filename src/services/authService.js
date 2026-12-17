import { STORAGE_KEYS } from '../utils/constants.js';

export const DEFAULT_ADMIN_CREDENTIALS = {
  name: 'DevNest Admin',
  username: 'admin',
  email: 'admin@devnest.local',
  password: 'Admin@123',
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const FORBIDDEN_IDS = new Set(['__proto__', 'constructor', 'prototype']);

function getStorage() {
  try {
    return typeof window !== 'undefined' ? window.localStorage : globalThis.localStorage;
  } catch {
    return null;
  }
}

function safeReadJson(key) {
  const storage = getStorage();
  if (!storage) return null;
  try {
    const raw = storage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function safeWriteJson(key, value) {
  const storage = getStorage();
  if (!storage) return false;
  try {
    storage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

function bytesToHex(bytes) {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export function generateSalt() {
  if (typeof globalThis.crypto?.getRandomValues === 'function') {
    const arr = new Uint8Array(16);
    globalThis.crypto.getRandomValues(arr);
    return bytesToHex(arr);
  }
  return `${Date.now().toString(16)}${Math.random().toString(16).slice(2, 10)}`;
}

function generateUserId() {
  if (typeof globalThis.crypto?.randomUUID === 'function') {
    return `usr-${globalThis.crypto.randomUUID()}`;
  }
  return `usr-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

/**
 * Hashes a password + per-user salt via Web Crypto SHA-256.
 * Keeps stored credentials free of plaintext passwords in LocalStorage.
 */
export async function hashPassword(password, salt) {
  const input = new TextEncoder().encode(`${salt}:${String(password)}`);
  if (globalThis.crypto?.subtle?.digest) {
    const digest = await globalThis.crypto.subtle.digest('SHA-256', input);
    return bytesToHex(new Uint8Array(digest));
  }
  // Fallback FNV/XOR digest only if Web Crypto is unavailable in an exotic test environment
  let h1 = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    h1 ^= input[i];
    h1 = Math.imul(h1, 0x01000193);
  }
  return (h1 >>> 0).toString(16).padStart(8, '0');
}

function sanitizeStoredUser(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const id = typeof raw.id === 'string' ? raw.id.trim().slice(0, 100) : '';
  const name = typeof raw.name === 'string' ? raw.name.trim().slice(0, 60) : '';
  const email =
    typeof raw.email === 'string' ? raw.email.trim().toLowerCase().slice(0, 120) : '';
  const username =
    typeof raw.username === 'string'
      ? raw.username.trim().toLowerCase().slice(0, 40)
      : '';
  const passwordHash =
    typeof raw.passwordHash === 'string' ? raw.passwordHash.trim() : '';
  const salt = typeof raw.salt === 'string' ? raw.salt.trim() : '';

  if (!id || FORBIDDEN_IDS.has(id) || !name || !email || !passwordHash || !salt) {
    return null;
  }

  return {
    id,
    name,
    email,
    username,
    role: raw.role === 'admin' ? 'admin' : 'user',
    passwordHash,
    salt,
    isDefaultPassword: Boolean(raw.isDefaultPassword),
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString(),
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : new Date().toISOString(),
    lastLoginAt: typeof raw.lastLoginAt === 'string' ? raw.lastLoginAt : null,
  };
}

export function stripPrivateUserFields(user) {
  if (!user) return null;
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    username: user.username,
    role: user.role,
    isDefaultPassword: Boolean(user.isDefaultPassword),
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
    lastLoginAt: user.lastLoginAt,
  };
}

function loadUsersRaw() {
  const parsed = safeReadJson(STORAGE_KEYS.AUTH_USERS);
  if (!Array.isArray(parsed)) return [];
  const seenIds = new Set();
  const seenEmails = new Set();
  const clean = [];
  for (const item of parsed) {
    const user = sanitizeStoredUser(item);
    if (!user || seenIds.has(user.id) || seenEmails.has(user.email)) continue;
    seenIds.add(user.id);
    seenEmails.add(user.email);
    clean.push(user);
  }
  return clean;
}

/**
 * Ensures the default Admin account is present in LocalStorage on first load
 * (or if storage had no admin account), hashed with a unique salt.
 */
export async function ensureAuthInitialized() {
  const users = loadUsersRaw();
  const hasAdmin = users.some((u) => u.role === 'admin');
  if (!hasAdmin) {
    const nowIso = new Date().toISOString();
    const salt = generateSalt();
    const passwordHash = await hashPassword(DEFAULT_ADMIN_CREDENTIALS.password, salt);
    const adminUser = {
      id: 'usr-admin-default',
      name: DEFAULT_ADMIN_CREDENTIALS.name,
      email: DEFAULT_ADMIN_CREDENTIALS.email,
      username: DEFAULT_ADMIN_CREDENTIALS.username,
      role: 'admin',
      passwordHash,
      salt,
      isDefaultPassword: true,
      createdAt: nowIso,
      updatedAt: nowIso,
      lastLoginAt: null,
    };
    const nextUsers = [adminUser, ...users];
    safeWriteJson(STORAGE_KEYS.AUTH_USERS, nextUsers);
    return nextUsers;
  }
  return users;
}

export function loadActiveSessionUser(usersList) {
  const session = safeReadJson(STORAGE_KEYS.AUTH_SESSION);
  if (!session || typeof session.userId !== 'string') return null;
  const match = usersList.find((u) => u.id === session.userId);
  return match ? stripPrivateUserFields(match) : null;
}

export function isDefaultAdminPasswordStillActive(usersList = []) {
  const admin = usersList.find(
    (u) => u.role === 'admin' && u.email === DEFAULT_ADMIN_CREDENTIALS.email
  );
  return Boolean(admin?.isDefaultPassword);
}

export function validateLoginInputs({ identifier, password }) {
  const errors = {};
  const idVal = typeof identifier === 'string' ? identifier.trim() : '';
  const pwVal = typeof password === 'string' ? password : '';
  if (!idVal) {
    errors.identifier = 'Enter your email address or username (e.g., admin).';
  }
  if (!pwVal) {
    errors.password = 'Password is required.';
  }
  return errors;
}

export function validateRegisterInputs({ name, email, password, confirmPassword }) {
  const errors = {};
  const nameVal = typeof name === 'string' ? name.trim() : '';
  const emailVal = typeof email === 'string' ? email.trim().toLowerCase() : '';
  const pwVal = typeof password === 'string' ? password : '';
  const confirmVal = typeof confirmPassword === 'string' ? confirmPassword : '';

  if (!nameVal) {
    errors.name = 'Full name is required.';
  } else if (nameVal.length < 2 || nameVal.length > 60) {
    errors.name = 'Name must be between 2 and 60 characters.';
  }

  if (!emailVal) {
    errors.email = 'Email address is required.';
  } else if (!EMAIL_RE.test(emailVal)) {
    errors.email = 'Enter a valid email address.';
  } else if (emailVal === DEFAULT_ADMIN_CREDENTIALS.email) {
    errors.email = 'This email is reserved for the Admin account.';
  }

  if (!pwVal) {
    errors.password = 'Password is required.';
  } else if (pwVal.length < 6) {
    errors.password = 'Password must be at least 6 characters.';
  } else if (pwVal.length > 128) {
    errors.password = 'Password must be 128 characters or fewer.';
  }

  if (!confirmVal) {
    errors.confirmPassword = 'Please confirm your password.';
  } else if (pwVal !== confirmVal) {
    errors.confirmPassword = 'Passwords do not match.';
  }

  return errors;
}

export async function authenticateUser({ identifier, password }) {
  const errors = validateLoginInputs({ identifier, password });
  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  const users = await ensureAuthInitialized();
  const normalizedId = identifier.trim().toLowerCase();
  const candidate = users.find(
    (u) =>
      u.email.toLowerCase() === normalizedId ||
      (u.username && u.username.toLowerCase() === normalizedId)
  );

  if (!candidate) {
    return {
      ok: false,
      error: 'Invalid email/username or password.',
    };
  }

  const computedHash = await hashPassword(password, candidate.salt);
  if (computedHash !== candidate.passwordHash) {
    return {
      ok: false,
      error: 'Invalid email/username or password.',
    };
  }

  const nowIso = new Date().toISOString();
  const updatedUsers = users.map((u) =>
    u.id === candidate.id ? { ...u, lastLoginAt: nowIso } : u
  );
  safeWriteJson(STORAGE_KEYS.AUTH_USERS, updatedUsers);
  safeWriteJson(STORAGE_KEYS.AUTH_SESSION, {
    userId: candidate.id,
    signedInAt: nowIso,
  });

  const signedInUser = updatedUsers.find((u) => u.id === candidate.id);
  return {
    ok: true,
    user: stripPrivateUserFields(signedInUser),
    users: updatedUsers.map(stripPrivateUserFields),
  };
}

export async function registerUser({ name, email, password, confirmPassword }) {
  const errors = validateRegisterInputs({ name, email, password, confirmPassword });
  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  const users = await ensureAuthInitialized();
  const normalizedEmail = email.trim().toLowerCase();
  const exists = users.some((u) => u.email.toLowerCase() === normalizedEmail);
  if (exists) {
    return {
      ok: false,
      errors: { email: 'An account with this email already exists.' },
    };
  }

  const nowIso = new Date().toISOString();
  const salt = generateSalt();
  const passwordHash = await hashPassword(password, salt);

  const newUser = {
    id: generateUserId(),
    name: name.trim().slice(0, 60),
    email: normalizedEmail,
    username: '',
    role: 'user',
    passwordHash,
    salt,
    isDefaultPassword: false,
    createdAt: nowIso,
    updatedAt: nowIso,
    lastLoginAt: nowIso,
  };

  const nextUsers = [...users, newUser];
  safeWriteJson(STORAGE_KEYS.AUTH_USERS, nextUsers);
  safeWriteJson(STORAGE_KEYS.AUTH_SESSION, {
    userId: newUser.id,
    signedInAt: nowIso,
  });

  return {
    ok: true,
    user: stripPrivateUserFields(newUser),
    users: nextUsers.map(stripPrivateUserFields),
  };
}

export async function changeUserPassword({
  userId,
  currentPassword,
  newPassword,
  confirmNewPassword,
}) {
  const errors = {};
  if (!currentPassword) {
    errors.currentPassword = 'Enter your current password.';
  }
  if (!newPassword || newPassword.length < 6) {
    errors.newPassword = 'New password must be at least 6 characters.';
  } else if (newPassword.length > 128) {
    errors.newPassword = 'New password must be 128 characters or fewer.';
  }
  if (newPassword !== confirmNewPassword) {
    errors.confirmNewPassword = 'New passwords do not match.';
  }
  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  const users = await ensureAuthInitialized();
  const target = users.find((u) => u.id === userId);
  if (!target) {
    return { ok: false, error: 'Signed-in account not found.' };
  }

  const currentHash = await hashPassword(currentPassword, target.salt);
  if (currentHash !== target.passwordHash) {
    return {
      ok: false,
      errors: { currentPassword: 'Current password is incorrect.' },
    };
  }

  const newSalt = generateSalt();
  const newHash = await hashPassword(newPassword, newSalt);
  const nowIso = new Date().toISOString();

  const nextUsers = users.map((u) =>
    u.id === target.id
      ? {
          ...u,
          salt: newSalt,
          passwordHash: newHash,
          isDefaultPassword: false,
          updatedAt: nowIso,
        }
      : u
  );
  safeWriteJson(STORAGE_KEYS.AUTH_USERS, nextUsers);

  const updated = nextUsers.find((u) => u.id === target.id);
  return {
    ok: true,
    user: stripPrivateUserFields(updated),
    users: nextUsers.map(stripPrivateUserFields),
  };
}

export async function deleteRegisteredUser({ actingAdminId, targetUserId }) {
  const users = await ensureAuthInitialized();
  const actingUser = users.find((u) => u.id === actingAdminId);
  if (!actingUser || actingUser.role !== 'admin') {
    return { ok: false, error: 'Only an Admin account can remove users.' };
  }

  if (actingAdminId === targetUserId) {
    return { ok: false, error: 'You cannot delete the currently signed-in account.' };
  }

  const target = users.find((u) => u.id === targetUserId);
  if (!target) {
    return { ok: false, error: 'Account not found.' };
  }
  if (target.role === 'admin') {
    return { ok: false, error: 'Admin accounts cannot be deleted.' };
  }

  const nextUsers = users.filter((u) => u.id !== targetUserId);
  safeWriteJson(STORAGE_KEYS.AUTH_USERS, nextUsers);

  const session = safeReadJson(STORAGE_KEYS.AUTH_SESSION);
  if (session?.userId === targetUserId) {
    logoutSession();
  }

  return {
    ok: true,
    users: nextUsers.map(stripPrivateUserFields),
  };
}

export function logoutSession() {
  const storage = getStorage();
  if (!storage) return false;
  try {
    storage.removeItem(STORAGE_KEYS.AUTH_SESSION);
    return true;
  } catch {
    return false;
  }
}
