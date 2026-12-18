import {
  DEFAULT_ADMIN_CREDENTIALS,
  validateRegisterInputs,
} from './authService';
import { isSupabaseConfigured, supabase } from './supabaseClient';
import { createEmptyProfile } from '../utils/constants';
import {
  sanitizeProfileRecord,
  sanitizeProjectRecord,
} from '../utils/validation';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function mapProfileRowToUser(row, authUser = null) {
  if (!row) {
    if (!authUser) return null;
    return {
      id: authUser.id,
      name:
        authUser.user_metadata?.name ||
        (authUser.email ? authUser.email.split('@')[0] : 'User'),
      email: (authUser.email || '').toLowerCase(),
      username: '',
      role: 'user',
      isDefaultPassword: false,
      createdAt: authUser.created_at || new Date().toISOString(),
      updatedAt: authUser.updated_at || new Date().toISOString(),
      lastLoginAt: authUser.last_sign_in_at || null,
    };
  }
  return {
    id: row.id,
    name: row.name || (row.email ? row.email.split('@')[0] : 'User'),
    email: (row.email || '').toLowerCase(),
    username: row.username || '',
    role: row.role === 'admin' ? 'admin' : 'user',
    isDefaultPassword: false,
    createdAt: row.created_at || new Date().toISOString(),
    updatedAt: row.updated_at || new Date().toISOString(),
    lastLoginAt: row.last_login_at || null,
  };
}

export async function fetchSupabaseAuthState() {
  if (!isSupabaseConfigured || !supabase) {
    return { currentUser: null, users: [] };
  }

  const {
    data: { session },
    error: sessionError,
  } = await supabase.auth.getSession();

  if (sessionError || !session?.user) {
    return { currentUser: null, users: [] };
  }

  const authUser = session.user;
  const { data: profileRow } = await supabase
    .from('profiles')
    .select('id, email, name, username, role, last_login_at, created_at, updated_at')
    .eq('id', authUser.id)
    .maybeSingle();

  const currentUser = mapProfileRowToUser(profileRow, authUser);

  let users = currentUser ? [currentUser] : [];
  if (currentUser?.role === 'admin') {
    const { data: allRows } = await supabase
      .from('profiles')
      .select('id, email, name, username, role, last_login_at, created_at, updated_at')
      .order('created_at', { ascending: true });
    if (Array.isArray(allRows) && allRows.length > 0) {
      users = allRows.map((row) => mapProfileRowToUser(row));
    }
  }

  return { currentUser, users };
}

export async function signInWithSupabase({ identifier, password }) {
  const emailVal = typeof identifier === 'string' ? identifier.trim().toLowerCase() : '';
  const pwVal = typeof password === 'string' ? password : '';
  const errors = {};

  if (!emailVal) {
    errors.identifier = 'Enter your email address.';
  } else if (!EMAIL_RE.test(emailVal)) {
    errors.identifier = 'Enter a valid email address to sign in.';
  }
  if (!pwVal) {
    errors.password = 'Password is required.';
  }
  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: emailVal,
    password: pwVal,
  });

  if (error || !data?.user) {
    return {
      ok: false,
      error: error?.message || 'Invalid email or password.',
    };
  }

  await supabase
    .from('profiles')
    .update({
      last_login_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq('id', data.user.id);

  const state = await fetchSupabaseAuthState();
  return {
    ok: true,
    user: state.currentUser,
    users: state.users,
  };
}

export async function registerWithSupabase({
  name,
  email,
  password,
  confirmPassword,
}) {
  const errors = validateRegisterInputs({ name, email, password, confirmPassword });
  // Allow any valid email except the legacy local-only default
  if (
    email &&
    email.trim().toLowerCase() === DEFAULT_ADMIN_CREDENTIALS.email
  ) {
    errors.email = 'Please use a real email address.';
  }
  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  const cleanName = name.trim().slice(0, 60);
  const cleanEmail = email.trim().toLowerCase();

  const { data, error } = await supabase.auth.signUp({
    email: cleanEmail,
    password,
    options: {
      data: { name: cleanName },
    },
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  if (!data.session) {
    return {
      ok: true,
      needsEmailConfirmation: true,
      user: mapProfileRowToUser(null, data.user),
      users: [],
    };
  }

  const state = await fetchSupabaseAuthState();
  return {
    ok: true,
    needsEmailConfirmation: false,
    user: state.currentUser,
    users: state.users,
  };
}

export async function signOutSupabase() {
  if (!isSupabaseConfigured || !supabase) return;
  await supabase.auth.signOut();
}

export async function updateSupabasePassword({
  email,
  currentPassword,
  newPassword,
  confirmNewPassword,
}) {
  const errors = {};
  if (!currentPassword) {
    errors.currentPassword = 'Enter your current password.';
  }
  if (!newPassword) {
    errors.newPassword = 'Enter a new password.';
  } else if (newPassword.length < 6) {
    errors.newPassword = 'New password must be at least 6 characters.';
  } else if (newPassword.length > 128) {
    errors.newPassword = 'New password must be 128 characters or fewer.';
  }
  if (!confirmNewPassword) {
    errors.confirmNewPassword = 'Confirm your new password.';
  } else if (newPassword !== confirmNewPassword) {
    errors.confirmNewPassword = 'New passwords do not match.';
  }
  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  // Verify current password before updating
  const { error: verifyError } = await supabase.auth.signInWithPassword({
    email,
    password: currentPassword,
  });
  if (verifyError) {
    return {
      ok: false,
      errors: { currentPassword: 'Current password is incorrect.' },
    };
  }

  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) {
    return { ok: false, error: error.message };
  }

  const state = await fetchSupabaseAuthState();
  return {
    ok: true,
    user: state.currentUser,
    users: state.users,
  };
}

export async function deleteSupabaseProfile(targetUserId) {
  const { error } = await supabase
    .from('profiles')
    .delete()
    .eq('id', targetUserId);
  if (error) {
    return { ok: false, error: error.message };
  }
  const state = await fetchSupabaseAuthState();
  return { ok: true, users: state.users };
}

// --- Projects & Settings ---

export async function loadUserProjectsAndSettings(userId) {
  const [projectsRes, settingsRes] = await Promise.all([
    supabase
      .from('projects')
      .select('id, data, created_at, updated_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false }),
    supabase
      .from('user_settings')
      .select('custom_categories')
      .eq('user_id', userId)
      .maybeSingle(),
  ]);

  if (projectsRes.error) {
    return { ok: false, error: projectsRes.error.message };
  }

  const projects = [];
  for (const row of projectsRes.data || []) {
    const sanitized = sanitizeProjectRecord({
      ...(row.data || {}),
      id: row.id,
    });
    if (sanitized) projects.push(sanitized);
  }

  const hasSettingsRow = Boolean(settingsRes.data);
  const customCategories = Array.isArray(settingsRes.data?.custom_categories)
    ? settingsRes.data.custom_categories.filter((c) => typeof c === 'string')
    : [];

  return {
    ok: true,
    projects,
    customCategories,
    hasSettingsRow,
  };
}

export async function upsertSupabaseProject(userId, project) {
  const { error } = await supabase.from('projects').upsert(
    {
      id: project.id,
      user_id: userId,
      data: project,
      updated_at: project.updatedAt || new Date().toISOString(),
    },
    { onConflict: 'id' }
  );
  return { ok: !error, error: error?.message };
}

export async function upsertSupabaseProjectsBatch(userId, projects) {
  if (!Array.isArray(projects) || projects.length === 0) return { ok: true };
  const rows = projects.map((project) => ({
    id: project.id,
    user_id: userId,
    data: project,
    created_at: project.createdAt || new Date().toISOString(),
    updated_at: project.updatedAt || new Date().toISOString(),
  }));
  const { error } = await supabase
    .from('projects')
    .upsert(rows, { onConflict: 'id' });
  return { ok: !error, error: error?.message };
}

export async function deleteSupabaseProject(userId, projectId) {
  const { error } = await supabase
    .from('projects')
    .delete()
    .eq('id', projectId)
    .eq('user_id', userId);
  return { ok: !error, error: error?.message };
}

export async function clearAllSupabaseProjects(userId) {
  const { error } = await supabase
    .from('projects')
    .delete()
    .eq('user_id', userId);
  return { ok: !error, error: error?.message };
}

export async function saveSupabaseUserSettings(userId, customCategories) {
  const { error } = await supabase.from('user_settings').upsert(
    {
      user_id: userId,
      custom_categories: customCategories,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id' }
  );
  return { ok: !error, error: error?.message };
}

// --- Developer Portfolio Profile ---

export async function loadSupabaseDeveloperProfile(userId) {
  const { data, error } = await supabase
    .from('profiles')
    .select('profile_data')
    .eq('id', userId)
    .maybeSingle();

  if (error || !data?.profile_data) {
    return createEmptyProfile();
  }
  return sanitizeProfileRecord(data.profile_data);
}

export async function saveSupabaseDeveloperProfile(userId, profile) {
  const sanitized = sanitizeProfileRecord(profile);
  const { error } = await supabase
    .from('profiles')
    .update({
      profile_data: sanitized,
      updated_at: new Date().toISOString(),
    })
    .eq('id', userId);
  return { ok: !error, error: error?.message };
}
