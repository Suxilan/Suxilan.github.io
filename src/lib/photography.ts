import { getCollection, getEntry, type CollectionEntry } from 'astro:content';
import { photographyChapters } from '../data/photographyChapters';
import { homeCuration } from '../data/homeCuration';
import delivery from '../data/photography-delivery.json';
import lqip from '../../.cache/gallery-lqip.json';

export type PhotographyEntry = CollectionEntry<'photography'>;

export const photographyHref = (id: string) => `/photography/${id.replace(/\/index$/, '')}/`;

export const photographyPreview = (entry: PhotographyEntry) => {
  const source = entry.data.preview || entry.data.display;
  const asset = source && delivery[source as keyof typeof delivery];
  return asset ? `/images/gallery/${asset.file}` : source;
};

const derivative = (entry: PhotographyEntry, tier: 'fast' | 'hd' | 'thumb') => {
  const source = entry.data.preview || entry.data.display;
  const asset = source && delivery[source as keyof typeof delivery];
  if (!asset) throw new Error(`Missing gallery delivery source: ${entry.id}`);
  const suffix = { fast: '540-q72', hd: 'q82', thumb: 'h160-q76' }[tier];
  return `/images/gallery/${tier}/${asset.file.replace('.webp', '')}-${suffix}.webp`;
};
export const photographyMobile = (entry: PhotographyEntry) => derivative(entry, 'fast');
export const photographyHd = (entry: PhotographyEntry) => derivative(entry, 'hd');
export const photographyThumb = (entry: PhotographyEntry) => derivative(entry, 'thumb');
export const photographyLqip = (entry: PhotographyEntry) => {
  const source = entry.data.preview || entry.data.display;
  return lqip[source as keyof typeof lqip];
};

export const photographyDisplay = (entry: PhotographyEntry) =>
  entry.data.display || entry.data.preview;

export const photographySrcset = ({ data }: PhotographyEntry) => {
  if (
    !data.preview ||
    !data.display ||
    !data.previewWidth ||
    !data.imageWidth ||
    data.imageWidth <= data.previewWidth
  )
    return undefined;
  const candidates = [
    `${data.preview} ${data.previewWidth}w`,
    `${data.display} ${data.imageWidth}w`,
  ];
  if (data.large && data.large.width > data.imageWidth)
    candidates.push(`${data.large.src} ${data.large.width}w`);
  return candidates.join(', ');
};

export const sortPhotography = (entries: PhotographyEntry[]) =>
  entries
    .filter((entry) => !entry.data.draft)
    .sort((a, b) => {
      const order = a.data.order - b.data.order;
      if (order !== 0) return order;
      return (b.data.date?.getTime() ?? 0) - (a.data.date?.getTime() ?? 0);
    });

export const getPublishedPhotography = async () => {
  const entries = sortPhotography(await getCollection('photography'));
  for (const entry of entries)
    if (entry.data.article) {
      const article = await getEntry('articles', entry.data.article);
      if (!article || article.data.draft)
        throw new Error('Missing published article: ' + entry.data.article);
    }
  return entries;
};

export const photographyFrameCode = (index: number) => String(index + 1).padStart(2, '0');
export const photographyAccessibleTitle = (entry: PhotographyEntry, index: number) =>
  entry.data.title || `Photograph ${photographyFrameCode(index)}`;
export const photographyFacts = (entry: PhotographyEntry) =>
  [entry.data.place, entry.data.camera, entry.data.date?.getUTCFullYear()]
    .filter(Boolean)
    .join(' · ');

export const getPhotographyStaticPaths = async () => {
  const entries = await getPublishedPhotography();
  return entries.map((entry, index) => ({
    params: { slug: entry.id },
    props: {
      entry,
      index,
      total: entries.length,
      previous: index ? photographyHref(entries[index - 1].id) : undefined,
      next: index + 1 < entries.length ? photographyHref(entries[index + 1].id) : undefined,
    },
  }));
};

export const photographyArticleHref = (entry: PhotographyEntry) =>
  entry.data.article ? '/notes/' + entry.data.article + '/' : photographyHref(entry.id);
export const photographyLabel = (entry: PhotographyEntry) =>
  entry.data.article ? 'Journal' : 'Photograph';

export const photographyAspect = ({ data }: PhotographyEntry) =>
  data.imageWidth && data.imageHeight ? data.imageWidth / data.imageHeight : 1.5;

export const groupPhotographyChapters = (entries: PhotographyEntry[]) =>
  photographyChapters.flatMap((name) => {
    const works = entries.filter((entry) => entry.data.chapter === name);
    const lead =
      works.find((entry) => entry.id === homeCuration.photography.representatives[name]) ||
      works[0];
    if (!lead) return [];
    return [
      {
        name,
        href: `/photography/?chapter=${name}`,
        lead,
        works: [lead, ...works.filter((entry) => entry !== lead)],
      },
    ];
  });
