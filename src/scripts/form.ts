// Estimate card (demo: nothing is sent).
// Step 1: service tile + how soon. "Right now" surfaces the phone number.
// Step 2: property address and an optional note.
// Step 3: name, phone, email (required only when it's the chosen way to reach
// you) and how to reach you. Success swaps the card for a receipt.
// Validation runs on blur, on Continue and on submit; focus goes to the first problem.

type Field = HTMLInputElement | HTMLTextAreaElement;

export function initForm() {
  const form = document.querySelector<HTMLFormElement>('[data-form]');
  const done = document.querySelector<HTMLElement>('[data-done]');
  if (!form || !done) return;

  const steps = [...form.querySelectorAll<HTMLElement>('[data-step]')];
  const total = steps.length;
  const stepLabel = form.querySelector<HTMLElement>('[data-step-label]')!;
  const bars = [...form.querySelectorAll<HTMLElement>('[data-bar]')];
  const urgent = form.querySelector<HTMLElement>('[data-urgent]')!;
  const needs = [...form.querySelectorAll<HTMLInputElement>('input[name="need"]')];
  const whens = [...form.querySelectorAll<HTMLInputElement>('input[name="when"]')];
  const contacts = [...form.querySelectorAll<HTMLInputElement>('input[name="contact"]')];
  const errNeed = form.querySelector<HTMLElement>('#e-need')!;
  const errWhen = form.querySelector<HTMLElement>('#e-when')!;
  const email = form.querySelector<HTMLInputElement>('#f-email')!;
  const emailOpt = form.querySelector<HTMLElement>('[data-email-opt]')!;
  const fields = [...form.querySelectorAll<Field>('.field input, .field textarea')];
  const fieldsIn = (n: number) => fields.filter((f) => steps[n - 1].contains(f));

  const picked = (group: HTMLInputElement[]) => group.find((r) => r.checked);
  let current = 1;

  const show = (n: number, focus = true) => {
    current = n;
    steps.forEach((s, i) => (s.hidden = i !== n - 1));
    stepLabel.textContent = `Step ${n} of ${total}`;
    bars.forEach((b, i) => b.classList.toggle('is-on', i < n));
    if (focus && n > 1) steps[n - 1].querySelector<HTMLElement>('[data-step-title]')?.focus();
  };
  show(1, false);

  needs.forEach((r) => r.addEventListener('change', () => (errNeed.hidden = true)));
  whens.forEach((r) =>
    r.addEventListener('change', () => {
      errWhen.hidden = true;
      urgent.hidden = r.value !== 'now';
    }),
  );

  // Email becomes required when it's how they want to hear back.
  contacts.forEach((r) =>
    r.addEventListener('change', () => {
      const need = picked(contacts)?.value === 'email';
      email.required = need;
      emailOpt.hidden = need;
      if (!need && email.value === '') {
        email.removeAttribute('aria-invalid');
        document.getElementById('e-email')!.hidden = true;
      }
    }),
  );

  const isValid = (input: Field) => {
    if (input.value.trim() === '') return !input.required;
    const minDigits = Number(input.dataset.minDigits ?? 0);
    return input.checkValidity() && input.value.replace(/\D/g, '').length >= minDigits;
  };

  const check = (input: Field) => {
    input.value = input.value.trimStart();
    const ok = isValid(input);
    const err = document.getElementById(input.getAttribute('aria-describedby') ?? '');
    input.setAttribute('aria-invalid', String(!ok));
    if (err) err.hidden = ok;
    return ok;
  };

  fields.forEach((f) => {
    f.addEventListener('blur', () => {
      if (f.value !== '') check(f);
    });
    f.addEventListener('input', () => {
      if (f.getAttribute('aria-invalid') === 'true') check(f);
    });
  });

  // Step 1 is valid when both choices are made; it also fills the summaries.
  const step1Ok = () => {
    const need = picked(needs);
    const when = picked(whens);
    errNeed.hidden = !!need;
    errWhen.hidden = !!when;
    if (!need) return needs[0].focus(), false;
    if (!when) return whens[0].focus(), false;
    form.querySelectorAll('[data-sum-need]').forEach((e) => (e.textContent = need.dataset.label ?? ''));
    form.querySelectorAll('[data-sum-when]').forEach((e) => (e.textContent = when.dataset.label ?? ''));
    form.querySelectorAll<HTMLElement>('[data-summary]').forEach((e) => (e.hidden = false));
    return true;
  };

  const stepOk = (n: number) => {
    if (n === 1) return step1Ok();
    const bad = fieldsIn(n).filter((f) => !check(f));
    if (bad.length) bad[0].focus();
    return bad.length === 0;
  };

  form.querySelectorAll('[data-next]').forEach((b) =>
    b.addEventListener('click', () => {
      if (stepOk(current)) show(current + 1);
    }),
  );
  form.querySelectorAll('[data-prev]').forEach((b) => b.addEventListener('click', () => show(current - 1)));
  form.querySelectorAll('[data-back]').forEach((b) =>
    b.addEventListener('click', () => {
      show(1);
      (picked(needs) ?? needs[0]).focus();
    }),
  );

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    // Find the first step with a problem, show it, then point at the problem.
    for (let n = 1; n <= total; n++) {
      const ok = n === 1 ? !!picked(needs) && !!picked(whens) : fieldsIn(n).every(isValid);
      if (ok) continue;
      show(n, false);
      stepOk(n);
      return;
    }
    step1Ok();

    const need = picked(needs)!;
    const when = picked(whens)!;
    const val = (n: string) => (form.elements.namedItem(n) as Field).value.trim();
    const set = (k: string, v: string) => {
      done.querySelector(`[data-r="${k}"]`)!.textContent = v;
      const wrap = done.querySelector<HTMLElement>(`[data-r-wrap="${k}"]`);
      if (wrap) wrap.hidden = v === '';
    };
    const first = titleCase(val('first'));
    set('need', need.dataset.label ?? '');
    set('when', when.dataset.label ?? '');
    set('address', `${val('street')}, ${titleCase(val('city'))} ${val('zip')}`);
    set('name', `${first} ${titleCase(val('last'))}`);
    set('phone', formatPhone(val('phone')));
    set('email', val('email'));
    const how = picked(contacts)?.value ?? 'call';
    set('contact', { call: 'Prefers a call', text: 'Prefers a text', email: 'Prefers email' }[how] ?? '');
    set('first-step', { call: 'We call you to talk it through', text: 'We text you to set a time', email: 'We email you to set a time' }[how] ?? '');
    set('note', val('note'));
    done.querySelector('[data-done-title]')!.textContent = `Thanks, ${first}.`;

    form.hidden = true;
    done.hidden = false;
    done.focus();
  });
}

const titleCase = (s: string) =>
  s.replace(/\s+/g, ' ').replace(/(^|[\s'-])(\p{Ll})/gu, (_, a: string, b: string) => a + b.toUpperCase());

// US numbers read as (555) 010-0123; anything else is shown as typed.
function formatPhone(raw: string) {
  const d = raw.replace(/\D/g, '');
  const plus = raw.trim().startsWith('+');
  const us = d.length === 11 && d.startsWith('1') ? d.slice(1) : !plus && d.length === 10 ? d : '';
  return us ? `(${us.slice(0, 3)}) ${us.slice(3, 6)}-${us.slice(6)}` : raw.trim();
}
