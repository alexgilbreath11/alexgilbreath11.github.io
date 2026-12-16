# Portrait source assets

The finished photos are in `portrait/`, with half-size copies for phones in
`portrait/small/`. See "Portrait assets" in the main README for how they were prepared.

| File | Pose | When it shows |
| --- | --- | --- |
| `alex-idle.webp` | Looking straight at the camera | Cursor on the face |
| `alex-look-left.webp` | Eyes and head turned to the viewer's left | Cursor left of the face |
| `alex-look-right.webp` | Turned to the viewer's right | Cursor right of the face |
| `alex-look-up.webp` | Looking straight up | Cursor above the face, or over the name |
| `alex-look-down.webp` | Looking straight down | Cursor below the face |
| `alex-look-up-left.webp` | Up and to the viewer's left | Cursor top left |
| `alex-look-up-right.webp` | Up and to the viewer's right | Cursor top right |
| `alex-look-down-left.webp` | Down and to the viewer's left | Cursor bottom left |
| `alex-look-down-right.webp` | Down and to the viewer's right | Cursor bottom right |
| `alex-crossed.webp` | Cross-eyed, looking at your own nose | Cursor on the nose, mustache or lips |
| `alex-shocked.webp` | Surprised: eyes wide, mouth open | The moment you scroll into the brain |

"Left" and "right" are the viewer's. For `alex-look-left.webp`, look toward the
left edge of the screen as someone watching you would see it. That is your own right.

## Shooting tips

- Keep the camera, distance, lighting and framing identical for every photo, so
  the poses cross-fade without the face jumping. A tripod and a mark on the floor help.
- Keep the head in the same spot each time, against a plain wall, so it cuts out cleanly.
- For diagonal poses, move your eyes first and turn your head only slightly.

## Partial sets

A missing diagonal borrows its nearest photo (for example, up-left uses up, then
left), and every other missing pose uses `alex-idle.webp`.

Use `?debug=true` to try each pose by hand and to set the zoom focal point.
