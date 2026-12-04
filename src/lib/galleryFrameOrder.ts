const frameIndex = (element: HTMLElement) =>
  Number(element.closest<HTMLElement>('[data-frame]')?.dataset.frame ?? 0);

// The wall groups prints by column. Its filmstrip and lightbox follow the chapter sequence.
export const inGalleryOrder = <T extends HTMLElement>(elements: NodeListOf<T>) =>
  Array.from(elements).sort((a, b) => frameIndex(a) - frameIndex(b));
