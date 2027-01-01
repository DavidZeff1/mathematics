// Chooses how hard the next practice question should be. Pure, so it can be tested.
// Two unaided answers in a row raise the level; after that each further one does.
// Needing the full working lowers it. A wrong try holds it steady.
export function adaptive({ levels, cap = 10, mastery = 2, start = 1 }) {
  let level = start, run = 0, asked = 0, top = 0;
  return {
    get level() { return level; },
    get asked() { return asked; },
    get mastered() { return top >= mastery; },
    get done() { return top >= mastery || asked >= cap; },
    /** 0..1, for the rising pigment */
    get progress() { return Math.min(1, Math.max(asked / cap, (level - 1 + Math.min(top, mastery)) / (levels - 1 + mastery))); },
    record({ unaided = false, shown = false }) {
      asked++;
      if (unaided) {
        run++;
        if (level === levels) top++;
        else if (run >= 2) level++;
      } else {
        run = 0;
        if (shown) level = Math.max(1, level - 1);
      }
    },
  };
}
