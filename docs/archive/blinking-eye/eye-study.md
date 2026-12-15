# Brown eye study

Open `/eye.html`. The default presentation is only the full eye in darkness, with
one discreet back arrow. Move anywhere on the page to guide the gaze. Click, tap,
or press Space / B to blink. Automatic blinks occur at varied intervals. Reduced
motion disables automatic blinking and idle micro-movements; deliberate gaze and
manual blinks remain available. `?debug=true` exposes calibration controls.

## Rendering model

This is a photographic 2.5D WebGL composite, not a fully reconstructed 3D eyeball.
It uses three generated 1536×1024 photographic plates, a separately moving iris,
a stationary sclera/eyelid aperture, iris foreshortening, radial pupil deformation,
corneal reflection, eyelid occlusion, and asymmetric closing/reopening timing.
The iris's occluded upper rim is reconstructed from lower-iris tissue; this is a
visual approximation, not an anatomically scanned model. The image assets are
AI-generated from the supplied references, not a photograph of the user.

## Refinement passes

1. High-detail open-eye and matching closed-eye photographs; dark edge integration.
2. Cursor tracking and asymmetric blinking; desktop/mobile browser inspection.
3. Independent iris and sclera plate, replacing the initial aperture deformation
   after inspection revealed eyelid stretching at large gaze angles.

Source files: `src/eye/EyeStage.ts`, `EyeShader.ts`, `EyeDynamics.ts`, `main.ts`.
Assets: `public/images/eye/brown-eye-open.png`, `brown-eye-closed.png`,
`brown-eye-sclera.png`. Generated using the built-in image_gen tool.

## Generation prompts

### Open eye

Use case: photorealistic-natural. Asset type: high-resolution photographic texture for a WebGL interactive eye webpage. The two attached eye photographs are reference images for anatomical realism and brown iris microstructure, not edit targets. Create ONE extraordinarily photorealistic horizontal macro photograph of ONE complete open human brown eye, looking directly straight at the lens. Landscape 1536x1024 or larger, 3:2 ratio. Include the whole almond-shaped eye opening, BOTH eye corners, full upper and lower eyelids with natural individual eyelashes, tear duct at viewer's left, realistic warm medium-tan skin, fine peach fuzz, pores, tiny wrinkles, moist tear meniscus. No eyebrow dominating the crop. Eye centered precisely: iris/pupil center at image x=50%, y=50%; visible eye opening goes from approximately x=16% to x=84%, top y=32%, bottom y=69%; iris diameter approximately 34% of image HEIGHT (about 23% of width). The iris is rich brown with amber/golden radial fibers, branching crypts, irregular collarette, dark limbal ring, tiny pigment freckles, a perfectly dark round pupil with realistic edge. Cornea optically clear and wet with a restrained softbox reflection high on the left of the pupil, no giant glare washing out texture. Real off-white sclera with very subtle red capillaries, soft natural shadow beneath upper lid. Macro lens photography, exceptional iris and skin sharpness, natural slight depth of field on outer skin. Soft warm studio light. No text, no typography, no frame, no multiple eyes, no diagrams, no artificial illustration, no CGI/plastic look, no beauty retouching. This must look like a real high-end clinical macro eye photograph and preserve natural asymmetry.

### Closed eye

Use case: precise-object-edit. Asset type: closed-eye animation endpoint for a photographic WebGL eye. EDIT the supplied macro eye photo. Change ONLY the eye opening: gently close the SAME eye naturally, upper eyelid descending to meet lower eyelid, with realistic closed upper lid skin and the same individual eyelashes resting at the closed seam. Preserve exact framing, camera, image dimensions 1536x1024, location of both corners, skin color, light direction, all outer skin pores/creases, and focus. Preserve the same person and all skin outside the immediate opening. Eye must be completely closed, no iris or sclera showing. Closure seam runs naturally between the existing left tear duct and right corner, gently curved around y=62% at center. This is one single photograph, not a grid or animation strip. Photorealism indistinguishable from a real macro photograph. No text, diagrams, makeup, extra eyes, or compositional changes.

### Sclera plate

Use case: precise-object-edit. Asset type: hidden background plate for a layered animated eye, not a finished portrait. Edit ONLY the round brown iris and black pupil region of the attached eye photograph: replace that entire round region with a continuous realistic off-white sclera (eye white) matching the surrounding original sclera, with delicate sparse red capillaries and the same upper-eyelid shadow. There must be NO brown iris, NO black pupil, NO residual dark iris ring in the resulting eye opening; the entire eye globe visible between the lids is smoothly continuous natural off-white tissue. Preserve EXACTLY the outer eyelids, lashes, tear duct, corners, skin texture, skin color, highlights on the tear line, lighting, framing, canvas dimensions 1536x1024 and orientation of the supplied image. Do not open the eyelid wider or move the opening. The eye stays open. This is a technical compositing plate; an animated iris will be added on top later. Do not add text or any other content.
