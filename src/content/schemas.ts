import { z } from 'astro/zod';
import { taxonomyLabels } from '../data/taxonomy.ts';
import { photographyChapters } from '../data/photographyChapters.ts';

const taxonomyEnum = (labels: string[]) => z.enum(labels as [string, ...string[]]);

export const absoluteUrlOrPath = z
  .string()
  .trim()
  .refine(
    (value) => /^(https?:)?\/\//i.test(value) || value.startsWith('/'),
    'asset URL must be absolute or begin with /',
  );

export const readingResourceSchema = z.object({
  label: z.string().trim().min(1),
  href: z.url(),
  kind: z
    .enum(['paper', 'code', 'repository', 'project', 'demo', 'dataset', 'website'])
    .default('website'),
});

export const createDocsSchema = () =>
  z.object({
    title: z.string().trim().min(1),
    description: z.string().trim().optional(),
    subtitle: z.string().trim().optional(),
    summary: z.string().trim().optional(),
    date: z.coerce.date().optional(),
    updated: z.coerce.date().optional(),
    kind: z.enum(['technical-note', 'paper-reading', 'essay', 'photo-journal']).optional(),
    category: taxonomyEnum(taxonomyLabels('categories')).optional(),
    tags: z.array(taxonomyEnum(taxonomyLabels('tags'))).default([]),
    series: taxonomyEnum(taxonomyLabels('series')).optional(),
    cover: absoluteUrlOrPath.optional(),
    coverAlt: z.string().optional(),
    resources: z.array(readingResourceSchema).default([]),
    featured: z.boolean().default(false),
    draft: z.boolean().default(false),
    studioRevision: z.string().trim().optional(),
  });

export const docsSchema = createDocsSchema();

export type DocsInput = z.input<typeof docsSchema>;
export type DocsData = z.output<typeof docsSchema>;

export const photographySchema = z.object({
  title: z.string().trim().min(1).optional(),
  description: z.string().trim().optional(),
  summary: z.string().trim().optional(),
  date: z.coerce.date().optional(),
  updated: z.coerce.date().optional(),
  kind: z.enum(['photo-journal', 'photograph', 'photo-story']).default('photo-journal'),
  format: z.enum(['journal', 'photograph', 'story']).default('journal'),
  category: z.enum(photographyChapters),
  series: z.string().trim().optional(),
  tags: z.array(z.string().trim().min(1)).default([]),
  preview: absoluteUrlOrPath.optional(),
  large: z.object({ src: absoluteUrlOrPath, width: z.number().int().positive() }).optional(),
  previewWidth: z.number().int().positive().optional(),
  display: absoluteUrlOrPath.optional(),
  coverAlt: z.string().trim().optional(),
  externalUrl: z.url().optional(),
  sourceAssetId: z.string().trim().min(1).optional(),
  sourceOriginalName: z.string().trim().min(1).optional(),
  sourceProvenance: z.enum(['private-master', '500px-export', 'legacy-public-source']).optional(),
  imageWidth: z.number().int().positive().optional(),
  imageHeight: z.number().int().positive().optional(),
  place: z.string().trim().optional(),
  camera: z.string().trim().optional(),
  order: z.number().int().default(0),
  resources: z.array(readingResourceSchema).default([]),
  featured: z.boolean().default(false),
  draft: z.boolean().default(false),
});
