(() => {
  const players = new WeakMap();
  const hevc = 'video/mp4; codecs="hvc1.1.6.L150.B0"';

  async function play(video, state) {
    await state.coverReady;
    if (!video.isConnected || !state.isVisible() || video.error) return;
    if (!video.hasAttribute('src')) {
      const fallback = video.dataset.fallbackSrc;
      video.src = fallback && !video.canPlayType(hevc) ? fallback : video.dataset.src;
    }
    try {
      await video.play();
    } catch (error) {
      if (error.name === 'NotAllowedError') state.onFailure?.();
    }
  }

  window.PXIDPlayCoverVideo = (video, isVisible, onFailure) => {
    let state = players.get(video);
    if (!state) {
      const cover = video.previousElementSibling;
      const decoded = cover.decode?.() ?? Promise.resolve();
      const coverReady = decoded.catch(() => {}).then(() =>
        new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
      );
      state = { coverReady, isVisible, onFailure };
      players.set(video,state);

      const showFrame = () => video.classList.add('pxid-video-has-frame');
      video.requestVideoFrameCallback?.(showFrame);
      video.addEventListener('timeupdate',() => {
        if (video.currentTime > 0) showFrame();
      });
      video.addEventListener('error',() => {
        video.classList.remove('pxid-video-has-frame');
        const fallback = video.dataset.fallbackSrc;
        if (fallback && video.getAttribute('src') !== fallback) {
          video.src = fallback;
          void play(video,state);
        } else state.onFailure?.();
      });
    }
    return play(video,state);
  };
})();
