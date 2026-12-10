"use strict";

/* Flash tags: short lowercase labels ("floral", "skull") that visitors can filter the website by. No DOM. */
const FlashTags = (() => {
  const parse = text => [...new Set(String(text || "").split(/[,;]/).map(t => t.trim().toLowerCase().replace(/\s+/g, " ")).filter(Boolean))].slice(0, 12);
  const text = f => (f.tags || []).join(", ");
  const add = (f, more) => parse([...(f.tags || []), ...more].join(","));
  const remove = (f, gone) => (f.tags || []).filter(t => !gone.includes(t));
  /* Rename a tag (or drop it when `to` is empty); renaming onto an existing tag merges them. */
  const rename = (f, from, to) => parse((f.tags || []).map(t => t === from ? to : t).join(","));
  return { parse, text, add, remove, rename };
})();
