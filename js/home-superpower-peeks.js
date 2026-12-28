(() => {
  if (!('IntersectionObserver' in window) || !Element.prototype.animate) return;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const desktopHover = window.matchMedia('(min-width: 992px) and (hover: hover)');
  const peeks = [...document.querySelectorAll('[data-scroll-peek]')].map(wrapper => ({
    wrapper,
    card: wrapper.querySelector('.superpower-card'),
    visibility: 0,
    seen: false,
  }));
  const visibilityThreshold = 0.65;
  const flipMs = 500;
  const holdMs = 2800;
  const duration = 2 * flipMs + holdMs;
  const easing = 'cubic-bezier(1, .015, 0, .927)'; // Same easing as the Webflow flip.
  let active = null;

  function finish(peek) {
    if (active !== peek) return;
    active = null;
    peek.animation.cancel();
    peek.card.classList.remove('is-scroll-peeking');
    showNext();
  }

  function showNext() {
    if (active || reducedMotion.matches || document.hidden) return;
    const peek = peeks.find(item => !item.seen && item.visibility >= visibilityThreshold);
    if (!peek) return;
    peek.seen = true;
    active = peek;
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
      peeks.find(peek => peek.wrapper === entry.target).visibility = entry.intersectionRatio;
    }
    if (active && active.visibility < 0.25) finish(active);
    else showNext();
  }, { threshold: [0.25, visibilityThreshold] });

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
    if (reducedMotion.matches && active) finish(active);
    else showNext();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && active) finish(active);
    else showNext();
  });
})();
