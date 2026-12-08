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

test("a blank prefix numbers designs 1, 2, 3 and stays blank in settings", async ({ page }) => {
  await setup(page);
  const r = await page.evaluate(async () => {
    await DB.put({ type: "flash", id: "a", code: "X", kind: "repeatable", status: "available", order: 1 });
    await DB.put({ type: "flash", id: "b", code: "Y", kind: "repeatable", status: "available", order: 2 });
    await FlashSettings.save({ prefix: "" });
    await FlashOrder.assignCodes(FlashSettings.get().prefix);
    return { prefix: FlashSettings.get().prefix, codes: FlashOrder.sorted(Flash.list()).map(f => f.code) };
  });
  expect(r).toEqual({ prefix: "", codes: ["1", "2"] });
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
  await page.locator("#fp_code").fill("");
  await page.locator("#fp_code").blur();
  await expect(page.locator("#fpErr")).toContainText("Code is required");
});

test("old saved website wording is ignored and dropped on the next save", async ({ page }) => {
  await setup(page);
  const r = await page.evaluate(async () => {
    await DB.put({ ...(DB.get("settings") || { type: "settings", id: "settings" }), flash: { prefix: "ZZ", info: "Old words", depositPercent: 30 } });
    const read = FlashSettings.get();
    await FlashSettings.save({ defaultPrice: "90" });
    return { read, saved: DB.get("settings").flash };
  });
  expect(r.read.prefix).toBe("ZZ");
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
