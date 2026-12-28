(() => {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  function scrollProgress(image, title) {
    const rect = image.getBoundingClientRect();
    const height = document.documentElement.clientHeight;
    // Start when the media is fully visible (or as visible as it can get).
    const scrolledSinceEntry = Math.max(0, height - rect.height) - rect.top;
    // Finish when the chapter title reaches the top, with a fallback on short viewports.
    const titleAlignedDistance = scrolledSinceEntry + (title?.getBoundingClientRect().top ?? 0);
    const scrollDistance = title && titleAlignedDistance > 0 ? titleAlignedDistance : 0.25 * height;
    return clamp(scrolledSinceEntry / scrollDistance, 0, 1);
  }

  const sliders = [...document.querySelectorAll('.before-after-slider .image-container')].map(image => {
    const handle = image.querySelector('.slider-handle');
    const before = image.querySelector('.image-before');
    const title = image.closest('.quick-stack-cards')?.querySelector('.heading-2');
    let pointer = null;

    function setSplit(split) {
      handle.style.left = split + '%';
      before.style.clipPath = 'inset(0 ' + (100 - split) + '% 0 0)';
    }

    function moveTo(clientX) {
      const rect = image.getBoundingClientRect();
      if (rect.width) setSplit(clamp((clientX - rect.left) / rect.width * 100, 0, 100));
    }

    image.addEventListener('dragstart', event => event.preventDefault());
    image.addEventListener('pointerdown', event => {
      if (!event.isPrimary || event.button !== 0 || pointer) return;
      pointer = { id: event.pointerId, x: event.clientX, y: event.clientY, dragging: event.pointerType !== 'touch' };
      image.setPointerCapture(event.pointerId);
      if (pointer.dragging) moveTo(event.clientX);
    });
    image.addEventListener('pointermove', event => {
      if (pointer?.id !== event.pointerId) return;
      if (!pointer.dragging) {
        const dx = Math.abs(event.clientX - pointer.x);
        const dy = Math.abs(event.clientY - pointer.y);
        if (dx < 6 || dx <= dy) return;
        pointer.dragging = true;
      }
      moveTo(event.clientX);
    });
    image.addEventListener('pointerup', event => {
      if (pointer?.id !== event.pointerId) return;
      if (pointer.dragging || Math.abs(event.clientY - pointer.y) < 6) moveTo(event.clientX);
      pointer = null;
    });
    function cancelPointer(event) {
      if (pointer?.id === event.pointerId) pointer = null;
    }
    image.addEventListener('pointercancel', cancelPointer);
    image.addEventListener('lostpointercapture', cancelPointer);

    return {
      image,
      title,
      renderScroll(reset) {
        if (pointer) return;
        if (reducedMotion.matches) {
          if (reset) setSplit(5);
          return;
        }
        setSplit(95 - 90 * scrollProgress(image, title));
      }
    };
  });

  const videos = [...document.querySelectorAll('video[data-scroll-reveal]')].map(image => {
    const title = image.closest('.quick-stack-cards')?.querySelector('.heading-2');
    const transitionMs = 120;
    let target = null;
    let from = 0;
    let startedAt = null;
    image.addEventListener('loadedmetadata', schedule);
    image.addEventListener('seeked', schedule);
    return {
      image,
      title,
      renderScroll() {
        if (!image.readyState || image.seeking || !Number.isFinite(image.duration)) return;
        const fps = 30;
        const lastFrame = Math.max(0, Math.round(image.duration * fps) - 1);
        const next = !reducedMotion.matches && scrollProgress(image, title) >= 0.5 ? lastFrame : 0;
        const now = performance.now();
        if (next !== target) {
          from = Math.round(image.currentTime * fps);
          startedAt = target === null || reducedMotion.matches ? null : now;
          target = next;
        }
        // Crossing the scroll threshold triggers a brief animation that settles even if scrolling stops.
        const elapsed = startedAt === null ? 1 : clamp((now - startedAt) / transitionMs, 0, 1);
        const eased = elapsed * elapsed * (3 - 2 * elapsed);
        const time = Math.round(from + (target - from) * eased) / fps;
        if (Math.abs(image.currentTime - time) > 0.01) image.currentTime = time;
        if (elapsed < 1) schedule();
      }
    };
  });
  const reveals = [...sliders, ...videos];

  let frame = 0;
  let reset = true;
  function update() {
    frame = 0;
    reveals.forEach(reveal => reveal.renderScroll(reset));
    reset = false;
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(update);
  }
  const observer = new ResizeObserver(schedule);
  reveals.forEach(({ image, title }) => {
    observer.observe(image);
    if (title) observer.observe(title);
  });
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  window.addEventListener('load', schedule);
  reducedMotion.addEventListener('change', () => { reset = true; schedule(); });
  update();
})();
