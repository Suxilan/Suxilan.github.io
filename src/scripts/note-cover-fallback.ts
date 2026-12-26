const initializedRoots = new WeakSet<EventTarget>();

const handleCoverError = (event: Event) => {
  const image = event.target;
  if (!(image instanceof HTMLImageElement) || !image.matches('[data-note-cover-image]')) return;

  const original = image.dataset.original;
  if (original) {
    delete image.dataset.original;
    image.removeAttribute('srcset');
    image.src = original;
    return;
  }
  const cover = image.closest('[data-note-cover]');
  if (!cover) return;

  cover.closest('[data-note-card]')?.classList.remove('notes-list__item--illustrated');
  cover.remove();
};

export const registerNoteCoverFallback = (root: Document = document) => {
  if (initializedRoots.has(root)) return;
  initializedRoots.add(root);
  root.addEventListener('error', handleCoverError, true);
  root.querySelectorAll<HTMLImageElement>('[data-note-cover-image]').forEach((image) => {
    if (image.complete && !image.naturalWidth) image.dispatchEvent(new Event('error'));
  });
};
