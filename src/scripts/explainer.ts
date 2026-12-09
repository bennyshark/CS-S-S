// "How it works" explainer: the part rail (tabs), the pins in the 3D view and
// any [data-show-part] link select the same part. The three.js scene is
// imported only when the section comes near the viewport.
import type { PartId, SepticScene } from './septic-scene';

export function initExplainer() {
  const root = document.querySelector<HTMLElement>('[data-explainer]');
  if (!root) return;

  const stage = root.querySelector<HTMLElement>('[data-stage]')!;
  const host = root.querySelector<HTMLElement>('[data-scene-host]')!;
  const canvas = root.querySelector<HTMLCanvasElement>('[data-scene]')!;
  const tablist = root.querySelector<HTMLElement>('[data-tablist]')!;
  const tabs = [...root.querySelectorAll<HTMLButtonElement>('[role="tab"]')];
  const pins = [...root.querySelectorAll<HTMLButtonElement>('[data-pin]')];
  const panels = [...root.querySelectorAll<HTMLElement>('[data-panel]')];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let scene: SepticScene | null = null;

  const select = (part: PartId, focusTab = false) => {
    stage.dataset.active = part;
    for (const t of tabs) {
      const on = t.dataset.part === part;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      if (!on) continue;
      if (focusTab) t.focus({ preventScroll: true });
      // Keep the chosen tab in view on a scrolling rail without moving the page.
      if (tablist.scrollWidth > tablist.clientWidth) {
        tablist.scrollTo({ left: t.offsetLeft - tablist.clientWidth / 2 + t.offsetWidth / 2, behavior: reduced ? 'auto' : 'smooth' });
      }
    }
    for (const p of pins) p.classList.toggle('is-active', p.dataset.pin === part);
    for (const p of panels) p.classList.toggle('is-active', p.dataset.panel === part);
    scene?.select(part);
  };

  tabs.forEach((t) => t.addEventListener('click', () => select(t.dataset.part as PartId)));

  tablist.addEventListener('keydown', (e) => {
    const i = tabs.indexOf(document.activeElement as HTMLButtonElement);
    if (i < 0) return;
    const keys: Record<string, number> = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 };
    if (!(e.key in keys)) return;
    e.preventDefault();
    select(tabs[(keys[e.key] + tabs.length) % tabs.length].dataset.part as PartId, true);
  });

  // Pins: clicking the active one goes back to the whole system.
  pins.forEach((p) =>
    p.addEventListener('click', () => select(stage.dataset.active === p.dataset.pin ? 'system' : (p.dataset.pin as PartId))),
  );

  document.querySelectorAll<HTMLElement>('[data-show-part]').forEach((a) =>
    a.addEventListener('click', () => select(a.dataset.showPart as PartId)),
  );

  // Lazy 3D: load when within ~800px, only if WebGL is available.
  const hasWebGL = (() => {
    try {
      const c = document.createElement('canvas');
      return !!(c.getContext('webgl2') || c.getContext('webgl'));
    } catch {
      return false;
    }
  })();
  if (!hasWebGL || !('IntersectionObserver' in window)) return;

  const io = new IntersectionObserver(
    async ([entry]) => {
      if (!entry.isIntersecting) return;
      io.disconnect();
      try {
        const { createSepticScene } = await import('./septic-scene');
        scene = createSepticScene(host, canvas, { reducedMotion: reduced });
        (host as HTMLElement & { __scene?: SepticScene }).__scene = scene;
        const current = stage.dataset.active as PartId;
        if (current && current !== 'system') scene.select(current);
      } catch (err) {
        // The poster image stays in place.
        console.warn('3D view unavailable', err);
      }
    },
    { rootMargin: '800px 0px' },
  );
  io.observe(host);
}
