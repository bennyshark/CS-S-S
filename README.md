# CS Septic & Services: homepage

A one-page homepage for a South Carolina septic company, built with Astro (static output, no UI framework).

## Run it

```sh
npm install
npm run dev        # http://localhost:4321
npm run build      # static site in dist/
npm run preview    # serve the built site
```

To deploy on Cloudflare Pages, use the build command `npm run build` with output directory `dist`.

## How it's put together

Page order:
1. Header: the logo, centered section links, and a call button.
   - It's transparent over the hero and turns solid once the page scrolls.
   - It hides while you scroll down and comes back on any scroll up (or keyboard focus).
   - On phones the header call button is a round phone icon (the hero's call button carries the number).
   - Section links land with the section flush to the top of the window.
   - There is no separate mobile call bar.
2. Full-screen hero over a septic install photo (tanks and risers in red clay).
   - The headline is "Septic repair and new systems for South Carolina homes." On load it settles in as one block (fade, slight rise, blur clearing) once the fonts are ready, then the copy, form and facts follow.
   - Then the call button, the Google rating, a three-step estimate card and a three-part facts bar.
   - Everything enters in a short staggered sequence on load.
3. Services: on desktop, six numbered rows beside one large photo that follows the row you point at, with that service's warning signs on it. Below 1024px each row shows its own photo and signs.
4. How your septic system works:
   - The 3D cutaway sits unframed on the moss ground, over a faint site-plan grid, with its own shadow. The camera eases in on first view.
   - Below it, a frosted console: a row of the six parts, then the chosen part's name, what it does and a call button on one line.
5. What happens when you call: four connected steps (the line draws in), then a "Ready when you are" call strip. Beside them, a photo with the Google rating card (`#reviews`).
6. How often should you pump? The pumping estimator, with tank size, people, and a custom "Last pumped" year picker that gives a due date.
7. Questions: the heading on the left; numbered questions with an icon each on the right. Only one is open at a time; the closing and opening answers slide together, so the list doesn't jump.
8. Closing: the call band with the South Carolina map, then the footer (soil-strata edge, contour lines, large wordmark).

Design rules (palette "Lowcountry earth"):
- One oak accent, with clay only for small details: numbers, indices, status dots.
- Each fact is said once, in the place it's most useful.
- Adjacent sections never share a ground: photo, warm ivory, a clear light-to-stone gradient (3D), warm ivory, paper, pale mist (FAQ), oak, ink.
- Textures all come from the ground, at very low contrast:
  - soil grain and survey contours (Services);
  - a site-plan grid (3D);
  - soil strata (estimator);
  - vertical guides (process, FAQ);
  - contours (call band and footer).
- `src/components/Contours.astro` generates the contour lines; `.tex-grain`, `.tex-strata` and `.guides` are in `base.css`.
- Motion respects reduced motion: hero entrance, staggered lists, photo unmasking, the process line drawing in, and the 3D camera intro. With no JS, everything is visible.

- `src/data/site.ts`: phone number, rating and service area. Every repeated fact comes from here.
- `src/scripts/form.ts`: the estimate card. Three steps, following what US home-service estimate forms usually ask:
  1. Service and how soon. "Right now" shows the call shortcut.
  2. Property: street, city, ZIP, and an optional note.
  3. Contact: first and last name, phone, email, and Call, Text or Email. Email is required only when Email is chosen.

  It also has Back and Edit, validation per step, and a three-row summary when sent.
- `src/data/pumping.ts` with `src/scripts/estimator.ts`: the pumping estimator. Its table comes from Ohio State University Extension fact sheet AEX-740 (Mancl & Slater), Table 1 in full: 500 to 2,500 gallon tanks and 1 to 9 people.
- `src/components/ScMap.astro`: the South Carolina outline, generated once by `tools/sc-outline.mjs` from Census-derived public-domain state boundaries.
- `src/data/services.ts`: the six services, plus the explainer content for each part of the system (what it does and its warning signs).
- `src/data/credits.ts`: photo credits. They are not shown on the page (client's choice). Four photos are CC BY or CC BY-SA, which require attribution: show these credits or swap those photos before going live.
- `src/scripts/septic-scene.ts`: the three.js cutaway of a yard and its septic system. It is sectioned at the front face, with water moving through the pipes.
  - Selecting a part glides the camera to it and highlights it.
  - It renders only while on screen, and not at all in a loop under reduced motion.
- `src/scripts/explainer.ts`: the keypad (an ARIA tab list) and the pins select a part.
- `src/scripts/picker.ts`: turns a native `<select>` into a custom grid listbox with keyboard support. The select stays as the source of truth and as the no-JS fallback. It imports the 3D scene only when the section is about 800px away, so three.js (about 147KB gzipped) never affects first load.
- `src/assets/explainer-poster.png`: a still render of the 3D view. It shows before WebGL is ready, without JS and without WebGL. Regenerate it after changing the scene or the stage size with `node tools/render-poster.mjs` while `npm run preview` is running.
- `src/scripts/reveal.ts`: one-time fade-ups. There is no scroll-linked animation. Reduced motion and no-JS show everything as-is.
- `tools/`: `fetch-photos.sh` downloads the original photos, and `grade.py` crops them and gives them one colour grade. Neither ships with the site.
- `_archive/v1/`: the first static version, kept for reference and not built.

## Placeholders to confirm with the client


- Phone `(555) 010-0123` is fake, from the brief.
- Rating "5.0 · 120+ Google reviews" is a placeholder. The "Read our reviews on Google" link goes nowhere. No review quotes are shown, on purpose. Add real ones from the client's profile.
- Wording to confirm:
  - "Free" estimate, "fast response", "a real person answers", "crews who know our soil";
  - "You get a clear price before any work starts";
  - "No obligation".
- The "What happens next" steps on the form receipt and the "Right now" advice ("stop using water and call now") are generic advice. Have the client confirm them.
- Service area is set to "South Carolina". Confirm the counties.
- "Licensed and insured" is from the brief. Add the licence number if the client wants it shown.
- The estimate form is a demo and sends nothing.
- The photos are Pexels, Wikimedia Commons and Flickr images (see `src/data/credits.ts`). They show examples of septic work, not this company's jobs. The hero uses the CC BY-SA "New systems" install photo, mirrored. Replace them with the client's own photos when available.
- The explainer text describes generic septic symptoms. Have the client read it.

The logo files in `src/assets/logo/` are cropped copies of the supplied logos with the baked-in phone number removed. Don't swap them back to the originals.
