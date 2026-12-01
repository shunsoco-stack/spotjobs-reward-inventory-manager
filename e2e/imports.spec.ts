import { boot, chooseFile, expect, jstDate, navigate, test } from './helpers';

test('CSV errors use file line numbers and fit a 390px sheet', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await boot(page);
  await navigate(page, '設定');
  const invalidType = 'UnknownType'.repeat(50);
  const csv = [
    '日付,作業の種類,本数,メモ',
    [jstDate(), '取出', 3, '"駅前'].join(','),
    '東口"',
    '',
    [jstDate(), invalidType, 1, ''].join(','),
  ].join('\r\n');
  await chooseFile(page, '作業記録を取り込む（CSV）', { name: 'multiline.csv', mimeType: 'text/csv', buffer: Buffer.from(csv) });
  const importer = page.getByRole('dialog', { name: 'CSVから記録を取り込む', exact: true });
  await expect(importer.getByRole('heading', { name: '取り込みプレビュー · 1件' })).toBeVisible();
  await expect(importer.getByRole('alert')).toContainText('5行目：作業の種類');
  await expect(importer.getByRole('button', { name: '1件を取り込む' })).toBeDisabled();
  const warning = importer.getByRole('alert').locator('div');
  expect(await warning.evaluate(element => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(1);
});

test('CSV with embedded record data restores from that column', async ({ page }) => {
  await boot(page);
  await navigate(page, '設定');
  const date = jstDate();
  const record = { id: 'csv-round-trip', date, createdAt: date + 'T00:00:00.000Z', type: 'pickup', quantity: 3, note: '持ち込んだCSVのメモ' };
  const escapedRecord = JSON.stringify(record).replaceAll('"', '""');
  const csv = '本数,記録データ（JSON）\n88,"' + escapedRecord + '"';
  await chooseFile(page, '作業記録を取り込む（CSV）', { name: 'workstock.csv', mimeType: 'text/csv', buffer: Buffer.from(csv) });
  const importer = page.getByRole('dialog', { name: 'CSVから記録を取り込む', exact: true });
  await expect(importer.locator('.import-preview-list')).toContainText('3本');
  await expect(importer.getByRole('combobox')).toHaveCount(0);
  await importer.getByRole('button', { name: '1件を取り込む', exact: true }).click();
  await expect(importer).toBeHidden();
  await navigate(page, '履歴');
  await expect(page.locator('.record-row').filter({ hasText: record.note })).toContainText('3本');
});

test('screenshot import can cancel image decoding and select a new file', async ({ page }) => {
  // Hold local image decoding so cancellation can be tested without loading OCR models.
  await page.addInitScript(() => {
    const decode = HTMLImageElement.prototype.decode;
    HTMLImageElement.prototype.decode = function () {
      return this.src.startsWith('blob:') ? new Promise<void>(() => {}) : decode.call(this);
    };
  });
  await boot(page);
  await page.getByRole('button', { name: 'スクショから取り込む', exact: true }).click();
  const importer = page.getByRole('dialog', { name: 'スクショから取り込む', exact: true });
  await chooseFile(page, 'スクリーンショットを選ぶ', {
    name: 'screenshot.png',
    mimeType: 'image/png',
    buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+rVZkAAAAASUVORK5CYII=', 'base64'),
  });
  await expect(importer.getByRole('status')).toContainText('画像を確認しています');
  await importer.getByRole('button', { name: '読み取りを中止', exact: true }).click();
  await expect(importer.getByRole('alert')).toContainText('画像を選び直すと再開できます');
  await chooseFile(page, '画像を選び直す', { name: 'unsupported.gif', mimeType: 'image/gif', buffer: Buffer.from('GIF89a') });
  await expect(importer.getByRole('alert')).toContainText('JPEG・PNG・WebP の画像を選択してください');
  await expect(importer.getByRole('status')).toHaveCount(0);
});
