"use strict";

/* Flash order. The list runs group by group (in your group order); a design's place inside its group is its `order`. */
const FlashOrder = (() => {
  const rank = f => Number.isFinite(f.order) ? f.order : Number.MAX_SAFE_INTEGER;
  const sorted = list => {
    const places = new Map(FlashGroups.list().map((name, i) => [name, i]));
    const place = f => places.get(FlashGroups.nameOf(f)) ?? places.size;
    return [...list].sort((a, b) => place(a) - place(b) || rank(a) - rank(b) || String(a.name || "").localeCompare(String(b.name || "")));
  };
  const nextOrder = () => Math.max(0, ...Flash.list().map(f => Number.isFinite(f.order) ? f.order : 0)) + 1;
  const locked = () => !!(DB.get("settings") || {}).flashPublishedAt;

  // Swap a design with its neighbour in the given (visible) list. Gives everything a fresh 1..n order first.
  async function move(id, direction, visible) {
    const all = sorted(Flash.list());
    for (let i = 0; i < all.length; i++) if (all[i].order !== i + 1) await DB.put({ ...DB.get(all[i].id), order: i + 1 });
    const ids = sorted(visible.map(f => DB.get(f.id))).map(f => f.id);
    const at = ids.indexOf(id), other = ids[at + direction];
    if (at < 0 || !other) return;
    const a = DB.get(id), b = DB.get(other);
    await DB.put({ ...a, order: b.order });
    await DB.put({ ...b, order: a.order });
  }

  return { sorted, nextOrder, locked, move };
})();
