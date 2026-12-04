import { dianchiTheme } from './dianchi-dusk';
import type { ThemeReference } from './types';

export type { ArchiveTheme, ThemeReference, ThemeStatus, ThemeSurface } from './types';
export { dianchiTheme } from './dianchi-dusk';

export const publishedThemes = [dianchiTheme];

export const themeReferences: ThemeReference[] = [
  {
    id: 'pelagic-marker-reference',
    label: 'Buoy on Open Water',
    status: 'reference',
    note: 'Selected second-cover candidate. Art direction and theme layout have not started.',
  },
];

export const defaultTheme = dianchiTheme;
