import type { ArchiveTheme } from '../types';
import themeFontUrl from '../../assets/fonts/InstrumentSans-Theme-Latin.woff2?url';
import themeFontItalicUrl from '../../assets/fonts/InstrumentSans-Theme-Latin-Italic.woff2?url';
import homepageStylesheet from './homepage.css?url';
import './theme.css';
import readerColophon from './Colophon.svg?url';
import mobileCover from './cover-mobile.webp?url';

const coverBase =
  'https://cdn.jsdelivr.net/gh/Suxilan/Cloud-Image-alpha@main/imagebed/photography/dianchi-dusk';

export const dianchiTheme = {
  id: 'dianchi-dusk',
  label: 'Dianchi Dusk',
  status: 'published',
  proposition: 'A photographic threshold followed by a precise personal archive.',
  cover: {
    compact: { src: `${coverBase}/background--preview-1440.webp`, width: 1440, height: 961 },
    standard: { src: `${coverBase}/background--display-2560.webp`, width: 2560, height: 1709 },
    desktop: { src: `${coverBase}/background--hero-3860.webp`, width: 3860, height: 2577 },
    mobile: { src: mobileCover, width: 1920, height: 1282 },
    externalUrl: 'https://500px.com.cn/community/photo-details/837ed1ab881f4023ae65e3ed528521bd',
    alt: '昆明滇池暮色中的湖面、远山与鸟',
    focalPoint: { desktop: '50% 52%', mobile: '53% 52%' },
  },
  homepageStylesheet,
  readerColophon,
  fontPreloads: [
    { src: themeFontUrl, type: 'font/woff2' },
    { src: themeFontItalicUrl, type: 'font/woff2' },
  ],
  motion: {
    typewriterDelay: 500,
    typewriterInterval: 100,
    imageEase: 'cubic-bezier(.2, .7, .2, 1)',
  },
  requiredSurfaces: ['immersive', 'archive', 'reader', 'photography'],
} satisfies ArchiveTheme;
