'use strict';

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

if (!reducedMotion.matches && 'IntersectionObserver' in window && 'animate' in Element.prototype) {
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;

      const element = entry.target;
      observer.unobserve(element);
      if (reducedMotion.matches) continue;

      const delay = Number(element.dataset.rise) * 55;
      element.animate(
        [{ opacity: .72, transform: 'translateY(14px)' }, { opacity: 1, transform: 'translateY(0)' }],
        { duration: 630, delay, easing: 'cubic-bezier(.22, 1, .36, 1)', fill: 'backwards' }
      );
    }
  }, { threshold: .12 });

  document.querySelectorAll('[data-rise]').forEach(element => observer.observe(element));
}
