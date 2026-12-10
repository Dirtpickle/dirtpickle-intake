"use strict";

/* Tag tree: a general tag ("animal") can hold sub tags ("bird", "snail"). One level only.
   Saved as settings.flash.tagParents = { child: parent }. A design keeps its own tags; the parent is looked up. No DOM. */
const FlashTagTree = (() => {
  const map = () => FlashSettings.get().tagParents || {};
  const parentOf = t => map()[t] || "";
  const childrenOf = p => Object.keys(map()).filter(c => map()[c] === p).sort();
  const used = () => [...new Set(Flash.list().flatMap(f => f.tags || []))];
  const all = () => [...new Set([...used(), ...Object.keys(map()), ...Object.values(map())])].sort();
  const tops = () => all().filter(t => !parentOf(t));
  const topOf = t => parentOf(t) || t;
  /* A design matches a tag if it has it, or has any sub tag of it. */
  const matches = (f, tag) => !tag || (f.tags || []).some(t => t === tag || parentOf(t) === tag);
  const save = tagParents => FlashSettings.save({ tagParents });

  async function setParent(tag, parent) {
    const p = FlashTags.parse(parent)[0] || "", next = { ...map() };
    if (!p) delete next[tag];
    else {
      if (p === tag) throw new Error("A tag cannot go under itself.");
      if (parentOf(p)) throw new Error(`#${p} is already a sub tag. Pick a general tag.`);
      if (childrenOf(tag).length) throw new Error(`#${tag} already has sub tags. Move them first.`);
      next[tag] = p;
    }
    await save(next);
  }
  /* Keep the tree in step when a tag is renamed (to "" = deleted). */
  async function renamed(from, to) {
    const next = {};
    for (const [c, p] of Object.entries(map())) {
      const nc = c === from ? to : c, np = p === from ? to : p;
      if (nc && np && nc !== np) next[nc] = np;
    }
    await save(next);
  }
  return { parentOf, childrenOf, tops, all, topOf, matches, setParent, renamed };
})();
