// A tiny deterministic random source for Sunpatch Garden: every day's weather,
// pest arrival and scene layout comes from one seed, so ?shot= scenes and
// ?seed= replays always show the same garden.
export function makeRng(seed) {
  let state = (seed >>> 0) || 1;
  return {
    /** Next float in [0, 1). */
    next() {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      return state / 4294967296;
    },
    /** Integer in [min, max] inclusive. */
    int(min, max) {
      return min + Math.floor(this.next() * (max - min + 1));
    },
    /** Pick one element of an array. */
    pick(items) {
      return items[Math.floor(this.next() * items.length)];
    },
    /** True with the given probability. */
    chance(p) {
      return this.next() < p;
    },
  };
}
