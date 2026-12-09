(() => {
  'use strict';

  /* Footer year */
  const yr = document.getElementById('yr');
  if (yr) yr.textContent = new Date().getFullYear();

  /* Mobile menu (links go nowhere on purpose, this is a one-page build) */
  const toggle = document.querySelector('.nav__toggle');
  const menu = document.getElementById('menu');
  if (toggle && menu) {
    toggle.addEventListener('click', () => {
      const open = menu.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', String(open));
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && menu.classList.contains('is-open')) {
        menu.classList.remove('is-open');
        toggle.setAttribute('aria-expanded', 'false');
        toggle.focus();
      }
    });
  }

  /* Placeholder links (href="#") should not jump to the top of the page */
  document.querySelectorAll('a[href="#"]').forEach((a) =>
    a.addEventListener('click', (e) => e.preventDefault())
  );

  /* Cutaway diagram: link service cards <-> numbered flags */
  const cards = document.querySelectorAll('.card[data-n]');
  const parts = document.querySelectorAll('.cut [data-n]');
  const setActive = (n, on) => {
    document.querySelectorAll(`.cut [data-n="${n}"]`).forEach((el) => el.classList.toggle('is-active', on));
    const card = document.querySelector(`.card[data-n="${n}"]`);
    if (card) card.classList.toggle('is-active', on);
  };
  cards.forEach((card) => {
    const n = card.dataset.n;
    card.addEventListener('mouseenter', () => setActive(n, true));
    card.addEventListener('mouseleave', () => setActive(n, false));
    card.addEventListener('focusin', () => setActive(n, true));
    card.addEventListener('focusout', () => setActive(n, false));
  });
  parts.forEach((el) => {
    const n = el.dataset.n;
    el.addEventListener('mouseenter', () => setActive(n, true));
    el.addEventListener('mouseleave', () => setActive(n, false));
    el.addEventListener('click', () => {
      const card = document.querySelector(`.card[data-n="${n}"]`);
      if (card) card.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  });

  /* Estimate forms: demo only, no network request */
  document.querySelectorAll('form.estimate').forEach((form) => {
    const done = form.querySelector('.estimate__done');
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!form.checkValidity()) {
        form.reportValidity();
        return;
      }
      const name = (form.elements.name.value || '').trim().split(' ')[0];
      done.textContent = `Thanks${name ? ', ' + name : ''}! We got your request and will call you back shortly. Need us sooner? Call (555) 010-0123.`;
      done.hidden = false;
      form.classList.add('is-sent');
    });
  });
})();
