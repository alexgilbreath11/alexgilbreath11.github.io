# Eye study

The eye is a lidless, procedural 3D eyeball. It ends the home page's scroll sequence
and also has its own page at `/eye.html`. It follows the pointer; after 4 seconds of
stillness it looks around by itself, with quick glances and an occasional slow roll.
A press tightens the pupil. Reduced motion turns off the idle looking.

Hovering the pupil stops the eye, widens the pupil and shows the spine inside it
(`public/images/eye/spine-peek.webp`, a render of the site's own spine). Clicking the
pupil, or pressing Enter on the eye, flies the camera in through the pupil and opens
`/spine/Spine.dc.html`, which fades in from the same dark. `src/eye/PupilPortal.ts`
handles this; the brain-stage canvas draws from the page's ticker, so the camera and
scroll position stay in step.

## Anatomy

- `src/eye/Eyeball.ts`: sclera, clear cornea, recessed iris, lens, ciliary ring,
  retina, and four rectus muscles. The muscles are re-laid over the globe each frame,
  so they wind and unwind as it turns. A clipping plane opens the cross-section.
- `src/eye/EyeTextures.ts`: painted sclera, retina, muscle and nerve maps.
- `src/eye/EyeDynamics.ts`: pointer tracking, idle glances and pupil response.
- `src/eye/OpticPathway.ts`: optic nerve, lighting and the brain-to-eye camera move.
- `src/eye/EyeStage.ts`, `main.ts`: the standalone page.

This is an illustration, not a clinical model.

## Brain to eye

The eye and nerve are guests in the brain's own Three.js scene (`host()` in
`brain/brain-stage.js`), so one camera travels between them. Scroll drives a
reversible `journey` value from 0 to 1: pull back from the brain, nerve grows, eye
swells from its tip, cross-section, globe closes, camera swings to the front, muscles
attach. `CHAPTERS` in `src/main.ts` sets the scroll ranges; a critically damped spring
smooths the flight. Reduced motion replaces it with a dip to dark. `/eye.html?debug=true` has a slider for the move.

## Do not use canvas filters here

An early version set `context.filter = 'blur(3px)'` and then drew about 3,000 strokes
on a 4096x2048 canvas. Each filtered stroke can allocate a layer the size of the
canvas, roughly 100 GB in total, and it exhausted system memory. Softness now comes
from scaling up a small layer. `tests/eye.spec.ts` guards against a regression.

## Assets and the earlier version

`public/images/eye/iris-brown.webp` is the iris of `brown-eye-open.png`, unwrapped to
a polar strip with the lash-covered top rebuilt from the lower half. The site no
longer loads the three `brown-eye-*.png` plates. The blinking photographic version is
kept in `docs/archive/blinking-eye/`. The plates are AI-generated, not a photograph of
the user; their prompts follow.

## Generation prompts

### Open eye

Use case: photorealistic-natural. Asset type: high-resolution photographic texture for a WebGL interactive eye webpage. The two attached eye photographs are reference images for anatomical realism and brown iris microstructure, not edit targets. Create ONE extraordinarily photorealistic horizontal macro photograph of ONE complete open human brown eye, looking directly straight at the lens. Landscape 1536x1024 or larger, 3:2 ratio. Include the whole almond-shaped eye opening, BOTH eye corners, full upper and lower eyelids with natural individual eyelashes, tear duct at viewer's left, realistic warm medium-tan skin, fine peach fuzz, pores, tiny wrinkles, moist tear meniscus. No eyebrow dominating the crop. Eye centered precisely: iris/pupil center at image x=50%, y=50%; visible eye opening goes from approximately x=16% to x=84%, top y=32%, bottom y=69%; iris diameter approximately 34% of image HEIGHT (about 23% of width). The iris is rich brown with amber/golden radial fibers, branching crypts, irregular collarette, dark limbal ring, tiny pigment freckles, a perfectly dark round pupil with realistic edge. Cornea optically clear and wet with a restrained softbox reflection high on the left of the pupil, no giant glare washing out texture. Real off-white sclera with very subtle red capillaries, soft natural shadow beneath upper lid. Macro lens photography, exceptional iris and skin sharpness, natural slight depth of field on outer skin. Soft warm studio light. No text, no typography, no frame, no multiple eyes, no diagrams, no artificial illustration, no CGI/plastic look, no beauty retouching. This must look like a real high-end clinical macro eye photograph and preserve natural asymmetry.

### Closed eye

Use case: precise-object-edit. Asset type: closed-eye animation endpoint for a photographic WebGL eye. EDIT the supplied macro eye photo. Change ONLY the eye opening: gently close the SAME eye naturally, upper eyelid descending to meet lower eyelid, with realistic closed upper lid skin and the same individual eyelashes resting at the closed seam. Preserve exact framing, camera, image dimensions 1536x1024, location of both corners, skin color, light direction, all outer skin pores/creases, and focus. Preserve the same person and all skin outside the immediate opening. Eye must be completely closed, no iris or sclera showing. Closure seam runs naturally between the existing left tear duct and right corner, gently curved around y=62% at center. This is one single photograph, not a grid or animation strip. Photorealism indistinguishable from a real macro photograph. No text, diagrams, makeup, extra eyes, or compositional changes.

### Sclera plate

Use case: precise-object-edit. Asset type: hidden background plate for a layered animated eye, not a finished portrait. Edit ONLY the round brown iris and black pupil region of the attached eye photograph: replace that entire round region with a continuous realistic off-white sclera (eye white) matching the surrounding original sclera, with delicate sparse red capillaries and the same upper-eyelid shadow. There must be NO brown iris, NO black pupil, NO residual dark iris ring in the resulting eye opening; the entire eye globe visible between the lids is smoothly continuous natural off-white tissue. Preserve EXACTLY the outer eyelids, lashes, tear duct, corners, skin texture, skin color, highlights on the tear line, lighting, framing, canvas dimensions 1536x1024 and orientation of the supplied image. Do not open the eyelid wider or move the opening. The eye stays open. This is a technical compositing plate; an animated iris will be added on top later. Do not add text or any other content.
