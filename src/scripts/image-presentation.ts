/** Wait for image pixels, not an arbitrary animation timer. */
export function imageReady(image: HTMLImageElement, timeout = 12000): Promise<boolean> {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (ready: boolean) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      image.removeEventListener('load', loaded);
      image.removeEventListener('error', failed);
      resolve(ready);
    };
    const failed = () => finish(false);
    const loaded = async () => {
      if (!image.naturalWidth) return finish(false);
      // Embedded mobile browsers can stall decode() for a hidden Room frame.
      // load + naturalWidth already makes the frame safe to display.
      if (matchMedia('(max-width: 720px)').matches) return finish(true);
      try {
        await image.decode();
      } catch {
        // A loaded image may still be renderable when explicit decode rejects.
      }
      finish(image.naturalWidth > 0);
    };
    const timer = setTimeout(failed, timeout);
    image.addEventListener('load', loaded, { once: true });
    image.addEventListener('error', failed, { once: true });
    if (image.complete) void loaded();
  });
}

const jobs = new Map<HTMLElement, () => void>();
const seen = new WeakSet<HTMLElement>();
const ease = 'cubic-bezier(.16,1,.3,1)';

/** Release pending exposures before Room takes ownership of a frame. */
export function finishExposures(root: ParentNode) {
  for (const [element, finish] of jobs) if (root.contains(element)) finish();
}

/** Arm only unseen/offscreen images. Explicit chapter changes are prepared before paint. */
export function revealImages(root: ParentNode = document, newChapter = false) {
  if (!('IntersectionObserver' in window)) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  // Touch browsing must never hide navigation or downloaded pixels while awaiting CDN images.
  if (reduced.matches || matchMedia('(max-width: 720px), (hover: none)').matches) {
    finishExposures(root);
    return;
  }
  const candidates = root.querySelectorAll<HTMLElement>(
    '.chapter-link,.mount img:not(.photo-hd),.photo-detail__figure img,.notes-list__cover img',
  );
  const owned = new Set<HTMLElement>();
  const observer = new IntersectionObserver(
    (entries) => {
      let stagger = 0;
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const element = entry.target as HTMLElement;
        observer.unobserve(element);
        element.dispatchEvent(new CustomEvent('expose', { detail: Math.min(stagger++, 5) }));
      }
    },
    { threshold: 0.04 },
  );
  candidates.forEach((element) => {
    if (
      element.closest('.note-reader,[data-view="room"],[data-progressive]') ||
      element.querySelector('[data-progressive]')
    )
      return;
    if (seen.has(element) && !newChapter) return;
    jobs.get(element)?.();
    seen.add(element);
    // Never dim an already visible frame on initialization or restored scroll.
    if (!newChapter && element.getBoundingClientRect().top < innerHeight) {
      element.dataset.exposure = 'done';
      return;
    }
    const image = element instanceof HTMLImageElement ? element : element.querySelector('img');
    if (!image) return;
    let ended = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const animations: Animation[] = [];
    const finish = () => {
      if (ended) return;
      ended = true;
      clearTimeout(timer);
      animations.forEach((animation) => animation.cancel());
      element.dataset.exposure = 'done';
      observer.unobserve(element);
      element.removeEventListener('expose', expose);
      element.removeEventListener('focusin', finish);
      element.removeEventListener('pointerenter', finish);
      image.removeEventListener('error', finish);
      reduced.removeEventListener('change', onPreference);
      jobs.delete(element);
      owned.delete(element);
      if (!owned.size) observer.disconnect();
    };
    const onPreference = () => {
      if (reduced.matches) finish();
    };
    const expose = async (event: Event) => {
      // A slow network must not leave content hidden indefinitely.
      timer = setTimeout(finish, 2500);
      const ready = await imageReady(image);
      if (ended) return;
      if (!ready || reduced.matches || element.closest('[data-view="room"]')) {
        finish();
        return;
      }
      clearTimeout(timer);
      const chapter = element.matches('.chapter-link');
      const delay = (event as CustomEvent<number>).detail * (chapter ? 120 : 75);
      const duration = chapter ? 950 : newChapter ? 750 : 850;
      const options = { duration, delay, easing: ease, fill: 'both' as FillMode };
      animations.push(
        element.animate(
          chapter
            ? [
                { opacity: 0, clipPath: 'inset(6% 0 6% 0)' },
                { opacity: 1, clipPath: 'inset(0)' },
              ]
            : [
                {
                  opacity: 0,
                  filter: 'brightness(.42)',
                  transform: `scale(${innerWidth <= 720 ? 1.012 : 1.028})`,
                },
                { opacity: 1, filter: 'none', transform: 'none' },
              ],
          options,
        ),
      );
      if (chapter) {
        const picture = element.querySelector('picture')!;
        const title = element.querySelector<HTMLElement>('.chapter-title')!;
        animations.push(
          picture.animate(
            [
              { filter: 'brightness(.37)', transform: 'scale(1.045)' },
              { filter: 'none', transform: 'none' },
            ],
            options,
          ),
        );
        // Animate the title wrapper rather than overriding the hover tracking on its text.
        const name = element.querySelector('.chapter-name')!;
        animations.push(
          name.animate([{ opacity: 0 }, { opacity: 1 }], {
            ...options,
            duration: 650,
            delay: delay + 180,
          }),
        );
        animations.push(
          title.animate(
            [
              { letterSpacing: '0.35em', paddingInlineStart: '0.35em' },
              {
                letterSpacing: getComputedStyle(title).letterSpacing,
                paddingInlineStart: getComputedStyle(title).paddingInlineStart,
              },
            ],
            { ...options, duration: 650, delay: delay + 180 },
          ),
        );
        element.addEventListener('pointerenter', finish, { once: true });
      }
      element.dataset.exposure = 'running';
      void Promise.all(animations.map((animation) => animation.finished))
        .then(finish)
        .catch(finish);
    };
    element.dataset.exposure = 'pending';
    owned.add(element);
    jobs.set(element, finish);
    element.addEventListener('expose', expose, { once: true });
    element.addEventListener('focusin', finish);
    image.addEventListener('error', finish, { once: true });
    reduced.addEventListener('change', onPreference);
    observer.observe(element);
  });
}
