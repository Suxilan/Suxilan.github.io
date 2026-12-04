const initializedRoots = new WeakSet<EventTarget>();
const observedRoots = new WeakSet<Node>();

const handleCoverError = (event: Event) => {
  const image = event.target;
  if (!(image instanceof HTMLImageElement) || !image.matches('[data-note-cover-image]')) return;

  const cover = image.closest('[data-note-cover]');
  if (!cover) return;

  cover.closest('[data-note-card]')?.classList.remove('has-cover');
  cover.remove();
};

const bindRoot = (root: ParentNode) => {
  if (!(root instanceof EventTarget) || initializedRoots.has(root)) return;
  initializedRoots.add(root);
  root.addEventListener('error', handleCoverError, true);
};

const bindLists = (root: ParentNode) => {
  if (
    root instanceof Document ||
    (root instanceof HTMLElement && root.matches('[data-note-list], .note-reader'))
  ) {
    bindRoot(root);
  }

  root.querySelectorAll<HTMLElement>('[data-note-list], .note-reader').forEach(bindRoot);
};

const observeInsertedLists = (root: ParentNode) => {
  if (!('MutationObserver' in window) || !(root instanceof Node) || observedRoots.has(root)) {
    return;
  }

  observedRoots.add(root);

  const observer = new MutationObserver((mutations) => {
    mutations.forEach((mutation) => {
      mutation.addedNodes.forEach((node) => {
        if (node instanceof HTMLElement) {
          bindLists(node);
        }
      });
    });
  });

  observer.observe(root, { childList: true, subtree: true });
};

export const registerNoteCoverFallback = (root: ParentNode = document) => {
  bindLists(root);
  observeInsertedLists(root);
};
