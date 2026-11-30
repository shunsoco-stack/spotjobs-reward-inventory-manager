import { boot, expect, navigate, pickup, test } from './helpers';

test('touch swipe reveals an existing history deletion and waits for confirmation', async ({ page, context, browserName, isMobile }) => {
  test.skip(browserName !== 'chromium' || !isMobile, 'Uses Chromium touch injection to exercise native pointer capture');
  await page.setViewportSize({ width: 390, height: 844 });
  await boot(page);
  await pickup(page, 12);
  await pickup(page, 5);
  await navigate(page, '履歴');

  const rows = page.locator('.record-row');
  await expect(rows).toHaveCount(2);
  const row = rows.first();
  await row.scrollIntoViewIfNeeded();
  const bounds = await row.boundingBox();
  if (!bounds) throw new Error('Expected a visible history row');

  const touch = await context.newCDPSession(page);
  const x = Math.round(bounds.x + bounds.width * .65);
  const y = Math.round(bounds.y + bounds.height / 2);
  await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  for (const distance of [20, 40, 60, 80, 100]) {
    await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x - distance, y }] });
  }
  await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });

  const action = page.locator('[data-swipe-open="true"]').getByRole('button', { name: /の記録を削除/ });
  const confirm = page.getByRole('dialog', { name: '記録を削除しますか？', exact: true });
  await expect(action).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(rows).toHaveCount(2);

  await action.click();
  await expect(confirm).toBeVisible();
  await confirm.getByRole('button', { name: 'キャンセル', exact: true }).click();
  await expect(confirm).not.toBeVisible();
  await expect(rows).toHaveCount(2);

  await action.click();
  await confirm.getByRole('button', { name: '削除する', exact: true }).click();
  await expect(rows).toHaveCount(1);
  await expect(page.getByRole('status')).toContainText('記録を削除しました');
});
