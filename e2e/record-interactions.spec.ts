import { boot, closeNotice, expect, homeTotals, inventoryView, navigate, pickup, refill, test } from './helpers';

test('quantity accepts full-width digits and rejects decimals and excess digits', async ({ page }) => {
  await boot(page);
  await navigate(page, '取出');

  const quantity = page.getByRole('textbox', { name: '本数', exact: true });
  const save = page.getByRole('button', { name: /本を取出として保存/ });
  for (const invalid of ['1.5', '100000']) {
    await quantity.fill(invalid);
    await expect(quantity).toHaveValue(invalid);
    await expect(quantity).toHaveAttribute('aria-invalid', 'true');
    await expect(quantity).toHaveAccessibleDescription('本数は1〜99,999の整数で入力してください。');
    await expect(save).toBeDisabled();
  }

  await quantity.fill('１２');
  await expect(save).toHaveText('12本を取出として保存');
  await save.click();
  await expect(page.getByRole('status')).toContainText('12本を取出として登録しました');
  await closeNotice(page);
  await homeTotals(page, 0, 12);
});

test('history region can be reused after viewing pickups and stocktakes', async ({ page }) => {
  await boot(page);
  await pickup(page, 8);
  await refill(page, 2, '対象外', 'A');
  await refill(page, 1, '対象外', 'B');
  await inventoryView(page);
  await page.getByRole('button', { name: '棚卸を記録する' }).click();
  const stocktake = page.getByRole('dialog', { name: '棚卸', exact: true });
  await stocktake.getByRole('textbox', { name: '本数', exact: true }).fill('5');
  await stocktake.getByRole('button', { name: '5本を棚卸として保存' }).click();
  await expect(stocktake).toBeHidden();
  await closeNotice(page);

  await navigate(page, '履歴');
  const filters = page.locator('.history-types');
  const region = page.getByRole('combobox', { name: '地域で絞り込み' });
  const rows = page.locator('.record-row');
  await region.selectOption('A');
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toContainText('A · 早期');

  for (const [label, type] of [['取出', 'pickup'], ['棚卸', 'adjustment']]) {
    await filters.getByRole('button', { name: label, exact: true }).click();
    await expect(region).toBeDisabled();
    await expect(rows).toHaveCount(1);
    await expect(rows.first()).toHaveClass(`record-row ${type}`);
  }

  await filters.getByRole('button', { name: '補充', exact: true }).click();
  await expect(region).toBeEnabled();
  await expect(region).toHaveValue('A');
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toContainText('A · 早期');
  await page.getByRole('button', { name: '絞り込みを解除' }).click();
  await expect(rows).toHaveCount(4);
});

test('stocktake confirmation can be dismissed and a later memo edit keeps the audit', async ({ page }) => {
  await boot(page);
  await pickup(page, 5);
  await inventoryView(page);
  await page.getByRole('button', { name: '棚卸を記録する' }).click();
  const stocktake = page.getByRole('dialog', { name: '棚卸', exact: true });
  const quantity = stocktake.getByRole('textbox', { name: '本数', exact: true });
  await quantity.fill('3');
  await stocktake.getByRole('checkbox', { name: '棚卸数を在庫に反映する' }).check();
  const save = stocktake.getByRole('button', { name: '3本を棚卸として保存' });
  const confirmation = page.getByRole('dialog', { name: '棚卸数を在庫に反映しますか？' });
  await save.click();
  await expect(confirmation).toContainText('5本 → 3本');
  await confirmation.getByRole('button', { name: '閉じる', exact: true }).click();
  await expect(confirmation).toBeHidden();
  await expect(stocktake).toBeVisible();
  await expect(quantity).toHaveValue('3');
  await expect(page.locator('.inventory-count')).toHaveText('5本');
  await expect(page.locator('.stocktake-list button')).toHaveCount(0);

  await save.click();
  await confirmation.getByRole('button', { name: '確認して反映する' }).click();
  await expect(stocktake).toBeHidden();
  await expect(page.locator('.inventory-count')).toHaveText('3本');
  await closeNotice(page);

  await page.locator('.stocktake-list button').click();
  const editor = page.getByRole('dialog', { name: '記録を編集' });
  await editor.getByText('メモを追加', { exact: true }).click();
  await editor.getByRole('textbox', { name: 'メモ（任意）' }).fill('棚卸のメモ');
  await editor.getByRole('button', { name: '変更を保存' }).click();
  await expect(editor).toBeHidden();
  await expect(confirmation).toBeHidden();

  await page.reload();
  await inventoryView(page);
  await expect(page.locator('.inventory-count')).toHaveText('3本');
  const savedStocktake = page.locator('.stocktake-list button');
  await expect(savedStocktake).toHaveCount(1);
  await expect(savedStocktake).toContainText('在庫へ反映済み · 差異 -2本');
  await savedStocktake.click();
  await expect(editor.getByRole('textbox', { name: 'メモ（任意）' })).toHaveValue('棚卸のメモ');
});

test('refill edit previews the resulting weekly reward', async ({ page }) => {
  await boot(page);
  await pickup(page, 10);
  await refill(page, 2, '対象外');
  await refill(page, 4, '対象外');
  await navigate(page, '履歴');
  await page.locator('.record-row.refill').first().click();

  const editor = page.getByRole('dialog', { name: '記録を編集' });
  const quantity = editor.getByRole('textbox', { name: '本数', exact: true });
  await expect(quantity).toHaveValue('4');
  await quantity.fill('1');
  const estimate = editor.locator('.entry-estimate');
  await expect(estimate).toContainText('編集後の週間報酬');
  await expect(estimate.locator('strong')).toHaveText('¥165');
  await editor.getByRole('button', { name: '変更を保存' }).click();
  await expect(editor).toBeHidden();
  await closeNotice(page);
  await homeTotals(page, 165, 7);
});
