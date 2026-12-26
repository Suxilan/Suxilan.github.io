import { mkdirSync } from 'node:fs';
import { articleMirror } from '../studio/workspace';
import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { glob } from 'astro/loaders';
import { academicSchema } from './lib/content/academic-schema';
import { articleSchema, photographySchema } from './lib/content/schemas';

// Start watching an existing directory even on the first compile of a clean checkout.
if (process.env.STUDIO_MODE === '1')
  mkdirSync(articleMirror + '/__studio__/compiled', { recursive: true });

const profileLink = z.object({
  label: z.string().trim().min(1),
  href: z.string().trim().min(1),
  kind: z.enum(['github', 'photography', 'email', 'social', 'website']).default('website'),
});

const profileRecord = z.object({
  id: z.string().trim().min(1),
  title: z.string().trim().min(1),
  organization: z.string().trim().optional(),
  start: z.string().trim().optional(),
  end: z.string().trim().optional(),
  location: z.string().trim().optional(),
  summary: z.string().trim().optional(),
  links: z.array(profileLink).default([]),
  featured: z.boolean().default(false),
  visible: z.boolean().default(true),
  order: z.number().int().default(0),
});

export const collections = {
  academic: defineCollection({
    loader: glob({ pattern: 'profile.yml', base: './src/content/academic' }),
    schema: academicSchema,
  }),
  articles: defineCollection({
    loader:
      process.env.STUDIO_MODE === '1'
        ? glob({
            pattern: [
              'src/content/articles/*.{md,mdx}',
              articleMirror + '/__studio__/compiled/*.{md,mdx}',
            ],
            base: '.',
            generateId: ({ entry }) =>
              entry
                .slice(
                  entry.startsWith(articleMirror + '/')
                    ? articleMirror.length + 1
                    : 'src/content/articles/'.length,
                )
                .replace(/\.(?:md|mdx)$/i, ''),
          })
        : glob({ pattern: '*.{md,mdx}', base: './src/content/articles' }),
    schema: articleSchema,
  }),
  photography: defineCollection({
    loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/photography' }),
    schema: photographySchema,
  }),
  profile: defineCollection({
    loader: glob({ pattern: '**/*.{yml,yaml,json}', base: './src/content/profile' }),
    schema: z.object({
      name: z.string().trim().min(1),
      handle: z.string().trim().optional(),
      template: z.boolean().default(false),
      role: z.string().trim().optional(),
      location: z.string().trim().optional(),
      summary: z.string().trim().optional(),
      bio: z.array(z.string().trim().min(1)).default([]),
      friends: z
        .array(
          z.object({
            title: z.string().trim().min(1),
            href: z.url(),
            intro: z.string().trim().optional(),
          }),
        )
        .default([]),
      detailPage: z
        .object({
          label: z.string().trim().min(1),
          href: z.string().trim().min(1),
        })
        .optional(),
      current: z.array(z.string().trim().min(1)).default([]),
      interests: z.array(z.string().trim().min(1)).default([]),
      education: z.array(profileRecord).default([]),
      experience: z.array(profileRecord).default([]),
      projects: z.array(profileRecord).default([]),
      links: z.array(profileLink).default([]),
    }),
  }),
};
