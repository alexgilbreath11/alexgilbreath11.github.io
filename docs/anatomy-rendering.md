# Brain and spine rendering

The brain and spine remain procedural portfolio illustrations, not scanned or
clinically validated anatomy. Their region selection, project navigation, and
rotation behavior are preserved.

## Brain

`brain/brain-stage.js` is shared by the original portfolio and the new forehead
portal. `brain/cortex.js` grows the cortical folds on an even triangle mesh, so gyri keep
a steady width, and holds the major fissures down while it does. The cerebellum has separate fine horizontal foliation and a midline
groove. Tissue shading adds shallow wrapped light, variable roughness, fine relief,
crease occlusion, and restrained wet highlights. These are visual approximations,
not a named cortical atlas.

The distinction between cerebral gyri/sulci, cerebellum and brainstem follows the
[NCBI Neuroscience overview of external brain anatomy](https://www.ncbi.nlm.nih.gov/books/NBK11138/).

## Spine

`spine/anatomy.js` holds sculpted vertebra, sacrum and baked-shadow meshes, packed as
text. `spine/Spine.dc.html` and `public/portfolio.html` each unpack and place them, so a
change to the placement code has to be made in both. The column uses 7 cervical, 12
thoracic and 5 lumbar vertebrae, separate discs, a sacrum and four coccygeal segments.
The bone texture is procedural. The picture in the eye's pupil,
`public/images/eye/spine-peek.webp`, is a render of this model: redo it if the model changes.

Regional distinctions and curvature were informed by
[OpenStax: The Vertebral Column](https://openstax.org/books/anatomy-and-physiology/pages/7-3-the-vertebral-column).
The small cervical foramen rims and surface vessels are illustrative details;
this model is not suitable for medical measurement.

Run `npm run build` and `npm test`. Anatomy browser checks cover the combined
portfolio, region selection, the standalone spine, mobile layout and shader errors.
Screenshots are written into the ignored `test-results` directory.

## Scroll sequence and neural reveal

The main page progresses from portrait → brain → optic nerve → eye. The eye shares the
brain's scene and camera; see `docs/eye-study.md`. Buttons support both directions.

`brain/neural-reveal.js` builds a deterministic illustrative network on the
cortical surface: cells and fibers are walked across the folds just above the tissue and
are depth-tested, so the network wraps the visible side of the brain rather than showing
through it. Cyan cell bodies, purple nuclei and travelling orange signals appear in a soft
circle around a moving pointer; the tissue only dims slightly beneath them.

`tests/neural.spec.ts` covers motion activation, still-cursor fade, the eye chapter,
gaze tracking and reverse navigation, including WebGL shader error checks.
