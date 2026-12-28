(() => {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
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
        const rect = image.getBoundingClientRect();
        const height = document.documentElement.clientHeight;
        // Wait for the image bottom to enter. If the image cannot fit, start at maximum visibility.
        const fullyVisibleTop = Math.max(0, height - rect.height);
        const scrolledSinceEntry = fullyVisibleTop - rect.top;
        // Finish when the chapter title reaches the top of the viewport, above the image.
        const titleTop = title?.getBoundingClientRect().top;
        const titleAlignedDistance = scrolledSinceEntry + (titleTop ?? 0);
        // Very short viewports may not fit the title and whole image together.
        const scrollDistance = title && titleAlignedDistance > 0 ? titleAlignedDistance : 0.25 * height;
        const progress = clamp(scrolledSinceEntry / scrollDistance, 0, 1);
        setSplit(95 - 90 * progress);
      }
    };
  });

  let frame = 0;
  let reset = true;
  function update() {
    frame = 0;
    sliders.forEach(slider => slider.renderScroll(reset));
    reset = false;
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(update);
  }
  const observer = new ResizeObserver(schedule);
  sliders.forEach(({ image, title }) => {
    observer.observe(image);
    if (title) observer.observe(title);
  });
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  window.addEventListener('load', schedule);
  reducedMotion.addEventListener('change', () => { reset = true; schedule(); });
  update();
})();
