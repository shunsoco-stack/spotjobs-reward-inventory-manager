import { boot, chooseFile, closeNotice, expect, jstDate, navigate, test } from './helpers';

test.use({ viewport: { width: 390, height: 844 } });
test.skip(({ isMobile }) => !isMobile, 'Mobile sheets at 390px');

test('share sheet returns keyboard focus on Escape and close', async ({ page }) => {
  await boot(page);
  const opener = page.getByRole('button', { name: '成績をXで共有', exact: true });
  const sheet = page.getByRole('dialog', { name: '成績をXで共有', exact: true });
  const close = sheet.getByRole('button', { name: '閉じる', exact: true });

  await opener.press('Enter');
  await expect(close).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(sheet).toBeHidden();
  await expect(opener).toBeFocused();

  await opener.press('Enter');
  await close.click();
  await expect(sheet).toBeHidden();
  await expect(opener).toBeFocused();
});

test('dismissing the stock confirmation keeps the editor open and its draft intact', async ({ page }) => {
  await boot(page);
  const opener = page.getByRole('button', { name: '現在庫を編集', exact: true });
  const editor = page.getByRole('dialog', { name: '現在庫を編集', exact: true });
  const quantity = editor.getByRole('textbox', { name: '本数', exact: true });
  const save = editor.getByRole('button', { name: '現在庫を5本に変更', exact: true });
  const confirmation = page.getByRole('dialog', { name: '現在庫を変更しますか？', exact: true });
  const closeConfirmation = confirmation.getByRole('button', { name: '閉じる', exact: true });
  const overflow = () => page.evaluate(() => getComputedStyle(document.body).overflowY);

  await opener.press('Enter');
  await quantity.fill('5');
  await save.press('Enter');
  await expect(closeConfirmation).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(confirmation).toBeHidden();
  await expect(editor).toBeVisible();
  await expect(quantity).toHaveValue('5');
  await expect(save).toBeFocused();
  await expect.poll(overflow).toBe('hidden');

  await save.press('Enter');
  await closeConfirmation.click();
  await expect(confirmation).toBeHidden();
  await expect(editor).toBeVisible();
  await expect(save).toBeFocused();
  await expect(quantity).toHaveValue('5');

  await editor.getByRole('button', { name: '閉じる', exact: true }).click();
  await expect(editor).toBeHidden();
  await expect(opener).toBeFocused();
  await expect.poll(overflow).toBe('visible');
  await expect(page.locator('.stock-stat strong')).toHaveText('0本');
});

test('CSV preview wraps the longest supported custom area name', async ({ page }) => {
  await boot(page);
  await navigate(page, '設定');
  const region = 'W'.repeat(100);
  await page.locator('#region-name-A').fill(region);
  await page.getByRole('button', { name: '設定を保存する', exact: true }).click();
  await expect(page.locator('.toast')).toContainText('設定を保存しました');
  await closeNotice(page);

  await chooseFile(page, '作業記録を取り込む（CSV）', {
    name: 'region.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from(`日付,作業の種類,本数,地域\n${jstDate()},補充,1,A\n`),
  });

  const sheet = page.getByRole('dialog', { name: 'CSVから記録を取り込む', exact: true });
  const preview = sheet.locator('.import-preview-list');
  const area = preview.getByText(region, { exact: true });
  await expect(area).toBeVisible();
  expect(await area.evaluate(element => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(1);
  expect(await preview.evaluate(element => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(1);
});
