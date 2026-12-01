"use strict";

/* Properties panel: edit the one selected design right on the Flash list. Saves as each field changes. */
const FlashPanel = (() => {
  const F = (k, label, value, attrs = "") => `<div class="fp-field"><label for="fp_${k}">${label}</label><input id="fp_${k}" value="${esc(value)}" ${attrs}></div>`;
  const select = (k, label, options, current) => `<div class="fp-field"><label for="fp_${k}">${label}</label><select id="fp_${k}">${options.map(([v, l]) => `<option value="${esc(v)}" ${v === current ? "selected" : ""}>${esc(l)}</option>`).join("")}</select></div>`;

  function html(f) {
    const limited = f.kind === "limited", one = f.kind === "one-off";
    return `<div class="flash-panel" data-panel="${esc(f.id)}"><div class="fp-head"><strong>${esc(f.code)}</strong><span class="mute">Changes save as you go</span></div><div id="fpErr"></div><div class="fp-grid">
      ${F("code", "Code", f.code, 'autocapitalize="characters"')}${F("name", "Name", f.name || "")}${F("price", "Price", f.price || "", 'inputmode="decimal"')}
      ${select("kind", "Type", Flash.KINDS.map(k => [k, Flash.kindLabel(k)]), f.kind)}
      ${limited ? F("quantity", "Quantity", f.quantity || 1, 'type="number" min="1" step="1"') : ""}
      ${one ? select("status", "Status", Flash.STATUSES.map(s => [s, s]), f.status) : ""}
      ${F("tags", "Tags (comma separated)", FlashTags.text(f))}${F("sheet", "Sheet", f.sheet || "")}${F("notes", "Notes", f.notes || "")}
      <div class="fp-field"><label for="fp_picture">Replace picture</label><input id="fp_picture" type="file" accept="image/*"></div></div></div>`;
  }

  async function apply(f, root) {
    const v = k => (root.querySelector("#fp_" + k)?.value ?? "").trim();
    const code = FlashCode.normalize(v("code"));
    if (!code) throw new Error("Code is required.");
    if (FlashCode.find(Flash.list().filter(x => x.id !== f.id), code)) throw new Error("That code already exists.");
    const kind = v("kind"), next = { ...f, code, name: v("name"), price: v("price"), tags: FlashTags.parse(v("tags")), sheet: v("sheet") || "Unsorted", notes: v("notes"), kind };
    if (kind === "limited") {
      next.quantity = Math.max(1, parseInt(v("quantity"), 10) || f.quantity || FlashSettings.get().defaultQuantity);
      next.sold = f.kind === "limited" ? f.sold || 0 : 0;
      next.status = next.sold >= next.quantity ? "sold" : "available";
    } else next.status = kind === "repeatable" ? "available" : (v("status") || f.status);
    const file = root.querySelector("#fp_picture")?.files[0];
    if (file) next.picture = await FlashPicture.jpeg(file);
    await DB.put(next);
    return next;
  }

  /* Every change saves right away (never redraws mid-typing, so nothing typed is lost). The list refreshes on the next tap;
     only a Type change redraws, because the fields differ. */
  function bind(root, f, redraw) {
    const panel = root.querySelector(".flash-panel"); if (!panel) return;
    panel.addEventListener("change", async e => {
      try { await apply(Flash.get(f.id) || f, root); if (typeof FlashPublish !== "undefined") FlashPublish.changed(); if (e.target.id === "fp_kind") redraw(); }
      catch (e) { panel.querySelector("#fpErr").innerHTML = `<div class="banner bad">${esc(e.message)}</div>`; }
    });
  }
  return { html, bind };
})();
