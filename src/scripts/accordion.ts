// Smooth FAQ accordion. Native <details name> snaps one row shut and the next
// open in the same frame, so the list jumps and rows flash under the pointer.
// Here the closing and opening rows animate their heights together, so the
// list barely moves. Without JS (or with reduced motion) native behaviour stays.
const EASE = 'cubic-bezier(0.22, 0.8, 0.24, 1)';
const DUR = 420;

export function initAccordion(list: HTMLElement) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const items = [...list.querySelectorAll<HTMLDetailsElement>('details')];
  const running = new WeakMap<HTMLDetailsElement, Animation>();

  const animate = (d: HTMLDetailsElement, from: number, to: number, done?: () => void) => {
    running.get(d)?.cancel();
    d.style.overflow = 'hidden';
    const a = d.animate({ height: [`${from}px`, `${to}px`] }, { duration: DUR, easing: EASE });
    running.set(d, a);
    a.onfinish = () => {
      running.delete(d);
      d.style.overflow = '';
      done?.();
    };
  };

  const close = (d: HTMLDetailsElement) => {
    const from = d.offsetHeight;
    d.classList.add('is-closing');
    const to = d.querySelector('summary')!.offsetHeight + 2;
    animate(d, from, to, () => {
      d.open = false;
      d.classList.remove('is-closing');
    });
  };

  const open = (d: HTMLDetailsElement) => {
    const from = d.offsetHeight;
    d.classList.remove('is-closing');
    d.open = true;
    animate(d, from, d.offsetHeight);
  };

  for (const d of items) {
    // Exclusivity is handled here so both rows can animate at once.
    d.removeAttribute('name');
    d.querySelector('summary')!.addEventListener('click', (e) => {
      e.preventDefault();
      const opening = !d.open || d.classList.contains('is-closing');
      list.classList.add('is-moving');
      window.setTimeout(() => list.classList.remove('is-moving'), DUR);
      if (opening) {
        items.filter((o) => o !== d && o.open && !o.classList.contains('is-closing')).forEach(close);
        open(d);
      } else {
        close(d);
      }
    });
  }
}
