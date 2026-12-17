import { useCallback, useEffect, useState } from 'react';
import {
  authenticateUser,
  changeUserPassword,
  deleteRegisteredUser,
  ensureAuthInitialized,
  isDefaultAdminPasswordStillActive,
  loadActiveSessionUser,
  logoutSession,
  registerUser,
  stripPrivateUserFields,
} from '../services/authService';

export function useAuth() {
  const [authReady, setAuthReady] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [users, setUsers] = useState([]);
  const [defaultAdminActive, setDefaultAdminActive] = useState(false);

  const syncStateFromUsers = useCallback((rawUsers, explicitSessionUser) => {
    const cleanUsers = rawUsers.map(stripPrivateUserFields);
    setUsers(cleanUsers);
    setDefaultAdminActive(isDefaultAdminPasswordStillActive(rawUsers));
    if (explicitSessionUser !== undefined) {
      setCurrentUser(explicitSessionUser);
    } else {
      setCurrentUser(loadActiveSessionUser(rawUsers));
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    ensureAuthInitialized().then((rawUsers) => {
      if (!mounted) return;
      syncStateFromUsers(rawUsers);
      setAuthReady(true);
    });
    return () => {
      mounted = false;
    };
  }, [syncStateFromUsers]);

  const login = useCallback(async (credentials) => {
    const result = await authenticateUser(credentials);
    if (result.ok) {
      setUsers(result.users);
      setCurrentUser(result.user);
      setDefaultAdminActive(
        isDefaultAdminPasswordStillActive(result.users)
      );
    }
    return result;
  }, []);

  const register = useCallback(async (details) => {
    const result = await registerUser(details);
    if (result.ok) {
      setUsers(result.users);
      setCurrentUser(result.user);
      setDefaultAdminActive(
        isDefaultAdminPasswordStillActive(result.users)
      );
    }
    return result;
  }, []);

  const logout = useCallback(() => {
    logoutSession();
    setCurrentUser(null);
  }, []);

  const updatePassword = useCallback(
    async ({ currentPassword, newPassword, confirmNewPassword }) => {
      if (!currentUser) {
        return { ok: false, error: 'You must be signed in.' };
      }
      const result = await changeUserPassword({
        userId: currentUser.id,
        currentPassword,
        newPassword,
        confirmNewPassword,
      });
      if (result.ok) {
        setUsers(result.users);
        setCurrentUser(result.user);
        setDefaultAdminActive(
          isDefaultAdminPasswordStillActive(result.users)
        );
      }
      return result;
    },
    [currentUser]
  );

  const removeUser = useCallback(
    async (targetUserId) => {
      if (!currentUser) {
        return { ok: false, error: 'You must be signed in.' };
      }
      const result = await deleteRegisteredUser({
        actingAdminId: currentUser.id,
        targetUserId,
      });
      if (result.ok) {
        setUsers(result.users);
      }
      return result;
    },
    [currentUser]
  );

  return {
    authReady,
    currentUser,
    users,
    defaultAdminActive,
    isAuthenticated: Boolean(currentUser),
    isAdmin: currentUser?.role === 'admin',
    login,
    register,
    logout,
    updatePassword,
    removeUser,
  };
}
