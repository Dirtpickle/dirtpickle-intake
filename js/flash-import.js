"use strict";

/* Bulk import: every picture becomes a new design with a temporary code and the next place in the list.
   New designs start as Repeatable at $100, with no name. Name them, group them and set prices from the Flash list. */
const FlashImport = (() => {
  async function files(fileList) {
    const result = { created: [], failed: [] };
    let order = FlashOrder.nextOrder();
    for (const file of fileList || []) {
      try {
        const picture = await FlashPicture.jpeg(file);
        const code = Flash.newKey();
        const defaults = FlashSettings.get();
        await DB.put({ type: "flash", code, name: "", sheet: FlashGroups.DEFAULT, kind: defaults.defaultKind, price: defaults.defaultPrice, ...(defaults.defaultKind === "limited" ? { quantity: defaults.defaultQuantity, sold: 0 } : {}), minutes: "", status: "available", purchase: null, picture, order });
        result.created.push(code); order += 1;
      } catch (e) { result.failed.push(file.name); }
    }
    return result;
  }
  return { files };
})();
