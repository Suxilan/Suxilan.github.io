import { z } from 'astro/zod';

const text = z.string().trim().min(1);
const image = z.object({ src: text, alt: text });
const links = z.array(z.object({ label: text, href: text })).default([]);
const record = z.object({
  title: text,
  margin: text.optional(),
  description: text.optional(),
  organization: text.optional(),
  links,
});
const publication = record.extend({
  authors: z.array(text).default([]),
  teaser: image.optional(),
  bibtex: text.optional(),
});
const institution = z.object({
  organization: text,
  period: text.optional(),
  degrees: z.array(z.object({ title: text, lab: text.optional(), period: text })).default([]),
  subtitle: text.optional(),
  role: text.optional(),
  monogram: text.optional(),
  logo: image.optional(),
  location: text.optional(),
  bullets: z.array(text).default([]),
});
export const academicSchema = z.object({
  name: text,
  handle: text.optional(),
  eyebrow: text.optional(),
  lab: z.object({ name: text, href: z.url() }).optional(),
  affiliation: text.optional(),
  location: text.optional(),
  field: text.optional(),
  beyond: text.optional(),
  portrait: image.optional(),
  updated: text.optional(),
  bio: z.array(text).default([]),
  interests: z.array(text).default([]),
  links,
  news: z.array(record).default([]),
  education: z.array(institution).default([]),
  experience: z.array(institution).default([]),
  publications: z.array(publication).default([]),
  projects: z
    .array(
      record.extend({
        banner: image.optional(),
        subtitle: text.optional(),
        tags: z.array(text).default([]),
      }),
    )
    .default([]),
  honors: z
    .array(
      z.object({ title: text, year: text, description: text.optional(), badge: text.optional() }),
    )
    .default([]),
});
