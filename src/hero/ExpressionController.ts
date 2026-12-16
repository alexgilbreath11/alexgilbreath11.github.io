/** Where the portrait looks. Left and right are the viewer's left and right. */
export const GAZES = ['look-right', 'look-up-right', 'look-up', 'look-up-left', 'look-left', 'look-down-left', 'look-down', 'look-down-right'] as const;
export type Gaze = typeof GAZES[number];
export type Expression = 'idle' | Gaze | 'shocked' | 'crossed';
export const EXPRESSIONS: Expression[] = ['idle', ...GAZES, 'shocked', 'crossed'];

/** The pointer as seen from the face: a direction reaching 1 at the window's edges, and how far out it is (1 is the outline of the head).
 *  `nose` is the same distance for the small patch from the nose down to the lips. */
export interface Look { x: number; y: number; reach: number; nose: number }

export class ExpressionController {
  state: Expression = 'idle';
  manual: Expression | null = null;
  mouse = { x: 0, y: 0 };
  private look: Look = { x: 0, y: 0, reach: 0, nose: 9 };
  private lastChange = 0;
  update(x: number, y: number, look: Look | null, overTitle: boolean, progress: number, dt: number, time: number): Expression {
    const damping = 1 - Math.exp(-12 * dt);
    this.mouse.x += (x - this.mouse.x) * damping;
    this.mouse.y += (y - this.mouse.y) * damping;
    for (const key of ['x', 'y', 'reach'] as const) this.look[key] += ((look?.[key] ?? 0) - this.look[key]) * damping;
    this.look.nose = look?.nose ?? 9;
    let next: Expression = 'idle';
    if (progress >= (this.state === 'shocked' ? .085 : .1)) next = 'shocked';
    else if (this.manual) next = this.manual;
    else if (overTitle) next = 'look-up';
    else next = this.gaze();
    if (next !== this.state && (next === 'shocked' || time - this.lastChange > .14)) {
      this.state = next; this.lastChange = time;
    }
    return this.state;
  }
  /** Looks straight ahead while the pointer is on the head, and into one of eight 45° sectors around it otherwise. Both edges are sticky, so the gaze never flickers on a boundary. */
  private gaze(): Expression {
    const { x, y, reach, nose } = this.look, looking = GAZES.indexOf(this.state as Gaze);
    // On the nose, the mustache or the lips there is only one way to look at it.
    if (nose < (this.state === 'crossed' ? 1.12 : 1)) return 'crossed';
    if (reach < (looking < 0 ? 1.1 : 1)) return 'idle';
    const angle = (Math.atan2(y, x) / (Math.PI / 4) + 8) % 8;
    if (looking >= 0) {
      const off = Math.abs(((angle - looking + 12) % 8) - 4);
      if (off < .5 + .14) return this.state;
    }
    return GAZES[Math.round(angle) % 8];
  }
}
