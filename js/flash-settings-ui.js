"use strict";

screens.flashSettings = {
  html() {
    const s = FlashSettings.get();
    const option = kind => `<option value="${kind}" ${s.defaultKind === kind ? "selected" : ""}>${Flash.kindLabel(kind)}</option>`;
    return `${bar("Flash settings", { back: "flash" })}<div class="card"><label for="flashDefaultKind">Default type</label><select id="flashDefaultKind">${Flash.KINDS.map(option).join("")}</select><label for="flashDefaultPrice">Default price</label><input id="flashDefaultPrice" value="${esc(s.defaultPrice)}" inputmode="decimal"><label for="flashDefaultQuantity">Default quantity (limited)</label><input id="flashDefaultQuantity" type="number" min="1" step="1" value="${s.defaultQuantity}"><label for="flashPrefix">Code prefix</label><input id="flashPrefix" value="${esc(s.prefix)}" autocapitalize="characters"><div id="flashSettingsMsg"></div><button class="primary" id="saveFlashSettings">Save</button></div>`;
  },
  bind(root) {
    $("#saveFlashSettings", root).onclick = async () => {
      const quantity = Math.max(1, parseInt($("#flashDefaultQuantity", root).value, 10) || 1);
      await FlashSettings.save({ defaultKind: $("#flashDefaultKind", root).value, defaultPrice: $("#flashDefaultPrice", root).value.trim(), defaultQuantity: quantity, prefix: FlashOrder.cleanPrefix($("#flashPrefix", root).value) });
      $("#flashSettingsMsg", root).textContent = "Saved.";
    };
  }
};
