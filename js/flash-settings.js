"use strict";

const FlashSettings = (() => {
  const DEFAULTS = {
    defaultKind: "repeatable",
    defaultPrice: "100",
    defaultQuantity: 5,
    groups: [],
    tagParents: {}
  };
  function get() {
    /* info and depositPercent were website wording (the CMS owns that now); prefix belonged to codes, which are gone. Old saved values are dropped. */
    const { info, depositPercent, prefix, ...saved } = (DB.get("settings") || {}).flash || {};
    const kind = Flash.KINDS.includes(saved.defaultKind) ? saved.defaultKind : DEFAULTS.defaultKind;
    const quantity = Number.isInteger(Number(saved.defaultQuantity)) && Number(saved.defaultQuantity) >= 1 ? Number(saved.defaultQuantity) : DEFAULTS.defaultQuantity;
    return { ...DEFAULTS, ...saved, defaultKind: kind, defaultQuantity: quantity, groups: Array.isArray(saved.groups) ? saved.groups : [], tagParents: saved.tagParents && typeof saved.tagParents === "object" ? saved.tagParents : {} };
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
