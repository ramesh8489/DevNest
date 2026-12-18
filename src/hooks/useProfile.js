import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  clearProfileStorage,
  loadProfileFromStorage,
  saveProfileToStorage,
} from '../services/storageService';
import { isSupabaseConfigured } from '../services/supabaseClient';
import {
  loadSupabaseDeveloperProfile,
  saveSupabaseDeveloperProfile,
} from '../services/supabaseDataService';
import { createEmptyProfile } from '../utils/constants';
import { sanitizeProfileRecord } from '../utils/validation';

export function useProfile(userId = null) {
  const [profile, setProfile] = useState(() =>
    isSupabaseConfigured ? createEmptyProfile() : loadProfileFromStorage()
  );
  const isFirstRender = useRef(true);

  useEffect(() => {
    if (isSupabaseConfigured) {
      if (!userId) {
        setProfile(createEmptyProfile());
        return;
      }
      let active = true;
      loadSupabaseDeveloperProfile(userId).then((loaded) => {
        if (active) setProfile(loaded);
      });
      return () => {
        active = false;
      };
    }

    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    saveProfileToStorage(profile);
  }, [profile, userId]);

  const updateProfile = useCallback(
    (formValues) => {
      const sanitized = sanitizeProfileRecord({
        ...formValues,
        updatedAt: new Date().toISOString(),
      });
      setProfile(sanitized);
      if (isSupabaseConfigured && userId) {
        saveSupabaseDeveloperProfile(userId, sanitized);
      } else {
        saveProfileToStorage(sanitized);
      }
      return sanitized;
    },
    [userId]
  );

  const resetProfile = useCallback(() => {
    const empty = createEmptyProfile();
    setProfile(empty);
    if (isSupabaseConfigured && userId) {
      saveSupabaseDeveloperProfile(userId, empty);
    } else {
      clearProfileStorage();
    }
  }, [userId]);

  const isProfileConfigured = useMemo(() => {
    return Boolean(
      profile.fullName ||
        profile.headline ||
        profile.bio ||
        profile.avatarDataUrl ||
        profile.githubUrl ||
        profile.linkedinUrl ||
        profile.websiteUrl ||
        (Array.isArray(profile.skills) && profile.skills.length > 0)
    );
  }, [profile]);

  return {
    profile,
    isProfileConfigured,
    updateProfile,
    resetProfile,
  };
}
