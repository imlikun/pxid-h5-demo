(() => {
  function decoded(image) {
    if (typeof image.decode === 'function') return image.decode().then(() => true, () => false);
    if (image.complete) return Promise.resolve(Boolean(image.naturalWidth));
    return new Promise(resolve => {
      image.addEventListener('load', () => resolve(true), { once:true });
      image.addEventListener('error', () => resolve(false), { once:true });
    });
  }

  window.PXIDHeroMedia = (hero, slides, activeClass, onShow) => {
    const visuals = new Map();
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const videoAt = index => slides[index]?.querySelector('video');
    let current = slides.findIndex(slide => slide.classList.contains(activeClass));
    let requested = current;
    let ready = false;
    let inView = !window.IntersectionObserver;
    let warmTimer;

    function prepare(index) {
      if (visuals.has(index)) return visuals.get(index);
      const slide = slides[index];
      const image = videoAt(index) ? slide.querySelector('img') : slide;
      const source = image.dataset.src || image.src;
      if (!source) return Promise.resolve(false);
      if (!image.getAttribute('src')) image.src = source;
      const result = decoded(image).then(ok => {
        if (!ok) visuals.delete(index);
        return ok;
      });
      visuals.set(index, result);
      return result;
    }

    function isVisible() {
      return inView && (window.PXIDAppTabs?.foreground?.() ?? !document.hidden);
    }

    function updateVideo() {
      const video = videoAt(current);
      if (!ready || !video) return;
      if (!isVisible() || reduced.matches) {
        video.pause();
        return;
      }
      if (!video.getAttribute('src')) {
        video.muted = true;
        video.src = video.dataset.src;
      }
      video.play().catch(() => {});
    }

    function warmNext() {
      clearTimeout(warmTimer);
      if (!ready || !isVisible() || reduced.matches || navigator.connection?.saveData) return;
      warmTimer = setTimeout(() => {
        const video = videoAt(current);
        const buffering = video && video.readyState < 2;
        if (isVisible() && !buffering) prepare((current + 1) % slides.length);
      }, 1400);
    }

    async function show(index) {
      requested = index;
      const painted = await prepare(index);
      if (index !== requested) return;
      if (!painted && !videoAt(index)) {
        requested = current;
        return;
      }
      if (index !== current) {
        const previous = slides[current];
        previous?.classList.remove(activeClass);
        videoAt(current)?.pause();
        current = index;
        ready = false;
        slides[current].classList.add(activeClass);
        onShow?.(current);
      }
      // The decoded still must have a chance to paint before the original clip starts streaming.
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      if (index !== current || index !== requested) return;
      ready = true;
      updateVideo();
      warmNext();
    }

    function visibilityChanged() {
      updateVideo();
      warmNext();
    }
    if (window.IntersectionObserver) {
      new IntersectionObserver(([entry]) => {
        inView = entry.isIntersecting;
        visibilityChanged();
      }).observe(hero);
    }
    document.addEventListener('visibilitychange', visibilityChanged);
    window.addEventListener('pxid-tab-visibility', visibilityChanged);
    window.addEventListener('pageshow', visibilityChanged);
    reduced.addEventListener('change', visibilityChanged);
    slides.forEach((slide, index) => {
      const video = videoAt(index);
      if (!video) return;
      const reveal = () => slide.classList.add('hero-video--playing');
      if (video.requestVideoFrameCallback) video.requestVideoFrameCallback(reveal);
      video.addEventListener('timeupdate', () => {
        if (video.currentTime > 0) reveal();
      });
      video.addEventListener('playing', () => {
        if (index === current) warmNext();
      });
      video.addEventListener('error', () => {
        slide.classList.remove('hero-video--playing');
        const fallback = video.dataset.fallbackSrc;
        const code = video.error?.code;
        if (!fallback || (code !== 3 && code !== 4) || video.getAttribute('src') === fallback) return;
        video.src = fallback;
        if (index === current) updateVideo();
      });
    });
    function canAdvance() {
      const video = videoAt(current);
      return ready && current === requested && isVisible() &&
        (!video || video.error !== null || slides[current].classList.contains('hero-video--playing'));
    }

    return { show, canAdvance };
  };
})();
