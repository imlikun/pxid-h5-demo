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

    function isVisible() { return inView && !document.hidden; }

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
      const preparing = prepare(index);
      // Video starts streaming alongside its poster; a failed poster never blocks the clip.
      if (!videoAt(index) && (!await preparing || index !== requested)) return;
      if (index !== current) {
        const previous = slides[current];
        previous?.classList.remove(activeClass);
        videoAt(current)?.pause();
        current = index;
        ready = false;
        slides[current].classList.add(activeClass);
        onShow?.(current);
      }
      // Let the first screen paint before starting the active stream.
      requestAnimationFrame(() => requestAnimationFrame(() => {
        if (index !== current || index !== requested) return;
        ready = true;
        updateVideo();
        warmNext();
      }));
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
      video.addEventListener('error', () => slide.classList.remove('hero-video--playing'));
    });
    return { show, isVisible };
  };
})();
