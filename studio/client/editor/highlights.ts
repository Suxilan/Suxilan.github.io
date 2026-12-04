export type HighlightPair = { light: string; dark: string };
export const highlightPresets = [
  ['米黄', '#eadcb2', '#665c38'],
  ['柠黄', '#f1e7a0', '#605b25'],
  ['杏橙', '#f2d5b4', '#67482f'],
  ['珊瑚', '#f1cdc4', '#673f36'],
  ['玫粉', '#efd4d9', '#633f49'],
  ['藕紫', '#e7d0e0', '#5d3e54'],
  ['浅紫', '#e3d7ee', '#51415e'],
  ['雾蓝', '#d0e3ee', '#344d61'],
  ['湖青', '#cce5e5', '#2f5153'],
  ['薄荷', '#cfe5d9', '#325343'],
  ['草绿', '#d0e3cc', '#354e3a'],
  ['暖灰', '#e0dfd7', '#4b4c44'],
].map(([label, light, dark]) => ({ label, light, dark }));

export function normalizeHex(value: string): string | undefined {
  const hex = value.trim();
  if (/^#[\da-f]{6}$/i.test(hex)) return hex.toLowerCase();
  if (/^#[\da-f]{3}$/i.test(hex))
    return (
      '#' +
      [...hex.slice(1)]
        .map((c) => c + c)
        .join('')
        .toLowerCase()
    );
}

/** Pick readable ink without altering the author's background color. */
export function highlightInk(hex: string) {
  const channels = hex
    .slice(1)
    .match(/../g)!
    .map((c) => parseInt(c, 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  const luminance = channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
  return (luminance + 0.05) / 0.05 >= 1.05 / (luminance + 0.05) ? '#000000' : '#ffffff';
}

export function highlightOpening(pair: HighlightPair) {
  const light = normalizeHex(pair.light),
    dark = normalizeHex(pair.dark);
  if (!light || !dark) return;
  return `<mark style="--mark-light:${light};--mark-dark:${dark};--mark-ink-light:${highlightInk(light)};--mark-ink-dark:${highlightInk(dark)}">`;
}

export function readRecentHighlights(): HighlightPair[] {
  try {
    const items: unknown = JSON.parse(localStorage.getItem('suxilan-studio.highlights.v1') ?? '[]');
    return Array.isArray(items)
      ? items
          .filter(
            (p) =>
              p &&
              typeof p.light === 'string' &&
              typeof p.dark === 'string' &&
              normalizeHex(p.light) &&
              normalizeHex(p.dark),
          )
          .slice(0, 6)
      : [];
  } catch {
    return [];
  }
}
export function rememberHighlight(pair: HighlightPair) {
  try {
    const items = readRecentHighlights().filter(
      (p) => p.light !== pair.light || p.dark !== pair.dark,
    );
    localStorage.setItem(
      'suxilan-studio.highlights.v1',
      JSON.stringify([pair, ...items].slice(0, 6)),
    );
  } catch {
    /* Storage restrictions must not prevent writing. */
  }
}
