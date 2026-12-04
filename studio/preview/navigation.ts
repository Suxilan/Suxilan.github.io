/** A <base> resolves assets against the future public route, but fragments belong to this draft. */
export function previewFragmentHref(href: string, documentUrl: string): string {
  if (!href.startsWith('#')) return href;
  const url = new URL(documentUrl);
  url.hash = href;
  return url.href;
}

export function bindPreviewFragments(document: Document, documentUrl: string) {
  for (const anchor of document.querySelectorAll<HTMLAnchorElement>('a[href^="#"]')) {
    anchor.href = previewFragmentHref(anchor.getAttribute('href')!, documentUrl);
  }
}
