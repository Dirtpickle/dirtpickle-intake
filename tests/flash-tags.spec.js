const { test, expect } = require("@playwright/test");
const { setup } = require("./helpers/app");

test("tags parse, bulk add/remove, and appear in the public feed only when set", async ({ page }) => {
  await setup(page);
  const r = await page.evaluate(async () => {
    const a = await DB.put({ type: "flash", id: "a", code: "A1", kind: "repeatable", status: "available", price: "50", sheet: "S" });
    const b = await DB.put({ type: "flash", id: "b", code: "B1", kind: "repeatable", status: "available", price: "50", sheet: "S" });
    await FlashBulk.apply("addtags", ["a"], " Floral, skull ,FLORAL");
    await FlashBulk.apply("addtags", ["a"], "snake");
    await FlashBulk.apply("removetags", ["a"], "skull");
    const feed = await FlashFeed.build([DB.get("a"), DB.get("b")], {});
    return { tags: DB.get("a").tags, parsed: FlashTags.parse("x, X ,, y"), feed: feed.items.map(i => ({ code: i.code, tags: i.tags })) };
  });
  expect(r.tags).toEqual(["floral", "snake"]);
  expect(r.parsed).toEqual(["x", "y"]);
  expect(r.feed).toEqual([{ code: "A1", tags: ["floral", "snake"] }, { code: "B1", tags: undefined }]);
});

test("groups: make, order, rename, remove, and the list follows them", async ({ page }) => {
  await setup(page);
  const r = await page.evaluate(async () => {
    await DB.put({ type: "flash", id: "a", code: "X1", name: "Tom", kind: "repeatable", status: "available", sheet: "Sheet 1", order: 1 });
    await DB.put({ type: "flash", id: "b", code: "X2", name: "Kitten", kind: "one-off", status: "available", sheet: "Unsorted", order: 2 });
    await FlashGroups.add("Cats");
    await FlashBulk.apply("sheet", ["a", "b"], " cats ");
    const afterSet = FlashGroups.list();
    await FlashGroups.add("Skulls");
    await FlashGroups.move("Skulls", -1);
    const moved = FlashGroups.list();
    await FlashGroups.rename("Cats", "Cats and kittens");
    const renamed = FlashOrder.sorted(Flash.list()).map(f => f.sheet);
    await FlashGroups.remove("Cats and kittens");
    return { afterSet, moved, renamed, removed: Flash.list().map(f => f.sheet), feed: (await FlashFeed.build(Flash.list())).items.map(i => i.group) };
  });
  expect(r.afterSet).toContain("Cats"); expect(r.afterSet).not.toContain("cats");
  expect(r.moved.indexOf("Skulls")).toBeLessThan(r.moved.indexOf("Cats"));
  expect(r.renamed).toEqual(["Cats and kittens", "Cats and kittens"]);
  expect(r.removed).toEqual(["Unsorted", "Unsorted"]);
  expect(r.feed).toEqual(["Unsorted", "Unsorted"]);
});

test("properties panel edits the selected design in place", async ({ page }) => {
  await setup(page);
  await page.evaluate(async () => { await DB.put({ type: "flash", id: "p1", code: "P1", name: "", kind: "repeatable", status: "available", price: "50", sheet: "S", order: 1 }); go("flash"); });
  await page.locator('[data-flash-select="p1"]').click();
  await page.locator("#fp_name").fill("Rose");
  await page.locator("#fp_price").fill("75");
  await page.locator("#fp_tags").fill("Floral, rose");
  await page.locator("#fp_tags").blur();
  await expect(page.locator("#fp_name")).toHaveValue("Rose");
  const f = await page.evaluate(() => DB.get("p1"));
  expect(f).toMatchObject({ name: "Rose", price: "75", tags: ["floral", "rose"] });
  await expect(page.locator("#fp_code")).toHaveCount(0);
});

test("old saved website wording is ignored and dropped on the next save", async ({ page }) => {
  await setup(page);
  const r = await page.evaluate(async () => {
    await DB.put({ ...(DB.get("settings") || { type: "settings", id: "settings" }), flash: { prefix: "ZZ", info: "Old words", depositPercent: 30 } });
    const read = FlashSettings.get();
    await FlashSettings.save({ defaultPrice: "90" });
    return { read, saved: DB.get("settings").flash };
  });
  expect(r.read).not.toHaveProperty("prefix");
  for (const s of [r.read, r.saved]) { expect(s).not.toHaveProperty("info"); expect(s).not.toHaveProperty("depositPercent"); }
});

test("selecting a design does not jump to the top of the list", async ({ page }) => {
  await setup(page);
  await page.evaluate(async () => {
    for (let i = 1; i <= 40; i++) await DB.put({ type: "flash", id: "s" + i, code: "S" + i, kind: "repeatable", status: "available", sheet: "S", order: i });
    go("flash");
  });
  const card = page.locator('.fitem[data-id="s30"]');
  await card.scrollIntoViewIfNeeded();
  const before = await page.evaluate(() => window.scrollY);
  expect(before).toBeGreaterThan(300);
  await card.click({ position: { x: 20, y: 20 } });
  await expect(page.locator(".flash-panel")).toBeVisible();
  expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(before - 200);
});

test("the Flash list shows your groups and filters by tag; the Groups screen adds one", async ({ page }) => {
  await setup(page);
  await page.evaluate(async () => {
    await DB.put({ type: "flash", id: "g1", code: "K1", name: "Tom", kind: "repeatable", status: "available", sheet: "Cats", tags: ["floral"], order: 1 });
    await DB.put({ type: "flash", id: "g2", code: "K2", name: "Skull", kind: "repeatable", status: "available", sheet: "Skulls", tags: ["dark"], order: 2 });
    go("flash");
  });
  await expect(page.locator("h3.fgroup")).toHaveText([/Cats \(1\)/, /Skulls \(1\)/]);
  await expect(page.locator("body")).not.toContainText("Assign codes");
  await page.locator('[data-tag="dark"]').click();
  await expect(page.locator(".fitem")).toHaveCount(1);
  await expect(page.locator(".fitem")).toContainText("Skull");
  await page.evaluate(() => go("flashGroups"));
  await page.locator("#newGroup").fill("Dragons");
  await page.locator("#addGroup").click();
  await expect(page.locator(".row[data-group='Dragons']")).toBeVisible();
});

test("the tag filter is always visible, even before any tags exist", async ({ page }) => {
  await setup(page);
  await page.evaluate(async () => { await DB.put({ type: "flash", id: "n1", code: "N1", name: "Plain", kind: "repeatable", status: "available", order: 1 }); go("flash"); });
  await expect(page.getByText("Filter by tag:")).toBeVisible();
  await expect(page.getByText("No tags yet")).toBeVisible();
});

test("tags screen: rename, delete, and put a tag under a general tag", async ({ page }) => {
  await setup(page);
  await page.evaluate(async () => {
    await DB.put({ type: "flash", id: "t1", code: "T1", name: "A", kind: "repeatable", status: "available", order: 1, tags: ["bird", "old"] });
    await DB.put({ type: "flash", id: "t2", code: "T2", name: "B", kind: "repeatable", status: "available", order: 2, tags: ["snail", "old"] });
    go("flashTags");
  });
  page.once("dialog", d => d.accept("animal"));
  await page.locator('[data-tag-name="bird"] [data-tact="parent"]').click();
  page.once("dialog", d => d.accept("animal"));
  await page.locator('[data-tag-name="snail"] [data-tact="parent"]').click();
  page.once("dialog", d => d.accept("worn"));
  await page.locator('[data-tag-name="old"] [data-tact="rename"]').click();
  await expect(page.locator('[data-tag-name="worn"]')).toBeVisible();
  page.once("dialog", d => d.accept());
  await page.locator('[data-tag-name="worn"] [data-tact="delete"]').click();
  await expect(page.locator('[data-tag-name="worn"]')).toHaveCount(0);
  expect(await page.evaluate(() => Flash.list().map(f => f.tags.join()).sort())).toEqual(["bird", "snail"]);
  await page.evaluate(() => go("flash"));
  await expect(page.locator('[data-tag="bird"]')).toHaveCount(0);
  await page.locator('[data-tag="animal"]').click();
  await expect(page.locator('[data-tag="bird"]')).toBeVisible();
  await page.locator('[data-tag="bird"]').click();
  await expect(page.locator(".fitem")).toHaveCount(1);
  const feed = await page.evaluate(async () => (await FlashFeed.build(Flash.list())).items.map(i => i.tags.join()));
  expect(feed.sort()).toEqual(["animal", "animal"]);
});

test("tags screen: tick several tags and put them under one general tag", async ({ page }) => {
  await setup(page);
  await page.evaluate(async () => {
    await DB.put({ type: "flash", id: "b1", code: "B1", name: "A", kind: "repeatable", status: "available", order: 1, tags: ["bird", "snail", "cat"] });
    go("flashTags");
  });
  for (const t of ["bird", "snail", "cat"]) await page.locator(`[data-tag-name="${t}"] .tsel`).check();
  await page.locator("#tagUnder").click();
  await page.locator("#underNew").fill("animal");
  await page.locator("#underGo").click();
  await expect(page.locator('[data-tag-name="animal"]')).toBeVisible();
  expect(await page.evaluate(() => FlashTagTree.childrenOf("animal"))).toEqual(["bird", "cat", "snail"]);
});
