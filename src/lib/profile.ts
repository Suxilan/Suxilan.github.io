import { getCollection, type CollectionEntry } from 'astro:content';

export type ProfileEntry = CollectionEntry<'profile'>;
export type ProfileRecord = ProfileEntry['data']['experience'][number];

export const getProfile = async () => {
  const entries = await getCollection('profile');
  const profile = entries.find((entry) => entry.id === 'suxilan') ?? entries[0];
  if (!profile) throw new Error('Profile collection requires one entry.');
  return profile;
};

export const visibleRecords = (records: ProfileRecord[]) =>
  records.filter((record) => record.visible).sort((a, b) => b.order - a.order);

export const profileTimeline = (profile: ProfileEntry) =>
  [
    ...visibleRecords(profile.data.experience).map((record) => ({
      ...record,
      type: 'Experience' as const,
    })),
    ...visibleRecords(profile.data.education).map((record) => ({
      ...record,
      type: 'Education' as const,
    })),
    ...visibleRecords(profile.data.projects).map((record) => ({
      ...record,
      type: 'Project' as const,
    })),
  ].sort((a, b) => b.order - a.order);
