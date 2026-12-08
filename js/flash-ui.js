"use strict";

/* Flash editor, picture import and the artist's walk-in picker. (The list itself is in flash-gallery.js.) */
const FlashUI = (() => {
  const { money, publish } = FlashGallery;
  const field = (key, label, value, attrs = "") => `<label for="f_${key}">${label}</label><input id="f_${key}" value="${esc(value)}" ${attrs}>`;
  const error = (root, message) => { $("#fErr", root).innerHTML = `<div class="banner bad">${esc(message)}</div>`; };

  async function save(root, id) {
    const v = k => $("#f_" + k, root).value.trim();
    const old = id ? Flash.get(id) : { type: "flash", status: "available", purchase: null, code: Flash.newKey() }, kind = $("#f_kind", root).value;
    const next = { ...old, name: v("name"), sheet: FlashGroups.resolve(v("sheet")), price: v("price"), minutes: v("minutes"), sku: v("sku"), notes: v("notes"), tags: FlashTags.parse(v("tags")), kind };
    if (kind === "limited") {
      next.quantity = Math.max(1, parseInt(v("quantity"), 10) || FlashSettings.get().defaultQuantity);
      next.sold = old.kind === "limited" ? old.sold || 0 : 0;
      next.status = next.sold >= next.quantity ? "sold" : "available";
    } else if (id) next.status = kind === "repeatable" ? "available" : $("#f_status", root).value;
    const picture = $("#f_picture", root).files[0];
    if (picture) next.picture = await FlashPicture.jpeg(picture);
    if ($("#f_removePicture", root)?.checked) delete next.picture;
    await DB.put(next); publish(); go("flash");
  }

  function form(title, back, f = {}) {
    const preview = f.picture ? `<img id="f_preview" src="${esc(f.picture)}" alt="Current flash picture" style="max-width:100%;max-height:320px;object-fit:contain">` : '<div id="f_preview" class="mute">No picture</div>';
    const kind = f.kind || FlashSettings.get().defaultKind;
    const limited = kind === "limited" ? `${field("quantity", "Quantity", f.quantity || FlashSettings.get().defaultQuantity, 'type="number" min="1" step="1"')}${f.id ? field("sold", "Sold so far", f.sold || 0, 'type="number" min="0" step="1" readonly') : ""}` : "";
    const edit = f.id ? `<label for="f_status">Status</label><select id="f_status">${Flash.STATUSES.map(k => `<option ${k === f.status ? "selected" : ""}>${k}</option>`).join("")}</select>${field("notes", "Notes", f.notes || "")}` : "";
    return `${bar(title, { back })}<div class="card">${field("name", "Name", f.name || "")}${field("tags", "Tags (comma separated, visitors can filter by these)", FlashTags.text(f))}
      ${field("sheet", "Group", f.sheet || FlashGroups.DEFAULT, 'list="fGroups"')}<datalist id="fGroups">${FlashGroups.list().map(g => `<option value="${esc(g)}">`).join("")}</datalist>
      ${field("price", "Price", f.price || "", 'inputmode="decimal"')}${field("minutes", "Approx. minutes", f.minutes || "", 'inputmode="numeric"')}${field("sku", "SKU (for web shop later)", f.sku || "")}
      <label for="f_kind">Type</label><select id="f_kind">${Flash.KINDS.map(k => `<option value="${k}" ${k === kind ? "selected" : ""}>${Flash.kindLabel(k)}</option>`).join("")}</select><div id="limitedFields">${limited}</div>${edit}
      <label for="f_picture">Picture</label><input id="f_picture" type="file" accept="image/*">${preview}${f.picture ? '<label><input id="f_removePicture" type="checkbox"> Remove picture</label>' : ""}<div id="fErr"></div><button class="primary" id="fSave">${f.id ? "Save" : "Add flash"}</button></div>`;
  }
  function bindKind(root) { $("#f_kind", root)?.addEventListener("change", e => { $("#limitedFields", root).innerHTML = e.target.value === "limited" ? field("quantity", "Quantity", FlashSettings.get().defaultQuantity, 'type="number" min="1" step="1"') : ""; }); }
  const bindPicturePreview = root => { $("#f_picture", root)?.addEventListener("change", async e => { try { $("#f_preview", root).src = await FlashPicture.jpeg(e.target.files[0]); } catch (err) { error(root, err.message); } }); };

  screens.flashAdd = { html: () => form("Add flash", "flash"), bind: root => { bindKind(root); bindPicturePreview(root); $("#fSave", root).onclick = () => save(root, null); } };
  screens.flashEdit = {
    html({ id }) {
      const f = Flash.get(id);
      if (!f) return `${bar("Flash", { back: "flash" })}<div class="banner bad">Not found.</div>`;
      return form(esc(Flash.label(f)), "flash", f).replace('<button class="primary" id="fSave">Save</button>', '<div class="actions"><button class="primary" id="fSave">Save</button><button class="danger" id="fDel">Delete</button></div>');
    },
    bind(root, { id }) {
      bindKind(root); bindPicturePreview(root); $("#fSave", root).onclick = () => save(root, id);
      let armed = false;
      $("#fDel", root).onclick = async e => { if (!armed) { armed = true; e.target.textContent = "Tap again to delete"; return; } await DB.remove(id); publish(); go("flash"); };
    }
  };
  screens.flashImport = {
    html: () => `${bar("Add pictures", { back: "flash" })}<div class="card"><p class="mute">Choose all your flash pictures at once. Each picture becomes a new design in ${esc(FlashGroups.DEFAULT)}. Then name them, set prices and put them in groups from the Flash list.</p><input id="flashFiles" type="file" accept="image/*" multiple><div id="flashImportResult"></div></div>`,
    bind(root) {
      $("#flashFiles", root).onchange = async e => {
        $("#flashImportResult", root).textContent = "Importing...";
        const r = await FlashImport.files(e.target.files);
        $("#flashImportResult", root).innerHTML = `<p>New designs: ${r.created.length}</p>${r.failed.length ? `<p>Could not read: ${r.failed.map(esc).join(", ")}</p>` : ""}`; publish();
      };
    }
  };
  screens.flashPick = {
    html() {
      const designs = FlashOrder.sorted(Flash.list().filter(Flash.available));
      return `${bar("Pick a flash design", { back: "queue" })}<div class="actions"><button data-pickflash="" class="primary">No flash / custom design</button></div><div class="fgrid">${designs.map(f => `<div class="fitem" data-pickflash="${esc(f.id)}"><strong class="flash-name">${esc(Flash.label(f))}</strong><div class="sub">${money(f.price)} · ${esc(FlashGroups.nameOf(f))}</div></div>`).join("")}</div>`;
    },
    bind(root, { id }) { root.onclick = async e => { const t = e.target.closest("[data-pickflash]"); if (t) { await Sessions.createSession(id, t.dataset.pickflash || null); go("queue"); } }; }
  };
  return {};
})();
