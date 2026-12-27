/** Tiny event bus between the pages and the animation layers. */
type Events = {
  /** Particle burst at a viewport point. */
  burst: { x: number; y: number; colors: string[]; count: number; power: number };
  /** Vision Board: a day gained a newly moved goal. */
  moved: { date: string; full: boolean };
  /** Something worth stopping for: fills the screen with one line. */
  hit: { title: string; line: string; color: string };
};
type Handler<K extends keyof Events> = (e: Events[K]) => void;
const handlers: { [K in keyof Events]: Set<Handler<K>> } = { burst: new Set(), moved: new Set(), hit: new Set() };

export function onFx<K extends keyof Events>(type: K, fn: Handler<K>): () => void {
  handlers[type].add(fn);
  return () => void handlers[type].delete(fn);
}
export function emitFx<K extends keyof Events>(type: K, e: Events[K]) {
  handlers[type].forEach((fn) => fn(e));
}
export function burstFrom(el: Element, colors: string[], count = 14, power = 1) {
  const r = el.getBoundingClientRect();
  emitFx("burst", { x: r.left + r.width / 2, y: r.top + r.height / 2, colors, count, power });
}
