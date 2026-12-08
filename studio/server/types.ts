export type ResourceKind =
  'paper' | 'code' | 'repository' | 'project' | 'demo' | 'dataset' | 'website';

export type StudioResource = {
  label: string;
  href: string;
  kind: ResourceKind;
};

export type StudioMetadata = {
  title: string;
  description?: string;
  subtitle?: string;
  summary?: string;
  date?: string;
  updated?: string;
  kind?: 'technical-note' | 'paper-reading' | 'essay' | 'photo-journal';
  category?: string;
  series?: string;
  tags: string[];
  cover?: string;
  coverAlt?: string;
  resources: StudioResource[];
  featured: boolean;
  draft: boolean;
  [key: string]: unknown;
};

export type StudioDraft = {
  id: string;
  extension: '.md' | '.mdx';
  sourcePath: string;
  baseHash: string | null;
  metadata: StudioMetadata;
  body: string;
  updatedAt: string;
};

export type NoteSummary = {
  kind: NonNullable<StudioMetadata['kind']>;
  id: string;
  sourcePath: string;
  title: string;
  description: string;
  category: string;
  series: string;
  tags: string[];
  draft: boolean;
  featured: boolean;
  date: string;
  extension: '.md' | '.mdx';
  studioOnly: boolean;
};
