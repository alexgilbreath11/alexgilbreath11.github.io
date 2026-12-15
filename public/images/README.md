# Portrait source assets

Drop your photos in this folder with these exact names. Each one replaces a test
silhouette the next time the page loads.

| File | Pose | When it shows |
| --- | --- | --- |
| `alex-idle.png` | Looking straight at the camera | Cursor near the face |
| `alex-look-left.png` | Eyes and head turned to the viewer's left | Cursor left of the face |
| `alex-look-right.png` | Turned to the viewer's right | Cursor right of the face |
| `alex-look-up.png` | Looking straight up | Cursor above the face, or over the name |
| `alex-look-down.png` | Looking straight down | Cursor below the face |
| `alex-look-up-left.png` | Up and to the viewer's left | Cursor top left |
| `alex-look-up-right.png` | Up and to the viewer's right | Cursor top right |
| `alex-look-down-left.png` | Down and to the viewer's left | Cursor bottom left |
| `alex-look-down-right.png` | Down and to the viewer's right | Cursor bottom right |
| `alex-shocked.png` | Surprised: eyes wide, mouth open | The moment you scroll into the brain |
| `alex-depth.png` | Grayscale depth map (white near, black far) | Adds the subtle 3D parallax |

"Left" and "right" are the viewer's. For `alex-look-left.png`, look toward the
left edge of the screen as someone watching you would see it. That is your own right.

## Shooting tips

- Keep the camera, distance, lighting and framing identical for every photo, so
  the poses cross-fade without the face jumping. A tripod and a mark on the floor help.
- Use a 3:4 canvas, ideally 1536 × 2048, with the head in the same spot each time.
- A transparent background (PNG) looks best. Keep hair edges clean and unmatted.
- For diagonal poses, move your eyes first and turn your head only slightly.

## Partial sets

You can add photos a few at a time. A missing diagonal borrows its nearest photo
(for example, up-left uses up, then left), and every other missing pose uses
`alex-idle.png`. Only when no photos exist at all does the page draw test
silhouettes, which are not a likeness of you.

Use `?debug=true` to try each pose by hand and to set the zoom focal point
(default UV 0.5, 0.68, measured from the bottom left) against the real photo.
