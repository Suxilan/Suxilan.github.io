/** The opening timeline and the image download are deliberately independent. */
export function startCover(): number {
  const hero = document.querySelector<HTMLElement>('[data-hero]');
  const image = hero?.querySelector<HTMLImageElement>('[data-hero-image]');
  if (!hero || !image) {
    delete document.documentElement.dataset.coverPending;
    return 500;
  }
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const navigation = performance.getEntriesByType('navigation')[0] as
    PerformanceNavigationTiming | undefined;
  let returning = false;
  try {
    const internal = document.referrer && new URL(document.referrer).origin === location.origin;
    returning =
      sessionStorage.getItem('dianchi-cover-seen') === '1' &&
      Boolean(internal) &&
      navigation?.type !== 'reload';
    sessionStorage.setItem('dianchi-cover-seen', '1');
  } catch {
    /* Storage may be disabled; a full opening is safe. */
  }
  const fast = hero.querySelector<HTMLImageElement>('[data-hero-fast]');
  const baseReady = () => {
    if (fast?.naturalWidth) hero.setAttribute('data-cover-base-ready', '');
  };
  fast?.addEventListener('load', baseReady, { once: true });
  if (fast?.complete) baseReady();
  hero.dataset.coverState = 'loading';
  if (!reduced) {
    hero.classList.add(returning ? 'cover-return' : 'cover-opening');
    const scene = hero.querySelector('.threshold-scene')!;
    scene.addEventListener('animationend', (event) => {
      if (event.target === scene) hero.classList.remove('cover-opening', 'cover-return');
    });
  }
  delete document.documentElement.dataset.coverPending;
  let started = false;
  const ready = async () => {
    if (started || !image.complete || !image.naturalWidth) return;
    started = true;
    // load + naturalWidth is sufficient in mobile WebViews, where decode can hang.
    if (!matchMedia('(max-width: 720px)').matches) {
      let timeout: ReturnType<typeof setTimeout> | undefined;
      try {
        await Promise.race([
          image.decode(),
          new Promise<void>((resolve) => {
            timeout = setTimeout(resolve, 800);
          }),
        ]);
      } catch {
        /* load succeeded; retain the browser's decoded fallback. */
      } finally {
        clearTimeout(timeout);
      }
    }
    if (!image.naturalWidth) return;
    hero.dataset.coverState = 'ready';
    const removePreview = () => {
      hero.querySelector('.threshold-preview')?.remove();
      hero.querySelector('.threshold-fast')?.remove();
    };
    if (reduced) removePreview();
    else {
      const media = image.closest('picture')!;
      media.addEventListener('transitionend', removePreview, { once: true });
      setTimeout(removePreview, 550);
    }
  };
  image.addEventListener('load', ready, { once: true });
  image.addEventListener(
    'error',
    () => {
      hero.dataset.coverState = 'error';
    },
    { once: true },
  );
  if (image.complete && image.naturalWidth) void ready();
  else if (image.complete) hero.dataset.coverState = 'error';
  return returning ? 500 : 1050;
}
