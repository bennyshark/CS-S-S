// One-time reveals. Content is visible without JS and under reduced motion;
// base.css only hides it when html.js is set and motion is allowed.
// - [data-reveal]: fade-up.
// - [data-reveal-stagger]: each child fades up in turn (capped at 8 steps).
// - [data-reveal-img]: a photo unmasks from a small inset.
// - [data-draw]: only gets .is-in, for components that draw a line themselves.
export function initReveal() {
  document.querySelectorAll<HTMLElement>('[data-reveal-stagger]').forEach((list) =>
    [...list.children].forEach((c, i) => {
      const el = c as HTMLElement;
      if (!el.hasAttribute('data-reveal')) el.setAttribute('data-reveal', '');
      el.style.setProperty('--i', String(Math.min(i, 8)));
    }),
  );

  const items = document.querySelectorAll<HTMLElement>('[data-reveal], [data-reveal-img], [data-draw]');
  if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    items.forEach((el) => el.classList.add('is-in'));
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        e.target.classList.add('is-in');
        io.unobserve(e.target);
      }
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0.12 },
  );
  items.forEach((el) => io.observe(el));
}
