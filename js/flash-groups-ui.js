"use strict";

/* "Groups" screen: make, rename, reorder and remove the sections of the Flash list. */
screens.flashGroups = {
  html() {
    const rows = FlashGroups.list().map(g => `<div class="row" data-group="${esc(g)}"><div class="grow"><strong>${esc(g)}</strong> <span class="mute">${FlashGroups.count(g)} designs</span></div>
      <button class="small" data-gact="up" aria-label="Move up">&#9650;</button><button class="small" data-gact="down" aria-label="Move down">&#9660;</button>
      <button class="small" data-gact="rename">Rename</button><button class="small danger" data-gact="remove">Remove</button></div>`).join("");
    return `${bar("Groups", { back: "flash" })}<div class="card"><p class="mute">Groups are the sections of your flash, in the app and on the website. Put designs in a group from the Flash list.</p>
      <label for="newGroup">New group</label><div class="field-row"><input id="newGroup" placeholder="Cats"><button class="primary" id="addGroup">Add</button></div><div id="groupMsg"></div></div>
      <div class="card">${rows || '<span class="mute">No groups yet.</span>'}</div>`;
  },
  bind(root) {
    const fail = e => { $("#groupMsg", root).innerHTML = `<div class="banner bad">${esc(e.message)}</div>`; };
    const done = () => { if (typeof FlashPublish !== "undefined") FlashPublish.changed(); go("flashGroups", {}, { replace: true }); };
    $("#addGroup", root).onclick = async () => { try { await FlashGroups.add($("#newGroup", root).value); done(); } catch (e) { fail(e); } };
    root.querySelectorAll("[data-gact]").forEach(b => b.onclick = async () => {
      const name = b.closest("[data-group]").dataset.group, act = b.dataset.gact;
      try {
        if (act === "up" || act === "down") await FlashGroups.move(name, act === "up" ? -1 : 1);
        else if (act === "rename") { const to = prompt("New name for this group", name); if (to === null) return; await FlashGroups.rename(name, to); }
        else if (act === "remove") { if (!confirm(`Remove "${name}"? Its designs move to ${FlashGroups.DEFAULT}.`)) return; await FlashGroups.remove(name); }
        done();
      } catch (e) { fail(e); }
    });
  }
};
