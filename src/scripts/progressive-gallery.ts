type Photo = {
  element: HTMLElement;
  base: HTMLImageElement;
  hd: HTMLImageElement;
  retry: HTMLButtonElement | null;
  fastFailed: boolean;
  hdFailed: boolean;
  blob?: string;
};

/** One bounded upgrade queue shared by Wall and Room. Fast images stay browser-native. */
export function progressiveGallery(page: HTMLElement) {
  if (typeof fetch !== 'function' || typeof AbortController !== 'function') return { refresh() {} };
  let paused = false;
  const mobile = matchMedia('(max-width: 720px)');
  const photos = new Map<HTMLElement, Photo>();
  const queued = new Set<Photo>();
  const active = new Map<Photo, AbortController>();
  const nearby = new Set<HTMLElement>();
  const eligible = (photo: Photo) => {
    if (paused || photo.element.closest('[hidden]')) return false;
    if (page.dataset.view === 'room') {
      const frame = photo.element.closest<HTMLElement>('.plate');
      const panel = frame?.closest('[data-chapter-panel]');
      const current = panel?.querySelector<HTMLElement>('.plate[data-active]');
      const count = panel?.querySelectorAll('.plate').length || 1;
      return Boolean(
        frame &&
        current &&
        (frame === current ||
          Number(frame.dataset.frame) === (Number(current.dataset.frame) + 1) % count),
      );
    }
    return nearby.has(photo.element);
  };
  const updateRetry = (photo: Photo) => {
    if (!photo.retry) return;
    photo.retry.hidden = !(photo.fastFailed && photo.hdFailed);
    photo.element.closest('.plate')?.toggleAttribute('data-photo-error', !photo.retry.hidden);
  };
  async function upgrade(photo: Photo, controller: AbortController) {
    const urls = mobile.matches
      ? [photo.element.dataset.hd, photo.element.dataset.backup]
      : [photo.element.dataset.desktopHd, photo.element.dataset.desktopBackup];
    for (const url of urls) {
      if (!url || controller.signal.aborted) break;
      const attempt = new AbortController();
      const abort = () => attempt.abort();
      controller.signal.addEventListener('abort', abort, { once: true });
      const timeout = setTimeout(abort, 30000);
      let objectUrl: string | undefined;
      try {
        const response = await fetch(url, {
          signal: attempt.signal,
          credentials: 'omit',
          priority: 'low',
        } as RequestInit);
        if (!response.ok) throw new Error('Image delivery failed');
        objectUrl = URL.createObjectURL(await response.blob());
        // load is sufficient on mobile; explicit decode() may hang in embedded browsers.
        await new Promise<void>((resolve, reject) => {
          const cleanup = () => {
            photo.hd.onload = photo.hd.onerror = null;
            attempt.signal.removeEventListener('abort', failed);
          };
          const failed = () => {
            cleanup();
            reject(new Error('Image unavailable'));
          };
          photo.hd.onload = () => {
            cleanup();
            resolve();
          };
          photo.hd.onerror = failed;
          attempt.signal.addEventListener('abort', failed, { once: true });
          if (attempt.signal.aborted) return failed();
          photo.hd.src = objectUrl!;
        });
        if (controller.signal.aborted) throw new Error('Frame changed');
        photo.blob = objectUrl;
        objectUrl = undefined;
        photo.element.setAttribute('data-hd-ready', '');
        photo.hdFailed = false;
        updateRetry(photo);
        return;
      } catch {
        // Preserve the fast image/LQIP during both attempts, including timeout.
      } finally {
        clearTimeout(timeout);
        controller.signal.removeEventListener('abort', abort);
        if (objectUrl) {
          photo.hd.removeAttribute('src');
          URL.revokeObjectURL(objectUrl);
        }
        // Let the browser release an aborted transport before starting its fallback.
        if (attempt.signal.aborted) await new Promise((resolve) => setTimeout(resolve, 100));
      }
    }
    if (!controller.signal.aborted) {
      photo.hdFailed = true;
      updateRetry(photo);
    }
  }
  function drain() {
    const ordered = [...queued].sort(
      (a, b) =>
        Number(Boolean(b.element.closest('.plate[data-active]'))) -
        Number(Boolean(a.element.closest('.plate[data-active]'))),
    );
    for (const photo of ordered) {
      if (active.size >= 2) break;
      queued.delete(photo);
      if (!eligible(photo)) continue;
      const controller = new AbortController();
      active.set(photo, controller);
      void upgrade(photo, controller).finally(() => {
        active.delete(photo);
        if (controller.signal.aborted && eligible(photo)) consider(photo);
        drain();
      });
    }
  }
  function consider(photo: Photo) {
    if (!eligible(photo)) return;
    // Start after the native base request is dispatched; do not serialize both downloads.
    if (photo.base.loading === 'lazy') photo.base.loading = 'eager';
    if (!photo.element.hasAttribute('data-hd-ready') && !photo.hdFailed && !active.has(photo)) {
      queued.add(photo);
      drain();
    }
  }
  const observer =
    typeof IntersectionObserver === 'function'
      ? new IntersectionObserver(
          (entries) => {
            for (const entry of entries) {
              if (entry.isIntersecting) nearby.add(entry.target as HTMLElement);
              else nearby.delete(entry.target as HTMLElement);
            }
            schedule();
          },
          { rootMargin: '400px 0px' },
        )
      : null;
  // Legacy engines batch geometry reads once per frame, before DOM writes.
  let scrollFrame = 0;
  if (!observer)
    window.addEventListener(
      'scroll',
      () => {
        if (!scrollFrame)
          scrollFrame = requestAnimationFrame(() => {
            scrollFrame = 0;
            refresh();
          });
      },
      { passive: true },
    );
  function schedule() {
    for (const photo of queued) if (!eligible(photo)) queued.delete(photo);
    for (const [photo, controller] of active) {
      // Keep an in-flight Wall download when it scrolls away; reuse it on return.
      // Switching chapters or Room frames still releases obsolete requests.
      if (
        paused ||
        photo.element.closest('[hidden]') ||
        (page.dataset.view === 'room' && !eligible(photo))
      )
        controller.abort();
    }
    for (const photo of photos.values()) consider(photo);
  }
  function refresh() {
    page.querySelectorAll<HTMLImageElement>('.filmstrip img:not([data-watched])').forEach((img) => {
      img.setAttribute('data-watched', '');
      const settle = () => img.toggleAttribute('data-failed', !img.naturalWidth);
      img.addEventListener('error', settle);
      img.addEventListener('load', settle);
      if (img.complete) settle();
    });
    page.querySelectorAll<HTMLElement>('[data-progressive]').forEach((element) => {
      if (photos.has(element)) return;
      const photo: Photo = {
        element,
        base: element.querySelector('.photo-base')!,
        hd: element.querySelector('.photo-hd')!,
        retry: element.closest('.plate')?.querySelector('[data-photo-retry]') ?? null,
        fastFailed: false,
        hdFailed: false,
      };
      photos.set(element, photo);
      if (!photo.base.complete) element.setAttribute('data-loading', '');
      const loaded = () => {
        photo.fastFailed = !photo.base.naturalWidth;
        element.removeAttribute('data-loading');
        element.toggleAttribute('data-base-ready', !photo.fastFailed);
        element.toggleAttribute('data-base-failed', photo.fastFailed);
        updateRetry(photo);
        consider(photo);
      };
      photo.base.addEventListener('load', loaded);
      photo.base.addEventListener('error', loaded);
      photo.retry?.addEventListener('click', () => {
        photo.fastFailed = photo.hdFailed = false;
        updateRetry(photo);
        element.removeAttribute('data-base-failed');
        const source = element.querySelector('source')!;
        if (mobile.matches && source)
          source.srcset = source.srcset.split('?')[0] + '?retry=' + Date.now();
        else photo.base.src = photo.base.src.split('?')[0] + '?retry=' + Date.now();
        photo.base.loading = 'eager';
        consider(photo);
      });
      observer?.observe(element);
      if (photo.base.complete) loaded();
    });
    if (!observer) {
      nearby.clear();
      for (const photo of photos.values()) {
        const box = photo.element.getBoundingClientRect();
        if (box.bottom > -400 && box.top < innerHeight + 400 && box.width > 0)
          nearby.add(photo.element);
      }
    }
    schedule();
  }
  if (mobile.addEventListener) mobile.addEventListener('change', refresh);
  else mobile.addListener(refresh);
  window.addEventListener('pagehide', () => {
    paused = true;
    for (const controller of active.values()) controller.abort();
  });
  window.addEventListener('pageshow', () => {
    paused = false;
    refresh();
  });
  return { refresh };
}
