"use strict";

/* "Tags" screen: tidy your tags. Rename, delete, or put a tag under a general one (animal > bird, snail). */
screens.flashTags = {
  html() {
    const count = t => Flash.list().filter(f => (f.tags || []).includes(t)).length;
    const row = (t, sub) => `<div class="row" data-tag-name="${esc(t)}" style="${sub ? "margin-left:24px" : ""}"><input type="checkbox" class="tsel" aria-label="Select #${esc(t)}"><div class="grow"><strong>#${esc(t)}</strong> <span class="mute">${count(t)} designs</span></div>
      <button class="small" data-tact="rename">Rename</button><button class="small" data-tact="parent">${sub ? "Move" : "Put under…"}</button><button class="small danger" data-tact="delete">Delete</button></div>`;
    const rows = FlashTagTree.tops().map(t => row(t, false) + FlashTagTree.childrenOf(t).map(c => row(c, true)).join("")).join("");
    return `${bar("Tags", { back: "flash" })}<div class="card"><p class="mute">Put small tags under a general one, like bird under animal. The website shows only the general tags. Rename onto an existing tag to merge them.</p><div id="tagMsg"></div><div class="actions"><button class="small" id="tagAll">Select all</button><button class="small primary" id="tagUnder">Put selected under…</button><button class="small danger" id="tagDel">Delete selected</button></div></div>
      <div class="card">${rows || '<span class="mute">No tags yet.</span>'}</div>`;
  },
  bind(root) {
    const fail = e => { $("#tagMsg", root).innerHTML = `<div class="banner bad">${esc(e.message)}</div>`; };
    const done = () => { FlashGallery.publish(); go("flashTags", {}, { replace: true }); };
    const picked = () => [...root.querySelectorAll(".tsel:checked")].map(c => c.closest("[data-tag-name]").dataset.tagName);
    $("#tagAll", root).onclick = () => root.querySelectorAll(".tsel").forEach(c => { c.checked = true; });
    const apply = async (tags, parent) => { try { for (const t of tags) if (t !== parent) await FlashTagTree.setParent(t, parent); done(); } catch (e) { fail(e); } };
    $("#tagUnder", root).onclick = () => {
      const tags = picked(); if (!tags.length) return fail(new Error("Tick the tags first."));
      const tops = FlashTagTree.tops().filter(t => !tags.includes(t));
      $("#tagMsg", root).innerHTML = `<div class="banner"><strong>Put ${tags.length} tag(s) under:</strong><div class="chips">${tops.map(t => `<button class="small" data-under="${esc(t)}">#${esc(t)}</button>`).join("")}</div>
        <div class="field-row"><input id="underNew" placeholder="or a new general tag, like animal"><button class="primary" id="underGo">Add</button></div>
        <button class="small" id="underNone">Make them general tags</button></div>`;
      $("#tagMsg", root).onclick = e => { const u = e.target.closest("[data-under]"); if (u) apply(tags, u.dataset.under); };
      $("#underGo", root).onclick = () => { const p = FlashTags.parse($("#underNew", root).value)[0]; if (p) apply(tags, p); };
      $("#underNone", root).onclick = () => apply(tags, "");
    };
    $("#tagDel", root).onclick = async () => {
      const tags = picked(); if (!tags.length) return fail(new Error("Tick the tags first."));
      if (!confirm(`Remove ${tags.length} tag(s) from every design?`)) return;
      for (const t of tags) await FlashBulk.retag(t, ""); done();
    };
    root.querySelectorAll("[data-tact]").forEach(b => b.onclick = async () => {
      const tag = b.closest("[data-tag-name]").dataset.tagName, act = b.dataset.tact;
      try {
        if (act === "rename") { const to = FlashTags.parse(prompt(`Rename #${tag} to:`, tag) || "")[0]; if (!to || to === tag) return; await FlashBulk.retag(tag, to); }
        else if (act === "delete") { if (!confirm(`Remove #${tag} from every design that has it?`)) return; await FlashBulk.retag(tag, ""); }
        else { const to = prompt(`Put #${tag} under which general tag? (leave empty to make it a general tag)`, FlashTagTree.parentOf(tag)); if (to === null) return; await FlashTagTree.setParent(tag, to); }
        done();
      } catch (e) { fail(e); }
    });
  }
};
