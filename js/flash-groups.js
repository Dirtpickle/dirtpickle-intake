"use strict";

/* Flash groups: the sections you make (Cats, Skulls...). A design's group is stored in its `sheet` field.
   The saved list only holds the ORDER and empty groups; any group used by a design shows up even if it is not saved. No DOM. */
const FlashGroups = (() => {
  const DEFAULT = "Unsorted";
  const clean = text => String(text || "").replace(/\s+/g, " ").trim().slice(0, 40);
  const nameOf = f => clean(f.sheet) || DEFAULT;
  const saved = () => (FlashSettings.get().groups || []).map(clean).filter(Boolean);

  function list() {
    const used = [...new Set(Flash.list().map(nameOf))].sort((a, b) => a.localeCompare(b));
    return [...new Set([...saved(), ...used])];
  }
  const count = name => Flash.list().filter(f => nameOf(f) === name).length;
  /* Typing "cats" when "Cats" exists means the same group. */
  const resolve = text => { const n = clean(text); return list().find(g => g.toLowerCase() === n.toLowerCase()) || n || DEFAULT; };
  const store = async names => FlashSettings.save({ groups: [...new Set(names.map(clean).filter(n => n && n !== DEFAULT))] });

  async function add(name) {
    const n = clean(name);
    if (!n) throw new Error("Type a group name.");
    if (list().some(g => g.toLowerCase() === n.toLowerCase())) throw new Error("That group already exists.");
    await store([...list(), n]);
    return n;
  }
  async function rename(from, to) {
    const n = clean(to);
    if (!n) throw new Error("Type a group name.");
    if (n !== from && list().some(g => g.toLowerCase() === n.toLowerCase())) throw new Error("That group already exists.");
    for (const f of Flash.list().filter(x => nameOf(x) === from)) await DB.put({ ...DB.get(f.id), sheet: n });
    await store(list().map(g => g === from ? n : g));
  }
  /* Designs in a removed group go to Unsorted. */
  async function remove(name) {
    for (const f of Flash.list().filter(x => nameOf(x) === name)) await DB.put({ ...DB.get(f.id), sheet: DEFAULT });
    await store(list().filter(g => g !== name));
  }
  async function move(name, direction) {
    const all = list(), at = all.indexOf(name), to = at + direction;
    if (at < 0 || to < 0 || to >= all.length) return;
    [all[at], all[to]] = [all[to], all[at]];
    await store(all);
  }
  return { DEFAULT, clean, resolve, nameOf, list, count, add, rename, remove, move };
})();
