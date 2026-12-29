import { Component, type ReactNode } from "react";
import { usePartIntents, useUi } from "../use-ui";
import { UP, type UiPartId } from "./part-ids";

/*
 * An error in one part of the page leaves the others standing (G-2190): React takes down everything up to the nearest
 * error boundary, and with none that was the whole UI. Every part stands in one here, all of them in `game-ui.tsx`.
 */

/** A part that failed is drawn again this many times in one game, `PART_RETRY_MS` apart: an error that stays would come back for good. */
export const PART_RETRIES = 3;
/** Long enough for what broke it to pass (the messages it failed on are gone by then), short enough to miss little of the HUD. */
export const PART_RETRY_MS = 1000;

interface BoundaryProps {
  readonly up: boolean;
  /** Another game is on its way: what failed in the last one gets its tries again. */
  readonly anew: boolean;
  /** The app closes what the player can no longer see. */
  readonly onFail: () => void;
  readonly instead?: ((error: unknown) => ReactNode) | undefined;
  readonly children: ReactNode;
}

interface BoundaryState {
  readonly failed: { readonly error: unknown } | null;
  /** Its tries are used up. */
  readonly over: boolean;
}

class Boundary extends Component<BoundaryProps, BoundaryState> {
  static getDerivedStateFromError(error: unknown): Partial<BoundaryState> {
    return { failed: { error } };
  }

  override state: BoundaryState = { failed: null, over: false };
  private retries = 0;
  private timer: ReturnType<typeof setTimeout> | undefined;
  /** Whether the window was up as it failed; undefined while the part stands. */
  private failedUp: boolean | undefined;

  private readonly redraw = (): void => {
    clearTimeout(this.timer);
    this.failedUp = undefined;
    this.setState({ failed: null, over: false });
  };

  override componentDidCatch(): void {
    const { up, onFail } = this.props;
    this.failedUp = up;
    try {
      onFail();
    } catch (error) {
      // Thrown from here it would take the page down after all.
      queueMicrotask(() => {
        throw error;
      });
    }
    // A window comes back as it closes, its keys with it, and each opening is a new try: the player's, so no loop.
    if (up) return;
    if (this.retries++ < PART_RETRIES) this.timer = setTimeout(this.redraw, PART_RETRY_MS);
    else this.setState({ over: true });
  }

  override componentDidUpdate(last: BoundaryProps): void {
    const { up, anew } = this.props;
    const another = anew && !last.anew;
    if (another) this.retries = 0;
    if (this.failedUp !== undefined && (another || up !== this.failedUp)) this.redraw();
  }

  override componentWillUnmount(): void {
    clearTimeout(this.timer);
  }

  override render(): ReactNode {
    const { failed, over } = this.state;
    const { children, instead } = this.props;
    if (!failed) return children;
    return over && children ? instead?.(failed.error) : null;
  }
}

/**
 * One part of the page: an error in it takes only it off the screen. A window that failed is closed as its own way out
 * closes it (`partFailed`), and drawn again when it is next opened; the rest is tried again a few times, then left
 * alone till another game. `instead`: what then stands in for a screen the player cannot leave without it.
 */
export const Part = ({ id, instead, children }: { id: UiPartId; instead?: (error: unknown) => ReactNode; children: ReactNode }) => {
  const up = useUi(UP[id]);
  // A new game and a load both go through the loading screen (ADR-0057).
  const anew = useUi((s) => s.screen === "loading");
  const { partFailed } = usePartIntents();
  return (
    <Boundary up={up} anew={anew} onFail={() => partFailed(id)} instead={instead}>
      {children}
    </Boundary>
  );
};
