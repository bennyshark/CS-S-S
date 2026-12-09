// Custom picker for a native <select>: a button and a popup listbox laid out
// as a grid (first and last options full width, the rest in rows). The select
// stays in the DOM, hidden, as the source of truth: choosing an option sets
// its value and fires 'change', so existing listeners keep working.
// Keys: Enter / Space / ArrowDown open; arrows move by position in the grid;
// Home / End; Enter / Space choose; Escape and Tab close.

let uid = 0;

export function enhanceSelect(select: HTMLSelectElement) {
  const wrap = select.parentElement!;
  const id = `picker-${++uid}`;
  const label = document.querySelector<HTMLLabelElement>(`label[for="${select.id}"]`);

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'picker__button';
  button.setAttribute('aria-haspopup', 'listbox');
  button.setAttribute('aria-expanded', 'false');
  button.setAttribute('aria-controls', `${id}-list`);
  if (label) {
    label.id ||= `${id}-label`;
    label.htmlFor = '';
    label.addEventListener('click', () => button.focus());
  }
  const value = document.createElement('span');
  value.className = 'picker__value';
  value.id = `${id}-value`;
  button.setAttribute('aria-labelledby', `${label?.id ?? ''} ${value.id}`.trim());
  button.append(value);
  button.insertAdjacentHTML(
    'beforeend',
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>',
  );

  const list = document.createElement('div');
  list.className = 'picker__list';
  list.id = `${id}-list`;
  list.setAttribute('role', 'listbox');
  list.tabIndex = -1;
  if (label) list.setAttribute('aria-labelledby', label.id);
  list.hidden = true;

  const opts = [...select.options].map((o, i, all) => {
    const el = document.createElement('div');
    el.className = 'picker__opt';
    if (i === 0 || i === all.length - 1) el.classList.add('picker__opt--wide');
    el.id = `${id}-o${i}`;
    el.setAttribute('role', 'option');
    el.dataset.value = o.value;
    el.textContent = o.text;
    list.append(el);
    return el;
  });

  select.hidden = true;
  select.tabIndex = -1;
  wrap.classList.add('picker');
  wrap.append(button, list);

  let active = 0;
  const setActive = (i: number) => {
    active = Math.max(0, Math.min(opts.length - 1, i));
    opts.forEach((o, n) => o.classList.toggle('is-active', n === active));
    list.setAttribute('aria-activedescendant', opts[active].id);
    opts[active].scrollIntoView({ block: 'nearest' });
  };

  const sync = () => {
    const i = select.selectedIndex;
    value.textContent = select.options[i]?.text ?? '';
    opts.forEach((o, n) => o.setAttribute('aria-selected', String(n === i)));
  };
  sync();

  const open = () => {
    list.hidden = false;
    button.setAttribute('aria-expanded', 'true');
    setActive(Math.max(0, select.selectedIndex));
    list.focus({ preventScroll: true });
    document.addEventListener('pointerdown', outside, true);
  };
  const close = (focus = true) => {
    list.hidden = true;
    button.setAttribute('aria-expanded', 'false');
    document.removeEventListener('pointerdown', outside, true);
    if (focus) button.focus({ preventScroll: true });
  };
  const outside = (e: Event) => {
    if (!wrap.contains(e.target as Node)) close(false);
  };
  const choose = (i: number) => {
    if (select.selectedIndex !== i) {
      select.selectedIndex = i;
      select.dispatchEvent(new Event('change', { bubbles: true }));
    }
    sync();
    close();
  };

  button.addEventListener('click', () => (list.hidden ? open() : close()));
  button.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      open();
    }
  });

  opts.forEach((o, i) => {
    o.addEventListener('click', () => choose(i));
    o.addEventListener('pointermove', () => active !== i && setActive(i));
  });

  // Up / Down: the option in the row above or below whose centre is nearest.
  const vertical = (dir: 1 | -1) => {
    const r = opts[active].getBoundingClientRect();
    const cx = r.left + r.width / 2;
    let best = -1;
    let bestScore = Infinity;
    opts.forEach((o, i) => {
      const q = o.getBoundingClientRect();
      const dy = (q.top - r.top) * dir;
      if (dy <= 1) return;
      const score = dy * 1000 + Math.abs(q.left + q.width / 2 - cx);
      if (score < bestScore) (bestScore = score), (best = i);
    });
    return best < 0 ? active : best;
  };

  list.addEventListener('keydown', (e) => {
    const moves: Record<string, () => number> = {
      ArrowRight: () => active + 1,
      ArrowLeft: () => active - 1,
      ArrowDown: () => vertical(1),
      ArrowUp: () => vertical(-1),
      Home: () => 0,
      End: () => opts.length - 1,
    };
    if (e.key in moves) {
      e.preventDefault();
      setActive(moves[e.key]());
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      choose(active);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      close();
    } else if (e.key === 'Tab') {
      close(false);
    }
  });

  select.addEventListener('change', sync);
}
