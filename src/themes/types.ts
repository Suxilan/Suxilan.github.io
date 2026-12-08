export type ThemeStatus = 'reference' | 'draft' | 'published';
export type ThemeSurface = 'immersive' | 'archive' | 'reader' | 'photography';

export interface ThemeImage {
  src: string;
  width: number;
  height: number;
}

export interface ThemeFontPreload {
  src: string;
  type: 'font/woff2';
}

export interface ArchiveTheme {
  id: string;
  label: string;
  status: 'published';
  proposition: string;
  cover: {
    compact: ThemeImage;
    standard: ThemeImage;
    desktop: ThemeImage;
    mobile: ThemeImage;
    externalUrl: string;
    alt: string;
    focalPoint: { desktop: string; mobile: string };
  };
  homepageStylesheet: string;
  readerColophon?: string;
  fontPreloads: ThemeFontPreload[];
  motion: {
    typewriterDelay: number;
    typewriterInterval: number;
    imageEase: string;
  };
  requiredSurfaces: ThemeSurface[];
}

export interface ThemeReference {
  id: string;
  label: string;
  status: 'reference' | 'draft';
  note: string;
}
