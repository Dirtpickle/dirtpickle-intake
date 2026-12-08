const { test, expect } = require("@playwright/test");
const { setup, lock } = require("./helpers/app");

test("check-in asks flash or custom", async ({ page }) => {
  await setup(page); await lock(page);
  const open = () => page.evaluate(async () => {
    await DB.setPublic({ ...(await DB.getPublic()), flash: [{ id: "f1", code: "A1", name: "Rose", sheet: "Cats", tags: ["floral"] }] });
    await Intake.enter();
    Consent.startIntake(await DB.getPublic());
    go("iFlash");
  });
  await open();
  await expect(page.getByRole("heading", { name: "Your tattoo" })).toBeVisible();
  await page.locator('[data-design="flash"]').click();
  await page.locator("#i_flashSearch").fill("zzz");
  await expect(page.locator('.fitem[data-pick="f1"]')).toBeHidden();
  await page.locator("#i_flashSearch").fill("flor");
  await page.locator('.fitem[data-pick="f1"]').click();
  expect(await page.evaluate(() => Consent.K().flashName)).toBe("Rose");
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

test("unsent emails show on the home screen and the client is told when to expect theirs", async ({ page }) => {
  await setup(page);
  const html = await page.evaluate(async () => {
    await DB.put({ type: "consent", id: "mail-1", locked: true, clientId: "x", signedAt: "2026-01-01T00:00:00.000Z", clientSnapshot: { legalName: "Mail" }, template: {}, emailStatus: "queued" });
    return { home: screens.home.html(), notice: ConsentCopy.notice({ wants: true, to: "a@b.co" }, true, true) };
  });
  expect(html.home).toContain("1 email has not been sent yet");
  expect(html.notice).toContain("may not arrive right away");
});
