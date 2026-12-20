# Alexander Gilbreath — interactive portrait

Phase 1: a photo portrait lit from behind, liquid particle wordmark, and reversible shocked
zoom directly into the interactive brain. Built with Vite, TypeScript, Three.js, GSAP ScrollTrigger, and Lenis.

```sh
npm install
npm run dev
```

Open the URL printed by Vite. Sweep the cursor through the name to scatter its
liquid particles; move away and they reform the lettering. The portrait follows
the cursor in eight directions, and looks straight ahead while the cursor is on the face. Scroll or click **Go into my brain**. Scroll back up
(or use **Back to the surface**) to restore the hero. The original portfolio is
preserved at `/portfolio.html`, including the brain, projects, résumé and links.

## Phones and iPads

The face, the eye and the keyboard follow a finger, and sideways drags turn the brain and the
spine. A quick, mostly vertical swipe moves one chapter: up goes deeper, down goes back. Slow or
curved drags never change chapter; the thresholds live in `src/hero/Swipe.ts`. Touch layout is in
`src/touch.css`, and `tests/touch.spec.ts` covers the gestures at phone and iPad sizes.

## Portrait assets

Eleven photos in `public/images/portrait` (and half-size copies in `small/` for phones):
`alex-idle`, eight `alex-look-*` directions, `alex-shocked`, and `alex-crossed` for a
cursor on the nose, mustache or lips. Left and right are the
viewer's. They are cut out, lined up on the shirt, and evened out in exposure; the
raised arm that held the phone is replaced by the mirrored sleeve of the other arm.
`look-down-left` and `crossed`
were taken closer up, so their heads are scaled and set on the body of `look-down`,
which also supplies the earlobes the earbuds were covering. The face itself is never retouched. If you replace a photo, keep the same framing and
update its entry in `FACES` (`src/hero/FallbackAssets.ts`), which says where the face
sits. The glow behind the figure and the light on its outline are drawn by
`src/hero/PortraitShader.ts`.

Open `/?debug=true` for expression previews, parallax, rim light, breathing and
zoom focal controls. Click the portrait at the initial scroll position to set its
zoom focal point, then copy the calibration JSON. Defaults live in `src/main.ts`.
Manual previews override gaze; scrolling into the portal still locks shock.

## Phase 2 integration

```ts
import { onPhaseTwoProgress } from './hero/ZoomPortal';
const unsubscribe = onPhaseTwoProgress((progress) => {
  // Drive your mounted organ scene with reversible progress from 0 to 1.
  organScene.setProgress(progress);
});
```

The callback runs every frame, including zero on reversal. `portal-enter` and
`phase-two-progress` window events also expose `{ progress }` for external scene
integration. The page is 600vh tall; `CHAPTERS` in `src/main.ts` sets where each
chapter starts. The final 15% of the portrait chapter maps to Phase 2 progress. The original interactive brain is mounted directly in the portal. Its rendering
pauses outside the portal; dragging and region selection work without navigation.

## Verification and deployment

```sh
npm run build
npx playwright install chromium
npm test
```

Tests cover gaze states, shock, portal entry/reversal, embedded brain selection,
liquid-letter scattering/reassembly, title placement, debug previews, mobile width,
reduced motion and WebGL errors. Production files go to `dist`. The Vite plugin
copies the existing brain/spine assets into the build. GitHub Pages builds with
`npm ci` and deploys `dist` on main. Nothing is published by local development.
Workspace autosave is set to one second in `.vscode/settings.json` for compatible
editors. Reduced-motion visitors get direct transitions with no parallax or jolt.

## Work in the brain

Picking a region opens its clubs and roles in a panel. Awards and certificates float in
boxes around the eye and open the same panel (`src/eye/EyeNotes.ts`); to add one, give a
project `region: null` and a `badge`.
The text lives in `src/brain/projects.ts`; `src/brain/WorkPanel.ts` displays it. The four
builds are on the spine page. `/#brain` and `/#eye` link straight to those chapters.

## Eye

Scrolling past the brain follows the optic nerve to a 3D eyeball that tracks the
cursor and looks around when the cursor rests. Hover its pupil to see the spine;
click to zoom through to the spine page. `/eye.html` shows it alone. See
`docs/eye-study.md`.

## Anatomy rendering

The brain uses grown cortical folds (`brain/cortex.js`), a separately foliated
cerebellum, and tissue shading. The spine uses shared regional geometry with
separate discs, atlas/axis detail, and sacral foramina. Both remain procedural
illustrations. See `docs/anatomy-rendering.md` for implementation and references.
