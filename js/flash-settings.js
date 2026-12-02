"use strict";

const FlashSettings = (() => {
  const DEFAULTS = {
    defaultKind: "repeatable",
    defaultPrice: "100",
    defaultQuantity: 5,
    prefix: "BLK"
  };
  function get() {
    /* info and depositPercent were website wording; the website's CMS owns that now, so old saved values are dropped. */
    const { info, depositPercent, ...saved } = (DB.get("settings") || {}).flash || {};
    const kind = Flash.KINDS.includes(saved.defaultKind) ? saved.defaultKind : DEFAULTS.defaultKind;
    const quantity = Number.isInteger(Number(saved.defaultQuantity)) && Number(saved.defaultQuantity) >= 1 ? Number(saved.defaultQuantity) : DEFAULTS.defaultQuantity;
    return { ...DEFAULTS, ...saved, defaultKind: kind, defaultQuantity: quantity, prefix: FlashOrder.cleanPrefix(saved.prefix ?? DEFAULTS.prefix) };
  }
  async function save(values) {
    const current = DB.get("settings") || { type: "settings", id: "settings" };
    const flash = { ...get(), ...values };
    settings = { ...settings, ...current, flash };
    await DB.put(settings);
    return flash;
  }
  return { DEFAULTS, get, save };
})();
