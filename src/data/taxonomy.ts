export type TaxonomyKind = 'categories' | 'series' | 'tags';

export type TaxonomyItem = {
  label: string;
  slug: string;
};

export const taxonomy = {
  categories: [
    { label: '算法笔记', slug: 'algorithms' },
    { label: '论文阅读', slug: 'papers' },
    { label: '数学笔记', slug: 'math-notes' },
    { label: '技术笔记', slug: 'tech-notes' },
    { label: '随笔', slug: 'essays' },
  ],
  series: [
    { label: 'Transformer', slug: 'transformer' },
    { label: 'VPR-Series', slug: 'vpr-series' },
    { label: 'VLAD族系', slug: 'vlad-family' },
    { label: 'DL&Math', slug: 'dl-math' },
    { label: 'World Log', slug: 'world-log' },
    { label: 'Metric Learning', slug: 'metric-learning' },
  ],
  tags: [
    { label: '摄影', slug: 'photography' },
    { label: 'Attention', slug: 'attention' },
    { label: 'Deep Learning', slug: 'deep-learning' },
    { label: 'Feature Aggregation', slug: 'feature-aggregation' },
    { label: 'Image Retrieval', slug: 'image-retrieval' },
    { label: 'Math', slug: 'math' },
    { label: 'NetVLAD', slug: 'netvlad' },
    { label: 'Notes', slug: 'notes' },
    { label: 'Transformer', slug: 'transformer' },
    { label: 'Visual Place Recognition', slug: 'visual-place-recognition' },
    { label: 'VLAD', slug: 'vlad' },
    { label: 'VPR', slug: 'vpr' },
  ],
} satisfies Record<TaxonomyKind, TaxonomyItem[]>;

const normalizeLabel = (value: string) => value.trim().toLowerCase();

const taxonomyMaps = Object.fromEntries(
  Object.entries(taxonomy).map(([kind, items]) => [
    kind,
    new Map(items.map((item) => [normalizeLabel(item.label), item])),
  ]),
) as Record<TaxonomyKind, Map<string, TaxonomyItem>>;

export const registerTaxonomyItem = (kind: TaxonomyKind, item: TaxonomyItem) => {
  const key = normalizeLabel(item.label);
  if (taxonomyMaps[kind].has(key) || taxonomy[kind].some((entry) => entry.slug === item.slug)) {
    throw new Error(`Taxonomy item already exists: ${item.label} (${item.slug}).`);
  }
  taxonomy[kind].push(item);
  taxonomyMaps[kind].set(key, item);
};

export const taxonomyLabels = (kind: TaxonomyKind) => taxonomy[kind].map((item) => item.label);

export const getTaxonomyItem = (kind: TaxonomyKind, label: string) => {
  const item = taxonomyMaps[kind].get(normalizeLabel(label));
  if (!item) {
    throw new Error(`Unknown ${kind} taxonomy label: ${label}`);
  }
  return item;
};

export const taxonomySlug = (kind: TaxonomyKind, label: string) =>
  getTaxonomyItem(kind, label).slug;

export const taxonomyPath = (kind: TaxonomyKind, label: string) =>
  `/${kind}/${taxonomySlug(kind, label)}/`;

export const sortTaxonomyLabels = (kind: TaxonomyKind, labels: string[]) => {
  const available = new Set(labels.map(normalizeLabel));
  const ordered = taxonomy[kind]
    .filter((item) => available.has(normalizeLabel(item.label)))
    .map((item) => item.label);

  labels.forEach((label) => getTaxonomyItem(kind, label));

  return ordered;
};
