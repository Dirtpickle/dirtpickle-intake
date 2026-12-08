const { test, expect } = require('@playwright/test');
const { setup, openMoreTarget } = require('./helpers/app');

test('normalizes and finds forgiving flash codes', async ({ page }) => {
  await setup(page);
  const result = await page.evaluate(() => FlashCode.find([{ code: '1BF26', name: 'Skull' }], '1-bf 26'));
  expect(result.name).toBe('Skull');
});

test('migrates an old image flash record to a code-only record', async ({ page }) => {
  await setup(page);
  const result = await page.evaluate(async () => {
    await DB.put({ type: 'flash', id: 'old-image', name: 'Skull & Roses', image: 'data:image/jpeg;base64,old' });
    await Flash.migrateAll();
    return DB.get('old-image');
  });
  expect(result.code).toBe('SKULLROSES');
  expect(result.image).toBeUndefined();
});
