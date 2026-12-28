(() => {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const sliders = [...document.querySelectorAll('.before-after-slider .image-container')].map(image => {
    const handle = image.querySelector('.slider-handle');
    const before = image.querySelector('.image-before');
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
      renderScroll(reset) {
        if (pointer) return;
        if (reducedMotion.matches) {
          if (reset) setSplit(5);
          return;
        }
        const rect = image.getBoundingClientRect();
        const height = document.documentElement.clientHeight;
        const entryToCenter = (height + rect.height) / 2;
        // On this scale, 0 is first visibility and 1 is when the image is centered.
        // Start just before entry and finish early, over 80% of the original scroll distance.
        const start = -0.08;
        const end = 0.72;
        const position = (height - rect.top) / entryToCenter;
        const progress = clamp((position - start) / (end - start), 0, 1);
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
  sliders.forEach(({ image }) => observer.observe(image));
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  window.addEventListener('load', schedule);
  reducedMotion.addEventListener('change', () => { reset = true; schedule(); });
  update();
})();
