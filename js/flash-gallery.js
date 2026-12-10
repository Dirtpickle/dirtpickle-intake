"use strict";

/* Flash list: your groups as sections, filters by type and tag, a card per design with quick actions. */
const FlashGallery = (() => {
  let kindFilter = "", tagFilter = "";
  const money = n => (n || n === 0) && n !== "" ? "$" + Number(n).toLocaleString(undefined, { maximumFractionDigits: 2 }) : "";
  const publish = () => { if (typeof FlashPublish !== "undefined") FlashPublish.changed(); };
  const visible = () => Flash.list().filter(f => (!kindFilter || f.kind === kindFilter) && FlashTagTree.matches(f, tagFilter) && FlashSelectUI.matches(f));
  const btn = (act, label, cls = "") => `<button class="small ${cls}" data-flash-action="${act}">${label}</button>`;

  function quickActions(f) {
    const move = `<button class="small" data-flash-action="up" aria-label="Move up">&#9650;</button><button class="small" data-flash-action="down" aria-label="Move down">&#9660;</button>`;
    if (f.kind === "limited") return move + btn("sell", "Sell one") + btn("putback", "Put one back");
    if (f.kind !== "one-off" || f.purchase) return move;
    const hold = f.status === "available" ? btn("hold", "Hold") : f.status === "reserved" ? btn("release", "Release") : "";
    return move + hold + (f.status !== "sold" ? btn("sold", "Mark sold", "danger") : "");
  }
  function card(f) {
    const left = f.kind === "limited" ? ` · ${Math.max(0, f.quantity - f.sold)} of ${f.quantity} left` : "";
    const tags = (f.tags || []).length ? `<div class="sub">${f.tags.map(t => "#" + esc(t)).join(" ")}</div>` : "";
    return `<div class="fitem ${f.status !== "available" ? "dim" : ""}" data-go="flashEdit" data-id="${esc(f.id)}">${f.picture ? `<img src="${esc(f.picture)}" alt="">` : ""}
      <strong class="flash-name">${esc(Flash.label(f))}</strong> <span class="badge">${esc(Flash.kindLabel(f.kind))}</span>
      <div class="sub">${money(f.price)}${f.minutes ? " · " + f.minutes + " min" : ""}${left} · ${esc(f.status)}</div>${tags}
      <div class="actions">${quickActions(f)}</div></div>`;
  }
  const chip = (attr, value, label, on) => `<button class="small ${on ? "primary" : ""}" data-${attr}="${esc(value)}">${esc(label)}</button>`;

  function section(name, list, filtered) {
    if (!list.length && filtered) return "";
    const body = list.length ? `<div class="fgrid">${list.map(card).join("")}</div>` : `<div class="mute fempty">No designs yet. Select designs, then Set group.</div>`;
    return `<h3 class="fgroup">${esc(name)} (${list.length}) ${list.length ? '<button class="small" data-select-group>Select group</button>' : ""}</h3>${body}`;
  }
  function html() {
    const all = Flash.list(), tags = FlashTagTree.tops(), shown = FlashOrder.sorted(visible()), filtered = !!(kindFilter || tagFilter || FlashSelectUI.search());
    const kinds = chip("kind", "", `All (${all.length})`, !kindFilter) + Flash.KINDS.map(k => chip("kind", k, Flash.kindLabel(k), kindFilter === k)).join("");
    const top = FlashTagTree.topOf(tagFilter), subs = tagFilter ? FlashTagTree.childrenOf(top) : [];
    const subRow = subs.length ? `<div class="chips"><strong>#${esc(top)}:</strong> ${chip("tag", top, "All " + top, tagFilter === top)}${subs.map(t => chip("tag", t, "#" + t, tagFilter === t)).join("")}</div>` : "";
    const tagRow = `<div class="chips"><strong>Filter by tag:</strong> ${chip("tag", "", "All", !tagFilter)}${tags.map(t => chip("tag", t, "#" + t, top === t && !!tagFilter)).join("") || '<span class="mute">No tags yet. Select designs, then tap Add tags.</span>'}</div>${subRow}`;
    return `${bar("Flash", { back: "home" })}<div class="actions flash-top"><button class="primary" data-go="flashImport">Add pictures</button><button data-go="flashGroups">Groups</button><button data-go="flashTags">Tags</button><button data-go="flashSettings">Settings</button><button class="ghost" data-go="queue">Queue</button></div>
      <div class="card"><span id="flashPublishStatus">${typeof FlashPublish === "undefined" ? "Website: not published yet" : FlashPublish.status()}</span> <button class="primary" id="flashPublish">Publish to website</button></div>
      <div class="chips">${kinds}</div>${tagRow}
      ${FlashGroups.list().map(g => section(g, shown.filter(f => FlashGroups.nameOf(f) === g), filtered)).join("")}
      ${all.length ? "" : '<div class="card mute">No flash yet. Tap Add pictures.</div>'}`;
  }

  async function action(id, kind) {
    if (kind === "sold" && !confirm("Mark this unique design sold in person?")) return;
    if (kind === "up" || kind === "down") await FlashOrder.move(id, kind === "up" ? -1 : 1, visible());
    else if (kind === "hold") await Flash.hold(id);
    else if (kind === "release") await Flash.release(id);
    else if (kind === "sold" || kind === "sell") await Flash.markSold(id);
    else if (kind === "putback") await Flash.putBackOne(id);
    publish(); go("flash", {}, { replace: true });
  }
  async function publishNow(root) {
    const status = root.querySelector("#flashPublishStatus");
    try { await FlashPublish.run(); status.textContent = FlashPublish.status(); } catch (err) { status.textContent = err.message; }
  }
  function bind(root) {
    FlashSelectUI.bind(root);
    root.onclick = async e => {
      if (await FlashSelectUI.handleClick(e)) { e.preventDefault(); e.stopPropagation(); return; }
      if (e.target.closest("[data-go]")) FlashSelectUI.leave();
      const kind = e.target.closest("[data-kind]"), tag = e.target.closest("[data-tag]"), act = e.target.closest("[data-flash-action]");
      if (kind) { kindFilter = kind.dataset.kind; go("flash", {}, { replace: true }); }
      else if (tag) { tagFilter = tag.dataset.tag; go("flash", {}, { replace: true }); }
      else if (act) { e.stopPropagation(); await action(act.closest("[data-id]")?.dataset.id, act.dataset.flashAction); }
      else if (e.target.closest("#flashPublish")) await publishNow(root);
    };
  }
  screens.flash = { html, bind };
  return { visible, publish, money };
})();
