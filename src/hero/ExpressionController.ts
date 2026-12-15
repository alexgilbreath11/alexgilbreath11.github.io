/** Where the portrait looks. Left and right are the viewer's left and right. */
export const GAZES = ['look-right', 'look-up-right', 'look-up', 'look-up-left', 'look-left', 'look-down-left', 'look-down', 'look-down-right'] as const;
export type Gaze = typeof GAZES[number];
export type Expression = 'idle' | Gaze | 'shocked';
export const EXPRESSIONS: Expression[] = ['idle', ...GAZES, 'shocked'];

export class ExpressionController {
  state: Expression = 'idle';
  manual: Expression | null = null;
  mouse = { x: 0, y: 0 };
  private lastChange = 0;
  update(x: number, y: number, overTitle: boolean, progress: number, dt: number, time: number): Expression {
    const damping = 1 - Math.exp(-12 * dt);
    this.mouse.x += (x - this.mouse.x) * damping;
    this.mouse.y += (y - this.mouse.y) * damping;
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
  /** Eight 45° sectors around the face, with a still zone in the middle. Both edges are sticky, so the gaze never flickers on a boundary. */
  private gaze(): Expression {
    const { x, y } = this.mouse, looking = GAZES.indexOf(this.state as Gaze);
    if (Math.hypot(x, y) < (looking < 0 ? .18 : .1)) return 'idle';
    const angle = (Math.atan2(y, x) / (Math.PI / 4) + 8) % 8;
    if (looking >= 0) {
      const off = Math.abs(((angle - looking + 12) % 8) - 4);
      if (off < .5 + .14) return this.state;
    }
    return GAZES[Math.round(angle) % 8];
  }
}
