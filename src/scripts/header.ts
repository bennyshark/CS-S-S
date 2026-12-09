// Header: solid once the page scrolls past the top of the hero; hides while
// scrolling down and returns on any scroll up or keyboard focus. Menu sheet: focus trapped, Esc closes, body scroll locked. Links that go
// nowhere (one-page brief) do nothing instead of jumping to the top.

export function initHeader() {
  const header = document.querySelector<HTMLElement>('[data-header]');
  const sheet = document.querySelector<HTMLElement>('[data-sheet]');
  const opener = document.querySelector<HTMLButtonElement>('[data-menu-open]');
  if (!header || !sheet || !opener) return;

  document.querySelectorAll<HTMLAnchorElement>('a[data-nowhere]').forEach((a) =>
    a.addEventListener('click', (e) => e.preventDefault()),
  );

  // Solid once scrolled; hidden on the way down, back on any scroll up.
  let lastY = window.scrollY;
  let ticking = false;
  const update = () => {
    const y = window.scrollY;
    header.classList.toggle('is-scrolled', y > 40);
    if (!header.contains(document.activeElement)) {
      if (y > lastY + 6 && y > 200) header.classList.add('is-hidden');
      else if (y < lastY - 6 || y <= 200) header.classList.remove('is-hidden');
    }
    lastY = y;
    ticking = false;
  };
  window.addEventListener(
    'scroll',
    () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    },
    { passive: true },
  );
  header.addEventListener('focusin', () => header.classList.remove('is-hidden'));
  update();

  // Menu sheet
  const focusables = () =>
    [...sheet.querySelectorAll<HTMLElement>('a[href], button:not([disabled])')].filter((el) => el.offsetParent !== null);

  const open = () => {
    sheet.hidden = false;
    opener.setAttribute('aria-expanded', 'true');
    document.documentElement.style.overflow = 'hidden';
    focusables()[0]?.focus();
  };
  const close = (restore = true) => {
    sheet.hidden = true;
    opener.setAttribute('aria-expanded', 'false');
    document.documentElement.style.overflow = '';
    if (restore) opener.focus();
  };

  opener.addEventListener('click', open);
  sheet.querySelectorAll('[data-menu-close]').forEach((el) =>
    el.addEventListener('click', () => close(!(el instanceof HTMLAnchorElement))),
  );
  sheet.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      close();
      return;
    }
    if (e.key !== 'Tab') return;
    const f = focusables();
    const first = f[0];
    const last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  });
  window.matchMedia('(min-width: 1024px)').addEventListener('change', (e) => {
    if (e.matches && !sheet.hidden) close(false);
  });
}
