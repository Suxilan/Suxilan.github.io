type Photo = {
  element: HTMLElement;
  base: HTMLImageElement;
  hd: HTMLImageElement;
  retry: HTMLButtonElement;
  fastFailed: boolean;
  hdFailed: boolean;
  timer?: ReturnType<typeof setTimeout>;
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
    if (paused || !mobile.matches || photo.element.closest('[hidden]')) return false;
    if (page.dataset.view === 'room')
      return photo.element.closest('.plate')?.hasAttribute('data-active');
    return nearby.has(photo.element);
  };
  const updateRetry = (photo: Photo) => {
    photo.retry.hidden = !(photo.fastFailed && (photo.hdFailed || !mobile.matches));
    photo.element.closest('.plate')?.toggleAttribute('data-photo-error', !photo.retry.hidden);
  };
  async function upgrade(photo: Photo, controller: AbortController) {
    for (const url of [photo.element.dataset.hd, photo.element.dataset.backup]) {
      if (!url || controller.signal.aborted) break;
      const attempt = new AbortController();
      const abort = () => attempt.abort();
      controller.signal.addEventListener('abort', abort, { once: true });
      const timeout = setTimeout(abort, 5000);
      let objectUrl: string | undefined;
      try {
        const response = await fetch(url, { signal: attempt.signal, credentials: 'omit' });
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
    for (const photo of queued) {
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
    if (!photo.base.complete && !photo.timer && !photo.fastFailed) {
      photo.timer = setTimeout(() => {
        photo.timer = undefined;
        photo.fastFailed = true;
        consider(photo);
      }, 6000);
    }
    if (!(photo.base.complete && photo.base.naturalWidth) && !photo.fastFailed) return;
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
          { rootMargin: '300px 0px' },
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
        !mobile.matches ||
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
        retry: element.closest('.plate')!.querySelector('[data-photo-retry]')!,
        fastFailed: false,
        hdFailed: false,
      };
      photos.set(element, photo);
      const loaded = () => {
        clearTimeout(photo.timer);
        photo.timer = undefined;
        photo.fastFailed = !photo.base.naturalWidth;
        element.toggleAttribute('data-base-ready', !photo.fastFailed);
        element.toggleAttribute('data-base-failed', photo.fastFailed);
        updateRetry(photo);
        consider(photo);
      };
      photo.base.addEventListener('load', loaded);
      photo.base.addEventListener('error', loaded);
      photo.retry.addEventListener('click', () => {
        photo.fastFailed = photo.hdFailed = false;
        updateRetry(photo);
        element.removeAttribute('data-base-failed');
        const source = element.querySelector('source')!;
        if (mobile.matches) source.srcset = source.srcset.split('?')[0] + '?retry=' + Date.now();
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
        if (box.bottom > -300 && box.top < innerHeight + 300 && box.width > 0)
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
    for (const photo of photos.values()) clearTimeout(photo.timer);
  });
  window.addEventListener('pageshow', () => {
    paused = false;
    refresh();
  });
  return { refresh };
}
