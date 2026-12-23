import { MemorySaveStore } from "@seki/persistence";

/** A store whose reads and writes wait, once `slow`, for `answer`. */
export class SlowStore extends MemorySaveStore {
  slow = false;
  private waiting: { readonly slot: string; readonly go: (broken: boolean) => void }[] = [];

  private async wait(slot: string): Promise<void> {
    if (!this.slow) return;
    await new Promise<void>((resolve, reject) => this.waiting.push({ slot, go: (broken) => (broken ? reject(new Error("no disk")) : resolve()) }));
  }
  override async get(slot: string) {
    await this.wait(slot);
    return super.get(slot);
  }
  override async put(slot: string, value: string) {
    await this.wait(slot);
    return super.put(slot, value);
  }
  /** What was asked of `slot` so far is answered, or fails; true when something was. */
  async answer(slot: string, broken = false): Promise<boolean> {
    const due = this.waiting.filter((w) => w.slot === slot);
    this.waiting = this.waiting.filter((w) => w.slot !== slot);
    for (const w of due) w.go(broken);
    await flush();
    return due.length > 0;
  }
}
const flush = () => new Promise((r) => setTimeout(r, 0));
