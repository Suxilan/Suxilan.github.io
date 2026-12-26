import delivery from '../../.cache/note-covers.json';
import type { NoteEntry } from './notes';

type Variant = { src: string; width: number; height: number };
const map: Record<string, { variants: Variant[]; bright: boolean }> = delivery;

export function noteCover(entry: NoteEntry) {
  const url = entry.data.cover?.trim();
  const preview = url && !entry.data.draft ? map[url] : undefined;
  const variants = preview?.variants ?? [];
  const technical = entry.data.kind === 'paper-reading' || entry.data.kind === 'technical-note';
  return {
    url,
    first: variants[0],
    srcset: variants.map((v) => v.src + ' ' + v.width + 'w').join(', ') || undefined,
    soften: (technical && preview?.bright) || undefined,
  };
}
