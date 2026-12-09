// Pumping estimator: tank size × people → years, read from the table rendered
// in the page (the no-JS fallback), so the numbers live in one place. Adding
// the year it was last pumped turns the interval into a due date.
const MAX = 12;

export function initCare() {
  const root = document.querySelector<HTMLElement>('[data-estimator]');
  if (!root) return;

  const tanks = [...root.querySelectorAll<HTMLInputElement>('input[name="tank"]')];
  const out = root.querySelector<HTMLOutputElement>('[data-people]')!;
  const dec = root.querySelector<HTMLButtonElement>('[data-dec]')!;
  const inc = root.querySelector<HTMLButtonElement>('[data-inc]')!;
  const years = root.querySelector<HTMLElement>('[data-years]')!;
  const unit = root.querySelector<HTMLElement>('[data-unit]')!;
  const fill = root.querySelector<HTMLElement>('[data-fill]')!;
  const mark = root.querySelector<HTMLElement>('[data-mark]')!;
  const ctx = root.querySelector<HTMLElement>('[data-ctx]')!;
  const last = root.querySelector<HTMLSelectElement>('[data-last]')!;
  const due = root.querySelector<HTMLElement>('[data-due]')!;
  const dueText = root.querySelector<HTMLElement>('[data-due-text]')!;
  const maxPeople = root.querySelectorAll('[data-row]:first-child [data-cell]').length || 9;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let people = Number(out.textContent) || 3;

  // The page is built ahead of time: rebuild the year list from today's date.
  const now = new Date();
  const year = now.getFullYear();
  const yearNow = year + now.getMonth() / 12;
  const span = last.options.length - 2;
  last.innerHTML = '<option value="">Not sure</option>';
  for (let i = 0; i < span; i++) last.add(new Option(String(year - i), String(year - i)));
  last.add(new Option(`Before ${year - span + 1}`, String(year - span)));

  // Short count from the old value to the new one, so the change is visible.
  let shown = Number(years.textContent) || 0;
  let raf = 0;
  const show = (value: number, months: boolean) => {
    cancelAnimationFrame(raf);
    const fmt = (v: number) => (months ? String(Math.round(v)) : v.toFixed(1));
    if (reduced) {
      years.textContent = fmt(value);
      shown = value;
      return;
    }
    const from = shown;
    const t0 = performance.now();
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / 380);
      const v = from + (value - from) * (1 - (1 - k) ** 3);
      years.textContent = fmt(v);
      if (k < 1) raf = requestAnimationFrame(step);
      else shown = value;
    };
    raf = requestAnimationFrame(step);
  };

  const render = () => {
    const tank = tanks.find((t) => t.checked)?.value ?? '1000';
    const cell = root.querySelector<HTMLElement>(`[data-cell="${tank}-${people}"]`);
    const y = Number(cell?.textContent ?? 0);
    const months = y < 1;
    const amount = months ? y * 12 : y;
    if (months !== (unit.textContent === 'months')) shown = amount; // no count across units
    out.textContent = String(people);
    dec.disabled = people <= 1;
    inc.disabled = people >= maxPeople;
    show(amount, months);
    unit.textContent = months ? 'months' : 'years';
    const pct = `${(Math.min(y, MAX) / MAX) * 100}%`;
    fill.style.width = pct;
    mark.style.left = pct;

    const gallons = Number(tank).toLocaleString('en-US');
    const who = people === 1 ? '1 person' : `${people} people`;
    const span = months ? `${Math.round(amount)} months` : `${y.toFixed(1)} years`;
    ctx.textContent = `${who} with a ${gallons} gallon tank fill it in about ${span}.`;

    if (!last.value) {
      due.dataset.state = 'unknown';
      dueText.textContent = 'Not sure? An inspection tells you.';
      return;
    }
    const dueAt = Number(last.value) + 0.5 + y; // last pumped: assume mid-year
    if (dueAt <= yearNow) {
      due.dataset.state = 'now';
      dueText.textContent = 'Due now';
    } else if (dueAt - yearNow < 1) {
      due.dataset.state = 'soon';
      dueText.textContent = 'Due within a year';
    } else {
      due.dataset.state = 'ok';
      dueText.textContent = `Around ${Math.round(dueAt)}`;
    }
  };

  tanks.forEach((t) => t.addEventListener('change', render));
  last.addEventListener('change', render);
  dec.addEventListener('click', () => {
    people = Math.max(1, people - 1);
    render();
  });
  inc.addEventListener('click', () => {
    people = Math.min(maxPeople, people + 1);
    render();
  });
  render();
}
