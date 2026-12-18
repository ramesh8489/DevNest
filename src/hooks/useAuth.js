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
import { isSupabaseConfigured, supabase } from '../services/supabaseClient';
import {
  deleteSupabaseProfile,
  fetchSupabaseAuthState,
  registerWithSupabase,
  signInWithSupabase,
  signOutSupabase,
  updateSupabasePassword,
} from '../services/supabaseDataService';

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

    if (isSupabaseConfigured && supabase) {
      fetchSupabaseAuthState().then((state) => {
        if (!mounted) return;
        setCurrentUser(state.currentUser);
        setUsers(state.users);
        setDefaultAdminActive(false);
        setAuthReady(true);
      });

      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange((_event, session) => {
        if (!mounted) return;
        if (!session?.user) {
          setCurrentUser(null);
          setUsers([]);
          setAuthReady(true);
          return;
        }
        fetchSupabaseAuthState().then((state) => {
          if (!mounted) return;
          setCurrentUser(state.currentUser);
          setUsers(state.users);
          setAuthReady(true);
        });
      });

      return () => {
        mounted = false;
        subscription.unsubscribe();
      };
    }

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
    if (isSupabaseConfigured) {
      const result = await signInWithSupabase(credentials);
      if (result.ok) {
        setUsers(result.users);
        setCurrentUser(result.user);
        setDefaultAdminActive(false);
      }
      return result;
    }

    const result = await authenticateUser(credentials);
    if (result.ok) {
      setUsers(result.users);
      setCurrentUser(result.user);
      setDefaultAdminActive(isDefaultAdminPasswordStillActive(result.users));
    }
    return result;
  }, []);

  const register = useCallback(async (details) => {
    if (isSupabaseConfigured) {
      const result = await registerWithSupabase(details);
      if (result.ok && !result.needsEmailConfirmation) {
        setUsers(result.users);
        setCurrentUser(result.user);
        setDefaultAdminActive(false);
      }
      return result;
    }

    const result = await registerUser(details);
    if (result.ok) {
      setUsers(result.users);
      setCurrentUser(result.user);
      setDefaultAdminActive(isDefaultAdminPasswordStillActive(result.users));
    }
    return result;
  }, []);

  const logout = useCallback(async () => {
    if (isSupabaseConfigured) {
      await signOutSupabase();
      setCurrentUser(null);
      setUsers([]);
      return;
    }
    logoutSession();
    setCurrentUser(null);
  }, []);

  const updatePassword = useCallback(
    async ({ currentPassword, newPassword, confirmNewPassword }) => {
      if (!currentUser) {
        return { ok: false, error: 'You must be signed in.' };
      }
      if (isSupabaseConfigured) {
        const result = await updateSupabasePassword({
          email: currentUser.email,
          currentPassword,
          newPassword,
          confirmNewPassword,
        });
        if (result.ok) {
          setUsers(result.users);
          setCurrentUser(result.user);
        }
        return result;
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
        setDefaultAdminActive(isDefaultAdminPasswordStillActive(result.users));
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
      if (isSupabaseConfigured) {
        if (currentUser.role !== 'admin') {
          return { ok: false, error: 'Only an Admin account can remove users.' };
        }
        const result = await deleteSupabaseProfile(targetUserId);
        if (result.ok) {
          setUsers(result.users);
        }
        return result;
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
    isSupabaseMode: isSupabaseConfigured,
    isAuthenticated: Boolean(currentUser),
    isAdmin: currentUser?.role === 'admin',
    login,
    register,
    logout,
    updatePassword,
    removeUser,
  };
}
