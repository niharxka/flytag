import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Platform } from 'react-native';

import { forgetSignupSource, readSignupSource, signupPlatform } from '@/features/analytics';

import {
  completeOnboarding,
  getAvatarUrl,
  getMyPrivateProfile,
  getProfile,
  listColleges,
  profileKeys,
  removeAvatar,
  updateProfile,
  uploadAvatar,
} from './profile.api';
import type { EditProfile, Onboarding } from './profile.schemas';

/** A rider's public profile (your own, or a co-rider's). Disabled until there's an id. */
export function useProfile(userId: string | undefined) {
  return useQuery({
    queryKey: profileKeys.detail(userId ?? ''),
    queryFn: () => getProfile(userId!),
    enabled: Boolean(userId),
  });
}

/** The signed-in rider's profile: same data, named for what screens mean by it. */
export const useMyProfile = useProfile;

export function useMyPrivateProfile(userId: string) {
  return useQuery({ queryKey: profileKeys.private(userId), queryFn: () => getMyPrivateProfile(userId) });
}

export function useColleges() {
  // The list only changes with a migration, so never treat it as stale.
  return useQuery({ queryKey: profileKeys.colleges, queryFn: listColleges, staleTime: Infinity });
}

/** A signed link for a photo path, refreshed before it expires (links last an hour). */
export function useAvatarUrl(path: string | null | undefined) {
  return useQuery({
    queryKey: profileKeys.avatarUrl(path ?? ''),
    queryFn: () => getAvatarUrl(path!),
    enabled: Boolean(path),
    staleTime: 50 * 60 * 1000,
  });
}

export function useCompleteOnboarding(userId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    // A storage hiccup must never block onboarding: no tag is the worst case.
    mutationFn: async (input: Onboarding) =>
      completeOnboarding(userId, input, {
        source: await readSignupSource().catch(() => null),
        platform: signupPlatform(Platform.OS),
      }),
    // Refetching the profile brings in onboarded_at, which opens the (app) routes.
    onSuccess: () => {
      forgetSignupSource().catch(() => {});
      return queryClient.invalidateQueries({ queryKey: profileKeys.detail(userId) });
    },
  });
}

// Your name and home appear on ride cards, so edits refresh those too.
function useRefreshAfterProfileChange(userId: string) {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: profileKeys.detail(userId) }),
      queryClient.invalidateQueries({ queryKey: profileKeys.private(userId) }),
      queryClient.invalidateQueries({ queryKey: ['rides'] }),
    ]);
}

export function useUpdateProfile(userId: string) {
  const refresh = useRefreshAfterProfileChange(userId);
  return useMutation({
    mutationFn: (input: EditProfile) => updateProfile(userId, input),
    onSuccess: refresh,
  });
}

export function useUploadAvatar(userId: string) {
  const refresh = useRefreshAfterProfileChange(userId);
  return useMutation({
    mutationFn: ({ uri, previousPath }: { uri: string; previousPath: string | null }) =>
      uploadAvatar(userId, uri, previousPath),
    onSuccess: refresh,
  });
}

export function useRemoveAvatar(userId: string) {
  const refresh = useRefreshAfterProfileChange(userId);
  return useMutation({ mutationFn: (path: string) => removeAvatar(userId, path), onSuccess: refresh });
}
