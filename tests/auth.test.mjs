import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import {
  authenticateUser,
  changeUserPassword,
  DEFAULT_ADMIN_CREDENTIALS,
  deleteRegisteredUser,
  ensureAuthInitialized,
  loadActiveSessionUser,
  logoutSession,
  registerUser,
} from '../src/services/authService.js';
import { STORAGE_KEYS } from '../src/utils/constants.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem(key) {
      return map.has(key) ? map.get(key) : null;
    },
    setItem(key, val) {
      map.set(key, String(val));
    },
    removeItem(key) {
      map.delete(key);
    },
    clear() {
      map.clear();
    },
  };
}

describe('DevNest Frontend Auth, Registration & Default Admin Account', () => {
  beforeEach(() => {
    const store = createMemoryStorage();
    globalThis.localStorage = store;
    globalThis.window = { localStorage: store };
  });

  it('seeds default Admin account with salted SHA-256 hash and supports email or username login', async () => {
    const users = await ensureAuthInitialized();
    assert.equal(users.length, 1);
    assert.equal(users[0].role, 'admin');
    assert.equal(users[0].email, DEFAULT_ADMIN_CREDENTIALS.email);
    assert.equal(users[0].isDefaultPassword, true);

    // Ensure plaintext admin password is NEVER stored anywhere in LocalStorage
    const rawStored = globalThis.localStorage.getItem(STORAGE_KEYS.AUTH_USERS);
    assert.equal(rawStored.includes(DEFAULT_ADMIN_CREDENTIALS.password), false);

    // Wrong password rejected
    const badLogin = await authenticateUser({
      identifier: 'admin',
      password: 'WrongPassword',
    });
    assert.equal(badLogin.ok, false);

    // Login using username 'admin' succeeds
    const goodLogin = await authenticateUser({
      identifier: 'admin',
      password: DEFAULT_ADMIN_CREDENTIALS.password,
    });
    assert.equal(goodLogin.ok, true);
    assert.equal(goodLogin.user.role, 'admin');
    assert.equal(goodLogin.user.passwordHash, undefined);

    const active = loadActiveSessionUser(await ensureAuthInitialized());
    assert.equal(active.email, DEFAULT_ADMIN_CREDENTIALS.email);
  });

  it('registers new user accounts, prevents duplicate/reserved emails, and supports logout without touching projects', async () => {
    globalThis.localStorage.setItem(
      STORAGE_KEYS.PROJECTS,
      JSON.stringify([{ id: 'p-keep', name: 'Existing Project' }])
    );

    const mismatch = await registerUser({
      name: 'Arjun',
      email: 'arjun@example.com',
      password: 'Password123',
      confirmPassword: 'DifferentPassword',
    });
    assert.equal(mismatch.ok, false);
    assert.ok(mismatch.errors.confirmPassword);

    const reserved = await registerUser({
      name: 'Fake Admin',
      email: DEFAULT_ADMIN_CREDENTIALS.email,
      password: 'Password123',
      confirmPassword: 'Password123',
    });
    assert.equal(reserved.ok, false);
    assert.ok(reserved.errors.email);

    const created = await registerUser({
      name: 'Arjun Kumar',
      email: 'arjun@example.com',
      password: 'Password123',
      confirmPassword: 'Password123',
    });
    assert.equal(created.ok, true);
    assert.equal(created.user.role, 'user');

    // Duplicate email rejected
    const dup = await registerUser({
      name: 'Arjun 2',
      email: 'ARJUN@example.com',
      password: 'Password123',
      confirmPassword: 'Password123',
    });
    assert.equal(dup.ok, false);
    assert.ok(dup.errors.email);

    // Logout keeps projects intact
    logoutSession();
    const activeAfterLogout = loadActiveSessionUser(await ensureAuthInitialized());
    assert.equal(activeAfterLogout, null);
    assert.ok(globalThis.localStorage.getItem(STORAGE_KEYS.PROJECTS).includes('p-keep'));
  });

  it('allows changing Admin password securely and restricts user deletion to Admin role', async () => {
    const adminLogin = await authenticateUser({
      identifier: DEFAULT_ADMIN_CREDENTIALS.email,
      password: DEFAULT_ADMIN_CREDENTIALS.password,
    });
    assert.equal(adminLogin.ok, true);

    const pwUpdate = await changeUserPassword({
      userId: adminLogin.user.id,
      currentPassword: DEFAULT_ADMIN_CREDENTIALS.password,
      newPassword: 'NewStrongPassword!99',
      confirmNewPassword: 'NewStrongPassword!99',
    });
    assert.equal(pwUpdate.ok, true);
    assert.equal(pwUpdate.user.isDefaultPassword, false);

    // Old default password now fails; new password works
    const oldAttempt = await authenticateUser({
      identifier: 'admin',
      password: DEFAULT_ADMIN_CREDENTIALS.password,
    });
    assert.equal(oldAttempt.ok, false);

    const newAttempt = await authenticateUser({
      identifier: 'admin',
      password: 'NewStrongPassword!99',
    });
    assert.equal(newAttempt.ok, true);

    // Register a normal user and verify permission checks on deleteRegisteredUser
    const userReg = await registerUser({
      name: 'Member One',
      email: 'member1@example.com',
      password: 'MemberPass1',
      confirmPassword: 'MemberPass1',
    });
    assert.equal(userReg.ok, true);

    const nonAdminDelete = await deleteRegisteredUser({
      actingAdminId: userReg.user.id,
      targetUserId: adminLogin.user.id,
    });
    assert.equal(nonAdminDelete.ok, false);

    const adminDeletesAdmin = await deleteRegisteredUser({
      actingAdminId: adminLogin.user.id,
      targetUserId: adminLogin.user.id,
    });
    assert.equal(adminDeletesAdmin.ok, false);

    const adminDeletesMember = await deleteRegisteredUser({
      actingAdminId: adminLogin.user.id,
      targetUserId: userReg.user.id,
    });
    assert.equal(adminDeletesMember.ok, true);
    assert.equal(
      adminDeletesMember.users.some((u) => u.id === userReg.user.id),
      false
    );
  });
});
