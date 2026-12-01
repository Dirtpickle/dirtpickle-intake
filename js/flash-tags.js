"use strict";

/* Flash tags: short lowercase labels ("floral", "skull") that visitors can filter the website by. No DOM. */
const FlashTags = (() => {
  const parse = text => [...new Set(String(text || "").split(/[,;]/).map(t => t.trim().toLowerCase().replace(/\s+/g, " ")).filter(Boolean))].slice(0, 12);
  const text = f => (f.tags || []).join(", ");
  const add = (f, more) => parse([...(f.tags || []), ...more].join(","));
  const remove = (f, gone) => (f.tags || []).filter(t => !gone.includes(t));
  return { parse, text, add, remove };
})();
