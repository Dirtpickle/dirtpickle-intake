const { test, expect } = require("@playwright/test");
const { setup, lock } = require("./helpers/app");

test("check-in asks flash or custom", async ({ page }) => {
  await setup(page); await lock(page);
  const open = () => page.evaluate(async () => {
    await DB.setPublic({ ...(await DB.getPublic()), flash: [{ id: "f1", code: "A1", name: "Rose" }] });
    await Intake.enter();
    Consent.startIntake(await DB.getPublic());
    go("iFlash");
  });
  await open();
  await expect(page.getByRole("heading", { name: "Your tattoo" })).toBeVisible();
  await page.locator('[data-design="flash"]').click();
  await page.locator('[data-pick="A1"]').click();
  expect(await page.evaluate(() => Consent.K().flashName)).toBe("A1 - Rose");
  await open();
  await page.locator('[data-design="custom"]').click();
  expect(await page.evaluate(() => [Consent.K().flashName, cur.name])).toEqual(["Custom", "kQuestions"]);
});

test("'I am still here' closes the idle question at once", async ({ page }) => {
  await page.clock.install();
  await setup(page); await lock(page);
  await page.locator("#iNew").click();
  await page.clock.runFor(156000);
  await page.locator("#idleStay").click();
  await expect(page.locator("#idleAsk")).toHaveCount(0, { timeout: 500 });
});
