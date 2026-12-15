You are a senior creative technologist specializing in Three.js, GLSL shaders, and luxury editorial WebGL portfolios (Awwwards Site of the Day caliber).

Build **Phase 1** of **Alex Gilbreath's** interactive portfolio using **Vite, TypeScript, Three.js, GSAP (`ScrollTrigger`), and `Lenis`**. Scope this build strictly to the **Interactive Portrait Hero, Particle-Chemistry Title, and Shocked Zoom Portal**—architected cleanly with an exported scroll hand-off hook so 3D organs (Brain → Eye → Spine → Heart) can plug in seamlessly in Phase 2.

First, inspect any existing files in this repository (`index.html`, assets, package config) so you preserve Alex's existing metadata or links where relevant.

### Visual North Star & Strict Anti-Patterns
- **Target Aesthetic:** Photorealistic dark studio editorial (`#050408` obsidian backdrop), tactile depth, subtle film grain, fluid micro-physics, and optical lensing—like Alex is physically present behind the glass of the screen.
- **DO NOT:**
  - Do NOT use flat CSS `rotateX/rotateY` card-tilt tricks for the portrait.
  - Do NOT hard-snap images in 1 frame (looks choppy and amateur).
  - Do NOT leave white/gray cutout halos around the portrait edges.
  - Do NOT add generic neon cyberpunk grids, heavy blur spam, or `// TODO` stubs.

---

### 1. Clean Modular Architecture
Create a strictly typed, modular file structure:
- `src/main.ts` — App bootstrap, `Lenis` + `GSAP ScrollTrigger` sync, normalized `scrollProgress` (`0.0` → `1.0`), and `?debug=true` calibration overlay.
- `src/hero/PortraitStage.ts` — Three.js scene, fullscreen WebGL renderer (capped at `devicePixelRatio <= 2`), dark studio atmosphere, subtle floating micro-dust, and post-processing (`EffectComposer` with subtle bloom + film grain/vignette).
- `src/hero/PortraitShader.ts` — Custom GLSL vertex & fragment shaders for photorealistic 2.5D depth parallax, dynamic cursor relighting, edge despill, breathing micro-motion, and smooth expression blending.
- `src/hero/ExpressionController.ts` — Stateful gaze/interaction state machine (`idle`, `look-left`, `look-right`, `look-up`, `react`, `shocked`) with damped smoothing and hysteresis so states never flicker at screen boundaries.
- `src/hero/ParticleTitle.ts` — High-DPI Canvas/WebGL **Particle Chemistry** typography rendering `"Scroll to explore Alex Gilbreath"` above the portrait.
- `src/hero/ZoomPortal.ts` — Scroll-driven dolly zoom into Alex's forehead/eyes with optical barrel warp, subtle camera tremor, and clean Phase 2 hand-off event (`onPortalEnter(progress)`).
- `src/hero/FallbackAssets.ts` — Generates clean procedural studio-silhouette test textures + a matching radial depth map automatically ONLY when real PNGs are missing in `/public/images/`, so the entire shader pipeline can be tested immediately.

---

### 2. Photorealistic "On-Screen" Portrait Shader (`PortraitShader.ts`)
Load transparent portrait layers + grayscale depth maps from `/public/images/`:
- `alex-idle.png` (default)
- `alex-look-left.png` & `alex-look-right.png` (follows cursor horizontally)
- `alex-look-up.png` (triggers when cursor interacts with the title text above him)
- `alex-shocked.png` (triggers as scroll zoom engages)
- `alex-depth.png` (grayscale depth map matching the framing; white = closest to camera, black = furthest)

Implement these exact realism techniques in GLSL:
1. **2.5D Depth-Map Parallax:** Displace UVs using `(depth - 0.5) * uMouse * uParallaxStrength` with soft edge-clamping so Alex's face, nose, and shoulders shift with genuine 3D volume as the user moves their cursor.
2. **Dynamic Studio Relighting (Fake Normals from Depth):** Compute approximate surface normals directly from `alex-depth.png` using central-difference sampling in the fragment shader. Cast a subtle, realistic interactive **cursor-driven rim light & soft key highlight** across his face and shoulders so lighting responds physically to mouse movement.
3. **Optical Edge Integration (Zero Cutout Halo):** Use premultiplied alpha blending plus a subtle dark studio ambient edge-wrap on semi-transparent fringe pixels (`alpha` between `0.05` and `0.85`) so hair and clothing blend naturally into the `#050408` void.
4. **Subtle Living Motion:** Add gentle, low-amplitude sinusoidal breathing deformation localized to the lower torso UV band (`vUv.y < 0.45`) and subtle organic micro-sway so he feels alive even when the cursor is idle.
5. **Seamless State Blending:** Pass `uTextureCurrent`, `uTextureNext`, and `uBlend` (`0.0` → `1.0`) into the shader with a fast, smooth cubic-out blend (~140ms) plus subtle UV micro-warp during swaps so expression changes feel fluid rather than jerky.

---

### 3. Particle Chemistry Hero Title (`ParticleTitle.ts`)
Render **`Scroll to explore Alex Gilbreath`** above the portrait:
- Sample the clean editorial typography into ~600–900 glowing micro-particles with spring-physics anchors.
- Draw faint, distance-weighted **molecular/chemical bond lines** between nearby particles (`opacity` fades smoothly with distance), with occasional gentle covalent pulse glows traveling across the words.
- **Liquid-like Cursor Interaction:** Moving the mouse near the text applies a smooth fluid curl/repulsion impulse with viscous damping so letters ripple like liquid mercury/chemistry before snapping cleanly back into place.
- **Scroll Dispersion:** Between `scrollProgress 0.02` and `0.18`, progressively break the molecular bonds and accelerate particles radially outward toward the camera in 3D space as if flying past the viewer.

---

### 4. The Shocked Zoom Portal (`ZoomPortal.ts`)
Drive the transition purely from smoothed `scrollProgress` (`0.0` → `1.0` across a `220vh` Phase 1 scroll container) so scrolling up or down reverses seamlessly:
- `0.00` → `0.10`: Normal interactive hero; portrait reacts to cursor, particle title floats above.
- `0.10` → `0.25`: Title bonds shatter and drift outward; `ExpressionController` locks into `alex-shocked.png` with a subtle micro-jolt.
- `0.25` → `0.85`: Camera smoothly zooms toward `uZoomFocalPoint` (defaulting to the forehead/bridge of nose `[0.5, 0.62]`, configurable in debug mode). Gradually introduce subtle optical radial blur, slight chromatic split at the frame edges, and progressive opacity dissolve so the viewer glides straight *into* his mind.
- `0.85` → `1.00`: Clean atmospheric void state with a subtle placeholder `"Phase 2 Mount: 3D Brain Entry"` debug indicator (visible only in `?debug=true`) and an exported `onPhaseTwoProgress(p)` callback.

---

### 5. Calibration Mode (`?debug=true`) & Verification
- When `?debug=true` is in the URL, mount a minimal floating control panel (no heavy UI library needed) allowing live tweaking and JSON copy of:
  - `parallaxStrength`, `rimLightIntensity`, `breathingAmplitude`
  - `zoomFocalPoint (x, y)` (click directly on the portrait to set where the camera zooms in)
  - Manual buttons to preview each expression state (`idle`, `look-left`, `look-right`, `look-up`, `shocked`)
- **Before finishing, verify:**
  1. `npm run build` succeeds with zero TypeScript errors.
  2. Resize handling keeps aspect ratio intact on desktop and mobile without stretching the portrait.
  3. Scrolling down and back up to `0.0` cleanly restores the idle portrait and reassembles the particle-chemistry text without stuck states.

Generate all files completely and cleanly so `npm install && npm run dev` works immediately.