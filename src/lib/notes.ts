import { getCollection, type CollectionEntry } from 'astro:content';
import {
  getTaxonomyItem,
  sortTaxonomyLabels,
  taxonomySlug,
  type TaxonomyKind,
} from '../data/taxonomy';

export type NoteEntry = CollectionEntry<'docs'>;

export const noteHref = (id: string) => `/${id.replace(/\/index$/, '')}/`;

export const coverSrc = (cover?: string) => {
  if (!cover) return undefined;
  const value = cover.trim();
  if (!value) return undefined;
  // Content URLs may already contain encoded path segments such as `%20`.
  // Encoding them again produces `%2520` and makes valid image-bed assets fail.
  return value;
};

export { taxonomyPath, taxonomySlug } from '../data/taxonomy';

export const getReadingStats = (body = '') => {
  const text = body
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`]*`/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/https?:\/\/\S+/g, ' ');
  const chineseChars = text.match(/[\u4e00-\u9fff]/g)?.length ?? 0;
  const latinWords = text.match(/[A-Za-z0-9]+(?:[-_][A-Za-z0-9]+)*/g)?.length ?? 0;
  const words = chineseChars + latinWords;
  const minutes = Math.max(1, Math.ceil(chineseChars / 350 + latinWords / 220));

  return { words, minutes };
};

export const formatDate = (date?: Date) => {
  if (!date) return 'Undated';
  return new Intl.DateTimeFormat('en', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
  }).format(date);
};

export const sortNotes = (entries: NoteEntry[]) =>
  entries
    .filter((entry) => entry.id !== 'index' && !entry.data.draft)
    .sort((a, b) => {
      const aTime = a.data.date?.getTime() ?? 0;
      const bTime = b.data.date?.getTime() ?? 0;
      return bTime - aTime;
    });

export const getPublishedNotes = async () => sortNotes(await getCollection('docs'));

export const getNotesInSection = async (section: 'notes' | 'papers') =>
  (await getPublishedNotes()).filter((entry) => entry.id.startsWith(`${section}/`));

export const getNoteStaticPaths = async (section: 'notes' | 'papers') =>
  (await getNotesInSection(section)).map((entry) => ({
    params: { slug: entry.id.slice(`${section}/`.length) },
    props: { entry },
  }));

export const getArchiveStats = async (at = new Date()) => {
  const entries = await getPublishedNotes();
  const timestamps = entries
    .map((entry) => entry.data.date?.getTime())
    .filter((value): value is number => value !== undefined);
  const start = timestamps.length > 0 ? Math.min(...timestamps) : at.getTime();
  const totalWords = entries.reduce((sum, entry) => sum + getReadingStats(entry.body).words, 0);

  return {
    entries,
    runDays: Math.max(0, Math.floor((at.getTime() - start) / 86_400_000)),
    totalWords,
  };
};

export const collectCategories = (entries: NoteEntry[]) =>
  sortTaxonomyLabels(
    'categories',
    Array.from(new Set(['随笔', ...entries.flatMap((entry) => labelsFor(entry, 'categories'))])),
  );

export const collectSeries = (entries: NoteEntry[]) =>
  sortTaxonomyLabels(
    'series',
    Array.from(new Set(entries.map((entry) => entry.data.series).filter(Boolean))) as string[],
  );

export const collectTags = (entries: NoteEntry[]) =>
  sortTaxonomyLabels(
    'tags',
    Array.from(new Set(entries.flatMap((entry) => entry.data.tags ?? []))),
  );

const labelsFor = (entry: NoteEntry, kind: TaxonomyKind) => {
  if (kind === 'categories' && entry.data.kind === 'essay')
    return [...new Set(['随笔', ...(entry.data.category ? [entry.data.category] : [])])];
  if (kind === 'tags') return entry.data.tags ?? [];
  const label = entry.data[kind === 'categories' ? 'category' : 'series'];
  return label ? [label] : [];
};

const collectTaxonomy = (entries: NoteEntry[], kind: TaxonomyKind) => {
  if (kind === 'categories') return collectCategories(entries);
  if (kind === 'series') return collectSeries(entries);
  return collectTags(entries);
};

const taxonomyParam: Record<TaxonomyKind, 'category' | 'series' | 'tag'> = {
  categories: 'category',
  series: 'series',
  tags: 'tag',
};

export const getTaxonomyStaticPaths = async (kind: TaxonomyKind) => {
  const entries = await getPublishedNotes();
  const param = taxonomyParam[kind];

  return collectTaxonomy(entries, kind).map((label) => ({
    params: { [param]: taxonomySlug(kind, label) },
    props: {
      label,
      entries: entries.filter((entry) => labelsFor(entry, kind).includes(label)),
    },
  }));
};

export const collectFrequentTaxonomy = (
  entries: NoteEntry[],
  kind: TaxonomyKind,
  limit: number,
) => {
  const counts = new Map<string, number>();
  entries.forEach((entry) => {
    labelsFor(entry, kind).forEach((label) => counts.set(label, (counts.get(label) ?? 0) + 1));
  });

  return Array.from(counts, ([label, count]) => ({
    label,
    count,
    order: getTaxonomyItem(kind, label).slug,
  }))
    .sort((a, b) => b.count - a.count || a.order.localeCompare(b.order))
    .slice(0, limit)
    .map(({ label, count }) => ({ label, count }));
};
