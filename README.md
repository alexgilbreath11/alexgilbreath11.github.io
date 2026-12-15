# Alexander Gilbreath — interactive portrait

Phase 1: a depth-shaded portrait, liquid particle wordmark, and reversible shocked
zoom directly into the interactive brain. Built with Vite, TypeScript, Three.js, GSAP ScrollTrigger, and Lenis.

```sh
npm install
npm run dev
```

Open the URL printed by Vite. Sweep the cursor through the name to scatter its
liquid particles; move away and they reform the lettering. The portrait follows
the cursor left and right. Scroll or click **Go into my brain**. Scroll back up
(or use **Back to the surface**) to restore the hero. The original portfolio is
preserved at `/portfolio.html`, including the brain, projects, résumé and links.

## Portrait assets

The current build uses procedural studio test silhouettes, not photos of Alex.
Put the six aligned PNGs described in `public/images/README.md` in that directory.
Each missing image gets a procedural fallback. Real expression photographs and a
matching depth map are needed for the intended photorealistic result.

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

Picking a region, or a highlight in the list, opens its clubs and roles in a panel.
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
