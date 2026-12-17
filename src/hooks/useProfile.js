import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  clearProfileStorage,
  loadProfileFromStorage,
  saveProfileToStorage,
} from '../services/storageService';
import { createEmptyProfile } from '../utils/constants';
import { sanitizeProfileRecord } from '../utils/validation';

export function useProfile() {
  const [profile, setProfile] = useState(() => loadProfileFromStorage());
  const isFirstRender = useRef(true);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    saveProfileToStorage(profile);
  }, [profile]);

  const updateProfile = useCallback((formValues) => {
    const sanitized = sanitizeProfileRecord({
      ...formValues,
      updatedAt: new Date().toISOString(),
    });
    setProfile(sanitized);
    return sanitized;
  }, []);

  const resetProfile = useCallback(() => {
    clearProfileStorage();
    setProfile(createEmptyProfile());
  }, []);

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
