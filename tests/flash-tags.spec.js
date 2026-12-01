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
    return { tags: DB.get("a").tags, parsed: FlashTags.parse("x, X ,, y"), feed: feed.items.map(i => ({ code: i.code, tags: i.tags })), info: FlashSettings.publicInfo() };
  });
  expect(r.tags).toEqual(["floral", "snake"]);
  expect(r.parsed).toEqual(["x", "y"]);
  expect(r.feed).toEqual([{ code: "A1", tags: ["floral", "snake"] }, { code: "B1", tags: undefined }]);
  expect(r.info).toContain("50% deposit");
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
