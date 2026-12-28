(() => {
  if (!('IntersectionObserver' in window) || !Element.prototype.animate) return;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const desktopHover = window.matchMedia('(min-width: 992px) and (hover: hover)');
  const peeks = [...document.querySelectorAll('[data-scroll-peek]')].map((wrapper, index) => ({
    wrapper,
    card: wrapper.querySelector('.superpower-card'),
    visibility: 0,
    threshold: index === 0 ? 0.65 : 0.5,
    seen: false,
    animation: null,
  }));
  const flipMs = 500;
  const holdMs = 2800;
  const duration = 2 * flipMs + holdMs;
  const easing = 'cubic-bezier(1, .015, 0, .927)'; // Same easing as the Webflow flip.
  const staggerMs = flipMs + 100;
  let nextStart = 0;

  function finish(peek) {
    if (!peek.animation) return;
    peek.animation.cancel();
    peek.animation = null;
    peek.card.classList.remove('is-scroll-peeking');
  }

  function showNext() {
    if (performance.now() < nextStart || reducedMotion.matches || document.hidden) return;
    const peek = peeks.find(item => !item.seen && item.visibility >= item.threshold);
    if (!peek) return;
    peek.seen = true;
    // Hand off after the opening flip, not after the first card's reading pause.
    nextStart = performance.now() + staggerMs;
    if (peeks.some(item => !item.seen)) setTimeout(showNext, staggerMs + 16);
    peek.card.classList.add('is-scroll-peeking');
    peek.animation = peek.card.animate([
      { transform: 'rotateY(0deg)', offset: 0, easing },
      { transform: 'rotateY(180deg)', offset: flipMs / duration },
      { transform: 'rotateY(180deg)', offset: (flipMs + holdMs) / duration, easing },
      { transform: 'rotateY(0deg)', offset: 1 },
    ], { duration });
    peek.animation.onfinish = () => finish(peek);
  }

  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const peek = peeks.find(item => item.wrapper === entry.target);
      peek.visibility = entry.intersectionRatio;
      if (peek.visibility < 0.25) finish(peek);
    }
    showNext();
  }, { threshold: [0.25, ...new Set(peeks.map(peek => peek.threshold))] });

  peeks.forEach(peek => {
    observer.observe(peek.wrapper);
    // An intentional hover or click takes precedence over the automatic cue.
    function useManually() {
      peek.seen = true;
      finish(peek);
    }
    peek.wrapper.addEventListener('pointerenter', () => {
      if (desktopHover.matches) useManually();
    });
    peek.wrapper.addEventListener('click', useManually, { capture: true });
  });
  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches) peeks.forEach(finish);
    else showNext();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) peeks.forEach(finish);
    else showNext();
  });
})();
