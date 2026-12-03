import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

import type { SignupPlatform } from '@/features/analytics';
import { supabase } from '@/lib/supabase';

import type { EditProfile, Onboarding } from './profile.schemas';

export type Profile = {
  id: string;
  displayName: string;
  collegeId: string | null;
  /** Custom home ("Pacific Beach") when not at a college. */
  homeLabel: string | null;
  /** What to show as home: the college name or the custom label. */
  homeName: string | null;
  avatarPath: string | null;
  onboardedAt: string | null;
};

/** The signed-in rider's private details, for the edit screen. */
export type PrivateProfile = {
  phone: string | null;
  /** Custom home areas this rider has added, oldest first. Only the chosen one is public. */
  savedAreas: string[];
};

export type College = { id: string; name: string };

const AVATAR_BUCKET = 'avatars';
// Square photos at 512 px look sharp at the largest size we show (88 pt at 3×) and stay ~60 KB.
const AVATAR_PX = 512;
// Signed links expire; the hook refreshes them before this.
const AVATAR_LINK_SECONDS = 60 * 60;

export const profileKeys = {
  all: ['profile'] as const,
  detail: (userId: string) => [...profileKeys.all, 'detail', userId] as const,
  private: (userId: string) => [...profileKeys.all, 'private', userId] as const,
  avatarUrl: (path: string) => [...profileKeys.all, 'avatar', path] as const,
  colleges: ['colleges'] as const,
};

export async function getProfile(userId: string): Promise<Profile> {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, display_name, college_id, home_label, avatar_path, onboarded_at, colleges(name)')
    .eq('id', userId)
    .single();
  if (error) throw error;
  return {
    id: data.id,
    displayName: data.display_name,
    collegeId: data.college_id,
    homeLabel: data.home_label,
    homeName: data.colleges?.name ?? data.home_label,
    avatarPath: data.avatar_path,
    onboardedAt: data.onboarded_at,
  };
}

export async function getMyPrivateProfile(userId: string): Promise<PrivateProfile> {
  const { data, error } = await supabase
    .from('profile_private')
    .select('phone_e164, saved_home_labels')
    .eq('user_id', userId)
    .single();
  if (error) throw error;
  return { phone: data.phone_e164, savedAreas: data.saved_home_labels };
}

export async function listColleges(): Promise<College[]> {
  const { data, error } = await supabase.from('colleges').select('id, name').order('sort');
  if (error) throw error;
  return data;
}

// Private row first, public row second, for both onboarding and editing. Two single-row,
// owner-only updates rather than an RPC (spec §3 rule 2): no rule spans the two rows and both
// are safe to repeat. .select().single() on the second turns "RLS matched no row" into an error.
// share_phone is always true: numbers go to co-riders by design (always_share_phone migration).
// Written anyway, so a rider who opted out before the change is opted back in on their next save.
async function savePrivate(userId: string, input: { phone: string; savedAreas: string[] }) {
  const { error } = await supabase
    .from('profile_private')
    .update({
      phone_e164: input.phone,
      share_phone: true,
      saved_home_labels: input.savedAreas,
    })
    .eq('user_id', userId);
  if (error) throw error;
}

/**
 * Finish onboarding. onboarded_at is written last, so a failed first step leaves you on the form.
 * `origin` is where this signup came from (analytics feature): the tagged link this browser
 * arrived from, if any, and the platform (web / ios / android) onboarding finished on.
 */
export async function completeOnboarding(
  userId: string,
  input: Onboarding,
  origin: { source: string | null; platform: SignupPlatform | null },
): Promise<void> {
  await savePrivate(userId, input);
  // Acquisition answers go in their own update: they're onboarding-only, unlike savePrivate's
  // fields, which Edit profile saves too.
  const acquisition = await supabase
    .from('profile_private')
    .update({
      heard_from: input.heardFrom,
      signup_source: origin.source,
      signup_platform: origin.platform,
    })
    .eq('user_id', userId);
  if (acquisition.error) throw acquisition.error;
  const { error } = await supabase
    .from('profiles')
    .update({
      college_id: input.collegeId,
      home_label: input.homeLabel,
      onboarded_at: new Date().toISOString(),
    })
    .eq('id', userId)
    .select('id')
    .single();
  if (error) throw error;
}

export async function updateProfile(userId: string, input: EditProfile): Promise<void> {
  await savePrivate(userId, input);
  const { error } = await supabase
    .from('profiles')
    .update({
      display_name: input.displayName,
      // Both columns every time, so switching college ↔ custom never leaves one of each.
      college_id: input.collegeId,
      home_label: input.homeLabel,
    })
    .eq('id', userId)
    .select('id')
    .single();
  if (error) throw error;
}

/**
 * Upload a photo picked from the library and make it the profile photo.
 * 1. Shrink to a 512 px JPEG on the phone (a camera photo is several MB).
 * 2. Upload to avatars/<user id>/<timestamp>.jpg: a new name each time, so no cached old photo.
 * 3. Point the profile at it, then delete the old file. If that delete fails, the cost is one
 *    orphaned file, not a broken profile.
 */
export async function uploadAvatar(
  userId: string,
  localUri: string,
  previousPath: string | null,
): Promise<void> {
  const rendered = await ImageManipulator.manipulate(localUri).resize({ width: AVATAR_PX }).renderAsync();
  const photo = await rendered.saveAsync({ format: SaveFormat.JPEG, compress: 0.8 });
  const bytes = await (await fetch(photo.uri)).arrayBuffer();

  const path = `${userId}/${Date.now()}.jpg`;
  const upload = await supabase.storage
    .from(AVATAR_BUCKET)
    .upload(path, bytes, { contentType: 'image/jpeg' });
  if (upload.error) throw upload.error;

  const { error } = await supabase
    .from('profiles')
    .update({ avatar_path: path })
    .eq('id', userId)
    .select('id')
    .single();
  if (error) throw error;

  if (previousPath) await supabase.storage.from(AVATAR_BUCKET).remove([previousPath]);
}

/** Remove the profile photo (back to initials). */
export async function removeAvatar(userId: string, path: string): Promise<void> {
  const { error } = await supabase
    .from('profiles')
    .update({ avatar_path: null })
    .eq('id', userId)
    .select('id')
    .single();
  if (error) throw error;
  await supabase.storage.from(AVATAR_BUCKET).remove([path]);
}

/** A temporary link to a photo in the private avatars bucket. */
export async function getAvatarUrl(path: string): Promise<string> {
  const { data, error } = await supabase.storage
    .from(AVATAR_BUCKET)
    .createSignedUrl(path, AVATAR_LINK_SECONDS);
  if (error) throw error;
  return data.signedUrl;
}
